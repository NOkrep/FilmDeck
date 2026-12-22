  // =========================================================================
  // 📝 GİZLİLİK ODAKLI BELLEK İÇİ TEŞHİS (SABİT OLAY ŞEMASI)
  // =========================================================================
  const DIAGNOSTIC_LOG_BUFFER = [];
  const MAX_LOG_BUFFER_SIZE = 40;

  // Serbest mesaj, URL, hata nesnesi veya iç içe nesne kabul edilmez.
  // Bilinmeyen olay/alanlar kaydedilmez; yalnızca aşağıdaki sayısal alanlar tutulur.
  const DIAGNOSTIC_EVENT_FIELDS = Object.freeze({
    IVS_ATTACHED: [], IVS_CREATED: [], STREAM_DETECTED: [], STREAM_REDIRECTED: [],
    FULLSCREEN_ENTERED: [], FULLSCREEN_EXITED: [], DRM_DETECTED: [],
    SOURCE_SWITCH_STARTED: [], SOURCE_SWITCH_COMPLETED: [], PIP_FAILED: [],
    PIP_ACTIVATION_REQUIRED: [], PIP_POLICY_BLOCKED: [], PIP_NOT_READY: [], PIP_UNSUPPORTED: [],
    WEB_AUDIO_DRM_SKIPPED: [],
    AD_CONTROL_STARTED: [], AD_CONTROL_ENDED: [],
    SPEED_REQUESTED: ['rate'], SPEED_FAILED: [],
    VOLUME_REQUESTED: ['percent'], AUDIO_MODE_CHANGED: ['mono'], SEEK_REQUESTED: ['delta'],
    QUALITY_REQUESTED: ['height'],
    KICK_SPEED_SYNC: ['reactInvoked', 'ivsInvoked'],
    KICK_VOLUME_SYNC: ['reactInvoked', 'ivsInvoked'],
    KICK_SPEED_UI_INVOKED: ['rate'], KICK_SPEED_UI_UNAVAILABLE: [],
    KICK_SYNC_FAILED: [], QUALITY_REJECTED: [],
    TRT_RATE_REAPPLIED: ['rate'], TRT_RATE_GAVE_UP: [], TRT_RATE_INTERCEPTED: ['rate'],
    SUBTITLE_LOADED: [], SUBTITLE_PARSE_EMPTY: [], SUBTITLE_READ_FAILED: [],
    SUBTITLE_OFFSET_CHANGED: ['offsetMs'], SUBTITLE_SYNC_POINT_MARKED: [], SUBTITLE_DRIFT_SET: ['driftMsPerMinute'], SUBTITLE_DRIFT_CLEARED: [],
    SUBTITLE_LINE_ALIGNED: []
  });
  // Repeated − / + presses within a few seconds are one correction; the last value replaces the earlier ones.
  const DIAGNOSTIC_COALESCED_EVENTS = Object.freeze({ SUBTITLE_OFFSET_CHANGED: 5000 });

  function diagnosticNumber(value, min, max, step = 1) {
    return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
      ? Math.round(value / step) * step : null;
  }

  function addDiagnosticLog(level, event, details = {}) {
    if (!Object.prototype.hasOwnProperty.call(DIAGNOSTIC_EVENT_FIELDS, event)) return;
    const safeDetails = {};
    const ranges = {
      rate: [0.25, 3, 0.01], percent: [0, 300, 1], mono: [0, 1, 1],
      delta: [-60, 60, 1], height: [0, 4320, 1],
      reactInvoked: [0, 1, 1], ivsInvoked: [0, 1, 1],
      offsetMs: [-21600000, 21600000, 10], driftMsPerMinute: [-3000, 3000, 1]
    };
    for (const key of DIAGNOSTIC_EVENT_FIELDS[event]) {
      const value = diagnosticNumber(details?.[key], ...ranges[key]);
      if (value !== null) safeDetails[key] = value;
    }
    const now = performance.now(), last = DIAGNOSTIC_LOG_BUFFER[DIAGNOSTIC_LOG_BUFFER.length - 1];
    if (last && last.event === event && Object.hasOwn(DIAGNOSTIC_COALESCED_EVENTS, event) && now - last.at < DIAGNOSTIC_COALESCED_EVENTS[event]) {
      last.at = now; last.details = safeDetails; return;
    }
    DIAGNOSTIC_LOG_BUFFER.push({
      at: now,
      level: ['INFO', 'WARN', 'ERROR'].includes(level) ? level : 'INFO',
      event,
      details: safeDetails
    });
    if (DIAGNOSTIC_LOG_BUFFER.length > MAX_LOG_BUFFER_SIZE) DIAGNOSTIC_LOG_BUFFER.shift();
  }

  function collectDiagnosticEvents() {
    const now = performance.now();
    return DIAGNOSTIC_LOG_BUFFER.slice(-20).map(entry => ({
      ageSeconds: Math.min(3600, Math.max(0, Math.floor((now - entry.at) / 5000) * 5)),
      level: entry.level, event: entry.event, details: { ...entry.details }
    }));
  }

