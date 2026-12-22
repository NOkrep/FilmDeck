  // SOURCE LATENCY (Y8, user design 22 Dec 2026): how fast each media source answers, compared over about ten seconds.
  // RAM only. Until the user presses Measure nothing extra is requested: the playing source is read from requests the
  // player already made, and servers tried through the site's own menu stay listed until the page changes. Addresses stay
  // inside this section; the panel, the frame bridge and the report never receive one.
  const SOURCE_ROUNDS = 6, SOURCE_ROUND_MS = 2000; // The first round only warms the connections up and is not counted.
  const SOURCE_LIMIT = 8, SOURCE_TRIED_LIMIT = 12, SOURCE_HISTORY = 20;
  // An ad's one or two files must not look like a server; a real source keeps asking for segments.
  const SOURCE_MIN_REQUESTS = 3;
  const SOURCE_SPEED_MIN_BYTES = 50000;
  const SOURCE_MEDIA_PATH = /\.(?:ts|m4s|mp4|m4v|webm|cmfv)(?:$|\/)/i;
  // On these domains the subdomain names the customer, so two subdomains are two sources.
  const SOURCE_SHARED_DOMAINS = /(?:^|\.)(?:cloudfront\.net|akamaized\.net|akamaihd\.net|fastly\.net|b-cdn\.net|azureedge\.net|cdn77\.org|mncdn\.com|workers\.dev|pages\.dev|r2\.dev|amazonaws\.com|googleapis\.com)$/;
  // One source may answer from many numbered hosts (YouTube, CDN shards): the site part of the host is the identity.
  function sourceHostKey(address) {
    let url;
    try { url = new URL(address); } catch (_) { return ''; }
    if (!/^https?:$/.test(url.protocol)) return '';
    const host = url.hostname.toLowerCase();
    if (host === 'localhost' || host.startsWith('[') || /^[\d.]+$/.test(host)) return url.host;
    if (SOURCE_SHARED_DOMAINS.test(host)) return host;
    const parts = host.split('.');
    const suffix = parts.length > 2 && parts.at(-1).length === 2 && parts.at(-2).length <= 3 ? 3 : 2; // example.com.tr
    return parts.slice(-suffix).join('.');
  }
  function sourceMedian(values) {
    if (!values.length) return -1;
    const sorted = [...values].sort((a, b) => a - b), middle = sorted.length >> 1;
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }
  // The middle value and the usual distance from it; one slow answer moves neither much.
  function summarizeSourceSamples(samples) {
    const middle = sourceMedian(samples);
    return { n: samples.length, ms: middle < 0 ? -1 : Math.round(middle),
      spread: samples.length > 1 ? Math.round(sourceMedian(samples.map(value => Math.abs(value - middle)))) : -1 };
  }
  function createSourceMeter(ports) {
    let run = null, page = null, bound = null, current = '', triedCount = 0;
    const results = new Map(); // Measured player sources: id -> { samples, error }
    const tried = new Map(); // Sources that played on this page: host key -> entry
    const push = (list, value, limit) => { list.push(value); if (list.length > limit) list.shift(); };
    const playerSources = (video, player) => { const list = video ? ports.declared(video, player) : []; return list.length >= 2 ? list.slice(0, SOURCE_LIMIT) : []; };
    function stop() {
      if (!run) return false;
      const job = run; run = null; job.abort?.(); ports.changed();
      return true;
    }
    function unbind() {
      if (!bound) return;
      for (const [name, listener] of bound.listeners) bound.video.removeEventListener(name, listener);
      bound = null;
    }
    function bind(video) {
      if (bound?.video === video) return;
      unbind(); stop(); results.delete('one');
      if (!video) return;
      const own = { video, playing: !video.paused, ad: false };
      own.listeners = [
        ['playing', () => { own.playing = true; }],
        ['emptied', () => { own.playing = false; }],
        // A stall is a stop nobody asked for: not a seek, not a pause, not the first buffering, not an ad.
        ['waiting', () => {
          if (own.playing && !own.ad && !video.seeking && !video.paused && tried.has(current)) { tried.get(current).stalls += 1; ports.changed(); }
          own.playing = false;
        }]
      ];
      for (const [name, listener] of own.listeners) video.addEventListener(name, listener);
      bound = own;
    }
    function check(video, player, adShowing) {
      const now = ports.page();
      if (page !== null && page !== now) { stop(); results.clear(); tried.clear(); current = ''; triedCount = 0; }
      page = now;
      bind(video || null);
      const traffic = ports.traffic(video, player); // Always read, so an ad's requests are dropped and not counted later.
      if (bound) bound.ad = !!adShowing;
      if (!video || adShowing) return;
      const own = playerSources(video, player).length > 0, direct = ports.direct(video);
      const seen = direct ? [{ key: direct, sure: true, start: true }, ...traffic.filter(item => item.key === direct)] : traffic;
      let dirty = false;
      for (const item of seen) {
        if (!item.key) continue;
        let entry = tried.get(item.key);
        if (!entry) { entry = { id: ports.id(item.key), number: 0, own, requests: 0, samples: [], speeds: [], stalls: 0 }; tried.set(item.key, entry); }
        if (!item.start) entry.requests += 1;
        if (item.ms >= 0) { push(entry.samples, item.ms, SOURCE_HISTORY); dirty = true; }
        if (item.mbps > 0) { push(entry.speeds, item.mbps, SOURCE_HISTORY); dirty = true; }
        if (!item.sure && entry.requests < SOURCE_MIN_REQUESTS) continue;
        if (!entry.number && !entry.own) { entry.number = ++triedCount; dirty = true; }
        if (current !== item.key) { if (current) { results.delete('one'); if (run?.targets[0].id === 'one') stop(); } current = item.key; dirty = true; }
      }
      for (const key of tried.keys()) { if (tried.size <= SOURCE_TRIED_LIMIT) break; if (key !== current) tried.delete(key); }
      if (dirty) ports.changed();
    }
    async function sample(job) {
      for (let round = 0; round < SOURCE_ROUNDS; round++) {
        const due = job.start + round * SOURCE_ROUND_MS - ports.clock();
        if (due > 0) await ports.wait(due);
        for (const target of job.targets) {
          if (run !== job) return;
          if (target.failed) continue;
          const answer = await ports.head(target.url, job);
          if (run !== job) return;
          const result = results.get(target.id);
          if (!answer.error) { if (round > 0) result.samples.push(answer.ms); }
          // One lost answer among good ones is not a refusal; a source that never answered is not asked again.
          else if (!result.samples.length) { result.error = answer.error; target.failed = true; }
          ports.changed();
        }
        if (job.targets.every(target => target.failed)) break;
      }
      if (run !== job) return;
      run = null;
      const played = results.get((job.targets.find(target => target.on) || job.targets[0]).id);
      ports.finished(played.error || 'head'); ports.changed();
    }
    function measure(video, player) {
      if (run || !video) return false;
      const own = playerSources(video, player);
      const targets = (own.length ? own : [{ id: 'one', url: ports.address(video, player), on: true }]).map(item => ({ id: item.id, url: item.url, on: item.on, failed: !item.url }));
      for (const target of targets) results.set(target.id, { samples: [], error: target.failed ? 'no-source' : '' });
      if (targets.every(target => target.failed)) { ports.finished('no-source'); ports.changed(); return true; }
      run = { video, targets, start: ports.clock(), abort: null };
      sample(run); ports.changed();
      return true;
    }
    function apply(op, id, video, player) {
      if (op === 'measure') return measure(video, player);
      if (op === 'stop') return stop();
      if (op !== 'select') return false;
      const target = playerSources(video, player).find(item => item.id === id);
      if (!target || target.on || bound?.ad) return false;
      let chosen = false;
      try { chosen = target.select() === true; } catch (_) {}
      ports.changed();
      return chosen;
    }
    function view(video, player) {
      const none = { n: 0, ms: -1, spread: -1 }, own = playerSources(video, player);
      const passive = tried.has(current) ? summarizeSourceSamples(tried.get(current).samples) : none;
      const rows = !video ? [] : (own.length ? own : [{ id: 'one', label: '', on: true }]).map(item => {
        const result = results.get(item.id), sum = result ? summarizeSourceSamples(result.samples) : none, shown = sum.n ? sum : item.on ? passive : none;
        return { id: item.id, label: item.label, on: !!item.on, ms: shown.ms, spread: shown.spread, n: Math.min(SOURCE_ROUNDS - 1, sum.n), measured: sum.n > 0,
          error: shown.n || !result?.error ? 'none' : result.error };
      });
      const others = [...tried].filter(([, entry]) => entry.number).map(([key, entry]) => {
        const on = key === current, sum = summarizeSourceSamples(entry.samples), shown = sum.n || !on || !rows.length ? sum : rows[0];
        return { id: entry.id, number: entry.number, on, ms: shown.ms, spread: shown.spread, n: Math.min(SOURCE_ROUNDS - 1, sum.n),
          mbps: entry.speeds.length ? Math.round(sourceMedian(entry.speeds) * 10) / 10 : -1, stalls: entry.stalls };
      });
      const left = run ? Math.max(0, Math.min(10, Math.ceil((run.start + (SOURCE_ROUNDS - 1) * SOURCE_ROUND_MS - ports.clock()) / 1000))) : 0;
      return { measuring: !!run, left, player: rows, tried: others };
    }
    return Object.freeze({ apply, check, stop, view });
  }

  // Requests the player has made since the last look. Hls.js keeps the timing of every segment itself; otherwise the
  // browser's own record is used, which only names a time when the server allows it (Timing-Allow-Origin).
  const sourceRequestLogs = new WeakMap(), sourceHlsRead = new WeakMap();
  function sourceSpeed(bytes, ms) { return bytes >= SOURCE_SPEED_MIN_BYTES && ms > 0 ? bytes * 8 / ms / 1000 : -1; }
  function readSourceTraffic(video, player) {
    if (!video) return [];
    const hls = findLibraryPlayer(video, 'hls', player);
    if (hls) {
      const last = sourceHlsRead.get(hls) || 0, found = [];
      for (const level of new Set([hls.levels[hls.currentLevel], hls.levels[hls.loadLevel]])) for (const part of level?.details?.fragments || []) {
        const time = part.stats?.loading;
        if (time?.end > last) found.push({ at: time.end, key: sourceHostKey(part.url), sure: true, ms: time.first >= time.start ? time.first - time.start : -1, mbps: sourceSpeed(part.stats.total, time.end - time.first) });
      }
      found.sort((a, b) => a.at - b.at);
      if (found.length) sourceHlsRead.set(hls, found.at(-1).at);
      return found;
    }
    const view = video.ownerDocument?.defaultView || window;
    let log = sourceRequestLogs.get(view);
    if (!log) {
      log = { items: [], address: '' }; sourceRequestLogs.set(view, log);
      const record = list => {
        for (const entry of list.getEntries()) {
          let path = ''; try { path = new URL(entry.name).pathname; } catch (_) {}
          if (!SOURCE_MEDIA_PATH.test(path)) continue;
          log.address = entry.name;
          if (entry.encodedBodySize > 0 && entry.transferSize === 0) continue; // Answered from the browser's own cache.
          const timed = entry.requestStart > 0 && entry.responseStart >= entry.requestStart;
          log.items.push({ key: sourceHostKey(entry.name), sure: false, ms: timed ? entry.responseStart - entry.requestStart : -1,
            mbps: timed ? sourceSpeed(entry.encodedBodySize, entry.responseEnd - entry.responseStart) : -1 });
          if (log.items.length > 200) log.items.shift();
        }
      };
      // An observer, not the page's list: that list stops growing after a few hundred entries.
      try { new view.PerformanceObserver(record).observe({ type: 'resource', buffered: true }); } catch (_) {}
    }
    return log.items.splice(0);
  }
  function hlsLevelAddress(level) { return level ? level.uri || (Array.isArray(level.url) ? level.url[0] : level.url) || '' : ''; }
  // The address the single measurement asks: the player's own playlist, the element's file, or the last media request.
  function currentSourceAddress(video, player) {
    const hls = findLibraryPlayer(video, 'hls', player);
    const level = hls && hlsLevelAddress(hls.levels[hls.loadLevel] || hls.levels[0]);
    if (level) return level;
    const own = video.currentSrc || video.src || '';
    return /^https?:/.test(own) ? own : sourceRequestLogs.get(video.ownerDocument?.defaultView || window)?.address || '';
  }
  // Hls.js 1.5+ groups backup servers into pathways; hls.levels holds only the active one, its steering part holds all.
  function hlsPathwaySources(hls) {
    const names = Array.isArray(hls.pathways) ? hls.pathways : [], levels = hls.levelController?.steering?.levels;
    if (names.length < 2 || !Array.isArray(levels)) return [];
    const active = hls.levels[0]?.pathwayId, shown = hls.levels[hls.loadLevel] || hls.levels[0];
    return names.map(name => {
      // The same quality on every server, so the answers can be compared.
      const same = levels.filter(level => level.pathwayId === name).sort((a, b) => Math.abs(a.bitrate - shown?.bitrate) - Math.abs(b.bitrate - shown?.bitrate))[0];
      return { id: mediaTrackFingerprint('hls', name), label: /^\.+$/.test(name) ? '' : sourceLabel(name), url: hlsLevelAddress(same), on: name === active,
        select: () => { hls.pathwayPriority = [name, ...names.filter(other => other !== name)]; return hls.levels[0]?.pathwayId === name; } };
    });
  }
  function sourceLabel(value) { return String(value ?? '').replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 40); }
  const videoJsSourceOrders = new WeakMap(), videoJsSourceSwitches = new WeakMap();
  // Video.js keeps a list and plays the first that works. Entries of the same type and quality are backups of each other.
  function videoJsBackupSources(vjs, video) {
    const now = vjs.currentSource?.(), all = vjs.currentSources?.();
    if (!now?.src || !Array.isArray(all)) return [];
    const quality = item => [item.type, item.res, item.label, item.size].join('|');
    const same = [...new Map(all.filter(item => /^https?:/.test(item?.src) && quality(item) === quality(now)).map(item => [item.src, item])).values()];
    if (same.length < 2) return [];
    // A chosen source moves to the front of the player's list; the panel keeps the order it first saw.
    const names = same.map(item => item.src), kept = videoJsSourceOrders.get(vjs);
    const order = kept?.length === names.length && names.every(name => kept.includes(name)) ? kept : names;
    videoJsSourceOrders.set(vjs, order);
    return order.map(name => same.find(item => item.src === name)).map(item => ({ id: mediaTrackFingerprint('vjs', item.src), label: '', url: item.src, on: item.src === now.src,
      select: () => switchVideoJsSource(vjs, video, [item, ...all.filter(other => other !== item)]) }));
  }
  function switchVideoJsSource(vjs, video, list) {
    // A second choice before the first has loaded still returns to the place the user was watching.
    const pending = videoJsSourceSwitches.get(vjs), keep = pending || { time: vjs.currentTime(), paused: video.paused };
    videoJsSourceSwitches.set(vjs, keep);
    vjs.src(list);
    if (!pending) vjs.one('loadedmetadata', () => {
      videoJsSourceSwitches.delete(vjs);
      if (keep.time > 0 && Number.isFinite(vjs.duration())) vjs.currentTime(keep.time);
      if (!keep.paused) vjs.play()?.catch?.(() => {});
    });
    return true;
  }
  function readPlayerSources(video, player) {
    try {
      if (detectDrmStatus(video).isDrm) return [];
      const hls = findLibraryPlayer(video, 'hls', player);
      if (hls) return hlsPathwaySources(hls);
      const vjs = findVideoJsPlayer(video, player);
      return vjs ? videoJsBackupSources(vjs, video) : [];
    } catch (_) { return []; }
  }
  const sourceMeter = createSourceMeter({
    clock: () => performance.now(),
    wait: ms => new Promise(resolve => setTimeout(resolve, ms)),
    head: (url, job) => requestMediaHead(url, abort => { job.abort = abort; }),
    id: key => mediaTrackFingerprint('host', key),
    // Another film on the same page starts over. A frame may rename itself when its server changes, so only the top page counts.
    page: () => window === window.top ? location.pathname : '',
    declared: readPlayerSources, traffic: readSourceTraffic, address: currentSourceAddress,
    direct: video => sourceHostKey(video.currentSrc || ''),
    finished: status => { lastPingStatus = status; },
    changed: () => announceEvent('sourcesChanged')
  });
  window.addEventListener('pagehide', () => sourceMeter.stop());
  // END SOURCE LATENCY

  let lastPingStatus = 'not-tested';
  // Manuel ölçüm: yalnızca HEAD, kimlik bilgisi/referrer yok, GET fallback yok. Yalnız kullanıcı isteğiyle çağrılır.
  async function requestMediaHead(url, onAbort) {
    const controller = new AbortController();
    onAbort?.(() => controller.abort());
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const startTime = performance.now();
      const response = await fetch(url, {
        method: 'HEAD', cache: 'no-store', mode: 'cors', credentials: 'omit',
        referrerPolicy: 'no-referrer', redirect: 'error', signal: controller.signal
      });
      return response.ok ? { ms: performance.now() - startTime } : { error: 'http-rejected' };
    } catch (err) {
      return { error: controller.signal.aborted ? 'timeout' : 'blocked' };
    } finally { clearTimeout(timeout); }
  }

