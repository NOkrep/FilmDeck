/**
 * injected.js - FilmDeck by NOk v0.8.12 (Main World Engine)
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
  const EXTENSION_VERSION = '0.8.12';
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

