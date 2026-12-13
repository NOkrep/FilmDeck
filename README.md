# FilmDeck by NOk (v0.8.7 — kaynak geliştirmesi)

Sitelerin farklı ve eksik video denetimleri yerine her sitede aynı, tek bir denetim çubuğu. Firefox ve Chromium (Chrome, Edge, Brave, Opera) için Manifest V3 eklentisi.

*One control bar for every video site: speed, volume, quality, subtitles, picture and themes — in Firefox and Chromium.*

## Neler var

- **Araç çubuğu, dört grup:** Player (hız, `« 10s »` sarma, ses %0–300, Stereo/Mono, kalite), Subtitles (SRT/VTT yükleme, zamanlama, görünüm), Settings (dil, görüntü ve gece modu, 20 tema, yardım), Accessibility.
- **Kolay okunur düzen:** klasik panel, 100/125/150% boyut kademeleriyle.
- **Gömülü oynatıcılar:** iframe içindeki videolar üst sayfadaki tek panelden yönetilir; tam ekranda panel videoyla gelir.
- **Resim içinde resim, klavye kısayolları ve gizliliği koruyan teşhis raporu.**

## Kurulum

FilmDeck şimdilik mağazada değil; [GitHub sürümlerinden](https://github.com/NOkrep/FilmDeck/releases) ZIP olarak kurulur. Tarayıcınıza uygun ZIP'i indirin: Chrome, Edge, Brave ve Opera için `filmdeck-chrome-…zip`, Firefox için `filmdeck-firefox-…zip`.

**Chrome / Edge / Brave / Opera (121+):**

1. ZIP'e sağ tıklayıp *Tümünü ayıkla* ile **kalıcı bir klasöre** açın, örneğin `C:\FilmDeck`. Tarayıcı eklentiyi her açılışta bu klasörden okur; klasörü silmeyin, taşımayın.
2. Adres çubuğuna `chrome://extensions` yazın (Edge'de `edge://extensions`) ve *Geliştirici modu*nu açın.
3. *Paketlenmemiş öğe yükle* düğmesine basın ve içinde `manifest.json` bulunan klasörü seçin. ZIP dosyasını sayfaya sürüklemeyin; tarayıcı ZIP'ten kurmaz.
4. Açık video sayfalarını yenileyin. Panel, araç çubuğundaki FilmDeck simgesiyle açılır (simge görünmüyorsa yapboz simgesinden sabitleyin).

**Firefox (121+):** ZIP'i bir klasöre açın → `about:debugging#/runtime/this-firefox` → *Geçici Eklenti Yükle* → klasördeki `manifest.json`. Geçici eklenti Firefox kapanınca kalkar; her açılışta yeniden yüklenir.

**Kaynaktan (geliştiriciler için):** aynı adımlarda ZIP klasörü yerine depo klasörünü seçin.

### Kurulumda sorun çıkarsa

- **"Manifest dosyası eksik veya okunamıyor" uyarısı:** seçilen klasörün içinde doğrudan `manifest.json` olmalı. Bir üst ya da alt klasörü seçmiş olabilirsiniz.
- **Eklenti bozuk ya da hatalı görünüyor, bir süre sonra kendiliğinden düzeliyor:** ZIP'i OneDrive ile eşitlenen bir klasöre (Masaüstü, Belgeler) açtıysanız dosyalar henüz bilgisayara inmemiş olabilir. ZIP'i eşitlenmeyen bir klasöre açıp yeniden yükleyin. ZIP'i geçici bir klasörden açtıysanız da aynısını yapın.
- **Eklenti hata gösteriyor:** uzantılar sayfasında FilmDeck kartındaki yenile (↻) düğmesine basın, sonra video sayfasını yenileyin.
- **Panel açılıp hemen kayboluyor:** kurulumdan önce açık olan sayfayı yenileyin.
- Sorun sürerse eklentideki Teşhis Raporu ile ya da [GitHub Issues](https://github.com/NOkrep/FilmDeck/issues) üzerinden bildirin.

## Gizlilik

- **Sıfır depolama:** çerez, `localStorage` veya `chrome.storage` kullanılmaz; tercihler yalnız sayfa açıkken bellekte durur.
- **İzinler:** `activeTab` ve `scripting`; `host_permissions` boş. İçerik betikleri eşleşen sayfa ve çerçevelerde kendiliğinden yüklenir; panel yalnız kullanıcı isteğiyle açılır.
- **Teşhis raporu:** tam adres, alan adı, saat, izleme konumu veya sayfa metni içermez. Otomatik gönderim yoktur; kullanıcı önce önizler, isterse paylaşır.

## Teşekkürler

FilmDeck, emeğini açıkça paylaşan insanların sayesinde bu hâlde. Hepsine teşekkür ederiz; beğendik ve gönül rahatlığıyla öneriyoruz.

**Kodunu uyarladığımız bileşenler** ([Uiverse](https://uiverse.io/) üzerinden, MIT lisansıyla; lisans metni [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) içinde):

- [Voxybuns — düğmeler](https://uiverse.io/Voxybuns/lucky-fireant-71): pencere düğmelerindeki basılma hissi.
- [WhiteNervosa — işaret kutuları](https://uiverse.io/WhiteNervosa/green-donkey-82) (@mrhyddenn'in çalışmasından bir varyasyon): teşhis raporundaki seçim kutuları.
- [gharsh11032000 (Harsh Gupta) — anahtarlar](https://uiverse.io/gharsh11032000/brave-pug-20): erişilebilirlik tercihleri.
- [Nawsome — yükleniyor animasyonu](https://uiverse.io/Nawsome/slimy-tiger-93): CDN ölçümü sürerken.
- [eslam-hany (Eslam Hany) — metin alanı](https://uiverse.io/eslam-hany/strange-goose-48): rapor açıklaması.
- [german_7619 (German Rozó) — sekmeler](https://uiverse.io/german_7619/brown-sloth-50), Spacious74'ün (VishalS) varyasyonu: paneldeki dikey sekmeler.

Uiverse, ücretsiz ve açık arayüz bileşenleri arayan herkes için harika bir kaynak; bileşenlerin kodu [uiverse-io/galaxy](https://github.com/uiverse-io/galaxy) arşivinde de duruyor.

**Esinlendiklerimiz:**

- [SevenGrid](https://sevengrid.app/): 20 temanın adları ve renk paletleri buradaki temalardan alındı, okunabilirlik için kontrastları ayarlandı. Sitenin kodu, yazısı ve görselleri kullanılmadı.
- [GitHub Octicons](https://github.com/primer/octicons): teşhis penceresindeki GitHub işareti. İşaret GitHub'ın [logo kurallarına](https://github.com/logos) tabidir; GitHub'ın FilmDeck'i desteklediği anlamına gelmez.

**Birlikte çalıştığı açık kaynak oynatıcılar:** FilmDeck bu oynatıcıları kullanan sitelerde kaliteyi ve parçaları onların kendi arayüzleriyle yönetir; kodları pakete eklenmez: [Video.js](https://github.com/videojs/video.js), [hls.js](https://github.com/video-dev/hls.js), [Shaka Player](https://github.com/shaka-project/shaka-player), [dash.js](https://github.com/Dash-Industry-Forum/dash.js).

**Geliştirirken:** testler [Playwright](https://playwright.dev/) ile gerçek Firefox ve Chromium'da çalışır. Klavye, odak ve kontrast kararlarında W3C'nin [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/) ve [ARIA Yazım Uygulamaları](https://www.w3.org/WAI/ARIA/apg/) rehberleri yol gösterdi.

## Lisans

FilmDeck, GNU Genel Kamu Lisansı sürüm 3 veya (tercihinize göre) daha sonraki bir sürüm altında dağıtılır: [GPL-3.0-or-later](LICENSE). Değiştirip dağıtan herkes kaynak kodunu da aynı lisansla vermek zorundadır.

Üçüncü taraf bileşenlerin bildirimleri: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). İki dosya da dağıtım paketlerinde bulunur. v0.8.6.2 ve önceki sürümler MIT lisansıyla yayımlanmıştı; o sürümler için MIT geçerli kalır.

```
FilmDeck by NOk
Copyright (C) 2026 İhsan B. Arıtürk (NOkrep)

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
```

Geliştirici: NOkrep ([GitHub](https://github.com/NOkrep/FilmDeck)). Sorun bildirmek için eklentideki Teşhis Raporu veya [GitHub Issues](https://github.com/NOkrep/FilmDeck/issues).
