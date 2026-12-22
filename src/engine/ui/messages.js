  // UI-only gettext catalogue. No page content, subtitle cues or report JSON is translated.
  // Language and original DOM text live only in this frame's RAM.
  const UI_MESSAGES = {
    // Match the fixed suffix before generic patterns; the filename capture is user data.
    '{0} ({1} satır RAM\'de)': '{0} ({1} subtitle cues)',
    'Farklı kalite etiketleri aynı oynatma listesine bağlı. Gerçek görüntü kalitesi etiketlerden farklı olabilir.': 'Different quality labels share the same playlist. Actual image quality may differ from the labels.',
    'PiP için bu videoda onay gerekli.': 'Confirm PiP in this video frame.',
    'PiP Aç': 'Open PiP',
    'Vazgeç': 'Cancel',
    'Gömülü videodaki PiP Aç düğmesine tıklayın.': 'Click Open PiP inside the embedded video.',
    'Bu sayfanın izin politikası PiP kullanımını engelliyor.': 'This page’s permissions policy blocks PiP.',
    'PiP için videonun yüklenmesini bekleyin.': 'Wait for the video to load before opening PiP.',
    'Bu tarayıcı veya oynatıcı PiP API desteği sunmuyor; varsa tarayıcının yerleşik PiP düğmesini kullanın.': 'This browser or player does not expose the PiP API; use the browser’s built-in PiP button if available.',
    'PiP isteği uygulanamadı.': 'The PiP request could not be completed.',
    'Site bilgisini rapora ekle (isteğe bağlı)': 'Include site information in the report (optional)',
    'Sayfa alan adı; tam adres ve içerik yolu eklenmez.': 'Page domain only; full address and content path are excluded.',
    'Oynatıcı çerçevesinin alan adı; ana sitenin adı olmayabilir.': 'Player frame domain; this may differ from the main website.',
    'Açıklama karakter sayısı': 'Comment character count',
    'Paylaşılabilir alan adı bulunamadı.': 'No shareable domain is available.',
    'Gömülü oynatıcı bu isteği desteklemiyor.': 'The embedded player does not support this request.',
    'Gömülü oynatıcı bu isteği uygulayamadı.': 'The embedded player could not apply this request.',
    'Gömülü oynatıcı yanıt vermedi.': 'The embedded player did not respond.',
    'Altyazı yüklü (oynatıcı çerçevesinde).': 'Subtitles loaded (in the player frame).',
    'Altyazı dosyası gömülü oynatıcı için çok büyük.': 'The subtitle file is too large for the embedded player.',
    'Altyazı aktarılıyor...': 'Transferring subtitles…',
    'Video hedefi': 'Video target', 'Otomatik seçim': 'Automatic selection',
    'Video {0} · {1}': 'Video {0} · {1}', 'Video seçimini yenile': 'Refresh video selection',
    'Kalite isteği yok.': 'No quality requested.', 'Bekleniyor': 'Pending', 'Doğrulandı': 'Confirmed',
    'Görüntü eşleşti': 'Decoded video matches', 'Oynatıcı seçti; görüntü bekleniyor': 'Player selected; waiting for video',
    'Doğrulanamadı': 'Not confirmed', 'Reddedildi': 'Rejected',
    'İstenen {0} · oynatılan {1} · Bekleniyor': 'Requested {0} · decoded {1} · Pending',
    'İstenen {0} · oynatılan {1} · Doğrulandı': 'Requested {0} · decoded {1} · Confirmed',
    'İstenen {0} · oynatılan {1} · Görüntü eşleşti': 'Requested {0} · decoded {1} · Decoded video matches',
    'İstenen {0} · oynatılan {1} · Oynatıcı seçti; görüntü bekleniyor': 'Requested {0} · decoded {1} · Player selected; waiting for video',
    'İstenen {0} · oynatılan {1} · Doğrulanamadı': 'Requested {0} · decoded {1} · Not confirmed',
    'İstenen {0} · oynatılan {1} · Reddedildi': 'Requested {0} · decoded {1} · Rejected',
    'Kalite listesi değişti; yeniden seçin.': 'The quality list changed; choose again.',
    'Kaynak menüsü ve oynatıcı seviyeleri birlikte listelenir; tüm kaynakların bulunduğu doğrulanmadı.': 'Source-menu choices and player levels are listed together; completeness is not verified.',
    'Altyazı görünümü': 'Subtitle appearance', 'Yazı boyutu': 'Font size', 'Alt kenardan uzaklık': 'Distance from bottom',
    'Arka plan opaklığı': 'Background opacity', 'Yazı rengi': 'Text colour', 'Beyaz': 'White', 'Sarı': 'Yellow',
    'Görünümü sıfırla': 'Reset appearance',
    'Yazı boyutu katmanda uygulanır; yerel tam ekran/PiP yazısını tarayıcı yönetir.': 'Font size applies to the overlay; the browser controls native fullscreen/PiP text.',
    'Temalar': 'Themes', 'Tema seç': 'Choose a theme', 'Standart / koyu': 'Standard / dark', 'Açık': 'Light',
    'Önceki': 'Previous', 'Sonraki': 'Next', 'Tema {0} / {1}': 'Theme {0} / {1}',
    'Yüksek kontrast açıkken tema renkleri geçici olarak geçersiz kılınır.': 'High contrast temporarily overrides theme colours.',
    'Kontrol grupları': 'Control groups',
    'Oynatıcı': 'Player',
    'Görüntü': 'Picture',
    'Ayarlar': 'Settings',
    'Erişilebilirlik': 'Accessibility',
    'Paneli açık tut': 'Keep panel visible',
    'Büyük yazı ve kontroller': 'Larger text and controls',
    'Yüksek kontrast': 'High contrast',
    'Panel animasyonlarını azalt': 'Reduce panel motion',
    'Bu tercihler sayfa yenilenince sıfırlanır.': 'These preferences reset when the page reloads.',
    'FilmDeck Denetim Masası': 'FilmDeck panel',
    'Dil': 'Language',
    'Dil seçimi yalnızca bu sayfa açıkken tutulur.': 'The language choice lasts only for this page.',
    'Sürüklemek için basılı tutun (Kenarlara 16px yaklaşınca mıknatıslı hizalanır)': 'Drag to move (snaps near screen edges)',
    'Resim İçinde Resim (PiP) Aç/Kapat (Alt+P)': 'Toggle Picture-in-Picture (Alt+P)',
    'Resim İçinde Resim': 'Picture-in-Picture',
    'Klavye Kısayolları': 'Keyboard shortcuts',
    'Paneli Küçült / Büyüt': 'Collapse / expand panel',
    'Paneli Küçült veya Büyüt': 'Collapse or expand panel',
    'Kapat (Ctrl+Shift+S)': 'Close (Ctrl+Shift+S)',
    'Denetim Masasını Kapat': 'Close panel',
    '10s Geri': 'Back 10 seconds',
    '10s İleri': 'Forward 10 seconds',
    'Oynat / Duraklat': 'Play / pause',
    '⏯️ Oynat': '⏯️ Play',
    '▶️ Oynat': '▶️ Play',
    '⏸️ Duraklat': '⏸️ Pause',
    'PiP Aç/Kapat': 'Toggle PiP',
    'Oynatıcıda o an işlenen video piksel boyutu': 'Current decoded video dimensions',
    '🎬 Gerçek: Ölçülüyor...': '🎬 Playing: measuring…',
    'Çözünürlük ve Paketleri Yenile': 'Refresh resolution and quality options',
    'Adaptör:': 'Adapter:',
    'Otomatik': 'Auto',
    'Adaptör Listesini Aç ve Değiştir': 'Choose player adapter',
    'Değiştir ▾': 'Change ▾',
    '🛡️ DRM Korumalı Akış (Güvenli Mod)': '🛡️ DRM protected stream (safe mode)',
    '⚠️ Aktif Oynatıcı Bekleniyor': '⚠️ Waiting for a video',
    'Sayfadaki video henüz başlamadı veya farklı bir çerçeve içinde.': 'The video may not have started or may be inside another frame.',
    '🔄 Yeniden Tara': '🔄 Scan again',
    '📋 Teşhis Raporu': '📋 Diagnostic report',
    '⚡ Oynatma Hızı & Sarma': '⚡ Speed & seeking',
    'Çift tıklayarak 1.0x değerine sıfırlayabilirsiniz ([ / ])': 'Double-click to reset to 1.0x ([ / ])',
    'Oynatma hızı': 'Playback speed',
    '🔊 Ses Seviyesi & Kanallar': '🔊 Volume & channels',
    'Ses (%0-%300 Güçlendirici) • Çift tıklayarak %100\'e sıfırlayın': 'Volume (0–300% boost) • Double-click to reset to 100%',
    'Maksimum %300 Ses Güçlendirici': 'Maximum 300% volume boost',
    '🎬 Akış Paket Kaliteleri': '🎬 Video quality',
    'Paketler...': 'Loading…',
    '🎨 Görüntü Filtreleri & Gece Kalkanı': '🎨 Picture & night mode',
    'Standart': 'Default',
    'Özel': 'Custom',
    '🌙 Gece': '🌙 Night',
    'Parlaklık': 'Brightness',
    'Kontrast': 'Contrast',
    'Doygunluk': 'Saturation',
    'Parlaklık (%50-%150) • Çift tıkla sıfırla': 'Brightness (50–150%) • Double-click to reset',
    'Kontrast (%50-%150) • Çift tıkla sıfırla': 'Contrast (50–150%) • Double-click to reset',
    'Doygunluk (%0-%200) • Çift tıkla sıfırla': 'Saturation (0–200%) • Double-click to reset',
    'Mavi ışığı azaltan sıcak Gece Kalkanı': 'Warm night filter to reduce blue light',
    '🌙 Gece Modu': '🌙 Night mode',
    'Renkleri ters çevir': 'Invert colours',
    '🔄 Ters Renk': '🔄 Invert',
    'Tüm filtreleri sıfırla': 'Reset all filters',
    '♻️ Sıfırla': '♻️ Reset',
    '💬 Harici Altyazı & Senkron': '💬 Subtitles & timing',
    'RAM üzerinden .srt veya .vtt dosyası yükle': 'Load an .srt or .vtt file for this page',
    '📂 .SRT / .VTT Yükle': '📂 Load .SRT / .VTT',
    'Altyazı katmanını göster/gizle': 'Show / hide subtitles',
    '👁️ Altyazı: Açık': '👁️ Subtitles: on',
    '🙈 Altyazı: Gizli': '🙈 Subtitles: hidden',
    'Yüklü altyazı yok (Sıfır Depolama RAM Modu)': 'No subtitles loaded (kept only for this page)',
    'Altyazıyı 100ms geri çek': 'Show subtitles 100 ms earlier',
    'Senkron kaymasını sıfırla': 'Reset subtitle timing',
    '0ms Sıfırla': 'Reset 0 ms',
    'Altyazıyı 100ms ileri al': 'Show subtitles 100 ms later',
    'Klavye Kısayolları & İzin Rehberi': 'Keyboard shortcuts & permissions',
    '⌨️ Kısayollar': '⌨️ Shortcuts',
    'Zenginleştirilmiş teşhis paketini aç': 'Preview a diagnostic report',
    '⚠️ Teşhis': '⚠️ Report',
    'Raporu Kapat': 'Close report',
    '⚠️ Gizlilik Odaklı Teşhis Raporu (v{0})': '⚠️ Privacy-focused diagnostic report (v{0})',
    'Yalnızca sınırlı oynatıcı bilgileri hazırlanır; otomatik gönderim yapılmaz. Otomatik rapor alanlarına adresler, hesap bilgileri, izleme konumu ve sayfa konsolu eklenmez.': 'Only limited player information is prepared; nothing is sent automatically. Automatic report fields exclude addresses, account details, playback position and the page console.',
    'Sorun yaşanan kontrol': 'Which control has a problem?',
    'Seçilmedi': 'Not selected',
    'Video bulma': 'Video detection',
    'Kalite': 'Quality',
    'Hız': 'Speed',
    'Ses': 'Volume',
    'Altyazı': 'Subtitles',
    'Kontrol paneli': 'Control panel',
    'Kendi açıklamamı rapora ekle (isteğe bağlı)': 'Include my comment in the report (optional)',
    'İsteğe bağlı açıklama': 'Optional comment',
    'Ad, e-posta, adres, bağlantı veya hesap bilgisi yazmayın.': 'Do not include names, email addresses, URLs or account details.',
    'Açıklamanız otomatik anonimleştirilmez. Paylaşmadan önce aşağıdaki raporu kontrol edin. Bu panel sayfanın içinde çalışır; yazdığınız açıklama sayfanın betiklerinden gizlenmez. GitHub hesabınızı paylaşımınıza bağlayabilir.': 'Your comment is not automatically anonymised. Review the report below before sharing. This panel runs inside the page; comments are not hidden from page scripts. GitHub can associate your submission with your account.',
    'Sorun çözüldüğünde bu issue’nun / raporun silinmesini talep ediyorum.': 'I request deletion of this issue / report after the problem is resolved.',
    'Bu seçim yalnızca bir talep ekler. Silme işlemi platformun olanaklarına ve yetkili kişinin işlemine bağlıdır; otomatik silme veya kopyaların kaldırılması garanti edilmez.': 'This adds a request only. Deletion depends on the platform and an authorised maintainer; automatic deletion or removal of copies is not guaranteed.',
    '📋 JSON Kopyala': '📋 Copy JSON',
    'Kopyala ve GitHub’da aç': 'Copy and open on GitHub',
    'Rapor panoya kopyalandı. Açılan formun ilk alanına yapıştırın.': 'Report copied. Paste it into the first field of the form that opened.',
    'Rapor panoya kopyalandı. Açılan formun ilk alanına yapıştırın; silme talebi kutusunu da işaretleyin.': 'Report copied. Paste it into the first field of the form that opened, and tick the deletion request box there too.',
    'Kopyalanamadı. Önizlemedeki JSON’u seçip elle kopyalayın, sonra açılan forma yapıştırın.': 'Copy failed. Select the JSON in the preview, copy it manually and paste it into the form that opened.',
    'Teşhis JSON panoya kopyalandı!': 'Diagnostic JSON copied!',
    'Kopyalanamadı. Önizlemedeki JSON’u seçip elle kopyalayın.': 'Copy failed. Select the JSON in the preview and copy it manually.',
    '🔐 İzinler & Klavye Kısayolları Rehberi (v{0})': '🔐 Permissions & keyboard shortcuts (v{0})',
    '⌨️ Aktif Klavye Kısayolları': '⌨️ Available keyboard shortcuts',
    've': 'and',
    ': Oynatma hızını 0.25x azalt / artır': ': Decrease / increase playback speed by 0.25x',
    ': Oynatma hızını 1.0x değerine sıfırla': ': Reset playback speed to 1.0x',
    ': Stereo / Mono ses kanalı geçişi': ': Switch between stereo and mono',
    ': Sesi %10 artır / azalt (%300 Booster dahil)': ': Increase / decrease volume by 10% (up to 300% boost)',
    ': Sonraki akış kalitesine geç': ': Select the next video quality',
    ': Resim İçinde Resim (PiP) aç / kapat': ': Toggle Picture-in-Picture (PiP)',
    ': Kontrol panelini gizle / göster': ': Hide / show the panel',
    'Çift Tıklama': 'Double-click',
    ': Herhangi bir slider\'a çift tıklayarak sıfırlayın': ': Double-click a slider to reset it',
    '🌐 Tarayıcı Site Erişimi ({0})': '🌐 Browser site access ({0})',
    'Araç çubuğundaki NOk simgesine tıklayarak veya sağ tıklayıp "Bu Siteye Erişebilir" seçeneğini aktif ederek tüm oynatıcı kancalarını çalıştırabilirsiniz.': 'Click the NOk toolbar icon to activate the player controls. If access is restricted, check the extension’s site access settings in your browser.',
    'Tamam, Kapat': 'OK, close',
    '⚡ Otomatik (Önerilen)': '⚡ Automatic (recommended)',
    'Akıllı': 'Automatic',
    'Sistem sayfayı ve oynatıcı prototiplerini analiz ederek en uygun adaptörü otomatik seçer.': 'Automatically selects an adapter for the current player.',
    'Siteye özel derin API/Ağ kancası': 'Site-specific player integration',
    'Oynatıcı kütüphanesi API kancası': 'Player library integration',
    'Evrensel HTML5 ve Shadow DOM tarayıcısı': 'Universal HTML5 and Shadow DOM detection',
    '🧩 Oynatıcı Adaptörü Seçimi (Basamaklı Hat)': '🧩 Choose player adapter',
    'Kapat': 'Close',
    'Adaptör: Otomatik Mod': 'Adapter: automatic mode',
    'Adaptör: {0}': 'Adapter: {0}',
    'YouTube Oynatıcı (Tier 2)': 'YouTube player (Tier 2)',
    'Video.js Kütüphanesi (Tier 2)': 'Video.js library (Tier 2)',
    'Hls.js Kütüphanesi (Tier 2)': 'Hls.js library (Tier 2)',
    'Evrensel HTML5 & Shadow DOM (Tier 3)': 'Universal HTML5 & Shadow DOM (Tier 3)',
    '🛡️ DRM / EME Korumalı Akış Bilgilendirmesi': '🛡️ DRM / EME protected stream',
    'Bu video akışı': 'This video stream uses',
    'ile şifrelenmiştir. Donanım ses kesintisini önlemek adına Web Audio API ses yükselticisi (%300) devre dışı bırakılmış olup yerel ses (%100), hız, görüntü filtreleri ve altyazı kontrolleri aktif tutulmuştur.': 'encryption. To protect audio playback, Web Audio boosting is disabled. Native volume (up to 100%), speed, picture filters and subtitles remain available.',
    'Anladım, Kapat': 'Understood, close',
    '🛡️ DRM Korumalı Akış ({0})': '🛡️ DRM protected stream ({0})',
    'FilmDeck Aktif (v{0})': 'FilmDeck active (v{0})',
    '🎬 {0}: Tampon dolduruluyor...': '🎬 {0}: buffering…',
    '✅ {0} Kilitlendi (Akıcı Oynatılıyor)': '✅ {0} locked (playing)',
    'PuhuTV: {0} (Kilitlendi)': 'PuhuTV: {0} (locked)',
    'Kick: {0} (Kilitlendi)': 'Kick: {0} (locked)',
    'Video.js: {0} istendi': 'Video.js: {0} requested',
    'Shaka: {0} istendi': 'Shaka: {0} requested',
    '🎬 Gerçek: {0}': '🎬 Playing: {0}',
    '⏳ {0} Uygulanıyor ({1})': '⏳ Applying {0} ({1})',
    '🎬 Çözünürlük: Bekleniyor...': '🎬 Resolution: waiting…',
    'PiP için aktif video bulunamadı': 'No active video found for PiP',
    '🖼️ PiP Modundan Çıkıldı': '🖼️ Exited PiP',
    '🖼️ Resim İçinde Resim (PiP) Aktif': '🖼️ Picture-in-Picture active',
    '🖼️ PiP Modu: {0}': '🖼️ PiP mode: {0}',
    'Firefox: PiP için videonun üzerindeki yerleşik PiP düğmesini kullanın': 'Firefox: use the built-in PiP button on the video',
    'Tarayıcınız bu videoda PiP API desteklemiyor': 'Your browser does not support the PiP API for this video',
    'PiP açılamadı (Video henüz hazır olmayabilir)': 'Could not open PiP (the video may not be ready)',
    '🎨 Görüntü Filtreleri Sıfırlandı': '🎨 Picture filters reset',
    'Önce bir .srt veya .vtt altyazı dosyası yükleyin': 'Load an .srt or .vtt subtitle file first',
    '💬 Altyazı Senkronu: {0}ms': '💬 Subtitle offset: {0} ms',
    '💬 Altyazı Senkronu: {0}': '💬 Subtitle offset: {0}',
    'Video elementi bulunamadı': 'No video element found',
    'TRT hız kilidi açık. Panelden 1x seçerek veya hız çubuğuna çift tıklayarak kapatın.': 'TRT speed lock is on. Select 1x in the panel or double-click the speed slider to release it.',
    '⚡ Hız: {0}x': '⚡ Speed: {0}x',
    'Ses: %{0} (DRM: Yerel %100 Limiti)': 'Volume: {0}% (DRM: native 100% limit)',
    'Ses: %{0} (+{1}% Booster)': 'Volume: {0}% (+{1}% boost)',
    '(🛡️ DRM: Yerel %100 Limiti)': '(🛡️ DRM: native 100% limit)',
    '🔊 Ses: %{0} (🛡️ DRM: Yerel %100 Limiti)': '🔊 Volume: {0}% (🛡️ DRM: native 100% limit)',
    '🔊 Ses: %{0} (🚀 +{1}% Booster)': '🔊 Volume: {0}% (🚀 +{1}% boost)',
    '🔊 Ses: %{0}': '🔊 Volume: {0}%',
    'Ses Modu: Mono (Birleşik Kanal)': 'Audio mode: Mono (combined channels)',
    'Ses Modu: Stereo (Çift Kanal)': 'Audio mode: Stereo (two channels)',
    'Ses Modu: 🎛️ Mono (Birleşik Kanal)': 'Audio mode: 🎛️ Mono (combined channels)',
    'Ses Modu: 🎧 Stereo (Çift Kanal)': 'Audio mode: 🎧 Stereo (two channels)',
    '🎛️ Mono (Birleşik Kanal)': '🎛️ Mono (combined channels)',
    '🎧 Stereo (Çift Kanal)': '🎧 Stereo (two channels)',
    'Ses Modu: {0}': 'Audio mode: {0}',
    '+{0}s İleri': '+{0}s forward',
    '{0}s Geri': '{0}s back',
    'Bu oynatıcıda kalite seçimi uygulanamadı.': 'Could not apply this quality selection.',
    '1 seviye': '1 level',
    '{0} seviye': '{0} levels',
    'Oynatıcı 1 seviye bildiriyor; kaynakta başka kalite olup olmadığı doğrulanmadı.': 'The player reports one level; other source qualities have not been ruled out.',
    'Oynatıcının bildirdiği seviyeler. “Oynatılan” etiketi anlık görüntü ölçümüdür.': 'Levels reported by the player. “Playing” refers to the current decoded resolution.',
    'Bu oynatıcıda kullanılabilir kalite kontrolü bulunamadı.': 'No quality control is available for this player.',
    'Çözünürlük akışta belirtilmemiş; değer oynatılan videodan ölçüldü. Başka bir kalite seçeneği anlamına gelmez.': 'The stream does not declare a resolution; this value comes from the playing video and is not another quality option.',
    '{0}p · oynatılan': '{0}p · playing',
    '{0} Mb/sn': '{0} Mb/s',
    'Seviye {0}': 'Level {0}',
    '🎬 Doğal Akış ({0}p)': '🎬 Original stream ({0}p)',
    '⚡ Yüksek Bitrate (HD Zorla)': '⚡ High bitrate (force HD)',
    '360p (Düşük)': '360p (low)',
    '240p (Düşük)': '240p (low)',
    '144p (Mobil)': '144p (mobile)',
    '{0} (Düşük) • {1}p': '{0} (low) • {1}p',
    '{0} (Mobil) • {1}p': '{0} (mobile) • {1}p',
    '🚀 1080p FHD MNCDN akışı aranıyor...': '🚀 Looking for a 1080p FHD MNCDN stream…',
    '1080p FHD MNCDN akışı için sayfa yenileniyor...': 'Reloading for the 1080p FHD MNCDN stream…',
    '🚀 1080p kaynağını yeniden dene': '🚀 Retry 1080p source',
    'Alternatif 1080p kaynağını yeniden dener; gerekirse sayfayı yeniler. Yenileme bellek içi ayarları ve altyazıları sıfırlar.': 'Retry the alternate 1080p source; reloads if needed. Reloading clears in-memory settings and subtitles.',
    'Video bulunamadı': 'No video found',
    '⌨️ Klavye Kısayolları Aktif': '⌨️ Keyboard shortcuts on',
    '🔇 Klavye Kısayolları Devre Dışı': '🔇 Keyboard shortcuts off',
    'Klavye Kısayolları Devre Dışı': 'Keyboard shortcuts off',
    '🎨 Filtre %100 değerine sıfırlandı': '🎨 Filter reset to 100%',
    '🌙 Gece Kalkanı Aktif': '🌙 Night mode on',
    '☀️ Gece Kalkanı Kapatıldı': '☀️ Night mode off',
    '🔄 Ters Renk Modu Aktif': '🔄 Inverted colours on',
    '🔄 Ters Renk Kapatıldı': '🔄 Inverted colours off',
    'Geçerli altyazı satırı okunamadı. SRT/VTT biçimini kontrol edin.': 'No valid cues found. Check the SRT/VTT format.',
    'Altyazı yüklenemedi: geçerli zamanlanmış satır bulunamadı.': 'Could not load subtitles: no valid timed cues found.',
    '✅ {0} ({1} satır RAM\'de)': '✅ {0} ({1} subtitle cues)',
    '💬 Altyazı Yüklendi: {0} satır': '💬 Subtitles loaded: {0} cues',
    'Altyazı dosyası okunamadı.': 'Could not read the subtitle file.',
    '💬 Altyazı Senkronu Sıfırlandı (0ms)': '💬 Subtitle timing reset (0 ms)',
    '🎬 Güncellendi: {0}': '🎬 Updated: {0}',
    '🎬 Video başarıyla yakalandı!': '🎬 Video found!',
    'Video henüz bulunamadı': 'No video found yet',
    'Ölçülüyor...': 'Measuring…',
    'Hakkında': 'About',
    'FilmDeck Hakkında': 'About FilmDeck',
    'Sürüm {0}': 'Version {0}',
    'Video ve altyazı kontrolleri.': 'Video and subtitle controls.',
    'GPL-3.0 lisansı · Kaynak kodu': 'GPL-3.0 license · Source code',
    'Altyazı gizli.': 'Subtitles are hidden.',
    'Video bulunamadı; altyazı video gelince görünür.': 'No video found; subtitles appear when one arrives.',
    'Video görünür alanda değil; altyazı video görününce çıkar.': 'The video is off screen; subtitles appear when it is visible.',
    'Altyazı tarayıcının kendi oynatıcı yüzeyinde gösteriliyor.': 'Subtitles are showing on the browser’s own player surface.',
    'Video yükleniyor; altyazı video ilerleyince görünür.': 'The video is loading; subtitles appear when it moves on.',
    'Bu dosyanın satırları bitti; video dosyadan uzun olabilir.': 'This file has no more lines; the video may be longer than the file.',
    'Şu an satır yok. Sıradaki satır {0} sonra.': 'No line right now. Next line in {0}.',
    'Siteye özel bağlantı: hız, ses ve kalite sitenin kendi oynatıcısı üzerinden kontrol edilir.': 'Site-specific connection: speed, volume and quality go through the site’s own player.',
    'Oynatıcı kütüphanesi bağlantısı: kalite listesi oynatıcının bildirdiği seviyelerden gelir.': 'Player library connection: the quality list comes from the levels the player reports.',
    'Evrensel mod: yalnız sayfadaki video öğesi kontrol edilir; kalite seçeneği olmayabilir.': 'Universal mode: only the page’s video element is controlled; quality options may be unavailable.',
    'İstek oynatıcıya iletildi, sonucu bekleniyor.': 'The request reached the player; waiting for the result.',
    'Oynatıcı bu seçimi doğruladı.': 'The player confirmed this choice.',
    'Oynatılan görüntünün çözünürlüğü istenenle eşleşiyor.': 'The resolution being played matches the request.',
    'Oynatıcı bu seviyeyi seçti; görüntünün değiştiği henüz görülmedi.': 'The player selected this level; the picture has not been seen to change yet.',
    'Görüntü beklenen sürede istenen kaliteye geçmedi. Oynatıcı yine de sonradan geçebilir.': 'The picture did not reach this quality in the expected time. The player may still switch later.',
    'Oynatıcı bu seçimi uygulamadı.': 'The player did not apply this choice.',
    'Video kare atlıyor. Panel animasyonları kapatılsın ve görüntü filtreleri sıfırlansın mı?': 'The video is dropping frames. Turn off panel animations and reset picture filters?',
    'Video kare atlıyor. Panel animasyonları kapatılsın mı?': 'The video is dropping frames. Turn off panel animations?',
    'Video kare atlıyor. Görüntü filtreleri sıfırlansın mı?': 'The video is dropping frames. Reset picture filters?',
    'Evet': 'Yes',
    'Hayır': 'No',
    'FilmDeck araç çubuğu': 'FilmDeck toolbar',
    'FilmDeck: taşımak için sürükleyin': 'FilmDeck: drag to move',
    'FilmDeck\'i kapat': 'Close FilmDeck',
    'FilmDeck\'i kapat (Ctrl+Shift+S)': 'Close FilmDeck (Ctrl+Shift+S)',
    'Resim içinde resim': 'Picture in picture',
    'Resim içinde resim (Alt+P)': 'Picture in picture (Alt+P)',
    'Klavye kısayolları': 'Keyboard shortcuts',
    'Klavye kısayolları açık': 'Keyboard shortcuts on',
    'Klavye kısayolları kapalı': 'Keyboard shortcuts off',
    'Sorun bildir': 'Report a problem',
    'Hız ([ / ], fare tekerleği)': 'Speed ([ / ], mouse wheel)',
    'Sarma': 'Seek',
    'Geri sar': 'Seek back',
    'İleri sar': 'Seek forward',
    'Geri sar: {0} sn': 'Back {0} s',
    'İleri sar: {0} sn': 'Forward {0} s',
    'Sarma adımı (fare tekerleği)': 'Seek step (mouse wheel)',
    'Ok adımı': 'Arrow step',
    'Hemen atla': 'Jump now',
    'Ses (Shift+↑/↓, fare tekerleği)': 'Volume (Shift+↑/↓, mouse wheel)',
    'Ses ve kanallar': 'Volume & channels',
    'Video kalitesi': 'Video quality',
    'Video kalitesi (Alt+Q)': 'Video quality (Alt+Q)',
    'Oynatıcının bildirdiği seçenekler': 'Options reported by the player',
    'Oynatıcı tespiti': 'Player detection',
    'Adaptör': 'Adapter',
    'Değiştir': 'Change',
    'Oynatılıyor {0}': 'Playing {0}',
    'Çözünürlük bekleniyor': 'Waiting for the resolution',
    'Yenile': 'Refresh',
    'Grup: {0} · çift tıkla: liste · tekerlek: değiştir': 'Group: {0} · double-click: list · wheel: switch',
    'Gruplar': 'Groups',
    'Yazı ve denetim boyutu': 'Text and control size',
    'Pencere bu boyut için dar': 'The window is too narrow for this size',
    'Dosya yükle': 'Load file',
    'Altyazı dosyası yükle · .srt ve .vtt · yalnız bu sayfada tutulur': 'Load a subtitle file · .srt and .vtt · kept only for this page',
    'Görünür': 'Shown',
    'Gizli': 'Hidden',
    'Altyazıyı göster veya gizle': 'Show or hide subtitles',
    'Altyazı zamanlaması': 'Subtitle timing',
    'Altyazıyı erken göster': 'Show subtitles earlier',
    'Altyazıyı geç göster': 'Show subtitles later',
    'Altyazıyı {0} ms erken göster': 'Show subtitles {0} ms earlier',
    'Altyazıyı {0} ms geç göster': 'Show subtitles {0} ms later',
    'Zamanlama adımı (fare tekerleği)': 'Timing step (mouse wheel)',
    '− ve + adımı': 'Step for − and +',
    'Şu anki kayma': 'Current offset',
    'Kayma düzeltmesi açık: her 10 dakikada {0} sn': 'Drift correction on: {0} s every 10 minutes',
    'Kayma {0} · zamanla düzeltiliyor': 'Offset {0} · drift corrected',
    'Kayma {0}': 'Offset {0}',
    'Zamanla kayma': 'Drift over time',
    'Ses parçası': 'Audio track',
    'Ses kanalı': 'Audio channel',
    'Videonun kendi altyazısı': "The video's own subtitles",
    'Videonun altyazısı': 'Video subtitles',
    'Kapalı': 'Off',
    'Parça {0}': 'Track {0}',
    'Oynatıcının sunduğu parçalar; yüklediğiniz dosyadan ayrıdır.': 'Tracks offered by the player; separate from a file you load.',
    'Ses parçası: {0}': 'Audio track: {0}',
    'Oynatıcının bildirdiği parçalar; FilmDeck yeni parça eklemez.': 'Tracks the player reports; FilmDeck does not add new ones.',
    'Videonun altyazısı: {0}': 'Video subtitles: {0}',
    'Bu parça seçilemedi.': 'This track could not be selected.',
    // Loop / A–B range (Y4).
    'Döngü': 'Loop',
    'Döngü ayarları': 'Loop settings',
    'Döngüyü duraklat (A ve B kalır)': 'Pause the loop (A and B stay)',
    'Döngüyü sürdür': 'Resume the loop',
    'Sürdür': 'Resume',
    'Duraklatıldı': 'Paused',
    '{0} sn · duraklatıldı': '{0} s · paused',
    'Tüm video · duraklatıldı': 'Whole video · paused',
    'Döngü aralığı': 'Loop range',
    'Son kısmı tekrarla': 'Repeat the last…',
    'Tüm video': 'Whole video',
    'Tümü': 'Whole',
    'Şimdi': 'Now',
    'Temizle': 'Clear',
    'Ayarlanmadı': 'Not set',
    'Diğer noktayı işaretleyin': 'Mark the other point',
    '{0} sn · {1} kez tekrarlandı': '{0} s · repeated {1}×',
    'Tüm video · {0} kez tekrarlandı': 'Whole video · repeated {0}×',
    'A noktası': 'Point A',
    'B noktası': 'Point B',
    'A noktasını şu anki zamana koy': 'Set point A to the current time',
    'B noktasını şu anki zamana koy': 'Set point B to the current time',
    'A noktasını sil': 'Remove point A',
    'B noktasını sil': 'Remove point B',
    'A: 1 sn geri': 'A: 1 s back',
    'A: 1 sn ileri': 'A: 1 s forward',
    'B: 1 sn geri': 'B: 1 s back',
    'B: 1 sn ileri': 'B: 1 s forward',
    'Döngüyü temizle': 'Clear the loop',
    'Döngü kapandı: reklam başladı.': 'Loop ended: an ad started.',
    'Döngü kapandı: video değişti.': 'Loop ended: the video changed.',
    'A ile B arasında en az 1 saniye olmalı.': 'A and B must be at least 1 second apart.',
    'Bu videoda döngü kurulamıyor.': 'This video cannot loop.',
    // Source latency (Y8).
    'Kaynaklar': 'Sources',
    'Kaynakların yanıt süresi; ağ pingi değildir': 'Response time of the sources; not a network ping',
    'Bu oynatıcının kaynakları': 'Sources of this player',
    'Bu oynatıcı tek kaynak sunuyor. Sitenin menüsünden sunucu değiştirirseniz buraya eklenir.': 'This player offers one source. If you switch servers in the site’s menu, they are added here.',
    'Bu sayfada denenenler': 'Tried on this page',
    'İzlerken ölçüldü. Birine dönmek için sitenin kendi menüsünü kullanın.': 'Measured while you watched. To go back to one, use the site’s own menu.',
    'Sunucu {0}': 'Server {0}',
    'Kaynak {0}': 'Source {0}',
    'Oynuyor': 'Playing',
    'En hızlı': 'Quickest',
    'bekliyor': 'waiting',
    'ölçülmedi': 'not measured',
    'Yaklaşık 10 sn': 'About 10 s',
    'Ölçülüyor… {0} sn kaldı': 'Measuring… {0} s left',
    'Kaynak başına 5 örnek, 10 sn': '5 samples each, 10 s',
    'Ölç': 'Measure',
    'Yeniden ölç': 'Measure again',
    'Durdur': 'Stop',
    '{0} takılma': '{0} stalls',
    'takılma yok': 'no stalls',
    'Bu site zamanlamayı gizliyor': 'This site hides its timing',
    'Ölçülebilir medya isteği görünmüyor': 'No measurable media request is visible',
    'Sunucu ölçümü reddetti': 'Server refused the measurement',
    '4 saniyede yanıt gelmedi': 'No answer within 4 seconds',
    'Sunucu veya tarayıcı ölçüme izin vermedi': 'The server or browser did not allow the measurement',
    'Kaynak değiştirildi.': 'Source changed.',
    'Oynatıcı bu kaynağa geçmedi.': 'The player did not switch to this source.',
    'Uygula': 'Apply',
    'Kaymayı yaz (− erken, + geç)': 'Type the offset (− earlier, + later)',
    'örn. -41:35 veya +2.5': 'e.g. -41:35 or +2.5',
    'Kaymayı yaz veya satır seç': 'Type the offset or pick a line',
    'Şu an bu satır': 'Now this line',
    'Satır ara': 'Search lines',
    'Altyazı satırları': 'Subtitle lines',
    'Duyduğunuz bir kelimeyi yazın': 'Type a word you hear',
    'Şu an duyduğunuz satırı seçin; altyazı o satırdan devam eder.': 'Pick the line you hear now; the subtitles continue from that line.',
    'Eşleşen satır yok.': 'No matching line.',
    'Satırlar oynatıcı çerçevesinde; listelemek için dosyayı bu panelden yeniden yükleyin.': 'The lines are in the player frame; load the file again from this panel to list them.',
    'Kayma anlaşılamadı. Örnek: -41:35, +2.5 veya -2500ms': 'Offset not understood. Examples: -41:35, +2.5 or -2500ms',
    'Zamanla kayma düzeltmesi': 'Drift correction',
    '1. noktayı kaydet': 'Save point 1',
    '2. noktayı kaydet': 'Save point 2',
    'Düzeltmeyi kaldır': 'Remove correction',
    'Altyazı zamanla kayıyorsa: doğruyken 1. noktayı kaydedin, kayınca − / + ile düzeltip 2. noktayı kaydedin.':
      'If the subtitles drift over time: save point 1 while they match, then fix them with − / + once they drift and save point 2.',
    '1. nokta {0} anında kaydedildi. Altyazı kayınca − / + ile düzeltip 2. noktayı kaydedin.':
      'Point 1 saved at {0}. Once the subtitles drift, fix them with − / + and save point 2.',
    'Düzeltme açık: her 10 dakikada {0} sn': 'Correction on: {0} s every 10 minutes',
    '1. nokta kaydedildi. Altyazı kayınca − / + ile düzeltip 2. noktayı kaydedin.': 'Point 1 saved. Once the subtitles drift, fix them with − / + and save point 2.',
    '2. nokta 1. noktadan en az 1 dakika uzakta olmalı.': 'Point 2 must be at least 1 minute away from point 1.',
    'İki noktada kayma aynı; zamanla kayma yok.': 'The offset is the same at both points; there is no drift.',
    'Kayma çok hızlı; dosya bu videoya ait olmayabilir.': 'The drift is too fast; the file may belong to another video.',
    '💬 Kayma düzeltmesi açık: her 10 dakikada {0} sn': '💬 Drift correction on: {0} s every 10 minutes',
    'Görünüm': 'Appearance',
    'Görüntü ve gece': 'Picture & night',
    'Görüntü ve gece modu': 'Picture & night mode',
    'Görüntü filtreleri ve gece modu': 'Picture filters and night mode',
    'Filtreler': 'Filters',
    'Tümünü sıfırla': 'Reset all',
    'Gece modu': 'Night mode',
    'Ters renk': 'Invert',
    'Tema': 'Theme',
    'Tüm temalar': 'All themes',
    'Dil (fare tekerleği: önceki/sonraki)': 'Language (mouse wheel: previous/next)',
    'Tema (fare tekerleği: önceki/sonraki)': 'Theme (mouse wheel: previous/next)',
    'Yardım': 'Help',
    'Kısayollar ve izinler': 'Shortcuts & permissions',
    'Tuşlar ve site erişimi rehberi': 'Guide to keys and site access',
    'Gizliliği koruyan teşhis raporu': 'Privacy-focused diagnostic report',
    'Sürüm {0} · GPL-3.0': 'Version {0} · GPL-3.0',
    'Kaynak kodu': 'Source code',
    'EME Korumalı (Widevine / FairPlay)': 'EME protected (Widevine / FairPlay)',
    'Korumalı akış': 'Protected stream',
    'DRM korumalı akış: kalkanlı ayarlar sınırlı · ayrıntı için tıkla': 'DRM-protected stream: settings with a shield are limited · click for details',
    'Video kalitesi (Alt+Q) · 1080p kaynağını yeniden deneme seçeneği var': 'Video quality (Alt+Q) · a 1080p source retry is available',
    'Oynat / duraklat': 'Play / pause',
    'Stereo: sol ve sağ ayrı kalır · Mono: iki kanal iki kulakta, tek kulakla dinlemeye uygun': 'Stereo: left and right stay separate · Mono: both channels in both ears, good for one ear',
    'Açık tut': 'Keep visible',
    'Kolay okunur düzen': 'Easy-read layout',
    'Hareketi azalt': 'Reduce motion',
    'Araç çubuğu izlerken solmadan ekranda kalır': 'The toolbar stays on screen instead of fading while you watch',
    'Klasik paneli gösterir; araç çubuğuna oradaki Erişilebilirlik bölümünden dönülür': 'Shows the classic panel; its Accessibility section brings the toolbar back',
    'Tema renklerini geçici olarak yüksek kontrastlı renklerle değiştirir': 'Temporarily replaces theme colours with high-contrast ones',
    'Panel animasyonlarını kapatır': 'Turns off panel animations',
    'Bu tercihler sayfa yenilenince sıfırlanır · klavye kısayolları: soldaki tuş simgesi': 'These preferences reset when the page reloads · keyboard shortcuts: the key icon on the left'
  };
  const plainUiLabel = value => String(value).replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '');
  // Keep legacy message keys for existing feedback; control labels no longer need emoji prefixes.
  for (const [key, value] of Object.entries(UI_MESSAGES)) {
    const plain = plainUiLabel(key);
    if (plain !== key && !Object.hasOwn(UI_MESSAGES, plain)) UI_MESSAGES[plain] = plainUiLabel(value);
  }
  const UI_ICON_PATHS = {
    // GitHub mark: logo usage guidelines and source are in THIRD_PARTY_NOTICES.md.
    github: '<path fill="currentColor" stroke="none" d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943"/>',
    pip: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="11" y="11" width="7" height="5" rx="1"/>',
    minus: '<path d="M5 12h14"/>', plus: '<path d="M5 12h14M12 5v14"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
    speed: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    volume: '<path d="M11 4 6 8H3v8h3l5 4ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3Z"/>',
    subtitles: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h4m2 0h4M7 14h7m2 0h1"/>',
    sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
    refresh: '<path d="M5 8a7.5 7.5 0 0 1 12.6-3L20 8M20 3v5h-5M19 16a7.5 7.5 0 0 1-12.6 3L4 16M4 21v-5h5"/>',
    reset: '<path d="M4 9a8.5 8.5 0 1 1-.5 7M4 4v5h5"/>',
    lockKeyhole: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1.2"/><path d="M12 16.2V18"/>',
    puzzle: '<path d="M8 3h4v2a2 2 0 1 0 4 0V3h5v5h-2a2 2 0 1 0 0 4h2v9h-7v-2a2 2 0 1 0-4 0v2H3v-7h2a2 2 0 1 0 0-4H3V3h5Z"/>',
    folder: '<path d="M3 7V5h6l2 2h10v13H3Z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-2.6 3.4M6.6 6.6C3.7 8.4 2 12 2 12s4 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m3 3 18 18"/>',
    headphones: '<path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="12" width="4" height="8" rx="2"/><rect x="17" y="12" width="4" height="8" rx="2"/>',
    // Mono: one source sending sound to both sides (user choice; echoes the one/two-circle channel convention).
    monoSource: '<circle cx="12" cy="12" r="3.4"/><path d="M6.8 9a4.2 4.2 0 0 0 0 6M17.2 9a4.2 4.2 0 0 1 0 6M3.8 6.6a7.6 7.6 0 0 0 0 10.8M20.2 6.6a7.6 7.6 0 0 1 0 10.8"/>',
    rewind: '<path d="m11 5-8 7 8 7Zm10 0-8 7 8 7Z"/>',
    forward: '<path d="m3 5 8 7-8 7Zm10 0 8 7-8 7Z"/>',
    play: '<path d="m7 4 14 8-14 8Z"/>',
    pause: '<path d="M8 4v16M16 4v16"/>',
    keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h1m4 0h1m4 0h1M6 13h1m4 0h1m4 0h1M7 16h10"/>',
    globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    report: '<path d="M5 3h10l4 4v14H5Z"/><path d="M14 3v5h5M9 12h6m-6 4h6"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    signal: '<path d="M4 19h1M8 15v4m4-8v8m4-12v12m4-16v16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
    contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 7h6m-6 5h9m-9 5h6"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-4 2 2 0 0 1 1-4h3c4 0 4-10-6-10Z"/><path d="M7 9h.01M10 6h.01M15 6h.01M18 9h.01"/>',
    moon: '<path d="M20 14A8 8 0 0 1 10 4a9 9 0 1 0 10 10Z"/>',
    shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/>',
    warning: '<path d="m12 3 10 18H2Z"/><path d="M12 9v5m0 3h.01"/>',
    chevron: '<path d="m7 10 5 5 5-5"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    typeface: '<path d="M4 18 9 6l5 12M6 14h6M14 18l3.5-8 3.5 8M15.2 15.5h4.6"/>',
    access: '<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5l7 1.5 7-1.5M12 10v5l-3 6m3-6 3 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    pin: '<path d="M9 3h6l-1 6 4 4H6l4-4Z"/><path d="M12 13v8"/>',
    left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>', check: '<path d="m5 12 5 5 9-10"/>',
    wave: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
    // Audio track: sound-wave bars (user choice, 18 Dec 2026); headphones stays with Stereo/Mono.
    audioTrack: '<path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3"/>'
  };
  function uiIcon(name) {
    if (!Object.hasOwn(UI_ICON_PATHS, name)) return '';
    return `<svg class="pvc-ui-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" data-pvc-icon="${name}" data-pvc-i18n-skip>${UI_ICON_PATHS[name]}</svg>`;
  }
  // Called only with fixed product labels, never page, report or subtitle content.
  function uiLabel(icon, text) {
    return `${uiIcon(icon)}<span data-pvc-ui-label>${text}</span>`;
  }
  // Five moving squares beside a text that says what is awaited; shown only while something is really pending.
  function uiWaiting(id) {
    return `<span id="${id}" class="pvc-loading-grid" aria-hidden="true" hidden>${'<i></i>'.repeat(5)}</span>`;
  }
  function setUiWaiting(id, on) {
    const loader = document.getElementById(id);
    if (loader && loader.hidden === !!on) loader.hidden = !on;
  }
  let uiLanguage = 'en';
  const uiOriginalText = new WeakMap();
  const uiOriginalAttributes = new WeakMap();
  const normalizeUiMessage = value => String(value).trim().replace(/\s+/g, ' ');
  const uiPatterns = Object.entries(UI_MESSAGES).filter(([key]) => /\{\d+\}/.test(key)).map(([key, value]) => {
    const indexes = [];
    const escaped = key.split(/(\{\d+\})/).map(part => {
      if (/^\{\d+\}$/.test(part)) { indexes.push(part); return '([\\s\\S]*?)'; }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('');
    return { expression: new RegExp(`^${escaped}$`), value, indexes };
  });
  // Percent values are written in the Turkish form (%100); English puts the sign after the number (100%).
  const UI_PERCENT = /^%(-?\d+(?:\.\d+)?)(?=\s|$)/;
  function uiPercent(value) { return uiLanguage === 'tr' ? `%${value}` : `${value}%`; }
  function uiText(message) {
    const original = String(message);
    if (uiLanguage === 'tr') return original;
    const normalized = normalizeUiMessage(original);
    let translated = Object.hasOwn(UI_MESSAGES, normalized) ? UI_MESSAGES[normalized] : null;
    if (translated === null && UI_PERCENT.test(normalized)) translated = normalized.replace(UI_PERCENT, '$1%');
    if (translated === null) {
      for (const pattern of uiPatterns) {
        const match = original.trim().match(pattern.expression);
        if (!match) continue;
        translated = pattern.value.replace(/\{\d+\}/g, token => match[pattern.indexes.indexOf(token) + 1]);
        break;
      }
    }
    return translated === null ? original : original.replace(original.trim(), () => translated);
  }
  function setUiMarkup(element, markup) {
    if (markup === '' && typeof element.replaceChildren === 'function') { element.replaceChildren(); return; }
    // Native sanitization is Trusted-Types-safe; retain data attributes used by controls.
    if (typeof element.setHTML === 'function') element.setHTML(markup, { sanitizer: {} });
    else element.innerHTML = markup; // Legacy browsers without the Sanitizer API keep their existing UI path.
  }
  function setUiText(element, source, iconName) {
    if (!element) return;
    const icon = iconName && element.querySelector?.('.pvc-ui-icon');
    if (icon && Object.hasOwn(UI_ICON_PATHS, iconName) && icon.getAttribute('data-pvc-icon') !== iconName) {
      const replacement = document.createElement('span');
      setUiMarkup(replacement, uiIcon(iconName));
      icon.replaceWith(replacement.firstElementChild);
    }
    const label = element.querySelector?.('[data-pvc-ui-label]');
    const target = label || element;
    const original = label ? plainUiLabel(source) : String(source);
    const text = uiText(original);
    if (target.textContent !== text || target.childNodes?.length !== 1 || target.firstChild?.nodeType !== 3) target.textContent = text;
    if (target.firstChild?.nodeType === 3) uiOriginalText.set(target.firstChild, original);
  }
  function setUiAttribute(element, name, source) {
    if (!element) return;
    const originals = uiOriginalAttributes.get(element) || {};
    originals[name] = String(source);
    uiOriginalAttributes.set(element, originals);
    element.setAttribute(name, uiText(source));
  }
  function localizeUi(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (!uiOriginalText.has(root)) uiOriginalText.set(root, root.nodeValue);
      root.nodeValue = uiText(uiOriginalText.get(root));
      return;
    }
    if (root.hasAttribute?.('data-pvc-i18n-skip')) return;
    for (const name of ['title', 'aria-label', 'placeholder', 'label', 'data-pvc-tip']) {
      if (root.hasAttribute?.(name)) {
        const originals = uiOriginalAttributes.get(root);
        setUiAttribute(root, name, originals?.[name] ?? root.getAttribute(name));
      }
    }
    // User comments, subtitles and machine-readable diagnostics must stay byte-for-byte intact.
    if (['PRE', 'TEXTAREA'].includes(root.tagName)) return;
    for (const child of root.childNodes || []) localizeUi(child);
  }
  function setUiLanguage(language, announce = true) {
    if (language !== 'tr' && language !== 'en') return;
    uiLanguage = language;
    for (const id of ['pvc-controller-popup', 'pvc-error-modal', 'pvc-permissions-modal', 'pvc-adapter-modal', 'pvc-drm-modal', 'pvc-quick-toast']) {
      const root = document.getElementById(id);
      if (root) { root.setAttribute('lang', language); localizeUi(root); }
    }
    const select = document.getElementById('pvc-language-select');
    if (select) select.value = language;
    if (announce) window.postMessage({ type: language === 'tr' ? 'PVC_LANGUAGE_TR' : 'PVC_LANGUAGE_EN' }, '*');
  }
  // END UI LOCALIZATION

