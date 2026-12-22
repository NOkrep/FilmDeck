/**
 * injected.js - FilmDeck by NOk v0.8.9 (Main World Engine)
 * Geliştirici: NOkrep
 * Repo: https://github.com/NOkrep/FilmDeck
 * 
 * Sıfır Veri Depolama (Zero Storage / In-Memory Stateless):
 * - localStorage, sessionStorage, cookies veya background storage KULLANILMAZ.
 * 
 * v0.5.2 İyileştirmeleri & Yeni Modüller:
 * 1. İzole Klavye Kısayolları Motoru ([ / ], R, M, Shift+Up/Down, Alt+Q, Alt+P, Ctrl+Shift+S).
 * 2. Görüntü Filtreleri (Parlaklık, Kontrast, Doygunluk) & Gece Kalkanı / Ters Renk Modülü.
 * 3. Bellek İçi Harici Altyazı (.srt / .vtt) Yükleyici ve ±100ms Senkronizasyon Motoru.
 * 4. Doğrudan Resim İçinde Resim (PiP) Kontrolü.
 * 5. Gelişmiş Küçültülmüş (Collapsed Mini-Pill) Bilgi & Hızlı Kontrol Barı.
 * 6. %300 Web Audio Ses Güçlendirici, Dinamik Kazanç (Gain) Renk Geçişi ve Çift Tıkla Slider Sıfırlama.
 * 7. 2D Mıknatıslı Kenar Hizalama (Magnetic Edge Snapping) ve Viewport Sınır Koruması (Clamping).
 */

(() => {
  const EXTENSION_VERSION = '0.8.9';
  const NOK_LOGO_URL = document.currentScript?.dataset?.logoUrl || window.__NOK_VIDEO_CONTROLLER_ASSETS__?.logoUrl || '';
  const FILMDECK_LOGO_URL = document.currentScript?.dataset?.productLogoUrl || window.__NOK_VIDEO_CONTROLLER_ASSETS__?.productLogoUrl || '';
  delete window.__NOK_VIDEO_CONTROLLER_ASSETS__;
  const VERSION_HISTORY = [
    { version: 'v0.7.10', notes: 'Ses kaydırıcısı artık videonun gerçek ses düzeyiyle açılır, bu yüzden ilk dokunuşta ses sıçramaz. Sitenin kendi ses kontrolü veya otomatik sessize alması panele yansır. Panelden verilen ses ve %100 üstü güçlendirme korunur. Gerçek Kick sayfasında kurulu eklentiyle sınandı; sitenin kendi kaydırıcısının görsel kabulü açık.' },
    { version: 'v0.7.9.2', notes: 'İframe oynatıcıda tema ve erişilebilirlik tercihleri panelle birlikte tam ekrana geçer ve tam ekranda yapılan değişiklikler çıkınca korunur. Taşınan yalnız tema kimliği ve dört anahtardır; RAM dışına çıkmaz, rapora girmez. Yerel iki motorlu kabul; gerçek site kabulü açık.' },
    { version: 'v0.7.9.1', notes: 'CDN yanıtı ölçümü anlaşılır oldu: düğme sonucun son medya isteğinden mi ayrı HEAD isteğinden mi geldiğini söyler, ölçülemeyince nedenini gösterir. Oynatıcı iframe içindeyken başarısız ölçüm artık açıklamasız kalmaz. Eski kayıt yaşıyla bildirilir ve güncel gibi gösterilmez. Her sitede ölçüm sözü verilmez. İframe oynatıcıda panel kapatıldığı anda son filtre ayarının kaybolması düzeltildi. Yeni izin, depolama veya rapor alanı yok. Yerel iki motorlu kabul; gerçek site kabulü açık.' },
    { version: 'v0.7.9', notes: 'Rapor, kısayol, adaptör ve DRM pencereleri gerçek dialog oldu: odak içeride başlar, Tab dışarı çıkmaz, Escape kapatır, odak açan düğmeye döner; yazılmış rapor açıklaması Escape ile kaybolmaz. Pencere açıkken eklenti kısayolları ve site tuşları tetiklenmez. Adaptör seçenekleri ve DRM rozeti klavyeyle kullanılabilen gerçek düğmelerdir. Firefox tam ekran çıkışında panel yerini kaydıran görünüm yarışı giderildi. Yerel iki motorlu klavye kabulü; ekran okuyucu ve gerçek site kabulü açık.' },
    { version: 'v0.7.8', notes: 'Açık panel, üst sayfadaki video kaybolup oynatıcı iframe içinde gelince kapatıp açmaya gerek kalmadan videoyu yeniden bulur. Taşınan panelin yeri video değişiminde korunur ve iframe oynatıcıda tam ekrana giriş/çıkışta oranla aktarılır. Video yok uyarısı paneli ekran dışına taşırmaz. Aktarılan yalnız 0-1 arası panel oranıdır; izin, depolama ve rapor alanı değişmedi. Yerel iki motorlu kabul; gerçek site kabulü açık.' },
    { version: 'v0.7.7.9', notes: 'Teşhis raporunun tam ekran arka plan bulanıklığı kaldırıldı; karartma ve rapor işlevleri korunur. Oynayan videoda ölçülen GPU render yükünü azaltır. JSON ve yorum davranışı, gizlilik ve izinler değişmedi. İki motorlu ölçüm ve kabul sınırları REPORT_PERFORMANCE.md içinde.' },
    { version: 'v0.7.7.8', notes: 'Oynayan videoda ardışık filtre girdileri video karesine hizalanır; kare gelmezse süre sınırlı geri dönüş, durmuş/eski API videolarda rAF yolu korunur. Kaynak/oturum değişimi eski çizimi iptal eder; kabul edilmiş son değer kapanışta korunur. Filtre sırası/renkleri değişmez. Gerçek Firefox/Chromium CPU/GPU/kare ölçümleri ve kanıt sınırları FILTER_PERFORMANCE.md içinde; bütün sitelerde kasmasızlık garantisi değildir.' },
    { version: 'v0.7.7.7', notes: 'Video.js kalite etiketleri aynı oynatma listesine bağlıysa kalite alanında açıklama ve anonim raporda yalnız sabit playlistMapping kategorisi. Kaynak adresleri paylaşılmaz, seçenekler korunur ve menü seçimi gerçek görüntü değişimi sayılmaz. Gerçek kaynak geçişi ve performans kabulünün kalan kısmı açık.' },
    { version: 'v0.7.7.6', notes: 'YouTube Trusted Types/CSP engeline uyumlu güvenli HTML çizimi; toolbar üzerinde native MAIN enjeksiyonu ve legacy geri dönüş; yükleme sırasında açılış isteğinin korunması. İframe kalite envanteri değişince temel kontroller kilitlenmez; medya/SDK/kaynak değişince eski komutlar reddedilir. İzin/depolama değişmedi; gerçek site kalite, senkron ve filtre performansı kabulü açık.' },
    { version: 'v0.7.7.5', notes: 'PiP isteğinde iframe etkileşim yetkisi dolmuşsa kaynak videoda gerçek tıklama onayı; izin politikası/hazırlık/API desteği ayrı sabit teşhis olayları; PiP durumu üst HUD ile eşleşir ve seçili videonun sahibi belge kullanılır. Yerel Firefox/Chromium doğrulaması; gerçek site kabulü ve diğer kalite/performans/medya hedefleri açık.' },
    { version: 'v0.7.7.4', notes: 'İframe ses modu durumunda Stereo/Mono seçili düğmeleri ve aria-pressed eşleşir; HUD küçültme tercihi normal görünüm ve tam ekran arasında aktarılır. Yerel kurulu Firefox/Chromium regresyonu; diğer gerçek site, PiP, kalite ve performans sorunları açık. Mevcut ses/altyazı parçalarını seçme özelliği sonraki işler listesinde.' },
    { version: 'v0.7.7.3', notes: 'MIT LICENSE ve NOkrep markasıyla hak sahibi bildirimi; üçüncü taraf bildirimlerinin kaynak kontrolünde zorunlu olması. Ayrı FilmDeck yayın adaptörü Chrome/Firefox paketlerinde iki lisans dosyasını korur. Oynatıcı davranışı değişmedi; yayın ayrı onayda.' },
    { version: 'v0.7.7.2', notes: 'FilmDeck başlık logosu gizli resim/CSS maskesi yerine görünür IMG ve açık-koyu tema filtresiyle çizilir. NOk imzası ve sürüm Settings > About FilmDeck içinde toplandı. Kaset deck simgeleri tüm katmanları koruyup dış saydam boşluğu azaltarak ek iç boşluk olmadan boyutlandırıldı; özgün kaynak korunur.' },
    { version: 'v0.7.7.1', notes: 'Kullanıcının mor kaset çiziminden yeni saydam 16/32/48/128 px eklenti simgeleri; 32 px yüksek yoğunluklu araç çubuğu boyutu ve CI ikon doğrulaması. Özgün çizim ve yatay HUD logosu korunur.' },
    { version: 'v0.7.7', notes: 'Tema rengiyle çizilen FilmDeck logosu, ortak SVG kontrol simgeleri, alt by NOk imzası ve Ayarlar > Hakkında sürüm bilgisi. GitHub push/PR kaynak, sürüm sözleşmesi ve Firefox/Chromium yerel HUD testleri; gerçek site kabulü ayrı izlenir.' },
    { version: 'v0.7.6', notes: 'FilmDeck adı, kullanıcı tarafından sağlanan yatay ürün logosu ve yalnız alt bölümde NOk imzası. Teknik kimlikler ve önceki canlı kabul sınırları korunur.' },
    { version: 'v0.7.0.1', notes: 'Düzeltme adayı: iframe filtrelerinde tek bekleyen istek ve en son kullanıcı değerinin korunması; eski oturumda kuyruk/çizim işi iptali. Medya içermeyen DOM değişimlerinde gereksiz keşif engellendi. Video.js eski tamponu yalnızca eşleşen VHS yükleyicileriyle bir kez yeniler. 142 Node testi; Firefox kurulu eklenti, sürekli iframe filtresi ve Firefox/Edge gerçek yerel HLS-Video.js kalite geçişleri geçti. Dizipod ve gerçek site kabulü açık.' },
    { version: 'v0.7.0', notes: 'Test adayı: çapraz kökenli iframe için üst sayfada tek HUD, sınırlı komut/durum köprüsü ve tam ekranda kaynak çerçeveye geçiş. Oynatıcıya bağlı reklam işaretinde 16x isteği, mute ve geri alınabilir en düşük kalite; bitişte 1x/önceki ses-kalite. Kick gerçek envanter ve video sahipliği. 135 Node testi; Firefox kurulu geçici eklentiyle yerel iframe, gerçek HLS/Video.js kalite ve dosya medyasında 16x doğrulandı. Edge Video.js kalite zaman aşımı ve gerçek site kabulü açık.' },
    { version: 'v0.6.1', notes: 'Kalite seçenekleri video/oynatıcı/kaynağa bağlandı; native kaynak menüsü ve Video.js resolution-switcher desteği; istek/oynatıcı/görüntü doğrulaması ayrı, zaman aşımı görünür. Çoklu video hedef seçimi. İframe dışı sunum ve reklam aşaması açık; canlı doğrulama bekliyor.' },
    { version: 'v0.6.0', notes: 'İlk iyileştirme aşaması: filtre input birleştirme ve tarama önbelleği, pointer/klavye odaklı gizlenme, normal modda yatay sürükleme, altyazı görünümü ve sabit platform kapsamı. Kalite/iframe dışı panel/reklam iyileştirmeleri açık; canlı doğrulama bekliyor.' },
    { version: 'v0.5.10', notes: 'SevenGrid kaynaklı 20 yerel tema, kontrast uyarlaması ve bellek içi seçici; seçilen Uiverse düğme/checkbox/switch/input/loader uyarlamaları; kaynak/lisans ve sonraki tasarım kayıtları. Canlı tarayıcı doğrulaması bekliyor.' },
    { version: 'v0.5.9', notes: 'Solda üç dikey sekme, Player içinde adaptör, Settings içinde görüntü kontrolleri; referans görselden koyu petrol/mavi tema ve ortak renk değişkenleri. Canlı tarayıcı/site doğrulaması bekliyor.' },
    { version: 'v0.5.8', notes: 'İngilizce varsayılan dil; Player/Picture/Subtitles/Settings sekmeleri; bellekte paneli açık tutma, büyük yazı, yüksek kontrast ve hareket azaltma seçenekleri. Canlı tarayıcı/site doğrulaması bekliyor.' },
    { version: 'v0.5.7', notes: 'Bellek içi Türkçe/English arayüz, sabit dil sinyalleriyle çerçeve eşitlemesi, isteğe bağlı çözüm sonrası silme talebi; klavye akordeonu, slider adları ve kaynak temelli HMI değerlendirmesi. Canlı tarayıcı/site doğrulaması bekliyor.' },
    { version: 'v0.5.6', notes: 'Çerçeveler arasında tek çalışan HUD dalı; TRT elemente özel geri alınabilir hız kilidi ve sınırlı frekanslı fallback; Video.js VHS representations kalite yolu; Kick Radix ses handler önbelleği ve gerçek hız menüsü fallback; çift sentetik click düzeltmesi; elle istenen ve aktif adaptör ayrımı. Canlı Firefox/site doğrulaması bekliyor.' },
    { version: 'v0.5.5', notes: 'Altyazı display:none!important görünürlük hatası giderildi; videoya konumlandırma, native fullscreen/PiP track yolu ve sınırlı çizim durumu eklendi. Hls.js boş p etiketleri kaldırıldı, manifest/oynatılan çözünürlük ayrıldı, geç gelen seviye listesi olaylarla yenileniyor. Tek seviye tüm kaynağın tek kalite sunduğu kanıtı sayılmıyor. Canlı Firefox doğrulaması bekliyor.' },
    { version: 'v0.5.4', notes: 'Video bulunamıyor raporunda otomatik sorun seçimi; SRT/VTT boşluk ayrıştırma düzeltmesi; seçili videoya bağlı Shaka/Hls.js/Video.js instance seçimi; TRT Shaka kalite/hız desteği ve sınırlı hız koruması; göstermelik kalite seçeneklerinin kaldırılması; gömülü çerçevelerde panel açma sinyali; pasif HTTP zamanlaması ve manuel HEAD ölçümü. Canlı tarayıcı/site doğrulaması bekliyor.' },
    { version: 'v0.5.3', notes: 'Gizlilik odaklı teşhis şeması v2: URL/alan adı/kesin saat/konsol toplama kaldırıldı; sınırlı teknik durum ve sabit olay kodları, istenen/okunan hız-ses değerleri, isteğe bağlı açıklama ve güvenli metin önizlemesi. Canlı site ve tarayıcı doğrulaması bekliyor.' },
    { version: 'v0.5.2', notes: 'İzole klavye kısayolları motoru, görüntü filtreleri ve gece kalkanı modülü, bellek içi .srt/.vtt harici altyazı yükleyici ve ±100ms senkronizasyon, doğrudan PiP kontrolü, küçültülmüş detaylı bilgi barı, %300 ses booster + dinamik renk geçişi + çift tıkla sıfırlama, mıknatıslı kenar hizalama (magnetic edge snapping) ve Manifest V3 service_worker düzeltmesi.' },
    { version: 'v0.5.1', notes: 'Evrensel medya tespiti, Shadow DOM ve Web Component derin BFS tarayıcısı, Widevine/FairPlay DRM korumalı akış güvenli modu (%100 ses kilit koruması), 3-kademeli basamaklı adaptör mimarisi (Cascade Strategy Pipeline), manuel adaptör seçici ve tek tıkla geliştiriciye anonim teşhis bildirme motoru.' },
    { version: 'v0.5.0', notes: 'Kick.com %0/Mute ve tüm ses seviyelerinde (%50/%100/%150) kesintisiz Radix UI & React Slider eşitlemesi, Kick VOD oynatma hızı 2-kademeli açılır pencere (popover submenu) otomasyonu, TRT 1 / TRT İzle HUD tıklama ve olay yakalama izolasyonu.' }
  ];

  if (window.__NOK_VIDEO_CONTROLLER_INJECTED__) {
    window.postMessage({ type: 'PVC_ENGINE_READY' }, '*');
    return;
  }
  window.__NOK_VIDEO_CONTROLLER_INJECTED__ = true;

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
    'Klavye Kısayolları Devre Dışı (Açmak için tıklayın)': 'Keyboard shortcuts off (click to turn on)',
    'FilmDeck Denetim Masası': 'FilmDeck panel',
    'Dil': 'Language',
    'Dil seçimi yalnızca bu sayfa açıkken tutulur.': 'The language choice lasts only for this page.',
    'Sürüklemek için basılı tutun (Kenarlara 16px yaklaşınca mıknatıslı hizalanır)': 'Drag to move (snaps near screen edges)',
    'Resim İçinde Resim (PiP) Aç/Kapat (Alt+P)': 'Toggle Picture-in-Picture (Alt+P)',
    'Resim İçinde Resim': 'Picture-in-Picture',
    'Klavye Kısayolları Aktif (Kapatmak için tıklayın)': 'Keyboard shortcuts on (click to turn off)',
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
    'Medya sunucusunun HTTP yanıt süresini gösterir; ağ pingi değildir. Her sitede ölçülemez.': 'Shows the media server HTTP response time; not a network ping. Not measurable on every site.',
    '📡 CDN yanıtı': '📡 CDN response',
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
    '📡 Medya HTTP yanıtı: {0} ms (son istek)': '📡 Media HTTP response: {0} ms (last request)',
    '📡 Medya HTTP yanıtı: {0} ms ({1} dk önceki istek)': '📡 Media HTTP response: {0} ms (request {1} min ago)',
    '📡 Medya HTTP yanıtı: {0} ms (HEAD)': '📡 Media HTTP response: {0} ms (HEAD)',
    'Bu sayfada ölçülebilir medya isteği görünmüyor. Oynatma bundan etkilenmez.': 'No measurable media request is visible on this page. Playback is not affected.',
    'Medya sunucusu ölçüm isteğini kabul etmedi. Oynatma bundan etkilenmez.': 'The media server rejected the measurement request. Playback is not affected.',
    'Medya sunucusu 4 saniyede yanıt vermedi. Ölçüm tamamlanamadı.': 'The media server did not answer within 4 seconds. Measurement incomplete.',
    'Sunucu veya tarayıcı bu ölçüme izin vermedi. Oynatma bundan etkilenmez.': 'The server or browser does not allow this measurement. Playback is not affected.',
    'CDN yanıtı ölçülemedi.': 'The CDN response could not be measured.',
    '📡 Sonuç yok': '📡 No result',
    'Son medya isteğinden okundu, ek istek gönderilmedi. Ağ pingi değildir.': 'Read from the last media request; no extra request was sent. Not a network ping.',
    'Bu ölçüm için ayrı bir HEAD isteği gönderildi. Ağ pingi değildir.': 'A separate HEAD request was sent for this measurement. Not a network ping.',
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

  // Palette facts inspected on sevengrid.app, 2026-10-19. No site scripts/assets are bundled.
  // id, family, scheme, background, surface, elevated, border, text, muted, action
  const UI_THEME_DEFINITIONS = [
    ['aurora', 'standard', 'dark', '#0A0F12', '#11181D', '#1A2228', '#2A3338', '#F5F7F8', '#8B9499', '#1DC7B7'],
    ['daylight', 'light', 'light', '#FBFAF7', '#F2F0EA', '#E9E6DD', '#D7D3C8', '#1A1C1E', '#5C6063', '#0A6E63'],
    ['daybreak', 'light', 'light', '#FEF9F6', '#FCEDE4', '#F5E3D7', '#E4CFC2', '#1F1C1A', '#615F5D', '#A34F1E'],
    ['cream', 'light', 'light', '#F9F6EA', '#F1ECD9', '#E9E3CB', '#D7D0B6', '#1D1C18', '#605F5C', '#6B4423'],
    ['sage', 'light', 'light', '#F6FCF6', '#E8F3E8', '#DCEADB', '#C7D8C7', '#1A1D1A', '#5E605E', '#2F6B47'],
    ['glacier', 'light', 'light', '#F5FBFF', '#E5F2FC', '#D8E9F5', '#C3D6E4', '#1A1D1F', '#5D6061', '#2F6B8F'],
    ['paper', 'light', 'light', '#FAFAFA', '#F0F0F0', '#E6E6E6', '#D3D3D3', '#1C1C1C', '#5F5F5F', '#4F46E5'],
    ['blossom', 'light', 'light', '#FFF9FB', '#FDECF2', '#F7E1E8', '#E6CDD5', '#1F1B1C', '#625F60', '#8E2F73'],
    ['mocha', 'standard', 'dark', '#15110D', '#1E1812', '#2A2118', '#3A2F22', '#F1ECE2', '#9A8E7E', '#B5876F'],
    ['forge', 'standard', 'dark', '#06171E', '#0F1F26', '#14262E', '#2A3D46', '#E8EEF1', '#9AA8AE', '#FD7D00'],
    ['ember', 'standard', 'dark', '#0F1014', '#15171B', '#1C1E23', '#2A2D33', '#F0EFEC', '#8A8985', '#D4AF37'],
    ['pine', 'standard', 'dark', '#0C1611', '#14201A', '#1C2922', '#2E3C34', '#F0EFE8', '#8B9387', '#5BA66E'],
    ['atlas', 'standard', 'dark', '#0A1418', '#131F25', '#1B2A33', '#2C3C46', '#ECEFF2', '#8A95A0', '#5F99B9'],
    ['plum', 'standard', 'dark', '#150D14', '#1E1421', '#291828', '#3A2A39', '#F2EAEF', '#998796', '#C084FC'],
    ['cinder', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#C98F6B'],
    ['onyx', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#D4AF37'],
    ['obsidian', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#5BA66E'],
    ['eclipse', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#1DC7B7'],
    ['midnight', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#A5B4FC'],
    ['nocturne', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#C084FC']
  ];
  function uiColorLuminance(hex) {
    const rgb = hex.slice(1).match(/../g).map(part => parseInt(part, 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  }
  function uiColorContrast(a, b) {
    const x = uiColorLuminance(a), y = uiColorLuminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function uiReadableColor(color, backgrounds, minimum = 4.5) {
    const target = uiColorLuminance(backgrounds[0]) < 0.3 ? '#ffffff' : '#000000';
    const rgb = value => value.slice(1).match(/../g).map(part => parseInt(part, 16));
    const start = rgb(color), end = rgb(target);
    for (let step = 0; step <= 100; step++) {
      const mixed = '#' + start.map((value, i) => Math.round(value + (end[i] - value) * step / 100).toString(16).padStart(2, '0')).join('');
      if (backgrounds.every(background => uiColorContrast(mixed, background) >= minimum)) return mixed;
    }
    return target;
  }
  const UI_THEMES = ['standard', 'light', 'oled'].flatMap(family => UI_THEME_DEFINITIONS.filter(theme => theme[1] === family))
    .map(([id, family, scheme, bg, surface, elevated, border, text, muted, accent]) => {
    const backgrounds = [bg, surface, elevated];
    return { id, family, scheme, name: id[0].toUpperCase() + id.slice(1), colors: {
      bg, surface, elevated, text, accent,
      border: uiReadableColor(border, backgrounds, 3),
      muted: uiReadableColor(muted, backgrounds),
      'accent-ink': uiReadableColor(accent, backgrounds),
      'accent-on': uiColorContrast('#111111', accent) >= uiColorContrast('#ffffff', accent) ? '#111111' : '#ffffff',
      success: uiReadableColor('#34d399', backgrounds), warning: uiReadableColor('#f59e0b', backgrounds),
      danger: uiReadableColor('#f43f5e', backgrounds)
    } };
  });
  let currentUiThemeId = 'atlas';
  const UI_ROOT_IDS = ['pvc-controller-popup', 'pvc-error-modal', 'pvc-permissions-modal', 'pvc-adapter-modal', 'pvc-drm-modal', 'pvc-quick-toast', 'pvc-pip-activation-container'];
  function applyUiTheme(root) {
    if (!root) return;
    const theme = UI_THEMES.find(item => item.id === currentUiThemeId);
    root.setAttribute('data-pvc-theme', theme.id);
    for (const [key, value] of Object.entries(theme.colors)) root.style.setProperty(`--pvc-${key}`, value);
    root.style.setProperty('--pvc-scheme', theme.scheme);
    root.style.setProperty('--pvc-logo-filter', theme.scheme === 'dark' ? 'brightness(0) invert(1)' : 'brightness(0)');
  }
  function updateThemeControls() {
    const theme = UI_THEMES.find(item => item.id === currentUiThemeId);
    const select = document.getElementById('pvc-theme-select');
    if (select) select.value = theme.id;
    setUiText(document.getElementById('pvc-theme-name'), theme.name);
    setUiText(document.getElementById('pvc-theme-position'), `Tema ${UI_THEMES.indexOf(theme) + 1} / ${UI_THEMES.length}`);
    const note = document.getElementById('pvc-theme-contrast-note');
    if (note) note.hidden = !hudAccessibility.highContrast;
  }
  function setUiTheme(id) {
    if (!UI_THEMES.some(theme => theme.id === id)) return false;
    currentUiThemeId = id;
    UI_ROOT_IDS.forEach(rootId => applyUiTheme(document.getElementById(rootId)));
    updateThemeControls();
    const popup = document.getElementById('pvc-controller-popup');
    if (popup) { resetIdleTimer(popup); clampPopupToViewport(popup); }
    return true;
  }
  function createThemePicker(settings, popup) {
    const details = document.createElement('details'); details.id = 'pvc-themes'; details.className = 'pvc-themes';
    const summary = document.createElement('summary');
    const title = document.createElement('span'); setUiText(title, 'Temalar'); summary.appendChild(title);
    const name = document.createElement('span'); name.id = 'pvc-theme-name'; summary.appendChild(name); details.appendChild(summary);
    const label = document.createElement('label'); label.className = 'pvc-theme-field';
    const caption = document.createElement('span'); setUiText(caption, 'Tema seç'); label.appendChild(caption);
    const select = document.createElement('select'); select.id = 'pvc-theme-select';
    for (const [family, name] of [['standard', 'Standart / koyu'], ['light', 'Açık'], ['oled', 'OLED']]) {
      const group = document.createElement('optgroup'); setUiAttribute(group, 'label', name);
      for (const theme of UI_THEMES.filter(item => item.family === family)) {
        const option = document.createElement('option'); option.value = theme.id; setUiText(option, theme.name); group.appendChild(option);
      }
      select.appendChild(group);
    }
    label.appendChild(select); details.appendChild(label);
    select.addEventListener('change', e => { e.stopPropagation(); setUiTheme(select.value); syncHudPreferences(); });
    const controls = document.createElement('div'); controls.className = 'pvc-theme-controls';
    for (const [delta, text] of [[-1, 'Önceki'], [1, 'Sonraki']]) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'pvc-action-btn';
      button.id = delta === -1 ? 'pvc-theme-previous' : 'pvc-theme-next'; setUiText(button, text);
      button.addEventListener('click', e => {
        e.stopPropagation(); const index = UI_THEMES.findIndex(theme => theme.id === currentUiThemeId);
        setUiTheme(UI_THEMES[(index + delta + UI_THEMES.length) % UI_THEMES.length].id);
        syncHudPreferences();
      }); controls.appendChild(button);
    }
    const position = document.createElement('span'); position.id = 'pvc-theme-position'; position.setAttribute('aria-live', 'polite'); controls.appendChild(position);
    details.appendChild(controls);
    const swatches = document.createElement('div'); swatches.className = 'pvc-theme-swatches'; swatches.setAttribute('aria-hidden', 'true');
    for (const color of ['bg', 'surface', 'elevated', 'text', 'accent']) {
      const swatch = document.createElement('span'); swatch.style.background = `var(--pvc-${color})`; swatches.appendChild(swatch);
    }
    details.appendChild(swatches);
    const note = document.createElement('p'); note.id = 'pvc-theme-contrast-note'; note.className = 'pvc-settings-note';
    setUiText(note, 'Yüksek kontrast açıkken tema renkleri geçici olarak geçersiz kılınır.'); details.appendChild(note);
    settings.insertBefore(details, settings.querySelector('#pvc-accessibility'));
    details.addEventListener('toggle', () => { resetIdleTimer(popup); clampPopupToViewport(popup); });
    updateThemeControls();
  }
  // END UI THEMES

  // Adapted from the user-selected MIT components; see THIRD_PARTY_NOTICES.md.
  function decorateUiComponents(root) {
    // Panel buttons use the toolbar's flat look (design unification, 12 Dec 2026); only dialog buttons keep the raised style.
    for (const button of root.querySelectorAll?.('.pvc-modal-btn-secondary, .pvc-modal-btn-primary') || []) {
      button.classList.add('pvc-raised-button');
    }
    const feedback = root.querySelector?.('#pvc-user-feedback-input');
    if (feedback) feedback.classList.add('pvc-feedback-field');
    for (const checkbox of root.querySelectorAll?.('.pvc-report-field input[type="checkbox"]') || []) {
      if (checkbox.classList.contains('pvc-check-input')) continue;
      checkbox.classList.add('pvc-check-input');
      const visual = document.createElement('span'); visual.className = 'pvc-check-visual'; visual.setAttribute('aria-hidden', 'true');
      setUiMarkup(visual, '<svg viewBox="0 0 18 18"><path d="M1 9c0-5 3-8 8-8 5 0 8 4 8 8 0 4-4 8-8 8-4 0-8-4-8-8Z"/><polyline points="1 9 7 14 15 4"/></svg>');
      checkbox.after(visual);
    }
  }
  function appendUiLoader(button) {
    const loader = document.createElement('span'); loader.className = 'pvc-loading-grid'; loader.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) loader.appendChild(document.createElement('i'));
    button.appendChild(loader);
  }
  // END UI COMPONENTS

  // UI TOOLTIP: own code. One element inside the panel, driven by data-pvc-tip; text only.
  // Timers and window listeners exist only while it is opening or open.
  const TOOLTIP_DELAY_MS = 400, TOOLTIP_SKIP_WINDOW_MS = 300, TOOLTIP_HIDE_GRACE_MS = 120, TOOLTIP_FOLLOW_MS = 200;
  const TOOLTIP_LONG_PRESS_MS = 500, TOOLTIP_TOUCH_SLOP_PX = 10, TOOLTIP_MARGIN_PX = 8;
  const ADAPTER_TIERS = { KickAdapter: 1, TrtAdapter: 1, NowTvAdapter: 1, PuhuTvAdapter: 1, YouTubeAdapter: 2, VideoJsAdapter: 2,
    HlsJsAdapter: 2, ShakaPlayerAdapter: 2, DashJsAdapter: 2, GenericAdapter: 3 };
  const ADAPTER_TIER_TIPS = {
    1: 'Siteye özel bağlantı: hız, ses ve kalite sitenin kendi oynatıcısı üzerinden kontrol edilir.',
    2: 'Oynatıcı kütüphanesi bağlantısı: kalite listesi oynatıcının bildirdiği seviyelerden gelir.',
    3: 'Evrensel mod: yalnız sayfadaki video öğesi kontrol edilir; kalite seçeneği olmayabilir.'
  };
  const QUALITY_STATUS_TIPS = {
    pending: 'İstek oynatıcıya iletildi, sonucu bekleniyor.',
    confirmed: 'Oynatıcı bu seçimi doğruladı.',
    'decoded-match': 'Oynatılan görüntünün çözünürlüğü istenenle eşleşiyor.',
    'rendition-confirmed': 'Oynatıcı bu seviyeyi seçti; görüntünün değiştiği henüz görülmedi.',
    'timed-out': 'Görüntü beklenen sürede istenen kaliteye geçmedi. Oynatıcı yine de sonradan geçebilir.',
    rejected: 'Oynatıcı bu seçimi uygulamadı.'
  };
  const adapterTip = name => ADAPTER_TIER_TIPS[ADAPTER_TIERS[name]] || null;
  const qualityChipTip = (base, status) => QUALITY_STATUS_TIPS[status] || base || null;
  function setUiTip(element, source) {
    if (!element || element.__nokTipSource === (source || null)) return;
    element.__nokTipSource = source || null;
    if (source) setUiAttribute(element, 'data-pvc-tip', source);
    else element.removeAttribute('data-pvc-tip');
  }
  // For a status that is not a control: reachable by keyboard only while it has something to explain.
  function setUiTipStop(element, source) {
    if (!element) return;
    setUiTip(element, source);
    if (source) element.setAttribute('tabindex', '0'); else element.removeAttribute('tabindex');
  }
  function tooltipPosition(target, size, viewport, margin = TOOLTIP_MARGIN_PX) {
    const clamp = (value, min, max) => Math.max(min, Math.min(value, Math.max(min, max)));
    const fitsAbove = target.top - size.height - margin >= margin;
    const below = !fitsAbove && viewport.height - target.bottom > target.top;
    const top = clamp(below ? target.bottom + margin : target.top - size.height - margin, margin, viewport.height - size.height - margin);
    const center = target.left + target.width / 2;
    const left = clamp(center - size.width / 2, margin, viewport.width - size.width - margin);
    return { left, top, below, originX: Math.max(0, Math.min(size.width, center - left)) };
  }
  function bindTooltips(popup) {
    const tip = document.createElement('div');
    tip.id = 'pvc-tooltip'; tip.className = 'pvc-tooltip'; tip.hidden = true;
    tip.setAttribute('role', 'tooltip'); tip.setAttribute('data-pvc-i18n-skip', '');
    popup.appendChild(tip);
    let opener = null, showTimer = null, hideTimer = null, followTimer = null, closedAt = -Infinity, suppressed = null, press = null, pressFired = false;
    const tipOwner = node => node?.closest?.('[data-pvc-tip]') || null;
    const isOpen = () => !tip.hidden;
    const cancelShow = () => { clearTimeout(showTimer); showTimer = null; };
    const cancelHide = () => { clearTimeout(hideTimer); hideTimer = null; };
    function place() {
      const at = tooltipPosition(opener.getBoundingClientRect(), { width: tip.offsetWidth, height: tip.offsetHeight }, { width: window.innerWidth, height: window.innerHeight });
      tip.style.setProperty('left', `${at.left}px`, 'important');
      tip.style.setProperty('top', `${at.top}px`, 'important');
      tip.style.setProperty('transform-origin', `${at.originX}px ${at.below ? 'top' : 'bottom'}`, 'important');
    }
    // While open it follows scrolling, a changing explanation and a target that disappears.
    function follow() {
      followTimer = null;
      if (!isOpen()) return;
      const text = opener.getAttribute('data-pvc-tip');
      if (!text || !opener.isConnected || !opener.getClientRects().length || popup.style.display === 'none' || popup.classList.contains('pvc-idle-hidden')) { close(); return; }
      if (tip.textContent !== text) tip.textContent = text;
      place();
      followTimer = setTimeout(follow, TOOLTIP_FOLLOW_MS);
    }
    function open(node, instant) {
      cancelShow(); cancelHide();
      const text = node.getAttribute('data-pvc-tip');
      if (!text) return;
      if (isOpen()) opener.removeAttribute('aria-describedby');
      else {
        window.addEventListener('keydown', onKey, true);
        document.addEventListener('pointerdown', onOutside, true);
        followTimer = setTimeout(follow, TOOLTIP_FOLLOW_MS);
      }
      opener = node; suppressed = null;
      tip.textContent = text;
      tip.toggleAttribute('data-instant', instant);
      tip.removeAttribute('data-open');
      tip.hidden = false;
      place();
      node.setAttribute('aria-describedby', tip.id);
      void tip.offsetWidth; // The start state must be painted for the entrance to run.
      tip.setAttribute('data-open', '');
    }
    function close() {
      cancelShow(); cancelHide();
      if (!isOpen()) return;
      clearTimeout(followTimer); followTimer = null;
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onOutside, true);
      opener.removeAttribute('aria-describedby');
      tip.hidden = true; tip.removeAttribute('data-open');
      closedAt = performance.now();
    }
    function onKey(event) {
      if (event.key !== 'Escape' || !isOpen()) return;
      event.stopPropagation();
      suppressed = opener; close();
    }
    function onOutside(event) {
      if (!tip.contains(event.target) && !opener?.contains(event.target)) close();
    }
    const scheduleClose = () => {
      cancelShow();
      if (!isOpen() || hideTimer !== null || opener.matches(':focus-visible')) return;
      hideTimer = setTimeout(close, TOOLTIP_HIDE_GRACE_MS);
    };
    popup.addEventListener('pointerover', event => {
      if (event.pointerType === 'touch') return;
      if (tip.contains(event.target)) { cancelHide(); return; }
      const node = tipOwner(event.target);
      if (!node) { scheduleClose(); return; }
      if (node === suppressed) return;
      if (node === opener && isOpen()) { cancelHide(); return; }
      cancelHide(); cancelShow();
      // Moving between neighbours feels instant once the first one has been waited for.
      if (isOpen() || performance.now() - closedAt < TOOLTIP_SKIP_WINDOW_MS) open(node, true);
      else showTimer = setTimeout(() => open(node, false), TOOLTIP_DELAY_MS);
    });
    popup.addEventListener('pointerout', event => {
      if (event.pointerType === 'touch') return;
      const to = event.relatedTarget;
      if (suppressed && !suppressed.contains(to)) suppressed = null;
      if (to && (tip.contains(to) || (isOpen() && opener.contains(to)))) return;
      scheduleClose();
    });
    const endPress = () => {
      if (!press) return;
      clearTimeout(press.timer); popup.removeEventListener('pointermove', onPressMove); press = null;
    };
    function onPressMove(event) {
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > TOOLTIP_TOUCH_SLOP_PX) endPress();
    }
    popup.addEventListener('pointerdown', event => {
      const node = tipOwner(event.target);
      if (event.pointerType !== 'touch') {
        cancelShow();
        if (node) { close(); suppressed = node; }
        return;
      }
      endPress();
      pressFired = false;
      if (!node) return;
      press = { node, x: event.clientX, y: event.clientY, timer: setTimeout(() => { pressFired = true; open(node, false); }, TOOLTIP_LONG_PRESS_MS) };
      popup.addEventListener('pointermove', onPressMove);
    });
    popup.addEventListener('pointerup', event => {
      if (event.pointerType !== 'touch' || !press) return;
      const { node } = press, fired = pressFired;
      endPress();
      // A control's tap belongs to the control; a status has no other use for a tap.
      if (!fired && !node.matches('button, a, input, select, label')) { if (isOpen() && opener === node) close(); else open(node, false); }
    });
    popup.addEventListener('pointercancel', endPress);
    // The release of a long press must not run the button it explained.
    popup.addEventListener('click', event => {
      if (!pressFired) return;
      pressFired = false;
      event.preventDefault(); event.stopPropagation();
    }, true);
    popup.addEventListener('contextmenu', event => { if (pressFired && tipOwner(event.target)) event.preventDefault(); });
    popup.addEventListener('focusin', event => {
      if (event.target.hasAttribute?.('data-pvc-tip') && event.target.matches(':focus-visible')) open(event.target, true);
    });
    popup.addEventListener('focusout', event => {
      if (suppressed === event.target) suppressed = null;
      if (isOpen() && opener === event.target && !opener.matches(':hover')) close();
    });
  }
  // END UI TOOLTIP

  // Presentation preferences stay in RAM and reach only the panel's other frame; never added to diagnostics.
  const hudAccessibility = {
    keepVisible: false, textScale: 100, highContrast: false,
    reduceMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  };
  // Easy-read (the classic panel) enlarges in steps; the toolbar keeps its own size. Widths match injected.css.
  const TEXT_SCALES = [100, 125, 150];
  const CLASSIC_PANEL_WIDTH = 388;
  const textScaleButtons = [];
  function textScaleFits(scale) {
    return CLASSIC_PANEL_WIDTH * scale / 100 + 24 <= (window.innerWidth || document.documentElement?.clientWidth || 0);
  }
  // The chosen step, or the largest smaller one that still fits the window; nothing while the toolbar is shown.
  function effectiveTextScale() {
    if (toolbarShown) return 100;
    return [...TEXT_SCALES].reverse().find(scale => scale <= hudAccessibility.textScale && textScaleFits(scale)) || 100;
  }
  function applyUiAccessibility(root) {
    if (!root) return;
    applyUiTheme(root);
    for (const [key, className] of Object.entries({
      highContrast: 'pvc-a11y-contrast', reduceMotion: 'pvc-a11y-reduce-motion'
    })) root.classList.toggle(className, hudAccessibility[key]);
    const scale = effectiveTextScale();
    if (root.id === 'pvc-controller-popup') {
      root.classList.toggle('pvc-a11y-scale-125', scale === 125); root.classList.toggle('pvc-a11y-scale-150', scale === 150);
    } else root.classList.toggle('pvc-a11y-large-text', scale > 100); // Dialogs and toasts keep the single larger text size.
    if (root.id === 'pvc-quick-toast') root.style.setProperty('transition', hudAccessibility.reduceMotion
      ? 'none' : 'opacity 0.2s ease, transform 0.2s ease', 'important');
  }
  function refreshUiAccessibility(popup) {
    for (const id of UI_ROOT_IDS) {
      applyUiAccessibility(document.getElementById(id));
    }
    updateThemeControls(); updateTextScaleControls();
    resetIdleTimer(popup);
    clampPopupToViewport(popup);
  }
  // Step buttons show the chosen size; a step the window cannot hold is disabled and says why.
  function updateTextScaleControls() {
    for (const button of textScaleButtons) {
      const scale = Number(button.getAttribute('data-pvc-scale')), on = scale === hudAccessibility.textScale, fits = textScaleFits(scale);
      button.classList.toggle('pvc-chip-active', on); button.setAttribute('aria-checked', String(on));
      button.disabled = !fits; setUiTip(button, fits ? null : 'Pencere bu boyut için dar');
    }
  }
  const HUD_ACCESSIBILITY_KEYS = ['keepVisible', 'textScale', 'highContrast', 'reduceMotion'];
  // The user's layout choice (user decision, 14 Nov): the toolbar is the default; 'classic' is Easy-read.
  let hudLayout = 'toolbar';
  // Compact toolbar state (see COMPACT TOOLBAR); declared early because toasts read it.
  let toolbarGroup = 'player', toolbarSeekStep = 10, toolbarSubtitleStep = 100, toolbarShown = false, toolbarWidthCache = 0;
  let toolbarOpenPopover = null, toolbarSyncFrame = 0, toolbarBubbleTimer = null, toolbarBrandHeld = false;
  const toolbarState = { speed: 1, volume: 100 };
  function currentHudPreferences() {
    return { theme: currentUiThemeId, layout: hudLayout, ...Object.fromEntries(HUD_ACCESSIBILITY_KEYS.map(key => [key, hudAccessibility[key]])) };
  }
  // Applies the other frame's choice without echoing it back or waking an idle panel.
  function applyHudPreferences(next) {
    if (!next) return;
    const layout = next.layout === 'toolbar' ? 'toolbar' : 'classic';
    if (next.theme === currentUiThemeId && layout === hudLayout && HUD_ACCESSIBILITY_KEYS.every(key => next[key] === hudAccessibility[key])) return;
    if (layout !== hudLayout) { hudLayout = layout; applyToolbarLayout(); }
    if (UI_THEMES.some(theme => theme.id === next.theme)) currentUiThemeId = next.theme;
    for (const key of HUD_ACCESSIBILITY_KEYS) {
      hudAccessibility[key] = next[key];
      const checkbox = document.getElementById(`pvc-a11y-${key}`);
      if (checkbox) checkbox.checked = next[key];
    }
    for (const id of UI_ROOT_IDS) applyUiAccessibility(document.getElementById(id));
    updateThemeControls(); updateTextScaleControls();
    const popup = document.getElementById('pvc-controller-popup');
    if (popup && popup.style.display !== 'none') clampPopupToViewport(popup);
  }
  function syncHudPreferences() {
    if (remotePresentation) remoteControl('hud-preferences', currentHudPreferences());
    else if (remoteSourceSession) publishRemoteSourceState();
  }
  // END HUD ACCESSIBILITY

  function setupHudNavigation(popup) {
    const navigation = document.createElement('div');
    navigation.className = 'pvc-hud-tabs pvc-hide-on-collapse';
    navigation.setAttribute('role', 'tablist');
    navigation.setAttribute('aria-orientation', 'vertical');
    setUiAttribute(navigation, 'aria-label', 'Kontrol grupları');
    const groups = [
      { id: 'player', label: 'Oynatıcı', icon: '<path d="m9 5 10 7-10 7Z"/>', nodes: ['#pvc-section-speed', '#pvc-section-audio', '#pvc-section-quality', '#pvc-adapter-bar', '.pvc-video-target-row'] },
      { id: 'subtitles', label: 'Altyazı', icon: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 10h4m2 0h4M7 14h7m2 0h1"/>', nodes: ['#pvc-section-subtitles'] },
      { id: 'settings', label: 'Ayarlar', icon: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>', nodes: ['.pvc-language-row', '#pvc-section-filters', '#pvc-menu-footer'] }
    ];
    const panels = [], tabs = [];
    const body = document.createElement('div');
    body.id = 'pvc-hud-body'; body.className = 'pvc-hud-body pvc-hide-on-collapse';
    const content = document.createElement('div'); content.className = 'pvc-hud-content';
    popup.insertBefore(body, popup.querySelector('#pvc-section-speed'));
    body.appendChild(navigation); body.appendChild(content);
    for (const group of groups) {
      const tab = document.createElement('button');
      tab.type = 'button'; tab.id = `pvc-tab-${group.id}`; tab.className = 'pvc-hud-tab';
      tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', `pvc-panel-${group.id}`);
      const icon = document.createElement('span'); icon.className = 'pvc-tab-icon';
      icon.setAttribute('aria-hidden', 'true');
      // Fixed, bundled geometry; no site/user data is interpolated into SVG markup.
      setUiMarkup(icon, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">${group.icon}</svg>`);
      const caption = document.createElement('span'); caption.className = 'pvc-tab-caption'; setUiText(caption, group.label);
      tab.appendChild(icon); tab.appendChild(caption); navigation.appendChild(tab); tabs.push(tab);
      const panel = document.createElement('div');
      panel.id = `pvc-panel-${group.id}`; panel.className = 'pvc-hud-panel pvc-hide-on-collapse';
      panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', tab.id);
      // Every panel has a focus stop, including Settings whose first item is a label.
      panel.tabIndex = 0;
      for (const selector of group.nodes) {
        const node = popup.querySelector(selector);
        if (node) panel.appendChild(node); // Move existing controls; retain values, state and listeners.
      }
      content.appendChild(panel); panels.push(panel);
      if (group.id === 'subtitles') {
        panel.querySelector('.pvc-menu-section')?.classList.remove('pvc-section-collapsed');
        panel.querySelector('.pvc-section-header')?.setAttribute('aria-expanded', 'true');
      }
    }
    function activate(index, moveFocus = false) {
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
        panels[i].hidden = i !== index;
      });
      if (moveFocus) tabs[index].focus();
      resetIdleTimer(popup); clampPopupToViewport(popup);
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', e => { e.stopPropagation(); activate(index); });
      tab.addEventListener('keydown', e => {
        let next;
        if (e.key === 'ArrowDown') next = (index + 1) % tabs.length;
        if (e.key === 'ArrowUp') next = (index + tabs.length - 1) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        if (next === undefined) return;
        e.preventDefault(); e.stopPropagation(); activate(next, true);
      });
    });
    const settings = panels.find(panel => panel.id === 'pvc-panel-settings');
    const accessibility = document.createElement('details');
    accessibility.id = 'pvc-accessibility'; accessibility.className = 'pvc-accessibility';
    const summary = document.createElement('summary');
    setUiText(summary, 'Erişilebilirlik'); accessibility.appendChild(summary);
    const options = [
      ['keepVisible', 'Paneli açık tut'], ['textScale'],
      ['highContrast', 'Yüksek kontrast'], ['reduceMotion', 'Panel animasyonlarını azalt']
    ];
    for (const [key, label] of options) {
      if (key === 'textScale') {
        // Stepwise enlargement replaces the old on/off "larger text" switch (user decision, 14 Nov).
        const row = document.createElement('div'); row.className = 'pvc-setting-row pvc-scale-row';
        const caption = document.createElement('span'); caption.id = 'pvc-a11y-scale-label'; setUiText(caption, 'Yazı ve denetim boyutu');
        const group = document.createElement('div'); group.className = 'pvc-scale-options'; group.setAttribute('role', 'radiogroup');
        group.setAttribute('aria-labelledby', caption.id);
        for (const scale of TEXT_SCALES) {
          const button = document.createElement('button'); button.type = 'button'; button.className = 'pvc-chip-btn pvc-scale-btn';
          button.setAttribute('data-pvc-scale', String(scale)); button.setAttribute('role', 'radio');
          setUiText(button, `%${scale}`);
          button.addEventListener('click', e => {
            e.stopPropagation(); if (button.disabled) return;
            hudAccessibility.textScale = scale; refreshUiAccessibility(popup); syncHudPreferences();
          });
          group.appendChild(button); textScaleButtons.push(button);
        }
        row.appendChild(caption); row.appendChild(group); accessibility.appendChild(row);
        updateTextScaleControls();
        continue;
      }
      const row = document.createElement('label'); row.className = 'pvc-setting-row';
      const checkbox = document.createElement('input'); checkbox.type = 'checkbox';
      checkbox.id = `pvc-a11y-${key}`; checkbox.checked = hudAccessibility[key];
      const caption = document.createElement('span'); setUiText(caption, label);
      const control = document.createElement('span'); control.className = 'pvc-switch';
      const track = document.createElement('span'); track.className = 'pvc-switch-track'; track.setAttribute('aria-hidden', 'true');
      checkbox.setAttribute('role', 'switch');
      control.appendChild(checkbox); control.appendChild(track);
      row.appendChild(caption); row.appendChild(control); accessibility.appendChild(row);
      checkbox.addEventListener('change', e => {
        e.stopPropagation(); hudAccessibility[key] = checkbox.checked;
        refreshUiAccessibility(popup);
        syncHudPreferences();
      });
    }
    const shortcutRow = document.createElement('div'); shortcutRow.className = 'pvc-setting-row';
    const shortcutLabel = document.createElement('span'); setUiText(shortcutLabel, 'Klavye Kısayolları');
    shortcutRow.appendChild(shortcutLabel);
    const shortcutButton = popup.querySelector('#pvc-hotkeys-toggle-btn');
    shortcutButton.setAttribute('aria-pressed', String(hotkeysEnabled));
    shortcutRow.appendChild(shortcutButton); accessibility.appendChild(shortcutRow);
    const note = document.createElement('p'); note.className = 'pvc-settings-note';
    setUiText(note, 'Bu tercihler sayfa yenilenince sıfırlanır.');
    accessibility.appendChild(note);
    settings.insertBefore(accessibility, settings.querySelector('#pvc-section-filters'));
    accessibility.addEventListener('toggle', () => { resetIdleTimer(popup); clampPopupToViewport(popup); });
    createThemePicker(settings, popup);
    const about = document.createElement('details');
    about.id = 'pvc-about'; about.className = 'pvc-about';
    const aboutSummary = document.createElement('summary'); setUiText(aboutSummary, 'FilmDeck Hakkında');
    about.appendChild(aboutSummary);
    const makerBrand = popup.querySelector('#pvc-brand-footer');
    if (makerBrand) about.appendChild(makerBrand);
    for (const text of ['FilmDeck by NOk', `Sürüm ${EXTENSION_VERSION}`, 'Video ve altyazı kontrolleri.']) {
      const line = document.createElement('p'); setUiText(line, text); about.appendChild(line);
    }
    const sourceLink = document.createElement('a');
    sourceLink.href = 'https://github.com/NOkrep/FilmDeck';
    sourceLink.target = '_blank'; sourceLink.rel = 'noopener noreferrer';
    setUiText(sourceLink, 'GPL-3.0 lisansı · Kaynak kodu');
    sourceLink.addEventListener('click', e => e.stopPropagation()); about.appendChild(sourceLink);
    about.addEventListener('toggle', () => { resetIdleTimer(popup); clampPopupToViewport(popup); });
    settings.appendChild(about);
    decorateUiComponents(popup);
    applyUiAccessibility(popup);
    activate(0);
  }
  // END HUD NAVIGATION

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.type === 'PVC_PAGE_ARMED') { armPage(); return; }
    if (event.data.type === 'PVC_REMOTE_SOURCE_START') { startRemoteSource(event.data.payload?.session); return; }
    if (event.data.type === 'PVC_REMOTE_CLEAR') { clearRemoteSession(true, event.data.payload?.keepOpen === true); return; }
    if (event.data.type === 'PVC_RESCAN_OPEN_HUD') {
      const popup = document.getElementById('pvc-controller-popup');
      if (!popup || popup.style.display === 'none') return;
      invalidateMediaDiscovery();
      startQualityWatch(); renderDynamicQualityButtons(); updateRealtimeResolutionBadge();
      const { video } = findVideoAndPlayer();
      if (!video || video.readyState === 0) window.postMessage({ type: 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
      return;
    }
    if (event.data.type === 'PVC_REMOTE_SOURCE_SUSPEND') { clearRemoteSession(false); return; }
    if (event.data.type === 'PVC_REMOTE_STATE') { acceptRemoteState(event.data.payload); return; }
    if (event.data.type === 'PVC_REMOTE_REPLY') { acceptRemoteReply(event.data.payload); return; }
    if (event.data.type === 'PVC_EXEC_REMOTE_COMMAND') { executeRemoteCommand(event.data.payload); return; }
    if (event.data.type === 'PVC_SOURCE_FULLSCREEN' && remoteSourceSession === event.data.payload?.session
        && typeof event.data.payload?.value === 'boolean') {
      remoteAncestorFullscreen = event.data.payload.value; syncRemoteFullscreen(); return;
    }
    if (typeof event.data.type === 'string' && event.data.type.startsWith('PVC_APPLY_PLATFORM_')) {
      const platform = event.data.type.slice('PVC_APPLY_PLATFORM_'.length);
      if (Object.hasOwn(DIAGNOSTIC_PLATFORMS, platform)) diagnosticPagePlatform = platform;
      return;
    }
    if (event.data.type === 'PVC_APPLY_LANGUAGE_TR' || event.data.type === 'PVC_APPLY_LANGUAGE_EN') {
      setUiLanguage(event.data.type === 'PVC_APPLY_LANGUAGE_TR' ? 'tr' : 'en', false);
      return;
    }
    if (event.data.type === 'PVC_TOGGLE_POPUP' || event.data.type === 'PVC_TOGGLE_UI' || event.data.type === 'NOK_CONTROLLER_TOGGLE') {
      togglePvcPopup();
    } else if (event.data.type === 'PVC_OPEN_IF_MEDIA') {
      if (deepFindMediaElements().some(item => item.video.readyState > 0)) {
        window.postMessage({ type: 'PVC_OPEN_POPUP' }, '*');
      } else window.postMessage({ type: 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
    } else if (event.data.type === 'PVC_HIDE_POPUP') {
      const popup = document.getElementById('pvc-controller-popup');
      if (popup) popup.style.display = 'none';
    } else if (event.data.type === 'PVC_OPEN_POPUP') {
      if (frameProtocol && window.parent !== window && !isFullscreenMode() && !remoteSourceSession) {
        window.postMessage({ type: 'PVC_REQUEST_TOP_TOGGLE' }, '*'); return;
      }
      const popup = document.getElementById('pvc-controller-popup') || buildPvcPopup();
      popup.style.display = 'block';
      resetPopupToDefaultPosition(popup);
      clampPopupToViewport(popup);
      resetIdleTimer(popup);
      startQualityWatch();
      renderDynamicQualityButtons();
      updateRealtimeResolutionBadge();
      const { video } = findVideoAndPlayer();
      window.postMessage({ type: video && video.readyState > 0 ? 'PVC_HUD_OPENED' : 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
      if (video && video.readyState > 0) { monitorVideoResolution(video); adoptMediaVolume(video); }
      showToast(`FilmDeck Aktif (v${EXTENSION_VERSION})`);
    }
  });

  console.log(`[NOkrep] FilmDeck v${EXTENSION_VERSION} aktif.`);

  const GITHUB_REPO_URL = 'https://github.com/NOkrep/FilmDeck';
  const HOSTNAME = window.location.hostname;

  // Bellek içi geçici durumlar (Stateless / In-Memory Only)
  let idleDelaySeconds = 2;
  let idleTimerStep1 = null;
  let idleTimerStep2 = null;
  let activeForcedQualityId = '';
  let activeForcedQualityLabel = '';
  let pendingQualityLabel = '';
  let pendingQualityHeight = 0;
  let pendingTimeoutTimer = null;
  let lastObservedResolution = 'Ölçülüyor...';
  let cachedDiscoveredQualities = [];
  let currentActiveAdapterName = 'GenericAdapter';
  let userForcedAdapterName = '';
  let adapterHealthStatus = 'healthy';
  let activeDrmState = { isDrm: false, keySystem: '', label: '' };
  let isMediaInShadowDom = false;
  let targetPuhuMediaLevel = null;
  let targetPuhuSmilLevel = null;
  let puhuFallbackAttempted = false;
  let lastCapturedDygApiUrl = '';

  // Klavye Kısayolları Durumu (In-Memory)
  let hotkeysEnabled = true;

  // Web Audio API State (Ses Yükseltme %0 - %300 & Mono/Stereo)
  let currentAudioVolumePercent = 100;
  let currentAudioMode = 'stereo'; // 'stereo' | 'mono'
  let audioContextInstance = null;
  let audioGainNodeInstance = null;
  let audioSplitterNodeInstance = null;
  let audioMergerNodeInstance = null;
  let audioSourceElementMap = new WeakMap();

  // Görüntü Filtreleri ve Gece Kalkanı Durumu (In-Memory)
  let videoFilterState = {
    brightness: 100, // 50 - 150
    contrast: 100,   // 50 - 150
    saturate: 100,   // 0 - 200
    nightShield: false,
    invert: false
  };

  // Bellek İçi Harici Altyazı Durumu (In-Memory)
  let customSubtitleCues = []; // [{ start: number, end: number, text: string }]
  let subtitleOffsetMs = 0; // With a drift correction this is the offset at drift.anchor.
  let subtitleDrift = null; // { rate: ms per video second, anchor: video seconds } once two sync points are set.
  let subtitleSyncPoint = null; // The first sync point { time, offset } while the second one is awaited.
  let subtitleFileName = '';
  let subtitleOverlayEnabled = true;
  let subtitleLoadStatus = 'not-loaded';
  let subtitleRenderStatus = 'not-loaded';

  // Amazon IVS Player Global Kanca
  let globalCapturedIvsPlayer = null;

  // FRAME PRESENTATION: bounded UI state; media stays in its owning document.
  const frameProtocol = globalThis.NOkFrameProtocol || null;
  let remotePresentation = null, remotePresentationSession = null;
  let hudCollapsed = false, hudPlacement = null; // Placement stays null until the user moves the panel.
  let hudPlacementResyncUntil = 0; // A fullscreen change can report its final viewport just after the handover.
  let localVideoSeen = false, localSearchAfterLoss = false, topBeforeNoVideoAlert = null;
  // The alert makes the panel taller. A low panel moves up to stay on screen and returns once the alert clears.
  function setNoVideoAlertVisible(show) {
    const alert = document.getElementById('pvc-no-video-alert'), next = show ? 'block' : 'none';
    if (!alert || alert.style.display === next) return;
    const popup = document.getElementById('pvc-controller-popup');
    const before = popup?.getBoundingClientRect().top;
    alert.style.display = next;
    if (!popup || popup.style.display === 'none') return;
    if (show) {
      clampPopupToViewport(popup);
      topBeforeNoVideoAlert = popup.getBoundingClientRect().top !== before ? before : null;
    } else if (topBeforeNoVideoAlert !== null) {
      popup.style.setProperty('top', `${Math.round(topBeforeNoVideoAlert)}px`, 'important');
      topBeforeNoVideoAlert = null;
      clampPopupToViewport(popup);
    }
  }
  let remoteSourceSession = null, remoteSourceOwner = null, remoteAncestorFullscreen = false, remoteSourceActive = true;
  let remoteSourceTarget = null;
  let pendingRemoteSourceSession = null;
  let remoteSourceRevision = 0, remoteSourceSignature = '', remoteSourceQualities = [], remoteSourceCandidates = [];
  let remoteRequestId = 0;
  let remoteFilterQueued = null, remoteFilterFlight = null, remoteFilterIntent = null;
  const remoteRequests = new Map(), retiredRemoteSessions = new Set(), remoteObjectTokens = new WeakMap();
  let remoteObjectToken = 0;
  function postHudSignal(type) {
    const session = remoteSourceSession || remotePresentationSession;
    window.postMessage(session ? { type, payload: { session } } : { type }, '*');
  }
  function clearRemoteSession(retire = true, keepOpen = false) {
    // A source frame that accepted a value but has not drawn it yet must still apply it.
    if (remoteSourceSession && filterUpdateFrame !== null) {
      cancelAnimationFrame(filterUpdateFrame); filterUpdateFrame = null;
      cancelVideoFilterDraw(); applyVideoFiltersToElement();
    } else flushVideoFilterDraw();
    clearPipActivationPrompt();
    const hadRemote = remotePresentation || remoteSourceSession;
    if (retire) for (const session of [remotePresentationSession, remoteSourceSession, pendingRemoteSourceSession]) if (session) retiredRemoteSessions.add(session);
    while (retiredRemoteSessions.size > 8) retiredRemoteSessions.delete(retiredRemoteSessions.values().next().value);
    for (const pending of remoteRequests.values()) { clearTimeout(pending.timer); pending.resolve({ ok: false, code: 'stale' }); }
    remoteRequests.clear();
    remoteFilterQueued = null; remoteFilterFlight = null; remoteFilterIntent = null;
    if (filterUpdateFrame !== null) { cancelAnimationFrame(filterUpdateFrame); filterUpdateFrame = null; }
    remotePresentation = null; remotePresentationSession = null; remoteSourceSession = null; remoteSourceOwner = null;
    remoteSourceTarget = null;
    pendingRemoteSourceSession = null;
    remoteAncestorFullscreen = false; remoteSourceQualities = []; remoteSourceCandidates = [];
    remoteSourceActive = true;
    clearFrameLossOffer();
    if (hadRemote) {
      clearTimeout(qualityWatchTimer);
      const popup = document.getElementById('pvc-controller-popup'); if (popup && !keepOpen) popup.style.display = 'none';
      for (const id of ['pvc-error-modal', 'pvc-adapter-modal', 'pvc-drm-modal']) document.getElementById(id)?.remove();
    }
  }
  function remoteFullscreen() { return remoteAncestorFullscreen || isFullscreenMode(); }
  function remoteIdentityToken(object) {
    if (!object || !['object', 'function'].includes(typeof object)) return 0;
    if (!remoteObjectTokens.has(object)) remoteObjectTokens.set(object, ++remoteObjectToken);
    return remoteObjectTokens.get(object);
  }
  function syncRemoteMediaOwner(video, player) {
    // Primitive identities avoid retaining a removed video, SDK instance or MediaStream.
    const next = { video: remoteIdentityToken(video), player: remoteIdentityToken(player), source: getQualitySourceKey(video, player),
      sourceObject: remoteIdentityToken(video?.srcObject), epoch: video ? qualityMediaEpochs.get(video) || 0 : 0 };
    if (remoteSourceTarget && Object.keys(next).some(key => next[key] !== remoteSourceTarget[key])) {
      cancelVideoFilterDraw(); remoteSourceOwner = frameProtocol.newSession(); clearPipActivationPrompt();
    }
    remoteSourceTarget = next;
  }
  function buildRemoteSourceState() {
    if (!frameProtocol || !remoteSourceSession) return null;
    const selection = findVideoAndPlayer(), { video, player } = selection;
    const qualities = discoverStreamQualities(selection).slice(0, 128);
    syncRemoteMediaOwner(video, player);
    updateQualityVerification(video, player);
    const candidates = getMediaCandidates().slice(0, 32).map(item => item.video);
    const signature = JSON.stringify([qualityControlState.generation, userForcedAdapterName,
      qualities.map(item => [item.id, item.height, item.bitrate, item.sourceLabel, item.representationId]), candidates.map(remoteIdentityToken)]);
    if (signature !== remoteSourceSignature) {
      remoteSourceSignature = signature; remoteSourceRevision = (remoteSourceRevision + 1) % 2147483647;
    }
    remoteSourceQualities = qualities; remoteSourceCandidates = candidates;
    const request = readQualityDiagnostics(video, player);
    const bounded = (value, min, max, fallback = 0) => typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
    return frameProtocol.cleanState({
      owner: remoteSourceOwner, revision: remoteSourceRevision, hasVideo: !!video && video.readyState > 0, fullscreen: remoteFullscreen(), hudCollapsed, hudPlacement, hudPreferences: currentHudPreferences(),
      paused: video?.paused !== false, muted: video?.muted === true,
      pipActive: !!video && ((video.ownerDocument || document).pictureInPictureElement === video || video.webkitPresentationMode === 'picture-in-picture'),
      width: Math.round(bounded(video?.videoWidth, 0, 16384)), height: Math.round(bounded(video?.videoHeight, 0, 8640)),
      rate: bounded(video?.playbackRate, 0, 16), requestedRate: targetEnforcedPlaybackRate,
      volume: bounded(video?.volume * 100, 0, 100), requestedVolume: currentAudioVolumePercent, audioMode: currentAudioMode,
      adapter: video ? currentActiveAdapterName : 'none', forcedAdapter: userForcedAdapterName || 'none', drm: !!video && detectDrmStatus(video).isDrm,
      qualities: qualities.map(item => ({ height: bounded(item.height, 0, 4320), bitrate: bounded(item.bitrate, 0, 1000000000) })),
      verification: request.verification, requestedHeight: request.requestedHeight || 0,
      requestedIndex: qualities.findIndex(item => item.id === qualityControlState.request?.id),
      decodedMatch: request.decodedMatch, renditionMatch: request.renditionMatch, playlistMapping: request.playlistMapping,
      subtitleLoaded: customSubtitleCues.length > 0, subtitleEnabled: subtitleOverlayEnabled,
      subtitleStatus: subtitleRenderStatus, subtitleOffset: subtitleOffsetMs, ...subtitleFrameState(video),
      subtitleDriftRate: subtitleDrift ? subtitleDrift.rate : 0, subtitleSyncPoint: subtitleSyncPoint ? bounded(subtitleSyncPoint.time, 0, 864000) : -1,
      // The file's clock now, for the top panel's "now this line" list; frame bridge only, never a report.
      subtitleClock: video && customSubtitleCues.length ? bounded(subtitleClockAt(subtitleOffsetMs, subtitleDrift, video.currentTime), -1, 864000, -1) : -1,
      mediaTracks: readMediaTracks(video, player), loop: loopFrameState(video), sources: sourceMeter.view(video, player),
      appearance: { ...subtitleAppearance }, filters: { ...videoFilterState },
      candidates: candidates.map(item => ({ height: Math.round(bounded(item.videoHeight, 0, 8640)) })), target: candidates.indexOf(controlledVideo),
      frameLoss: frameLossState()
    });
  }
  function publishRemoteSourceState() {
    const state = buildRemoteSourceState();
    if (state) window.postMessage({ type: 'PVC_SOURCE_STATE', payload: { session: remoteSourceSession, state } }, '*');
    return state;
  }
  function startRemoteSource(session) {
    if (!frameProtocol || !frameProtocol.cleanSession(session)) {
      window.postMessage({ type: 'PVC_OPEN_IF_MEDIA' }, '*'); return;
    }
    if (retiredRemoteSessions.has(session)) return;
    if (remoteSourceSession === session) { publishRemoteSourceState(); return; }
    clearRemoteSession(pendingRemoteSourceSession !== session);
    const { video } = findVideoAndPlayer();
    if (!video || video.readyState === 0) {
      pendingRemoteSourceSession = session;
      window.postMessage({ type: 'PVC_OPEN_IN_CHILD_FRAMES' }, '*'); return;
    }
    remoteSourceSession = session; remoteSourceOwner = frameProtocol.newSession();
    remoteSourceRevision = 0; remoteSourceSignature = ''; hudPlacement = null;
    const popup = document.getElementById('pvc-controller-popup'); if (popup) popup.style.display = 'none';
    monitorVideoResolution(video);
    adoptMediaVolume(video);
    postHudSignal('PVC_HUD_OPENED');
    publishRemoteSourceState(); startQualityWatch();
    syncRemoteFullscreen();
  }
  function syncRemoteFullscreen() {
    if (!remoteSourceSession) return;
    let popup = document.getElementById('pvc-controller-popup');
    if (remoteFullscreen()) {
      popup ||= buildPvcPopup();
      const target = getActiveContainer(); if (popup.parentElement !== target) target.appendChild(popup);
      popup.classList.add('pvc-in-fullscreen'); popup.style.display = 'block';
      syncLocalMediaHud();
      hudPlacementResyncUntil = Date.now() + 1500;
      applyHudPlacement(popup); clampPopupToViewport(popup); resetIdleTimer(popup);
    } else if (popup) { popup.style.display = 'none'; popup.classList.remove('pvc-in-fullscreen'); }
    publishRemoteSourceState();
  }
  function retryPendingRemoteSource() {
    if (pendingRemoteSourceSession) startRemoteSource(pendingRemoteSourceSession);
  }
  document.addEventListener('loadedmetadata', retryPendingRemoteSource, true);
  document.addEventListener('playing', retryPendingRemoteSource, true);
  function remoteControl(name, value) {
    if (!frameProtocol || !remotePresentation || !remotePresentationSession) return Promise.resolve({ ok: false, code: 'stale' });
    const command = frameProtocol.cleanCommand({ name, value, owner: remotePresentation.owner, revision: remotePresentation.revision });
    if (!command) { showToast('Gömülü oynatıcı bu isteği desteklemiyor.'); return Promise.resolve({ ok: false, code: 'unsupported' }); }
    const id = remoteRequestId = (remoteRequestId + 1) % 2147483647, session = remotePresentationSession;
    return new Promise(resolve => {
      const timer = setTimeout(() => {
        remoteRequests.delete(id); showToast('Gömülü oynatıcı yanıt vermedi.'); resolve({ ok: false, code: 'timeout' });
      }, name === 'report' || name === 'ping' ? 10000 : 5000);
      remoteRequests.set(id, { owner: command.owner, session, name, resolve, timer });
      window.postMessage({ type: 'PVC_REMOTE_COMMAND', payload: { session, id, command } }, '*');
    });
  }
  function queueRemoteFilters(value) {
    if (!remotePresentation || !remotePresentationSession) return;
    rememberRemoteFilterIntent(value);
    remoteFilterQueued = { value: { ...value }, owner: remotePresentation.owner, session: remotePresentationSession };
    flushRemoteFilters();
  }
  function rememberRemoteFilterIntent(value) {
    remoteFilterIntent = { value: { ...value }, owner: remotePresentation.owner, session: remotePresentationSession };
  }
  function sameFilterValues(a, b) {
    return a && b && ['brightness', 'contrast', 'saturate', 'nightShield', 'invert'].every(key => a[key] === b[key]);
  }
  function syncRemoteFilters(state) {
    if (remoteFilterIntent && (remoteFilterIntent.owner !== state.owner || remoteFilterIntent.session !== remotePresentationSession)) remoteFilterIntent = null;
    if (remoteFilterIntent && (!sameFilterValues(state.filters, remoteFilterIntent.value)
        || remoteFilterFlight || remoteFilterQueued || filterUpdateFrame !== null)) return;
    remoteFilterIntent = null;
    videoFilterState = { ...state.filters };
  }
  function flushRemoteFilters() {
    if (remoteFilterFlight || !remoteFilterQueued) return;
    const queued = remoteFilterQueued; remoteFilterQueued = null;
    if (queued.owner !== remotePresentation?.owner || queued.session !== remotePresentationSession) return;
    remoteFilterFlight = queued;
    remoteControl('filters', queued.value).then(reply => {
      // Clearing/replacing a session must not let an old reply dispatch a new command.
      if (remoteFilterFlight !== queued) return;
      remoteFilterFlight = null;
      if (!reply.ok && !remoteFilterQueued && sameFilterValues(remoteFilterIntent?.value, queued.value)) remoteFilterIntent = null;
      flushRemoteFilters();
    });
  }
  function acceptRemoteReply(payload) {
    if (payload?.session !== remotePresentationSession) return;
    const reply = frameProtocol?.cleanReply(payload.reply), pending = reply && remoteRequests.get(reply.id);
    if (!pending || pending.owner !== reply.owner || pending.owner !== remotePresentation?.owner) return;
    clearTimeout(pending.timer); remoteRequests.delete(reply.id); pending.resolve(reply);
    if (!reply.ok) showToast(reply.code === 'stale' ? 'Kalite listesi değişti; yeniden seçin.'
      : pending.name === 'pip' ? pipFailureMessage(reply.code) : 'Gömülü oynatıcı bu isteği uygulayamadı.');
  }
  async function executeRemoteCommand(payload) {
    if (!frameProtocol || !remoteSourceSession || payload?.session !== remoteSourceSession) return;
    const command = frameProtocol.cleanCommand(payload.command), id = payload.id;
    if (!command || !Number.isInteger(id) || id < 0 || id > 2147483647) return;
    const session = remoteSourceSession, state = buildRemoteSourceState(), owner = remoteSourceOwner;
    let reply = { id, owner, ok: true, code: 'ok' };
    // Only index-based choices depend on inventory order. Every media command still pins its owner.
    if (!state || command.owner !== owner || (['quality', 'target'].includes(command.name) && command.revision !== state.revision)) reply = { ...reply, ok: false, code: 'stale' };
    else {
      try {
        const { video, player } = findVideoAndPlayer(), value = command.value;
        if ((!video || video.readyState === 0) && !['refresh', 'report', 'presentation-active', 'frame-loss-answered', 'hotkeys', 'hud-collapsed', 'hud-placement', 'hud-preferences'].includes(command.name)) throw new Error('no-media');
        switch (command.name) {
          case 'speed': if (!setSpeed(value)) throw new Error('speed'); break;
          case 'volume': setAudioVolume(value); break;
          case 'audio': setAudioMode(value); break;
          case 'hud-collapsed': setHudCollapsed(value); break;
          case 'hud-placement': hudPlacement = value; break;
          case 'hud-preferences': applyHudPreferences(value); break;
          case 'seek': if (!seekBy(value)) throw new Error('seek'); break;
          case 'quality': if (!remoteSourceQualities[value] || !requestQuality(remoteSourceQualities[value], video, player)) throw new Error('quality'); break;
          case 'target': controlledVideo = value < 0 ? null : remoteSourceCandidates[value]; if (value >= 0 && !controlledVideo) throw new Error('target'); break;
          case 'adapter': userForcedAdapterName = value === 'none' ? '' : value; getActiveAdapter(video, player); break;
          case 'filters': videoFilterState = { ...value }; scheduleVideoFilterUpdate(); break;
          case 'appearance': Object.assign(subtitleAppearance, value); updateSubtitleAppearanceControls();
            if (video.__nokSubtitleTrack?.cues) for (const cue of video.__nokSubtitleTrack.cues) { cue.snapToLines = false; cue.line = 100 - value.bottom; }
            renderCustomSubtitleCue(video); break;
          case 'subtitle-load': customSubtitleCues = value; subtitleFileName = 'External subtitles'; resetSubtitleTiming();
            subtitleOverlayEnabled = true; subtitleLoadStatus = 'loaded'; addDiagnosticLog('INFO', 'SUBTITLE_LOADED');
            injectNativeTextTrackCues(video); renderCustomSubtitleCue(video); break;
          case 'subtitle-visible': subtitleOverlayEnabled = value; injectNativeTextTrackCues(video); renderCustomSubtitleCue(video); break;
          case 'subtitle-offset': if (value === 0) { resetSubtitleTiming(); applySubtitleTiming(); addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: 0 }); } else shiftSubtitleSync(value); break;
          case 'subtitle-drift': if (value === 'mark') markSubtitleSyncPoint(); else clearSubtitleDrift(value); break;
          case 'subtitle-offset-set': setSubtitleOffset(value); break;
          case 'subtitle-align': alignSubtitleCueNow(value); break;
          case 'media-track': if (!selectMediaTrack(video, player, value)) throw new Error('media-track'); break;
          case 'loop': loopEngine.apply(value.op, value.value, video, player); break;
          case 'sources': if (!sourceMeter.apply(value.op, value.id, video, player) && value.op === 'select') throw new Error('sources'); break;
          case 'hotkeys': hotkeysEnabled = value; break;
          case 'presentation-active': remoteSourceActive = value; break;
          case 'frame-loss-answered': frameLossAnswered = value; clearFrameLossOffer(); break;
          case 'play': if (video.paused) await video.play(); else video.pause(); break;
          case 'pip': reply = { ...reply, ...await toggleLocalPictureInPicture() }; break;
          case 'ping': {
            const result = await testCdnPing(false);
            if (lastPingStatus !== 'not-tested') reply.pingStatus = lastPingStatus;
            if (result?.ms !== undefined) { reply.ms = result.ms; if (result.ageMinutes > 0) reply.ageMinutes = Math.min(result.ageMinutes, 1440); }
            else reply = { ...reply, ok: false, code: 'failed' };
            break;
          }
          case 'report': reply.report = buildDiagnosticPayload(video ? 'USER_MANUAL_DIAGNOSTIC' : 'NO_VIDEO_FOUND'); break;
          case 'drm-info': break;
          case 'refresh': invalidateMediaDiscovery(); break;
          default: reply = { ...reply, ok: false, code: 'unsupported' };
        }
      } catch (_) { reply = { id, owner, ok: false, code: 'failed' }; }
    }
    if (remoteSourceSession !== session || remoteSourceOwner !== owner) return;
    const safe = frameProtocol.cleanReply(reply);
    if (safe) window.postMessage({ type: 'PVC_SOURCE_REPLY', payload: { session, reply: safe } }, '*');
    publishRemoteSourceState();
  }
  function acceptRemoteState(payload) {
    const session = frameProtocol?.cleanSession(payload?.session), state = frameProtocol?.cleanState(payload?.state);
    if (!session || !state || retiredRemoteSessions.has(session) || window !== window.top) return;
    const first = remotePresentationSession !== session;
    // A panel the user already has open keeps its place when a new source takes over.
    const wasOpen = document.getElementById('pvc-controller-popup')?.style.display === 'block';
    const leftFullscreen = !first && remotePresentation?.fullscreen === true && state.fullscreen === false;
    let resumePresentation = false;
    if (first) clearRemoteSession();
    if (remotePresentation && remotePresentation.owner !== state.owner) {
      for (const pending of remoteRequests.values()) { clearTimeout(pending.timer); pending.resolve({ ok: false, code: 'stale' }); }
      remoteRequests.clear();
      const popup = document.getElementById('pvc-controller-popup');
      if (popup) { resumePresentation = popup.__nokLastActivity === true; popup.__nokLastActivity = null; }
    }
    // A source engine that restarts inside the same session (e.g. the frame navigates) begins from defaults;
    // the visible top HUD's own choices go to it, or its defaults (toolbar layout, size, theme) would replace them.
    const newOwner = !first && !!remotePresentation && remotePresentation.owner !== state.owner;
    remotePresentationSession = session; remotePresentation = state;
    // The visible top HUD owns the initial preference; later snapshots carry source/fullscreen changes.
    if (first && state.hudCollapsed !== hudCollapsed) remoteControl('hud-collapsed', hudCollapsed);
    if (first && hudPlacement) remoteControl('hud-placement', hudPlacement);
    if (first || newOwner) remoteControl('hud-preferences', currentHudPreferences());
    renderRemoteHud();
    if (resumePresentation) document.getElementById('pvc-controller-popup')?.__nokActivity?.(true);
    if (leftFullscreen && state.hudPlacement) {
      hudPlacement = state.hudPlacement; hudPlacementResyncUntil = Date.now() + 1500;
      applyHudPlacement(document.getElementById('pvc-controller-popup'));
    }
    if (first) {
      const popup = document.getElementById('pvc-controller-popup'); if (!wasOpen) resetPopupToDefaultPosition(popup); clampPopupToViewport(popup); resetIdleTimer(popup);
    }
  }
  function renderRemoteHud() {
    const state = remotePresentation; if (!state) return;
    const popup = document.getElementById('pvc-controller-popup') || buildPvcPopup();
    popup.__nokActivity = active => {
      if (popup.__nokLastActivity === active) return;
      popup.__nokLastActivity = active; remoteControl('presentation-active', active);
    };
    const target = getActiveContainer();
    const blockedTarget = ['IFRAME', 'FRAME', 'VIDEO'].includes(target.tagName);
    if (!blockedTarget && popup.parentElement !== target) target.appendChild(popup);
    popup.style.display = state.fullscreen || blockedTarget ? 'none' : 'block';
    const text = (id, value) => setUiText(document.getElementById(id), value);
    const value = (id, next) => { const input = document.getElementById(id); if (input && document.activeElement !== input) input.value = String(next); };
    if (remoteRequests.size === 0) {
      currentAudioVolumePercent = state.requestedVolume; targetEnforcedPlaybackRate = state.requestedRate;
      currentAudioMode = state.audioMode; syncRemoteFilters(state); Object.assign(subtitleAppearance, state.appearance);
      applyHudPreferences(state.hudPreferences);
      syncAudioModeUi(currentAudioMode); setHudCollapsed(state.hudCollapsed);
      subtitleOverlayEnabled = state.subtitleEnabled; subtitleOffsetMs = state.subtitleOffset;
      // The top panel only shows the correction; the media frame computes and applies it.
      subtitleDrift = state.subtitleDriftRate ? { rate: state.subtitleDriftRate, anchor: 0 } : null;
      subtitleSyncPoint = state.subtitleSyncPoint >= 0 ? { time: state.subtitleSyncPoint, offset: 0 } : null;
      value('pvc-speed-slider', state.requestedRate); value('pvc-volume-slider', state.requestedVolume);
      updateVolumeSliderVisualGain(document.getElementById('pvc-volume-slider'), state.requestedVolume);
      updateFilterUiBadges(); updateSubtitleAppearanceControls();
    }
    userForcedAdapterName = state.forcedAdapter === 'none' ? '' : state.forcedAdapter;
    lastObservedResolution = state.hasVideo ? `${state.width}x${state.height} (${state.height}p)` : '—';
    text('pvc-realtime-res-badge', `Gerçek: ${lastObservedResolution}`); text('pvc-mini-res-val', `${state.height || '—'}p`);
    text('pvc-hdr-speed-badge', `${state.requestedRate}x`); text('pvc-mini-speed-val', `${state.rate}x`);
    text('pvc-hdr-volume-badge', `%${state.requestedVolume}`); text('pvc-mini-vol-val', `%${state.volume} (${state.audioMode === 'mono' ? 'M' : 'S'})`);
    text('pvc-hdr-audio-badge', state.audioMode.toUpperCase()); text('pvc-active-adapter-badge', state.adapter);
    setUiTipStop(document.getElementById('pvc-active-adapter-badge'), adapterTip(state.adapter));
    updatePipButtonsState(state.pipActive);
    text('pvc-mini-adapter-val', state.adapter.replace('Adapter', ''));
    const miniDrm = document.getElementById('pvc-mini-drm-icon'); if (miniDrm) miniDrm.style.display = state.drm ? 'inline-flex' : 'none';
    text('pvc-sub-offset-badge', subtitleOffsetText(state.subtitleOffset, false));
    updateSubtitleDriftControls(); updateMediaTrackControls();
    setUiText(document.getElementById('pvc-sub-toggle-btn'), state.subtitleEnabled ? 'Altyazı: Açık' : 'Altyazı: Gizli', state.subtitleEnabled ? 'eye' : 'eyeOff');
    // Easy-read on/off buttons are switch rows: the class drives the look, aria-checked tells screen readers.
    const subToggle = document.getElementById('pvc-sub-toggle-btn');
    subToggle?.classList.toggle('pvc-active', !!state.subtitleEnabled); subToggle?.setAttribute('aria-checked', String(!!state.subtitleEnabled));
    text('pvc-sub-status-text', state.subtitleLoaded ? 'Altyazı yüklü (oynatıcı çerçevesinde).' : 'Yüklü altyazı yok (Sıfır Depolama RAM Modu)');
    updateSubtitleExplanation(null);
    const drmBadge = document.getElementById('pvc-drm-status-badge'); if (drmBadge) drmBadge.style.display = state.drm ? 'block' : 'none';
    setNoVideoAlertVisible(!state.hasVideo);
    renderFrameLossNotice();
    renderRemoteQualities(); renderRemoteTargets();
    if (typeof renderRemoteLoop === 'function') renderRemoteLoop(state);
    // The frame's paused state is not shown anywhere in the classic panel, so the toolbar is told directly.
    // (The guard lets unit tests run this function on its own.)
    if (typeof scheduleToolbarSync === 'function') scheduleToolbarSync();
  }
  function renderRemoteQualities() {
    const state = remotePresentation, container = document.getElementById('pvc-dynamic-quality-container');
    if (!state || !container) return;
    const signature = JSON.stringify([state.owner, state.revision, uiLanguage, state.qualities, state.playlistMapping]);
    if (container.__nokRemoteSignature !== signature) {
      setUiMarkup(container, ''); container.__nokRemoteSignature = signature;
      state.qualities.forEach((quality, index) => {
        const button = document.createElement('button'); button.className = 'pvc-quality-chip-btn'; button.type = 'button';
        const label = quality.height > 0 ? `${quality.height}p` : quality.bitrate > 0 ? `${(quality.bitrate / 1000000).toFixed(1)} Mb/sn` : `Seviye ${index + 1}`;
        setUiText(button, label); button.__nokRemoteIndex = index;
        button.__nokTipBase = quality.bitrate > 0 ? `${(quality.bitrate / 1000000).toFixed(1)} Mb/sn` : null;
        const owner = state.owner, revision = state.revision;
        button.onclick = e => { e.stopPropagation(); if (remotePresentation?.owner === owner && remotePresentation.revision === revision) remoteControl('quality', index); };
        container.appendChild(button);
      });
      const note = document.createElement('span'); note.className = 'pvc-quality-inventory-note';
      setUiText(note, state.qualities.length ? 'Kaynak menüsü ve oynatıcı seviyeleri birlikte listelenir; tüm kaynakların bulunduğu doğrulanmadı.' : 'Bu oynatıcıda kullanılabilir kalite kontrolü bulunamadı.'); container.appendChild(note);
      if (state.playlistMapping === 'shared-playlist') {
        const warning = document.createElement('span'); warning.className = 'pvc-quality-inventory-note';
        setUiText(warning, 'Farklı kalite etiketleri aynı oynatma listesine bağlı. Gerçek görüntü kalitesi etiketlerden farklı olabilir.'); container.appendChild(warning);
      }
    }
    for (const button of container.querySelectorAll('button')) {
      const selected = state.requestedIndex >= 0 && button.__nokRemoteIndex === state.requestedIndex;
      const confirmed = selected && ['confirmed', 'decoded-match'].includes(state.verification);
      button.classList.toggle('pvc-active', confirmed); button.classList.toggle('pvc-requested', selected && !confirmed); button.setAttribute('aria-pressed', String(confirmed));
      setUiTip(button, qualityChipTip(button.__nokTipBase, selected ? state.verification : null));
    }
    setUiText(document.getElementById('pvc-quality-count-badge'), `${state.qualities.length} seviye`);
    const labels = { pending: 'Bekleniyor', confirmed: 'Doğrulandı', 'decoded-match': 'Görüntü eşleşti', 'rendition-confirmed': 'Oynatıcı seçti; görüntü bekleniyor', 'timed-out': 'Doğrulanamadı', rejected: 'Reddedildi' };
    setUiText(document.getElementById('pvc-quality-status'), state.verification === 'not-verified' ? 'Kalite isteği yok.'
      : `İstenen ${state.requestedHeight ? state.requestedHeight + 'p' : '—'} · oynatılan ${state.height ? state.height + 'p' : '—'} · ${labels[state.verification]}`);
    setUiTipStop(document.getElementById('pvc-quality-status'), qualityChipTip(null, state.verification));
  }
  function renderRemoteTargets() {
    const select = document.getElementById('pvc-video-target'), state = remotePresentation;
    if (!select || !state || document.activeElement === select) return;
    const signature = JSON.stringify([state.owner, state.revision, state.candidates, uiLanguage]);
    if (select.__nokRemoteSignature !== signature) {
      setUiMarkup(select, ''); select.__nokRemoteSignature = signature;
      const automatic = document.createElement('option'); automatic.value = 'auto'; setUiText(automatic, 'Otomatik seçim'); select.appendChild(automatic);
      state.candidates.forEach((candidate, index) => {
        const option = document.createElement('option'); option.value = String(index); setUiText(option, `Video ${index + 1} · ${candidate.height ? candidate.height + 'p' : '—'}`); select.appendChild(option);
      });
    }
    select.value = state.target < 0 ? 'auto' : String(state.target);
  }
  function setHudCollapsed(value) {
    hudCollapsed = value;
    const popup = document.getElementById('pvc-controller-popup');
    if (!popup) return;
    const changed = popup.classList.contains('pvc-collapsed') !== value;
    popup.classList.toggle('pvc-collapsed', value);
    const button = document.getElementById('pvc-collapse-btn');
    if (button) {
      if (changed || !button.firstChild) setUiMarkup(button, uiIcon(value ? 'plus' : 'minus'));
      button.setAttribute('aria-expanded', String(!value));
    }
    if (changed) clampPopupToViewport(popup);
  }
  function syncAudioModeUi(mode) {
    setUiText(document.getElementById('pvc-hdr-audio-badge'), mode.toUpperCase());
    for (const value of ['stereo', 'mono']) {
      const button = document.getElementById(`pvc-audio-${value}-btn`);
      button?.classList.toggle('pvc-audio-active', mode === value);
      button?.setAttribute('aria-pressed', String(mode === value));
    }
  }
  function syncLocalMediaHud() {
    if (remotePresentation) return;
    const speed = document.getElementById('pvc-speed-slider'); if (speed) speed.value = String(targetEnforcedPlaybackRate);
    const volume = document.getElementById('pvc-volume-slider');
    if (volume) { volume.value = String(currentAudioVolumePercent); updateVolumeSliderVisualGain(volume, currentAudioVolumePercent); }
    setUiText(document.getElementById('pvc-hdr-speed-badge'), `${targetEnforcedPlaybackRate}x`);
    setUiText(document.getElementById('pvc-hdr-volume-badge'), `%${currentAudioVolumePercent}`);
    syncAudioModeUi(currentAudioMode); setHudCollapsed(hudCollapsed);
    const toggle = document.getElementById('pvc-sub-toggle-btn');
    setUiText(toggle, subtitleOverlayEnabled ? 'Altyazı: Açık' : 'Altyazı: Gizli', subtitleOverlayEnabled ? 'eye' : 'eyeOff'); toggle?.classList.toggle('pvc-active', subtitleOverlayEnabled); toggle?.setAttribute('aria-checked', String(subtitleOverlayEnabled));
    if (customSubtitleCues.length) setUiText(document.getElementById('pvc-sub-status-text'), `Altyazı Yüklendi: ${customSubtitleCues.length} satır`);
    setUiText(document.getElementById('pvc-sub-offset-badge'), subtitleOffsetText(subtitleOffsetMs, false));
    updateSubtitleDriftControls();
    updateFilterUiBadges(); updateSubtitleAppearanceControls(); updateRealtimeResolutionBadge();
  }
  // END FRAME PRESENTATION

  // Yalnızca seçili video ile ilişkilendirilmiş gerçek instance'lar kullanılır.
  const mediaLibraryBindings = new WeakMap();
  const hookedLibraryMethods = new WeakSet();
  const observedHlsPlayers = new WeakMap();

  function observeHlsPlayer(hls, video) {
    if (observedHlsPlayers.has(hls)) { observedHlsPlayers.get(hls).video = video; return; }
    if (typeof hls.on !== 'function') return;
    const state = { video, manifestObserved: false, declaredLevelCount: null };
    observedHlsPlayers.set(hls, state);
    let pendingRefresh = false;
    const refresh = () => {
      if (pendingRefresh || state.video.isConnected === false) return;
      pendingRefresh = true;
      setTimeout(() => {
        pendingRefresh = false;
        if (state.video.isConnected !== false && findVideoAndPlayer().video === state.video) renderDynamicQualityButtons();
      }, 100);
    };
    hls.on('hlsManifestLoading', () => {
      invalidateQualityVideo(state.video);
      state.manifestObserved = false;
      state.declaredLevelCount = null;
      refresh();
    });
    hls.on('hlsManifestLoaded', (_event, data) => {
      state.manifestObserved = true;
      state.declaredLevelCount = Array.isArray(data?.levels) ? data.levels.length : null;
      refresh();
    });
    for (const event of ['hlsManifestParsed', 'hlsLevelsUpdated', 'hlsLevelSwitched']) hls.on(event, refresh);
  }

  function rememberMediaLibrary(video, kind, player) {
    if (video?.tagName !== 'VIDEO') return;
    const bindings = mediaLibraryBindings.get(video) || {};
    bindings[kind] = player;
    mediaLibraryBindings.set(video, bindings);
    video[kind === 'hls' ? '__nokHlsPlayer' : '__nokShakaPlayer'] = player;
    if (kind === 'hls') observeHlsPlayer(player, video);
  }

  function hookMediaLibraries() {
    const wrap = (prototype, method, kind) => {
      const original = prototype?.[method];
      if (typeof original !== 'function' || hookedLibraryMethods.has(original)) return;
      const wrapped = function (...args) {
        const result = original.apply(this, args);
        try {
          const media = kind === 'hls' ? (args[0]?.media || args[0])
            : method === 'attach' ? args[0] : this.getMediaElement?.();
          rememberMediaLibrary(media, kind, this);
        } catch (_) {}
        return result;
      };
      try { prototype[method] = wrapped; hookedLibraryMethods.add(wrapped); } catch (_) {}
    };
    wrap(window.Hls?.prototype, 'attachMedia', 'hls');
    wrap(window.shaka?.Player?.prototype, 'attach', 'shaka');
    wrap(window.shaka?.Player?.prototype, 'load', 'shaka');
  }

  function findLibraryPlayer(video, kind, hint) {
    if (!video) return null;
    const bound = mediaLibraryBindings.get(video)?.[kind];
    const candidates = [bound, hint, kind === 'hls' ? video.hls : video._shakaPlayer,
      kind === 'hls' ? video.__nokHlsPlayer : video.__nokShakaPlayer];
    // Shaka UI kendisine ait oynatıcıyı dışa açar; başka videonun instance'ı alınmaz.
    for (let node = video, depth = 0; node && depth < 6; node = node.parentElement, depth++) {
      candidates.push(kind === 'hls' ? node.hls : node._shakaPlayer);
      if (kind === 'shaka') {
        try {
          const controls = node.ui?.getControls?.();
          candidates.push(controls?.getLocalPlayer?.() || controls?.getPlayer?.());
        } catch (_) {}
      }
    }
    const view = video.ownerDocument?.defaultView || window;
    if (kind === 'hls' && Array.isArray(view.Hls?.instances)) candidates.push(...view.Hls.instances);
    for (const candidate of candidates) {
      try {
        if (kind === 'hls' && candidate?.media === video && Array.isArray(candidate.levels)) {
          observeHlsPlayer(candidate, video);
          return candidate;
        }
        if (kind === 'shaka' && typeof candidate?.getVariantTracks === 'function'
            && candidate.getMediaElement?.() === video) return candidate;
      } catch (_) {}
    }
    return null;
  }

  function findVideoJsPlayer(video, hint) {
    if (!video) return null;
    const candidates = [hint, video.player, video.vjsPlayer, video.parentElement?.player];
    const view = video.ownerDocument?.defaultView || window;
    try { candidates.push(...(view.videojs?.getAllPlayers?.() || [])); } catch (_) {}
    for (const candidate of candidates) {
      if (!candidate || typeof candidate !== 'object' || typeof candidate.currentTime !== 'function'
          || typeof candidate.playbackRate !== 'function') continue;
      try {
        const element = candidate.el?.();
        if (element?.contains(video) || candidate.tech_?.el_ === video
            || candidate === video.player || candidate === video.vjsPlayer
            || candidate === video.parentElement?.player) return candidate;
      } catch (_) {}
    }
    return null;
  }

  // JW Player keeps its audio and caption lists to itself: no exposed Hls.js, no <track>, no audioTracks (v0.8.7.1).
  // Its container is the ".jwplayer" element whose id names the instance; the instance must contain this very video.
  function findJwPlayer(video) {
    if (!video) return null;
    const view = video.ownerDocument?.defaultView || window;
    let jw = null;
    try { jw = view.jwplayer; } catch (_) { return null; }
    if (typeof jw !== 'function') return null;
    const container = video.closest?.('.jwplayer');
    const candidates = [];
    try { if (container?.id) candidates.push(jw(container.id)); } catch (_) {}
    try { candidates.push(jw()); } catch (_) {}
    for (const candidate of candidates) {
      try {
        if (candidate && typeof candidate.getAudioTracks === 'function' && typeof candidate.getCaptionsList === 'function'
            && candidate.getContainer?.()?.contains?.(video)) return candidate;
      } catch (_) {}
    }
    return null;
  }

  function findYouTubePlayer(video, hint) {
    if (!video || video.readyState === 0) return null;
    const doc = video.ownerDocument || document;
    for (const player of [hint, doc.getElementById?.('movie_player'), doc.querySelector?.('.html5-video-player')]) {
      try {
        if (typeof player?.getPlayerState !== 'function' || typeof player.getAvailableQualityLevels !== 'function') continue;
        if ((player.getVideoElement?.() || player.querySelector?.('video')) === video) return player;
      } catch (_) {}
    }
    return null;
  }

  // SCRIPT load yakalama, SDK yüklenmesi ile ilk attach arasındaki aralığı kapsar.
  document.addEventListener('load', event => {
    if (event.target?.tagName === 'SCRIPT') hookMediaLibraries();
  }, true);
  hookMediaLibraries();

  function isIvsBoundToVideo(player, video) {
    if (!player || !video) return false;
    try {
      if (typeof player.getHTMLVideoElement === 'function') return player.getHTMLVideoElement() === video;
      return video.__ivsPlayer === player || video._ivsPlayer === player;
    } catch (_) { return false; }
  }
  function ivsQualityKey(quality) {
    if (!quality || typeof quality.name !== 'string' || quality.name.length > 128
        || !Number.isFinite(quality.height) || quality.height < 0 || quality.height > 4320
        || !Number.isFinite(quality.bitrate) || quality.bitrate < 0 || quality.bitrate > 1000000000) return null;
    return JSON.stringify([quality.name, quality.height, quality.bitrate]);
  }
  function hookIvsInstance(player) {
    if (!player || typeof player !== 'object') return player;
    globalCapturedIvsPlayer = player;
    if (typeof player.attachHTMLVideoElement === 'function' && !player.__nokHookedAttach) {
      player.__nokHookedAttach = true;
      const origAttach = player.attachHTMLVideoElement;
      player.attachHTMLVideoElement = function (videoEl, ...args) {
        if (videoEl) videoEl.__ivsPlayer = this;
        globalCapturedIvsPlayer = this;
        addDiagnosticLog('INFO', 'IVS_ATTACHED');
        return origAttach.apply(this, [videoEl, ...args]);
      };
    }
    return player;
  }

  try {
    const hookIvsSdk = () => {
      hookMediaLibraries();
      if (window.IVSPlayer && typeof window.IVSPlayer.create === 'function' && !window.IVSPlayer.__nokHooked) {
        window.IVSPlayer.__nokHooked = true;
        const origCreate = window.IVSPlayer.create;
        window.IVSPlayer.create = function (...args) {
          const p = origCreate.apply(this, args);
          addDiagnosticLog('INFO', 'IVS_CREATED');
          return hookIvsInstance(p);
        };
        if (window.IVSPlayer.prototype && typeof window.IVSPlayer.prototype.attachHTMLVideoElement === 'function' && !window.IVSPlayer.prototype.__nokHooked) {
          window.IVSPlayer.prototype.__nokHooked = true;
          const origProtoAttach = window.IVSPlayer.prototype.attachHTMLVideoElement;
          window.IVSPlayer.prototype.attachHTMLVideoElement = function (videoEl, ...args) {
            if (videoEl) videoEl.__ivsPlayer = this;
            globalCapturedIvsPlayer = this;
            addDiagnosticLog('INFO', 'IVS_ATTACHED');
            return origProtoAttach.apply(this, [videoEl, ...args]);
          };
        }
      }
      if (window.AmazonIVS && typeof window.AmazonIVS.createMediaPlayer === 'function' && !window.AmazonIVS.__nokHooked) {
        window.AmazonIVS.__nokHooked = true;
        const origCreate2 = window.AmazonIVS.createMediaPlayer;
        window.AmazonIVS.createMediaPlayer = function (...args) {
          const p = origCreate2.apply(this, args);
          addDiagnosticLog('INFO', 'IVS_CREATED');
          return hookIvsInstance(p);
        };
      }
    };
    hookIvsSdk();
    setInterval(hookIvsSdk, 1500);

    let _rawIVS = window.IVSPlayer;
    try {
      Object.defineProperty(window, 'IVSPlayer', {
        configurable: true,
        enumerable: true,
        get() { return _rawIVS; },
        set(val) {
          _rawIVS = val;
          hookIvsSdk();
        }
      });
    } catch (e) {}
  } catch (e) {}

  // =========================================================================
  // 🌐 ÇİFT CDN VE SMIL / BVR / TRT AĞ KANCASI (XHR / FETCH)
  // =========================================================================
  let targetNowBvrBandwidth = null;
  let lastCapturedNowPlaylistUrl = '';
  let targetTrtQualitySuffix = null;
  let lastCapturedTrtStreamUrl = '';

  function transformStreamRequestUrl(url) {
    if (typeof url !== 'string') return url;

    if (url.includes('dygvideo.dygdigital.com/api/video_info')) {
      lastCapturedDygApiUrl = url;
      addDiagnosticLog('INFO', 'STREAM_DETECTED');
      if (targetPuhuSmilLevel === '1080p.smil' && url.includes('akamai=true')) {
        const redirectUrl = url.replace('akamai=true', 'akamai=false');
        addDiagnosticLog('INFO', 'STREAM_REDIRECTED');
        return redirectUrl;
      }
    }

    if (url.includes('erbvr.com') || url.includes('ercdn.net')) {
      if (url.includes('.smil/playlist.m3u8') || url.includes('.m3u8')) {
        lastCapturedNowPlaylistUrl = url;
        addDiagnosticLog('INFO', 'STREAM_DETECTED');
      }

      if (targetNowBvrBandwidth && (url.includes('bvr_bw=') || url.includes('.ts') || url.includes('.m4s') || url.includes('.mp4'))) {
        if (url.includes('bvr_bw=')) {
          return url.replace(/bvr_bw=\d+/g, `bvr_bw=${targetNowBvrBandwidth}`);
        } else {
          const separator = url.includes('?') ? '&' : '?';
          return `${url}${separator}bvr_bw=${targetNowBvrBandwidth}`;
        }
      }
    }

    if (url.includes('cdn-v.pr.trt.com.tr') || url.includes('trt.com.tr') || url.includes('trtizle.com')) {
      if (url.includes('.m3u8') || url.includes('.ts')) {
        lastCapturedTrtStreamUrl = url;
      }
      if (targetTrtQualitySuffix && !activeDrmState.isDrm && (url.includes('master') || url.includes('.m3u8') || url.includes('.ts'))) {
        const regex = /master(1080p|720p|576p|480p|360p|240p)?/i;
        if (regex.test(url)) {
          return url.replace(regex, `master${targetTrtQualitySuffix}`);
        }
      }
    }

    return url;
  }

  (function hookNetworkRequests() {
    const originalOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      try {
        if (typeof url === 'string') {
          const transformedUrl = transformStreamRequestUrl(url);
          return originalOpen.call(this, method, transformedUrl, ...rest);
        }
      } catch (e) {}
      return originalOpen.call(this, method, url, ...rest);
    };

    const originalFetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        if (typeof input === 'string') {
          const transformedUrl = transformStreamRequestUrl(input);
          return originalFetch.call(this, transformedUrl, init);
        } else if (input instanceof Request && input.url) {
          const transformedUrl = transformStreamRequestUrl(input.url);
          if (transformedUrl !== input.url) {
            const newRequest = new Request(transformedUrl, input);
            return originalFetch.call(this, newRequest, init);
          }
        }
      } catch (e) {}
      return originalFetch.apply(this, arguments);
    };
  })();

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

  function getActiveContainer() {
    return document.fullscreenElement ||
           document.webkitFullscreenElement ||
           document.mozFullScreenElement ||
           document.msFullscreenElement ||
           document.body ||
           document.documentElement;
  }

  // =========================================================================
  // 🖥️ TAM EKRAN DİNAMİK YENİDEN YERLEŞİM (FULLSCREEN STACKING MANAGER)
  // =========================================================================
  function syncFullscreenElements() {
    if (remotePresentation) { renderRemoteHud(); return; }
    const activeTarget = getActiveContainer();
    const popup = document.getElementById('pvc-controller-popup');
    const toast = document.getElementById('pvc-quick-toast');
    const subOverlay = document.getElementById('pvc-subtitle-overlay');

    if (popup && popup.parentElement !== activeTarget) {
      activeTarget.appendChild(popup);
      if (document.fullscreenElement) {
        popup.classList.add('pvc-in-fullscreen');
        addDiagnosticLog('INFO', 'FULLSCREEN_ENTERED');
      } else {
        popup.classList.remove('pvc-in-fullscreen');
        addDiagnosticLog('INFO', 'FULLSCREEN_EXITED');
      }
      clampPopupToViewport(popup);
    }

    if (toast && toast.parentElement !== activeTarget) {
      activeTarget.appendChild(toast);
    }

    if (subOverlay && subOverlay.parentElement !== activeTarget) {
      activeTarget.appendChild(subOverlay);
    }
    if (customSubtitleCues.length) {
      const { video } = findVideoAndPlayer();
      if (video) renderCustomSubtitleCue(video);
    }
    if (remoteSourceSession) syncRemoteFullscreen();
  }

  ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
    document.addEventListener(evt, syncFullscreenElements);
  });

  function showToast(msg) {
    if (remoteSourceSession && !remoteFullscreen()) return;
    try {
      const existing = document.getElementById('pvc-quick-toast');
      if (existing) existing.remove();

      const toast = document.createElement('div');
      toast.id = 'pvc-quick-toast';
      toast.className = 'pvc-toast pvc-toast-visible';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.setAttribute('aria-atomic', 'true');
      toast.setAttribute('lang', uiLanguage);
      setUiText(toast, msg);
      
      toast.style.cssText = `
        position: fixed !important;
        top: 24px !important;
        left: 50% !important;
        transform: translateX(-50%) !important;
        background: var(--pvc-surface) !important;
        color: var(--pvc-accent-ink, #92bfd5) !important;
        border: 1px solid color-mix(in srgb, var(--pvc-accent) 45%, transparent) !important;
        padding: 8px 22px !important;
        border-radius: 24px !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        font-size: 12px !important;
        font-weight: 700 !important;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45) !important;
        z-index: 2147483647 !important;
        pointer-events: none !important;
        display: block !important;
        opacity: 1 !important;
        letter-spacing: 0.3px !important;
        transition: opacity 0.2s ease, transform 0.2s ease !important;
      `;

      const toolbarTop = toolbarToastTop();
      if (toolbarTop !== null) toast.style.setProperty('top', `${toolbarTop}px`, 'important');

      const container = getActiveContainer();
      container.appendChild(toast);
      applyUiAccessibility(toast);

      setTimeout(() => {
        if (toast.parentElement) {
          toast.style.opacity = '0';
          toast.style.transform = 'translateX(-50%) translateY(-10px)';
          setTimeout(() => {
            if (toast.parentElement) toast.remove();
          }, 250);
        }
      }, 2200);
    } catch (e) {
      console.log('[NOk Toast]', msg);
    }
  }

  // =========================================================================
  // 🛡️ DRM / EME GÜVENLİK VE ŞİFRELEME TESPİT MOTORU (DRM SENTINEL)
  // =========================================================================
  try {
    const origSetMediaKeys = HTMLMediaElement.prototype.setMediaKeys;
    if (origSetMediaKeys && !HTMLMediaElement.prototype.__nokHookedDrm) {
      HTMLMediaElement.prototype.__nokHookedDrm = true;
      HTMLMediaElement.prototype.setMediaKeys = function (mediaKeys) {
        if (mediaKeys) {
          this.__nokHasMediaKeys = true;
          this.__nokKeySystem = mediaKeys.keySystem || 'Widevine/FairPlay EME';
          addDiagnosticLog('WARN', 'DRM_DETECTED');
          updateDrmHudBadge(this);
        }
        return origSetMediaKeys.apply(this, arguments);
      };
    }
  } catch (e) {}

  document.addEventListener('encrypted', (e) => {
    if (e.target && e.target.tagName === 'VIDEO') {
      e.target.__nokEncryptedEvent = true;
      addDiagnosticLog('WARN', 'DRM_DETECTED');
      updateDrmHudBadge(e.target);
    }
  }, { capture: true, passive: true });

  function detectDrmStatus(video) {
    if (!video) return { isDrm: false, keySystem: 'Yok', label: 'Standart Akış' };
    
    const hasMediaKeys = !!video.mediaKeys || !!video.__nokHasMediaKeys;
    const hasEncrypted = !!video.__nokEncryptedEvent;
    const hasLegacy = !!video.webkitKeys || !!video.msKeys;
    const isDrm = hasMediaKeys || hasEncrypted || hasLegacy;

    let keySystem = 'Yok';
    if (isDrm) {
      if (video.mediaKeys && video.mediaKeys.keySystem) keySystem = video.mediaKeys.keySystem;
      else if (video.__nokKeySystem) keySystem = video.__nokKeySystem;
      else keySystem = 'EME Korumalı (Widevine / FairPlay)';
    }

    const state = {
      isDrm,
      keySystem,
      label: isDrm ? 'DRM Korumalı Akış' : 'Standart Akış'
    };
    activeDrmState = state;
    return state;
  }

  function updateDrmHudBadge(video) {
    const drmBadge = document.getElementById('pvc-drm-status-badge');
    const drmStatus = detectDrmStatus(video);
    if (!drmBadge) return;
    if (drmStatus.isDrm) {
      drmBadge.style.display = 'block';
      setUiText(drmBadge, `DRM Korumalı Akış (${drmStatus.keySystem})`);
    } else {
      drmBadge.style.display = 'none';
    }
  }

  // =========================================================================
  // 🔍 DERİN MEDYA VE SHADOW DOM TARAYICISI (DEEP BFS MEDIA DISCOVERY)
  // =========================================================================
  function deepFindMediaElements() {
    const discovered = [];
    const visitedShadowRoots = new Set();

    function traverse(node, inShadow = false) {
      if (!node) return;

      if (node.nodeType === 1 && node.tagName === 'VIDEO') {
        discovered.push({
          video: node,
          isShadow: inShadow,
          parent: node.parentElement || node.parentNode
        });
      }

      if (node.shadowRoot && !visitedShadowRoots.has(node.shadowRoot)) {
        visitedShadowRoots.add(node.shadowRoot);
        traverse(node.shadowRoot, true);
      }

      if (node.children) {
        for (let i = 0; i < node.children.length; i++) {
          traverse(node.children[i], inShadow);
        }
      }

      if (node.nodeType === 1 && (node.tagName === 'IFRAME' || node.tagName === 'FRAME')) {
        try {
          const doc = node.contentDocument || (node.contentWindow && node.contentWindow.document);
          if (doc) {
            traverse(doc.body || doc.documentElement, false);
          }
        } catch (e) {}
      }
    }

    traverse(document.body || document.documentElement, false);

    if (discovered.length === 0) {
      try {
        const customHosts = document.querySelectorAll('video-js, mux-player, youtube-video, shreddit-player, [data-player], .html5-video-player');
        customHosts.forEach(host => {
          if (host.shadowRoot && !visitedShadowRoots.has(host.shadowRoot)) {
            traverse(host.shadowRoot, true);
          }
          const innerVid = host.querySelector('video');
          if (innerVid && !discovered.some(d => d.video === innerVid)) {
            discovered.push({ video: innerVid, isShadow: true, parent: host });
          }
        });
      } catch (e) {}
    }

    return discovered;
  }

  // Cache discovery, not player instances: library attachment can change between calls.
  let mediaDiscoveryCache = { at: -Infinity, candidates: [] };
  let controlledVideo = null;
  function invalidateMediaDiscovery() { mediaDiscoveryCache.at = -Infinity; }
  function getMediaCandidates() {
    const now = performance.now();
    if (now - mediaDiscoveryCache.at > 1000 || mediaDiscoveryCache.candidates.some(item => item.video.isConnected === false)) {
      mediaDiscoveryCache = { at: now, candidates: deepFindMediaElements() };
    }
    return mediaDiscoveryCache.candidates;
  }
  // Attributes (including filter sliders and video styles) never invalidate the scan.
  if (typeof MutationObserver === 'function') {
    const mediaObserver = new MutationObserver(records => {
      const isUiNode = node => node?.nodeType === 1 && (node.id?.startsWith('pvc-') || node.closest?.('[id^="pvc-"]'));
      const mayChangeMedia = node => node?.nodeType === 1 && !isUiNode(node)
        && (['VIDEO', 'IFRAME', 'FRAME'].includes(node.tagName) || node.shadowRoot || node.tagName?.includes('-')
          || node.querySelector?.('video, iframe, frame'));
      if (records.some(record => !isUiNode(record.target)
          && [...record.addedNodes, ...record.removedNodes].some(mayChangeMedia))) {
        invalidateMediaDiscovery();
        releaseDetachedMediaState();
        retryPendingRemoteSource();
      }
    });
    mediaObserver.observe(document.documentElement, { childList: true, subtree: true });
  }
  document.addEventListener('playing', invalidateMediaDiscovery, true);
  document.addEventListener('loadedmetadata', invalidateMediaDiscovery, true);
  // END MEDIA DISCOVERY CACHE

  function releaseDetachedMediaState() {
    releaseDetachedAudioSources();
    mediaDiscoveryCache.candidates = mediaDiscoveryCache.candidates.filter(item => item.video.isConnected !== false);
    if (controlledVideo?.isConnected === false) controlledVideo = null;
    if (lastFilteredVideo?.isConnected === false) { restoreVideoFilter(lastFilteredVideo); lastFilteredVideo = null; }
    if (qualityControlState.context?.video?.isConnected === false) {
      resetQualityContext(null, null, GenericAdapter);
      const qualities = document.getElementById('pvc-dynamic-quality-container');
      if (qualities) { qualities.__nokQualities = null; qualities.__nokQualitySignature = ''; setUiMarkup(qualities, ''); }
      remoteSourceQualities = [];
    }
    const select = document.getElementById('pvc-video-target');
    if (select?.__nokVideos?.some(video => video.isConnected === false)) select.__nokVideos = null;
    remoteSourceCandidates = remoteSourceCandidates.filter(video => video.isConnected !== false);
    if (cachedKickVolOwner?.isConnected === false) { cachedKickVolOwner = null; cachedKickVolSetter = null; cachedKickVolHook = null; }
    if (cachedKickSpeedOwner?.isConnected === false) { cachedKickSpeedOwner = null; cachedKickSpeedSetter = null; cachedKickSpeedHook = null; }
  }

  function scoreVideoCandidate(video) {
    if (!video) return -999;
    let score = 0;

    if (document.pictureInPictureElement === video) score += 200;
    if (!video.paused && video.currentTime > 0 && !video.ended) score += 120;
    if (!video.muted && video.volume > 0) score += 40;
    if (video.readyState >= 2) score += 25;
    else if (video.readyState === 0) score -= 300;

    try {
      const rect = video.getBoundingClientRect();
      const w = video.clientWidth || video.videoWidth || rect.width || 0;
      const h = video.clientHeight || video.videoHeight || rect.height || 0;
      const area = w * h;

      if (area > 200000) score += 40;
      else if (area > 40000) score += 20;
      if (w === 0 || h === 0) score -= 60;

      const inViewport = (
        rect.bottom > 0 &&
        rect.top < (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right > 0 &&
        rect.left < (window.innerWidth || document.documentElement.clientWidth)
      );
      if (inViewport && area > 0) score += 30;
    } catch (e) {}

    return score;
  }

  function findVideoAndPlayer() {
    const discoveredList = getMediaCandidates();
    if (discoveredList.length === 0) {
      controlledVideo = null;
      isMediaInShadowDom = false;
      return { video: null, player: null, playerType: 'none', platform: HOSTNAME, isShadow: false };
    }

    // Score each candidate once; sorting previously repeated layout reads in its comparator.
    let bestCandidate = discoveredList[0], bestScore = -Infinity;
    for (const candidate of discoveredList) {
      const score = scoreVideoCandidate(candidate.video);
      if (score > bestScore) { bestCandidate = candidate; bestScore = score; }
    }
    if (controlledVideo) {
      const controlled = discoveredList.find(item => item.video === controlledVideo && item.video.isConnected !== false);
      if (controlled) bestCandidate = controlled;
      else controlledVideo = null;
    }
    const selectedVideo = bestCandidate.video;
    isMediaInShadowDom = bestCandidate.isShadow;

    detectDrmStatus(selectedVideo);

    let player = null;
    let playerType = bestCandidate.isShadow ? 'shadow-html5' : 'native-html5';
    const shaka = findLibraryPlayer(selectedVideo, 'shaka');
    const hls = findLibraryPlayer(selectedVideo, 'hls');
    const vjs = findVideoJsPlayer(selectedVideo);
    const attachedIvs = selectedVideo.__ivsPlayer || selectedVideo._ivsPlayer;
    const ivs = attachedIvs && isIvsBoundToVideo(attachedIvs, selectedVideo) ? attachedIvs
      : globalCapturedIvsPlayer && isIvsBoundToVideo(globalCapturedIvsPlayer, selectedVideo) ? globalCapturedIvsPlayer : null;

    const yt = findYouTubePlayer(selectedVideo);
    if (yt) {
      playerType = 'youtube-player';
      player = yt;
    } else if (ivs) {
      player = ivs;
      playerType = 'amazon-ivs';
    } else if (shaka) {
      player = shaka;
      playerType = 'shaka-player';
    } else if (hls) {
      player = hls;
      playerType = 'hlsjs';
    } else if (vjs) {
      player = vjs;
      playerType = 'videojs-attached';
    }

    return { 
      video: selectedVideo, 
      player, 
      playerType, 
      platform: HOSTNAME, 
      isShadow: isMediaInShadowDom,
      isDrm: activeDrmState.isDrm
    };
  }

  // =========================================================================
  // ⚡ PÜRÜZSÜZ TAMPON & OYNATICI KAYNAK DEĞİŞTİRME MOTORU
  // =========================================================================
  let smoothSwitchInterval = null;
  let smoothSwitchTimeout = null;

  function smoothPlayerSourceSwitch(player, video, newSrcUrl, label) {
    if (!player) return;
    const curTime = video ? video.currentTime : 0;
    const wasPaused = video ? video.paused : false;

    if (smoothSwitchInterval) clearInterval(smoothSwitchInterval);
    if (smoothSwitchTimeout) clearTimeout(smoothSwitchTimeout);

    if (video && !wasPaused) {
      video.pause();
    }
    showToast(`${label}: Tampon dolduruluyor...`);
    addDiagnosticLog('INFO', 'SOURCE_SWITCH_STARTED');

    if (player.tech_ && player.tech_.vhs) {
      player.tech_.vhs.bandwidth = 99999999;
      if (player.tech_.vhs.masterPlaylistController_) {
        player.tech_.vhs.masterPlaylistController_.fastQualityChange_ = true;
      }
      player.tech_.vhs.GOAL_BUFFER_LENGTH = 30;
      player.tech_.vhs.MAX_GOAL_BUFFER_LENGTH = 60;
    }

    if (typeof player.src === 'function') {
      player.src({ src: newSrcUrl, type: 'application/x-mpegURL' });
    }

    let resumed = false;
    const resumePlayback = () => {
      if (resumed) return;
      resumed = true;
      if (smoothSwitchInterval) clearInterval(smoothSwitchInterval);
      if (smoothSwitchTimeout) clearTimeout(smoothSwitchTimeout);

      if (!wasPaused && typeof player.play === 'function') {
        player.play().catch(() => {});
      }
      showToast(`${label} Kilitlendi (Akıcı Oynatılıyor)`);
      addDiagnosticLog('INFO', 'SOURCE_SWITCH_COMPLETED');
    };

    smoothSwitchTimeout = setTimeout(() => {
      resumePlayback();
    }, 2000);

    if (typeof player.one === 'function') {
      player.one('loadedmetadata', () => {
        if (curTime > 0 && typeof player.currentTime === 'function') {
          player.currentTime(curTime);
        }

        smoothSwitchInterval = setInterval(() => {
          if (video && video.buffered && video.buffered.length > 0) {
            for (let i = 0; i < video.buffered.length; i++) {
              if (video.buffered.start(i) <= curTime && video.buffered.end(i) >= curTime + 1.2) {
                resumePlayback();
                return;
              }
            }
          }
        }, 150);
      });
    }
  }

  // =========================================================================
  // 🧩 MODÜLER ADAPTÖR MİMARİSİ (3-KADEMELİ BASAMAKLI HAT)
  // =========================================================================
  const PuhuTvAdapter = {
    name: 'PuhuTvAdapter',
    matches() {
      return /(^|\.)puhutv\.com$/.test(HOSTNAME) || !!document.querySelector('.puhu-player, .vjs-puhu-skin');
    },
    getQualities(video, player) {
      // Only the selected player's declared renditions; CDN names cannot prove an inventory.
      const menu = getNativeQualityMenuOptions(video, true);
      const vjs = findVideoJsPlayer(video, player);
      const hls = findLibraryPlayer(video, 'hls', player);
      // The older site player is Video.js 5 with no quality API over its own Hls.js, so an empty list falls through.
      let declared = vjs ? VideoJsAdapter.getQualities(video, vjs) : [];
      if (!declared.length && hls) declared = HlsJsAdapter.getQualities(video, hls);
      if (!menu.length) return declared;
      // Use the site's real control for named choices so its own selection state
      // updates too. Keep additional renditions declared by the bound SDK.
      const byHeight = new Map(menu.map(item => [item.height, item])), seen = new Set();
      return [...declared.map(item => byHeight.get(item.height) || item), ...menu]
        .filter(item => { if (seen.has(item.id)) return false; seen.add(item.id); return true; })
        .sort((a, b) => b.height - a.height);
    },
    applyQuality(item, video, player) {
      if (item.qualityApi === 'native-menu') return applyNativeQualityMenu(item, video);
      const hls = findLibraryPlayer(video, 'hls', player);
      if (hls && String(item.id).startsWith('hls_')) return HlsJsAdapter.applyQuality(item, video, hls);
      const vjs = findVideoJsPlayer(video, player);
      if (vjs) return VideoJsAdapter.applyQuality(item, video, vjs);
      return hls ? HlsJsAdapter.applyQuality(item, video, hls) : false;
    }
  };
  function simulateFullPointerClick(el) {
    if (!el) return false;
    const initialScrollX = window.scrollX;
    const initialScrollY = window.scrollY;
    let clickAttempted = false;
    try {
      const rect = el.getBoundingClientRect();
      const x = rect.left + (rect.width ? rect.width / 2 : 10);
      const y = rect.top + (rect.height ? rect.height / 2 : 10);
      const commonOpts = {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: x,
        clientY: y,
        screenX: x,
        screenY: y,
        view: window
      };

      el.dispatchEvent(new PointerEvent('pointerover', commonOpts));
      el.dispatchEvent(new MouseEvent('mouseover', commonOpts));
      el.dispatchEvent(new PointerEvent('pointerdown', { ...commonOpts, isPrimary: true, button: 0, buttons: 1, pointerType: 'mouse' }));
      el.dispatchEvent(new MouseEvent('mousedown', { ...commonOpts, button: 0, buttons: 1 }));
      if (typeof el.focus === 'function') {
        try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
      }
      el.dispatchEvent(new PointerEvent('pointerup', { ...commonOpts, isPrimary: true, button: 0, buttons: 0, pointerType: 'mouse' }));
      el.dispatchEvent(new MouseEvent('mouseup', { ...commonOpts, button: 0, buttons: 0 }));
      clickAttempted = true;
      if (typeof el.click === 'function') el.click();
      else el.dispatchEvent(new MouseEvent('click', { ...commonOpts, button: 0, buttons: 0 }));
    } catch (e) {
      if (!clickAttempted && typeof el.click === 'function') {
        try { el.click(); } catch (err) {}
      }
    } finally {
      if (window.scrollY !== initialScrollY || window.scrollX !== initialScrollX) {
        window.scrollTo(initialScrollX, initialScrollY);
      }
    }
    return true;
  }

  function setReactInputValue(input, val) {
    if (!input) return;
    try {
      const proto = window.HTMLInputElement ? window.HTMLInputElement.prototype : null;
      const descriptor = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
      if (descriptor && descriptor.set) {
        descriptor.set.call(input, val);
      } else {
        input.value = val;
      }
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    } catch (e) {
      input.value = val;
    }
  }

  function searchFiberTree(startFiber, visitor, maxNodes = 600) {
    if (!startFiber) return false;
    let curr = startFiber;
    let upDepth = 0;
    while (curr && upDepth < 35) {
      if (visitor(curr)) return true;
      curr = curr.return;
      upDepth++;
    }

    const queue = [startFiber];
    const visited = new Set();
    let count = 0;

    while (queue.length > 0 && count < maxNodes) {
      const node = queue.shift();
      if (!node || visited.has(node)) continue;
      visited.add(node);
      count++;

      if (visitor(node)) return true;

      if (node.child) queue.push(node.child);
      if (node.sibling) queue.push(node.sibling);
    }
    return false;
  }

  // Kick.com React Fiber 0ms Hızlı Önbelleği
  let cachedKickVolSetter = null;
  let cachedKickVolHook = null;
  let cachedKickSpeedSetter = null;
  let cachedKickSpeedHook = null;
  let cachedKickVolOwner = null;
  let cachedKickSpeedOwner = null;
  let kickSpeedUiTimer = null;

  function invokeKickVolumeSlider(percent) {
    const roots = document.querySelectorAll('[data-testid="volume-slider"], .volume-slider, [role="slider"][aria-label*="volume" i], [role="slider"][aria-label*="ses" i], input[type="range"][aria-label*="volume" i]');
    for (const root of roots) {
      const key = Object.keys(root).find(name => name.startsWith('__reactFiber$') || name.startsWith('__reactInternalInstance$') || name.startsWith('__reactProps$'));
      if (!key) continue;
      let invoked = false;
      searchFiberTree(key.startsWith('__reactProps$') ? { memoizedProps: root[key] } : root[key], node => {
        const props = node.memoizedProps;
        if (typeof props?.onValueChange !== 'function' || !Array.isArray(props.value || props.defaultValue)) return false;
        const declaredMax = props.max ?? root.getAttribute?.('aria-valuemax') ?? root.querySelector?.('[role="slider"]')?.getAttribute('aria-valuemax') ?? root.max;
        const max = declaredMax == null || declaredMax === '' ? 100 : Number(declaredMax);
        if (max !== 1 && max !== 100) return false;
        try {
          props.onValueChange([percent / 100 * max]);
          cachedKickVolHook = { dispatch: props.onValueChange, type: 'array', max };
          cachedKickVolOwner = root;
          invoked = true;
          return true;
        } catch (_) { return false; }
      }, 60);
      if (invoked) return true;
    }
    return false;
  }

  function scheduleKickSpeedUi(rate) {
    clearTimeout(kickSpeedUiTimer);
    const settings = document.querySelector('[data-testid="player-settings-button"], [data-testid="settings-button"]');
    if (!settings) { addDiagnosticLog('WARN', 'KICK_SPEED_UI_UNAVAILABLE'); return; }
    const items = () => [...document.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="option"], [data-radix-popper-content-wrapper] button')]
      .filter(item => !item.closest?.('#pvc-controller-popup') && item.getClientRects().length > 0);
    const rateValue = item => {
      const text = (item.textContent || '').trim().toLowerCase().replace(/\s+/g, '');
      if (text === 'normal') return 1;
      const match = text.match(/^(\d+(?:[.,]\d+)?)\s*[x×]$/);
      return match ? Number(match[1].replace(',', '.')) : NaN;
    };
    const selectRate = () => {
      const item = items().find(candidate => rateValue(candidate) === rate);
      if (!item) return false;
      simulateFullPointerClick(item);
      addDiagnosticLog('INFO', 'KICK_SPEED_UI_INVOKED', { rate });
      return true;
    };
    const isSpeedMenu = item => /^(playback speed|speed|oynatma hızı|hız)(\s|$)/i.test((item.textContent || '').trim());
    const openedByUs = settings.getAttribute('aria-expanded') !== 'true' && !items().some(isSpeedMenu);
    const unavailable = () => {
      addDiagnosticLog('WARN', 'KICK_SPEED_UI_UNAVAILABLE');
      if (openedByUs && settings.getAttribute('aria-expanded') === 'true') simulateFullPointerClick(settings);
    };
    // Yalnızca gerçek menü seçenekleri tıklanır; router veya tahmini React hook'u değiştirilmez.
    if (selectRate()) return;
    if (openedByUs) simulateFullPointerClick(settings);
    kickSpeedUiTimer = setTimeout(() => {
      if (selectRate()) return;
      const submenu = items().find(isSpeedMenu);
      if (!submenu) { unavailable(); return; }
      simulateFullPointerClick(submenu);
      kickSpeedUiTimer = setTimeout(() => {
        if (!selectRate()) unavailable();
      }, 120);
    }, 120);
  }

  const KickAdapter = {
    name: 'KickAdapter',
    matches() {
      return HOSTNAME.includes('kick.com') || (!!document.querySelector('#channel-player, [class*="kick-player"]') && !HOSTNAME.includes('trt') && !HOSTNAME.includes('puhu') && !HOSTNAME.includes('nowtv'));
    },
    isVodPage() {
      const { video } = findVideoAndPlayer();
      return (Number.isFinite(video?.duration) && video.duration > 0)
        || window.location.pathname.includes('/video/') || window.location.pathname.includes('/videos/');
    },
    findIvsPlayer(video) {
      if (isIvsBoundToVideo(globalCapturedIvsPlayer, video) && typeof globalCapturedIvsPlayer.getQualities === 'function') return globalCapturedIvsPlayer;
      if (isIvsBoundToVideo(video?.__ivsPlayer, video) && typeof video.__ivsPlayer.getQualities === 'function') return video.__ivsPlayer;
      if (isIvsBoundToVideo(video?._ivsPlayer, video) && typeof video._ivsPlayer.getQualities === 'function') return video._ivsPlayer;
      for (const candidate of [window.ivsPlayer, window.__ivsPlayer, window.player]) {
        if (isIvsBoundToVideo(candidate, video) && typeof candidate.getQualities === 'function') return (globalCapturedIvsPlayer = candidate);
      }

      const candidates = [
        video,
        video ? video.parentElement : null,
        video ? video.closest('#channel-player') : null,
        video ? video.closest('.player-container') : null,
        document.querySelector('#channel-player'),
        document.querySelector('.player-container'),
        document.querySelector('div[data-testid="player-controls"]'),
        document.querySelector('div[data-testid="video-player"]')
      ].filter(Boolean);

      for (const el of candidates) {
        if (isIvsBoundToVideo(el.__ivsPlayer, video) && typeof el.__ivsPlayer.getQualities === 'function') return (globalCapturedIvsPlayer = el.__ivsPlayer);
        try {
          const fiberKey = Object.keys(el).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$') || k.startsWith('__reactProps$'));
          if (fiberKey && el[fiberKey]) {
            let foundPlayer = null;
            searchFiberTree(el[fiberKey], (node) => {
              const props = node.memoizedProps;
              const state = node.memoizedState;
              if (props && typeof props === 'object') {
                const p = props.player || props.ivsPlayer || props.mediaPlayer || (props.stream && props.stream.player);
                if (p && typeof p.getQualities === 'function') { foundPlayer = p; return true; }
              }
              if (state) {
                let hook = state;
                let hookDepth = 0;
                while (hook && typeof hook === 'object' && hookDepth < 35) {
                  const m = hook.memoizedState;
                  if (m && typeof m === 'object') {
                    if (typeof m.getQualities === 'function') { foundPlayer = m; return true; }
                    if (m.current && typeof m.current.getQualities === 'function') { foundPlayer = m.current; return true; }
                    if (m.player && typeof m.player.getQualities === 'function') { foundPlayer = m.player; return true; }
                  }
                  hook = hook.next;
                  hookDepth++;
                }
              }
              return false;
            }, 350);

            if (isIvsBoundToVideo(foundPlayer, video)) {
              globalCapturedIvsPlayer = foundPlayer;
              if (video) video.__ivsPlayer = foundPlayer;
              return foundPlayer;
            }
          }
        } catch (e) {}
      }
      return null;
    },
    findAndInvokeReactQuality(targetLabel, targetHeight) {
      if (!targetLabel) return false;
      const cleanDigits = (targetLabel.match(/\d+/) || [''])[0];
      const rootCandidates = [
        document.querySelector('#channel-player'),
        document.querySelector('.player-container'),
        document.querySelector('video') ? document.querySelector('video').parentElement : null,
        document.querySelector('div[data-testid="player-controls"]')
      ].filter(Boolean);

      for (const root of rootCandidates) {
        const fiberKey = Object.keys(root).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
        if (!fiberKey || !root[fiberKey]) continue;

        let success = false;
        searchFiberTree(root[fiberKey], (node) => {
          const props = node.memoizedProps;
          if (props && typeof props === 'object') {
            const setterNames = ['setQuality', 'onQualityChange', 'changeQuality', 'handleQualitySelect', 'setSelectedQuality'];
            for (const name of setterNames) {
              if (typeof props[name] === 'function') {
                try { props[name](targetLabel); success = true; return true; } catch (e) {}
              }
            }
          }
          return false;
        }, 400);
        if (success) return true;
      }
      return false;
    },
    findAndInvokeReactSpeed(rate) {
      const rateLabel = `${rate}x`;
      if (cachedKickSpeedOwner?.isConnected === false) { cachedKickSpeedSetter = null; cachedKickSpeedHook = null; }
      if (cachedKickSpeedSetter) {
        try { cachedKickSpeedSetter(rate); return true; } catch (e) { cachedKickSpeedSetter = null; }
      }
      if (cachedKickSpeedHook && typeof cachedKickSpeedHook.dispatch === 'function') {
        try {
          cachedKickSpeedHook.dispatch(cachedKickSpeedHook.type === 'string' ? (rate === 1 ? '1x' : rateLabel) : rate);
          return true;
        } catch (e) { cachedKickSpeedHook = null; }
      }

      const rootCandidates = [
        document.querySelector('div[data-testid="player-controls"]'),
        document.querySelector('#channel-player'),
        document.querySelector('.player-container')
      ].filter(Boolean);

      for (const root of rootCandidates) {
        const fiberKey = Object.keys(root).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$') || k.startsWith('__reactProps$'));
        if (!fiberKey || !root[fiberKey]) continue;

        let success = false;
        searchFiberTree(fiberKey.startsWith('__reactProps$') ? { memoizedProps: root[fiberKey] } : root[fiberKey], (node) => {
          const props = node.memoizedProps;
          if (props && typeof props === 'object') {
            const speedSetters = ['setPlaybackRate', 'setSpeed', 'onPlaybackRateChange', 'handlePlaybackRateChange'];
            for (const name of speedSetters) {
              if (typeof props[name] === 'function') {
                try {
                  props[name](rate);
                  cachedKickSpeedSetter = props[name];
                  cachedKickSpeedOwner = root;
                  success = true;
                  return true;
                } catch (e) {}
              }
            }
          }
          return false;
        }, 80);
        if (success) return true;
      }
      return false;
    },
    findAndInvokeReactVolume(percent) {
      const normalizedVol = Math.max(0, Math.min(1, percent / 100));
      if (cachedKickVolOwner?.isConnected === false) { cachedKickVolSetter = null; cachedKickVolHook = null; }
      if (cachedKickVolSetter) {
        try { cachedKickVolSetter(normalizedVol); return true; } catch (e) { cachedKickVolSetter = null; }
      }
      if (cachedKickVolHook && typeof cachedKickVolHook.dispatch === 'function') {
        try {
          if (cachedKickVolHook.type === 'array') cachedKickVolHook.dispatch([normalizedVol * (cachedKickVolHook.max || 1)]);
          else if (cachedKickVolHook.type === 'percent') cachedKickVolHook.dispatch(percent);
          else cachedKickVolHook.dispatch(normalizedVol);
          return true;
        } catch (e) { cachedKickVolHook = null; }
      }
      if (invokeKickVolumeSlider(percent)) return true;

      const rootCandidates = [
        document.querySelector('div[data-testid="volume-slider"]'),
        document.querySelector('.volume-slider'),
        document.querySelector('div[data-testid="player-controls"]'),
        document.querySelector('#channel-player')
      ].filter(Boolean);

      for (const root of rootCandidates) {
        const fiberKey = Object.keys(root).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$') || k.startsWith('__reactProps$'));
        if (!fiberKey || !root[fiberKey]) continue;

        let success = false;
        searchFiberTree(fiberKey.startsWith('__reactProps$') ? { memoizedProps: root[fiberKey] } : root[fiberKey], (node) => {
          const props = node.memoizedProps;
          if (props && typeof props === 'object') {
            const volSetters = ['setVolume', 'onVolumeChange', 'handleVolumeChange', 'setVolumeLevel'];
            for (const name of volSetters) {
              if (typeof props[name] === 'function') {
                try {
                  props[name](normalizedVol);
                  cachedKickVolSetter = props[name];
                  cachedKickVolOwner = root;
                  success = true;
                  return true;
                } catch (e) {}
              }
            }
          }
          return false;
        }, 80);
        if (success) return true;
      }
      return false;
    },
    syncKickPlayerVolume(percent) {
      try {
        const { video } = findVideoAndPlayer();
        const validPercent = Math.max(0, Math.min(100, Math.round(percent)));
        const normalizedVol = validPercent / 100;
        const reactInvoked = this.findAndInvokeReactVolume(validPercent);

        if (video) {
          video.muted = (validPercent === 0);
        }

        const sliders = document.querySelectorAll('input[type="range"][aria-label*="volume" i], input[type="range"][aria-label*="ses" i], [data-testid="volume-slider"] input');
        sliders.forEach(slider => {
          const max = Number(slider.max || 100), min = Number(slider.min || 0);
          setReactInputValue(slider, min + normalizedVol * (max - min));
          slider.style.setProperty('--slider-fill', `${validPercent}%`);
        });

        const ivs = this.findIvsPlayer(video);
        if (ivs) {
          if (typeof ivs.setVolume === 'function') ivs.setVolume(normalizedVol);
          if (typeof ivs.setMuted === 'function') ivs.setMuted(validPercent === 0);
        }
        addDiagnosticLog('INFO', 'KICK_VOLUME_SYNC', {
          reactInvoked: reactInvoked ? 1 : 0,
          ivsInvoked: ivs && typeof ivs.setVolume === 'function' ? 1 : 0
        });
      } catch (e) { addDiagnosticLog('WARN', 'KICK_SYNC_FAILED'); }
    },
    syncKickPlayerSpeed(rate) {
      try {
        clearTimeout(kickSpeedUiTimer);
        const { video } = findVideoAndPlayer();
        const ivs = this.findIvsPlayer(video);
        if (ivs && typeof ivs.setPlaybackRate === 'function') ivs.setPlaybackRate(rate);
        const reactInvoked = this.findAndInvokeReactSpeed(rate);
        if (!reactInvoked && this.isVodPage()) scheduleKickSpeedUi(rate);
        if (video) {
          video.playbackRate = rate;
          video.defaultPlaybackRate = rate;
          video.dispatchEvent(new Event('ratechange', { bubbles: true }));
        }
        addDiagnosticLog('INFO', 'KICK_SPEED_SYNC', {
          reactInvoked: reactInvoked ? 1 : 0,
          ivsInvoked: ivs && typeof ivs.setPlaybackRate === 'function' ? 1 : 0
        });
      } catch (e) { addDiagnosticLog('WARN', 'KICK_SYNC_FAILED'); }
    },
    triggerKickUiQuality(targetLabel) {
      try {
        if (!targetLabel) return;
        const digits = (targetLabel.match(/\d+/) || [''])[0];
        const settingsBtn = document.querySelector('[data-testid="player-settings-button"], [data-testid="settings-button"]');
        if (!settingsBtn) return;
        simulateFullPointerClick(settingsBtn);
        setTimeout(() => {
          const popoverContainers = Array.from(document.querySelectorAll('div[data-radix-popper-content-wrapper], div[data-radix-portal] div[role="menu"]'));
          for (const cont of popoverContainers) {
            const items = Array.from(cont.querySelectorAll('button, div[role="menuitem"], span, div'));
            const match = items.find(el => {
              const txt = (el.textContent || '').trim().toLowerCase();
              return txt.length <= 25 && digits && txt.includes(digits);
            });
            if (match) { simulateFullPointerClick(match); break; }
          }
        }, 120);
      } catch (e) {}
    },
    getQualities(video) {
      const results = [];
      const ivs = this.findIvsPlayer(video);
      if (ivs && typeof ivs.getQualities === 'function') {
        try {
          const qList = ivs.getQualities();
          if (Array.isArray(qList) && qList.length > 0) {
            qList.slice(0, 128).forEach((q, idx) => {
              const key = ivsQualityKey(q); if (!key || (!q.height && !q.bitrate)) return;
              const h = q.height || 0;
              results.push({ id: `ivs_${key}`, index: idx, label: h ? `${h}p` : `${(q.bitrate / 1000000).toFixed(1)} Mb/sn`,
                height: h, bitrate: q.bitrate || 0, qualityApi: 'ivs', raw: q });
            });
            return results.sort((a, b) => (b.height || 0) - (a.height || 0));
          }
        } catch (e) {}
      }
      return []; // No guessed renditions when the selected player has no inventory.
    },
    applyQuality(targetItem, video) {
      const ivs = this.findIvsPlayer(video);
      if (ivs && typeof ivs.getQualities === 'function') {
        try {
          const qList = ivs.getQualities();
          const key = ivsQualityKey(targetItem.raw);
          const targetQuality = key && Array.isArray(qList) ? qList.find(q => ivsQualityKey(q) === key) : null;
          if (!targetQuality || typeof ivs.setQuality !== 'function') return false;
          ivs.setQuality(targetQuality);
          return true;
        } catch (e) {}
      }
      return false;
    }
  };

  const NowTvAdapter = {
    name: 'NowTvAdapter',
    matches(video) {
      return HOSTNAME.includes('nowtv.com.tr') || HOSTNAME.includes('fox.com.tr') || (video && (video.src?.includes('erbvr.com') || video.currentSrc?.includes('erbvr.com')));
    },
    getQualities(video) {
      const currentHeight = video && video.videoHeight ? video.videoHeight : 360;
      return [
        { id: 'now_bvr_max', label: 'Max Bitrate (ErCDN Boost)', height: 1080, bitrate: 12000000, isBoost: true },
        { id: 'now_bvr_hd', label: 'Yüksek Bitrate (HD Zorla)', height: 720, bitrate: 5500000, isBoost: true },
        { id: 'now_current', label: `Doğal Akış (${currentHeight}p)`, height: currentHeight, bitrate: 0, isBoost: false }
      ];
    },
    applyQuality(targetItem) {
      targetNowBvrBandwidth = targetItem.isBoost ? (targetItem.bitrate || 12000000) : null;
      showToast(`Now TV: ${targetItem.label}`);
      return true;
    }
  };

  const TrtAdapter = {
    name: 'TrtAdapter',
    matches(video) {
      return HOSTNAME.includes('trt1.com.tr') || HOSTNAME.includes('trtizle.com') || HOSTNAME.includes('trt.com.tr') || (video && video.currentSrc?.includes('trt.com.tr'));
    },
    syncTrtUiVolume(percent) {
      try {
        const val = Math.max(0, Math.min(100, Math.round(percent)));
        const volumeBars = document.querySelectorAll('[class*="volume-progress"], [class*="volume-fill"], [class*="volume-level"], .vjs-volume-level');
        volumeBars.forEach(bar => bar.style.setProperty('width', `${val}%`, 'important'));
      } catch (e) {}
    },
    syncTrtUiSpeed() {},
    getQualities(video, player) {
      for (const adapter of [ShakaPlayerAdapter, HlsJsAdapter, VideoJsAdapter]) {
        if (adapter.matches(video, player)) {
          const qualities = adapter.getQualities(video, player);
          if (qualities.length) return qualities;
        }
      }
      // Yalnızca bilinen eski TRT manifest rotasında ağ fallback'i gösterilir.
      if (detectDrmStatus(video).isDrm || !/\/master(?:1080p|720p|576p|480p|360p|240p)?[_.]/i.test(lastCapturedTrtStreamUrl)) return [];
      return [
        { id: 'trt_1080', label: '1080p (FHD)', height: 1080, suffix: '1080p' },
        { id: 'trt_720', label: '720p (HD)', height: 720, suffix: '720p' },
        { id: 'trt_576', label: '576p (PAL)', height: 576, suffix: '576p' },
        { id: 'trt_480', label: '480p (SD)', height: 480, suffix: '480p' },
        { id: 'trt_360', label: '360p (Düşük)', height: 360, suffix: '360p' }
      ];
    },
    applyQuality(targetItem, video, player) {
      const providers = { shaka_: ShakaPlayerAdapter, hls_: HlsJsAdapter, vjs_: VideoJsAdapter };
      for (const [prefix, adapter] of Object.entries(providers)) {
        if (String(targetItem.id).startsWith(prefix)) {
          targetTrtQualitySuffix = null;
          return adapter.applyQuality(targetItem, video, player);
        }
      }
      if (!this.getQualities(video, player).some(item => item.id === targetItem.id)) return false;
      if (targetItem.suffix) targetTrtQualitySuffix = targetItem.suffix;
      if (video && video.currentTime > 0) {
        try { video.currentTime = Math.max(0, video.currentTime + 0.001); } catch (e) {}
      }
      showToast(`TRT: ${targetItem.label}`);
      return true;
    }
  };

  const HlsJsAdapter = {
    name: 'HlsJsAdapter',
    matches(video, player) {
      return !!findLibraryPlayer(video, 'hls', player);
    },
    getQualities(video, player) {
      const hls = findLibraryPlayer(video, 'hls', player);
      const results = [];
      if (hls && hls.levels && hls.levels.length > 0) {
        hls.levels.forEach((lvl, idx) => {
          const resolution = typeof lvl.attrs?.RESOLUTION === 'string'
            ? lvl.attrs.RESOLUTION.match(/^(\d+)x(\d+)$/i) : null;
          const declaredHeight = diagnosticNumber(lvl.height, 1, 4320)
            || (resolution ? diagnosticNumber(Number(resolution[2]), 1, 4320) : null);
          const current = hls.currentLevel === idx || (hls.levels.length === 1 && video.readyState >= 2);
          const observedHeight = current ? diagnosticNumber(video.videoHeight, 1, 4320) : null;
          const bitrate = diagnosticNumber(lvl.bitrate, 1, 1000000000);
          const label = declaredHeight ? `${declaredHeight}p`
            : observedHeight ? `${observedHeight}p · oynatılan`
            : bitrate ? `${(bitrate / 1000000).toFixed(1)} Mb/sn` : `Seviye ${idx + 1}`;
          results.push({ id: `hls_${idx}`, index: idx, label, height: declaredHeight || 0,
            resolutionSource: declaredHeight ? 'manifest' : observedHeight ? 'observed-video' : 'unknown',
            bitrate: bitrate || 0, raw: lvl });
        });
      }
      return results.sort((a, b) => (b.height || 0) - (a.height || 0));
    },
    applyQuality(targetItem, video, player) {
      const hls = findLibraryPlayer(video, 'hls', player);
      if (hls && Number.isInteger(targetItem.index) && hls.levels[targetItem.index]) {
        hls.currentLevel = targetItem.index;
        showToast(`HLS.js: ${targetItem.label}`);
        return true;
      }
      return false;
    }
  };

  const YouTubeAdapter = {
    name: 'YouTubeAdapter',
    tier: 2,
    displayName: 'YouTube Oynatıcı (Tier 2)',
    matches(video, player) { return !!findYouTubePlayer(video, player); },
    getQualities(video, player) {
      const yt = findYouTubePlayer(video, player);
      if (yt && typeof yt.getAvailableQualityLevels === 'function') {
        try {
          const levels = yt.getAvailableQualityLevels();
          if (Array.isArray(levels) && levels.length > 0) {
            const labelMap = {
              'hd2160': { label: '2160p (4K)', height: 2160 },
              'hd1440': { label: '1440p (2K)', height: 1440 },
              'hd1080': { label: '1080p (FHD)', height: 1080 },
              'hd720': { label: '720p (HD)', height: 720 },
              'large': { label: '480p (SD)', height: 480 },
              'medium': { label: '360p (Düşük)', height: 360 },
              'small': { label: '240p (Düşük)', height: 240 },
              'tiny': { label: '144p (Mobil)', height: 144 },
              'auto': { label: 'Otomatik', height: 0 }
            };
            return levels.map(lvl => ({
              id: `yt_${lvl}`,
              label: labelMap[lvl] ? labelMap[lvl].label : lvl,
              height: labelMap[lvl] ? labelMap[lvl].height : 0,
              raw: lvl
            }));
          }
        } catch (e) {}
      }
      return GenericAdapter.getQualities();
    },
    applyQuality(targetItem, video, player) {
      const yt = findYouTubePlayer(video, player);
      if (yt && typeof yt.setPlaybackQualityRange === 'function' && targetItem.raw) {
        try {
          yt.setPlaybackQualityRange(targetItem.raw, targetItem.raw);
          showToast(`YouTube: ${targetItem.label}`);
          return true;
        } catch (e) {}
      }
      return false;
    }
  };

  function refreshVideoJsBufferedQuality(video, vjs, choice) {
    // VHS may have selected the requested playlist while old rendition frames
    // still fill the buffer. Its fastQualityChange_ then skips a same-playlist
    // request. Reuse VHS's own reset/load path only for that exact bound case.
    // https://github.com/videojs/http-streaming/blob/v3.17.2/src/playlist-controller.js
    try {
      if (!video || video.isConnected === false || video.ended || video.readyState < 2
          || !(video.videoHeight > 0) || !(choice.height > 0) || video.videoHeight === choice.height
          || !(video.buffered?.length > 0) || findVideoJsPlayer(video, vjs) !== vjs) return false;
      const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
      const controller = vhs?.playlistController_;
      const id = choice.representationId ?? choice.raw?.id ?? vjs?.qualityLevels?.()[choice.index]?.id;
      const representation = id == null ? null : vhs?.representations?.().find(item => item.id === id);
      const media = controller?.mainPlaylistLoader_?.media?.();
      if (!representation?.playlist || representation.height !== choice.height || !representation.enabled()
          || media?.id !== id || controller.mainSegmentLoader_?.playlist_?.id !== id
          || typeof controller.runFastQualitySwitch_ !== 'function') return false;
      try { controller.runFastQualitySwitch_(); } catch (_) { /* One attempt per explicit request, even on SDK failure. */ }
      return true;
    } catch (_) { return false; }
  }

  function applyVideoJsEnabledSelection(levels, index) {
    const list = Array.from(levels || []), target = list[index];
    if (!target) return false;
    const read = level => typeof level.enabled === 'function' ? level.enabled() : level.enabled;
    const write = (level, enabled) => { if (typeof level.enabled === 'function') level.enabled(enabled); else level.enabled = enabled; };
    // VHS starts a fast switch only on a disabled -> enabled transition.
    // If the target is already in the ABR pool, keep another level active while
    // cycling that target; never transiently disable every level.
    if (read(target) === true && list.some((level, i) => i !== index && read(level) === true)) write(target, false);
    write(target, true);
    list.forEach((level, i) => { if (i !== index) write(level, false); });
    return true;
  }
  const VideoJsAdapter = {
    name: 'VideoJsAdapter',
    tier: 2,
    displayName: 'Video.js Kütüphanesi (Tier 2)',
    matches(video, player) {
      return !!findVideoJsPlayer(video, player);
    },
    getQualities(video, player) {
      const vjs = findVideoJsPlayer(video, player);
      if (typeof vjs?.getGroupedSrc === 'function' && typeof vjs?.currentResolution === 'function') {
        try {
          const groups = vjs.getGroupedSrc()?.label;
          const options = [], heights = new Set();
          for (const [sourceLabel, sources] of Object.entries(groups || {})) {
            if (!Array.isArray(sources)) continue;
            const numericLabel = sourceLabel.match(/^(\d{2,4})p?$/i);
            const height = sources.map(source => diagnosticNumber(Number(source.res), 100, 4320)).find(Boolean)
              || (numericLabel ? diagnosticNumber(Number(numericLabel[1]), 100, 4320) : null);
            if (!height || heights.has(height)) continue;
            heights.add(height);
            options.push({ id: `vjs_source_${height}`, height, label: `${height}p`, qualityApi: 'vjs-resolution-switcher', sourceLabel });
          }
          if (options.length) return options.sort((a, b) => b.height - a.height);
        } catch (_) {}
      }
      if (vjs && typeof vjs.qualityLevels === 'function') {
        try {
          const ql = vjs.qualityLevels();
          if (ql && ql.length > 0) {
            const res = [];
            for (let i = 0; i < ql.length; i++) {
              const h = ql[i].height || 0;
              // QualityLevels labels may be playlist IDs/URLs, not user-facing resolutions.
              res.push({ id: `vjs_${i}`, index: i, label: h ? `${h}p` : ql[i].bitrate > 0
                ? `${(ql[i].bitrate / 1000000).toFixed(1)} Mb/sn` : `Seviye ${i + 1}`, height: h, raw: ql[i] });
            }
            if (res.length > 0) return res.sort((a, b) => (b.height || 0) - (a.height || 0));
          }
        } catch (e) {}
      }
      try {
        const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
        const representations = vhs?.representations?.();
        if (Array.isArray(representations)) {
          return representations.map((rep, index) => typeof rep.enabled === 'function' ? ({
            id: `vjs_vhs_${index}`, index,
            label: rep.height > 0 ? `${rep.height}p` : rep.bandwidth > 0
              ? `${(rep.bandwidth / 1000000).toFixed(1)} Mb/sn` : `Seviye ${index + 1}`,
            height: diagnosticNumber(rep.height, 1, 4320) || 0, qualityApi: 'vhs-representations', representationId: rep.id
          }) : null).filter(Boolean).sort((a, b) => b.height - a.height);
        }
      } catch (_) {}
      return GenericAdapter.getQualities();
    },
    applyQuality(targetItem, video, player) {
      const vjs = findVideoJsPlayer(video, player);
      if (targetItem.qualityApi === 'vjs-resolution-switcher') {
        try {
          if (!vjs?.getGroupedSrc?.()?.label?.[targetItem.sourceLabel] || typeof vjs.currentResolution !== 'function') return false;
          vjs.currentResolution(targetItem.sourceLabel);
          return true;
        } catch (_) { return false; }
      }
      if (targetItem.qualityApi === 'vhs-representations') {
        try {
          const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
          const representations = vhs?.representations?.();
          if (!Array.isArray(representations)) return false;
          const targetIndex = targetItem.representationId !== undefined
            ? representations.findIndex(rep => rep.id === targetItem.representationId) : targetItem.index;
          if (!Number.isInteger(targetIndex) || typeof representations[targetIndex]?.enabled !== 'function') return false;
          if (!applyVideoJsEnabledSelection(representations, targetIndex)) return false;
          showToast(`Video.js: ${targetItem.label} istendi`);
          return true;
        } catch (_) { return false; }
      }
      if (vjs && typeof vjs.qualityLevels === 'function') {
        try {
          const ql = vjs.qualityLevels();
          if (ql && ql.length > 0 && Number.isInteger(targetItem.index) && ql[targetItem.index]) {
            if (!applyVideoJsEnabledSelection(ql, targetItem.index)) return false;
            showToast(`Video.js: ${targetItem.label}`);
            return true;
          }
        } catch (e) {}
      }
      return false;
    }
  };

  const ShakaPlayerAdapter = {
    name: 'ShakaPlayerAdapter',
    tier: 2,
    displayName: 'Shaka Player (Tier 2)',
    matches(video, player) {
      return !!findLibraryPlayer(video, 'shaka', player);
    },
    getQualities(video, player) {
      const shaka = findLibraryPlayer(video, 'shaka', player);
      if (!shaka) return [];
      const tracks = shaka.getVariantTracks();
      const active = tracks.find(track => track.active);
      const heights = new Set();
      return tracks.filter(track => {
        if (!(track.height > 0) || (active?.language && track.language !== active.language)
            || (active?.audioId != null && track.audioId !== active.audioId) || heights.has(track.height)) return false;
        heights.add(track.height);
        return true;
      }).map(track => ({ id: `shaka_${track.id}`, label: `${track.height}p`, height: track.height, trackId: track.id }))
        .sort((a, b) => b.height - a.height);
    },
    applyQuality(targetItem, video, player) {
      const shaka = findLibraryPlayer(video, 'shaka', player);
      const track = shaka?.getVariantTracks().find(item => item.id === targetItem.trackId);
      if (!track || typeof shaka.configure !== 'function' || typeof shaka.selectVariantTrack !== 'function') return false;
      if (shaka.configure({ abr: { enabled: false } }) === false) return false;
      shaka.selectVariantTrack(track, true);
      showToast(`Shaka: ${targetItem.label} istendi`);
      return true;
    }
  };

  const DashJsAdapter = {
    name: 'DashJsAdapter',
    tier: 2,
    displayName: 'Dash.js (Tier 2)',
    matches() { return false; },
    getQualities() { return []; },
    applyQuality() { return false; }
  };

  const GenericAdapter = {
    name: 'GenericAdapter',
    tier: 3,
    displayName: 'Evrensel HTML5 & Shadow DOM (Tier 3)',
    matches() { return true; },
    getQualities(video) { return getNativeQualityMenuOptions(video); },
    applyQuality(item, video) { return applyNativeQualityMenu(item, video); }
  };

  // MEDIA TRACKS (D-06): the video's own audio and subtitle tracks, from its player library or the browser.
  // A key names the source, the kind, the index and a short fingerprint of the track ("hls:a:1:k3x9q2",
  // "native:t:-1" is subtitles off). The fingerprint ties a key to that very track: if the player reorders or
  // replaces its list, an old key no longer matches and nothing is chosen. Labels are plain text for the panel only.
  const MEDIA_TRACK_KEY = /^(jw|hls|shaka|vjs|native):([at]):(?:(-1)|(\d{1,3}):([0-9a-z]{1,7}))$/;
  function mediaTrackFingerprint(...parts) {
    let hash = 0x811c9dc5; // FNV-1a over the track's own identity fields; never shown, only compared.
    for (const char of parts.map(part => String(part ?? '')).join('\u0001')) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
    return hash.toString(36);
  }
  function mediaTrackLanguageName(lang) {
    if (!lang || typeof lang !== 'string') return '';
    try { return new Intl.DisplayNames([uiLanguage === 'en' ? 'en' : 'tr'], { type: 'language' }).of(lang) || lang; } catch (_) { return lang; }
  }
  function mediaTrackLabel(name, lang, index) {
    const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return clean(name) || clean(mediaTrackLanguageName(lang)) || uiText(`Parça ${index + 1}`);
  }
  // Subtitle and caption tracks of the element or library, without FilmDeck's own track for a loaded file.
  function isOwnSubtitleTrack(track, video) {
    return ['subtitles', 'captions'].includes(track?.kind) && track !== video.__nokSubtitleTrack && track.label !== 'NOk Harici Altyazı';
  }
  // JW Player's caption list starts with its own "Off" entry; FilmDeck's list holds only real tracks.
  function jwCaptionOffset(list) { return String(list?.[0]?.id ?? '').toLowerCase() === 'off' ? 1 : 0; }
  function mediaTrackSources(video, player) {
    // JW first: it may run an Hls.js of its own, and switching that directly would leave JW's menu out of step.
    const jw = findJwPlayer(video);
    if (jw) {
      const audio = Array.from(jw.getAudioTracks() || []), captions = Array.from(jw.getCaptionsList() || []);
      const offset = jwCaptionOffset(captions), text = captions.slice(offset);
      if (audio.length > 1 || text.length > 0) return { source: 'jw', jw, audio, text, offset };
    }
    const hls = findLibraryPlayer(video, 'hls', player);
    if (hls && (hls.audioTracks?.length > 1 || hls.subtitleTracks?.length > 0)) return { source: 'hls', hls };
    const shaka = findLibraryPlayer(video, 'shaka', player);
    if (shaka) return { source: 'shaka', shaka };
    const vjs = findVideoJsPlayer(video, player);
    if (vjs && (typeof vjs.audioTracks === 'function' || typeof vjs.textTracks === 'function')) {
      const audio = Array.from(vjs.audioTracks?.() || []), text = Array.from(vjs.textTracks?.() || []).filter(track => isOwnSubtitleTrack(track, video));
      if (audio.length > 1 || text.length > 0) return { source: 'vjs', audio, text };
    }
    return { source: 'native', audio: Array.from(video.audioTracks || []), text: Array.from(video.textTracks || []).filter(track => isOwnSubtitleTrack(track, video)) };
  }
  function readMediaTracks(video, player) {
    const none = { source: 'none', audio: [], text: [] };
    if (!video) return none;
    try {
      const found = mediaTrackSources(video, player);
      let audio = [], text = [];
      if (found.source === 'jw') {
        const currentAudio = found.jw.getCurrentAudioTrack?.(), currentCaptions = found.jw.getCurrentCaptions?.();
        audio = found.audio.map((track, i) => ({ label: mediaTrackLabel(track.name ?? track.label, track.language, i), active: currentAudio === i,
          id: mediaTrackFingerprint(track.name, track.label, track.language, track.groupid) }));
        text = found.text.map((track, i) => ({ label: mediaTrackLabel(track.label ?? track.name, track.language, i), active: currentCaptions === i + found.offset,
          id: mediaTrackFingerprint(track.id, track.label, track.language, track.kind) }));
      } else if (found.source === 'hls') {
        const hls = found.hls;
        audio = (hls.audioTracks || []).map((track, i) => ({ label: mediaTrackLabel(track.name, track.lang, i), active: hls.audioTrack === i,
          id: mediaTrackFingerprint(track.id, track.groupId, track.name, track.lang, track.url) }));
        text = (hls.subtitleTracks || []).map((track, i) => ({ label: mediaTrackLabel(track.name, track.lang, i), active: hls.subtitleTrack === i && hls.subtitleDisplay !== false,
          id: mediaTrackFingerprint(track.id, track.groupId, track.name, track.lang, track.url) }));
      } else if (found.source === 'shaka') {
        const shaka = found.shaka, current = (shaka.getVariantTracks?.() || []).find(track => track.active);
        const roles = current ? [...(current.audioRoles || []), ...(current.roles || [])].filter(Boolean) : [];
        // A role must match the playing variant's role; an empty role matches only a variant without one.
        audio = (shaka.getAudioLanguagesAndRoles?.() || []).map((track, i) => ({
          label: mediaTrackLabel(track.label, track.language, i) + (track.role ? ` (${String(track.role).slice(0, 20)})` : ''),
          active: !!current && current.language === track.language && (track.role ? roles.includes(track.role) : roles.length === 0),
          id: mediaTrackFingerprint(track.language, track.role, track.label) }));
        const visible = shaka.isTextTrackVisible?.() === true;
        text = (shaka.getTextTracks?.() || []).map((track, i) => ({ label: mediaTrackLabel(track.label, track.language, i), active: visible && track.active === true,
          id: mediaTrackFingerprint(track.id, track.language, track.label, track.kind, (track.roles || []).join(',')) }));
      } else {
        audio = found.audio.map((track, i) => ({ label: mediaTrackLabel(track.label, track.language, i), active: track.enabled === true,
          id: mediaTrackFingerprint(track.id, track.kind, track.label, track.language) }));
        text = found.text.map((track, i) => ({ label: mediaTrackLabel(track.label, track.language, i), active: track.mode === 'showing',
          id: mediaTrackFingerprint(track.id, track.kind, track.label, track.language) }));
      }
      // At most one chosen item per list, so the panel never shows two.
      const keyed = (list, kind) => {
        let chosen = false;
        return list.slice(0, kind === 'a' ? 16 : 32).map((item, i) => {
          const active = item.active && !chosen; chosen = chosen || active;
          return { key: `${found.source}:${kind}:${i}:${item.id}`, label: item.label, active };
        });
      };
      return { source: found.source, audio: audio.length > 1 ? keyed(audio, 'a') : [], text: keyed(text, 't') };
    } catch (_) { return none; }
  }
  function selectMediaTrack(video, player, key) {
    const match = MEDIA_TRACK_KEY.exec(String(key));
    if (!video || !match) return false;
    const [, source, kind, off] = match, index = off ? -1 : Number(match[4]);
    if (kind === 'a' && off) return false;
    const live = readMediaTracks(video, player), list = kind === 'a' ? live.audio : live.text;
    // The index must still hold the same track; a reordered or replaced list refuses the old key.
    if (live.source !== source || (index >= 0 && list[index]?.key !== key)) return false;
    try {
      const found = mediaTrackSources(video, player);
      if (source === 'jw') {
        if (kind === 'a') found.jw.setCurrentAudioTrack(index);
        else if (index >= 0) found.jw.setCurrentCaptions(index + found.offset);
        else if (found.offset === 1) found.jw.setCurrentCaptions(0);
        else return false;
      } else if (source === 'hls') {
        if (kind === 'a') found.hls.audioTrack = index;
        else { found.hls.subtitleTrack = index; if (index >= 0) found.hls.subtitleDisplay = true; }
      } else if (source === 'shaka') {
        if (kind === 'a') { const track = found.shaka.getAudioLanguagesAndRoles()[index]; found.shaka.selectAudioLanguage(track.language, track.role || undefined); }
        else if (index < 0) found.shaka.setTextTrackVisibility(false);
        else { found.shaka.selectTextTrack(found.shaka.getTextTracks()[index]); found.shaka.setTextTrackVisibility(true); }
      } else if (kind === 'a') found.audio.forEach((track, i) => { track.enabled = i === index; });
      else found.text.forEach((track, i) => { track.mode = i === index ? 'showing' : 'disabled'; });
      return true;
    } catch (_) { return false; }
  }
  // END MEDIA TRACKS

  let mediaTrackSignature = '';
  function currentMediaTracks() {
    if (remotePresentation) return remotePresentation.mediaTracks || { source: 'none', audio: [], text: [] };
    const { video, player } = findVideoAndPlayer();
    return readMediaTracks(video, player);
  }
  function chooseMediaTrack(key) {
    const match = MEDIA_TRACK_KEY.exec(String(key));
    if (!match) return;
    const tracks = currentMediaTracks(), kind = match[2];
    const label = match[3] ? uiText('Kapalı') : (kind === 'a' ? tracks.audio : tracks.text).find(item => item.key === key)?.label || '';
    const done = ok => {
      if (!ok) { showToast('Bu parça seçilemedi.'); return; }
      showToast(kind === 'a' ? `Ses parçası: ${label}` : `Videonun altyazısı: ${label}`);
      mediaTrackSignature = ''; updateMediaTrackControls();
    };
    if (remotePresentation) { remoteControl('media-track', key).then(reply => done(reply?.ok === true)); return; }
    const { video, player } = findVideoAndPlayer();
    done(selectMediaTrack(video, player, key));
  }
  // Rebuilds the lists only when the tracks, the choice or the panel language changed.
  function updateMediaTrackControls() {
    const tracks = currentMediaTracks(), signature = JSON.stringify(tracks) + uiLanguage;
    if (signature === mediaTrackSignature) return;
    mediaTrackSignature = signature;
    const offKey = `${tracks.source}:t:-1`, activeText = tracks.text.find(item => item.active), activeAudio = tracks.audio.find(item => item.active);
    const textItems = tracks.text.length ? [{ value: offKey, label: uiText('Kapalı') }, ...tracks.text.map(item => ({ value: item.key, label: item.label }))] : [];
    const audioItems = tracks.audio.map(item => ({ value: item.key, label: item.label }));
    const fillSelect = (select, row, items, value) => {
      if (!select || !row) return;
      row.hidden = items.length === 0;
      setUiMarkup(select, '');
      for (const item of items) { const option = document.createElement('option'); option.value = item.value; option.textContent = item.label; select.appendChild(option); }
      if (items.length) select.value = value;
    };
    fillSelect(document.getElementById('pvc-sub-tracks-select'), document.getElementById('pvc-sub-tracks-row'), textItems, activeText?.key || offKey);
    fillSelect(document.getElementById('pvc-audio-tracks-select'), document.getElementById('pvc-audio-tracks-row'), audioItems, activeAudio?.key || '');
    const chip = document.getElementById('pvc-tb-sub-tracks');
    if (chip) {
      chip.hidden = textItems.length === 0;
      const value = document.getElementById('pvc-tb-sub-tracks-val');
      if (value) value.textContent = activeText ? activeText.label : uiText('Videonun altyazısı');
      setUiTip(chip, 'Videonun kendi altyazısı');
    }
    const subList = document.getElementById('pvc-tb-subtracks-list');
    fillToolbarList(subList, textItems); markToolbarList(subList, activeText?.key || offKey);
    // Audio: its own chip, shown only when the player offers a choice (two or more tracks; one track lists nothing).
    const audioChip = document.getElementById('pvc-tb-audio-tracks'), audioList = document.getElementById('pvc-tb-audiotracks-list');
    if (audioChip) {
      audioChip.hidden = audioItems.length === 0;
      const word = document.getElementById('pvc-tb-audio-tracks-val'), count = document.getElementById('pvc-tb-audio-tracks-count');
      // "Ses" alone already means Volume elsewhere, so this word is set here instead of through the dictionary.
      if (word) word.textContent = uiLanguage === 'tr' ? 'Ses' : 'Audio';
      if (count) count.textContent = audioItems.length ? String(audioItems.length) : '';
      const name = activeAudio ? `Ses parçası: ${activeAudio.label}` : 'Ses parçası';
      setUiTip(audioChip, name); setUiAttribute(audioChip, 'aria-label', name);
    }
    fillToolbarList(audioList, audioItems); markToolbarList(audioList, activeAudio?.key || '');
    if (textItems.length === 0 && toolbarOpenPopover?.panel?.id === 'pvc-tb-pop-subtracks') closeToolbarPopover();
    if (audioItems.length === 0 && toolbarOpenPopover?.panel?.id === 'pvc-tb-pop-audiotracks') closeToolbarPopover();
  }
  function bindMediaTrackControls(root) {
    for (const id of ['pvc-sub-tracks-select', 'pvc-audio-tracks-select']) {
      root.querySelector(`#${id}`)?.addEventListener('change', event => { event.stopPropagation(); chooseMediaTrack(event.target.value); });
    }
    for (const id of ['pvc-tb-subtracks-list', 'pvc-tb-audiotracks-list']) {
      root.querySelector(`#${id}`)?.addEventListener('click', event => {
        const option = event.target.closest?.('[data-pvc-value]');
        if (!option) return;
        event.stopPropagation(); chooseMediaTrack(option.getAttribute('data-pvc-value'));
      });
    }
  }

  PuhuTvAdapter.tier = 1; PuhuTvAdapter.displayName = 'PuhuTV (Tier 1)';
  KickAdapter.tier = 1; KickAdapter.displayName = 'Kick.com (Tier 1)';
  NowTvAdapter.tier = 1; NowTvAdapter.displayName = 'Now TV / Fox (Tier 1)';
  TrtAdapter.tier = 1; TrtAdapter.displayName = 'TRT 1 / TRT İzle (Tier 1)';
  HlsJsAdapter.tier = 2; HlsJsAdapter.displayName = 'Hls.js Kütüphanesi (Tier 2)';

  const ALL_ADAPTERS = [
    KickAdapter,
    TrtAdapter,
    NowTvAdapter,
    PuhuTvAdapter,
    YouTubeAdapter,
    VideoJsAdapter,
    HlsJsAdapter,
    ShakaPlayerAdapter,
    DashJsAdapter,
    GenericAdapter
  ];

  // A quality choice belongs to a particular media/player/source, never just a label.
  const qualityControlState = { context: null, request: null, generation: 0, playlistMapping: 'unknown' };
  const qualityMediaEpochs = new WeakMap();
  const qualityObservedVideos = new WeakSet();
  let qualityWatchTimer = null;
  const qualityChoiceBindings = new WeakMap();
  const nativeQualityHandles = new WeakMap();
  const QUALITY_PLAYER_ROOT = '.video-js, .plyr, .jwplayer, .vds-player, [data-player]';
  function getQualitySourceKey(video, player) {
    return typeof player?.url === 'string' ? player.url : video?.currentSrc || video?.src || '';
  }
  function invalidateQualityVideo(video) {
    if (video) qualityMediaEpochs.set(video, (qualityMediaEpochs.get(video) || 0) + 1);
  }
  function observeQualityVideo(video) {
    if (!video || qualityObservedVideos.has(video)) return;
    qualityObservedVideos.add(video);
    for (const event of ['emptied', 'loadstart']) video.addEventListener(event, () => invalidateQualityVideo(video));
  }
  function qualityContextMatches(video, player, context = qualityControlState.context) {
    return !!video && !!context && context.video === video && context.player === player
      && context.source === getQualitySourceKey(video, player) && context.epoch === (qualityMediaEpochs.get(video) || 0);
  }
  function resetQualityContext(video, player, adapter) {
    if (qualityContextMatches(video, player) && qualityControlState.context.adapter === adapter) return;
    clearTimeout(pendingTimeoutTimer);
    const pending = qualityControlState.request;
    const expectedSwitch = video && pending?.video === video && ['native-menu', 'vjs-resolution-switcher'].includes(pending.qualityApi)
      && performance.now() - pending.started < 12000 && ['pending', 'rendition-confirmed'].includes(pending.status);
    qualityControlState.context = video ? { video, player, adapter, source: getQualitySourceKey(video, player), epoch: qualityMediaEpochs.get(video) || 0 } : null;
    qualityControlState.request = expectedSwitch ? pending : null;
    qualityControlState.playlistMapping = 'unknown';
    qualityControlState.generation++;
    activeForcedQualityId = ''; activeForcedQualityLabel = '';
    pendingQualityLabel = ''; pendingQualityHeight = 0;
    cachedDiscoveredQualities = [];
  }
  function getNativeQualityMenuOptions(video, allowNamedPuhu = false) {
    const root = video?.closest?.(QUALITY_PLAYER_ROOT);
    if (!root || root.closest?.('#pvc-controller-popup')) return [];
    // A shared layout containing several videos cannot establish ownership of a menu.
    const ownedVideos = [...root.querySelectorAll('video')].filter(item => item.closest(QUALITY_PLAYER_ROOT) === root);
    if (ownedVideos.length !== 1 || ownedVideos[0] !== video) return [];
    const namedPuhu = allowNamedPuhu && /(^|\.)puhutv\.com$/.test(HOSTNAME);
    const nodes = root.querySelectorAll('button[data-plyr="quality"][value], .vjs-resolution-button .vjs-menu-item, .vjs-quality-selector .vjs-menu-item, .vjs-quality-button .vjs-menu-item.item-quality, .jw-settings-submenu-quality button[data-value]'
      + (namedPuhu ? ', .vjs-quality-selector .vjs-quality-item' : ''));
    const options = [], heights = new Set();
    for (const node of nodes) {
      if (node.closest(QUALITY_PLAYER_ROOT) !== root || node.disabled || node.getAttribute('aria-disabled') === 'true') continue;
      // Only a strict numeric resolution is exported to our UI. No arbitrary page text.
      const videoJsMenu = !(namedPuhu && node.classList?.contains('vjs-quality-item'))
        && node.classList?.contains('item-quality') && !!node.closest?.('.vjs-quality-button');
      // This plugin appends decorative HD/FullHD icons to the numeric text node.
      // Read only its own numeric caption, never a nested badge's arbitrary text.
      const label = (videoJsMenu ? [...(node.childNodes || [])].filter(child => child.nodeType === 3)
        .map(child => child.textContent).join(' ') : node.textContent || '').trim();
      const match = label.match(/^(\d{2,4})\s*p?(?:\s*(?:HD|FHD|QHD|UHD|4K|\(HD\)|\(FHD\)))?$/i);
      const named = namedPuhu && node.classList?.contains('vjs-quality-item')
        && /^(?:Düşük|Standart|Yüksek|Low|Standard|High)$/i.test(label)
        && /^(?:[1-9]\d{2,3})$/.test(node.id || '');
      const height = diagnosticNumber(Number(match ? match[1] : named ? node.id : 0), 100, 4320);
      if (!height || heights.has(height)) continue;
      heights.add(height);
      const option = { id: `menu_${height}`, label: `${height}p`, height, qualityApi: 'native-menu' };
      nativeQualityHandles.set(option, { node, root, video, source: video.currentSrc || video.src || '',
        selectionClass: named ? 'selected' : videoJsMenu ? 'vjs-checked' : null });
      options.push(option);
    }
    return options.sort((a, b) => b.height - a.height);
  }
  function applyNativeQualityMenu(item, video) {
    const handle = nativeQualityHandles.get(item);
    if (!handle || handle.video !== video || handle.node.isConnected === false || handle.video.isConnected === false
        || handle.root !== video.closest?.(QUALITY_PLAYER_ROOT) || !handle.root.contains(handle.node)
        || handle.source !== (video.currentSrc || video.src || '') || handle.node.disabled || handle.node.getAttribute('aria-disabled') === 'true') return false;
    handle.node.click();
    return true; // Invocation only. Decoded dimensions are checked separately.
  }
  function readVideoJsPlaylistMapping(video, player) {
    try {
      const vjs = findVideoJsPlayer(video, player);
      const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
      const reps = vhs?.representations?.();
      if (!Array.isArray(reps) || reps.length < 2 || reps.length > 128) return 'unknown';
      const sources = new Map(), heights = new Set();
      for (const rep of reps) {
        const uri = rep.playlist?.resolvedUri, height = diagnosticNumber(rep.height, 1, 4320);
        if (!height || typeof uri !== 'string' || !uri) return 'unknown';
        heights.add(height);
        if (!sources.has(uri)) sources.set(uri, new Set());
        sources.get(uri).add(height);
      }
      // Compare only in RAM; URLs, headers and playlist contents never leave this function.
      return heights.size < 2 ? 'unknown' : [...sources.values()].some(group => group.size > 1) ? 'shared-playlist' : 'distinct-playlists';
    } catch (_) { return 'unknown'; }
  }
  function readQualityDiagnostics(video, player) {
    const current = qualityContextMatches(video, player);
    const request = current ? qualityControlState.request : null;
    return { current, adapter: current ? qualityControlState.context.adapter : null,
      verification: request && ['pending', 'rendition-confirmed'].includes(request.status) && performance.now() - request.started >= 12000
        ? 'timed-out' : request?.status || 'not-verified',
      requestedHeight: request?.height || null,
      decodedMatch: request?.decodedMatch ?? null, renditionMatch: request?.renditionMatch ?? null,
      playlistMapping: current ? qualityControlState.playlistMapping : 'unknown',
      cachedCount: current ? cachedDiscoveredQualities.length : 0,
      menuCount: current ? cachedDiscoveredQualities.filter(item => item.qualityApi === 'native-menu').length : 0 };
  }
  // END QUALITY CONTEXT

  // AD LIFECYCLE: one selected media owner, no URL/text/duration heuristics.
  function createAdLifecycle(ports) {
    let active = null;
    const safely = fn => { try { return fn(); } catch (_) {} };
    function stop(restorePlayer = true) {
      if (!active) return;
      const saved = active; active = null;
      // Native state belongs to the captured element, never a replacement video.
      safely(() => { saved.video.playbackRate = 1; saved.video.defaultPlaybackRate = 1; });
      // The ad only mutes. A non-zero level set meanwhile is the player's own (YouTube sets one per content).
      safely(() => { if (saved.video.volume === 0) saved.video.volume = saved.volume; saved.video.muted = saved.muted; });
      if (restorePlayer) {
        safely(() => saved.setRate?.(1)); safely(() => saved.setMuted?.(saved.muted));
        safely(() => saved.restoreQuality?.());
        ports.panelAfterAd(saved.video);
      }
      ports.log('AD_CONTROL_ENDED');
    }
    function tick(selection, marked) {
      const video = selection?.video;
      if (active && (active.video !== video || active.player !== selection.player || !video?.isConnected || video.ended)) stop(false);
      if (!video || !video.isConnected || video.ended) return;
      if (!marked) { stop(); return; }
      if (!active) {
        const controls = safely(() => ports.capture(selection)) || {};
        active = { ...controls, video, player: selection.player, volume: video.volume, muted: video.muted };
        safely(() => controls.lowerQuality?.());
        ports.log('AD_CONTROL_STARTED');
      }
      // SDK and native setters are independent: an unsupported 16x must not prevent mute.
      if (video.playbackRate !== 16) { safely(() => active.setRate?.(16)); safely(() => { video.playbackRate = 16; }); }
      if (!video.muted) { safely(() => active.setMuted?.(true)); safely(() => { video.muted = true; }); }
    }
    return Object.freeze({ tick, stop, isActive: video => active?.video === video });
  }
  function hasSelectedAdMarker(video) {
    const root = video?.closest?.('#channel-player, #injected-channel-player, [data-testid="video-player"], .video-js, .jwplayer, .html5-video-player, .plyr');
    if (!root || root.querySelectorAll('video').length !== 1 || !root.contains(video)) return false;
    const visible = node => {
      const rect = node.getBoundingClientRect(), style = getComputedStyle(node);
      return node.isConnected !== false && rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
    };
    if (!visible(root)) return false;
    if (root.matches('.video-js.vjs-ad-playing, .jwplayer.jw-flag-ads, .html5-video-player.ad-showing')) return true;
    // A data-testid marker is used only on the supported Kick host and inside this player.
    return /(^|\.)kick\.com$/.test(HOSTNAME) && [...root.querySelectorAll('[data-testid="ad-badge"]')].some(visible);
  }
  function captureAdControls({ video, player }) {
    if (trtRateGuards.get(video)?.active) armTrtRateGuard(video, 1, player);
    const source = video.currentSrc || video.src || '', sourceObject = video.srcObject;
    const current = () => video.isConnected !== false && video === findVideoAndPlayer().video
      && player === findVideoAndPlayer().player && source === (video.currentSrc || video.src || '') && sourceObject === video.srcObject;
    const result = {};
    const ivs = KickAdapter.findIvsPlayer(video);
    if (ivs && isIvsBoundToVideo(ivs, video)) {
      result.setRate = rate => { if (isIvsBoundToVideo(ivs, video)) ivs.setPlaybackRate?.(rate); };
      result.setMuted = muted => { if (isIvsBoundToVideo(ivs, video)) ivs.setMuted?.(muted); };
      if (typeof ivs.getQuality === 'function' && typeof ivs.isAutoQualityMode === 'function' && typeof ivs.setQuality === 'function' && typeof ivs.setAutoQualityMode === 'function') {
        const levels = ivs.getQualities(), previous = ivs.getQuality(), automatic = ivs.isAutoQualityMode();
        const lowest = [...levels].filter(item => item.height > 0).sort((a, b) => a.height - b.height || (a.bitrate || 0) - (b.bitrate || 0))[0];
        const previousKey = ivsQualityKey(previous);
        if (lowest && (automatic || (previousKey && levels.some(level => ivsQualityKey(level) === previousKey)))) {
          result.lowerQuality = () => ivs.setQuality(lowest);
          result.restoreQuality = () => { if (current() && isIvsBoundToVideo(ivs, video)) {
            if (automatic) ivs.setAutoQualityMode(true);
            else { const live = ivs.getQualities().find(level => ivsQualityKey(level) === previousKey); if (live) ivs.setQuality(live); }
          } };
        }
      }
      return result;
    }
    const hls = findLibraryPlayer(video, 'hls', player);
    if (hls) {
      const levels = [...(hls.levels || [])], previous = hls.manualLevel;
      const lowest = levels.map((level, index) => ({ level, index })).filter(item => item.level.height > 0)
        .sort((a, b) => a.level.height - b.level.height || (a.level.bitrate || 0) - (b.level.bitrate || 0))[0];
      if (lowest && Number.isInteger(previous) && previous >= -1 && previous < levels.length) {
        result.lowerQuality = () => { hls.currentLevel = lowest.index; };
        result.restoreQuality = () => { if (current() && levels.length === hls.levels.length && levels.every((level, i) => level === hls.levels[i])) hls.currentLevel = previous; };
      }
      return result;
    }
    const vjs = findVideoJsPlayer(video, player);
    if (vjs) {
      result.setRate = rate => vjs.playbackRate?.(rate);
      result.setMuted = muted => vjs.muted?.(muted);
      let representations = false;
      const readLevels = () => {
        const levels = vjs.qualityLevels ? Array.from(vjs.qualityLevels()) : [];
        if (levels.length) return levels;
        representations = true;
        return (vjs.tech_?.vhs || vjs.tech?.({ IWillNotUseThisInPlugins: true })?.vhs)?.representations?.() || [];
      };
      const levels = readLevels(), previous = levels.map(level => typeof level.enabled === 'function' ? level.enabled() : level.enabled);
      const lowest = levels.map((level, index) => ({ level, index })).filter(item => item.level.height > 0)
        .sort((a, b) => a.level.height - b.level.height || (a.level.bitrate || a.level.bandwidth || 0) - (b.level.bitrate || b.level.bandwidth || 0))[0];
      const enable = (level, value) => { if (typeof level.enabled === 'function') level.enabled(value); else level.enabled = value; };
      if (lowest && previous.every(value => typeof value === 'boolean') && previous.some(Boolean)) {
        result.lowerQuality = () => applyVideoJsEnabledSelection(levels, lowest.index);
        result.restoreQuality = () => {
          const live = readLevels();
          const same = live.length === levels.length && live.every((level, index) => representations
            ? level.id !== undefined && level.id === levels[index].id && level.height === levels[index].height
            : level === levels[index]);
          if (current() && same) {
            live.forEach((level, index) => { if (previous[index]) enable(level, true); });
            live.forEach((level, index) => { if (!previous[index]) enable(level, false); });
          }
        };
        return result;
      }
    }
    // A checked native numeric menu item is an exact, restorable selection.
    const menu = getNativeQualityMenuOptions(video), checked = menu.find(item => {
      const node = nativeQualityHandles.get(item)?.node;
      return node?.getAttribute('aria-checked') === 'true' || node?.getAttribute('aria-selected') === 'true';
    });
    const lowest = [...menu].filter(item => item.height > 0).sort((a, b) => a.height - b.height || (a.bitrate || 0) - (b.bitrate || 0))[0];
    if (checked && lowest) {
      result.lowerQuality = () => applyNativeQualityMenu(lowest, video);
      result.restoreQuality = () => { if (current()) applyNativeQualityMenu(checked, video); };
    }
    return result;
  }
  const adLifecycle = createAdLifecycle({ capture: captureAdControls,
    panelAfterAd: video => {
      targetEnforcedPlaybackRate = 1;
      const slider = document.getElementById('pvc-speed-slider');
      if (slider) slider.value = '1';
      setUiText(document.getElementById('pvc-hdr-speed-badge'), '1x');
      // Firefox sends no volumechange for mute changes at 16x, so the listener alone is not enough.
      adoptMediaVolume(video);
      updateCollapsedSummaryBar();
    },
    log: event => addDiagnosticLog('INFO', event) });
  let adWatchTimer = null, pageArmed = false;
  function startAdWatch() {
    if (adWatchTimer !== null) return;
    const tick = () => {
      // A presenting frame shows another frame's media; that frame runs its own watch.
      if (!remotePresentation) {
        const selection = findVideoAndPlayer();
        const adShowing = hasSelectedAdMarker(selection.video);
        adLifecycle.tick(selection, adShowing);
        loopEngine.check(selection.video, selection.player, adShowing);
        if (toolbarOpenPopover?.panel.id === 'pvc-tb-pop-loop') updateLoopControls();
        sourceMeter.check(selection.video, selection.player, adShowing);
        if (toolbarOpenPopover?.panel.id === 'pvc-tb-pop-sources') updateSourceControls();
        checkFrameLoss(frameLossPanelOpen() ? selection.video : null);
        // A replaced element has no listeners yet, and with no video the last line must not stay on screen.
        if (customSubtitleCues.length) {
          if (selection.video) monitorVideoResolution(selection.video);
          renderCustomSubtitleCue(selection.video);
        }
      }
      adWatchTimer = setTimeout(tick, 750);
    };
    adWatchTimer = setTimeout(tick, 750);
  }
  // Nothing watches the page until the toolbar is pressed. After that, minimising or closing the panel changes nothing.
  function armPage() {
    if (pageArmed) return;
    pageArmed = true;
    startAdWatch();
    startPeriodicPingEngine();
    const { video } = findVideoAndPlayer();
    if (video) monitorVideoResolution(video);
    testCdnPing(true);
  }
  // A restored page keeps its timer, so only the temporary ad state is undone here.
  window.addEventListener('pagehide', () => adLifecycle.stop());
  // END AD LIFECYCLE

  // LOOP ENGINE: the whole video or an A–B range on the selected video (Y4, user design 19 Dec 2026).
  // RAM only. It turns itself off when an ad starts, when the video or its source changes and when the page goes.
  const LOOP_QUICK_SECONDS = [5, 10, 30];
  const LOOP_MIN_SECONDS = 1;
  // Why the loop stopped or refused; the code also travels to the top panel in the frame state.
  const LOOP_NOTICES = Object.freeze({ ad: 'Döngü kapandı: reklam başladı.', source: 'Döngü kapandı: video değişti.',
    gap: 'A ile B arasında en az 1 saniye olmalı.', unavailable: 'Bu videoda döngü kurulamıyor.' });
  const LOOP_OPS = ['mark-a', 'mark-b', 'set-a', 'set-b', 'nudge-a', 'nudge-b', 'clear-a', 'clear-b', 'quick', 'whole', 'clear', 'toggle'];
  function formatLoopTime(seconds) {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '--:--';
    const total = Math.floor(seconds), h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    const pad = value => String(value).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  // ports: now(video, player), seek(video, player, seconds), changed(reason), toast(message).
  function createLoopEngine(ports) {
    // "paused" (v0.8.8.1): the repeat icon holds a set loop without forgetting it; the range stays, nothing wraps.
    const blank = () => ({ mode: 'off', paused: false, a: null, b: null, repeats: 0, video: null, player: null, src: '', srcObject: null });
    let state = blank(), notice = 'none', noticeId = 0;
    function say(code) { notice = code; noticeId = (noticeId + 1) % 2147483647; ports.toast(LOOP_NOTICES[code]); }
    const duration = video => Number.isFinite(video?.duration) && video.duration > 0 ? video.duration : 0;
    const sameSource = () => !!state.video && state.video.isConnected !== false
      && (state.video.currentSrc || state.video.src || '') === state.src && state.video.srcObject === state.srcObject;
    function detach() {
      state.video?.removeEventListener?.('timeupdate', onTime);
      state.video?.removeEventListener?.('ended', onEnded);
    }
    // Ends the loop and forgets both points. A reason other than "user" is announced only if a loop was set.
    function stop(reason = 'user') {
      const had = state.mode !== 'off' || state.a !== null || state.b !== null;
      detach(); state = blank();
      if (had) {
        if (reason === 'ad' || reason === 'source') say(reason);
        ports.changed(reason);
      }
      return had;
    }
    function bind(video, player) {
      if (state.video === video && sameSource()) { state.player = player || null; return true; }
      if (state.video) stop('source');
      if (!video || !duration(video)) return false;
      state.video = video; state.player = player || null; state.src = video.currentSrc || video.src || ''; state.srcObject = video.srcObject || null;
      video.addEventListener('timeupdate', onTime); video.addEventListener('ended', onEnded);
      return true;
    }
    function wrap(time) {
      const video = state.video;
      ports.seek(video, state.player, time); state.repeats += 1;
      if (video.paused || video.ended) video.play?.()?.catch?.(() => {});
      ports.changed('wrap');
    }
    function onTime() {
      if (!state.video) return;
      if (!sameSource()) { stop('source'); return; }
      if (state.mode === 'ab' && !state.paused && ports.now(state.video, state.player) >= state.b) wrap(state.a);
    }
    function onEnded() {
      if (!state.video || !sameSource() || state.paused) return;
      if (state.mode === 'whole') wrap(0);
      else if (state.mode === 'ab') wrap(state.a);
    }
    // The 750 ms page watch: another selected video, a new source or an ad ends the loop.
    function check(video, player, adShowing) {
      if (!state.video) return;
      if (adShowing) stop('ad');
      else if (video !== state.video || !sameSource()) stop('source');
      else state.player = player || null;
    }
    // A or B moves to a time; the pair is kept in order and must stay at least LOOP_MIN_SECONDS apart.
    function setPoint(point, time) {
      const length = duration(state.video);
      const t = Math.max(0, Math.min(length, time));
      let a = point === 'a' ? t : state.a, b = point === 'b' ? t : state.b;
      if (a !== null && b !== null) {
        if (b < a) [a, b] = [b, a];
        if (b - a < LOOP_MIN_SECONDS) { say('gap'); return false; }
      }
      const wasRunning = state.mode === 'ab';
      state.a = a; state.b = b; state.repeats = 0;
      if (a !== null && b !== null) {
        state.mode = 'ab';
        // A paused loop only moves its points; the jump to A waits for resume.
        const now = ports.now(state.video, state.player);
        if (!state.paused && (!wasRunning || now < a || now >= b)) ports.seek(state.video, state.player, a);
      } else { state.mode = 'off'; state.paused = false; }
      return true;
    }
    // The repeat icon: pauses or resumes a set loop (A–B or whole video). With one point or none it does nothing.
    function toggle(video, player) {
      if (state.mode === 'off' || state.video !== video || !sameSource()) return false;
      state.player = player || null; state.paused = !state.paused;
      if (!state.paused && state.mode === 'ab') {
        const now = ports.now(state.video, state.player);
        if (now < state.a || now >= state.b) ports.seek(state.video, state.player, state.a);
      }
      ports.changed('user');
      return true;
    }
    function apply(op, value, video, player) {
      if (!LOOP_OPS.includes(op)) return false;
      if (op === 'toggle') return toggle(video, player);
      if (op === 'clear') { if (!stop('user')) ports.changed('user'); return true; }
      if (!bind(video, player)) { say('unavailable'); return false; }
      const now = ports.now(state.video, state.player);
      let ok = true;
      switch (op) {
        case 'mark-a': ok = setPoint('a', now); break;
        case 'mark-b': ok = setPoint('b', now); break;
        case 'set-a': case 'set-b': ok = typeof value === 'number' && Number.isFinite(value) && setPoint(op.slice(-1), value); break;
        case 'nudge-a': case 'nudge-b': {
          const point = op.slice(-1), base = state[point];
          ok = base !== null && (value === 1 || value === -1) && setPoint(point, base + value); break;
        }
        case 'clear-a': case 'clear-b': state[op.slice(-1)] = null; state.mode = 'off'; state.paused = false; state.repeats = 0; break;
        case 'quick': {
          if (!LOOP_QUICK_SECONDS.includes(value)) { ok = false; break; }
          const a = Math.max(0, now - value);
          if (now - a < LOOP_MIN_SECONDS) { say('gap'); ok = false; break; }
          state.a = a; state.b = now; state.mode = 'ab'; state.paused = false; state.repeats = 0; ports.seek(state.video, state.player, a); break;
        }
        case 'whole': {
          const on = state.mode !== 'whole';
          state.a = null; state.b = null; state.repeats = 0; state.paused = false; state.mode = on ? 'whole' : 'off'; break;
        }
      }
      if (state.mode === 'off' && state.a === null && state.b === null) { detach(); state = blank(); }
      ports.changed('user');
      return ok;
    }
    // What the panel shows; -1 means "not set" or "not known".
    function view(video) {
      const own = !!state.video && state.video === video;
      const length = duration(video);
      return {
        available: length > 0, mode: own ? state.mode : 'off', paused: own && state.paused,
        a: own && state.a !== null ? state.a : -1, b: own && state.b !== null ? state.b : -1,
        repeats: own ? state.repeats : 0, duration: length || -1,
        clock: video && length ? Math.max(0, Math.min(length, ports.now(video, null))) : -1, notice, noticeId
      };
    }
    return Object.freeze({ apply, check, stop, view, isActive: () => state.mode !== 'off' || state.a !== null || state.b !== null });
  }
  const loopEngine = createLoopEngine({
    now: (video, player) => player && typeof player.currentTime === 'function' ? Number(player.currentTime()) || 0 : video.currentTime || 0,
    seek: (video, player, time) => { if (player && typeof player.currentTime === 'function') player.currentTime(time); else video.currentTime = time; },
    changed: () => loopChanged(),
    toast: message => showToast(message)
  });
  window.addEventListener('pagehide', () => loopEngine.stop());
  // END LOOP ENGINE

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
    changed: () => sourcesChanged()
  });
  window.addEventListener('pagehide', () => sourceMeter.stop());
  // END SOURCE LATENCY

  // FRAME LOSS WATCH: reads only the selected video's frame counters, on the ad watch's existing tick.
  // It asks once and changes nothing by itself. Stays in RAM and never enters diagnostics.
  // Real overload is bursty, so one clean window must not hide it; one burst alone must not trigger it either.
  const FRAME_LOSS_WINDOW_TICKS = 4, FRAME_LOSS_WINDOWS = 4, FRAME_LOSS_MIN_BAD_WINDOWS = 2, FRAME_LOSS_MIN_FRAMES = 10, FRAME_LOSS_RATIO = 0.15;
  function createFrameLossWatch() {
    let last = null, ticks = 0, frames = 0, dropped = 0;
    const recent = [];
    const reset = () => { last = null; ticks = 0; frames = 0; dropped = 0; recent.length = 0; };
    const sample = (video, comparable) => {
      const quality = comparable ? video.getVideoPlaybackQuality?.() : null;
      if (!quality) { reset(); return false; }
      const id = remoteIdentityToken(video), total = quality.totalVideoFrames, lost = quality.droppedVideoFrames;
      const restarted = !last || last.id !== id || total < last.total || lost < last.lost;
      if (restarted) reset();
      else if (video.readyState >= 3) { frames += total - last.total; dropped += lost - last.lost; ticks++; } // Buffering is neither good nor bad evidence.
      last = { id, total, lost };
      if (ticks < FRAME_LOSS_WINDOW_TICKS) return false;
      recent.push({ frames, dropped }); if (recent.length > FRAME_LOSS_WINDOWS) recent.shift();
      ticks = 0; frames = 0; dropped = 0;
      if (recent.length < FRAME_LOSS_WINDOWS) return false;
      const bad = recent.filter(item => item.frames >= FRAME_LOSS_MIN_FRAMES && item.dropped / item.frames >= FRAME_LOSS_RATIO).length;
      const allFrames = recent.reduce((sum, item) => sum + item.frames, 0), allDropped = recent.reduce((sum, item) => sum + item.dropped, 0);
      return bad >= FRAME_LOSS_MIN_BAD_WINDOWS && allDropped / allFrames >= FRAME_LOSS_RATIO;
    };
    return { sample, reset };
  }
  const frameLossWatch = createFrameLossWatch();
  let frameLossPending = false, frameLossAnswered = false;
  const videoFiltersActive = () => videoFilterState.brightness !== 100 || videoFilterState.contrast !== 100
    || videoFilterState.saturate !== 100 || videoFilterState.nightShield || videoFilterState.invert;
  // Fast speeds, seeking and the ad's temporary 16x drop frames by design.
  function frameLossComparable(video) {
    return !!video && !document.hidden && !video.paused && !video.ended && !video.seeking
      && video.playbackRate > 0 && video.playbackRate <= 2 && !adLifecycle.isActive(video);
  }
  // An idle-hidden panel is still open; it just shows the question at its next appearance.
  const frameLossPanelOpen = () => !!remoteSourceSession || document.getElementById('pvc-controller-popup')?.style.display === 'block';
  const frameLossState = () => frameLossPending && !frameLossAnswered;
  function frameLossOffer() {
    const wanted = remotePresentation ? remotePresentation.frameLoss : frameLossPending;
    if (!wanted || frameLossAnswered) return null;
    const motion = !hudAccessibility.reduceMotion, filters = videoFiltersActive();
    if (motion && filters) return 'Video kare atlıyor. Panel animasyonları kapatılsın ve görüntü filtreleri sıfırlansın mı?';
    if (motion) return 'Video kare atlıyor. Panel animasyonları kapatılsın mı?';
    return filters ? 'Video kare atlıyor. Görüntü filtreleri sıfırlansın mı?' : null;
  }
  function renderFrameLossNotice() {
    const notice = document.getElementById('pvc-frame-loss-notice');
    if (!notice) return;
    const offer = frameLossOffer(), next = offer ? 'block' : 'none';
    if (offer) setUiText(document.getElementById('pvc-frame-loss-text'), offer);
    if (notice.style.display === next) return;
    notice.style.display = next;
    clampPopupToViewport(document.getElementById('pvc-controller-popup'));
  }
  // Closing the panel is not an answer: a later open measures afresh.
  function clearFrameLossOffer() {
    frameLossPending = false; frameLossWatch.reset();
    renderFrameLossNotice();
  }
  function checkFrameLoss(video) {
    if (frameLossAnswered) return;
    const canHelp = !hudAccessibility.reduceMotion || videoFiltersActive();
    if (frameLossPending) {
      if (canHelp) renderFrameLossNotice(); else clearFrameLossOffer();
      return;
    }
    if (!frameLossWatch.sample(video, frameLossComparable(video)) || !canHelp) return;
    frameLossPending = true;
    renderFrameLossNotice();
    if (remoteSourceSession) publishRemoteSourceState(); // An idle panel's frame stops publishing on its own.
  }
  function answerFrameLoss(accept) {
    frameLossAnswered = true; frameLossPending = false; frameLossWatch.reset();
    if (accept) {
      if (!hudAccessibility.reduceMotion) {
        hudAccessibility.reduceMotion = true;
        const checkbox = document.getElementById('pvc-a11y-reduceMotion'); if (checkbox) checkbox.checked = true;
        refreshUiAccessibility(document.getElementById('pvc-controller-popup'));
        syncHudPreferences();
      }
      if (videoFiltersActive()) resetVideoFilters();
    }
    if (remotePresentation) remoteControl('frame-loss-answered', true);
    else if (remoteSourceSession) publishRemoteSourceState();
    renderFrameLossNotice();
  }
  // END FRAME LOSS WATCH

  function startQualityWatch() {
    clearTimeout(qualityWatchTimer);
    if (remotePresentation) { qualityWatchTimer = null; return; }
    const tick = () => {
      if (remoteSourceSession) {
        if (document.hidden || (!remoteSourceActive && !remoteFullscreen())) {
          const context = qualityControlState.context;
          if (context?.video?.isConnected !== false && context?.video && qualityControlState.request) updateQualityVerification(context.video, context.player);
          qualityWatchTimer = setTimeout(tick, 750); return;
        }
        const { video } = findVideoAndPlayer(); if (video) monitorVideoResolution(video);
        publishRemoteSourceState(); qualityWatchTimer = setTimeout(tick, 750); return;
      }
      const popup = document.getElementById('pvc-controller-popup');
      if (!popup || popup.style.display === 'none') { qualityWatchTimer = null; return; }
      if (!document.hidden) {
        if (popup.classList.contains('pvc-idle-hidden')) {
          const context = qualityControlState.context;
          if (context?.video && context.video.isConnected !== false && qualityControlState.request) updateQualityVerification(context.video, context.player);
        } else {
          const selection = findVideoAndPlayer();
          if (selection.video) monitorVideoResolution(selection.video);
          renderDynamicQualityButtons();
          updateRealtimeResolutionBadge();
          updateVideoTargetControls();
        }
      }
      qualityWatchTimer = setTimeout(tick, 750);
    };
    qualityWatchTimer = setTimeout(tick, 750);
  }

  function updateVideoTargetControls() {
    if (remotePresentation) { renderRemoteTargets(); return; }
    const select = document.getElementById('pvc-video-target');
    if (!select || document.activeElement === select) return;
    const candidates = getMediaCandidates();
    const sameVideos = select.__nokVideos?.length === candidates.length
      && select.__nokVideos.every((video, i) => video === candidates[i].video);
    const labelSignature = candidates.map(item => item.video.videoHeight || 0).join(',');
    if (!sameVideos || select.__nokVideoLabels !== labelSignature) {
      setUiMarkup(select, '');
      const automatic = document.createElement('option'); automatic.value = 'auto'; setUiText(automatic, 'Otomatik seçim'); select.appendChild(automatic);
      candidates.forEach(({ video }, i) => {
        const option = document.createElement('option'); option.value = String(i);
        const resolution = video.videoHeight > 0 ? `${video.videoHeight}p` : '—';
        setUiText(option, `Video ${i + 1} · ${resolution}`); select.appendChild(option);
      });
      select.__nokVideos = candidates.map(item => item.video);
      select.__nokVideoLabels = labelSignature;
    }
    const index = candidates.findIndex(item => item.video === controlledVideo);
    select.value = index >= 0 ? String(index) : 'auto';
  }

  function probeAdapterHealth(adapter, video, player) {
    if (!adapter) return false;
    try {
      if (!video && adapter.tier !== 3) return false;
      if (typeof adapter.getQualities === 'function') {
        const qList = adapter.getQualities(video, player);
        if (!Array.isArray(qList)) return false;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function resolveCascadeAdapter(video, player) {
    if (!video) {
      currentActiveAdapterName = GenericAdapter.name;
      adapterHealthStatus = 'failed';
      updateAdapterHudBadge(GenericAdapter);
      return GenericAdapter;
    }
    if (userForcedAdapterName) {
      const forced = ALL_ADAPTERS.find(a => a.name === userForcedAdapterName);
      if (forced && forced.matches(video, player) && probeAdapterHealth(forced, video, player)) {
        currentActiveAdapterName = forced.name;
        adapterHealthStatus = 'healthy';
        updateAdapterHudBadge(forced);
        return forced;
      }
    }

    for (const tierLevel of [1, 2]) {
      const tierAdapters = ALL_ADAPTERS.filter(a => a.tier === tierLevel);
      for (const a of tierAdapters) {
        if (a.matches(video, player) && probeAdapterHealth(a, video, player)) {
          currentActiveAdapterName = a.name;
          adapterHealthStatus = 'healthy';
          updateAdapterHudBadge(a);
          return a;
        }
      }
    }

    currentActiveAdapterName = GenericAdapter.name;
    adapterHealthStatus = video ? 'healthy' : 'failed';
    updateAdapterHudBadge(GenericAdapter);
    return GenericAdapter;
  }

  function getActiveAdapter(video, player) {
    const adapter = resolveCascadeAdapter(video, player);
    resetQualityContext(video, player, adapter);
    return adapter;
  }

  function updateAdapterHudBadge(adapter) {
    const badge = document.getElementById('pvc-active-adapter-badge');
    if (badge && adapter) {
      const tierTag = adapter.tier ? `Tier ${adapter.tier}` : 'Tier 3';
      setUiText(badge, `${adapter.name} (${tierTag})`);
      setUiTipStop(badge, adapterTip(adapter.name));
    }
    updateCollapsedSummaryBar();
  }

  function discoverStreamQualities(selection = findVideoAndPlayer()) {
    const { video, player } = selection;
    observeQualityVideo(video);
    const adapter = getActiveAdapter(video, player);

    cachedDiscoveredQualities = [];
    if (video && typeof adapter.getQualities === 'function') {
      try {
        const found = adapter.getQualities(video, player);
        if (found && found.length > 0) {
          cachedDiscoveredQualities = found;
        }
      } catch (e) {}
    }

    if (video && adapter !== GenericAdapter) {
      const menu = getNativeQualityMenuOptions(video);
      const menuHeights = new Set(menu.map(item => item.height));
      // Keep separately declared source menu choices even if this HLS manifest exposes one level.
      cachedDiscoveredQualities = [...menu, ...cachedDiscoveredQualities.filter(item => !menuHeights.has(item.height)
        && !(menu.length > 0 && item.resolutionSource === 'observed-video'))];
    }
    for (const option of cachedDiscoveredQualities) qualityChoiceBindings.set(option, {
      video, player, source: getQualitySourceKey(video, player), epoch: qualityMediaEpochs.get(video) || 0, generation: qualityControlState.generation
    });
    qualityControlState.playlistMapping = ['VideoJsAdapter', 'PuhuTvAdapter'].includes(adapter.name)
      ? readVideoJsPlaylistMapping(video, player) : 'unknown';
    return cachedDiscoveredQualities;
  }

  // =========================================================================
  // 📊 KÜÇÜLTÜLMÜŞ (MINI-PILL) DETAYLI BİLGİ BARI GÜNCELLEYİCİSİ (MADDE 6)
  // =========================================================================
  function updateCollapsedSummaryBar() {
    if (remotePresentation) { renderRemoteHud(); return; }
    const miniRes = document.getElementById('pvc-mini-res-val');
    const miniSpeed = document.getElementById('pvc-mini-speed-val');
    const miniVol = document.getElementById('pvc-mini-vol-val');
    const miniAdapter = document.getElementById('pvc-mini-adapter-val');

    const { video } = findVideoAndPlayer();
    const shortRes = (video && video.videoHeight > 0) ? `${video.videoHeight}p` : '---';
    if (miniRes) setUiText(miniRes, `${shortRes}`);
    if (miniSpeed) setUiText(miniSpeed, `${targetEnforcedPlaybackRate}x`);
    if (miniVol) setUiText(miniVol, `%${currentAudioVolumePercent} (${currentAudioMode === 'mono' ? 'M' : 'S'})`);
    if (miniAdapter) {
      setUiText(miniAdapter, currentActiveAdapterName.replace('Adapter', ''));
      const miniDrm = document.getElementById('pvc-mini-drm-icon'); if (miniDrm) miniDrm.style.display = activeDrmState.isDrm ? 'inline-flex' : 'none';
    }
  }

  // An open top panel that loses its video on a page transition must look in frames again;
  // otherwise a player that arrives in an iframe stays unfound until the panel is reopened.
  function resumeFrameSearchAfterVideoLoss(video) {
    if (window.parent !== window || remoteSourceSession) return;
    if (document.getElementById('pvc-controller-popup')?.style.display !== 'block') return;
    if (video) {
      localVideoSeen = true;
      if (localSearchAfterLoss) { localSearchAfterLoss = false; postHudSignal('PVC_HUD_OPENED'); }
    } else if (localVideoSeen) {
      localVideoSeen = false; localSearchAfterLoss = true;
      window.postMessage({ type: 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
    }
  }

  function updateRealtimeResolutionBadge() {
    if (remotePresentation) { renderRemoteHud(); return; }
    const { video, player } = findVideoAndPlayer();
    const badge = document.getElementById('pvc-realtime-res-badge');
    if (!badge) return;

    if (video && video.videoWidth > 0 && video.videoHeight > 0) {
      const w = video.videoWidth;
      const h = video.videoHeight;
      let label = `${h}p`;

      if (h >= 1000 || w >= 1900) label = '1080p FHD';
      else if (h >= 700 || w >= 1200) label = '720p HD';
      else if (h >= 540 || (w >= 720 && h >= 500)) label = '576p PAL';
      else if (h >= 450 || (w >= 600 && h >= 400)) label = '480p SD';
      else if (h >= 320) label = '360p SD';

      lastObservedResolution = `${w}x${h} (${label})`;

      setUiText(badge, `Gerçek: ${lastObservedResolution}`);
      badge.style.color = 'var(--pvc-accent-ink, #92bfd5)';
    } else {
      setUiText(badge, 'Çözünürlük: Bekleniyor...');
      badge.style.color = 'var(--pvc-muted, #a2b6c0)';
    }

    setNoVideoAlertVisible(!video);
    resumeFrameSearchAfterVideoLoss(video);
    if (video) {
      updateDrmHudBadge(video);
      const adapter = getActiveAdapter(video, player);
      updateAdapterHudBadge(adapter);
      applyVideoFiltersToElement(video);
    }
    updateQualityVerification(video, player);
    updateCollapsedSummaryBar();
  }

  function monitorVideoResolution(video) {
    // volumechange alone misses a level set before this listener exists, and Firefox's mute changes at 16x.
    if (video?.readyState > 0) adoptMediaVolume(video);
    if (!video || video.__nokMonitored) return;
    video.__nokMonitored = true;

    const handleResize = () => {
      if (findVideoAndPlayer().video !== video) return;
      if (currentAudioVolumePercent > 100 || currentAudioMode === 'mono') initAudioGraphForVideo(video);
      updateRealtimeResolutionBadge();
      renderDynamicQualityButtons();
    };

    video.addEventListener('volumechange', () => { if (findVideoAndPlayer().video === video) adoptMediaVolume(video); });
    video.addEventListener('resize', handleResize);
    video.addEventListener('loadedmetadata', handleResize);
    video.addEventListener('playing', handleResize);
    video.addEventListener('timeupdate', () => {
      const popup = document.getElementById('pvc-controller-popup');
      const pending = ['pending', 'rendition-confirmed'].includes(qualityControlState.request?.status);
      if (!customSubtitleCues.length && !pending && !remoteSourceSession
          && (!popup || popup.style.display === 'none')) return;
      const selected = findVideoAndPlayer();
      if (selected.video !== video) return;
      updateQualityVerification(video, selected.player);
      if (pendingQualityLabel || lastObservedResolution.includes('Bekleniyor')) {
        updateRealtimeResolutionBadge();
      }
      renderCustomSubtitleCue(video);
      // A player adds its audio and subtitle tracks after the manifest loads; the lists follow, at most once a second.
      if (popup && popup.style.display !== 'none' && !remotePresentation && performance.now() - (video.__nokTrackCheck || 0) > 1000) {
        video.__nokTrackCheck = performance.now(); updateMediaTrackControls();
      }
    });
    video.addEventListener('enterpictureinpicture', () => {
      updatePipButtonsState(true);
      if (remoteSourceSession) publishRemoteSourceState();
      renderCustomSubtitleCue(video);
    });
    video.addEventListener('leavepictureinpicture', () => {
      updatePipButtonsState(false);
      if (remoteSourceSession) publishRemoteSourceState();
      renderCustomSubtitleCue(video);
    });

    applyVideoFiltersToElement(video);
    handleResize();

    video.addEventListener('ended', () => { if (adLifecycle.isActive(video)) adLifecycle.stop(); });
  }

  // =========================================================================
  // 🖼️ RESİM İÇİNDE RESİM (PiP) DOĞRUDAN KONTROLÜ (MADDE 5)
  // =========================================================================
  function updatePipButtonsState(isPip) {
    const pipHeaderBtn = document.getElementById('pvc-pip-btn');
    const pipMiniBtn = document.getElementById('pvc-mini-pip-btn');
    if (pipHeaderBtn) { pipHeaderBtn.classList.toggle('pvc-btn-active', isPip); pipHeaderBtn.setAttribute('aria-pressed', String(isPip)); }
    if (pipMiniBtn) { pipMiniBtn.classList.toggle('pvc-active', isPip); pipMiniBtn.setAttribute('aria-pressed', String(isPip)); }
  }
  let pipActivationPrompt = null;
  function clearPipActivationPrompt() {
    if (!pipActivationPrompt) return;
    clearTimeout(pipActivationPrompt.timer); pipActivationPrompt.element.remove(); pipActivationPrompt = null;
  }
  function pipFailureMessage(code) {
    return {
      'activation-required': 'Gömülü videodaki PiP Aç düğmesine tıklayın.',
      'policy-blocked': 'Bu sayfanın izin politikası PiP kullanımını engelliyor.',
      'not-ready': 'PiP için videonun yüklenmesini bekleyin.',
      unsupported: 'Bu tarayıcı veya oynatıcı PiP API desteği sunmuyor; varsa tarayıcının yerleşik PiP düğmesini kullanın.'
    }[code] || 'PiP isteği uygulanamadı.';
  }
  function showPipActivationPrompt(video) {
    clearPipActivationPrompt();
    const ownerDocument = video.ownerDocument || document;
    const container = ownerDocument.createElement('div'); container.id = 'pvc-pip-activation-container';
    container.setAttribute('role', 'group'); container.setAttribute('aria-label', 'FilmDeck PiP');
    const label = ownerDocument.createElement('span'); label.setAttribute('role', 'status');
    setUiText(label, 'PiP için bu videoda onay gerekli.');
    const confirm = ownerDocument.createElement('button'); confirm.id = 'pvc-pip-activation'; confirm.type = 'button'; setUiText(confirm, 'PiP Aç');
    const cancel = ownerDocument.createElement('button'); cancel.type = 'button'; setUiText(cancel, 'Vazgeç');
    const session = remoteSourceSession, source = video.currentSrc || video.src || '', sourceObject = video.srcObject;
    confirm.onclick = async event => {
      event.stopPropagation(); clearPipActivationPrompt();
      if (video.isConnected === false || findVideoAndPlayer().video !== video || session !== remoteSourceSession
          || source !== (video.currentSrc || video.src || '') || sourceObject !== video.srcObject) return;
      // Call before any await: only the real click in this document grants activation.
      await toggleLocalPictureInPicture(false);
    };
    cancel.onclick = event => { event.stopPropagation(); clearPipActivationPrompt(); };
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'keydown', 'keypress', 'keyup', 'wheel']) {
      container.addEventListener(type, event => { event.stopPropagation(); if (type === 'keydown' && event.key === 'Escape') clearPipActivationPrompt(); });
    }
    container.append(label, confirm, cancel);
    (ownerDocument.fullscreenElement || ownerDocument.body || ownerDocument.documentElement).appendChild(container);
    applyUiTheme(container); applyUiAccessibility(container);
    pipActivationPrompt = { element: container, timer: setTimeout(clearPipActivationPrompt, 30000) };
  }
  async function togglePictureInPicture() {
    if (remotePresentation) return (await remoteControl('pip')).ok;
    return (await toggleLocalPictureInPicture()).ok;
  }
  async function toggleLocalPictureInPicture(offerActivation = true) {
    clearPipActivationPrompt();
    const { video } = findVideoAndPlayer();
    if (!video) {
      addDiagnosticLog('WARN', 'PIP_NOT_READY'); showToast('PiP için aktif video bulunamadı');
      return { ok: false, code: 'not-ready' };
    }
    const ownerDocument = video.ownerDocument || document;
    try {
      if (ownerDocument.pictureInPictureElement) {
        await ownerDocument.exitPictureInPicture();
        updatePipButtonsState(false);
        showToast('PiP Modundan Çıkıldı');
      } else if (typeof video.requestPictureInPicture === 'function') {
        if (video.disablePictureInPicture) {
          video.disablePictureInPicture = false;
          video.removeAttribute('disablepictureinpicture');
        }
        await video.requestPictureInPicture();
        updatePipButtonsState(true);
        showToast('Resim İçinde Resim (PiP) Aktif');
      } else if (typeof video.webkitSetPresentationMode === 'function') {
        const mode = video.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture';
        video.webkitSetPresentationMode(mode);
        showToast(`PiP Modu: ${mode}`);
      } else {
        addDiagnosticLog('WARN', 'PIP_UNSUPPORTED'); showToast(pipFailureMessage('unsupported'));
        return { ok: false, code: 'unsupported' };
      }
      return { ok: true, code: 'ok' };
    } catch (err) {
      const failures = { NotAllowedError: 'activation-required', SecurityError: 'policy-blocked', InvalidStateError: 'not-ready', NotSupportedError: 'unsupported' };
      const code = Object.hasOwn(failures, err?.name) ? failures[err.name] : 'failed';
      const event = { 'activation-required': 'PIP_ACTIVATION_REQUIRED', 'policy-blocked': 'PIP_POLICY_BLOCKED', 'not-ready': 'PIP_NOT_READY', unsupported: 'PIP_UNSUPPORTED' }[code] || 'PIP_FAILED';
      addDiagnosticLog('WARN', event); showToast(pipFailureMessage(code));
      if (code === 'activation-required' && offerActivation) showPipActivationPrompt(video);
      return { ok: false, code };
    }
  }

  // =========================================================================
  // 🎨 GÖRÜNTÜ FİLTRELERİ VE GECE KALKANI MOTORU (MADDE 3)
  // =========================================================================
  const appliedVideoFilters = new WeakMap();
  let lastFilteredVideo = null;
  let filterUpdateFrame = null;
  let filterVideoDraw = null;
  function cancelVideoFilterDraw() {
    const pending = filterVideoDraw; filterVideoDraw = null;
    if (!pending) return;
    const video = pending.ref.deref();
    if (pending.id !== null) video?.cancelVideoFrameCallback?.(pending.id);
    clearTimeout(pending.timer);
  }
  function flushVideoFilterDraw() {
    const pending = filterVideoDraw;
    if (!pending) return;
    cancelVideoFilterDraw();
    const video = pending.ref.deref();
    if (!videoFilterDrawMatches(pending, video) || getVideoFilterTarget() !== video) return;
    applyVideoFiltersToElement();
  }
  function videoFilterDrawMatches(pending, video) {
    return !!pending && !!video && video.isConnected !== false && pending.ref.deref() === video
      && pending.source === (video.currentSrc || video.src || '') && (pending.stream ? pending.stream.deref() === video.srcObject : !video.srcObject)
      && pending.epoch === (qualityMediaEpochs.get(video) || 0) && pending.session === remoteSourceSession && pending.owner === remoteSourceOwner;
  }
  function queueVideoFilterDraw() {
    const video = getVideoFilterTarget();
    if (!video) { cancelVideoFilterDraw(); return; }
    const playing = video.paused === false && video.readyState >= 2;
    if (playing && videoFilterDrawMatches(filterVideoDraw, video)) return;
    cancelVideoFilterDraw();
    if (!playing || typeof video.requestVideoFrameCallback !== 'function' || typeof video.cancelVideoFrameCallback !== 'function') {
      applyVideoFiltersToElement(); return;
    }
    const pending = { ref: new WeakRef(video), source: video.currentSrc || video.src || '', stream: video.srcObject ? new WeakRef(video.srcObject) : null,
      epoch: qualityMediaEpochs.get(video) || 0, session: remoteSourceSession, owner: remoteSourceOwner, id: null, timer: null };
    filterVideoDraw = pending;
    const draw = () => { if (filterVideoDraw === pending) flushVideoFilterDraw(); };
    // Video pixels need one update per presented frame; stalled media still gets the final value.
    try {
      pending.id = video.requestVideoFrameCallback(() => { if (filterVideoDraw === pending) { pending.id = null; draw(); } });
      pending.timer = setTimeout(draw, 50);
    }
    catch (_) { draw(); }
  }
  // Dragging changes pixels, not ownership. Reuse a weak target briefly; media
  // discovery invalidation, explicit selection or detachment bypass this cache.
  let videoFilterTargetCache = { at: -Infinity, ref: null, discoveryAt: null, controlledRef: null };
  function rememberVideoFilterTarget(video) {
    videoFilterTargetCache = { at: performance.now(), ref: video ? new WeakRef(video) : null,
      discoveryAt: mediaDiscoveryCache.at, controlledRef: controlledVideo ? new WeakRef(controlledVideo) : null };
  }
  function getVideoFilterTarget() {
    const cached = videoFilterTargetCache, video = cached.ref?.deref() || null;
    if (performance.now() - cached.at < 200 && (!cached.ref || video?.isConnected)
        && cached.discoveryAt === mediaDiscoveryCache.at
        && (cached.controlledRef?.deref() || null) === controlledVideo) return video;
    const selected = findVideoAndPlayer().video;
    rememberVideoFilterTarget(selected);
    return selected;
  }
  function restoreVideoFilter(video) {
    const saved = video && appliedVideoFilters.get(video);
    if (!saved) return;
    if (video.style.getPropertyValue('filter') === saved.applied) {
      if (saved.value) video.style.setProperty('filter', saved.value, saved.priority);
      else video.style.removeProperty('filter');
    }
    appliedVideoFilters.delete(video);
  }
  function scheduleVideoFilterUpdate() {
    if (remotePresentation) rememberRemoteFilterIntent(videoFilterState);
    if (filterUpdateFrame !== null) return;
    filterUpdateFrame = requestAnimationFrame(() => {
      filterUpdateFrame = null;
      if (remotePresentation) queueRemoteFilters(videoFilterState);
      else queueVideoFilterDraw();
      updateFilterUiBadges();
    });
  }
  function applyVideoFiltersToElement(video) {
    const targetVideo = video || getVideoFilterTarget();
    if (video) rememberVideoFilterTarget(video);
    if (!targetVideo) return;
    if (lastFilteredVideo && lastFilteredVideo !== targetVideo) restoreVideoFilter(lastFilteredVideo);
    lastFilteredVideo = targetVideo;

    const parts = [];
    if (videoFilterState.brightness !== 100) parts.push(`brightness(${videoFilterState.brightness}%)`);
    if (videoFilterState.contrast !== 100) parts.push(`contrast(${videoFilterState.contrast}%)`);
    if (videoFilterState.saturate !== 100) parts.push(`saturate(${videoFilterState.saturate}%)`);
    // Filter ordering/clamping is significant; do not merge brightness across sepia.
    if (videoFilterState.nightShield) parts.push('sepia(38%) brightness(88%) contrast(95%)');
    if (videoFilterState.invert) parts.push('invert(100%) hue-rotate(180deg)');

    if (parts.length === 0) { restoreVideoFilter(targetVideo); return; }
    let saved = appliedVideoFilters.get(targetVideo);
    if (!saved) {
      saved = { value: targetVideo.style.getPropertyValue('filter'), priority: targetVideo.style.getPropertyPriority('filter'), applied: null };
      appliedVideoFilters.set(targetVideo, saved);
    }
    const filterCss = parts.join(' ');
    if (saved.applied === filterCss && targetVideo.style.getPropertyValue('filter') === filterCss) return;
    targetVideo.style.setProperty('filter', filterCss, 'important');
    saved.applied = filterCss;
  }

  function updateFilterUiBadges() {
    const hdrBadge = document.getElementById('pvc-hdr-filter-badge');
    const bSlider = document.getElementById('pvc-filter-brightness');
    const cSlider = document.getElementById('pvc-filter-contrast');
    const sSlider = document.getElementById('pvc-filter-saturate');
    const bVal = document.getElementById('pvc-val-brightness');
    const cVal = document.getElementById('pvc-val-contrast');
    const sVal = document.getElementById('pvc-val-saturate');
    const nightBtn = document.getElementById('pvc-btn-night-shield');
    const invertBtn = document.getElementById('pvc-btn-invert-color');

    if (bSlider) bSlider.value = videoFilterState.brightness.toString();
    if (cSlider) cSlider.value = videoFilterState.contrast.toString();
    if (sSlider) sSlider.value = videoFilterState.saturate.toString();
    if (bVal) setUiText(bVal, `%${videoFilterState.brightness}`);
    if (cVal) setUiText(cVal, `%${videoFilterState.contrast}`);
    if (sVal) setUiText(sVal, `%${videoFilterState.saturate}`);
    // Switch rows: the class drives the look, aria-checked tells screen readers.
    nightBtn?.classList.toggle('pvc-active', videoFilterState.nightShield); nightBtn?.setAttribute('aria-checked', String(videoFilterState.nightShield));
    invertBtn?.classList.toggle('pvc-active', videoFilterState.invert); invertBtn?.setAttribute('aria-checked', String(videoFilterState.invert));

    if (hdrBadge) {
      const isCustom = videoFilterState.brightness !== 100 || videoFilterState.contrast !== 100 || videoFilterState.saturate !== 100 || videoFilterState.nightShield || videoFilterState.invert;
      setUiText(hdrBadge, videoFilterState.nightShield ? 'Gece' : (isCustom ? 'Özel' : 'Standart'));
    }
  }

  function resetVideoFilters() {
    videoFilterState = { brightness: 100, contrast: 100, saturate: 100, nightShield: false, invert: false };
    scheduleVideoFilterUpdate();
    showToast('Görüntü Filtreleri Sıfırlandı');
  }

  // =========================================================================
  // 💬 BELLEK İÇİ HARİCİ ALTYAZI (.SRT / .VTT) VE SENKRON MOTORU (MADDE 4)
  // =========================================================================
  // SUBTITLE ENCODING: many .srt files are saved in an old regional code page, not UTF-8.
  // Order of trust: byte-order mark, valid UTF-8, then each legacy code page scored on its decoded text.
  // Language hints (file name, page, browser) only break ties; the bytes decide first.
  const SUBTITLE_LEGACY_ENCODINGS = {
    tr: 'windows-1254', az: 'windows-1254',
    ru: 'windows-1251', uk: 'windows-1251', bg: 'windows-1251', be: 'windows-1251', mk: 'windows-1251', sr: 'windows-1251',
    el: 'windows-1253', ar: 'windows-1256', fa: 'windows-1256', ur: 'windows-1256', he: 'windows-1255', yi: 'windows-1255',
    pl: 'windows-1250', cs: 'windows-1250', sk: 'windows-1250', hu: 'windows-1250', ro: 'windows-1250', hr: 'windows-1250', sl: 'windows-1250', bs: 'windows-1250', sq: 'windows-1250',
    lt: 'windows-1257', lv: 'windows-1257', et: 'windows-1257', vi: 'windows-1258', th: 'windows-874',
    ja: 'shift_jis', ko: 'euc-kr', zh: 'gbk', 'zh-tw': 'big5', 'zh-hk': 'big5'
  };
  // Names and ISO 639-2 codes seen in subtitle file names ("Show.S01E02.Turkish.srt", "ep.tur.srt").
  const SUBTITLE_LANGUAGE_WORDS = {
    turkish: 'tr', tur: 'tr', turkce: 'tr', russian: 'ru', rus: 'ru', ukrainian: 'uk', ukr: 'uk', bulgarian: 'bg', bul: 'bg', serbian: 'sr', srp: 'sr',
    greek: 'el', gre: 'el', ell: 'el', arabic: 'ar', ara: 'ar', persian: 'fa', farsi: 'fa', per: 'fa', fas: 'fa', hebrew: 'he', heb: 'he',
    polish: 'pl', pol: 'pl', czech: 'cs', cze: 'cs', ces: 'cs', slovak: 'sk', slo: 'sk', slk: 'sk', hungarian: 'hu', hun: 'hu', romanian: 'ro', rum: 'ro', ron: 'ro',
    croatian: 'hr', hrv: 'hr', slovenian: 'sl', slv: 'sl', bosnian: 'bs', bos: 'bs', albanian: 'sq', alb: 'sq', sqi: 'sq',
    lithuanian: 'lt', lit: 'lt', latvian: 'lv', lav: 'lv', estonian: 'et', est: 'et', vietnamese: 'vi', vie: 'vi', thai: 'th', tha: 'th',
    japanese: 'ja', jpn: 'ja', korean: 'ko', kor: 'ko', chinese: 'zh', chi: 'zh', zho: 'zh'
  };
  const SUBTITLE_ENCODING_ORDER = ['windows-1252', 'windows-1254', 'windows-1250', 'windows-1257', 'windows-1251', 'windows-1253',
    'windows-1256', 'windows-1255', 'windows-1258', 'windows-874', 'shift_jis', 'euc-kr', 'gbk', 'big5'];
  function subtitleLanguageHints(fileName, languages) {
    const hints = [];
    const add = code => { const value = String(code || '').toLowerCase(); if (value && !hints.includes(value)) hints.push(value); };
    for (const token of String(fileName || '').toLowerCase().split(/[^a-z]+/)) {
      if (SUBTITLE_LANGUAGE_WORDS[token]) add(SUBTITLE_LANGUAGE_WORDS[token]);
      else if (token.length === 2 && SUBTITLE_LEGACY_ENCODINGS[token]) add(token);
    }
    for (const language of languages || []) {
      const tag = String(language || '').toLowerCase();
      add(SUBTITLE_LEGACY_ENCODINGS[tag] ? tag : tag.split('-')[0]);
    }
    return hints;
  }
  function subtitleScript(ch) {
    if (/\p{Script=Latin}/u.test(ch)) return 'latin';
    if (/\p{Script=Cyrillic}/u.test(ch)) return 'cyrillic';
    if (/\p{Script=Greek}/u.test(ch)) return 'greek';
    if (/\p{Script=Arabic}/u.test(ch)) return 'arabic';
    if (/\p{Script=Hebrew}/u.test(ch)) return 'hebrew';
    if (/\p{Script=Thai}/u.test(ch)) return 'thai';
    return 'cjk';
  }
  // Higher is more plausible. Wrong code pages leave control codes, stray symbols inside words, words
  // that mix two alphabets, or letters that almost only Icelandic, Croatian or old Romanian text uses.
  function scoreSubtitleText(text, hints) {
    let score = 0;
    const rare = new Set([...'ðþÐÞ'].concat(hints.includes('hr') || hints.includes('bs') || hints.includes('sr') ? [] : [...'đĐ'],
      hints.includes('ro') ? [] : [...'ţŢ']));
    const common = new Set([...'°€£♪♫']);
    for (const ch of text) {
      const code = ch.codePointAt(0);
      if (code < 128) continue;
      if (code === 0xFFFD || (code >= 0x80 && code <= 0x9F)) score -= 50;
      else if (rare.has(ch)) score -= 3;
      else if (!/\p{L}|\p{M}|\p{P}|\p{Zs}/u.test(ch) && !common.has(ch)) score -= 3;
    }
    for (const word of text.match(/[\p{L}\p{M}]+/gu) || []) {
      const scripts = new Set();
      for (const ch of word) if (/\p{L}/u.test(ch)) scripts.add(subtitleScript(ch));
      if (scripts.size > 1) score -= 10;
      // "ãÑÍÈÇ": a capital after a small letter inside one word is how other alphabets look through a Latin page.
      else if (/\p{Ll}\p{Lu}/u.test(word)) score -= 5;
    }
    return score;
  }
  function decodeSubtitleBytes(bytes, hints = []) {
    const decode = (label, fatal) => new TextDecoder(label, { fatal }).decode(bytes);
    if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) return { text: decode('utf-8', false), encoding: 'utf-8' };
    if (bytes[0] === 0xFF && bytes[1] === 0xFE) return { text: decode('utf-16le', false), encoding: 'utf-16le' };
    if (bytes[0] === 0xFE && bytes[1] === 0xFF) return { text: decode('utf-16be', false), encoding: 'utf-16be' };
    // UTF-16 without a mark: timecodes and Latin text leave a zero byte in every other position.
    // Checked before UTF-8, since zero bytes are valid UTF-8 too.
    const head = bytes.subarray(0, 512);
    let evenZero = 0, oddZero = 0;
    for (let i = 0; i < head.length; i++) if (head[i] === 0) { if (i % 2) oddZero++; else evenZero++; }
    if (oddZero > head.length / 4) return { text: decode('utf-16le', false), encoding: 'utf-16le' };
    if (evenZero > head.length / 4) return { text: decode('utf-16be', false), encoding: 'utf-16be' };
    try { return { text: decode('utf-8', true), encoding: 'utf-8' }; } catch (error) { /* not UTF-8: try the legacy pages */ }
    const hinted = hints.map(hint => SUBTITLE_LEGACY_ENCODINGS[hint] || 'windows-1252');
    const order = [...new Set([...hinted, ...SUBTITLE_ENCODING_ORDER])];
    let best = null;
    for (const encoding of order) {
      let text;
      try { text = decode(encoding, true); } catch (error) { continue; }
      const score = scoreSubtitleText(text, hints);
      if (!best || score > best.score) best = { text, encoding, score };
    }
    return best ? { text: best.text, encoding: best.encoding } : { text: decode('utf-8', false), encoding: 'utf-8' };
  }
  // END SUBTITLE ENCODING
  function parseTimecodeToSeconds(tc) {
    if (typeof tc !== 'string') return NaN;
    const match = tc.trim().match(/^(?:(\d+):)?(\d{2}):(\d{2})[,.](\d{3})$/);
    if (!match || Number(match[2]) >= 60 || Number(match[3]) >= 60) return NaN;
    return Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000;
  }

  function parseSrtOrVttContent(rawText) {
    if (!rawText || typeof rawText !== 'string') return [];
    const normalized = rawText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const blocks = normalized.split(/\n\s*\n/);
    const cues = [];

    for (const block of blocks) {
      const lines = block.trim().split('\n');
      if (lines.length === 0) continue;
      if (/^(NOTE(?:\s|$)|STYLE(?:\s|$)|REGION(?:\s|$))/.test(lines[0])) continue;

      let timeLineIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('-->')) {
          timeLineIdx = i;
          break;
        }
      }
      if (timeLineIdx === -1) continue;

      const timeParts = lines[timeLineIdx].split('-->');
      if (timeParts.length < 2) continue;

      const startSec = parseTimecodeToSeconds(timeParts[0]);
      const endSec = parseTimecodeToSeconds(timeParts[1].trim().split(/\s+/)[0]);
      const textLines = lines.slice(timeLineIdx + 1).join('\n').replace(/<[^>]+>/g, '').trim();

      if (textLines && Number.isFinite(startSec) && Number.isFinite(endSec) && endSec > startSec) {
        cues.push({ start: startSec, end: endSec, text: textLines });
      }
    }
    return cues.sort((a, b) => a.start - b.start);
  }

  const subtitleAppearance = { fontSize: 20, bottom: 8, background: 82, color: 'white' };
  function setSubtitleAppearance(key, value) {
    if (key === 'color') {
      if (!['white', 'yellow'].includes(value)) return false;
    } else {
      const ranges = { fontSize: [12, 48], bottom: [0, 40], background: [0, 100] };
      if (!Object.hasOwn(ranges, key) || !Number.isFinite(value)) return false;
      value = Math.round(Math.max(ranges[key][0], Math.min(ranges[key][1], value)));
    }
    subtitleAppearance[key] = value;
    if (remotePresentation) { updateSubtitleAppearanceControls(); remoteControl('appearance', { ...subtitleAppearance }); return true; }
    const input = document.getElementById(`pvc-sub-${key}`);
    if (input) input.value = String(value);
    const output = document.getElementById(`pvc-sub-${key}-value`);
    if (output) setUiText(output, key === 'fontSize' ? `${value}px` : `%${value}`);
    const { video } = findVideoAndPlayer();
    if (video) {
      if (key === 'bottom' && video.__nokSubtitleTrack?.cues) {
        for (const cue of video.__nokSubtitleTrack.cues) { cue.snapToLines = false; cue.line = 100 - value; }
      }
      renderCustomSubtitleCue(video);
    }
    return true;
  }
  function updateSubtitleAppearanceControls() {
    for (const [key, value] of Object.entries(subtitleAppearance)) {
      const input = document.getElementById(`pvc-sub-${key}`); if (input && document.activeElement !== input) input.value = String(value);
      const output = document.getElementById(`pvc-sub-${key}-value`);
      if (output) setUiText(output, key === 'fontSize' ? `${value}px` : `%${value}`);
    }
  }
  // END SUBTITLE APPEARANCE

  // SUBTITLE EXPLANATION: says why nothing is on screen. Times and states only, never a line of the file.
  // A file timed for another cut or frame rate slides a little further every minute. Two sync points give
  // a straight line: offset(t) = base + rate * (t - anchor), with rate in ms per second of video.
  const SUBTITLE_DRIFT_MIN_GAP = 60, SUBTITLE_DRIFT_MAX_RATE = 50; // seconds apart; 5 % covers 23.976 ↔ 25 fps
  // Six hours: a file that joins several episodes can need a shift of more than one episode.
  const SUBTITLE_OFFSET_LIMIT = 21600000;
  const clampSubtitleOffset = offset => Math.max(-SUBTITLE_OFFSET_LIMIT, Math.min(SUBTITLE_OFFSET_LIMIT, offset));
  function subtitleOffsetAt(base, drift, time) {
    return clampSubtitleOffset(base + (drift ? drift.rate * (time - drift.anchor) : 0));
  }
  // A typed shift: "-41:35", "1:02:03.5", "+2.5" or "+2,5" (seconds), "-2500ms". − shows the lines earlier.
  function parseSubtitleOffsetInput(text) {
    const raw = String(text ?? '').replace(/\s+/g, '').replace(/[−–]/g, '-').replace(',', '.');
    const match = /^([+-]?)(.+)$/.exec(raw);
    if (!match) return null;
    const body = match[2].toLowerCase();
    let ms;
    if (/^\d+(?:\.\d+)?ms$/.test(body)) ms = parseFloat(body);
    else if (/^\d+(?:\.\d+)?(?:s|sn)?$/.test(body)) ms = parseFloat(body) * 1000;
    else {
      const parts = /^(?:(\d+):)?(\d+):(\d{1,2}(?:\.\d+)?)$/.exec(body);
      if (!parts || Number(parts[3]) >= 60 || (parts[1] !== undefined && Number(parts[2]) >= 60)) return null;
      ms = (Number(parts[1] || 0) * 3600 + Number(parts[2]) * 60 + Number(parts[3])) * 1000;
    }
    ms = Math.round(match[1] === '-' ? -ms : ms);
    return Number.isFinite(ms) && Math.abs(ms) <= SUBTITLE_OFFSET_LIMIT ? ms || 0 : null;
  }
  // "+250 ms" below a minute, "-41:35.0" from a minute on.
  function subtitleOffsetText(ms, spaced = true) {
    const value = Math.round(ms) || 0, sign = value > 0 ? '+' : value < 0 ? '-' : '', abs = Math.abs(value);
    if (abs < 60000) return `${sign}${abs}${spaced ? ' ' : ''}ms`;
    const tenths = Math.round(abs / 100), hours = Math.floor(tenths / 36000), minutes = Math.floor(tenths / 600) % 60, rest = tenths % 600;
    const seconds = `${String(Math.floor(rest / 10)).padStart(2, '0')}.${rest % 10}`;
    return hours ? `${sign}${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${sign}${minutes}:${seconds}`;
  }
  function formatCueTime(seconds) {
    const total = Math.max(0, Math.floor(seconds)), hours = Math.floor(total / 3600), minutes = Math.floor(total / 60) % 60;
    const rest = String(total % 60).padStart(2, '0');
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
  }
  // The subtitle file's clock at a video time.
  function subtitleClockAt(base, drift, time) { return time - subtitleOffsetAt(base, drift, time) / 1000; }
  // The video time at which a subtitle time is shown: the inverse, for the browser's own fullscreen/PiP track.
  function videoTimeForSubtitle(base, drift, time) {
    const rate = drift ? drift.rate : 0, anchor = drift ? drift.anchor : 0;
    const linear = (time + (base - rate * anchor) / 1000) / (1 - rate / 1000);
    // Where the line passes the ±6 h limit the offset stays at the limit, so the inverse must too (N-035 F3).
    // The clock is strictly increasing (|rate| ≤ 50 ms/s), so the saturated answer is the only one there.
    const unclamped = base + rate * (linear - anchor);
    if (unclamped > SUBTITLE_OFFSET_LIMIT) return time + SUBTITLE_OFFSET_LIMIT / 1000;
    if (unclamped < -SUBTITLE_OFFSET_LIMIT) return time - SUBTITLE_OFFSET_LIMIT / 1000;
    return linear;
  }
  function subtitleDriftFrom(first, second) {
    const gap = second.time - first.time;
    if (!(Math.abs(gap) >= SUBTITLE_DRIFT_MIN_GAP)) return { error: 'too-close' };
    const rate = (second.offset - first.offset) / gap;
    if (Math.abs(rate) < 0.01) return { error: 'no-change' }; // under 0.6 s an hour
    if (Math.abs(rate) > SUBTITLE_DRIFT_MAX_RATE) return { error: 'too-large' };
    return { rate, anchor: second.time, base: Math.round(second.offset) };
  }
  // "+2.4": the seconds the correction adds every ten minutes of video.
  function subtitleDriftAmount(rate) {
    const seconds = Math.round(rate * 6) / 10;
    return `${seconds > 0 ? '+' : ''}${seconds.toFixed(1)}`;
  }
  function formatCueDelay(seconds) {
    const total = Math.max(1, Math.ceil(seconds)), hours = Math.floor(total / 3600), minutes = Math.floor(total / 60) % 60;
    const rest = String(total % 60).padStart(2, '0');
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
  }
  // Seconds until the next line starts, or -1 when none is left.
  function nextCueDelay(cues, time) {
    const next = cues.find(cue => cue.start > time);
    return next ? next.start - time : -1;
  }
  function subtitleExplanation(status, buffering, nextIn) {
    if (status === 'disabled') return 'Altyazı gizli.';
    if (status === 'no-video') return 'Video bulunamadı; altyazı video gelince görünür.';
    if (status === 'video-offscreen') return 'Video görünür alanda değil; altyazı video görününce çıkar.';
    if (status === 'native-requested') return 'Altyazı tarayıcının kendi oynatıcı yüzeyinde gösteriliyor.';
    if (status !== 'no-active-cue') return null;
    if (buffering) return 'Video yükleniyor; altyazı video ilerleyince görünür.';
    return nextIn < 0 ? 'Bu dosyanın satırları bitti; video dosyadan uzun olabilir.' : `Şu an satır yok. Sıradaki satır ${formatCueDelay(nextIn)} sonra.`;
  }
  function subtitleFrameState(video) {
    return {
      subtitleBuffering: !!video && !video.paused && video.readyState < 3,
      subtitleNextIn: video ? nextCueDelay(customSubtitleCues, subtitleClockAt(subtitleOffsetMs, subtitleDrift, video.currentTime)) : -1
    };
  }
  function updateSubtitleExplanation(video) {
    const line = document.getElementById('pvc-sub-why');
    if (!line) return;
    const state = remotePresentation, loaded = state ? state.subtitleLoaded : customSubtitleCues.length > 0;
    const media = state || subtitleFrameState(video);
    const text = loaded ? subtitleExplanation(state ? state.subtitleStatus : subtitleRenderStatus, media.subtitleBuffering, media.subtitleNextIn) : null;
    if (text) setUiText(line, text);
    line.hidden = !text;
  }
  // END SUBTITLE EXPLANATION

  // SUBTITLE LINES: "now this line" reads cue text, so it lives apart from the explanation, which never does.
  // Lines are shown only in the panel; they never reach a report, a tooltip or the frame bridge state.
  function subtitleLineText(cue) { return String(cue.text).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  // Search ignores case and Turkish accents: "isigi" finds "Işığı".
  function foldSubtitleSearch(text) {
    return String(text).toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  }
  // With words: matching lines from the whole file. Without: ten lines around the subtitle clock now.
  function findSubtitleLines(cues, query, clock, limit = 40) {
    const words = foldSubtitleSearch(query || '').split(/\s+/).filter(Boolean);
    if (words.length) {
      const found = [];
      for (const cue of cues) {
        const text = foldSubtitleSearch(subtitleLineText(cue));
        if (words.every(word => text.includes(word)) && found.push(cue) >= limit) break;
      }
      return found;
    }
    let index = clock >= 0 ? cues.findIndex(cue => cue.end >= clock) : 0;
    if (index < 0) index = cues.length;
    const start = Math.max(0, Math.min(index - 5, cues.length - 10));
    return cues.slice(start, start + 10);
  }
  // END SUBTITLE LINES

  function ensureSubtitleOverlayElement() {
    let overlay = document.getElementById('pvc-subtitle-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'pvc-subtitle-overlay';
      getActiveContainer().appendChild(overlay);
    }
    return overlay;
  }

  function renderCustomSubtitleCue(video) {
    drawSubtitleCue(video);
    updateSubtitleExplanation(video);
  }
  function drawSubtitleCue(video) {
    const overlay = document.getElementById('pvc-subtitle-overlay');
    if (!video || !subtitleOverlayEnabled || customSubtitleCues.length === 0) {
      subtitleRenderStatus = !subtitleOverlayEnabled ? 'disabled' : customSubtitleCues.length === 0 ? 'not-loaded' : 'no-video';
      if (overlay) overlay.style.setProperty('display', 'none', 'important');
      return;
    }

    const targetOverlay = ensureSubtitleOverlayElement();
    targetOverlay.style.setProperty('font-size', `${subtitleAppearance.fontSize}px`, 'important');
    targetOverlay.style.setProperty('background', `rgba(9, 13, 22, ${subtitleAppearance.background / 100})`, 'important');
    targetOverlay.style.setProperty('color', subtitleAppearance.color === 'yellow' ? '#fff176' : '#ffffff', 'important');
    const effectiveTime = subtitleClockAt(subtitleOffsetMs, subtitleDrift, video.currentTime);
    const activeCue = customSubtitleCues.find(c => effectiveTime >= c.start && effectiveTime <= c.end);

    if (activeCue) {
      targetOverlay.textContent = activeCue.text;
      const nativeMode = document.fullscreenElement === video || video.ownerDocument?.pictureInPictureElement === video;
      if (video.__nokSubtitleTrack) video.__nokSubtitleTrack.mode = nativeMode ? 'showing' : 'hidden';
      if (nativeMode && video.__nokSubtitleTrack) {
        targetOverlay.style.setProperty('display', 'none', 'important');
        subtitleRenderStatus = 'native-requested';
        return;
      }
      // Altyazıyı sayfanın altına değil, seçili videonun görünür alanına yerleştir.
      const rect = video.getBoundingClientRect();
      let left = rect.left, top = rect.top, width = rect.width, height = rect.height;
      let view = video.ownerDocument?.defaultView;
      try {
        while (view && view !== window && view.frameElement) {
          const frame = view.frameElement;
          const bounds = frame.getBoundingClientRect();
          const scaleX = frame.offsetWidth ? bounds.width / frame.offsetWidth : 1;
          const scaleY = frame.offsetHeight ? bounds.height / frame.offsetHeight : 1;
          left = bounds.left + (left + (frame.clientLeft || 0)) * scaleX;
          top = bounds.top + (top + (frame.clientTop || 0)) * scaleY;
          width *= scaleX; height *= scaleY;
          view = view.parent;
        }
      } catch (_) {}
      const visibleLeft = Math.max(0, left), visibleRight = Math.min(window.innerWidth, left + width);
      const visibleTop = Math.max(0, top), visibleBottom = Math.min(window.innerHeight, top + height);
      if (visibleRight <= visibleLeft || visibleBottom <= visibleTop) {
        targetOverlay.style.setProperty('display', 'none', 'important');
        subtitleRenderStatus = 'video-offscreen';
        return;
      }
      targetOverlay.style.setProperty('left', `${(visibleLeft + visibleRight) / 2}px`, 'important');
      targetOverlay.style.setProperty('top', `${visibleBottom - (visibleBottom - visibleTop) * subtitleAppearance.bottom / 100}px`, 'important');
      targetOverlay.style.setProperty('bottom', 'auto', 'important');
      targetOverlay.style.setProperty('transform', 'translate(-50%, -100%)', 'important');
      targetOverlay.style.setProperty('max-width', `${(visibleRight - visibleLeft) * 0.92}px`, 'important');
      targetOverlay.style.setProperty('display', 'block', 'important');
      subtitleRenderStatus = 'overlay-requested';
    } else {
      targetOverlay.style.setProperty('display', 'none', 'important');
      subtitleRenderStatus = 'no-active-cue';
    }
  }

  function injectNativeTextTrackCues(video) {
    if (!video || typeof video.addTextTrack !== 'function' || typeof window.VTTCue !== 'function') return;
    try {
      let track = video.__nokSubtitleTrack;
      if (!track) {
        track = video.addTextTrack('subtitles', 'NOk Harici Altyazı', 'tr');
        video.__nokSubtitleTrack = track;
      }
      track.mode = subtitleOverlayEnabled ? 'hidden' : 'disabled';
      while (track.cues && track.cues.length > 0) {
        track.removeCue(track.cues[0]);
      }
      customSubtitleCues.forEach(c => {
        const s = Math.max(0, videoTimeForSubtitle(subtitleOffsetMs, subtitleDrift, c.start));
        const e = Math.max(s + 0.2, videoTimeForSubtitle(subtitleOffsetMs, subtitleDrift, c.end));
        const cue = new window.VTTCue(s, e, c.text);
        cue.snapToLines = false;
        cue.line = 100 - subtitleAppearance.bottom;
        track.addCue(cue);
      });
    } catch (e) {}
  }

  function shiftSubtitleSync(deltaMs) {
    if (remotePresentation) { remoteControl('subtitle-offset', deltaMs); return; }
    if (customSubtitleCues.length === 0) {
      showToast('Önce bir .srt veya .vtt altyazı dosyası yükleyin');
      return;
    }
    subtitleOffsetMs = clampSubtitleOffset(subtitleOffsetMs + deltaMs);
    applySubtitleTiming();
    addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: subtitleOffsetMs });
    showToast(`Altyazı Senkronu: ${subtitleOffsetText(subtitleOffsetMs, false)}`);
  }
  // A typed or line-based shift replaces the timing: any drift line belonged to the old shift.
  function setSubtitleOffset(ms) {
    if (remotePresentation) { remoteControl('subtitle-offset-set', ms); return; }
    if (customSubtitleCues.length === 0) { showToast('Önce bir .srt veya .vtt altyazı dosyası yükleyin'); return; }
    subtitleOffsetMs = clampSubtitleOffset(Math.round(ms)); subtitleDrift = null; subtitleSyncPoint = null;
    applySubtitleTiming();
    addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: subtitleOffsetMs });
    showToast(`Altyazı Senkronu: ${subtitleOffsetText(subtitleOffsetMs, false)}`);
  }
  // "Now this line": the chosen line starts at the video's current time.
  function alignSubtitleCueNow(start) {
    if (remotePresentation) { remoteControl('subtitle-align', start); return; }
    const { video } = findVideoAndPlayer();
    if (!video || customSubtitleCues.length === 0) { showToast('Önce bir .srt veya .vtt altyazı dosyası yükleyin'); return; }
    addDiagnosticLog('INFO', 'SUBTITLE_LINE_ALIGNED');
    setSubtitleOffset(video.currentTime * 1000 - start * 1000);
  }
  function applyTypedSubtitleOffset(input) {
    if (!input) return;
    const ms = parseSubtitleOffsetInput(input.value);
    input.setAttribute('aria-invalid', String(ms === null));
    if (ms === null) { showToast('Kayma anlaşılamadı. Örnek: -41:35, +2.5 veya -2500ms'); return; }
    input.value = '';
    setSubtitleOffset(ms);
  }
  // Lines are shown only in the panel, as text; they never reach a report or a tooltip.
  function renderSubtitleLines(list, query) {
    if (!list) return;
    const { video } = remotePresentation ? { video: null } : findVideoAndPlayer();
    const clock = remotePresentation ? remotePresentation.subtitleClock
      : video ? subtitleClockAt(subtitleOffsetMs, subtitleDrift, video.currentTime) : -1;
    const lines = findSubtitleLines(customSubtitleCues, query, clock);
    setUiMarkup(list, '');
    if (lines.length === 0) {
      const empty = document.createElement('span'); empty.className = 'pvc-sub-lines-empty';
      setUiText(empty, customSubtitleCues.length ? 'Eşleşen satır yok.'
        : remotePresentation?.subtitleLoaded ? 'Satırlar oynatıcı çerçevesinde; listelemek için dosyayı bu panelden yeniden yükleyin.' : 'Önce bir .srt veya .vtt altyazı dosyası yükleyin');
      list.appendChild(empty); return;
    }
    for (const cue of lines) {
      const option = document.createElement('button');
      option.type = 'button'; option.className = 'pvc-sub-line'; option.setAttribute('role', 'option');
      option.setAttribute('data-pvc-cue-start', String(cue.start)); option.setAttribute('data-pvc-i18n-skip', '');
      const time = document.createElement('span'); time.className = 'pvc-sub-line-time'; time.textContent = formatCueTime(cue.start);
      const text = document.createElement('span'); text.className = 'pvc-sub-line-text'; text.textContent = subtitleLineText(cue);
      option.appendChild(time); option.appendChild(text); list.appendChild(option);
    }
  }
  function bindSubtitleLinePicker(search, list) {
    if (!search || !list) return;
    search.addEventListener('input', event => { event.stopPropagation(); renderSubtitleLines(list, search.value); });
    list.addEventListener('click', event => {
      const option = event.target.closest?.('[data-pvc-cue-start]');
      if (!option) return;
      event.stopPropagation(); alignSubtitleCueNow(Number(option.getAttribute('data-pvc-cue-start')));
      search.value = ''; renderSubtitleLines(list, '');
    });
  }
  function bindSubtitleOffsetInput(input, apply) {
    if (!input) return;
    input.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); applyTypedSubtitleOffset(input); } });
    apply?.addEventListener('click', event => { event.stopPropagation(); applyTypedSubtitleOffset(input); });
  }
  // Redraws the line and rebuilds the browser's own track after any timing change.
  function applySubtitleTiming() {
    setUiText(document.getElementById('pvc-sub-offset-badge'), subtitleOffsetText(subtitleOffsetMs, false));
    updateSubtitleDriftControls();
    const { video } = findVideoAndPlayer();
    if (video) { injectNativeTextTrackCues(video); renderCustomSubtitleCue(video); }
  }
  function resetSubtitleTiming() {
    subtitleOffsetMs = 0; subtitleDrift = null; subtitleSyncPoint = null;
  }
  // First press: "the subtitle is right now". Second press, after fixing it with − / +: the drift line.
  function markSubtitleSyncPoint() {
    if (remotePresentation) { remoteControl('subtitle-drift', 'mark'); return; }
    const { video } = findVideoAndPlayer();
    if (customSubtitleCues.length === 0 || !video) { showToast('Önce bir .srt veya .vtt altyazı dosyası yükleyin'); return; }
    const point = { time: video.currentTime, offset: subtitleOffsetAt(subtitleOffsetMs, subtitleDrift, video.currentTime) };
    if (!subtitleSyncPoint) {
      subtitleSyncPoint = point; addDiagnosticLog('INFO', 'SUBTITLE_SYNC_POINT_MARKED');
      showToast('1. nokta kaydedildi. Altyazı kayınca − / + ile düzeltip 2. noktayı kaydedin.');
      applySubtitleTiming(); return;
    }
    const result = subtitleDriftFrom(subtitleSyncPoint, point);
    if (result.error === 'too-close') { showToast('2. nokta 1. noktadan en az 1 dakika uzakta olmalı.'); return; }
    subtitleSyncPoint = null;
    if (result.error) {
      showToast(result.error === 'no-change' ? 'İki noktada kayma aynı; zamanla kayma yok.' : 'Kayma çok hızlı; dosya bu videoya ait olmayabilir.');
    } else {
      subtitleDrift = { rate: result.rate, anchor: result.anchor }; subtitleOffsetMs = result.base;
      addDiagnosticLog('INFO', 'SUBTITLE_DRIFT_SET', { driftMsPerMinute: result.rate * 60 });
      showToast(`Kayma düzeltmesi açık: her 10 dakikada ${subtitleDriftAmount(result.rate)} sn`);
    }
    applySubtitleTiming();
  }
  // 'cancel' drops a waiting first point; 'clear' removes the correction and keeps the line where it is now.
  function clearSubtitleDrift(action) {
    if (remotePresentation) { remoteControl('subtitle-drift', action); return; }
    if (action === 'clear' && subtitleDrift) {
      const { video } = findVideoAndPlayer();
      subtitleOffsetMs = Math.round(subtitleOffsetAt(subtitleOffsetMs, subtitleDrift, video ? video.currentTime : subtitleDrift.anchor));
      subtitleDrift = null; addDiagnosticLog('INFO', 'SUBTITLE_DRIFT_CLEARED');
    }
    subtitleSyncPoint = null;
    applySubtitleTiming();
  }
  function updateSubtitleDriftControls() {
    const status = document.getElementById('pvc-sub-drift-status');
    if (!status) return;
    const rate = subtitleDrift ? subtitleDrift.rate : 0, waiting = !!subtitleSyncPoint;
    setUiText(status, rate ? `Düzeltme açık: her 10 dakikada ${subtitleDriftAmount(rate)} sn`
      : waiting ? `1. nokta ${formatCueDelay(subtitleSyncPoint.time)} anında kaydedildi. Altyazı kayınca − / + ile düzeltip 2. noktayı kaydedin.`
        : 'Altyazı zamanla kayıyorsa: doğruyken 1. noktayı kaydedin, kayınca − / + ile düzeltip 2. noktayı kaydedin.');
    const mark = document.getElementById('pvc-sub-drift-mark');
    setUiText(mark, waiting ? '2. noktayı kaydet' : '1. noktayı kaydet');
    const cancel = document.getElementById('pvc-sub-drift-cancel');
    setUiText(cancel, rate && !waiting ? 'Düzeltmeyi kaldır' : 'Vazgeç');
    cancel.hidden = !rate && !waiting;
    cancel.setAttribute('data-pvc-drift-action', waiting ? 'cancel' : 'clear');
    scheduleToolbarSync();
  }

  // =========================================================================
  // ⚡ HIZ, %300 SES GÜÇLENDİRİCİ VE KAZANÇ (GAIN) RENK MOTORU (MADDE 8)
  // =========================================================================
  let targetEnforcedPlaybackRate = 1.0;
  const trtRateGuards = new WeakMap();

  function armTrtRateGuard(video, rate, player) {
    let state = trtRateGuards.get(video);
    if (!state) {
      state = { rate, player, attempts: 0, timer: null, active: false, mode: 'event', lastLog: -Infinity };
      trtRateGuards.set(video, state);
      state.release = () => {
        state.active = false;
        clearTimeout(state.timer);
        state.timer = null;
        const own = Object.getOwnPropertyDescriptor(video, 'playbackRate');
        if (state.get && own?.get === state.get && own?.set === state.set) delete video.playbackRate;
        state.get = null; state.set = null; state.mode = 'off';
      };
      const correctRate = () => {
        if (!state.active || state.timer !== null || video.isConnected === false || video.ended
            || video.readyState < 2 || Math.abs(video.playbackRate - state.rate) < 0.01
            || video.playbackRate !== 1) return;
        state.timer = setTimeout(() => {
          state.timer = null;
          if (!state.active || video.isConnected === false || video.ended || video.readyState < 2
              || video.playbackRate !== 1 || Math.abs(state.rate - 1) < 0.01) return;
          state.attempts++;
          try {
            const shaka = findLibraryPlayer(video, 'shaka', state.player);
            if (typeof shaka?.trickPlay === 'function') shaka.trickPlay(state.rate, false);
            video.playbackRate = state.rate;
            if (performance.now() - state.lastLog >= 5000) {
              state.lastLog = performance.now();
              addDiagnosticLog('INFO', 'TRT_RATE_REAPPLIED', { rate: state.rate });
            }
          } catch (_) { state.release(); addDiagnosticLog('WARN', 'SPEED_FAILED'); }
        }, state.attempts < 5 ? 200 : 1000);
      };
      video.addEventListener('ratechange', correctRate);
      video.addEventListener('playing', correctRate);
      video.addEventListener('emptied', state.release);
      video.addEventListener('ended', state.release);
    }
    clearTimeout(state.timer);
    Object.assign(state, { rate, player, attempts: 0, timer: null, active: rate !== 1 });
    if (rate === 1) { state.release(); return; }
    if (state.get) return;
    // Yalnızca bu elementteki otomatik 1x yazımını yönlendir. Başka bir own accessor ezilmez.
    if (!Object.getOwnPropertyDescriptor(video, 'playbackRate')) {
      let prototype = Object.getPrototypeOf(video), descriptor;
      while (prototype && !descriptor) {
        descriptor = Object.getOwnPropertyDescriptor(prototype, 'playbackRate');
        prototype = Object.getPrototypeOf(prototype);
      }
      if (descriptor?.get && descriptor?.set) {
        state.get = () => descriptor.get.call(video);
        state.set = value => {
          const redirect = state.active && Number(value) === 1 && state.rate !== 1
            && video.isConnected !== false && !video.ended && video.readyState >= 2;
          descriptor.set.call(video, redirect ? state.rate : value);
          if (redirect && performance.now() - state.lastLog >= 5000) {
            state.lastLog = performance.now();
            addDiagnosticLog('INFO', 'TRT_RATE_INTERCEPTED', { rate: state.rate });
          }
        };
        try {
          Object.defineProperty(video, 'playbackRate', { configurable: true, enumerable: descriptor.enumerable,
            get: state.get, set: state.set });
          state.mode = 'element';
        } catch (_) { state.get = null; state.set = null; state.mode = 'event'; }
      }
    }
    if (state.mode === 'off') state.mode = 'event';
  }

  function setSpeed(rate) {
    if (remotePresentation) { remoteControl('speed', Math.max(0.25, Math.min(3, rate))); return true; }
    const { video, player } = findVideoAndPlayer();
    if (!video) {
      showToast('Video elementi bulunamadı');
      return false;
    }

    try {
      const validRate = Math.min(3.0, Math.max(0.25, parseFloat(rate.toFixed(2))));
      targetEnforcedPlaybackRate = validRate;
      addDiagnosticLog('INFO', 'SPEED_REQUESTED', { rate: validRate });
      if (currentActiveAdapterName === 'TrtAdapter' || /(^|\.)(trt1\.com\.tr|trtizle\.com|trt\.com\.tr)$/.test(HOSTNAME)) {
        armTrtRateGuard(video, validRate, player);
      }
      video.playbackRate = validRate;
      video.defaultPlaybackRate = validRate;
      const shaka = findLibraryPlayer(video, 'shaka', player);
      if (shaka && typeof shaka.trickPlay === 'function') {
        try { shaka.trickPlay(validRate, false); } catch (_) {}
      }
      
      if (player && typeof player.playbackRate === 'function') {
        try { player.playbackRate(validRate); } catch (e) {}
      } else if (player && typeof player.setPlaybackRate === 'function') {
        try { player.setPlaybackRate(validRate); } catch (e) {}
      }

      if (HOSTNAME.includes('kick.com')) {
        KickAdapter.syncKickPlayerSpeed(validRate);
      } else if (HOSTNAME.includes('trt') || currentActiveAdapterName === 'TrtAdapter') {
        TrtAdapter.syncTrtUiSpeed(validRate);
      }

      const slider = document.getElementById('pvc-speed-slider');
      const hdrBadge = document.getElementById('pvc-hdr-speed-badge');
      if (slider) slider.value = validRate.toString();
      if (hdrBadge) {
        setUiText(hdrBadge, `${validRate}x`);
        setUiAttribute(hdrBadge, 'title', trtRateGuards.get(video)?.active
          ? 'TRT hız kilidi açık. Panelden 1x seçerek veya hız çubuğuna çift tıklayarak kapatın.' : 'Oynatma hızı');
      }

      updateCollapsedSummaryBar();
      showToast(`Hız: ${validRate}x`);
      return true;
    } catch (err) {
      addDiagnosticLog('WARN', 'SPEED_FAILED');
      return false;
    }
  }

  // AUDIO SOURCE LIFETIME: the AudioContext can retain connected media even behind a WeakMap.
  const audioSourceVideoRefs = new Set();
  const audioVideoRefLookup = new WeakMap();
  const audioRootObservers = new WeakMap();
  const audioGraphs = new WeakMap(), audioResumeTasks = new WeakMap();
  const audioContextFinalizer = new FinalizationRegistry(ctx => {
    // Suspend/disconnect happens immediately on removal. Close only after the media
    // is unreachable, so a temporarily detached element can still be reinserted.
    if (ctx.state !== 'closed') ctx.close().catch(() => {});
  });
  let activeAudioSource = null, activeAudioVideoRef = null, activeAudioRoutingMode = null;
  function disconnectSharedAudioOutput() {
    for (const node of [audioGainNodeInstance, audioSplitterNodeInstance, audioMergerNodeInstance]) {
      try { node?.disconnect(); } catch (_) {}
    }
  }
  function isAudioVideoConnected(video) {
    if (!video || video.isConnected === false) return false;
    const doc = video.ownerDocument, view = doc?.defaultView;
    if (doc && !view) return false;
    try {
      if (view && view !== window && (view.closed || (view.parent !== view && !view.frameElement?.isConnected))) return false;
    } catch (_) { return false; }
    return true;
  }
  function releaseDetachedAudioSources() {
    for (const ref of audioSourceVideoRefs) {
      const video = ref.deref();
      if (!video) { audioSourceVideoRefs.delete(ref); continue; }
      if (isAudioVideoConnected(video)) continue;
      const source = audioSourceElementMap.get(video);
      try { source?.disconnect(); } catch (_) {}
      if (source && source === activeAudioSource) {
        activeAudioSource = null; activeAudioVideoRef = null; activeAudioRoutingMode = null; disconnectSharedAudioOutput();
      }
      const ctx = source?.context;
      if (ctx && ctx.state !== 'closed') {
        // Suspended contexts release native processing roots while preserving reinsertion.
        // A separate context per media owner avoids pausing another player's sound.
        ctx.suspend().then(() => {
          if (isAudioVideoConnected(ref.deref())) resumeOwnedAudioContext(ctx);
        }).catch(() => {});
      }
      if (ctx && ctx === audioContextInstance && !activeAudioSource) {
        audioContextInstance = null; audioGainNodeInstance = null;
        audioSplitterNodeInstance = null; audioMergerNodeInstance = null;
      }
      audioSourceVideoRefs.delete(ref);
      // Keep the weak binding: a reinserted element cannot be bound a second time.
    }
  }
  function observeAudioRootMutations(records) {
    if (records.some(record => record.removedNodes.length > 0)) releaseDetachedAudioSources();
  }
  function trackAudioSourceVideo(video) {
    let ref = audioVideoRefLookup.get(video);
    if (!ref) { ref = new WeakRef(video); audioVideoRefLookup.set(video, ref); }
    audioSourceVideoRefs.add(ref);
    const root = video.getRootNode?.();
    if (root && (root.host || (root.nodeType === 9 && root !== document)) && typeof MutationObserver === 'function' && !audioRootObservers.has(root)) {
      const observer = new MutationObserver(observeAudioRootMutations);
      observer.observe(root, { childList: true, subtree: true }); audioRootObservers.set(root, observer);
    }
  }
  function restorePreviousAudioSource(nextVideo) {
    if (!activeAudioSource || activeAudioVideoRef?.deref() === nextVideo) return;
    const previous = activeAudioVideoRef?.deref(), source = activeAudioSource;
    activeAudioSource = null; activeAudioVideoRef = null; activeAudioRoutingMode = null;
    try {
      source.disconnect();
      // Another still-present player keeps its native stereo/volume, without the shared boost.
      if (isAudioVideoConnected(previous)) source.connect(source.context.destination);
    } catch (_) {}
    disconnectSharedAudioOutput();
  }
  function resumeOwnedAudioContext(ctx) {
    if (ctx.state !== 'suspended' || audioResumeTasks.has(ctx)) return;
    const task = ctx.resume().catch(() => {}).finally(() => audioResumeTasks.delete(ctx));
    audioResumeTasks.set(ctx, task);
  }
  // END AUDIO SOURCE LIFETIME

  function initAudioGraphForVideo(video) {
    if (!video) return null;
    releaseDetachedAudioSources();
    restorePreviousAudioSource(video);
    if (detectDrmStatus(video).isDrm) {
      addDiagnosticLog('INFO', 'WEB_AUDIO_DRM_SKIPPED');
      return null;
    }
    // Native stereo volume needs no irreversible MediaElementAudioSource connection.
    // Firefox can ignore rate changes for an audio-less video routed through Web Audio
    // (Mozilla bug 1942609). Use capability evidence, never a browser/version cutoff.
    if (video.readyState < 1 || (video.readyState >= 1 && video.mozHasAudio === false)) return null;
    if (currentAudioVolumePercent <= 100 && currentAudioMode === 'stereo' && !audioSourceElementMap.has(video)) return null;
    try {
      let source = audioSourceElementMap.get(video);
      let ctx = source?.context;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
        try {
          source = ctx.createMediaElementSource(video);
          audioSourceElementMap.set(video, source);
          audioContextFinalizer.register(video, ctx);
        } catch (e) {
          ctx.close?.().catch(() => {});
          return null;
        }
      }
      resumeOwnedAudioContext(ctx);
      trackAudioSourceVideo(video);
      let graph = audioGraphs.get(ctx);
      if (!graph) {
        graph = { gain: ctx.createGain(), splitter: null, merger: null, requestedGain: null }; audioGraphs.set(ctx, graph);
      }
      audioContextInstance = ctx; audioGainNodeInstance = graph.gain;
      const requestedGain = currentAudioVolumePercent > 100 ? currentAudioVolumePercent / 100 : 1;
      // AudioParam.value can lag behind scheduled events by a rendering quantum.
      if (graph.requestedGain !== requestedGain) {
        audioGainNodeInstance.gain.setValueAtTime(requestedGain, audioContextInstance.currentTime); graph.requestedGain = requestedGain;
      }
      if (currentAudioMode === 'mono' && !graph.splitter) {
        graph.splitter = ctx.createChannelSplitter(2); graph.merger = ctx.createChannelMerger(2);
      }
      audioSplitterNodeInstance = graph.splitter; audioMergerNodeInstance = graph.merger;

      applyAudioGraphRouting(source);
      return { ctx: audioContextInstance, gainNode: audioGainNodeInstance };
    } catch (err) {
      return null;
    }
  }

  function applyAudioGraphRouting(sourceNode) {
    if (!audioContextInstance || !audioGainNodeInstance) return;
    const { video } = findVideoAndPlayer();
    if (video && detectDrmStatus(video).isDrm) return;
    const source = sourceNode || (video ? audioSourceElementMap.get(video) : null);
    if (!source) return;
    if (source === activeAudioSource && activeAudioVideoRef?.deref() === video && activeAudioRoutingMode === currentAudioMode) return;

    try {
      restorePreviousAudioSource(video);
      source.disconnect();
      audioGainNodeInstance.disconnect();
      if (audioSplitterNodeInstance) audioSplitterNodeInstance.disconnect();
      if (audioMergerNodeInstance) audioMergerNodeInstance.disconnect();

      if (currentAudioMode === 'mono' && audioSplitterNodeInstance && audioMergerNodeInstance) {
        source.connect(audioSplitterNodeInstance);
        audioSplitterNodeInstance.connect(audioMergerNodeInstance, 0, 0);
        audioSplitterNodeInstance.connect(audioMergerNodeInstance, 0, 1);
        audioSplitterNodeInstance.connect(audioMergerNodeInstance, 1, 0);
        audioSplitterNodeInstance.connect(audioMergerNodeInstance, 1, 1);
        audioMergerNodeInstance.connect(audioGainNodeInstance);
      } else {
        source.connect(audioGainNodeInstance);
      }

      audioGainNodeInstance.connect(audioContextInstance.destination);
      activeAudioSource = source; activeAudioVideoRef = new WeakRef(video); activeAudioRoutingMode = currentAudioMode;
    } catch (e) {}
  }

  function updateVolumeSliderVisualGain(slider, percent) {
    if (!slider) return;
    slider.classList.remove('pvc-gain-normal', 'pvc-gain-warm', 'pvc-gain-hot');
    const ratio = Math.min(100, Math.max(0, (percent / 300) * 100));

    let activeColor = 'var(--pvc-accent-ink, #92bfd5)';
    if (percent > 200) {
      slider.classList.add('pvc-gain-hot');
      activeColor = 'var(--pvc-danger, #f43f5e)';
    } else if (percent > 100) {
      slider.classList.add('pvc-gain-warm');
      activeColor = 'var(--pvc-warning, #f59e0b)';
    } else {
      slider.classList.add('pvc-gain-normal');
      activeColor = 'var(--pvc-accent-ink, #92bfd5)';
    }

    slider.style.setProperty(
      'background',
      `linear-gradient(90deg, ${activeColor} 0%, ${activeColor} ${ratio}%, color-mix(in srgb, var(--pvc-text) 18%, transparent) ${ratio}%, color-mix(in srgb, var(--pvc-text) 18%, transparent) 100%)`,
      'important'
    );
  }

  let isInternalVolumeUpdating = false;

  function renderVolumeHud(percent) {
    const slider = document.getElementById('pvc-volume-slider');
    const hdrBadge = document.getElementById('pvc-hdr-volume-badge');
    if (slider) {
      slider.value = percent.toString();
      updateVolumeSliderVisualGain(slider, percent);
    }
    if (hdrBadge) {
      setUiText(hdrBadge, `%${percent}`);
      hdrBadge.style.color = percent > 200 ? 'var(--pvc-danger, #f43f5e)' : (percent > 100 ? 'var(--pvc-warning, #fbbf24)' : 'var(--pvc-accent-ink, #92bfd5)');
    }
    updateCollapsedSummaryBar();
  }
  // The panel shows the media's real level, so a first touch cannot jump the volume. A change the
  // panel did not make (the site's own control, its autoplay mute) replaces the panel's value.
  function adoptMediaVolume(video) {
    if (!video || isInternalVolumeUpdating || remotePresentation || adLifecycle.isActive(video)) return;
    const actual = video.muted ? 0 : Math.round(video.volume * 100);
    if (actual === Math.min(100, currentAudioVolumePercent)) return;
    currentAudioVolumePercent = actual;
    if (audioSourceElementMap.has(video)) initAudioGraphForVideo(video);
    renderVolumeHud(actual);
    if (remoteSourceSession) publishRemoteSourceState();
  }

  function setAudioVolume(percent) {
    if (remotePresentation) { remoteControl('volume', Math.max(0, Math.min(300, percent))); return; }
    if (isInternalVolumeUpdating) return;
    isInternalVolumeUpdating = true;
    try {
      const { video } = findVideoAndPlayer();
      const isDrm = video ? detectDrmStatus(video).isDrm : false;
      const validPercent = Math.max(0, Math.min(300, Math.round(percent)));
      currentAudioVolumePercent = validPercent;
      addDiagnosticLog('INFO', 'VOLUME_REQUESTED', { percent: validPercent });

      if (video) {
        if (validPercent === 0) {
          video.muted = true;
          video.volume = 0;
        } else {
          video.muted = false;
          video.volume = Math.min(1.0, validPercent / 100);
        }
      }

      if (HOSTNAME.includes('kick.com')) {
        KickAdapter.syncKickPlayerVolume(validPercent);
      } else if (HOSTNAME.includes('trt') || currentActiveAdapterName === 'TrtAdapter') {
        TrtAdapter.syncTrtUiVolume(validPercent);
      }

      if (video && !isDrm) {
        initAudioGraphForVideo(video);
      }

      renderVolumeHud(validPercent);

      let boostMsg = '';
      if (isDrm && validPercent > 100) {
        boostMsg = ' (DRM: Yerel %100 Limiti)';
      } else if (validPercent > 100) {
        boostMsg = ` (+${validPercent - 100}% Booster)`;
      }
      showToast(`Ses: %${validPercent}${boostMsg}`);
    } finally {
      isInternalVolumeUpdating = false;
    }
  }

  // Play/pause for both layouts; returns whether the video is now paused (null when there is nothing to toggle
  // here, e.g. the request went to an embedded player frame).
  function togglePlayback() {
    if (remotePresentation) { remoteControl('play'); return null; }
    const { video } = findVideoAndPlayer();
    if (!video) return null;
    if (video.paused) { video.play().catch(() => {}); return false; }
    video.pause(); return true;
  }

  function setAudioMode(mode) {
    if (remotePresentation) { remoteControl('audio', mode); return; }
    if (mode !== 'stereo' && mode !== 'mono') return;
    currentAudioMode = mode;
    addDiagnosticLog('INFO', 'AUDIO_MODE_CHANGED', { mono: mode === 'mono' ? 1 : 0 });
    const { video } = findVideoAndPlayer();
    if (video) {
      initAudioGraphForVideo(video);
    }

    syncAudioModeUi(mode);

    updateCollapsedSummaryBar();
    showToast(`Ses Modu: ${mode === 'mono' ? 'Mono (Birleşik Kanal)' : 'Stereo (Çift Kanal)'}`);
  }

  function seekBy(seconds) {
    if (remotePresentation) { remoteControl('seek', seconds); return true; }
    const { video, player } = findVideoAndPlayer();
    if (!video) return false;
    addDiagnosticLog('INFO', 'SEEK_REQUESTED', { delta: seconds });

    try {
      const current = (player && typeof player.currentTime === 'function') ? player.currentTime() : (video.currentTime || 0);
      const target = Math.max(0, current + seconds);

      if (player && typeof player.currentTime === 'function') {
        player.currentTime(target);
      } else {
        video.currentTime = target;
      }

      showToast(seconds > 0 ? `+${seconds}s İleri` : `${seconds}s Geri`);
      return true;
    } catch (err) {
      return false;
    }
  }

  // =========================================================================
  // ⌨️ İZOLE KLAVYE KISAYOLLARI MOTORU (STATELESS KEYBINDINGS - MADDE 1)
  // =========================================================================
  function isEditableTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    if (el.getAttribute && (el.getAttribute('contenteditable') === 'true' || el.getAttribute('role') === 'textbox')) return true;
    return false;
  }

  function requestQuality(chosen, video, player) {
    const binding = qualityChoiceBindings.get(chosen);
    if (!binding || binding.video !== video || binding.player !== player || binding.generation !== qualityControlState.generation
        || binding.source !== getQualitySourceKey(video, player) || binding.epoch !== (qualityMediaEpochs.get(video) || 0)) {
      showToast('Kalite listesi değişti; yeniden seçin.');
      return false;
    }
    const adapter = getActiveAdapter(video, player);
    const liveChoice = discoverStreamQualities({ video, player }).find(item => item.id === chosen.id);
    if (!liveChoice || (chosen.raw && liveChoice.raw !== chosen.raw && chosen.qualityApi !== 'ivs')) {
      showToast('Kalite listesi değişti; yeniden seçin.');
      return false;
    }
    chosen = liveChoice;
    clearTimeout(pendingTimeoutTimer); pendingQualityLabel = ''; pendingQualityHeight = 0;
    addDiagnosticLog('INFO', 'QUALITY_REQUESTED', { height: chosen.height });
    qualityControlState.request = { video, id: chosen.id, height: chosen.height || 0, choice: chosen,
      qualityApi: chosen.qualityApi || '', status: 'pending', started: performance.now(), decodedMatch: false, renditionMatch: null };
    let accepted = false;
    try { accepted = (chosen.qualityApi === 'native-menu' ? applyNativeQualityMenu(chosen, video)
      : adapter.applyQuality(chosen, video, player)) === true; } catch (_) {}
    if (!accepted) {
      qualityControlState.request.status = 'rejected';
      activeForcedQualityId = ''; activeForcedQualityLabel = '';
      addDiagnosticLog('WARN', 'QUALITY_REJECTED');
      showToast('Bu oynatıcıda kalite seçimi uygulanamadı.');
      updateQualityStatusText(video);
      return false;
    }
    activeForcedQualityId = chosen.id;
    activeForcedQualityLabel = chosen.label;
    pendingQualityLabel = chosen.label;
    pendingQualityHeight = chosen.height || 0;
    clearTimeout(pendingTimeoutTimer);
    const request = qualityControlState.request;
    pendingTimeoutTimer = setTimeout(() => {
      if (qualityControlState.request !== request) return;
      updateQualityVerification(video, findVideoAndPlayer().player, true);
    }, 12000);
    updateQualityVerification(video, player);
    return true;
  }

  function updateQualityVerification(video, player, expired = false) {
    if (!qualityContextMatches(video, player)) return;
    const request = qualityControlState.request;
    if (!request || request.status === 'rejected') { updateQualityStatusText(video); return; }
    const chosen = request.choice;
    let rendition = null;
    try {
      if (chosen.qualityApi === 'native-menu') {
        const handle = nativeQualityHandles.get(chosen), node = handle?.node;
        rendition = node ? node.getAttribute('aria-checked') === 'true' || node.getAttribute('aria-selected') === 'true'
          || !!(handle.selectionClass && node.classList.contains(handle.selectionClass)) : null;
      } else if (chosen.id.startsWith('hls_')) {
        const hls = findLibraryPlayer(video, 'hls', player);
        if (hls) rendition = hls.currentLevel === chosen.index && (!chosen.raw || hls.levels[chosen.index] === chosen.raw);
      } else if (chosen.qualityApi === 'ivs') {
        const ivs = KickAdapter.findIvsPlayer(video);
        if (ivs?.getQuality) rendition = ivsQualityKey(ivs.getQuality()) === ivsQualityKey(chosen.raw);
      } else if (chosen.id.startsWith('shaka_')) {
        const shaka = findLibraryPlayer(video, 'shaka', player);
        if (shaka) rendition = shaka.getVariantTracks().some(track => track.id === chosen.trackId && track.active
          && (!(chosen.height > 0) || track.height === chosen.height));
      } else if (chosen.id.startsWith('vjs_')) {
        const vjs = findVideoJsPlayer(video, player);
        if (chosen.qualityApi === 'vjs-resolution-switcher') {
          rendition = vjs?.currentResolution?.()?.label === chosen.sourceLabel;
        } else if (chosen.qualityApi !== 'vhs-representations') {
          const levels = vjs?.qualityLevels?.();
          if (Number.isInteger(levels?.selectedIndex) && levels.selectedIndex >= 0) rendition = levels.selectedIndex === chosen.index
            && (!chosen.raw || levels[chosen.index] === chosen.raw);
        } else {
          const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
          const selected = vhs?.playlists?.media?.();
          if (selected?.id != null && chosen.representationId != null) rendition = selected.id === chosen.representationId;
        }
      }
    } catch (_) {}
    request.renditionMatch = rendition;
    if (rendition === true && chosen.id.startsWith('vjs_') && !request.bufferRefreshAttempted
        && video.videoHeight !== request.height && performance.now() - request.started >= 250) {
      request.bufferRefreshAttempted = refreshVideoJsBufferedQuality(video, findVideoJsPlayer(video, player), chosen);
    }
    request.decodedMatch = request.height > 0 && video.readyState >= 2 && video.videoHeight === request.height;
    request.status = request.decodedMatch ? rendition === true ? 'confirmed' : 'decoded-match'
      : expired || performance.now() - request.started >= 12000 ? 'timed-out'
      : rendition === true ? 'rendition-confirmed' : 'pending';
    if (request.status === 'confirmed' || request.status === 'decoded-match' || request.status === 'timed-out') {
      pendingQualityLabel = ''; pendingQualityHeight = 0; clearTimeout(pendingTimeoutTimer);
    }
    updateQualityStatusText(video);
  }
  function updateQualityStatusText(video) {
    const status = document.getElementById('pvc-quality-status');
    if (!status) return;
    const request = qualityControlState.request;
    const labels = { pending: 'Bekleniyor', confirmed: 'Doğrulandı', 'decoded-match': 'Görüntü eşleşti',
      'rendition-confirmed': 'Oynatıcı seçti; görüntü bekleniyor', 'timed-out': 'Doğrulanamadı', rejected: 'Reddedildi' };
    setUiTipStop(status, request ? qualityChipTip(null, request.status) : null);
    if (!request) { setUiText(status, 'Kalite isteği yok.'); return; }
    const observed = video?.videoHeight > 0 ? `${video.videoHeight}p` : '—';
    setUiText(status, `İstenen ${request.height ? request.height + 'p' : '—'} · oynatılan ${observed} · ${labels[request.status]}`);
  }

  function cycleNextQuality() {
    if (remotePresentation) {
      const index = remotePresentation.requestedIndex;
      if (remotePresentation.qualities.length) remoteControl('quality', (index + 1) % remotePresentation.qualities.length);
      return;
    }
    const qualities = discoverStreamQualities();
    if (!qualities || qualities.length === 0) return;

    let currentIdx = qualities.findIndex(q => q.id === activeForcedQualityId || q.label === activeForcedQualityLabel);
    const nextIdx = (currentIdx + 1) % qualities.length;
    const chosen = qualities[nextIdx];

    const { video, player } = findVideoAndPlayer();
    requestQuality(chosen, video, player);
    renderDynamicQualityButtons();
  }

  window.addEventListener('keydown', (e) => {
    const activeEl = document.activeElement || (document.activeElement && document.activeElement.shadowRoot && document.activeElement.shadowRoot.activeElement);
    if (isEditableTarget(e.target) || isEditableTarget(activeEl)) return;
    // This capture listener runs before an open FilmDeck dialog can keep its keys to itself.
    if (e.target?.closest?.(UI_DIALOG_SELECTOR) || activeEl?.closest?.(UI_DIALOG_SELECTOR)) return;

    // Ctrl + Shift + S -> HUD Gizle / Göster (Kısayollar kapalı olsa dahi çalışır)
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyS') {
      e.preventDefault();
      e.stopPropagation();
      togglePvcPopup();
      return;
    }

    if (!hotkeysEnabled) return;

    const { video } = remotePresentation ? { video: { playbackRate: remotePresentation.rate } } : findVideoAndPlayer();
    if (!video) return;

    // Shift + ArrowUp / ArrowDown -> %10 Ses Kontrolü (%0 - %300)
    if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.key === 'ArrowUp' ? 10 : -10;
      setAudioVolume(currentAudioVolumePercent + delta);
      return;
    }

    // Alt + Q -> Kalite Değiştir
    if (e.altKey && !e.ctrlKey && e.code === 'KeyQ') {
      e.preventDefault();
      e.stopPropagation();
      cycleNextQuality();
      return;
    }

    // Alt + P -> Resim İçinde Resim (PiP)
    if (e.altKey && !e.ctrlKey && e.code === 'KeyP') {
      e.preventDefault();
      e.stopPropagation();
      togglePictureInPicture();
      return;
    }

    if (e.ctrlKey || e.altKey || e.metaKey) return;

    // [ veya ] -> Oynatma Hızı -0.25x / +0.25x
    if (e.key === '[' || e.key === ']') {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.key === ']' ? 0.25 : -0.25;
      setSpeed((video.playbackRate || targetEnforcedPlaybackRate || 1.0) + delta);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      e.stopPropagation();
      setSpeed(1.0);
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      e.stopPropagation();
      setAudioMode(currentAudioMode === 'stereo' ? 'mono' : 'stereo');
    }
  }, { capture: true });

  function renderDynamicQualityButtons() {
    if (remotePresentation) { updatePuhuSourceRetryButton(null); renderRemoteQualities(); return; }
    const container = document.getElementById('pvc-dynamic-quality-container');
    if (!container) return;

    const selection = findVideoAndPlayer();
    updatePuhuSourceRetryButton(selection);
    const qualities = discoverStreamQualities(selection);
    updateQualityVerification(selection.video, selection.player);
    const countBadge = document.getElementById('pvc-quality-count-badge');
    if (countBadge) {
      setUiText(countBadge, `${qualities.length} seviye`);
    }

    const request = qualityControlState.request;
    const signature = JSON.stringify([qualityControlState.generation, uiLanguage,
      qualities.map(item => [item.id, item.label, item.height, item.sourceLabel, item.representationId]), qualityControlState.playlistMapping]);
    const sameRaw = container.__nokQualities?.every((item, i) => item.raw === qualities[i]?.raw);
    if (container.__nokQualitySignature === signature && sameRaw) { updateQualityButtonStates(container); return; }
    const focusedId = container.contains(document.activeElement) ? document.activeElement.__nokQualityId : null;
    container.__nokQualitySignature = signature; container.__nokQualities = qualities;
    setUiMarkup(container, '');
    if (qualities.some(q => q.qualityApi === 'native-menu')) {
      const note = document.createElement('span'); note.className = 'pvc-quality-inventory-note';
      setUiText(note, 'Kaynak menüsü ve oynatıcı seviyeleri birlikte listelenir; tüm kaynakların bulunduğu doğrulanmadı.');
      container.appendChild(note);
    }
    if (currentActiveAdapterName === 'HlsJsAdapter' || qualities.some(q => q.id.startsWith('hls_'))) {
      const note = document.createElement('span');
      note.className = 'pvc-quality-inventory-note';
      setUiText(note, qualities.length === 1
        ? 'Oynatıcı 1 seviye bildiriyor; kaynakta başka kalite olup olmadığı doğrulanmadı.'
        : 'Oynatıcının bildirdiği seviyeler. “Oynatılan” etiketi anlık görüntü ölçümüdür.');
      container.appendChild(note);
    }
    if (qualityControlState.playlistMapping === 'shared-playlist') {
      const note = document.createElement('span'); note.className = 'pvc-quality-inventory-note';
      setUiText(note, 'Farklı kalite etiketleri aynı oynatma listesine bağlı. Gerçek görüntü kalitesi etiketlerden farklı olabilir.'); container.appendChild(note);
    }
    if (qualities.length === 0) {
      const message = document.createElement('span'); message.className = 'pvc-quality-inventory-note';
      setUiText(message, 'Bu oynatıcıda kullanılabilir kalite kontrolü bulunamadı.');
      container.appendChild(message);
    }

    qualities.forEach(q => {
      const btn = document.createElement('button');
      btn.__nokQualityId = q.id;
      const requested = request?.id === q.id;
      const confirmed = requested && ['confirmed', 'decoded-match'].includes(request.status);
      btn.className = `pvc-quality-chip-btn ${confirmed ? 'pvc-active' : requested ? 'pvc-requested' : ''}`;
      btn.setAttribute('aria-pressed', String(confirmed));
      setUiText(btn, String(q.label).replace(/\s*\(.*\)\s*$/, '') || q.label);
      btn.__nokTipBase = q.resolutionSource === 'observed-video'
        ? 'Çözünürlük akışta belirtilmemiş; değer oynatılan videodan ölçüldü. Başka bir kalite seçeneği anlamına gelmez.'
        : q.bitrate > 0 ? `${(q.bitrate / 1000000).toFixed(1)} Mb/sn` : null;
      setUiTip(btn, qualityChipTip(btn.__nokTipBase, requested ? request.status : null));

      btn.onclick = (e) => {
        e.stopPropagation();
        const { video, player } = findVideoAndPlayer();
        requestQuality(q, video, player);
        renderDynamicQualityButtons();
        updateRealtimeResolutionBadge();
      };

      container.appendChild(btn);
      if (focusedId === q.id) btn.focus();
    });
  }

  function updateQualityButtonStates(container) {
    const request = qualityControlState.request;
    for (const button of container.querySelectorAll('button')) {
      const requested = request?.id === button.__nokQualityId;
      const confirmed = requested && ['confirmed', 'decoded-match'].includes(request.status);
      button.classList.toggle('pvc-active', confirmed);
      button.classList.toggle('pvc-requested', requested && !confirmed);
      button.setAttribute('aria-pressed', String(confirmed));
      setUiTip(button, qualityChipTip(button.__nokTipBase, requested ? request.status : null));
    }
  }

  let puhuSourceRetryInFlight = false;
  function canRetryPuhuSource(video, player) {
    return !remotePresentation && /(^|\.)puhutv\.com$/.test(HOSTNAME) && !!video && video.isConnected !== false
      && video.readyState > 0 && !detectDrmStatus(video).isDrm && !!player && findVideoJsPlayer(video, player) === player;
  }
  function updatePuhuSourceRetryButton(selection) {
    const button = document.getElementById('pvc-puhu-retry-source-btn');
    if (!button) return;
    const player = selection?.video && findVideoJsPlayer(selection.video, selection.player);
    button.hidden = !canRetryPuhuSource(selection?.video, player);
    button.disabled = puhuSourceRetryInFlight;
    button.setAttribute('aria-busy', String(puhuSourceRetryInFlight));
  }
  async function retryPuhuSource(event) {
    event.stopPropagation();
    const selection = findVideoAndPlayer();
    const player = findVideoJsPlayer(selection.video, selection.player);
    if (puhuSourceRetryInFlight || !canRetryPuhuSource(selection.video, player)) return false;
    puhuSourceRetryInFlight = true; updatePuhuSourceRetryButton(selection);
    try { await switchToPuhuMncdnDirectly(selection.video, player); return true; }
    finally { puhuSourceRetryInFlight = false; updatePuhuSourceRetryButton(findVideoAndPlayer()); }
  }

  async function switchToPuhuMncdnDirectly(video, player) {
    if (!canRetryPuhuSource(video, player)) return;
    const source = getQualitySourceKey(video, player);
    const current = () => canRetryPuhuSource(video, player) && findVideoAndPlayer().video === video
      && getQualitySourceKey(video, player) === source;
    showToast('1080p FHD MNCDN akışı aranıyor...');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      if (lastCapturedDygApiUrl) {
        const mnApiUrl = new URL(lastCapturedDygApiUrl);
        if (mnApiUrl.protocol !== 'https:' || mnApiUrl.hostname !== 'dygvideo.dygdigital.com' || mnApiUrl.pathname !== '/api/video_info') return;
        mnApiUrl.searchParams.set('akamai', 'false');
        const res = await fetch(mnApiUrl.href, { method: 'POST', signal: controller.signal });
        if (res.ok) {
          const json = await res.json();
          const videoUrl = json && json.data && (json.data.video_url || json.data.hls_url || (json.data.files && json.data.files[0] && json.data.files[0].url));
          const candidate = typeof videoUrl === 'string' ? new URL(videoUrl) : null;
          if (!current()) return;
          if (candidate?.protocol === 'https:' && /(^|\.)mncdn\.com$/.test(candidate.hostname)) {
            const mncdn1080Url = videoUrl.replace(/\d+p\.smil/i, '1080p.smil');
            targetPuhuSmilLevel = '1080p.smil';
            smoothPlayerSourceSwitch(player, video, mncdn1080Url, '1080p FHD (MNCDN)');
            renderDynamicQualityButtons();
            return;
          }
        }
      }
    } catch (err) {}
    finally { clearTimeout(timeout); }
    if (!current()) return;
    showToast('1080p FHD MNCDN akışı için sayfa yenileniyor...');
    setTimeout(() => { if (current()) window.location.reload(); }, 400);
  }

  let periodicPingTimer = null;
  let lastPingStatus = 'not-tested';
  let cdnButtonPassive = false;
  // The browser's timing buffer can stop filling; an old entry must not look current.
  const CDN_TIMING_FRESH_MINUTES = 2;
  const CDN_STATUS_MESSAGES = Object.freeze({
    'no-video': 'Video bulunamadı',
    'no-source': 'Bu sayfada ölçülebilir medya isteği görünmüyor. Oynatma bundan etkilenmez.',
    'http-rejected': 'Medya sunucusu ölçüm isteğini kabul etmedi. Oynatma bundan etkilenmez.',
    timeout: 'Medya sunucusu 4 saniyede yanıt vermedi. Ölçüm tamamlanamadı.',
    blocked: 'Sunucu veya tarayıcı bu ölçüme izin vermedi. Oynatma bundan etkilenmez.'
  });
  const CDN_UNAVAILABLE_MESSAGE = 'CDN yanıtı ölçülemedi.';
  const CDN_BUTTON_DEFAULT_TITLE = 'Medya sunucusunun HTTP yanıt süresini gösterir; ağ pingi değildir. Her sitede ölçülemez.';
  const CDN_BUTTON_PASSIVE_TITLE = 'Son medya isteğinden okundu, ek istek gönderilmedi. Ağ pingi değildir.';
  const CDN_BUTTON_HEAD_TITLE = 'Bu ölçüm için ayrı bir HEAD isteği gönderildi. Ağ pingi değildir.';

  function cdnResultMessage({ ms, method, ageMinutes = 0 }) {
    if (method === 'head') return `Medya HTTP yanıtı: ${ms} ms (HEAD)`;
    return ageMinutes > 0 ? `Medya HTTP yanıtı: ${ms} ms (${ageMinutes} dk önceki istek)` : `Medya HTTP yanıtı: ${ms} ms (son istek)`;
  }
  function renderCdnButton(result) {
    const button = document.getElementById('pvc-ping-btn');
    if (!button || button.getAttribute('aria-busy') === 'true') return;
    const measured = result?.ms !== undefined;
    cdnButtonPassive = measured && result.method === 'resource-timing';
    setUiText(button, measured ? `${result.ms} ms` : 'Sonuç yok');
    button.style.color = !measured ? 'var(--pvc-muted, #a2b6c0)' : result.ms <= 50 ? 'var(--pvc-success, #34d399)' : (result.ms <= 120 ? 'var(--pvc-accent-ink, #92bfd5)' : 'var(--pvc-warning, #f59e0b)');
    setUiAttribute(button, 'data-pvc-tip', !measured ? (CDN_STATUS_MESSAGES[lastPingStatus] || CDN_UNAVAILABLE_MESSAGE)
      : result.method === 'head' ? CDN_BUTTON_HEAD_TITLE : result.method === 'resource-timing' ? CDN_BUTTON_PASSIVE_TITLE : CDN_BUTTON_DEFAULT_TITLE);
  }
  // A silent refresh only withdraws a value it can no longer back up; manual results stay.
  function clearPassiveCdnButton() {
    const button = document.getElementById('pvc-ping-btn');
    if (!cdnButtonPassive || !button || button.getAttribute('aria-busy') === 'true') return;
    cdnButtonPassive = false;
    setUiText(button, 'CDN yanıtı');
    button.style.color = '';
    setUiAttribute(button, 'data-pvc-tip', CDN_BUTTON_DEFAULT_TITLE);
  }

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

  async function testCdnPing(silent = false) {
    if (remotePresentation) {
      if (silent) return null;
      const reply = await remoteControl('ping');
      const result = reply.ok && reply.ms !== undefined ? { ms: reply.ms, method: reply.pingStatus || 'remote', ageMinutes: reply.ageMinutes || 0 } : null;
      // The source frame's toast is hidden while this frame presents, so the reason is announced here.
      if (reply.pingStatus) {
        lastPingStatus = reply.pingStatus;
        showToast(result ? cdnResultMessage(result) : (CDN_STATUS_MESSAGES[reply.pingStatus] || CDN_UNAVAILABLE_MESSAGE));
      }
      return result;
    }
    const { video, player } = findVideoAndPlayer();
    if (!video) {
      lastPingStatus = 'no-video';
      if (silent) clearPassiveCdnButton();
      else { showToast(CDN_STATUS_MESSAGES['no-video']); renderCdnButton(null); }
      return null;
    }
    const mediaUrl = value => {
      try {
        const url = new URL(value);
        return /^https?:$/.test(url.protocol) && /\.(m3u8|mpd|ts|m4s|mp4|webm)(?:$|\/)/i.test(url.pathname);
      } catch (_) { return false; }
    };
    const perf = video.ownerDocument?.defaultView?.performance || performance;
    const entries = perf.getEntriesByType('resource').filter(entry => mediaUrl(entry.name));
    const latest = entries[entries.length - 1];
    const fail = status => { lastPingStatus = status; showToast(CDN_STATUS_MESSAGES[status]); renderCdnButton(null); return null; };
    // Hazır kaynak zamanlaması varsa ek ağ isteği yapmadan HTTP yanıt süresi gösterilir.
    if (latest && latest.requestStart > 0 && latest.responseStart >= latest.requestStart) {
      const ageMinutes = latest.responseEnd > 0 ? Math.max(0, Math.floor((perf.now() - latest.responseEnd) / 60000)) : 0;
      if (!silent || ageMinutes < CDN_TIMING_FRESH_MINUTES) {
        const result = { ms: Math.round(latest.responseStart - latest.requestStart), method: 'resource-timing', ageMinutes };
        lastPingStatus = 'resource-timing';
        renderCdnButton(result);
        if (!silent) showToast(cdnResultMessage(result));
        return result;
      }
    }
    if (silent) { lastPingStatus = 'timing-unavailable'; clearPassiveCdnButton(); return null; }
    let targetUrl = video.currentSrc || video.src || '';
    if (!mediaUrl(targetUrl)) targetUrl = latest?.name || '';
    if (!targetUrl) return fail('no-source');
    const answer = await requestMediaHead(targetUrl);
    if (answer.error) return fail(answer.error);
    const result = { ms: Math.round(answer.ms), method: 'head' };
    lastPingStatus = 'head';
    renderCdnButton(result);
    showToast(cdnResultMessage(result));
    return result;
  }

  function startPeriodicPingEngine() {
    if (periodicPingTimer) clearInterval(periodicPingTimer);
    periodicPingTimer = setInterval(() => {
      if (document.hidden) return;
      const popup = document.getElementById('pvc-controller-popup');
      const { video } = findVideoAndPlayer();
      if ((popup && popup.style.display !== 'none') || (video && !video.paused)) {
        testCdnPing(true);
      }
    }, 15000);
  }

  // Rapor sınırı: yalnızca sabit seçenekler, boolean'lar ve sınırlı sayılar.
  // Kaynak URL'leri, alan adları, konsol metinleri ve izleme konumu dışarı çıkmaz.
  function diagnosticChoice(value, choices, fallback = 'unknown') {
    return choices.includes(value) ? value : fallback;
  }

  function diagnosticCount(count) {
    return count === 0 ? '0' : count === 1 ? '1' : count <= 4 ? '2-4' : '5+';
  }

  const DIAGNOSTIC_PLATFORMS = Object.freeze({
      kick: ['kick.com'], trt: ['trt1.com.tr', 'trtizle.com', 'trt.com.tr'],
      now: ['nowtv.com.tr'], puhu: ['puhutv.com'], youtube: ['youtube.com'],
      twitch: ['twitch.tv'], reddit: ['reddit.com'], x: ['x.com'],
      netflix: ['netflix.com'], disney: ['disneyplus.com'], prime: ['primevideo.com'],
      tabii: ['tabii.com'], gain: ['gain.tv'], exxen: ['exxen.com']
  });
  let diagnosticPagePlatform = 'other';
  function diagnosticPlatform(hostname) {
    for (const [platform, domains] of Object.entries(DIAGNOSTIC_PLATFORMS)) {
      if (domains.some(domain => hostname === domain || hostname.endsWith('.' + domain))) return platform;
    }
    return 'other';
  }

  function diagnosticResolution(video) {
    const height = video?.videoHeight || 0;
    return height <= 0 ? 'unknown' : height < 720 ? 'sd' : height < 1080 ? 'hd'
      : height < 1440 ? 'fhd' : height < 2160 ? 'qhd' : 'uhd';
  }

  function diagnosticSourceKind(video) {
    if (!video) return 'none';
    if (video.srcObject) return 'media-object';
    const src = video.currentSrc || video.src || '';
    return !src ? 'none' : src.startsWith('blob:') ? 'blob'
      : /^https?:/i.test(src) ? 'http' : 'other';
  }

  function collectFrameDiagnostics() {
    const frames = [...document.querySelectorAll('iframe, frame')];
    let inaccessible = 0;
    for (const frame of frames) {
      try { if (!frame.contentDocument) inaccessible++; }
      catch (_) { inaccessible++; }
    }
    return {
      context: window === window.top ? 'top' : 'iframe',
      localFrameCount: diagnosticCount(frames.length),
      inaccessibleFrameCount: diagnosticCount(inaccessible)
    };
  }

  // Why no audio or subtitle choice is offered: where FilmDeck looks for tracks and how many each list holds,
  // plus which known player libraries the frame exposes. Counts and fixed names only; never a label, key or address.
  const DIAGNOSTIC_PLAYER_LIBRARIES = Object.freeze({
    hlsjs: 'Hls', shaka: 'shaka', videojs: 'videojs', dashjs: 'dashjs', jwplayer: 'jwplayer', plyr: 'Plyr',
    clappr: 'Clappr', playerjs: 'Playerjs', artplayer: 'Artplayer', dplayer: 'DPlayer', fluidplayer: 'fluidPlayer',
    flowplayer: 'flowplayer', mediaelement: 'MediaElementPlayer'
  });
  function diagnosticPlayerLibraries() {
    return Object.entries(DIAGNOSTIC_PLAYER_LIBRARIES).filter(([, name]) => {
      try { const value = window[name]; return typeof value === 'function' || (!!value && typeof value === 'object'); } catch (_) { return false; }
    }).map(([id]) => id);
  }
  function diagnosticMediaTracks(video, player) {
    const result = { source: 'none', audioCount: '0', textCount: '0', trackElementCount: '0',
      nativeAudioApi: typeof HTMLMediaElement === 'function' && 'audioTracks' in HTMLMediaElement.prototype };
    if (!video) return result;
    try {
      const found = mediaTrackSources(video, player);
      let audio = 0, text = 0;
      if (found.source === 'jw') { audio = found.audio.length; text = found.text.length; }
      else if (found.source === 'hls') { audio = found.hls.audioTracks?.length || 0; text = found.hls.subtitleTracks?.length || 0; }
      else if (found.source === 'shaka') { audio = found.shaka.getAudioLanguagesAndRoles?.()?.length || 0; text = found.shaka.getTextTracks?.()?.length || 0; }
      else { audio = found.audio.length; text = found.text.length; }
      result.source = diagnosticChoice(found.source, ['jw', 'hls', 'shaka', 'vjs', 'native'], 'none');
      result.audioCount = diagnosticCount(audio); result.textCount = diagnosticCount(text);
      result.trackElementCount = diagnosticCount(video.querySelectorAll?.('track').length || 0);
    } catch (_) {}
    return result;
  }
  function buildDiagnosticPayload(errorCode) {
    const { playerType, video, player } = findVideoAndPlayer();
    const hls = findLibraryPlayer(video, 'hls', player);
    const recordedQuality = readQualityDiagnostics(video, player);
    const adapter = recordedQuality.adapter;
    const requestedAdapter = ALL_ADAPTERS.find(item => item.name === userForcedAdapterName);
    const browserFamily = /firefox/i.test(navigator.userAgent) ? 'firefox'
      : /chrom(e|ium)|edg\//i.test(navigator.userAgent) ? 'chromium'
      : /safari/i.test(navigator.userAgent) ? 'safari' : 'other';
    // Uygulanmamış adaptörler kalite kontrolü sunmaz; istekler başarı kanıtı değildir.
    const qualityControl = !video || !adapter || adapter.name === 'DashJsAdapter' || (adapter.name === 'GenericAdapter' && recordedQuality.menuCount === 0)
      ? 'not-implemented' : 'requires-runtime-verification';
    return {
      reportSchemaVersion: 3,
      extensionVersion: EXTENSION_VERSION,
      errorCode: diagnosticChoice(errorCode, ['NO_VIDEO_FOUND', 'USER_MANUAL_DIAGNOSTIC'], 'USER_MANUAL_DIAGNOSTIC'),
      platform: 'other',
      platformScope: 'unlisted',
      browserFamily,
      playerType: diagnosticChoice(playerType, ['none', 'shadow-html5', 'native-html5', 'youtube-player',
        'amazon-ivs', 'videojs-attached', 'vjsPlayer', 'videojs-parent', 'videojs-global', 'hlsjs', 'shaka-player']),
      activeAdapter: adapter ? adapter.name : video ? 'unknown' : 'none',
      adapterTier: adapter ? adapter.tier : null,
      forcedAdapter: requestedAdapter ? requestedAdapter.name : 'none',
      forcedAdapterStatus: !requestedAdapter ? 'not-forced' : !video ? 'no-video'
        : requestedAdapter.name === adapter?.name ? 'selected' : 'unavailable',
      adapterSelectionStatus: video ? adapter ? diagnosticChoice(adapterHealthStatus, ['healthy', 'failed']) : 'not-evaluated' : 'no-video',
      frame: collectFrameDiagnostics(),
      videoCandidateCount: diagnosticCount(deepFindMediaElements().length),
      videoState: video ? {
        readyState: diagnosticNumber(video.readyState, 0, 4),
        networkState: diagnosticNumber(video.networkState, 0, 3),
        hasDecodedDimensions: video.videoWidth > 0 && video.videoHeight > 0,
        resolutionClass: diagnosticResolution(video),
        mediaMode: video.duration === Infinity ? 'live' : Number.isFinite(video.duration) && video.duration > 0 ? 'vod' : 'unknown',
        sourceKind: diagnosticSourceKind(video),
        paused: video.paused === true,
        muted: video.muted === true,
        requestedPlaybackRate: diagnosticNumber(targetEnforcedPlaybackRate, 0.25, 3, 0.01),
        playbackRateLock: trtRateGuards.get(video)?.active
          ? diagnosticChoice(trtRateGuards.get(video).mode, ['element', 'event']) : 'off',
        observedPlaybackRate: diagnosticNumber(video.playbackRate, 0.0625, 16, 0.01),
        requestedVolumePercent: diagnosticNumber(currentAudioVolumePercent, 0, 300),
        observedNativeVolumePercent: diagnosticNumber(typeof video.volume === 'number' ? video.volume * 100 : NaN, 0, 100),
        observedGain: audioSourceElementMap.has(video) && audioGainNodeInstance ? diagnosticNumber(audioGainNodeInstance.gain.value, 0, 3, 0.01) : null,
        audioContextState: audioContextInstance ? diagnosticChoice(audioContextInstance.state, ['running', 'suspended', 'closed', 'interrupted']) : 'not-created',
        audioSourceCreated: audioSourceElementMap.has(video),
        audioMode: diagnosticChoice(currentAudioMode, ['stereo', 'mono']),
        drmDetected: detectDrmStatus(video).isDrm === true,
        isShadowDom: isMediaInShadowDom === true,
        subtitleLoaded: customSubtitleCues.length > 0,
        subtitleLoadStatus: diagnosticChoice(subtitleLoadStatus, ['not-loaded', 'loaded', 'empty', 'read-error']),
        subtitleRenderStatus: diagnosticChoice(subtitleRenderStatus,
          ['not-loaded', 'disabled', 'no-video', 'no-active-cue', 'overlay-requested', 'native-requested', 'video-offscreen']),
        // The user's shift (at the second sync point when drift is corrected) and the drift per minute.
        // Neither reveals a line, the file or where the video is; the report never reads the playback position.
        subtitleOffsetMs: customSubtitleCues.length > 0 ? diagnosticNumber(subtitleOffsetMs, -21600000, 21600000, 10) : null,
        subtitleDriftMsPerMinute: customSubtitleCues.length > 0 ? diagnosticNumber(subtitleDrift ? subtitleDrift.rate * 60 : 0, -3000, 3000, 1) : null
      } : null,
      quality: {
        control: qualityControl,
        requestedHeight: qualityControl === 'not-implemented' ? null : diagnosticNumber(recordedQuality.requestedHeight, 1, 4320),
        cachedOptionCount: diagnosticCount(recordedQuality.cachedCount),
        // getQualities() ve applyQuality() burada çağrılmaz; rapor salt okunurdur.
        verification: diagnosticChoice(recordedQuality.verification,
          ['not-verified', 'pending', 'confirmed', 'decoded-match', 'rendition-confirmed', 'timed-out', 'rejected'], 'not-verified'),
        decodedMatch: recordedQuality.decodedMatch,
        renditionMatch: recordedQuality.renditionMatch,
        playlistMapping: recordedQuality.playlistMapping,
        inventoryScope: recordedQuality.menuCount > 0 ? 'player-and-source-menu' : hls ? 'bound-hls-player' : 'adapter',
        inventoryCompleteness: 'not-verified',
        adaptiveMode: hls ? hls.manualLevel === -1 ? 'auto' : Number.isInteger(hls.manualLevel) && hls.manualLevel >= 0 ? 'manual' : 'unknown' : 'unknown',
        playerLevelCount: hls ? diagnosticCount(hls.levels.length) : null,
        knownResolutionCount: hls ? diagnosticCount(hls.levels.filter(level => level.height > 0 || /^\d+x\d+$/i.test(level.attrs?.RESOLUTION || '')).length) : null,
        manifestObserved: hls ? observedHlsPlayers.get(hls)?.manifestObserved === true : false,
        declaredLevelCount: hls && Number.isInteger(observedHlsPlayers.get(hls)?.declaredLevelCount)
          ? diagnosticCount(observedHlsPlayers.get(hls).declaredLevelCount) : null
      },
      cdnMeasurementStatus: diagnosticChoice(lastPingStatus,
        ['not-tested', 'no-video', 'no-source', 'timing-unavailable', 'resource-timing', 'head', 'http-rejected', 'timeout', 'blocked']),
      trackInventory: diagnosticMediaTracks(video, player),
      playerLibraries: diagnosticPlayerLibraries(),
      recentEvents: collectDiagnosticEvents(),
      problem: !video || errorCode === 'NO_VIDEO_FOUND' ? 'detection' : 'unspecified'
    };
  }

  function reportAnonymousError(errorCode) {
    if (remotePresentation) { remoteControl('report').then(reply => { if (reply.ok && reply.report) showErrorModal(reply.report); }); return; }
    showErrorModal(buildDiagnosticPayload(errorCode));
  }

  // Shared dialog behaviour: named by its title, focus starts inside, Tab stays inside,
  // Escape closes, and focus returns to the control that opened it.
  const UI_DIALOG_SELECTOR = '[role="dialog"][id^="pvc-"]';
  const UI_DIALOG_FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function closeUiDialog(modal) {
    if (modal.__nokClose) modal.__nokClose(); else modal.remove();
  }
  function activateUiDialog(modal, { initial = null, keepOnEscape = () => false } = {}) {
    const opener = document.activeElement;
    const title = modal.querySelector('.pvc-modal-header > span');
    if (title) { title.id = `${modal.id}-title`; modal.setAttribute('aria-labelledby', title.id); }
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    // Clicking plain text focuses the dialog itself, so the next Tab cannot leave it.
    modal.tabIndex = -1;
    const focusable = () => [...modal.querySelectorAll(UI_DIALOG_FOCUSABLE)].filter(item => item.getClientRects().length > 0);
    modal.__nokClose = () => {
      modal.remove();
      if (opener?.isConnected && opener !== document.body) { try { opener.focus({ preventScroll: true }); } catch (_) {} }
    };
    modal.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') {
        if (!keepOnEscape()) { e.preventDefault(); closeUiDialog(modal); }
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) { e.preventDefault(); modal.focus(); return; }
      const at = items.indexOf(document.activeElement);
      if (e.shiftKey ? at <= 0 : at === -1 || at === items.length - 1) {
        e.preventDefault();
        items[e.shiftKey ? items.length - 1 : 0].focus();
      }
    });
    modal.addEventListener('keyup', e => e.stopPropagation());
    (modal.querySelector(initial || UI_DIALOG_FOCUSABLE) || modal).focus();
  }

  function showErrorModal(payload) {
    const existing = document.getElementById('pvc-error-modal');
    if (existing) existing.remove();

    const updatePayloadJson = () => {
      payload.problem = diagnosticChoice(modal.querySelector('#pvc-report-problem').value,
        ['unspecified', 'detection', 'quality', 'speed', 'volume', 'subtitles', 'pip', 'hud'], 'unspecified');
      // Notlar ancak kullanıcının açık seçimiyle dışa aktarılır. Otomatik anonimlik iddiası yoktur.
      delete payload.userComments;
      delete payload.siteDomain; delete payload.siteDomainContext;
      payload.platform = 'other'; payload.platformScope = 'unlisted';
      if (modal.querySelector('#pvc-include-site').checked) {
        const domain = (window.location?.hostname || HOSTNAME).toLowerCase().replace(/\.$/, '');
        if (domain.length <= 253 && /^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(domain)
            && !/(^|\.)(localhost|local|internal|invalid|test)$/.test(domain)) {
          payload.siteDomain = domain;
          payload.siteDomainContext = window === window.top ? 'page' : 'frame';
          const platform = window === window.top ? diagnosticPlatform(domain) : diagnosticPagePlatform;
          payload.platform = diagnosticChoice(platform, Object.keys(DIAGNOSTIC_PLATFORMS), 'other');
          if (payload.platform !== 'other') payload.platformScope = 'page';
        }
      }
      delete payload.deleteAfterResolutionRequested;
      if (modal.querySelector('#pvc-request-deletion').checked === true) payload.deleteAfterResolutionRequested = true;
      if (modal.querySelector('#pvc-include-comment').checked) {
        payload.userComments = modal.querySelector('#pvc-user-feedback-input').value.slice(0, 4000);
      }
      return JSON.stringify(payload, null, 2);
    };

    const modal = document.createElement('div');
    modal.id = 'pvc-error-modal';
    setUiMarkup(modal, `
      <div class="pvc-modal-card">
        <div class="pvc-modal-header">
          <span>${uiLabel('report', `Gizlilik Odaklı Teşhis Raporu (v${EXTENSION_VERSION})`)}</span>
          <button id="pvc-close-modal-btn" aria-label="Raporu Kapat">${uiIcon('close')}</button>
        </div>
        <div class="pvc-modal-body">
          <p class="pvc-modal-desc">
            Yalnızca sınırlı oynatıcı bilgileri hazırlanır; otomatik gönderim yapılmaz.
            Otomatik rapor alanlarına adresler, hesap bilgileri, izleme konumu ve sayfa konsolu eklenmez.
          </p>
          <label class="pvc-report-field">Sorun yaşanan kontrol
            <select id="pvc-report-problem">
              <option value="unspecified">Seçilmedi</option><option value="detection">Video bulma</option>
              <option value="quality">Kalite</option><option value="speed">Hız</option>
              <option value="volume">Ses</option><option value="subtitles">Altyazı</option>
              <option value="pip">PiP</option><option value="hud">Kontrol paneli</option>
            </select>
          </label>
          <div style="margin-bottom: 12px;">
            <label class="pvc-report-field"><input id="pvc-include-site" type="checkbox"> Site bilgisini rapora ekle (isteğe bağlı)</label>
            <p id="pvc-site-scope-note" class="pvc-modal-desc"></p>
            <output id="pvc-site-domain-preview"></output>
            <label class="pvc-report-field"><input id="pvc-include-comment" type="checkbox"> Kendi açıklamamı rapora ekle (isteğe bağlı)</label>
            <span class="pvc-feedback-frame"><textarea id="pvc-user-feedback-input" disabled maxlength="4000" aria-label="İsteğe bağlı açıklama" placeholder="Ad, e-posta, adres, bağlantı veya hesap bilgisi yazmayın." style="width: 100%; min-height: 96px; box-sizing: border-box; background: var(--pvc-surface, #142127); border: 1px solid color-mix(in srgb, var(--pvc-accent) 30%, transparent); border-radius: 8px; color: var(--pvc-text, #edf2f3); font-size: 11px; padding: 8px; resize: vertical;"></textarea></span>
            <output id="pvc-comment-count" aria-label="Açıklama karakter sayısı">0 / 4000</output>
            <p class="pvc-modal-desc">Açıklamanız otomatik anonimleştirilmez. Paylaşmadan önce aşağıdaki raporu kontrol edin.
              Bu panel sayfanın içinde çalışır; yazdığınız açıklama sayfanın betiklerinden gizlenmez.
              GitHub hesabınızı paylaşımınıza bağlayabilir.</p>
          </div>
          <label class="pvc-report-field"><input id="pvc-request-deletion" type="checkbox"> Sorun çözüldüğünde bu issue’nun / raporun silinmesini talep ediyorum.</label>
          <p class="pvc-modal-desc">Bu seçim yalnızca bir talep ekler. Silme işlemi platformun olanaklarına ve yetkili kişinin işlemine bağlıdır; otomatik silme veya kopyaların kaldırılması garanti edilmez.</p>
          <pre id="pvc-modal-code-block" class="pvc-modal-code"></pre>
        </div>
        <div class="pvc-modal-footer">
          <button id="pvc-copy-payload-btn" class="pvc-modal-btn-secondary">${uiLabel('copy', 'JSON Kopyala')}</button>
          <a id="pvc-open-github-link" href="#" target="_blank" rel="noopener noreferrer" class="pvc-modal-btn-primary" style="background:var(--pvc-elevated, #1b2a33);">${uiLabel('github', 'Kopyala ve GitHub’da aç')}</a>
        </div>
      </div>
    `);

    getActiveContainer().appendChild(modal);
    modal.setAttribute('lang', uiLanguage);
    localizeUi(modal);
    applyUiAccessibility(modal);
    decorateUiComponents(modal);

    ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'dblclick', 'keydown', 'keypress', 'keyup'].forEach(evtType => {
      modal.addEventListener(evtType, (e) => {
        e.stopPropagation();
        if (e.target === modal && !e.type.startsWith('key')) closeUiDialog(modal);
      });
    });

    const feedbackInput = modal.querySelector('#pvc-user-feedback-input');
    const codeBlock = modal.querySelector('#pvc-modal-code-block');
    const ghLink = modal.querySelector('#pvc-open-github-link');
    const includeComment = modal.querySelector('#pvc-include-comment');
    modal.querySelector('#pvc-report-problem').value = diagnosticChoice(payload.problem,
      ['unspecified', 'detection', 'quality', 'speed', 'volume', 'subtitles', 'pip', 'hud'], 'unspecified');

    const refreshLinks = () => {
      const updatedJson = updatePayloadJson();
      codeBlock.textContent = updatedJson;
      modal.querySelector('#pvc-comment-count').textContent = `${Math.min(feedbackInput.value.length, 4000)} / 4000`;
      modal.querySelector('#pvc-site-domain-preview').textContent = payload.siteDomain || '';
      setUiText(modal.querySelector('#pvc-site-scope-note'), window === window.top
        ? 'Sayfa alan adı; tam adres ve içerik yolu eklenmez.' : 'Oynatıcı çerçevesinin alan adı; ana sitenin adı olmayabilir.');
      // The bilingual issue form (.github/ISSUE_TEMPLATE/site_support.yml). Only a fixed, non-identifying title enters
      // the address; the report and comment never do, they travel by the clipboard. A deletion request is marked in the
      // title because a form ignores a body, and the user ticks the form's own deletion box.
      const deletion = payload.deleteAfterResolutionRequested === true ? ' (deletion requested)' : '';
      const issueTitle = encodeURIComponent(`[Diagnostic/v${EXTENSION_VERSION}]: ${payload.platform} - ${payload.problem}${deletion}`);
      ghLink.href = `${GITHUB_REPO_URL}/issues/new?template=site_support.yml&title=${issueTitle}`;
    };
    // Clipboard first, synchronously inside the click, before the new tab takes focus; a page without the
    // Clipboard API (plain http) falls back to the selection copy.
    const copyReport = () => {
      const text = updatePayloadJson();
      const legacy = () => {
        const field = document.createElement('textarea');
        field.value = text; field.setAttribute('readonly', ''); field.style.cssText = 'position:fixed;opacity:0;pointer-events:none;';
        modal.appendChild(field); field.select();
        let done = false;
        try { done = document.execCommand('copy'); } catch (_) {}
        field.remove();
        return done;
      };
      try { if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => true, () => false); } catch (_) {}
      return Promise.resolve(legacy());
    };

    feedbackInput.addEventListener('input', refreshLinks);
    modal.querySelector('#pvc-include-site').addEventListener('change', refreshLinks);
    modal.querySelector('#pvc-report-problem').addEventListener('change', refreshLinks);
    modal.querySelector('#pvc-request-deletion').addEventListener('change', refreshLinks);
    includeComment.addEventListener('change', () => {
      feedbackInput.disabled = !includeComment.checked;
      if (!includeComment.checked) feedbackInput.value = '';
      refreshLinks();
    });
    // The link still opens the form itself (target=_blank); the copy only rides along with the same press.
    const copyAndOpen = (e) => {
      e.stopPropagation();
      const deletion = payload.deleteAfterResolutionRequested === true;
      copyReport().then(copied => showToast(copied
        ? (deletion ? 'Rapor panoya kopyalandı. Açılan formun ilk alanına yapıştırın; silme talebi kutusunu da işaretleyin.'
          : 'Rapor panoya kopyalandı. Açılan formun ilk alanına yapıştırın.')
        : 'Kopyalanamadı. Önizlemedeki JSON’u seçip elle kopyalayın, sonra açılan forma yapıştırın.'));
    };
    ghLink.addEventListener('click', copyAndOpen);
    refreshLinks();

    modal.querySelector('#pvc-close-modal-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
    modal.querySelector('#pvc-copy-payload-btn').onclick = async (e) => {
      e.stopPropagation();
      showToast(await copyReport() ? 'Teşhis JSON panoya kopyalandı!' : 'Kopyalanamadı. Önizlemedeki JSON’u seçip elle kopyalayın.');
    };
    // Escape must not discard a comment the user has already typed.
    activateUiDialog(modal, { keepOnEscape: () => feedbackInput.value.length > 0 });
  }

  function showPermissionsGuideModal() {
    const existing = document.getElementById('pvc-permissions-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'pvc-permissions-modal';
    setUiMarkup(modal, `
      <div class="pvc-modal-card">
        <div class="pvc-modal-header">
          <span>${uiLabel('lockKeyhole', `İzinler & Klavye Kısayolları Rehberi (v${EXTENSION_VERSION})`)}</span>
          <button id="pvc-close-perms-btn" aria-label="Kapat">${uiIcon('close')}</button>
        </div>
        <div class="pvc-modal-body">
          <div class="pvc-perm-card">
            <div class="pvc-perm-title">${uiLabel('keyboard', 'Aktif Klavye Kısayolları')}</div>
            <div class="pvc-perm-step">• <strong>[</strong> ve <strong>]</strong> : Oynatma hızını 0.25x azalt / artır</div>
            <div class="pvc-perm-step">• <strong>R</strong> : Oynatma hızını 1.0x değerine sıfırla</div>
            <div class="pvc-perm-step">• <strong>M</strong> : Stereo / Mono ses kanalı geçişi</div>
            <div class="pvc-perm-step">• <strong>Shift + ↑ / ↓</strong> : Sesi %10 artır / azalt (%300 Booster dahil)</div>
            <div class="pvc-perm-step">• <strong>Alt + Q</strong> : Sonraki akış kalitesine geç</div>
            <div class="pvc-perm-step">• <strong>Alt + P</strong> : Resim İçinde Resim (PiP) aç / kapat</div>
            <div class="pvc-perm-step">• <strong>Ctrl + Shift + S</strong> : Kontrol panelini gizle / göster</div>
            <div class="pvc-perm-step">• <strong>Çift Tıklama</strong> : Herhangi bir slider'a çift tıklayarak sıfırlayın</div>
          </div>
          <div class="pvc-perm-card">
            <div class="pvc-perm-title">${uiLabel('globe', `Tarayıcı Site Erişimi (${HOSTNAME})`)}</div>
            <div class="pvc-perm-step">Araç çubuğundaki NOk simgesine tıklayarak veya sağ tıklayıp "Bu Siteye Erişebilir" seçeneğini aktif ederek tüm oynatıcı kancalarını çalıştırabilirsiniz.</div>
          </div>
        </div>
        <div class="pvc-modal-footer">
          <button id="pvc-dismiss-perms-btn" class="pvc-modal-btn-secondary" style="width:100%;">Tamam, Kapat</button>
        </div>
      </div>
    `);

    getActiveContainer().appendChild(modal);
    modal.setAttribute('lang', uiLanguage);
    localizeUi(modal);
    applyUiAccessibility(modal);
    decorateUiComponents(modal);
    ['click', 'mousedown', 'pointerdown'].forEach(evtType => {
      modal.addEventListener(evtType, (e) => {
        if (e.target === modal) closeUiDialog(modal);
        else e.stopPropagation();
      });
    });
    document.getElementById('pvc-close-perms-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
    document.getElementById('pvc-dismiss-perms-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
    activateUiDialog(modal, { initial: '#pvc-dismiss-perms-btn' });
  }

  function showAdapterPickerModal() {
    const existing = document.getElementById('pvc-adapter-modal');
    if (existing) existing.remove();

    const { video, player } = findVideoAndPlayer();
    const modal = document.createElement('div');
    modal.id = 'pvc-adapter-modal';

    const optionsHtml = [
      { name: '', label: 'Otomatik (Önerilen)', tier: 'Akıllı', desc: 'Sistem sayfayı ve oynatıcı prototiplerini analiz ederek en uygun adaptörü otomatik seçer.' },
      ...ALL_ADAPTERS.map(a => ({
        name: a.name,
        label: a.displayName || a.name,
        tier: `Tier ${a.tier || 3}`,
        desc: a.tier === 1 ? 'Siteye özel derin API/Ağ kancası' : a.tier === 2 ? 'Oynatıcı kütüphanesi API kancası' : 'Evrensel HTML5 ve Shadow DOM tarayıcısı'
      }))
    ].map(opt => {
      const isSelected = (!userForcedAdapterName && opt.name === '') || (userForcedAdapterName === opt.name);
      return `
        <button type="button" class="pvc-adapter-option ${isSelected ? 'pvc-adapter-selected' : ''}" data-adapter="${opt.name}" aria-pressed="${isSelected}" style="display: block; width: 100%; box-sizing: border-box; text-align: left; font: inherit; color: inherit; padding: 10px 12px; background: ${isSelected ? 'color-mix(in srgb, var(--pvc-accent) 15%, transparent)' : 'color-mix(in srgb, var(--pvc-text) 3%, transparent)'}; border: 1px solid ${isSelected ? 'var(--pvc-accent-ink, #92bfd5)' : 'color-mix(in srgb, var(--pvc-text) 14%, transparent)'}; border-radius: 8px; margin-bottom: 8px; cursor: pointer;">
          <span style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
            <span style="font-weight: 700; font-size: 13px; color: ${isSelected ? 'var(--pvc-accent-ink, #92bfd5)' : 'var(--pvc-text, #edf2f3)'};">${opt.label}</span>
            <span class="pvc-val-badge" style="font-size: 10px;">${opt.tier}</span>
          </span>
          <span style="display: block; font-size: 11px; color: var(--pvc-muted, #a2b6c0);">${opt.desc}</span>
        </button>
      `;
    }).join('');

    setUiMarkup(modal, `
      <div class="pvc-modal-card" style="max-height: 85vh; display: flex; flex-direction: column;">
        <div class="pvc-modal-header">
          <span>${uiLabel('puzzle', 'Oynatıcı Adaptörü Seçimi (Basamaklı Hat)')}</span>
          <button id="pvc-close-adapter-btn" aria-label="Kapat">${uiIcon('close')}</button>
        </div>
        <div class="pvc-modal-body" style="overflow-y: auto; flex: 1;">
          ${optionsHtml}
        </div>
        <div class="pvc-modal-footer">
          <button id="pvc-dismiss-adapter-btn" class="pvc-modal-btn-secondary" style="width: 100%;">Kapat</button>
        </div>
      </div>
    `);

    getActiveContainer().appendChild(modal);
    modal.setAttribute('lang', uiLanguage);
    localizeUi(modal);
    applyUiAccessibility(modal);
    decorateUiComponents(modal);
    ['click', 'mousedown', 'pointerdown'].forEach(evtType => {
      modal.addEventListener(evtType, (e) => {
        if (e.target === modal) closeUiDialog(modal);
        else e.stopPropagation();
      });
    });

    modal.querySelectorAll('.pvc-adapter-option').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (remotePresentation) { remoteControl('adapter', el.getAttribute('data-adapter') || 'none'); closeUiDialog(modal); return; }
        userForcedAdapterName = el.getAttribute('data-adapter');
        const newAdapter = getActiveAdapter(video, player);
        renderDynamicQualityButtons();
        updateRealtimeResolutionBadge();
        showToast(userForcedAdapterName ? `Adaptör: ${newAdapter.name}` : 'Adaptör: Otomatik Mod');
        closeUiDialog(modal);
      });
    });

    document.getElementById('pvc-close-adapter-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
    document.getElementById('pvc-dismiss-adapter-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
    activateUiDialog(modal, { initial: '.pvc-adapter-selected' });
  }

  function showDrmInfoModal() {
    const existing = document.getElementById('pvc-drm-modal');
    if (existing) existing.remove();

    const { video } = findVideoAndPlayer();
    const drm = remotePresentation ? { isDrm: remotePresentation.drm, keySystem: 'EME', label: 'DRM / EME' } : detectDrmStatus(video);

    const modal = document.createElement('div');
    modal.id = 'pvc-drm-modal';
    setUiMarkup(modal, `
      <div class="pvc-modal-card">
        <div class="pvc-modal-header">
          <span style="color: var(--pvc-warning, #fbbf24);">${uiLabel('shield', 'DRM / EME Korumalı Akış Bilgilendirmesi')}</span>
          <button id="pvc-close-drm-btn" aria-label="Kapat">${uiIcon('close')}</button>
        </div>
        <div class="pvc-modal-body">
          <p class="pvc-modal-desc">
            Bu video akışı <strong id="pvc-drm-key-system" data-pvc-i18n-skip></strong> ile şifrelenmiştir. Donanım ses kesintisini önlemek adına Web Audio API ses yükselticisi (%300) devre dışı bırakılmış olup yerel ses (%100), hız, görüntü filtreleri ve altyazı kontrolleri aktif tutulmuştur.
          </p>
        </div>
        <div class="pvc-modal-footer">
          <button id="pvc-dismiss-drm-btn" class="pvc-modal-btn-secondary" style="width: 100%;">Anladım, Kapat</button>
        </div>
      </div>
    `);

    getActiveContainer().appendChild(modal);
    modal.setAttribute('lang', uiLanguage);
    localizeUi(modal);
    applyUiAccessibility(modal);
    decorateUiComponents(modal);
    ['click', 'mousedown', 'pointerdown'].forEach(evtType => {
      modal.addEventListener(evtType, (e) => {
        if (e.target === modal) closeUiDialog(modal);
        else e.stopPropagation();
      });
    });
    modal.querySelector('#pvc-drm-key-system').textContent = uiText(drm.keySystem); // Our own fallback names are translated; real key-system ids pass through.
    document.getElementById('pvc-close-drm-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
    document.getElementById('pvc-dismiss-drm-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
    activateUiDialog(modal, { initial: '#pvc-dismiss-drm-btn' });
  }

  function resetIdleTimer(popup) {
    if (!popup) return;
    popup.classList.remove('pvc-idle-hidden', 'pvc-idle-semi');
    popup.__nokActivity?.(true);

    clearTimeout(idleTimerStep1);
    clearTimeout(idleTimerStep2);
    if (hudAccessibility.keepVisible) return;

    idleTimerStep1 = setTimeout(() => {
      const keyboardFocus = () => popup.__nokKeyboardFocus !== false && popup.contains(document.activeElement);
      if (!popup.matches(':hover') && !keyboardFocus()) {
        popup.classList.add('pvc-idle-semi');
      }
      idleTimerStep2 = setTimeout(() => {
        if (!popup.matches(':hover') && !keyboardFocus()) {
          popup.classList.add('pvc-idle-hidden');
          popup.__nokActivity?.(false);
        }
      }, 2000);
    }, idleDelaySeconds * 1000);
  }

  // =========================================================================
  // 🧲 MIKNATISLI KENAR HİZALAMA (MAGNETIC EDGE SNAPPING) & VIEWPORT CLAMPING (MADDE 9)
  // =========================================================================
  const SNAP_THRESHOLD = 16;
  const EDGE_MARGIN = 12;
  const HUD_DEFAULT_TOP = 16;   // Araç çubuğu simgesinin hemen altı (sayfa içeriğinin üst kenarı)
  const HUD_RAIL_RIGHT = 16;    // Normal modda sağ ray: sağ kenardan boşluk

  function isFullscreenMode() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
  }

  // Açılış sağ üsttedir; kullanıcı her iki modda da paneli yatay/dikey taşıyabilir.
  function resetPopupToDefaultPosition(popup) {
    if (!popup || isFullscreenMode()) return;
    hudPlacement = null; topBeforeNoVideoAlert = null;
    popup.style.setProperty('top', `${HUD_DEFAULT_TOP}px`, 'important');
    popup.style.setProperty('right', `${HUD_RAIL_RIGHT}px`, 'important');
    popup.style.setProperty('left', 'auto', 'important');
    popup.style.setProperty('bottom', 'auto', 'important');
  }

  // The part of the window the page shows, without a classic (always visible) scroll bar. With
  // innerWidth a panel could slide under the scroll bar, and its default corner gap would look 15 px wider.
  function visibleViewport() {
    const root = document.compatMode === 'BackCompat' ? document.body : document.documentElement;
    const innerW = window.innerWidth || 0, innerH = window.innerHeight || 0;
    const width = root?.clientWidth || innerW, height = root?.clientHeight || innerH;
    return { width: innerW ? Math.min(width, innerW) : width, height: innerH ? Math.min(height, innerH) : height };
  }

  function clampPopupToViewport(popup) {
    const target = popup || document.getElementById('pvc-controller-popup');
    if (!target || target.style.display === 'none') return;

    const { width: vw, height: vh } = visibleViewport();
    const rect = target.getBoundingClientRect();
    const w = rect.width || target.offsetWidth || 320;
    const h = rect.height || target.offsetHeight || 200;

    let newLeft = rect.left;
    let newTop = rect.top;

    if (newLeft < EDGE_MARGIN) newLeft = EDGE_MARGIN;
    if (newLeft + w > vw - EDGE_MARGIN) newLeft = Math.max(EDGE_MARGIN, vw - w - EDGE_MARGIN);
    if (newTop < EDGE_MARGIN) newTop = EDGE_MARGIN;
    if (newTop + h > vh - EDGE_MARGIN) newTop = Math.max(EDGE_MARGIN, vh - h - EDGE_MARGIN);

    target.style.setProperty('left', `${Math.round(newLeft)}px`, 'important');
    target.style.setProperty('top', `${Math.round(newTop)}px`, 'important');
    target.style.setProperty('right', 'auto', 'important');
    target.style.setProperty('bottom', 'auto', 'important');
  }

  window.addEventListener('resize', () => {
    const popup = document.getElementById('pvc-controller-popup');
    if (!popup) return;
    if (hudPlacement && Date.now() < hudPlacementResyncUntil) applyHudPlacement(popup);
    else clampPopupToViewport(popup);
  });

  // The normal and fullscreen panels of an embedded player are separate elements in separate
  // documents, so their shared place travels as a ratio of the free viewport space.
  function hudFreeSpace(rect) {
    const { width: vw, height: vh } = visibleViewport();
    return { x: Math.max(0, vw - rect.width - 2 * EDGE_MARGIN), y: Math.max(0, vh - rect.height - 2 * EDGE_MARGIN) };
  }
  function rememberHudPlacement(popup) {
    topBeforeNoVideoAlert = null; // The user's new place wins over an earlier automatic move.
    const rect = popup.getBoundingClientRect(), free = hudFreeSpace(rect);
    const ratio = (start, span) => span > 0 ? Math.round(Math.max(0, Math.min(1, (start - EDGE_MARGIN) / span)) * 1000) / 1000 : 0;
    hudPlacement = { x: ratio(rect.left, free.x), y: ratio(rect.top, free.y) };
    if (remotePresentation) remoteControl('hud-placement', hudPlacement);
    else if (remoteSourceSession) publishRemoteSourceState();
  }
  function applyHudPlacement(popup) {
    if (!hudPlacement || !popup || popup.style.display === 'none') return;
    const free = hudFreeSpace(popup.getBoundingClientRect());
    popup.style.setProperty('left', `${Math.round(EDGE_MARGIN + hudPlacement.x * free.x)}px`, 'important');
    popup.style.setProperty('top', `${Math.round(EDGE_MARGIN + hudPlacement.y * free.y)}px`, 'important');
    popup.style.setProperty('right', 'auto', 'important');
    popup.style.setProperty('bottom', 'auto', 'important');
    clampPopupToViewport(popup);
  }

  function makeDraggable(popup, header) {
    // Not: HUD üzerindeki olay izolasyonu (stopPropagation) 'mouseup' olayını document'a ulaştırmaz.
    // Bu yüzden bırakma olayları window üzerinde YAKALAMA (capture) aşamasında dinlenir; böylece HUD fareye yapışıp kalmaz.
    header.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('button, input, select, textarea, label')) return;

      e.preventDefault(); // Yerel metin/resim sürüklemesini engelle
      resetIdleTimer(popup);

      const rect = popup.getBoundingClientRect();
      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const startLeft = rect.left;
      const startTop = rect.top;
      let ended = false;

      document.body.style.userSelect = 'none';
      popup.classList.add('pvc-dragging');

      const onMouseMove = (moveEvent) => {
        if (ended) return;
        // Fare düğmesi başka bir yerde (pencere dışı, sekme değişimi vb.) bırakıldıysa sürüklemeyi bitir
        if (moveEvent.buttons === 0) { endDrag(); return; }
        resetIdleTimer(popup);

        const { width: vw, height: vh } = visibleViewport();
        const w = popup.offsetWidth || 320;
        const h = popup.offsetHeight || 200;

        let candidateTop = startTop + (moveEvent.clientY - startClientY);
        let snapped = false;

        // Dikey mıknatıslı kenar yakalama (üst / alt)
        if (Math.abs(candidateTop - EDGE_MARGIN) <= SNAP_THRESHOLD) {
          candidateTop = EDGE_MARGIN;
          snapped = true;
        } else if (Math.abs((vh - h - EDGE_MARGIN) - candidateTop) <= SNAP_THRESHOLD) {
          candidateTop = vh - h - EDGE_MARGIN;
          snapped = true;
        }
        candidateTop = Math.max(EDGE_MARGIN, Math.min(vh - h - EDGE_MARGIN, candidateTop));
        popup.style.setProperty('top', `${Math.round(candidateTop)}px`, 'important');
        popup.style.setProperty('bottom', 'auto', 'important');

        {
          // Both embedded and fullscreen HUDs can move away from native player controls.
          let candidateLeft = startLeft + (moveEvent.clientX - startClientX);
          if (Math.abs(candidateLeft - EDGE_MARGIN) <= SNAP_THRESHOLD) {
            candidateLeft = EDGE_MARGIN;
            snapped = true;
          } else if (Math.abs((vw - w - EDGE_MARGIN) - candidateLeft) <= SNAP_THRESHOLD) {
            candidateLeft = vw - w - EDGE_MARGIN;
            snapped = true;
          }
          candidateLeft = Math.max(EDGE_MARGIN, Math.min(vw - w - EDGE_MARGIN, candidateLeft));
          popup.style.setProperty('left', `${Math.round(candidateLeft)}px`, 'important');
          popup.style.setProperty('right', 'auto', 'important');
        }

        popup.classList.toggle('pvc-snapped-edge', snapped);
      };

      const endDrag = () => {
        if (ended) return;
        ended = true;
        popup.classList.remove('pvc-dragging');
        setTimeout(() => popup.classList.remove('pvc-snapped-edge'), 350);
        document.body.style.userSelect = '';
        window.removeEventListener('mousemove', onMouseMove, true);
        window.removeEventListener('mouseup', endDrag, true);
        window.removeEventListener('pointerup', endDrag, true);
        window.removeEventListener('pointercancel', endDrag, true);
        window.removeEventListener('blur', endDrag, true);
        const moved = popup.getBoundingClientRect();
        if (moved.left !== startLeft || moved.top !== startTop) rememberHudPlacement(popup);
      };

      window.addEventListener('mousemove', onMouseMove, true);
      window.addEventListener('mouseup', endDrag, true);
      window.addEventListener('pointerup', endDrag, true);
      window.addEventListener('pointercancel', endDrag, true);
      window.addEventListener('blur', endDrag, true);
    });
  }

  // =========================================================================
  // COMPACT TOOLBAR (preview, TOOLBAR_REDESIGN.md). It lives inside the panel root, so placement,
  // dragging, idle fading, themes and the embedded-player bridge stay shared with the classic panel.
  // Controls call the same functions as the classic panel; shown values are read back from the
  // classic panel, which stays the one place where state is rendered.
  // =========================================================================
  // BEGIN TOOLBAR GEOMETRY
  const TOOLBAR_SEEK_STEPS = [5, 10, 30, 60];
  const TOOLBAR_SUBTITLE_STEPS = [50, 100, 250, 500, 1000];
  const TOOLBAR_FIT_HYSTERESIS = 48;
  // Upper half of the screen: popovers open below the bar; lower half: above it.
  function toolbarOpensBelow(rect, viewportHeight) { return rect.top + rect.height / 2 < viewportHeight / 2; }
  // A wider return threshold keeps a window at the limit from flipping between layouts.
  function toolbarFitsViewport(toolbarWidth, viewportWidth, showingToolbar, margin) {
    if (!(toolbarWidth > 0)) return true;
    const room = viewportWidth - 2 * margin;
    return showingToolbar ? toolbarWidth <= room : toolbarWidth + TOOLBAR_FIT_HYSTERESIS <= room;
  }
  function toolbarPopoverLeft(anchorLeft, popoverWidth, rootLeft, viewportWidth, margin) {
    const left = Math.max(margin, Math.min(anchorLeft, viewportWidth - popoverWidth - margin));
    return Math.round(left - rootLeft);
  }
  function toolbarStepAfter(steps, current, direction, fallback = steps[0]) {
    const index = steps.indexOf(current);
    const start = index < 0 ? Math.max(0, steps.indexOf(fallback)) : index;
    return steps[Math.max(0, Math.min(steps.length - 1, start + direction))];
  }
  function toolbarGroupAfter(groups, current, direction) {
    const index = Math.max(0, groups.indexOf(current));
    return groups[(index + direction + groups.length) % groups.length];
  }
  // END TOOLBAR GEOMETRY

  const TOOLBAR_GROUP_IDS = ['player', 'subtitles', 'settings', 'accessibility'];
  // Shown while the stream is DRM-protected: the strip's shield plus a shield on each control DRM limits.
  // A control that becomes limited later gets its own mark here.
  const TOOLBAR_DRM_MARKS = ['pvc-tb-drm', 'pvc-tb-volume-limit'];
  // Accessibility switches: key, label, icon, tooltip. "easyRead" is the classic panel itself (TOOLBAR_REDESIGN.md).
  const TOOLBAR_A11Y = [['keepVisible', 'Açık tut', 'pin', 'Araç çubuğu izlerken solmadan ekranda kalır'],
    ['easyRead', 'Kolay okunur düzen', 'typeface', 'Klasik paneli gösterir; araç çubuğuna oradaki Erişilebilirlik bölümünden dönülür'],
    ['highContrast', 'Yüksek kontrast', 'contrast', 'Tema renklerini geçici olarak yüksek kontrastlı renklerle değiştirir'],
    ['reduceMotion', 'Hareketi azalt', 'wave', 'Panel animasyonlarını kapatır']];
  // Same ranges as the classic Picture filters: key, label, icon, min, max, step.
  const TOOLBAR_FILTERS = [['brightness', 'Parlaklık', 'sun', 50, 150, 5], ['contrast', 'Kontrast', 'contrast', 50, 150, 5], ['saturate', 'Doygunluk', 'palette', 0, 200, 10]];
  const TOOLBAR_GROUP_INFO = { player: ['Oynatıcı', 'video'], subtitles: ['Altyazı', 'subtitles'], settings: ['Ayarlar', 'sliders'], accessibility: ['Erişilebilirlik', 'access'] };
  function toolbarMarkup() {
    const opts = (attribute, values, label) => values.map(value => `<button type="button" class="pvc-tb-opt" data-pvc-${attribute}="${value}">${label(value)}</button>`).join('');
    return `
      <div class="pvc-tb-bar">
        <div id="pvc-tb-brand" class="pvc-tb-brand" aria-label="FilmDeck: taşımak için sürükleyin"><span id="pvc-tb-brand-text">FilmDeck</span></div>
        <div id="pvc-tb-bubble" class="pvc-tb-bubble" hidden><button type="button" id="pvc-tb-close" class="pvc-tb-close" aria-label="FilmDeck'i kapat">${uiIcon('close')}</button></div>
        <span class="pvc-tb-sep"></span>
        <button type="button" id="pvc-tb-pip" class="pvc-tb-icon" aria-label="Resim içinde resim">${uiIcon('pip')}</button>
        <button type="button" id="pvc-tb-keys" class="pvc-tb-icon" aria-label="Klavye kısayolları">${uiIcon('keyboard')}</button>
        <button type="button" id="pvc-tb-report" class="pvc-tb-icon" aria-label="Sorun bildir">${uiIcon('report')}</button>
        <span class="pvc-tb-sep"></span>
        <div class="pvc-tb-group" data-pvc-group="player">
          <button type="button" id="pvc-tb-speed" class="pvc-tb-chip" data-pvc-popover="speed">${uiIcon('speed')}<span id="pvc-tb-speed-val" data-pvc-i18n-skip>1.0×</span></button>
          <div id="pvc-tb-seek" class="pvc-tb-seek" aria-label="Sarma">
            <button type="button" id="pvc-tb-seek-back" class="pvc-tb-icon" aria-label="Geri sar">${uiIcon('rewind')}</button>
            <button type="button" id="pvc-tb-seek-step" class="pvc-tb-step" data-pvc-popover="seek"><span id="pvc-tb-seek-val" data-pvc-i18n-skip>10s</span></button>
            <button type="button" id="pvc-tb-seek-fwd" class="pvc-tb-icon" aria-label="İleri sar">${uiIcon('forward')}</button>
          </div>
          <div id="pvc-tb-loop" class="pvc-tb-loop" role="group" aria-label="Döngü" hidden>
            <button type="button" id="pvc-tb-loop-menu" class="pvc-tb-loop-icon" aria-label="Döngü" aria-pressed="false" aria-disabled="true">${uiIcon('repeat')}</button>
            <span id="pvc-tb-loop-times" class="pvc-tb-loop-times"><button type="button" id="pvc-tb-loop-a" class="pvc-tb-loop-time pvc-tb-loop-unset" data-pvc-i18n-skip>--:--</button><span class="pvc-tb-loop-dash" aria-hidden="true" data-pvc-i18n-skip>–</span><button type="button" id="pvc-tb-loop-b" class="pvc-tb-loop-time pvc-tb-loop-unset" data-pvc-i18n-skip>--:--</button></span>
            <span id="pvc-tb-loop-whole" class="pvc-tb-loop-label" hidden>Tüm video</span>
            <button type="button" id="pvc-tb-loop-arrow" class="pvc-tb-loop-arrow" data-pvc-popover="loop" aria-label="Döngü ayarları">${uiIcon('chevron')}</button>
          </div>
          <button type="button" id="pvc-tb-volume" class="pvc-tb-chip" data-pvc-popover="volume">${uiIcon('volume')}<span id="pvc-tb-volume-val" data-pvc-i18n-skip>100%</span><span id="pvc-tb-volume-limit" class="pvc-tb-limit" hidden>${uiIcon('shield')}</span></button>
          <button type="button" id="pvc-tb-audio-tracks" class="pvc-tb-chip" data-pvc-popover="audiotracks" hidden>${uiIcon('audioTrack')}<span id="pvc-tb-audio-tracks-val" data-pvc-i18n-skip>Ses</span><span id="pvc-tb-audio-tracks-count" class="pvc-tb-count" data-pvc-i18n-skip></span></button>
          <button type="button" id="pvc-tb-quality" class="pvc-tb-chip" data-pvc-popover="quality">${uiIcon('video')}<span id="pvc-tb-quality-val">Kalite</span><span id="pvc-tb-quality-retry" class="pvc-tb-mark" hidden>${uiIcon('refresh')}</span></button>
        </div>
        <div class="pvc-tb-group" data-pvc-group="subtitles" hidden>
          <button type="button" id="pvc-tb-sub-load" class="pvc-tb-chip">${uiIcon('folder')}<span>Dosya yükle</span></button>
          <button type="button" id="pvc-tb-sub-toggle" class="pvc-tb-chip"><span id="pvc-tb-sub-eye" class="pvc-tb-iconbox">${uiIcon('eye')}</span><span id="pvc-tb-sub-eye-off" class="pvc-tb-iconbox" hidden>${uiIcon('eyeOff')}</span><span id="pvc-tb-sub-toggle-val">Görünür</span></button>
          <div id="pvc-tb-sub-timing" class="pvc-tb-seek" aria-label="Altyazı zamanlaması">
            <button type="button" id="pvc-tb-sub-earlier" class="pvc-tb-icon" aria-label="Altyazıyı erken göster">${uiIcon('minus')}</button>
            <button type="button" id="pvc-tb-sub-step" class="pvc-tb-step" data-pvc-popover="subtiming"><span id="pvc-tb-sub-step-val" data-pvc-i18n-skip>100ms</span></button>
            <button type="button" id="pvc-tb-sub-later" class="pvc-tb-icon" aria-label="Altyazıyı geç göster">${uiIcon('plus')}</button>
            <span id="pvc-tb-sub-dot" class="pvc-tb-dot" hidden></span>
          </div>
          <button type="button" id="pvc-tb-sub-look" class="pvc-tb-chip" data-pvc-popover="sublook">${uiIcon('typeface')}<span>Görünüm</span></button>
          <button type="button" id="pvc-tb-sub-tracks" class="pvc-tb-chip" data-pvc-popover="subtracks" hidden>${uiIcon('subtitles')}<span id="pvc-tb-sub-tracks-val" data-pvc-i18n-skip></span></button>
        </div>
        <div class="pvc-tb-group" data-pvc-group="settings" hidden>
          <button type="button" id="pvc-tb-lang" class="pvc-tb-chip" data-pvc-popover="language">${uiIcon('globe')}<span id="pvc-tb-lang-val" data-pvc-i18n-skip>Türkçe</span></button>
          <button type="button" id="pvc-tb-picture" class="pvc-tb-chip pvc-tb-marked" data-pvc-popover="picture"><span id="pvc-tb-picture-dot" class="pvc-tb-dot" hidden></span>${uiIcon('sun')}<span>Görüntü ve gece</span></button>
          <button type="button" id="pvc-tb-theme" class="pvc-tb-chip" data-pvc-popover="theme">${uiIcon('palette')}<span id="pvc-tb-theme-val" data-pvc-i18n-skip>Atlas</span></button>
          <button type="button" id="pvc-tb-sources" class="pvc-tb-chip" data-pvc-popover="sources">${uiIcon('signal')}<span id="pvc-tb-sources-val">Kaynaklar</span></button>
        </div>
        <div class="pvc-tb-group" data-pvc-group="accessibility" hidden>
          ${TOOLBAR_A11Y.map(([key, label, icon]) => `<button type="button" id="pvc-tb-a11y-${key}" class="pvc-tb-chip pvc-tb-toggle" role="switch" aria-checked="false">${uiIcon(icon)}<span>${label}</span><span class="pvc-tb-switch" aria-hidden="true"></span></button>`).join('')}
        </div>
        <span class="pvc-tb-sep"></span>
        <button type="button" id="pvc-tb-mode" class="pvc-tb-mode"><span id="pvc-tb-mode-icon" class="pvc-tb-mode-icon"></span><span id="pvc-tb-mode-label">Oynatıcı</span><span class="pvc-tb-dots"><span></span><span></span><span></span><span></span></span></button>
      </div>
      <div id="pvc-tb-strip" class="pvc-tb-strip" data-pvc-strip="player"><button type="button" id="pvc-tb-playpause" class="pvc-tb-play" aria-label="Oynat / duraklat"><span id="pvc-tb-play-icon" class="pvc-tb-iconbox">${uiIcon('play')}</span><span id="pvc-tb-pause-icon" class="pvc-tb-iconbox" hidden>${uiIcon('pause')}</span></button>${uiIcon('video')}<span id="pvc-tb-playing">Çözünürlük bekleniyor</span><button type="button" id="pvc-tb-refresh" class="pvc-tb-mini">${uiIcon('refresh')}<span>Yenile</span></button><button type="button" id="pvc-tb-drm" class="pvc-tb-shield" hidden>${uiIcon('shield')}<span class="pvc-tb-shield-label">Korumalı akış</span></button></div>
      <div id="pvc-tb-sub-strip" class="pvc-tb-strip pvc-tb-strip-muted" data-pvc-strip="subtitles" hidden>${uiIcon('subtitles')}<span id="pvc-tb-sub-status" class="pvc-tb-strip-text" data-pvc-i18n-skip><span id="pvc-tb-sub-name" class="pvc-tb-strip-name"></span><span id="pvc-tb-sub-count" class="pvc-tb-strip-count"></span></span>
        <span id="pvc-tb-sub-offset" class="pvc-tb-offset" hidden><span id="pvc-tb-sub-offset-val"></span><button type="button" id="pvc-tb-sub-offset-reset" class="pvc-tb-mini">${uiIcon('reset')}<span>Sıfırla</span></button></span></div>
      <div id="pvc-tb-a11y-strip" class="pvc-tb-strip pvc-tb-strip-muted" data-pvc-strip="accessibility" hidden>${uiIcon('info')}<span>Bu tercihler sayfa yenilenince sıfırlanır · klavye kısayolları: soldaki tuş simgesi</span></div>
      <div id="pvc-tb-waiting-strip" class="pvc-tb-strip pvc-tb-alert pvc-tb-alert-danger" role="status" hidden>${uiIcon('warning')}<span class="pvc-tb-alert-text"><strong>Aktif Oynatıcı Bekleniyor</strong><span>Sayfadaki video henüz başlamadı veya farklı bir çerçeve içinde.</span></span>
        <button type="button" id="pvc-tb-rescan" class="pvc-tb-mini pvc-tb-mini-strong">${uiIcon('refresh')}<span>Yeniden Tara</span></button><button type="button" id="pvc-tb-waiting-report" class="pvc-tb-mini">${uiIcon('report')}<span>Teşhis Raporu</span></button></div>
      <div id="pvc-tb-frameloss-strip" class="pvc-tb-strip pvc-tb-alert pvc-tb-alert-warning" role="status" hidden>${uiIcon('warning')}<span id="pvc-tb-frameloss-text" class="pvc-tb-alert-text" data-pvc-i18n-skip></span>
        <button type="button" id="pvc-tb-frameloss-yes" class="pvc-tb-mini pvc-tb-mini-strong">Evet</button><button type="button" id="pvc-tb-frameloss-no" class="pvc-tb-mini">Hayır</button></div>
      <div id="pvc-tb-pop-subtiming" class="pvc-tb-popover" aria-label="Altyazı zamanlaması" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>− ve + adımı</span></div><div class="pvc-tb-opts">${opts('substep', TOOLBAR_SUBTITLE_STEPS, value => value >= 1000 ? `${value / 1000}s` : `${value}ms`)}</div></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Şu anki kayma</span><button type="button" id="pvc-tb-sub-reset" class="pvc-tb-mini">${uiIcon('reset')}<span>Sıfırla</span></button></div>
          <span id="pvc-tb-sub-offset-big" class="pvc-tb-big" data-pvc-i18n-skip>0 ms</span>
          <span class="pvc-sub-field-row"><input type="text" id="pvc-tb-sub-offset-input" class="pvc-sub-input" placeholder="örn. -41:35 veya +2.5" aria-label="Kaymayı yaz (− erken, + geç)" autocomplete="off" spellcheck="false" /><button type="button" id="pvc-tb-sub-offset-apply" class="pvc-tb-mini">Uygula</button></span></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Şu an bu satır</span></div>
          <input type="search" id="pvc-tb-sub-line-search" class="pvc-sub-input" placeholder="Duyduğunuz bir kelimeyi yazın" aria-label="Satır ara" autocomplete="off" spellcheck="false" />
          <div id="pvc-tb-sub-lines" class="pvc-sub-lines" role="listbox" aria-label="Altyazı satırları"></div>
          <span class="pvc-tb-note">Şu an duyduğunuz satırı seçin; altyazı o satırdan devam eder.</span></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Zamanla kayma</span></div>
          <span id="pvc-tb-sub-drift-text" class="pvc-tb-note" data-pvc-i18n-skip></span>
          <div class="pvc-tb-opts pvc-tb-drift-opts"><button type="button" id="pvc-tb-sub-drift-mark" class="pvc-tb-opt">${uiIcon('pin')}<span id="pvc-tb-sub-drift-mark-val" data-pvc-i18n-skip>1. noktayı kaydet</span></button><button type="button" id="pvc-tb-sub-drift-cancel" class="pvc-tb-opt" hidden><span id="pvc-tb-sub-drift-cancel-val" data-pvc-i18n-skip>Vazgeç</span></button></div></div>
        <div id="pvc-tb-sub-why-card" class="pvc-tb-card" hidden><span id="pvc-tb-sub-why" class="pvc-tb-note" data-pvc-i18n-skip></span></div>
      </div>
      <div id="pvc-tb-pop-sublook" class="pvc-tb-popover" aria-label="Altyazı görünümü" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Altyazı görünümü</span>
            <span class="pvc-tb-segment"><button type="button" id="pvc-tb-sub-white" class="pvc-tb-seg"><span class="pvc-tb-swatch pvc-tb-swatch-white"></span>Beyaz</button><button type="button" id="pvc-tb-sub-yellow" class="pvc-tb-seg"><span class="pvc-tb-swatch pvc-tb-swatch-yellow"></span>Sarı</button></span></div>
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Yazı boyutu</span><span id="pvc-tb-sub-fontSize-value" class="pvc-tb-muted" data-pvc-i18n-skip>20px</span></div>
          <input type="range" id="pvc-tb-sub-fontSize" class="pvc-range-slider" min="12" max="48" step="1" value="20" aria-label="Yazı boyutu" />
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Alt kenardan uzaklık</span><span id="pvc-tb-sub-bottom-value" class="pvc-tb-muted" data-pvc-i18n-skip>8%</span></div>
          <input type="range" id="pvc-tb-sub-bottom" class="pvc-range-slider" min="0" max="40" step="1" value="8" aria-label="Alt kenardan uzaklık" />
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Arka plan opaklığı</span><span id="pvc-tb-sub-background-value" class="pvc-tb-muted" data-pvc-i18n-skip>82%</span></div>
          <input type="range" id="pvc-tb-sub-background" class="pvc-range-slider" min="0" max="100" step="1" value="82" aria-label="Arka plan opaklığı" /></div>
        <div class="pvc-tb-card"><button type="button" id="pvc-tb-sub-look-reset" class="pvc-tb-opt">${uiLabel('reset', 'Görünümü sıfırla')}</button>
          <span class="pvc-tb-note">Yazı boyutu katmanda uygulanır; yerel tam ekran/PiP yazısını tarayıcı yönetir.</span></div>
      </div>
      <div id="pvc-tb-pop-speed" class="pvc-tb-popover" aria-label="Hız" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Hız</span><span id="pvc-tb-speed-badge" class="pvc-tb-badge" data-pvc-i18n-skip>1.0x</span></div>
          <div class="pvc-tb-range"><span>0.25x</span><input type="range" id="pvc-tb-speed-slider" class="pvc-range-slider" min="0.25" max="3.0" step="0.25" value="1.0" aria-label="Oynatma hızı" /><span>3.0x</span></div>
          <div class="pvc-tb-opts">${opts('speed', ['1.0', '1.25', '1.5', '2.0'], value => `${value}x`)}</div></div>
      </div>
      <div id="pvc-tb-pop-seek" class="pvc-tb-popover" aria-label="Sarma" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Ok adımı</span></div><div class="pvc-tb-opts">${opts('step', TOOLBAR_SEEK_STEPS, value => `${value}s`)}</div></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Hemen atla</span></div><div class="pvc-tb-opts">${opts('seek', [-30, -10, 10, 30], value => `${value > 0 ? '+' : ''}${value}s`)}</div></div>
      </div>
      <div id="pvc-tb-pop-loop" class="pvc-tb-popover" aria-label="Döngü" hidden>
        <span class="pvc-tb-help-title">Döngü</span>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Son kısmı tekrarla</span></div>
          <div class="pvc-tb-opts">${opts('loop-quick', LOOP_QUICK_SECONDS, value => `${value}s`)}<button type="button" id="pvc-tb-loop-whole-opt" class="pvc-tb-opt">Tümü</button></div></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Döngü aralığı</span></div>
          <div id="pvc-tb-loop-bar" class="pvc-tb-loop-bar"><span class="pvc-tb-loop-track"></span><span id="pvc-tb-loop-fill" class="pvc-tb-loop-fill" hidden></span><span id="pvc-tb-loop-head" class="pvc-tb-loop-head" hidden></span>
            ${['a', 'b'].map(point => `<span id="pvc-tb-loop-handle-${point}" class="pvc-tb-loop-handle" role="slider" tabindex="0" aria-label="${point.toUpperCase()} noktası" aria-valuemin="0" data-pvc-loop-point="${point}" hidden></span>`).join('')}</div>
          ${['a', 'b'].map(point => { const name = point.toUpperCase(); return `<div class="pvc-tb-loop-row"><span class="pvc-tb-loop-letter" aria-hidden="true" data-pvc-i18n-skip>${name}</span><span id="pvc-tb-loop-${point}-time" class="pvc-tb-loop-at" data-pvc-i18n-skip>--:--</span>
            <span class="pvc-tb-loop-acts"><button type="button" class="pvc-tb-opt" data-pvc-loop="nudge-${point}" data-pvc-loop-value="-1" aria-label="${name}: 1 sn geri" data-pvc-i18n-skip>−1</button><button type="button" class="pvc-tb-opt" data-pvc-loop="mark-${point}" aria-label="${name} noktasını şu anki zamana koy">Şimdi</button><button type="button" class="pvc-tb-opt" data-pvc-loop="nudge-${point}" data-pvc-loop-value="1" aria-label="${name}: 1 sn ileri" data-pvc-i18n-skip>+1</button><button type="button" class="pvc-tb-opt" data-pvc-loop="clear-${point}" aria-label="${name} noktasını sil" data-pvc-i18n-skip>×</button></span></div>`; }).join('')}
          <div class="pvc-tb-row"><span id="pvc-tb-loop-summary" class="pvc-tb-note">Ayarlanmadı</span><button type="button" id="pvc-tb-loop-clear" class="pvc-tb-mini">Temizle</button></div></div>
      </div>
      <div id="pvc-tb-pop-volume" class="pvc-tb-popover" aria-label="Ses ve kanallar" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Ses ve kanallar</span>
            <span class="pvc-tb-channel"><span id="pvc-tb-channel-val" class="pvc-tb-channel-name">Stereo</span><button type="button" id="pvc-tb-channel" class="pvc-tb-channel-switch" role="switch" aria-checked="false" aria-label="Mono"><span class="pvc-tb-channel-knob"></span><span class="pvc-tb-channel-icon pvc-tb-channel-stereo">${uiIcon('headphones')}</span><span class="pvc-tb-channel-icon pvc-tb-channel-mono">${uiIcon('monoSource')}</span></button></span></div>
          <div class="pvc-tb-range"><span>%0</span><input type="range" id="pvc-tb-volume-slider" class="pvc-range-slider" min="0" max="300" step="5" value="100" aria-label="Ses" /><span>%300</span></div>
          <div class="pvc-tb-opts">${opts('vol', [0, 100, 200, 300], value => `%${value}`)}</div></div>
      </div>
      <div id="pvc-tb-pop-audiotracks" class="pvc-tb-popover" aria-label="Ses parçası" hidden>
        <div id="pvc-tb-audiotracks-card" class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Ses parçası</span></div>
          <div id="pvc-tb-audiotracks-list" class="pvc-tb-list" role="listbox" aria-label="Ses parçası"></div>
          <span class="pvc-tb-note">Oynatıcının bildirdiği parçalar; FilmDeck yeni parça eklemez.</span></div>
      </div>
      <div id="pvc-tb-pop-subtracks" class="pvc-tb-popover" aria-label="Videonun kendi altyazısı" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Videonun kendi altyazısı</span></div>
          <div id="pvc-tb-subtracks-list" class="pvc-tb-list" role="listbox" aria-label="Videonun kendi altyazısı"></div>
          <span class="pvc-tb-note">Oynatıcının sunduğu parçalar; yüklediğiniz dosyadan ayrıdır.</span></div>
      </div>
      <div id="pvc-tb-pop-quality" class="pvc-tb-popover" aria-label="Video kalitesi" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Oynatıcının bildirdiği seçenekler</span></div>
          <div id="pvc-tb-quality-list" class="pvc-tb-opts"></div>
          <span id="pvc-tb-quality-status" class="pvc-tb-note" data-pvc-i18n-skip></span>
          <button type="button" id="pvc-tb-retry-source" class="pvc-tb-opt pvc-tb-wide" hidden>${uiIcon('refresh')}<span>1080p kaynağını yeniden dene</span></button>
          <span id="pvc-tb-retry-note" class="pvc-tb-note" hidden>Alternatif 1080p kaynağını yeniden dener; gerekirse sayfayı yeniler. Yenileme bellek içi ayarları ve altyazıları sıfırlar.</span></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Oynatıcı tespiti</span></div>
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Adaptör</span><span class="pvc-tb-row-end"><span id="pvc-tb-adapter" class="pvc-tb-badge" data-pvc-i18n-skip></span><button type="button" id="pvc-tb-adapter-change" class="pvc-tb-mini">Değiştir</button></span></div>
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Video hedefi</span><button type="button" id="pvc-tb-target-btn" class="pvc-tb-select" aria-haspopup="listbox" aria-expanded="false" aria-label="Video hedefi"><span id="pvc-tb-target-val" data-pvc-i18n-skip></span>${uiIcon('chevron')}</button></div>
          <div id="pvc-tb-target-list" class="pvc-tb-listbox" role="listbox" aria-label="Video hedefi" hidden></div></div>
      </div>
      <div id="pvc-tb-pop-language" class="pvc-tb-popover" aria-label="Dil" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-list">
            <button type="button" class="pvc-tb-radio" data-pvc-lang="tr" lang="tr" data-pvc-i18n-skip><span class="pvc-tb-radio-mark"></span>Türkçe</button>
            <button type="button" class="pvc-tb-radio" data-pvc-lang="en" lang="en" data-pvc-i18n-skip><span class="pvc-tb-radio-mark"></span>English</button></div>
          <span class="pvc-tb-note">Dil seçimi yalnızca bu sayfa açıkken tutulur.</span></div>
      </div>
      <div id="pvc-tb-pop-picture" class="pvc-tb-popover" aria-label="Görüntü ve gece modu" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Görüntü ve gece modu</span><button type="button" id="pvc-tb-filter-reset" class="pvc-tb-mini">${uiIcon('reset')}<span>Tümünü sıfırla</span></button></div>
          ${TOOLBAR_FILTERS.map(([key, label, icon, min, max, step]) => `<div class="pvc-tb-filter"><span class="pvc-tb-filter-name">${uiIcon(icon)}<span>${label}</span></span>
            <input type="range" id="pvc-tb-filter-${key}" class="pvc-range-slider" min="${min}" max="${max}" step="${step}" value="100" aria-label="${label}" /><span id="pvc-tb-filter-${key}-value" class="pvc-tb-muted" data-pvc-i18n-skip>100%</span></div>`).join('')}</div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Filtreler</span></div>
          <button type="button" id="pvc-tb-night" class="pvc-tb-switchrow" role="switch" aria-checked="false">${uiIcon('moon')}<span>Gece modu</span><span class="pvc-tb-switch" aria-hidden="true"></span></button>
          <button type="button" id="pvc-tb-invert" class="pvc-tb-switchrow" role="switch" aria-checked="false">${uiIcon('contrast')}<span>Ters renk</span><span class="pvc-tb-switch" aria-hidden="true"></span></button></div>
      </div>
      <div id="pvc-tb-pop-theme" class="pvc-tb-popover" aria-label="Tema" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Tema</span><span id="pvc-tb-theme-name" class="pvc-tb-accent" data-pvc-i18n-skip>Atlas</span></div>
          <div class="pvc-tb-row"><button type="button" id="pvc-tb-theme-list-btn" class="pvc-tb-select" aria-haspopup="listbox" aria-expanded="false"><span>Tüm temalar</span>${uiIcon('chevron')}</button>
            <span class="pvc-tb-stepper"><button type="button" id="pvc-tb-theme-prev" class="pvc-tb-round" aria-label="Önceki">${uiIcon('left')}</button><span id="pvc-tb-theme-pos" class="pvc-tb-muted" data-pvc-i18n-skip></span><button type="button" id="pvc-tb-theme-next" class="pvc-tb-round" aria-label="Sonraki">${uiIcon('right')}</button></span></div>
          <div id="pvc-tb-theme-list" class="pvc-tb-listbox" role="listbox" aria-label="Tüm temalar" hidden></div>
          <div class="pvc-tb-swatches" aria-hidden="true">${['bg', 'surface', 'elevated', 'text', 'accent'].map(color => `<span style="background: var(--pvc-${color})"></span>`).join('')}</div>
          <span id="pvc-tb-theme-note" class="pvc-tb-note" hidden>Yüksek kontrast açıkken tema renkleri geçici olarak geçersiz kılınır.</span></div>
      </div>
      <div id="pvc-tb-pop-sources" class="pvc-tb-popover" aria-label="Kaynaklar" hidden>
        <span class="pvc-tb-help-title">Kaynaklar</span>
        <div id="pvc-tb-src-player" class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Bu oynatıcının kaynakları</span></div>
          <div id="pvc-tb-src-player-rows" class="pvc-tb-src-rows" aria-label="Bu oynatıcının kaynakları"></div>
          <span id="pvc-tb-src-note" class="pvc-tb-note">Bu oynatıcı tek kaynak sunuyor. Sitenin menüsünden sunucu değiştirirseniz buraya eklenir.</span></div>
        <div id="pvc-tb-src-tried" class="pvc-tb-card" hidden><div class="pvc-tb-card-head"><span>Bu sayfada denenenler</span></div>
          <span class="pvc-tb-note">İzlerken ölçüldü. Birine dönmek için sitenin kendi menüsünü kullanın.</span>
          <div id="pvc-tb-src-tried-rows" class="pvc-tb-src-rows"></div></div>
        <div id="pvc-tb-src-foot" class="pvc-tb-src-foot"><span id="pvc-tb-src-status" class="pvc-tb-note">Yaklaşık 10 sn</span><button type="button" id="pvc-tb-src-measure" class="pvc-tb-opt">Ölç</button></div>
      </div>
      <div id="pvc-tb-pop-help" class="pvc-tb-popover pvc-tb-help" aria-label="Yardım" hidden>
        <span class="pvc-tb-help-title">Yardım</span>
        <button type="button" id="pvc-tb-help-keys" class="pvc-tb-help-item">${uiIcon('keyboard')}<span class="pvc-tb-help-text"><strong>Kısayollar ve izinler</strong><span>Tuşlar ve site erişimi rehberi</span></span></button>
        <button type="button" id="pvc-tb-help-report" class="pvc-tb-help-item">${uiIcon('warning')}<span class="pvc-tb-help-text"><strong>Sorun bildir</strong><span>Gizliliği koruyan teşhis raporu</span></span></button>
        <div class="pvc-tb-help-item pvc-tb-help-static">${uiIcon('info')}<span class="pvc-tb-help-text"><strong>FilmDeck Hakkında</strong><span><span id="pvc-tb-help-version"></span> · <a id="pvc-tb-help-source" href="https://github.com/NOkrep/FilmDeck" target="_blank" rel="noopener noreferrer">Kaynak kodu</a></span></span></div>
      </div>
      <div id="pvc-tb-pop-groups" class="pvc-tb-popover pvc-tb-grouplist" aria-label="Gruplar" hidden>
        ${TOOLBAR_GROUP_IDS.map(id => `<button type="button" class="pvc-tb-group-item" data-pvc-goto="${id}">${uiIcon(TOOLBAR_GROUP_INFO[id][1])}<span>${TOOLBAR_GROUP_INFO[id][0]}</span></button>`).join('')}
      </div>`;
  }

  function toolbarPopoverAnchor(name) {
    return document.getElementById({ speed: 'pvc-tb-speed', seek: 'pvc-tb-seek-step', loop: 'pvc-tb-loop', volume: 'pvc-tb-volume', audiotracks: 'pvc-tb-audio-tracks', quality: 'pvc-tb-quality', groups: 'pvc-tb-mode',
      subtiming: 'pvc-tb-sub-step', sublook: 'pvc-tb-sub-look', subtracks: 'pvc-tb-sub-tracks', language: 'pvc-tb-lang', picture: 'pvc-tb-picture', theme: 'pvc-tb-theme', sources: 'pvc-tb-sources' }[name]);
  }
  // One strip at a time under the bar: a pending alert (no video found, then the frame-loss question) takes
  // the place of the group's own strip until it is resolved, in every group. Alerts mirror the classic panel.
  function updateToolbarStrips() {
    const toolbar = document.getElementById('pvc-toolbar');
    if (!toolbar) return;
    const waiting = document.getElementById('pvc-no-video-alert')?.style.display === 'block';
    const frameLoss = !waiting && document.getElementById('pvc-frame-loss-notice')?.style.display === 'block';
    const alert = waiting ? 'pvc-tb-waiting-strip' : frameLoss ? 'pvc-tb-frameloss-strip' : null;
    let changed = false;
    for (const strip of toolbar.querySelectorAll('.pvc-tb-strip')) {
      const show = alert ? strip.id === alert : strip.getAttribute('data-pvc-strip') === toolbarGroup;
      if (strip.hidden === show) { strip.hidden = !show; changed = true; }
    }
    if (changed) { updateToolbarSide(); placeToolbarPopover(); }
  }
  function visibleToolbarStrip() {
    return [...(document.getElementById('pvc-toolbar')?.querySelectorAll('.pvc-tb-strip') || [])].find(node => !node.hidden) || null;
  }
  function scheduleToolbarSync() {
    if (toolbarSyncFrame) return;
    toolbarSyncFrame = requestAnimationFrame(() => { toolbarSyncFrame = 0; syncToolbar(); });
  }
  function updateToolbarSide() {
    const popup = document.getElementById('pvc-controller-popup'), toolbar = document.getElementById('pvc-toolbar');
    if (!popup || !toolbar || !toolbarShown) return;
    const below = toolbarOpensBelow(popup.getBoundingClientRect(), visibleViewport().height);
    toolbar.classList.toggle('pvc-tb-above', !below);
    const bar = toolbar.querySelector('.pvc-tb-bar'), strip = visibleToolbarStrip();
    const gap = 8, barHeight = bar.offsetHeight;
    const set = (node, offset) => {
      node.style.setProperty(below ? 'top' : 'bottom', `${offset}px`, 'important');
      node.style.setProperty(below ? 'bottom' : 'top', 'auto', 'important');
    };
    for (const node of toolbar.querySelectorAll('.pvc-tb-strip')) set(node, barHeight + gap);
    const popoverOffset = barHeight + gap + (strip ? strip.offsetHeight + gap : 0);
    for (const panel of toolbar.querySelectorAll('.pvc-tb-popover')) set(panel, panel.id === 'pvc-tb-pop-groups' ? barHeight + gap : popoverOffset);
    // Help stays open while Settings is shown, aligned to the bar's right end; the group list covers that
    // spot for a moment, so Help steps aside while the list is open.
    const help = document.getElementById('pvc-tb-pop-help');
    if (help) {
      help.hidden = toolbarGroup !== 'settings' || toolbarOpenPopover?.panel.id === 'pvc-tb-pop-groups';
      if (!help.hidden) {
        const root = toolbar.getBoundingClientRect(), barRight = bar.getBoundingClientRect().right;
        const viewportWidth = visibleViewport().width;
        help.style.setProperty('left', `${toolbarPopoverLeft(barRight - help.offsetWidth, help.offsetWidth, root.left, viewportWidth, EDGE_MARGIN)}px`, 'important');
      }
    }
  }
  function placeToolbarPopover() {
    if (!toolbarOpenPopover) return;
    updateToolbarSide();
    const { panel, anchor } = toolbarOpenPopover;
    const root = document.getElementById('pvc-toolbar').getBoundingClientRect(), at = anchor.getBoundingClientRect();
    const viewportWidth = visibleViewport().width;
    let start = panel.id === 'pvc-tb-pop-groups' ? at.right - panel.offsetWidth : at.left;
    // In Settings the open popover sits beside Help instead of covering it (TOOLBAR_REDESIGN.md).
    const help = document.getElementById('pvc-tb-pop-help');
    if (help && !help.hidden && panel !== help) {
      const helpLeft = help.getBoundingClientRect().left;
      if (start + panel.offsetWidth > helpLeft - 8) start = Math.max(EDGE_MARGIN, helpLeft - 8 - panel.offsetWidth);
    }
    const left = toolbarPopoverLeft(start, panel.offsetWidth, root.left, viewportWidth, EDGE_MARGIN);
    panel.style.setProperty('left', `${left}px`, 'important');
    // B3 link: a short accent line on the popover's edge, right under (or over) the button that opened it.
    if (panel.id === 'pvc-tb-pop-groups') { panel.removeAttribute('data-pvc-linked'); return; }
    const linkWidth = Math.max(16, Math.min(at.width - 16, 72)), corner = 16;
    const linkLeft = Math.max(corner, Math.min(at.left - root.left - left + (at.width - linkWidth) / 2, panel.offsetWidth - corner - linkWidth));
    panel.style.setProperty('--pvc-tb-link-left', `${Math.round(linkLeft)}px`);
    panel.style.setProperty('--pvc-tb-link-width', `${Math.round(linkWidth)}px`);
    panel.setAttribute('data-pvc-linked', '');
  }
  function closeToolbarPopover(returnFocus = false) {
    if (!toolbarOpenPopover) return;
    const { panel, anchor } = toolbarOpenPopover;
    toolbarOpenPopover = null;
    panel.hidden = true; anchor.setAttribute('aria-expanded', 'false');
    panel.querySelectorAll('.pvc-tb-listbox').forEach(list => { list.hidden = true; });
    panel.querySelectorAll('[aria-haspopup="listbox"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    document.removeEventListener('pointerdown', onToolbarOutsidePointer, true);
    if (panel.id === 'pvc-tb-pop-groups') updateToolbarSide(); // Brings Help back in Settings.
    if (returnFocus) anchor.focus();
  }
  function onToolbarOutsidePointer(event) {
    const popup = document.getElementById('pvc-controller-popup');
    if (!popup?.contains(event.target)) closeToolbarPopover();
  }
  // Only one popover at a time, so they never push each other around (TOOLBAR_REDESIGN.md).
  function openToolbarPopover(name) {
    const panel = document.getElementById(`pvc-tb-pop-${name}`), anchor = toolbarPopoverAnchor(name);
    if (!panel || !anchor) return;
    if (toolbarOpenPopover?.panel === panel) { closeToolbarPopover(); return; }
    closeToolbarPopover();
    toolbarOpenPopover = { panel, anchor };
    panel.hidden = false; anchor.setAttribute('aria-expanded', 'true');
    if (name === 'subtiming') renderSubtitleLines(document.getElementById('pvc-tb-sub-lines'), document.getElementById('pvc-tb-sub-line-search')?.value || '');
    syncToolbar(); placeToolbarPopover();
    document.addEventListener('pointerdown', onToolbarOutsidePointer, true);
  }
  function showToolbarBubble(show) {
    const bubble = document.getElementById('pvc-tb-bubble');
    if (!bubble) return;
    clearTimeout(toolbarBubbleTimer);
    if (!show) { toolbarBubbleTimer = setTimeout(() => { bubble.hidden = true; }, 220); return; }
    // While the name is held or dragged the bar can lag behind the pointer (edge snap, window edge), so the
    // pointer may leave and re-enter the name; that must not bring the bubble back mid-drag.
    const popup = document.getElementById('pvc-controller-popup');
    if (toolbarBrandHeld || popup?.classList.contains('pvc-dragging')) { bubble.hidden = true; return; }
    bubble.hidden = false;
    // Opens to the left of the bar; without room there it sits above or below the name instead.
    const noRoom = popup.getBoundingClientRect().left < bubble.offsetWidth + 8 + EDGE_MARGIN;
    bubble.classList.toggle('pvc-tb-bubble-stack', noRoom);
  }
  function hideToolbarBubbleNow() {
    clearTimeout(toolbarBubbleTimer);
    const bubble = document.getElementById('pvc-tb-bubble'); if (bubble) bubble.hidden = true;
  }
  function setToolbarGroup(id) {
    if (!TOOLBAR_GROUP_IDS.includes(id)) return;
    toolbarGroup = id;
    const toolbar = document.getElementById('pvc-toolbar'), popup = document.getElementById('pvc-controller-popup');
    if (!toolbar) return;
    // The group button stays where it is: the bar grows or shrinks to the left (TOOLBAR_REDESIGN.md).
    const before = toolbarShown && popup && popup.style.display !== 'none' ? popup.getBoundingClientRect() : null;
    if (toolbarOpenPopover?.panel.id !== 'pvc-tb-pop-groups') closeToolbarPopover();
    for (const group of toolbar.querySelectorAll('[data-pvc-group]')) group.hidden = group.getAttribute('data-pvc-group') !== id;
    updateToolbarStrips();
    const [label, icon] = TOOLBAR_GROUP_INFO[id];
    setUiMarkup(document.getElementById('pvc-tb-mode-icon'), uiIcon(icon));
    setUiText(document.getElementById('pvc-tb-mode-label'), label);
    toolbar.querySelectorAll('.pvc-tb-dots > span').forEach((dot, index) => dot.classList.toggle('pvc-tb-on', TOOLBAR_GROUP_IDS[index] === id));
    toolbar.querySelectorAll('[data-pvc-goto]').forEach(item => {
      const on = item.getAttribute('data-pvc-goto') === id;
      item.classList.toggle('pvc-tb-on', on); item.setAttribute('aria-current', String(on));
    });
    updateToolbarModeTip();
    applyToolbarLayout();
    const after = before && toolbarShown ? popup.getBoundingClientRect() : null;
    if (after && Math.abs(after.width - before.width) > 0.5) {
      popup.style.setProperty('left', `${Math.round(before.right - after.width)}px`, 'important');
      popup.style.setProperty('right', 'auto', 'important');
      clampPopupToViewport(popup);
      updateToolbarSide(); placeToolbarPopover();
    }
  }
  // The group name inside the hint is translated on its own, so it is rebuilt on every sync.
  function updateToolbarModeTip() {
    const mode = document.getElementById('pvc-tb-mode');
    if (mode) setUiTip(mode, uiText('Grup: {0} · çift tıkla: liste · tekerlek: değiştir').replace('{0}', uiText(TOOLBAR_GROUP_INFO[toolbarGroup][0])));
  }
  function measureToolbarWidth(popup, toolbar) {
    popup.classList.add('pvc-toolbar-measure');
    const width = toolbar.querySelector('.pvc-tb-bar').offsetWidth;
    popup.classList.remove('pvc-toolbar-measure');
    return width;
  }
  // Shows the toolbar when the user chose it and the window has room; otherwise the classic panel.
  function applyToolbarLayout() {
    const popup = document.getElementById('pvc-controller-popup'), toolbar = document.getElementById('pvc-toolbar');
    const toggle = document.getElementById('pvc-layout-easyread-toggle');
    if (toggle) toggle.checked = hudLayout === 'classic';
    if (!popup || !toolbar) return;
    if (hudLayout === 'toolbar') toolbarWidthCache = measureToolbarWidth(popup, toolbar) || toolbarWidthCache;
    const viewportWidth = visibleViewport().width;
    const show = hudLayout === 'toolbar' && toolbarFitsViewport(toolbarWidthCache, viewportWidth, toolbarShown, EDGE_MARGIN);
    if (show !== toolbarShown || popup.classList.contains('pvc-layout-toolbar') !== show) {
      // Switching layouts keeps the panel's right edge, as a group change does, so a toolbar near the right edge
      // becomes a panel near the right edge (and back) instead of leaving it mid-screen.
      const before = popup.style.display !== 'none' ? popup.getBoundingClientRect() : null;
      toolbarShown = show;
      popup.classList.toggle('pvc-layout-toolbar', show);
      if (!show) { closeToolbarPopover(); hideToolbarBubbleNow(); }
      for (const id of UI_ROOT_IDS) applyUiAccessibility(document.getElementById(id)); // The width depends on the size step.
      const after = before ? popup.getBoundingClientRect() : null;
      if (after && Math.abs(after.width - before.width) > 0.5) {
        popup.style.setProperty('left', `${Math.round(before.right - after.width)}px`, 'important');
        popup.style.setProperty('right', 'auto', 'important');
      }
    }
    // Easy-read's size step depends on the layout and the window width, so it is re-applied on every pass.
    for (const id of UI_ROOT_IDS) applyUiAccessibility(document.getElementById(id));
    updateTextScaleControls();
    if (popup.style.display !== 'none') clampPopupToViewport(popup);
    if (show) {
      syncToolbar(); updateToolbarSide(); placeToolbarPopover();
      // A toast shown just before the switch (e.g. "FilmDeck active") moves under the bar too.
      const toast = document.getElementById('pvc-quick-toast'), toastTop = toolbarToastTop();
      if (toast && toastTop !== null) toast.style.setProperty('top', `${toastTop}px`, 'important');
    }
  }
  function setHudLayout(layout) {
    hudLayout = layout === 'toolbar' ? 'toolbar' : 'classic';
    applyToolbarLayout();
    syncHudPreferences();
  }
  function formatToolbarRate(rate) { return `${Number.isInteger(rate) ? rate.toFixed(1) : String(rate)}×`; }
  // Popover cards use the elevated colour, so the empty part of a track gets its own visible shade.
  function paintToolbarRange(slider, ratio, color) {
    if (!slider) return;
    const percent = Math.round(Math.max(0, Math.min(1, ratio)) * 1000) / 10;
    slider.style.setProperty('background', `linear-gradient(90deg, ${color} 0%, ${color} ${percent}%, color-mix(in srgb, var(--pvc-text) 18%, transparent) ${percent}%, color-mix(in srgb, var(--pvc-text) 18%, transparent) 100%)`, 'important');
  }
  // Easy-read sliders show their filled part like the toolbar's; the volume slider paints its own gain colours.
  // Painting writes the style attribute, which the panel observer sees, so an unchanged ratio is not painted again.
  const easyReadRangeRatio = new WeakMap();
  let easyReadRangeFrame = 0;
  function scheduleEasyReadRangePaint() {
    if (easyReadRangeFrame) return;
    easyReadRangeFrame = requestAnimationFrame(() => {
      easyReadRangeFrame = 0;
      for (const slider of document.querySelectorAll('#pvc-controller-popup .pvc-range-slider:not(#pvc-volume-slider)')) {
        const min = Number(slider.min) || 0, max = Number(slider.max) || 100;
        const ratio = (Number(slider.value) - min) / ((max - min) || 1);
        if (easyReadRangeRatio.get(slider) === ratio) continue;
        easyReadRangeRatio.set(slider, ratio); paintToolbarRange(slider, ratio, 'var(--pvc-accent-ink)');
      }
    });
  }
  // Our own list in place of a native <select> (B3 popover style). Items: { value, label, color?, base? } or
  // { header }. Built from DOM nodes only, so pages with Trusted Types accept it.
  function fillToolbarList(list, items) {
    if (!list) return;
    setUiMarkup(list, '');
    for (const item of items) {
      if (item.header) { const head = document.createElement('span'); head.className = 'pvc-tb-list-head'; setUiText(head, item.header); list.appendChild(head); continue; }
      const option = document.createElement('button');
      option.type = 'button'; option.className = 'pvc-tb-option'; option.setAttribute('role', 'option');
      option.setAttribute('data-pvc-value', item.value); option.setAttribute('data-pvc-i18n-skip', '');
      if (item.color) {
        const dot = document.createElement('span'); dot.className = 'pvc-tb-option-dot';
        dot.style.setProperty('background', `linear-gradient(135deg, ${item.base || item.color} 50%, ${item.color} 50%)`, 'important');
        option.appendChild(dot);
      }
      const label = document.createElement('span'); label.textContent = item.label; option.appendChild(label);
      list.appendChild(option);
    }
  }
  function markToolbarList(list, value) {
    list?.querySelectorAll('[data-pvc-value]').forEach(option => {
      const on = option.getAttribute('data-pvc-value') === value;
      option.classList.toggle('pvc-tb-on', on);
      if (option.getAttribute('aria-selected') !== String(on)) option.setAttribute('aria-selected', String(on));
    });
  }
  function showToolbarList(button, list, show) {
    if (!button || !list) return;
    list.hidden = !show; button.setAttribute('aria-expanded', String(show));
    const current = show && list.querySelector('.pvc-tb-on');
    if (current) list.scrollTop = Math.max(0, current.offsetTop - list.clientHeight / 2 + current.offsetHeight / 2);
    placeToolbarPopover();
  }
  function bindToolbarList(button, list, pick) {
    if (!button || !list) return;
    button.addEventListener('click', event => { event.stopPropagation(); resetIdleTimer(document.getElementById('pvc-controller-popup')); showToolbarList(button, list, list.hidden); });
    list.addEventListener('click', event => {
      const option = event.target.closest('[data-pvc-value]'); if (!option) return;
      event.stopPropagation(); resetIdleTimer(document.getElementById('pvc-controller-popup'));
      pick(option.getAttribute('data-pvc-value')); showToolbarList(button, list, false); button.focus(); scheduleToolbarSync();
    });
  }
  // A toast sits at the top centre; when the toolbar is up there, the toast moves under it.
  function toolbarToastTop() {
    const popup = document.getElementById('pvc-controller-popup');
    if (!toolbarShown || !popup || popup.style.display === 'none') return null;
    const bar = popup.querySelector('.pvc-tb-bar')?.getBoundingClientRect();
    if (!bar || bar.top > 80) return null;
    // Strips and open popovers (Help in Settings too) hang below the bar; the toast goes under those
    // that reach the top centre, where it appears.
    const centre = visibleViewport().width / 2;
    const below = [...popup.querySelectorAll('#pvc-toolbar .pvc-tb-strip, #pvc-toolbar .pvc-tb-popover')].filter(node => !node.hidden)
      .map(node => node.getBoundingClientRect()).filter(rect => rect.right > centre - 180 && rect.left < centre + 180).map(rect => rect.bottom);
    return Math.round(Math.max(bar.bottom, ...below) + 10);
  }
  // LOOP CONTROLS (Y4): the chip after Seek and its popover. The frame that owns the video runs the engine;
  // a presenting top panel only sends commands and shows the frame's numbers.
  let loopDrag = null, remoteLoopNotice = { owner: '', id: 0 };
  function loopCommand(op, value = 0) {
    if (remotePresentation) { remoteControl('loop', { op, value }); return; }
    const { video, player } = findVideoAndPlayer();
    loopEngine.apply(op, value, video, player);
  }
  function loopChanged() {
    updateLoopControls();
    if (remoteSourceSession) publishRemoteSourceState();
  }
  function currentLoopView() {
    if (remotePresentation) return { ...remotePresentation.loop, available: remotePresentation.loop.duration > 0 };
    return loopEngine.view(findVideoAndPlayer().video);
  }
  function loopFrameState(video) {
    const view = loopEngine.view(video), clamp = value => value >= 0 ? Math.min(864000, value) : -1;
    return { mode: view.mode, paused: view.paused, a: clamp(view.a), b: clamp(view.b), repeats: Math.min(1000000, view.repeats), duration: clamp(view.duration),
      clock: clamp(view.clock), notice: view.notice, noticeId: view.noticeId };
  }
  // The frame's own toast is hidden while the top panel presents it, so the top says why the loop stopped.
  function renderRemoteLoop(state) {
    const loop = state.loop;
    if (remoteLoopNotice.owner === state.owner && loop.noticeId !== remoteLoopNotice.id && loop.notice !== 'none') showToast(LOOP_NOTICES[loop.notice]);
    remoteLoopNotice = { owner: state.owner, id: loop.noticeId };
  }
  function paintLoopBar(view, moving = {}) {
    const length = view.duration > 0 ? view.duration : 0, at = point => moving[point] ?? view[point];
    const place = (node, time) => { if (!node) return; node.hidden = !(length && time >= 0); if (!node.hidden) node.style.left = `${(Math.min(length, time) / length) * 100}%`; };
    const a = at('a'), b = at('b'), fill = document.getElementById('pvc-tb-loop-fill');
    place(document.getElementById('pvc-tb-loop-head'), view.clock);
    for (const [point, time] of [['a', a], ['b', b]]) {
      const handle = document.getElementById(`pvc-tb-loop-handle-${point}`);
      place(handle, time);
      if (handle && !handle.hidden) {
        handle.setAttribute('aria-valuemax', String(Math.round(length))); handle.setAttribute('aria-valuenow', String(Math.round(time)));
        handle.setAttribute('aria-valuetext', formatLoopTime(time));
      }
    }
    if (fill) {
      fill.hidden = !(length && a >= 0 && b >= 0);
      if (!fill.hidden) { const from = Math.min(a, b), to = Math.max(a, b); fill.style.left = `${(from / length) * 100}%`; fill.style.width = `${((to - from) / length) * 100}%`; }
    }
  }
  function updateLoopControls() {
    const chip = document.getElementById('pvc-tb-loop');
    if (!chip || !toolbarShown) return;
    const byId = id => document.getElementById(id), view = currentLoopView();
    const text = (id, value) => { const node = byId(id); if (node && node.textContent !== value) node.textContent = value; };
    chip.hidden = !view.available;
    if (!view.available && toolbarOpenPopover?.panel.id === 'pvc-tb-pop-loop') closeToolbarPopover();
    const whole = view.mode === 'whole', hasA = view.a >= 0, hasB = view.b >= 0;
    // The repeat icon (v0.8.8.1): pressed while a loop runs; with one point or none it does nothing and looks dimmed.
    const running = view.mode !== 'off' && !view.paused, canToggle = view.mode !== 'off', icon = byId('pvc-tb-loop-menu');
    if (icon) {
      icon.classList.toggle('pvc-tb-on', running); icon.setAttribute('aria-pressed', String(running)); icon.setAttribute('aria-disabled', String(!canToggle));
      setUiTip(icon, !canToggle ? 'Döngü' : running ? 'Döngüyü duraklat (A ve B kalır)' : 'Döngüyü sürdür');
    }
    byId('pvc-tb-loop-bar')?.classList.toggle('pvc-tb-loop-paused', !!view.paused);
    byId('pvc-tb-loop-times').hidden = whole; byId('pvc-tb-loop-whole').hidden = !whole;
    for (const [point, set] of [['a', hasA], ['b', hasB]]) {
      const time = formatLoopTime(view[point]);
      text(`pvc-tb-loop-${point}`, time); text(`pvc-tb-loop-${point}-time`, time);
      byId(`pvc-tb-loop-${point}`)?.classList.toggle('pvc-tb-loop-unset', !set);
      for (const op of [`nudge-${point}`, `clear-${point}`]) chip.closest('#pvc-toolbar')?.querySelectorAll(`[data-pvc-loop="${op}"]`).forEach(button => { button.disabled = !set; });
    }
    const wholeOption = byId('pvc-tb-loop-whole-opt');
    if (wholeOption) { wholeOption.classList.toggle('pvc-tb-on', whole); wholeOption.setAttribute('aria-pressed', String(whole)); }
    const summary = view.mode === 'ab' ? (view.paused ? `${Math.round(view.b - view.a)} sn · duraklatıldı` : `${Math.round(view.b - view.a)} sn · ${view.repeats} kez tekrarlandı`)
      : whole ? (view.paused ? 'Tüm video · duraklatıldı' : `Tüm video · ${view.repeats} kez tekrarlandı`) : hasA || hasB ? 'Diğer noktayı işaretleyin' : 'Ayarlanmadı';
    setUiText(byId('pvc-tb-loop-summary'), summary);
    const clear = byId('pvc-tb-loop-clear'); if (clear) clear.disabled = view.mode === 'off' && !hasA && !hasB;
    if (!loopDrag) paintLoopBar(view);
  }
  // A and B handles: drag to move (the time is sent on release), arrow keys move one second.
  function bindLoopBar(bar) {
    if (!bar) return;
    const timeAt = clientX => {
      const box = bar.getBoundingClientRect(), view = currentLoopView();
      return view.duration > 0 && box.width > 0 ? Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * view.duration : null;
    };
    for (const handle of bar.querySelectorAll('[data-pvc-loop-point]')) {
      const point = handle.getAttribute('data-pvc-loop-point');
      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0 || loopDrag) return;
        event.preventDefault(); event.stopPropagation();
        handle.setPointerCapture?.(event.pointerId);
        loopDrag = { pointerId: event.pointerId, time: null };
      });
      handle.addEventListener('pointermove', event => {
        if (loopDrag?.pointerId !== event.pointerId) return;
        const time = timeAt(event.clientX); if (time === null) return;
        loopDrag.time = time; paintLoopBar(currentLoopView(), { [point]: time });
      });
      const end = event => {
        if (loopDrag?.pointerId !== event.pointerId) return;
        const { time } = loopDrag; loopDrag = null;
        if (time !== null && event.type === 'pointerup') loopCommand(`set-${point}`, Math.round(time * 10) / 10);
        updateLoopControls();
      };
      handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
      handle.addEventListener('keydown', event => {
        const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
        if (!step) return;
        event.preventDefault(); event.stopPropagation(); loopCommand(`nudge-${point}`, step);
      });
    }
  }
  // END LOOP CONTROLS

  // SOURCE CONTROLS (Y8): the chip after Theme in Settings and its list. The frame that owns the video measures; a
  // presenting top panel sends commands, shows the frame's numbers and remembers what earlier frames reported, because
  // many sites replace the whole player frame when their own server menu is used.
  const SOURCE_ERRORS = Object.freeze({ 'no-source': 'Ölçülebilir medya isteği görünmüyor', 'http-rejected': 'Sunucu ölçümü reddetti',
    timeout: '4 saniyede yanıt gelmedi', blocked: 'Sunucu veya tarayıcı ölçüme izin vermedi' });
  const remoteTriedSources = new Map();
  let remoteTriedPage = null, sourcePublishTimer = null;
  function sourcesChanged() {
    updateSourceControls();
    if (!remoteSourceSession || sourcePublishTimer !== null) return;
    sourcePublishTimer = setTimeout(() => { sourcePublishTimer = null; publishRemoteSourceState(); }, 300);
  }
  function sourceCommand(op, id = '') {
    if (remotePresentation) {
      remoteControl('sources', { op, id }).then(reply => { if (reply.ok && op === 'select') showToast('Kaynak değiştirildi.'); });
      return;
    }
    const { video, player } = findVideoAndPlayer(), done = sourceMeter.apply(op, id, video, player);
    if (op === 'select') showToast(done ? 'Kaynak değiştirildi.' : 'Oynatıcı bu kaynağa geçmedi.');
  }
  function mergeRemoteTriedSources(list) {
    if (remoteTriedPage !== location.pathname) { remoteTriedSources.clear(); remoteTriedPage = location.pathname; }
    for (const item of remoteTriedSources.values()) item.on = false;
    for (const item of list) {
      const known = remoteTriedSources.get(item.id);
      // A new frame starts counting again; numbers it does not have yet do not erase the ones already seen.
      const keep = known && item.ms < 0 ? { ms: known.ms, spread: known.spread, n: known.n } : {};
      remoteTriedSources.set(item.id, { ...item, ...keep, number: known ? known.number : remoteTriedSources.size + 1 });
    }
    return [...remoteTriedSources.values()];
  }
  function currentSourceView() {
    if (remotePresentation) return { ...remotePresentation.sources, tried: mergeRemoteTriedSources(remotePresentation.sources.tried) };
    const { video, player } = findVideoAndPlayer();
    return sourceMeter.view(video, player);
  }
  function buildSourceRow(item, kind, selectable) {
    const make = (tag, name, parent) => { const node = document.createElement(tag); node.className = name; parent?.appendChild(node); return node; };
    const row = make(selectable ? 'button' : 'div', 'pvc-tb-src-row'), id = item.id;
    row.setAttribute('data-pvc-source', id);
    if (selectable) {
      row.type = 'button'; row.setAttribute('role', 'radio'); make('span', 'pvc-tb-radio-mark', row);
      row.addEventListener('click', event => {
        event.stopPropagation(); resetIdleTimer(document.getElementById('pvc-controller-popup'));
        if (row.getAttribute('aria-checked') !== 'true') sourceCommand('select', id);
      });
    }
    const text = make('span', 'pvc-tb-src-text', row), line = make('span', 'pvc-tb-src-line', text), name = make('span', 'pvc-tb-src-name', line);
    if (item.label) { name.setAttribute('data-pvc-i18n-skip', ''); name.textContent = item.label; }
    else setUiText(name, kind === 'player' && selectable ? `Sunucu ${item.number}` : `Kaynak ${item.number}`);
    const dots = make('span', 'pvc-tb-src-dots', row); dots.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) make('i', '', dots);
    const value = make('span', 'pvc-tb-src-value', row);
    row.__nokSource = { tag: make('span', 'pvc-tb-src-tag', line), sub: make('span', 'pvc-tb-src-sub', text), dots, ms: make('strong', '', value), spread: make('small', '', value) };
    return row;
  }
  function renderSourceRows(container, items, kind, selectable, details) {
    if (!container) return;
    // Rows are built once and then only refilled, so focus and hover survive every new sample.
    const signature = JSON.stringify([uiLanguage, selectable, items.map(item => [item.id, item.label, item.number])]);
    if (container.__nokSignature !== signature) {
      container.__nokSignature = signature;
      container.replaceChildren(...items.map(item => buildSourceRow(item, kind, selectable)));
    }
    items.forEach((item, index) => {
      const row = container.children[index], parts = row.__nokSource, { tag, sub, sampling, empty } = details(item);
      if (selectable) row.setAttribute('aria-checked', String(item.on));
      row.classList.toggle('pvc-tb-on', !!item.on); row.classList.toggle('pvc-tb-src-best', tag === 'En hızlı');
      row.classList.toggle('pvc-tb-src-failed', item.ms < 0 && !!item.error && item.error !== 'none');
      parts.tag.hidden = !tag; setUiText(parts.tag, tag || '');
      parts.sub.hidden = !sub; setUiText(parts.sub, sub || '');
      parts.dots.hidden = !sampling; [...parts.dots.children].forEach((dot, i) => dot.classList.toggle('pvc-tb-on', i < item.n));
      setUiText(parts.ms, item.ms >= 0 ? `${item.ms} ms` : empty); row.classList.toggle('pvc-tb-src-empty', item.ms < 0);
      const spread = item.ms >= 0 && item.spread >= 0 && !sampling ? `± ${item.spread}` : '';
      parts.spread.hidden = !spread; if (parts.spread.textContent !== spread) parts.spread.textContent = spread;
    });
  }
  function updateSourceControls() {
    const chip = document.getElementById('pvc-tb-sources');
    if (!chip || !toolbarShown) return;
    const byId = id => document.getElementById(id), view = currentSourceView();
    const playing = view.player.find(item => item.on), tried = view.player.length < 2 ? view.tried : [];
    const ms = playing?.ms >= 0 ? playing.ms : view.tried.find(item => item.on)?.ms ?? -1;
    setUiText(byId('pvc-tb-sources-val'), ms >= 0 ? `${ms} ms` : 'Kaynaklar');
    if (toolbarOpenPopover?.panel.id !== 'pvc-tb-pop-sources') return;
    const several = view.player.length > 1, compare = !several && tried.length > 1;
    const measured = view.player.filter(item => item.measured), best = !view.measuring && measured.length > 1 ? Math.min(...measured.map(item => item.ms)) : -1;
    const quickest = measured.find(item => item.ms === best);
    byId('pvc-tb-src-player').hidden = compare; byId('pvc-tb-src-tried').hidden = !compare;
    const rows = byId('pvc-tb-src-player-rows');
    if (several) rows?.setAttribute('role', 'radiogroup'); else rows?.removeAttribute('role');
    renderSourceRows(rows, view.player.map((item, index) => ({ ...item, number: index + 1 })), 'player', several, item => ({
      tag: quickest?.id === item.id ? 'En hızlı' : item.on ? 'Oynuyor' : '',
      sub: SOURCE_ERRORS[item.error] || '', sampling: view.measuring && !SOURCE_ERRORS[item.error],
      empty: SOURCE_ERRORS[item.error] ? '–' : view.measuring ? 'bekliyor' : 'ölçülmedi' }));
    renderSourceRows(byId('pvc-tb-src-tried-rows'), compare ? tried : [], 'tried', false, item => {
      const speed = item.mbps > 0 ? `${item.mbps} Mb/sn` : '', stalls = item.stalls > 0 ? `${item.stalls} takılma` : item.n > 0 ? 'takılma yok' : '';
      return { tag: item.on ? 'Oynuyor' : '', sub: [speed && uiText(speed), stalls && uiText(stalls)].filter(Boolean).join(' · ') || (item.ms < 0 ? 'Bu site zamanlamayı gizliyor' : ''),
        sampling: item.on && item.ms >= 0 && item.n > 0 && item.n < 5, empty: '–' };
    });
    byId('pvc-tb-src-note').hidden = several;
    // With only tried servers there is nothing to press, unless the playing one hides its timing: then it can be asked.
    byId('pvc-tb-src-foot').hidden = !view.player.length || compare && !view.measuring && !playing?.measured && ms >= 0;
    setUiText(byId('pvc-tb-src-status'), view.measuring ? `Ölçülüyor… ${view.left} sn kaldı` : measured.length ? 'Kaynak başına 5 örnek, 10 sn' : 'Yaklaşık 10 sn');
    const button = byId('pvc-tb-src-measure');
    setUiText(button, view.measuring ? 'Durdur' : measured.length ? 'Yeniden ölç' : 'Ölç');
    button?.classList.toggle('pvc-tb-on', !view.measuring && !measured.length);
  }
  // END SOURCE CONTROLS

  function syncToolbar() {
    const popup = document.getElementById('pvc-controller-popup'), toolbar = document.getElementById('pvc-toolbar');
    if (!popup || !toolbar || !toolbarShown) return;
    const byId = id => document.getElementById(id);
    const shown = (id, value) => { const node = byId(id); if (node && node.textContent !== value) node.textContent = value; };
    const slider = (id, value) => { const node = byId(id); if (node && document.activeElement !== node && node.value !== String(value)) node.value = String(value); };
    const pressed = (node, on) => { if (!node) return; node.classList.toggle('pvc-tb-on', on); node.setAttribute('aria-pressed', String(on)); };

    const speed = parseFloat(byId('pvc-hdr-speed-badge')?.textContent) || 1;
    const volume = parseInt((byId('pvc-hdr-volume-badge')?.textContent || '').replace(/[^\d-]/g, ''), 10);
    toolbarState.speed = speed; if (Number.isFinite(volume)) toolbarState.volume = volume;
    shown('pvc-tb-speed-val', formatToolbarRate(speed)); shown('pvc-tb-speed-badge', formatToolbarRate(speed)); slider('pvc-tb-speed-slider', speed);
    shown('pvc-tb-volume-val', uiPercent(toolbarState.volume)); slider('pvc-tb-volume-slider', toolbarState.volume);
    const volumeSlider = byId('pvc-tb-volume-slider');
    updateVolumeSliderVisualGain(volumeSlider, toolbarState.volume); // Thumb colour classes for boosted volume.
    paintToolbarRange(volumeSlider, toolbarState.volume / 300, toolbarState.volume > 200 ? 'var(--pvc-danger)' : toolbarState.volume > 100 ? 'var(--pvc-warning)' : 'var(--pvc-accent-ink)');
    paintToolbarRange(byId('pvc-tb-speed-slider'), (speed - 0.25) / 2.75, 'var(--pvc-accent-ink)');
    shown('pvc-tb-seek-val', `${toolbarSeekStep}s`);
    updateLoopControls();
    setUiTip(byId('pvc-tb-seek-back'), `Geri sar: ${toolbarSeekStep} sn`);
    setUiTip(byId('pvc-tb-seek-fwd'), `İleri sar: ${toolbarSeekStep} sn`);
    updateToolbarModeTip();
    toolbar.querySelectorAll('[data-pvc-speed]').forEach(button => pressed(button, Math.abs(parseFloat(button.getAttribute('data-pvc-speed')) - speed) < 0.001));
    toolbar.querySelectorAll('[data-pvc-vol]').forEach(button => pressed(button, Number(button.getAttribute('data-pvc-vol')) === toolbarState.volume));
    toolbar.querySelectorAll('[data-pvc-step]').forEach(button => pressed(button, Number(button.getAttribute('data-pvc-step')) === toolbarSeekStep));
    const mono = byId('pvc-audio-mono-btn')?.classList.contains('pvc-audio-active') === true;
    const channel = byId('pvc-tb-channel');
    if (channel && channel.getAttribute('aria-checked') !== String(mono)) channel.setAttribute('aria-checked', String(mono));
    setUiText(byId('pvc-tb-channel-val'), mono ? 'Mono' : 'Stereo');
    const keysOn = byId('pvc-hotkeys-toggle-btn')?.classList.contains('pvc-btn-active') === true;
    pressed(byId('pvc-tb-keys'), keysOn);
    setUiTip(byId('pvc-tb-keys'), keysOn ? 'Klavye kısayolları açık' : 'Klavye kısayolları kapalı');
    pressed(byId('pvc-tb-pip'), byId('pvc-pip-btn')?.classList.contains('pvc-btn-active') === true);

    // Quality: the classic list stays the source; the toolbar mirrors its labels and states.
    const classic = [...(byId('pvc-dynamic-quality-container')?.querySelectorAll('button') || [])];
    const list = byId('pvc-tb-quality-list');
    const signature = JSON.stringify([uiLanguage, classic.map(button => button.textContent.trim())]);
    if (list && list.__nokSignature !== signature) {
      list.__nokSignature = signature;
      setUiMarkup(list, '');
      if (!classic.length) {
        const empty = document.createElement('span'); empty.className = 'pvc-tb-note';
        setUiText(empty, 'Bu oynatıcıda kullanılabilir kalite kontrolü bulunamadı.'); list.appendChild(empty);
      }
      classic.forEach((source, index) => {
        const option = document.createElement('button');
        option.type = 'button'; option.className = 'pvc-tb-opt'; option.setAttribute('data-pvc-i18n-skip', '');
        option.textContent = source.textContent.trim(); option.__nokQualityIndex = index;
        option.addEventListener('click', event => {
          event.stopPropagation();
          byId('pvc-dynamic-quality-container')?.querySelectorAll('button')[index]?.click();
          scheduleToolbarSync();
        });
        list.appendChild(option);
      });
    }
    let chipLabel = null, pending = false;
    list?.querySelectorAll('button').forEach(option => {
      const source = classic[option.__nokQualityIndex];
      const active = source?.classList.contains('pvc-active') === true, requested = source?.classList.contains('pvc-requested') === true;
      pressed(option, active); option.classList.toggle('pvc-tb-pending', requested);
      if (active || requested) { chipLabel = option.textContent; pending = requested; }
    });
    const playing = /^(\d+)x(\d+)/.exec(lastObservedResolution || '');
    const chip = byId('pvc-tb-quality-val');
    if (chipLabel) { chip.setAttribute('data-pvc-i18n-skip', ''); shown('pvc-tb-quality-val', chipLabel); }
    else if (playing) { chip.setAttribute('data-pvc-i18n-skip', ''); shown('pvc-tb-quality-val', `${playing[2]}p`); }
    else { chip.removeAttribute('data-pvc-i18n-skip'); setUiText(chip, 'Kalite'); }
    byId('pvc-tb-quality')?.classList.toggle('pvc-tb-pending', pending);
    shown('pvc-tb-quality-status', byId('pvc-quality-status')?.textContent.trim() || '');
    shown('pvc-tb-adapter', byId('pvc-active-adapter-badge')?.textContent.trim() || '');
    const targetList = byId('pvc-tb-target-list'), classicTarget = byId('pvc-video-target');
    if (targetList && classicTarget) {
      const targetSignature = JSON.stringify([...classicTarget.options].map(option => [option.value, option.textContent]));
      if (targetList.__nokSignature !== targetSignature) {
        targetList.__nokSignature = targetSignature;
        fillToolbarList(targetList, [...classicTarget.options].map(option => ({ value: option.value, label: option.textContent.trim() })));
      }
      markToolbarList(targetList, classicTarget.value);
      shown('pvc-tb-target-val', classicTarget.selectedOptions[0]?.textContent.trim() || '');
    }
    setUiText(byId('pvc-tb-playing'), playing ? `Oynatılıyor ${playing[1]}×${playing[2]}` : 'Çözünürlük bekleniyor');
    // Play/pause follows the video (or the embedded player's reported state).
    if (toolbarGroup === 'player') {
      const playingVideo = controlledVideo?.isConnected ? controlledVideo : findVideoAndPlayer().video; // Sync runs often; reuse the chosen video.
      const pausedNow = remotePresentation ? remotePresentation.paused !== false : playingVideo?.paused !== false;
      byId('pvc-tb-play-icon').hidden = !pausedNow; byId('pvc-tb-pause-icon').hidden = pausedNow;
      setUiTip(byId('pvc-tb-playpause'), pausedNow ? 'Oynat' : 'Duraklat');
    }
    // DRM: a shield in the Playing strip (hover names it, a click explains it) and the same shield on every
    // control the protection limits (today: volume). The explanation lives only behind the strip's shield.
    const drmOn = byId('pvc-drm-status-badge')?.style.display === 'block';
    for (const id of TOOLBAR_DRM_MARKS) byId(id).hidden = !drmOn;
    // Site-specific source retry: a button in the Quality popover, announced by a small mark on the Quality button.
    const classicRetry = byId('pvc-puhu-retry-source-btn'), retryOn = !!classicRetry && !classicRetry.hidden;
    for (const id of ['pvc-tb-retry-source', 'pvc-tb-retry-note', 'pvc-tb-quality-retry']) byId(id).hidden = !retryOn;
    byId('pvc-tb-retry-source').disabled = classicRetry?.disabled === true;
    setUiTip(byId('pvc-tb-quality'), retryOn ? 'Video kalitesi (Alt+Q) · 1080p kaynağını yeniden deneme seçeneği var' : 'Video kalitesi (Alt+Q)');
    shown('pvc-tb-frameloss-text', byId('pvc-frame-loss-text')?.textContent.trim() || '');
    updateToolbarStrips();

    // Subtitles: shared state lives in the panel's variables (the embedded-player bridge updates them too).
    const subtitlesOn = subtitleOverlayEnabled !== false;
    const subToggle = byId('pvc-tb-sub-toggle');
    pressed(subToggle, subtitlesOn);
    // Both eyes are in the markup and only shown or hidden: pages with Trusted Types reject HTML strings.
    byId('pvc-tb-sub-eye').hidden = !subtitlesOn; byId('pvc-tb-sub-eye-off').hidden = subtitlesOn;    setUiText(byId('pvc-tb-sub-toggle-val'), subtitlesOn ? 'Görünür' : 'Gizli');
    const offset = Number(subtitleOffsetMs) || 0, offsetText = subtitleOffsetText(offset);
    shown('pvc-tb-sub-step-val', toolbarSubtitleStep >= 1000 ? `${toolbarSubtitleStep / 1000}s` : `${toolbarSubtitleStep}ms`);
    toolbar.querySelectorAll('[data-pvc-substep]').forEach(button => pressed(button, Number(button.getAttribute('data-pvc-substep')) === toolbarSubtitleStep));
    setUiTip(byId('pvc-tb-sub-earlier'), `Altyazıyı ${toolbarSubtitleStep} ms erken göster`);
    setUiTip(byId('pvc-tb-sub-later'), `Altyazıyı ${toolbarSubtitleStep} ms geç göster`);
    shown('pvc-tb-sub-offset-big', offsetText);
    const drifting = !!subtitleDrift?.rate;
    byId('pvc-tb-sub-offset').hidden = offset === 0 && !drifting; byId('pvc-tb-sub-dot').hidden = offset === 0 && !drifting;
    if (offset !== 0 || drifting) setUiText(byId('pvc-tb-sub-offset-val'), drifting ? `Kayma ${offsetText} · zamanla düzeltiliyor` : `Kayma ${offsetText}`);
    // The drift card mirrors the classic panel's texts, which are already in the panel language.
    const driftCancel = byId('pvc-sub-drift-cancel');
    shown('pvc-tb-sub-drift-text', byId('pvc-sub-drift-status')?.textContent.trim() || '');
    shown('pvc-tb-sub-drift-mark-val', byId('pvc-sub-drift-mark')?.textContent.trim() || '');
    shown('pvc-tb-sub-drift-cancel-val', driftCancel?.textContent.trim() || '');
    byId('pvc-tb-sub-drift-cancel').hidden = !driftCancel || driftCancel.hidden;
    const status = byId('pvc-sub-status-text')?.textContent.trim() || '';
    // A long file name is shortened, but the cue count stays visible; the whole line is in the tooltip.
    const statusParts = /^(.*?)\s*(\([^()]*\))$/.exec(status);
    shown('pvc-tb-sub-name', statusParts ? statusParts[1] : status); shown('pvc-tb-sub-count', statusParts ? ` ${statusParts[2]}` : '');
    setUiTip(byId('pvc-tb-sub-status'), status || null);
    const loaded = remotePresentation ? remotePresentation.subtitleLoaded === true : customSubtitleCues.length > 0;
    byId('pvc-tb-sub-strip').classList.toggle('pvc-tb-strip-muted', !loaded);
    updateMediaTrackControls();
    const why = byId('pvc-sub-why');
    byId('pvc-tb-sub-why-card').hidden = !why || why.hidden;
    shown('pvc-tb-sub-why', why && !why.hidden ? why.textContent.trim() : '');
    const appearance = subtitleAppearance;
    pressed(byId('pvc-tb-sub-white'), appearance.color !== 'yellow'); pressed(byId('pvc-tb-sub-yellow'), appearance.color === 'yellow');
    for (const [key, unit, min, max] of [['fontSize', 'px', 12, 48], ['bottom', '%', 0, 40], ['background', '%', 0, 100]]) {
      slider(`pvc-tb-sub-${key}`, appearance[key]); shown(`pvc-tb-sub-${key}-value`, unit === '%' ? uiPercent(appearance[key]) : `${appearance[key]}${unit}`);
      paintToolbarRange(byId(`pvc-tb-sub-${key}`), (appearance[key] - min) / (max - min), 'var(--pvc-accent-ink)');
    }

    // Settings: language, picture filters and theme read the same state as the classic Settings tab.
    shown('pvc-tb-lang-val', uiLanguage === 'en' ? 'English' : 'Türkçe');
    toolbar.querySelectorAll('[data-pvc-lang]').forEach(button => pressed(button, button.getAttribute('data-pvc-lang') === uiLanguage));
    const filters = videoFilterState;
    for (const [key, , , min, max] of TOOLBAR_FILTERS) {
      slider(`pvc-tb-filter-${key}`, filters[key]); shown(`pvc-tb-filter-${key}-value`, uiPercent(filters[key]));
      paintToolbarRange(byId(`pvc-tb-filter-${key}`), (filters[key] - min) / (max - min), 'var(--pvc-accent-ink)');
    }
    for (const [id, on] of [['pvc-tb-night', filters.nightShield], ['pvc-tb-invert', filters.invert]]) {
      const row = byId(id); if (!row) continue;
      row.classList.toggle('pvc-tb-on', on); if (row.getAttribute('aria-checked') !== String(on)) row.setAttribute('aria-checked', String(on));
    }
    byId('pvc-tb-picture-dot').hidden = !(filters.brightness !== 100 || filters.contrast !== 100 || filters.saturate !== 100 || filters.nightShield || filters.invert);
    const theme = UI_THEMES.find(item => item.id === currentUiThemeId) || UI_THEMES[0];
    shown('pvc-tb-theme-val', theme.name); shown('pvc-tb-theme-name', theme.name);
    shown('pvc-tb-theme-pos', `${UI_THEMES.indexOf(theme) + 1} / ${UI_THEMES.length}`);
    markToolbarList(byId('pvc-tb-theme-list'), theme.id);
    byId('pvc-tb-theme-note').hidden = !hudAccessibility.highContrast;
    updateSourceControls();

    for (const [key] of TOOLBAR_A11Y) {
      const button = byId(`pvc-tb-a11y-${key}`), on = key === 'easyRead' ? hudLayout === 'classic' : hudAccessibility[key] === true;
      if (!button) continue;
      button.classList.toggle('pvc-tb-on', on);
      if (button.getAttribute('aria-checked') !== String(on)) button.setAttribute('aria-checked', String(on));
    }

    // The bar's width depends on the group and the language; recheck that it still fits.
    const width = toolbar.querySelector('.pvc-tb-bar').offsetWidth;
    if (width && width !== toolbarWidthCache) {
      toolbarWidthCache = width;
      const viewportWidth = visibleViewport().width;
      if (!toolbarFitsViewport(width, viewportWidth, true, EDGE_MARGIN)) applyToolbarLayout();
      else if (popup.getBoundingClientRect().right > viewportWidth - EDGE_MARGIN) { clampPopupToViewport(popup); updateToolbarSide(); placeToolbarPopover(); }
    }
  }
  // Mouse wheel over a control steps its value; a trackpad's small deltas are summed first.
  function bindToolbarWheel(node, step) {
    let sum = 0;
    node.addEventListener('wheel', event => {
      event.preventDefault(); event.stopPropagation();
      sum += event.deltaMode === 0 ? event.deltaY : event.deltaY * 40;
      if (Math.abs(sum) < 40) return;
      const direction = sum < 0 ? 1 : -1; sum = 0;
      step(direction);
      resetIdleTimer(document.getElementById('pvc-controller-popup'));
    }, { passive: false });
  }
  function setupCompactToolbar(popup) {
    if (document.getElementById('pvc-toolbar')) return;
    const toolbar = document.createElement('div');
    toolbar.id = 'pvc-toolbar'; toolbar.className = 'pvc-toolbar';
    setUiMarkup(toolbar, toolbarMarkup());
    toolbar.setAttribute('role', 'toolbar');
    setUiAttribute(toolbar, 'aria-label', 'FilmDeck araç çubuğu');
    popup.appendChild(toolbar);
    const byId = id => document.getElementById(id);
    const on = (id, handler) => byId(id)?.addEventListener('click', event => { event.stopPropagation(); resetIdleTimer(popup); handler(event); });
    const brand = byId('pvc-tb-brand');
    brand.tabIndex = 0; brand.setAttribute('role', 'button');
    // Same product logo as the classic header, with the same text fallback when the image cannot load.
    if (/^(chrome|moz)-extension:\/\//.test(FILMDECK_LOGO_URL)) {
      const logo = document.createElement('img');
      logo.className = 'pvc-product-logo'; logo.alt = ''; logo.draggable = false;
      // The logo box has a fixed size and the text hides at once, so the bar keeps its width when the image arrives.
      brand.classList.add('pvc-tb-logo-ready');
      logo.addEventListener('error', () => { logo.remove(); brand.classList.remove('pvc-tb-logo-ready'); });
      logo.src = FILMDECK_LOGO_URL;
      brand.insertBefore(logo, byId('pvc-tb-brand-text'));
    }
    for (const [id, tip] of [['pvc-tb-pip', 'Resim içinde resim (Alt+P)'], ['pvc-tb-report', 'Sorun bildir'], ['pvc-tb-speed', 'Hız ([ / ], fare tekerleği)'],
      ['pvc-tb-seek-step', 'Sarma adımı (fare tekerleği)'], ['pvc-tb-volume', 'Ses (Shift+↑/↓, fare tekerleği)'], ['pvc-tb-quality', 'Video kalitesi (Alt+Q)'],
      ['pvc-tb-close', 'FilmDeck\'i kapat (Ctrl+Shift+S)'], ['pvc-tb-sub-load', 'Altyazı dosyası yükle · .srt ve .vtt · yalnız bu sayfada tutulur'],
      ['pvc-tb-sub-toggle', 'Altyazıyı göster veya gizle'], ['pvc-tb-sub-step', 'Zamanlama adımı (fare tekerleği)'], ['pvc-tb-sub-look', 'Altyazı görünümü'],
      ['pvc-tb-lang', 'Dil'], ['pvc-tb-picture', 'Görüntü filtreleri ve gece modu'], ['pvc-tb-theme', 'Tema (fare tekerleği: önceki/sonraki)'],
      ['pvc-tb-sources', 'Kaynakların yanıt süresi; ağ pingi değildir']]) setUiTip(byId(id), tip);
    for (const node of toolbar.querySelectorAll('[data-pvc-popover]')) {
      node.setAttribute('aria-haspopup', 'true'); node.setAttribute('aria-expanded', 'false');
      node.addEventListener('click', event => { event.stopPropagation(); resetIdleTimer(popup); openToolbarPopover(node.getAttribute('data-pvc-popover')); });
    }
    for (const panel of toolbar.querySelectorAll('.pvc-tb-popover')) panel.setAttribute('role', 'group');
    byId('pvc-tb-seek')?.setAttribute('role', 'group');

    // FilmDeck name: hover or focus shows the close bubble; pressing to drag hides it.
    brand.addEventListener('mouseenter', () => showToolbarBubble(true));
    brand.addEventListener('mouseleave', () => showToolbarBubble(false));
    brand.addEventListener('focus', () => showToolbarBubble(true));
    brand.addEventListener('blur', event => { if (event.relatedTarget?.id !== 'pvc-tb-close') showToolbarBubble(false); });
    brand.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault(); event.stopPropagation(); showToolbarBubble(true); byId('pvc-tb-close').focus();
    });
    brand.addEventListener('mousedown', event => {
      if (event.button !== 0) return;
      toolbarBrandHeld = true; hideToolbarBubbleNow(); closeToolbarPopover();
      // After the drop the bubble waits for the next hover, so it does not pop up under the released pointer.
      window.addEventListener('mouseup', () => setTimeout(() => { toolbarBrandHeld = false; updateToolbarSide(); placeToolbarPopover(); }, 0), { capture: true, once: true });
    });
    const bubble = byId('pvc-tb-bubble');
    bubble.addEventListener('mouseenter', () => clearTimeout(toolbarBubbleTimer));
    bubble.addEventListener('mouseleave', () => showToolbarBubble(false));
    byId('pvc-tb-close').addEventListener('blur', event => { if (event.relatedTarget !== brand) showToolbarBubble(false); });
    on('pvc-tb-close', () => { hideToolbarBubbleNow(); byId('pvc-close-popup-btn')?.click(); });
    makeDraggable(popup, brand);

    on('pvc-tb-pip', () => togglePictureInPicture());
    on('pvc-tb-keys', () => { byId('pvc-hotkeys-toggle-btn')?.click(); scheduleToolbarSync(); });
    on('pvc-tb-report', () => byId('pvc-report-err-btn')?.click());
    on('pvc-tb-refresh', () => byId('pvc-refresh-res-btn')?.click());
    on('pvc-tb-playpause', () => { togglePlayback(); scheduleToolbarSync(); });
    on('pvc-tb-drm', () => showDrmInfoModal());
    setUiTip(byId('pvc-tb-drm'), 'DRM korumalı akış: kalkanlı ayarlar sınırlı · ayrıntı için tıkla');
    on('pvc-tb-retry-source', () => { byId('pvc-puhu-retry-source-btn')?.click(); scheduleToolbarSync(); });
    // Alert strips answer through the classic buttons, so the panel's own logic decides what happens next.
    on('pvc-tb-rescan', () => byId('pvc-rescan-btn')?.click());
    on('pvc-tb-waiting-report', () => byId('pvc-quick-report-btn')?.click());
    on('pvc-tb-frameloss-yes', () => { byId('pvc-frame-loss-yes')?.click(); scheduleToolbarSync(); });
    on('pvc-tb-frameloss-no', () => { byId('pvc-frame-loss-no')?.click(); scheduleToolbarSync(); });
    // Media play/pause events do not touch the panel, so they ask for a sync themselves.
    for (const type of ['play', 'pause']) document.addEventListener(type, () => scheduleToolbarSync(), true);
    on('pvc-tb-seek-back', () => seekBy(-toolbarSeekStep));
    on('pvc-tb-seek-fwd', () => seekBy(toolbarSeekStep));
    // Loop / A–B (Y4): the two times mark A and B at the current time; the icon pauses and resumes a set loop (v0.8.8.1); only the arrow opens the popover.
    on('pvc-tb-loop-menu', () => loopCommand('toggle'));
    on('pvc-tb-loop-a', () => loopCommand('mark-a'));
    on('pvc-tb-loop-b', () => loopCommand('mark-b'));
    on('pvc-tb-loop-whole-opt', () => loopCommand('whole'));
    on('pvc-tb-loop-clear', () => loopCommand('clear'));
    toolbar.querySelectorAll('[data-pvc-loop]').forEach(button => button.addEventListener('click', event => {
      event.stopPropagation(); resetIdleTimer(popup); loopCommand(button.getAttribute('data-pvc-loop'), Number(button.getAttribute('data-pvc-loop-value')) || 0);
    }));
    toolbar.querySelectorAll('[data-pvc-loop-quick]').forEach(button => button.addEventListener('click', event => {
      event.stopPropagation(); resetIdleTimer(popup); loopCommand('quick', Number(button.getAttribute('data-pvc-loop-quick')));
    }));
    bindLoopBar(byId('pvc-tb-loop-bar'));
    setUiTip(byId('pvc-tb-loop-a'), 'A noktasını şu anki zamana koy');
    setUiTip(byId('pvc-tb-loop-b'), 'B noktasını şu anki zamana koy');
    setUiTip(byId('pvc-tb-loop-clear'), 'Döngüyü temizle');
    setUiTip(byId('pvc-tb-loop-arrow'), 'Döngü ayarları');
    // Stereo/Mono (user choice, 16 Nov): a sliding switch; its icons and tooltip appear on hover or keyboard focus,
    // the name beside it always shows the current mode. Click/Space flips it, ←/→ pick a side, the wheel steps.
    const channel = byId('pvc-tb-channel'), channelMono = () => channel.getAttribute('aria-checked') === 'true';
    on('pvc-tb-channel', () => setAudioMode(channelMono() ? 'stereo' : 'mono'));
    channel.addEventListener('keydown', event => {
      const side = { ArrowLeft: 'stereo', ArrowRight: 'mono' }[event.key];
      if (!side) return;
      event.preventDefault(); event.stopPropagation(); if ((side === 'mono') !== channelMono()) setAudioMode(side);
    });
    bindToolbarWheel(channel, direction => setAudioMode(direction < 0 ? 'mono' : 'stereo'));
    setUiTip(channel, 'Stereo: sol ve sağ ayrı kalır · Mono: iki kanal iki kulakta, tek kulakla dinlemeye uygun');
    on('pvc-tb-adapter-change', () => { closeToolbarPopover(); byId('pvc-change-adapter-btn')?.click(); });
    toolbar.querySelectorAll('[data-pvc-speed]').forEach(button => button.addEventListener('click', event => { event.stopPropagation(); setSpeed(parseFloat(button.getAttribute('data-pvc-speed'))); }));
    toolbar.querySelectorAll('[data-pvc-vol]').forEach(button => button.addEventListener('click', event => { event.stopPropagation(); setAudioVolume(Number(button.getAttribute('data-pvc-vol'))); }));
    toolbar.querySelectorAll('[data-pvc-seek]').forEach(button => button.addEventListener('click', event => { event.stopPropagation(); seekBy(Number(button.getAttribute('data-pvc-seek'))); }));
    toolbar.querySelectorAll('[data-pvc-step]').forEach(button => button.addEventListener('click', event => { event.stopPropagation(); toolbarSeekStep = Number(button.getAttribute('data-pvc-step')); syncToolbar(); }));
    byId('pvc-tb-speed-slider').addEventListener('input', event => { event.stopPropagation(); resetIdleTimer(popup); setSpeed(parseFloat(event.target.value)); });
    byId('pvc-tb-volume-slider').addEventListener('input', event => { event.stopPropagation(); resetIdleTimer(popup); setAudioVolume(parseInt(event.target.value, 10)); });
    bindToolbarList(byId('pvc-tb-target-btn'), byId('pvc-tb-target-list'), value => {
      const classicTarget = byId('pvc-video-target'); if (!classicTarget) return;
      classicTarget.value = value; classicTarget.dispatchEvent(new Event('change'));
    });
    // Subtitles group: the same functions and buttons as the classic Subtitles tab.
    on('pvc-tb-sub-load', () => byId('pvc-sub-load-btn')?.click());
    on('pvc-tb-sub-toggle', () => { byId('pvc-sub-toggle-btn')?.click(); scheduleToolbarSync(); });
    on('pvc-tb-sub-earlier', () => { shiftSubtitleSync(-toolbarSubtitleStep); scheduleToolbarSync(); });
    on('pvc-tb-sub-later', () => { shiftSubtitleSync(toolbarSubtitleStep); scheduleToolbarSync(); });
    for (const id of ['pvc-tb-sub-reset', 'pvc-tb-sub-offset-reset']) on(id, () => { byId('pvc-sub-sync-reset')?.click(); scheduleToolbarSync(); });
    for (const id of ['mark', 'cancel']) on(`pvc-tb-sub-drift-${id}`, () => { byId(`pvc-sub-drift-${id}`)?.click(); scheduleToolbarSync(); });
    bindSubtitleOffsetInput(byId('pvc-tb-sub-offset-input'), byId('pvc-tb-sub-offset-apply'));
    bindSubtitleLinePicker(byId('pvc-tb-sub-line-search'), byId('pvc-tb-sub-lines'));
    toolbar.querySelectorAll('[data-pvc-substep]').forEach(button => button.addEventListener('click', event => { event.stopPropagation(); toolbarSubtitleStep = Number(button.getAttribute('data-pvc-substep')); syncToolbar(); }));
    bindToolbarWheel(byId('pvc-tb-sub-step'), direction => { toolbarSubtitleStep = toolbarStepAfter(TOOLBAR_SUBTITLE_STEPS, toolbarSubtitleStep, direction, 100); syncToolbar(); });
    on('pvc-tb-sub-white', () => { setSubtitleAppearance('color', 'white'); scheduleToolbarSync(); });
    on('pvc-tb-sub-yellow', () => { setSubtitleAppearance('color', 'yellow'); scheduleToolbarSync(); });
    for (const key of ['fontSize', 'bottom', 'background']) {
      byId(`pvc-tb-sub-${key}`).addEventListener('input', event => { event.stopPropagation(); resetIdleTimer(popup); setSubtitleAppearance(key, Number(event.target.value)); scheduleToolbarSync(); });
    }
    on('pvc-tb-sub-look-reset', () => { byId('pvc-sub-appearance-reset')?.click(); scheduleToolbarSync(); });
    // Settings group: the same state and buttons as the classic Settings tab.
    toolbar.querySelectorAll('[data-pvc-lang]').forEach(button => button.addEventListener('click', event => {
      event.stopPropagation(); resetIdleTimer(popup);
      setUiLanguage(button.getAttribute('data-pvc-lang'));
      syncToolbar(); placeToolbarPopover();
    }));
    for (const [key] of TOOLBAR_FILTERS) {
      const range = byId(`pvc-tb-filter-${key}`);
      range.addEventListener('input', event => { event.stopPropagation(); resetIdleTimer(popup); videoFilterState[key] = parseInt(event.target.value, 10); scheduleVideoFilterUpdate(); scheduleToolbarSync(); });
      range.addEventListener('dblclick', event => { event.stopPropagation(); videoFilterState[key] = 100; scheduleVideoFilterUpdate(); scheduleToolbarSync(); });
    }
    on('pvc-tb-night', () => { byId('pvc-btn-night-shield')?.click(); scheduleToolbarSync(); });
    on('pvc-tb-invert', () => { byId('pvc-btn-invert-color')?.click(); scheduleToolbarSync(); });
    on('pvc-tb-filter-reset', () => { byId('pvc-btn-reset-filters')?.click(); scheduleToolbarSync(); });
    fillToolbarList(byId('pvc-tb-theme-list'), [['standard', 'Standart / koyu'], ['light', 'Açık'], ['oled', 'OLED']].flatMap(([family, name]) =>
      [{ header: name }, ...UI_THEMES.filter(item => item.family === family).map(theme => ({ value: theme.id, label: theme.name, color: theme.colors.accent, base: theme.colors.bg }))]));
    bindToolbarList(byId('pvc-tb-theme-list-btn'), byId('pvc-tb-theme-list'), value => { setUiTheme(value); syncHudPreferences(); });
    on('pvc-tb-theme-prev', () => { byId('pvc-theme-previous')?.click(); scheduleToolbarSync(); });
    on('pvc-tb-theme-next', () => { byId('pvc-theme-next')?.click(); scheduleToolbarSync(); });
    bindToolbarWheel(byId('pvc-tb-theme'), direction => { byId(direction < 0 ? 'pvc-theme-next' : 'pvc-theme-previous')?.click(); scheduleToolbarSync(); });
    on('pvc-tb-src-measure', () => sourceCommand(currentSourceView().measuring ? 'stop' : 'measure'));
    on('pvc-tb-help-keys', () => byId('pvc-perms-btn')?.click());
    on('pvc-tb-help-report', () => byId('pvc-report-err-btn')?.click());
    byId('pvc-tb-help-source').addEventListener('click', event => event.stopPropagation());
    setUiText(byId('pvc-tb-help-version'), `Sürüm ${EXTENSION_VERSION} · GPL-3.0`);
    // Every slider in a popover also follows the mouse wheel, one step per notch.
    for (const range of toolbar.querySelectorAll('.pvc-tb-popover input[type="range"]')) bindToolbarWheel(range, direction => {
      const step = Number(range.step) || 1, next = Math.max(Number(range.min), Math.min(Number(range.max), Number(range.value) + direction * step));
      if (next === Number(range.value)) return;
      range.value = String(next); range.dispatchEvent(new Event('input', { bubbles: true }));
    });
    bindToolbarWheel(byId('pvc-tb-speed'), direction => setSpeed(Math.max(0.25, Math.min(3, toolbarState.speed + direction * 0.25))));
    bindToolbarWheel(byId('pvc-tb-volume'), direction => setAudioVolume(Math.max(0, Math.min(300, toolbarState.volume + direction * 10))));
    bindToolbarWheel(byId('pvc-tb-seek-step'), direction => { toolbarSeekStep = toolbarStepAfter(TOOLBAR_SEEK_STEPS, toolbarSeekStep, direction, 10); syncToolbar(); });

    // Group button: click moves on, the wheel goes either way, a double-click lists all groups.
    const mode = byId('pvc-tb-mode');
    // Group button (user decision, 15 Nov): a single click does nothing, a double-click opens the group list,
    // the wheel steps through the groups without opening it. Enter/Space (a click with detail 0) opens the
    // list too, since a keyboard has no double-click.
    mode.addEventListener('click', event => {
      event.stopPropagation(); resetIdleTimer(popup);
      if (event.detail === 0) openToolbarPopover('groups');
    });
    mode.addEventListener('dblclick', event => { event.stopPropagation(); resetIdleTimer(popup); openToolbarPopover('groups'); });
    bindToolbarWheel(mode, direction => setToolbarGroup(toolbarGroupAfter(TOOLBAR_GROUP_IDS, toolbarGroup, -direction)));
    toolbar.querySelectorAll('[data-pvc-goto]').forEach(item => item.addEventListener('click', event => {
      event.stopPropagation(); setToolbarGroup(item.getAttribute('data-pvc-goto')); closeToolbarPopover(true);
    }));
    // Accessibility: each switch flips the classic checkbox, so both layouts and the frame bridge stay in step.
    // Easy-read is the classic panel; its Accessibility section is opened so the way back is in view.
    for (const [key, , , tip] of TOOLBAR_A11Y) {
      const button = byId(`pvc-tb-a11y-${key}`);
      setUiTip(button, tip);
      button.addEventListener('click', event => {
        event.stopPropagation(); resetIdleTimer(popup);
        if (key !== 'easyRead') { byId(`pvc-a11y-${key}`)?.click(); scheduleToolbarSync(); return; }
        setHudLayout('classic');
        byId('pvc-tab-settings')?.click();
        const details = byId('pvc-accessibility'); if (details) details.open = true;
        byId('pvc-layout-easyread-toggle')?.focus();
      });
    }
    toolbar.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (toolbarOpenPopover) { event.stopPropagation(); closeToolbarPopover(true); }
      else if (!byId('pvc-tb-bubble').hidden) { event.stopPropagation(); hideToolbarBubbleNow(); brand.focus(); }
    });

    // Classic Accessibility leads the list with the Easy-read switch: on is this panel, off returns to the toolbar.
    const accessibility = byId('pvc-accessibility');
    if (accessibility) {
      const row = document.createElement('label'); row.className = 'pvc-setting-row';
      const caption = document.createElement('span'); setUiText(caption, 'Kolay okunur düzen');
      const control = document.createElement('span'); control.className = 'pvc-switch';
      const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.id = 'pvc-layout-easyread-toggle'; checkbox.setAttribute('role', 'switch');
      const track = document.createElement('span'); track.className = 'pvc-switch-track'; track.setAttribute('aria-hidden', 'true');
      control.appendChild(checkbox); control.appendChild(track); row.appendChild(caption); row.appendChild(control);
      accessibility.insertBefore(row, accessibility.querySelector('summary').nextSibling);
      checkbox.addEventListener('change', event => { event.stopPropagation(); setHudLayout(checkbox.checked ? 'classic' : 'toolbar'); resetIdleTimer(popup); });
    }

    new MutationObserver(records => {
      if (records.every(record => toolbar.contains(record.target))) return;
      scheduleToolbarSync(); scheduleEasyReadRangePaint();
    }).observe(popup, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'aria-pressed', 'style', 'hidden', 'disabled'] });
    popup.addEventListener('input', event => { if (event.target?.classList?.contains('pvc-range-slider')) scheduleEasyReadRangePaint(); });
    scheduleEasyReadRangePaint();
    window.addEventListener('resize', () => applyToolbarLayout());
    localizeUi(toolbar);
    setToolbarGroup(toolbarGroup);
  }

  function buildPvcPopup() {
    let popup = document.getElementById('pvc-controller-popup');
    if (popup) return popup;

    popup = document.createElement('div');
    popup.id = 'pvc-controller-popup';
    popup.className = 'pvc-floating-menu';
    popup.setAttribute('role', 'region');
    setUiAttribute(popup, 'aria-label', 'FilmDeck Denetim Masası');
    popup.setAttribute('tabindex', '0');

    setUiMarkup(popup, `
      <div id="pvc-drag-header" class="pvc-menu-header" title="Sürüklemek için basılı tutun (Kenarlara 16px yaklaşınca mıknatıslı hizalanır)">
        <div class="pvc-menu-brand" title="FilmDeck v${EXTENSION_VERSION}">
          <span id="pvc-brand-text" class="pvc-menu-title">FilmDeck</span>
        </div>
        <div class="pvc-header-actions">
          <button id="pvc-pip-btn" class="pvc-icon-btn" title="Resim İçinde Resim (PiP) Aç/Kapat (Alt+P)" aria-label="Resim İçinde Resim">${uiIcon('pip')}</button>
          <button id="pvc-hotkeys-toggle-btn" class="pvc-icon-btn pvc-btn-active" title="Klavye Kısayolları Aktif (Kapatmak için tıklayın)" aria-label="Klavye Kısayolları">${uiIcon('keyboard')}</button>
          <button id="pvc-collapse-btn" class="pvc-icon-btn" title="Paneli Küçült / Büyüt" aria-label="Paneli Küçült veya Büyüt">${uiIcon('minus')}</button>
          <button id="pvc-close-popup-btn" class="pvc-icon-btn pvc-close" title="Kapat (Ctrl+Shift+S)" aria-label="Denetim Masasını Kapat">${uiIcon('close')}</button>
        </div>
      </div>

      <label class="pvc-language-row" title="Dil seçimi yalnızca bu sayfa açıkken tutulur.">
        <span>${uiIcon('globe')} <span>Dil</span></span>
        <select id="pvc-language-select" aria-label="Dil">
          <option value="tr" lang="tr" data-pvc-i18n-skip>Türkçe</option>
          <option value="en" lang="en" data-pvc-i18n-skip>English</option>
        </select>
      </label>

      <!-- Küçültülmüş (Collapsed Mini-Pill) Detaylı Bilgi ve Hızlı Kontrol Barı (Madde 6) -->
      <div id="pvc-collapsed-summary-bar">
        <div class="pvc-mini-metrics-row">
          <span id="pvc-mini-res-val" style="color: var(--pvc-accent-ink, #92bfd5);">${uiLabel('video', '---')}</span>
          <span id="pvc-mini-speed-val" style="color: var(--pvc-text, #edf2f3);">${uiLabel('speed', '1.0x')}</span>
          <span id="pvc-mini-vol-val" style="color: var(--pvc-success, #34d399);">${uiLabel('volume', '%100 (S)')}</span>
          <span id="pvc-mini-adapter-val" style="color: var(--pvc-accent-ink, #92bfd5); font-size: 9.5px;"><span id="pvc-mini-drm-icon" style="display:none;">${uiIcon('shield')}</span><span data-pvc-ui-label>Generic</span></span>
        </div>
        <div class="pvc-mini-quick-controls">
          <button id="pvc-mini-seek-m10" class="pvc-action-btn" title="10s Geri">${uiLabel('rewind', '-10s')}</button>
          <button id="pvc-mini-play-pause" class="pvc-action-btn" title="Oynat / Duraklat">${uiLabel('play', 'Oynat')}</button>
          <button id="pvc-mini-seek-p10" class="pvc-action-btn" title="10s İleri">${uiLabel('forward', '+10s')}</button>
          <button id="pvc-mini-pip-btn" class="pvc-action-btn" title="PiP Aç/Kapat">${uiLabel('pip', 'PiP')}</button>
        </div>
      </div>

      <!-- Canlı Render Çözünürlüğü Rozeti -->
      <div id="pvc-realtime-res-container" class="pvc-info-bar" title="Oynatıcıda o an işlenen video piksel boyutu">
        <span id="pvc-realtime-res-badge" class="pvc-info-value" aria-live="polite">
          ${uiLabel('video', 'Gerçek: Ölçülüyor...')}
        </span>
        <button id="pvc-refresh-res-btn" class="pvc-mini-btn pvc-mini-icon" title="Çözünürlük ve Paketleri Yenile">${uiIcon('refresh')}</button>
      </div>

      <!-- Basamaklı Adaptör Durumu & Manuel Seçici Barı -->
      <div id="pvc-adapter-bar" class="pvc-info-bar">
        <div class="pvc-info-group">
          <span class="pvc-info-label">Adaptör:</span>
          <span id="pvc-active-adapter-badge" class="pvc-val-badge">Otomatik</span>
        </div>
        <button id="pvc-change-adapter-btn" class="pvc-mini-btn" title="Adaptör Listesini Aç ve Değiştir">${uiLabel('chevron', 'Değiştir')}</button>
      </div>

      <label class="pvc-video-target-row"><span>Video hedefi</span><select id="pvc-video-target" aria-label="Video hedefi"><option value="auto">Otomatik seçim</option></select></label>

      <!-- DRM Koruma Rozeti -->
      <button type="button" id="pvc-drm-status-badge" class="pvc-alert pvc-alert-warning" style="display: none;">
        <span>${uiLabel('shield', 'DRM Korumalı Akış (Güvenli Mod)')}</span>
      </button>

      <!-- Sürekli kare kaybı önerisi: yalnız kullanıcı yanıtlarsa bir şey değişir -->
      <div id="pvc-frame-loss-notice" class="pvc-hide-on-collapse" role="status" style="display: none;">
        <p id="pvc-frame-loss-text"></p>
        <div class="pvc-frame-loss-actions">
          <button type="button" id="pvc-frame-loss-yes" class="pvc-chip-btn">Evet</button>
          <button type="button" id="pvc-frame-loss-no" class="pvc-chip-btn">Hayır</button>
        </div>
      </div>

      <!-- Video Bulunamadı Uyarısı -->
      <div id="pvc-no-video-alert" class="pvc-alert pvc-alert-danger" style="display: none;">
        <div class="pvc-alert-title">${uiLabel('warning', 'Aktif Oynatıcı Bekleniyor')}</div>
        <div class="pvc-alert-text">Sayfadaki video henüz başlamadı veya farklı bir çerçeve içinde.</div>
        <div class="pvc-alert-actions">
          <button id="pvc-rescan-btn" class="pvc-mini-btn pvc-mini-btn-strong">${uiLabel('refresh', 'Yeniden Tara')}</button>
          <button id="pvc-quick-report-btn" class="pvc-mini-btn">${uiLabel('report', 'Teşhis Raporu')}</button>
        </div>
      </div>

      <!-- 1. BÖLÜM: Oynatma Hızı & Sarma -->
      <div class="pvc-menu-section" id="pvc-section-speed">
        <div class="pvc-section-header" data-target="pvc-content-speed">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('speed', 'Oynatma Hızı & Sarma')}</span>
          </div>
          <span id="pvc-hdr-speed-badge" class="pvc-val-badge">1.0x</span>
        </div>
        <div id="pvc-content-speed" class="pvc-section-content">
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound">0.25x</span>
            <input type="range" id="pvc-speed-slider" aria-label="Oynatma hızı" min="0.25" max="3.0" step="0.25" value="1.0" class="pvc-range-slider" title="Çift tıklayarak 1.0x değerine sıfırlayabilirsiniz ([ / ])" />
            <span class="pvc-slider-bound">3.0x</span>
          </div>
          <div class="pvc-quick-speed-buttons">
            <button class="pvc-chip-btn" data-speed="1.0">1.0x</button>
            <button class="pvc-chip-btn" data-speed="1.25">1.25x</button>
            <button class="pvc-chip-btn" data-speed="1.5">1.5x</button>
            <button class="pvc-chip-btn" data-speed="2.0">2.0x</button>
          </div>
          <div class="pvc-btn-grid-4" style="margin-top: 6px;">
            <button id="pvc-seek-m30" class="pvc-action-btn">${uiLabel('rewind', '-30s')}</button>
            <button id="pvc-seek-m10" class="pvc-action-btn">${uiLabel('rewind', '-10s')}</button>
            <button id="pvc-seek-p10" class="pvc-action-btn">${uiLabel('forward', '+10s')}</button>
            <button id="pvc-seek-p30" class="pvc-action-btn">${uiLabel('forward', '+30s')}</button>
          </div>
        </div>
      </div>

      <!-- 2. BÖLÜM: Ses Düzeyi (%0 - %300 Booster) & Stereo/Mono (Madde 8) -->
      <div class="pvc-menu-section" id="pvc-section-audio">
        <div class="pvc-section-header" data-target="pvc-content-audio">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('volume', 'Ses Seviyesi & Kanallar')}</span>
          </div>
          <div style="display: flex; gap: 4px; align-items: center;">
            <span id="pvc-hdr-audio-badge" class="pvc-val-badge">STEREO</span>
            <span id="pvc-hdr-volume-badge" class="pvc-val-badge">%100</span>
          </div>
        </div>
        <div id="pvc-content-audio" class="pvc-section-content">
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound">%0</span>
            <input type="range" id="pvc-volume-slider" aria-label="Ses" min="0" max="300" step="5" value="100" class="pvc-range-slider pvc-gain-normal" title="Ses (%0-%300 Güçlendirici) • Çift tıklayarak %100'e sıfırlayın" />
            <span class="pvc-slider-bound" style="color: var(--pvc-danger, #f43f5e);" title="Maksimum %300 Ses Güçlendirici">%300</span>
          </div>
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px; margin-top: 4px;">
            <div class="pvc-quick-speed-buttons" style="flex: 1 1 100%;">
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="0">%0</button>
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="100">%100</button>
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="200">%200</button>
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="300">%300</button>
            </div>
            <div class="pvc-segment" role="group" aria-label="Ses kanalı">
              <button id="pvc-audio-stereo-btn" class="pvc-audio-mode-btn pvc-audio-active" title="Stereo (M)">${uiLabel('headphones', 'Stereo')}</button>
              <button id="pvc-audio-mono-btn" class="pvc-audio-mode-btn" title="Mono (M)">${uiLabel('monoSource', 'Mono')}</button>
            </div>
          </div>
          <label id="pvc-audio-tracks-row" class="pvc-video-target-row pvc-media-track-row" hidden><span>Ses parçası</span><select id="pvc-audio-tracks-select" aria-label="Ses parçası"></select></label>
        </div>
      </div>

      <!-- 3. BÖLÜM: Akış Paket Kaliteleri -->
      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-quality">
        <div class="pvc-section-header" data-target="pvc-content-quality">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('video', 'Akış Paket Kaliteleri')}</span>
          </div>
          <span id="pvc-quality-count-badge" class="pvc-val-badge">Paketler...</span>
        </div>
        <div id="pvc-content-quality" class="pvc-section-content">
          <div id="pvc-dynamic-quality-container" class="pvc-quality-chips"></div>
          <p id="pvc-quality-status" class="pvc-settings-note" aria-live="polite">Kalite isteği yok.</p>
          <button type="button" id="pvc-puhu-retry-source-btn" class="pvc-action-btn" hidden title="Alternatif 1080p kaynağını yeniden dener; gerekirse sayfayı yeniler. Yenileme bellek içi ayarları ve altyazıları sıfırlar.">${uiLabel('refresh', '1080p kaynağını yeniden dene')}</button>
        </div>
      </div>

      <!-- 4. BÖLÜM: Görüntü Filtreleri & Gece Kalkanı (Madde 3) -->
      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-filters">
        <div class="pvc-section-header" data-target="pvc-content-filters">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('sliders', 'Görüntü Filtreleri & Gece Kalkanı')}</span>
          </div>
          <span id="pvc-hdr-filter-badge" class="pvc-val-badge">Standart</span>
        </div>
        <div id="pvc-content-filters" class="pvc-section-content">
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound" title="Parlaklık">${uiIcon('sun')}</span>
            <input type="range" id="pvc-filter-brightness" aria-label="Parlaklık" min="50" max="150" step="5" value="100" class="pvc-range-slider" title="Parlaklık (%50-%150) • Çift tıkla sıfırla" />
            <span id="pvc-val-brightness" class="pvc-slider-bound">%100</span>
          </div>
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound" title="Kontrast">${uiIcon('contrast')}</span>
            <input type="range" id="pvc-filter-contrast" aria-label="Kontrast" min="50" max="150" step="5" value="100" class="pvc-range-slider" title="Kontrast (%50-%150) • Çift tıkla sıfırla" />
            <span id="pvc-val-contrast" class="pvc-slider-bound">%100</span>
          </div>
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound" title="Doygunluk">${uiIcon('palette')}</span>
            <input type="range" id="pvc-filter-saturate" aria-label="Doygunluk" min="0" max="200" step="10" value="100" class="pvc-range-slider" title="Doygunluk (%0-%200) • Çift tıkla sıfırla" />
            <span id="pvc-val-saturate" class="pvc-slider-bound">%100</span>
          </div>
          <button id="pvc-btn-night-shield" class="pvc-switch-btn" role="switch" aria-checked="false" title="Mavi ışığı azaltan sıcak Gece Kalkanı">${uiLabel('moon', 'Gece Modu')}</button>
          <button id="pvc-btn-invert-color" class="pvc-switch-btn" role="switch" aria-checked="false" title="Renkleri ters çevir">${uiLabel('contrast', 'Ters Renk')}</button>
          <button id="pvc-btn-reset-filters" class="pvc-action-btn pvc-full-btn" title="Tüm filtreleri sıfırla">${uiLabel('reset', 'Sıfırla')}</button>
        </div>
      </div>

      <!-- 5. BÖLÜM: Bellek İçi Harici Altyazı (.srt / .vtt) & Senkron (Madde 4) -->
      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-subtitles">
        <div class="pvc-section-header" data-target="pvc-content-subtitles">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('subtitles', 'Harici Altyazı & Senkron')}</span>
          </div>
          <span id="pvc-sub-offset-badge" class="pvc-val-badge">0ms</span>
        </div>
        <div id="pvc-content-subtitles" class="pvc-section-content">
          <input type="file" id="pvc-sub-file-input" accept=".srt,.vtt" style="display: none !important;" />
          <button id="pvc-sub-load-btn" class="pvc-action-btn pvc-full-btn" title="RAM üzerinden .srt veya .vtt dosyası yükle">${uiLabel('folder', '.SRT / .VTT Yükle')}</button>
          <button id="pvc-sub-toggle-btn" class="pvc-switch-btn pvc-active" role="switch" aria-checked="true" title="Altyazı katmanını göster/gizle">${uiLabel('eye', 'Altyazı: Açık')}</button>
          <label id="pvc-sub-tracks-row" class="pvc-video-target-row pvc-media-track-row" hidden><span>Videonun kendi altyazısı</span><select id="pvc-sub-tracks-select" aria-label="Videonun kendi altyazısı"></select></label>
          <div id="pvc-sub-status-text" class="pvc-status-line">
            Yüklü altyazı yok (Sıfır Depolama RAM Modu)
          </div>
          <p id="pvc-sub-why" class="pvc-settings-note" hidden></p>
          <div class="pvc-btn-grid-3">
            <button id="pvc-sub-sync-m100" class="pvc-action-btn" title="Altyazıyı 100ms geri çek">${uiLabel('rewind', '-100ms')}</button>
            <button id="pvc-sub-sync-reset" class="pvc-action-btn" title="Senkron kaymasını sıfırla">${uiLabel('reset', '0ms Sıfırla')}</button>
            <button id="pvc-sub-sync-p100" class="pvc-action-btn" title="Altyazıyı 100ms ileri al">${uiLabel('forward', '+100ms')}</button>
          </div>
          <div class="pvc-sub-drift" aria-label="Zamanla kayma düzeltmesi">
            <p id="pvc-sub-drift-status" class="pvc-settings-note">Altyazı zamanla kayıyorsa: doğruyken 1. noktayı kaydedin, kayınca − / + ile düzeltip 2. noktayı kaydedin.</p>
            <div class="pvc-btn-grid-2">
              <button id="pvc-sub-drift-mark" class="pvc-action-btn">${uiLabel('pin', '1. noktayı kaydet')}</button>
              <button id="pvc-sub-drift-cancel" class="pvc-action-btn" data-pvc-drift-action="cancel" hidden>Vazgeç</button>
            </div>
          </div>
          <details id="pvc-sub-jump" class="pvc-sub-appearance">
            <summary>Kaymayı yaz veya satır seç</summary>
            <label class="pvc-sub-field"><span>Kaymayı yaz (− erken, + geç)</span>
              <span class="pvc-sub-field-row"><input type="text" id="pvc-sub-offset-input" class="pvc-sub-input" placeholder="örn. -41:35 veya +2.5" autocomplete="off" spellcheck="false" /><button id="pvc-sub-offset-apply" class="pvc-action-btn">Uygula</button></span></label>
            <label class="pvc-sub-field"><span>Şu an bu satır</span>
              <input type="search" id="pvc-sub-line-search" class="pvc-sub-input" placeholder="Duyduğunuz bir kelimeyi yazın" autocomplete="off" spellcheck="false" /></label>
            <div id="pvc-sub-lines" class="pvc-sub-lines" role="listbox" aria-label="Altyazı satırları"></div>
            <p class="pvc-settings-note">Şu an duyduğunuz satırı seçin; altyazı o satırdan devam eder.</p>
          </details>
          <details class="pvc-sub-appearance">
            <summary>Altyazı görünümü</summary>
            <label>Yazı boyutu <output id="pvc-sub-fontSize-value">20px</output><input id="pvc-sub-fontSize" type="range" min="12" max="48" value="20" class="pvc-range-slider" /></label>
            <label>Alt kenardan uzaklık <output id="pvc-sub-bottom-value">%8</output><input id="pvc-sub-bottom" type="range" min="0" max="40" value="8" class="pvc-range-slider" /></label>
            <label>Arka plan opaklığı <output id="pvc-sub-background-value">%82</output><input id="pvc-sub-background" type="range" min="0" max="100" value="82" class="pvc-range-slider" /></label>
            <label>Yazı rengi <select id="pvc-sub-color"><option value="white">Beyaz</option><option value="yellow">Sarı</option></select></label>
            <button id="pvc-sub-appearance-reset" class="pvc-action-btn">${uiLabel('reset', 'Görünümü sıfırla')}</button>
            <p class="pvc-settings-note">Yazı boyutu katmanda uygulanır; yerel tam ekran/PiP yazısını tarayıcı yönetir.</p>
          </details>
        </div>
      </div>

      <!-- Footer: Ping, Rehber/Kısayollar ve Teşhis -->
      <div class="pvc-menu-footer" id="pvc-menu-footer">
        <button id="pvc-ping-btn" class="pvc-footer-btn pvc-btn-emerald" data-pvc-tip="Medya sunucusunun HTTP yanıt süresini gösterir; ağ pingi değildir. Her sitede ölçülemez.">${uiLabel('signal', 'CDN yanıtı')}</button>
        <button id="pvc-perms-btn" class="pvc-footer-btn pvc-btn-sky" title="Klavye Kısayolları & İzin Rehberi">${uiLabel('keyboard', 'Kısayollar')}</button>
        <button id="pvc-report-err-btn" class="pvc-footer-btn pvc-btn-amber" title="Zenginleştirilmiş teşhis paketini aç">${uiLabel('report', 'Teşhis')}</button>
      </div>
      <div id="pvc-brand-footer" class="pvc-brand-footer pvc-hide-on-collapse" title="by NOk">
        <span class="pvc-maker-prefix">by</span>
        <span id="pvc-footer-brand-text" class="pvc-menu-title">NOk</span>
      </div>
    `);

    // Local brand images keep a text fallback when the asset or page CSP blocks loading.
    for (const brand of [
      { selector: '.pvc-menu-brand', url: FILMDECK_LOGO_URL, alt: 'FilmDeck', className: 'pvc-product-logo', fallback: '#pvc-brand-text' },
      { selector: '#pvc-brand-footer', url: NOK_LOGO_URL, alt: 'NOk', className: 'pvc-brand-logo', fallback: '#pvc-footer-brand-text' }
    ]) {
      if (!/^(chrome|moz)-extension:\/\//.test(brand.url)) continue;
      const brandEl = popup.querySelector(brand.selector);
      if (brandEl) {
        const logoImg = document.createElement('img');
        logoImg.className = brand.className;
        logoImg.alt = brand.alt;
        logoImg.draggable = false; // Başlıktaki mousedown sürüklemesini tarayıcının yerel resim sürüklemesi bozmasın
        logoImg.addEventListener('load', () => {
          if (brand.className === 'pvc-product-logo') {
            brandEl.classList.add('pvc-product-ready');
          }
          const t = popup.querySelector(brand.fallback); if (t) t.style.display = 'none';
        });
        logoImg.addEventListener('error', () => {
          logoImg.remove();
          brandEl.classList.remove('pvc-product-ready');
          const fallback = popup.querySelector(brand.fallback);
          if (fallback) fallback.style.removeProperty('display');
        });
        logoImg.src = brand.url;
        brandEl.insertBefore(logoImg, popup.querySelector(brand.fallback));
      }
    }

    getActiveContainer().appendChild(popup);
    popup.setAttribute('lang', uiLanguage);
    localizeUi(popup);
    const languageSelect = popup.querySelector('#pvc-language-select');
    languageSelect.value = uiLanguage;
    languageSelect.addEventListener('change', e => {
      e.stopPropagation();
      setUiLanguage(languageSelect.value);
      resetIdleTimer(popup);
      clampPopupToViewport(popup);
    });
    const videoTarget = popup.querySelector('#pvc-video-target');
    videoTarget.addEventListener('change', e => {
      e.stopPropagation();
      if (remotePresentation) { remoteControl('target', videoTarget.value === 'auto' ? -1 : Number(videoTarget.value)); return; }
      const candidate = videoTarget.__nokVideos?.[Number(videoTarget.value)];
      controlledVideo = videoTarget.value !== 'auto' && candidate?.isConnected !== false ? candidate || null : null;
      renderDynamicQualityButtons(); updateRealtimeResolutionBadge(); resetIdleTimer(popup);
    });
    updateVideoTargetControls();

    // Olay İzolasyonu (e.stopPropagation). keypress too: a site listening for it on the page would otherwise
    // see what is typed into the panel's fields (N-035 F2); keydown and keyup were already kept inside.
    ['click', 'pointerdown', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'keydown', 'keypress', 'keyup'].forEach(evtType => {
      popup.addEventListener(evtType, (e) => {
        e.stopPropagation();
      }, { capture: false });
    });

    const dragHeader = popup.querySelector('#pvc-drag-header');
    makeDraggable(popup, dragHeader);

    popup.addEventListener('focusin', () => resetIdleTimer(popup));
    popup.addEventListener('focusout', () => resetIdleTimer(popup));
    popup.addEventListener('pointerdown', () => { popup.__nokKeyboardFocus = false; resetIdleTimer(popup); });
    popup.addEventListener('keydown', () => { popup.__nokKeyboardFocus = true; resetIdleTimer(popup); });
    popup.addEventListener('mouseenter', () => resetIdleTimer(popup));
    popup.addEventListener('mouseleave', () => resetIdleTimer(popup));
    bindTooltips(popup);
    popup.addEventListener('mousemove', () => resetIdleTimer(popup));
    popup.addEventListener('mousedown', () => resetIdleTimer(popup));

    window.addEventListener('mousemove', () => {
      if (popup && popup.style.display !== 'none') {
        if (popup.classList.contains('pvc-idle-hidden')) {
          popup.classList.remove('pvc-idle-hidden');
          popup.classList.add('pvc-idle-semi');
        }
        resetIdleTimer(popup);
      }
    }, { passive: true });

    // Akordeon Başlıkları (Çoklu açık kalabilir - Madde 7)
    popup.querySelectorAll('.pvc-section-header').forEach(header => {
      header.setAttribute('role', 'button');
      header.setAttribute('tabindex', '0');
      header.setAttribute('aria-controls', header.getAttribute('data-target'));
      header.setAttribute('aria-expanded', String(!header.closest('.pvc-menu-section').classList.contains('pvc-section-collapsed')));
      header.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); header.click(); }
      });
      header.addEventListener('click', (e) => {
        e.stopPropagation();
        resetIdleTimer(popup);
        const section = header.closest('.pvc-menu-section');
        if (section) {
          section.classList.toggle('pvc-section-collapsed');
          header.setAttribute('aria-expanded', String(!section.classList.contains('pvc-section-collapsed')));
          clampPopupToViewport(popup);
        }
      });
    });

    // PiP ve Kısayol Anahtarı Butonları
    popup.querySelector('#pvc-pip-btn').onclick = (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      togglePictureInPicture();
    };

    const hkBtn = popup.querySelector('#pvc-hotkeys-toggle-btn');
    hkBtn.onclick = (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      hotkeysEnabled = !hotkeysEnabled;
      if (remotePresentation) remoteControl('hotkeys', hotkeysEnabled);
      hkBtn.classList.toggle('pvc-btn-active', hotkeysEnabled);
      hkBtn.setAttribute('aria-pressed', String(hotkeysEnabled));
      setUiAttribute(hkBtn, 'title', hotkeysEnabled ? 'Klavye Kısayolları Aktif (Kapatmak için tıklayın)'
        : 'Klavye Kısayolları Devre Dışı (Açmak için tıklayın)');
      showToast(hotkeysEnabled ? 'Klavye Kısayolları Aktif' : 'Klavye Kısayolları Devre Dışı');
    };

    // Küçültülmüş Mini-Bar Hızlı Butonları (Madde 6)
    popup.querySelector('#pvc-mini-seek-m10').onclick = (e) => { e.stopPropagation(); seekBy(-10); };
    popup.querySelector('#pvc-mini-seek-p10').onclick = (e) => { e.stopPropagation(); seekBy(10); };
    popup.querySelector('#pvc-mini-pip-btn').onclick = (e) => { e.stopPropagation(); togglePictureInPicture(); };
    popup.querySelector('#pvc-mini-play-pause').onclick = (e) => {
      e.stopPropagation();
      const button = e.currentTarget, nowPaused = togglePlayback();
      if (nowPaused === null) return;
      // Rebuilt through setUiMarkup: assigning outerHTML is refused on pages with Trusted Types.
      setUiMarkup(button, uiLabel(nowPaused ? 'play' : 'pause', nowPaused ? 'Oynat' : 'Duraklat'));
      localizeUi(button);
    };

    // Hız Slider + Çift Tıkla Sıfırlama (Madde 8)
    const speedSlider = popup.querySelector('#pvc-speed-slider');
    speedSlider.addEventListener('input', (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      setSpeed(parseFloat(e.target.value));
    });
    speedSlider.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      setSpeed(1.0);
    });

    popup.querySelectorAll('.pvc-chip-btn[data-speed]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        resetIdleTimer(popup);
        setSpeed(parseFloat(btn.getAttribute('data-speed')));
      };
    });

    // Ses Slider (%0 - %300) + Görsel Renk Geçişi + Çift Tıkla Sıfırlama (Madde 8)
    const volumeSlider = popup.querySelector('#pvc-volume-slider');
    updateVolumeSliderVisualGain(volumeSlider, currentAudioVolumePercent);
    volumeSlider.addEventListener('input', (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      setAudioVolume(parseInt(e.target.value, 10));
    });
    volumeSlider.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      setAudioVolume(100);
    });

    popup.querySelectorAll('.pvc-vol-preset-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        resetIdleTimer(popup);
        setAudioVolume(parseInt(btn.getAttribute('data-vol'), 10));
      };
    });

    popup.querySelector('#pvc-audio-stereo-btn').onclick = (e) => { e.stopPropagation(); setAudioMode('stereo'); };
    popup.querySelector('#pvc-audio-mono-btn').onclick = (e) => { e.stopPropagation(); setAudioMode('mono'); };

    // Sarma Butonları
    popup.querySelector('#pvc-seek-m30').onclick = (e) => { e.stopPropagation(); seekBy(-30); };
    popup.querySelector('#pvc-seek-m10').onclick = (e) => { e.stopPropagation(); seekBy(-10); };
    popup.querySelector('#pvc-seek-p10').onclick = (e) => { e.stopPropagation(); seekBy(10); };
    popup.querySelector('#pvc-seek-p30').onclick = (e) => { e.stopPropagation(); seekBy(30); };

    // Görüntü Filtreleri Kontrolleri + Çift Tıkla Sıfırlama (Madde 3 & 8)
    const bindFilterSlider = (id, key) => {
      const el = popup.querySelector(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
        e.stopPropagation();
        resetIdleTimer(popup);
        videoFilterState[key] = parseInt(e.target.value, 10);
        scheduleVideoFilterUpdate();
      });
      el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        videoFilterState[key] = 100;
        scheduleVideoFilterUpdate();
        showToast('Filtre %100 değerine sıfırlandı');
      });
    };
    bindFilterSlider('#pvc-filter-brightness', 'brightness');
    bindFilterSlider('#pvc-filter-contrast', 'contrast');
    bindFilterSlider('#pvc-filter-saturate', 'saturate');

    popup.querySelector('#pvc-btn-night-shield').onclick = (e) => {
      e.stopPropagation();
      videoFilterState.nightShield = !videoFilterState.nightShield;
      scheduleVideoFilterUpdate();
      showToast(videoFilterState.nightShield ? 'Gece Kalkanı Aktif' : 'Gece Kalkanı Kapatıldı');
    };

    popup.querySelector('#pvc-btn-invert-color').onclick = (e) => {
      e.stopPropagation();
      videoFilterState.invert = !videoFilterState.invert;
      scheduleVideoFilterUpdate();
      showToast(videoFilterState.invert ? 'Ters Renk Modu Aktif' : 'Ters Renk Kapatıldı');
    };

    popup.querySelector('#pvc-btn-reset-filters').onclick = (e) => {
      e.stopPropagation();
      resetVideoFilters();
    };

    // Harici Altyazı Kontrolleri (Madde 4)
    const subFileInput = popup.querySelector('#pvc-sub-file-input');
    const subStatusText = popup.querySelector('#pvc-sub-status-text');
    const subToggleBtn = popup.querySelector('#pvc-sub-toggle-btn');

    popup.querySelector('#pvc-sub-load-btn').onclick = (e) => {
      e.stopPropagation();
      subFileInput.click();
    };

    subFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (remotePresentation && file.size > 4000000) { subFileInput.value = ''; showToast('Altyazı dosyası gömülü oynatıcı için çok büyük.'); return; }
      const reader = new FileReader();
      reader.onload = (loadEvt) => {
        const bytes = loadEvt.target && loadEvt.target.result;
        const decoded = bytes instanceof ArrayBuffer
          ? decodeSubtitleBytes(new Uint8Array(bytes), subtitleLanguageHints(file.name, [document.documentElement?.lang, ...(navigator.languages || [])]))
          : null;
        const content = decoded?.text;
        if (typeof content === 'string') {
          const parsedCues = parseSrtOrVttContent(content);
          subFileInput.value = '';
          if (parsedCues.length === 0) {
            subtitleLoadStatus = 'empty';
            addDiagnosticLog('WARN', 'SUBTITLE_PARSE_EMPTY');
            if (subStatusText) {
              setUiText(subStatusText, 'Geçerli altyazı satırı okunamadı. SRT/VTT biçimini kontrol edin.');
              subStatusText.style.color = 'var(--pvc-danger, #f43f5e)';
            }
            showToast('Altyazı yüklenemedi: geçerli zamanlanmış satır bulunamadı.');
            return;
          }
          customSubtitleCues = parsedCues;
          // Loading a file is an explicit request to show it, even after a previous hide.
          subtitleOverlayEnabled = true;
          subToggleBtn.classList.add('pvc-active');
          setUiText(subToggleBtn, 'Altyazı: Açık', 'eye');
          subtitleLoadStatus = 'loaded';
          addDiagnosticLog('INFO', 'SUBTITLE_LOADED');
          subtitleFileName = file.name;
          resetSubtitleTiming();
          setUiText(document.getElementById('pvc-sub-offset-badge'), '0ms');
          updateSubtitleDriftControls();
          if (subStatusText) {
            setUiText(subStatusText, `${subtitleFileName} (${customSubtitleCues.length} satır RAM'de)`);
            subStatusText.style.color = 'var(--pvc-success, #34d399)';
          }
          const { video } = findVideoAndPlayer();
          if (remotePresentation) {
            setUiText(subStatusText, 'Altyazı aktarılıyor...');
            remoteControl('subtitle-load', parsedCues).then(reply => {
              if (!reply.ok) showToast('Gömülü oynatıcı bu isteği uygulayamadı.');
              else showToast(`Altyazı Yüklendi: ${parsedCues.length} satır`);
            });
            return;
          } else if (video) {
            monitorVideoResolution(video);
            injectNativeTextTrackCues(video);
            renderCustomSubtitleCue(video);
          }
          showToast(`Altyazı Yüklendi: ${customSubtitleCues.length} satır`);
        }
      };
      reader.onerror = () => {
        subtitleLoadStatus = 'read-error';
        addDiagnosticLog('WARN', 'SUBTITLE_READ_FAILED');
        subFileInput.value = '';
        if (subStatusText) {
          setUiText(subStatusText, 'Altyazı dosyası okunamadı.');
          subStatusText.style.color = 'var(--pvc-danger, #f43f5e)';
        }
        showToast('Altyazı dosyası okunamadı.');
      };
      reader.readAsArrayBuffer(file);
    });

    subToggleBtn.onclick = (e) => {
      e.stopPropagation();
      subtitleOverlayEnabled = !subtitleOverlayEnabled;
      subToggleBtn.classList.toggle('pvc-active', subtitleOverlayEnabled); subToggleBtn.setAttribute('aria-checked', String(subtitleOverlayEnabled));
      setUiText(subToggleBtn, subtitleOverlayEnabled ? 'Altyazı: Açık' : 'Altyazı: Gizli', subtitleOverlayEnabled ? 'eye' : 'eyeOff');
      if (remotePresentation) { remoteControl('subtitle-visible', subtitleOverlayEnabled); return; }
      const { video } = findVideoAndPlayer();
      if (video) {
        injectNativeTextTrackCues(video);
        renderCustomSubtitleCue(video);
      }
    };

    popup.querySelector('#pvc-sub-sync-m100').onclick = (e) => { e.stopPropagation(); shiftSubtitleSync(-100); };
    for (const key of ['fontSize', 'bottom', 'background', 'color']) {
      const input = popup.querySelector(`#pvc-sub-${key}`);
      input.value = String(subtitleAppearance[key]);
      input.addEventListener(key === 'color' ? 'change' : 'input', e => {
        e.stopPropagation(); resetIdleTimer(popup);
        setSubtitleAppearance(key, key === 'color' ? input.value : Number(input.value));
      });
    }
    popup.querySelector('#pvc-sub-appearance-reset').onclick = e => {
      e.stopPropagation();
      for (const [key, value] of Object.entries({ fontSize: 20, bottom: 8, background: 82, color: 'white' })) setSubtitleAppearance(key, value);
    };
    popup.querySelector('#pvc-sub-sync-p100').onclick = (e) => { e.stopPropagation(); shiftSubtitleSync(100); };
    popup.querySelector('#pvc-sub-sync-reset').onclick = (e) => {
      e.stopPropagation();
      if (remotePresentation) { remoteControl('subtitle-offset', 0); return; }
      resetSubtitleTiming(); applySubtitleTiming();
      addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: 0 });
      showToast('Altyazı Senkronu Sıfırlandı (0ms)');
    };
    popup.querySelector('#pvc-sub-drift-mark').onclick = e => { e.stopPropagation(); markSubtitleSyncPoint(); };
    popup.querySelector('#pvc-sub-drift-cancel').onclick = e => {
      e.stopPropagation(); clearSubtitleDrift(e.currentTarget.getAttribute('data-pvc-drift-action') === 'cancel' ? 'cancel' : 'clear');
    };
    bindSubtitleOffsetInput(popup.querySelector('#pvc-sub-offset-input'), popup.querySelector('#pvc-sub-offset-apply'));
    bindSubtitleLinePicker(popup.querySelector('#pvc-sub-line-search'), popup.querySelector('#pvc-sub-lines'));
    popup.querySelector('#pvc-sub-jump').addEventListener('toggle', event => {
      if (event.target.open) renderSubtitleLines(popup.querySelector('#pvc-sub-lines'), popup.querySelector('#pvc-sub-line-search').value);
    });
    updateSubtitleDriftControls();

    // Çözünürlük, Adaptör, DRM ve Footer Butonları
    popup.querySelector('#pvc-refresh-res-btn').onclick = (e) => {
      e.stopPropagation();
      if (remotePresentation) { remoteControl('refresh'); return; }
      updateRealtimeResolutionBadge();
      renderDynamicQualityButtons();
      testCdnPing(true);
      showToast(`Güncellendi: ${lastObservedResolution}`);
    };

    popup.querySelector('#pvc-change-adapter-btn').onclick = (e) => {
      e.stopPropagation();
      showAdapterPickerModal();
    };

    popup.querySelector('#pvc-drm-status-badge').onclick = (e) => {
      e.stopPropagation();
      showDrmInfoModal();
    };

    popup.querySelector('#pvc-rescan-btn').onclick = (e) => {
      e.stopPropagation();
      if (remotePresentation) { remoteControl('refresh'); return; }
      const { video } = findVideoAndPlayer();
      if (video) {
        monitorVideoResolution(video);
        updateRealtimeResolutionBadge();
        renderDynamicQualityButtons();
        showToast('Video başarıyla yakalandı!');
      } else {
        showToast('Video henüz bulunamadı');
      }
    };

    popup.querySelector('#pvc-quick-report-btn').onclick = (e) => {
      e.stopPropagation();
      reportAnonymousError('NO_VIDEO_FOUND');
    };

    popup.querySelector('#pvc-ping-btn').onclick = async function (e) {
      e.stopPropagation();
      this.disabled = true;
      this.setAttribute('aria-busy', 'true');
      setUiText(this, 'Ölçülüyor...');
      appendUiLoader(this);
      let result = null;
      try {
        result = await testCdnPing(false);
      } catch (_) {
        // A failed measurement is shown like any other unmeasured result below.
      } finally {
        this.querySelector('.pvc-loading-grid')?.remove();
        this.disabled = false;
        this.setAttribute('aria-busy', 'false');
      }
      renderCdnButton(result);
    };

    popup.querySelector('#pvc-perms-btn').onclick = (e) => {
      e.stopPropagation();
      showPermissionsGuideModal();
    };

    popup.querySelector('#pvc-frame-loss-yes').onclick = (e) => { e.stopPropagation(); answerFrameLoss(true); };
    popup.querySelector('#pvc-frame-loss-no').onclick = (e) => { e.stopPropagation(); answerFrameLoss(false); };
    popup.querySelector('#pvc-report-err-btn').onclick = (e) => {
      e.stopPropagation();
      reportAnonymousError('USER_MANUAL_DIAGNOSTIC');
    };
    popup.querySelector('#pvc-puhu-retry-source-btn').onclick = retryPuhuSource;

    popup.querySelector('#pvc-close-popup-btn').onclick = (e) => {
      e.stopPropagation();
      popup.style.display = 'none';
      postHudSignal('PVC_HUD_CLOSED');
      if (remotePresentation || remoteSourceSession) clearRemoteSession();
    };

    // Küçültme / Genişletme (➖ / ➕) (Madde 6)
    popup.querySelector('#pvc-collapse-btn').onclick = (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      setHudCollapsed(!hudCollapsed);
      if (remotePresentation) remoteControl('hud-collapsed', hudCollapsed);
      else if (remoteSourceSession) publishRemoteSourceState();
      updateRealtimeResolutionBadge();
      clampPopupToViewport(popup);
    };

    setupHudNavigation(popup);
    setupCompactToolbar(popup);
    applyToolbarLayout();
    updateSubtitleAppearanceControls();
    if (!remotePresentation) syncLocalMediaHud();
    startQualityWatch();
    renderDynamicQualityButtons();
    updateCollapsedSummaryBar();
    bindMediaTrackControls(popup); mediaTrackSignature = ''; updateMediaTrackControls();
    return popup;
  }

  function togglePvcPopup() {
    if (remotePresentation || remoteSourceSession) { postHudSignal('PVC_HUD_CLOSED'); clearRemoteSession(); return; }
    if (frameProtocol && window.parent !== window && !isFullscreenMode()) { window.postMessage({ type: 'PVC_REQUEST_TOP_TOGGLE' }, '*'); return; }
    let popup = document.getElementById('pvc-controller-popup');
    const wasClosed = !popup || popup.style.display === 'none';
    if (!popup) {
      popup = buildPvcPopup();
    }
    syncFullscreenElements();
    popup.style.display = wasClosed ? 'block' : 'none';
    if (!wasClosed) { postHudSignal('PVC_HUD_CLOSED'); localVideoSeen = false; localSearchAfterLoss = false; }
    if (popup.style.display === 'block') {
      if (wasClosed) { resetPopupToDefaultPosition(popup); clearFrameLossOffer(); }
      clampPopupToViewport(popup);
      resetIdleTimer(popup);
      startQualityWatch();
      renderDynamicQualityButtons();
      updateRealtimeResolutionBadge();
      testCdnPing(true);

      const { video } = findVideoAndPlayer();
      window.postMessage({ type: video && video.readyState > 0 ? 'PVC_HUD_OPENED' : 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
      if (video && video.readyState > 0) {
        monitorVideoResolution(video);
        adoptMediaVolume(video);
        const slider = popup.querySelector('#pvc-speed-slider');
        const hdrSpeed = popup.querySelector('#pvc-hdr-speed-badge');
        // During an ad the media runs at a temporary 16x; the panel shows the user's own speed.
        const shownRate = adLifecycle.isActive(video) ? targetEnforcedPlaybackRate : (video.playbackRate || 1.0);
        if (slider) slider.value = shownRate.toString();
        if (hdrSpeed) setUiText(hdrSpeed, `${shownRate}x`);
        initAudioGraphForVideo(video);
      }
      showToast(`FilmDeck Aktif (v${EXTENSION_VERSION})`);
    }
  }

  if (window === window.top) {
    const platform = diagnosticPlatform(HOSTNAME);
    if (platform !== 'other') window.postMessage({ type: `PVC_PLATFORM_${platform}` }, '*');
  }
  window.__NOK_VIDEO_CONTROLLER_ENGINE_READY__ = true;
  window.postMessage({ type: 'PVC_ENGINE_READY' }, '*');

})();
