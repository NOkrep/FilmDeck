# FilmDeck by NOk (v0.8.13.3 — kaynak geliştirmesi)

**Türkçe** · [English](#english)

Sitelerin farklı ve eksik video denetimleri yerine her sitede aynı, tek bir denetim çubuğu. Firefox ve Chromium (Chrome, Edge, Brave, Opera) için Manifest V3 eklentisi.

## Neler var

- **Araç çubuğu, dört grup:** Player (hız, `« 10s »` sarma, döngü / A–B aralığı, ses %0–300, Stereo/Mono, kalite), Subtitles (SRT/VTT yükleme, zamanlama, görünüm), Settings (dil, görüntü ve gece modu, 20 tema, kaynakların yanıt süresi, yardım), Accessibility.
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

**Kaynaktan (geliştiriciler için):** aynı adımlarda ZIP klasörü yerine depo klasörünü seçin. Motorun kaynağı parçalar hâlinde [`src/engine/`](src/engine/README.md) klasöründedir; `injected.js` onlardan üretilir.

### Kurulumda sorun çıkarsa

- **"Manifest dosyası eksik veya okunamıyor" uyarısı:** seçilen klasörün içinde doğrudan `manifest.json` olmalı. Bir üst ya da alt klasörü seçmiş olabilirsiniz.
- **Eklenti bozuk ya da hatalı görünüyor, bir süre sonra kendiliğinden düzeliyor:** ZIP'i OneDrive ile eşitlenen bir klasöre (Masaüstü, Belgeler) açtıysanız dosyalar henüz bilgisayara inmemiş olabilir. ZIP'i eşitlenmeyen bir klasöre açıp yeniden yükleyin. ZIP'i geçici bir klasörden açtıysanız da aynısını yapın.
- **Eklenti hata gösteriyor:** uzantılar sayfasında FilmDeck kartındaki yenile (↻) düğmesine basın, sonra video sayfasını yenileyin.
- **Panel açılıp hemen kayboluyor:** kurulumdan önce açık olan sayfayı yenileyin.
- Sorun sürerse eklentideki Teşhis Raporu ile ya da [GitHub Issues](https://github.com/NOkrep/FilmDeck/issues) üzerinden bildirin.

## Gizlilik

- **Sıfır depolama:** çerez, `localStorage` veya `chrome.storage` kullanılmaz; tercihler yalnız sayfa açıkken bellekte durur.
- **İzinler:** `activeTab` ve `scripting`; `host_permissions` boş. İçerik betikleri eşleşen sayfa ve çerçevelerde kendiliğinden yüklenir; panel yalnız kullanıcı isteğiyle açılır.
- **Teşhis raporu:** tam adres, saat, izleme konumu veya sayfa metni içermez. Alan adı ve platform yalnız siz *Site bilgisini rapora ekle* kutusunu işaretlerseniz eklenir; önizlemede görünür. Otomatik gönderim yoktur; kullanıcı önce önizler, isterse paylaşır.

## Teşekkürler

FilmDeck, emeğini açıkça paylaşan insanların sayesinde bu hâlde. Hepsine teşekkür ederiz; beğendik ve gönül rahatlığıyla öneriyoruz.

**Kodunu uyarladığımız bileşenler** ([Uiverse](https://uiverse.io/) üzerinden, MIT lisansıyla; lisans metni [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) içinde):

- [WhiteNervosa — işaret kutuları](https://uiverse.io/WhiteNervosa/green-donkey-82) (@mrhyddenn'in çalışmasından bir varyasyon): teşhis raporundaki seçim kutuları.
- [gharsh11032000 (Harsh Gupta) — anahtarlar](https://uiverse.io/gharsh11032000/brave-pug-20): erişilebilirlik tercihleri.
- [german_7619 (German Rozó) — sekmeler](https://uiverse.io/german_7619/brown-sloth-50), Spacious74'ün (VishalS) varyasyonu: paneldeki dikey sekmeler.
- [Voxybuns — düğmeler](https://uiverse.io/Voxybuns/lucky-fireant-71): Kolay okunur panelde ve pencerelerde iş yapan düğmelerin yükselmesi ve basılması.
- [Nawsome — yükleniyor animasyonu](https://uiverse.io/Nawsome/slimy-tiger-93): kaynak ölçümü, kalite değişimi ve benzeri beklemelerde dönen kareler.
- [eslam-hany (Eslam Hany) — metin alanı](https://uiverse.io/eslam-hany/strange-goose-48): rapor açıklaması ve altyazı alanlarında sağdan uzayan çizgiler.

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

---

## English

One control bar that works the same on every video site, instead of each site's different and often incomplete controls. A Manifest V3 extension for Firefox and Chromium (Chrome, Edge, Brave, Opera).

### Features

- **Toolbar with four groups:** Player (speed, `« 10s »` seek, loop / A–B range, volume 0–300%, Stereo/Mono, quality), Subtitles (SRT/VTT loading, timing, appearance), Settings (language, picture and night mode, 20 themes, source response times, help), Accessibility.
- **Easy-read layout:** the classic panel, with 100/125/150% size steps.
- **Embedded players:** videos inside iframes are controlled from a single panel on the top page; in fullscreen the panel comes along with the video.
- **Picture-in-picture, keyboard shortcuts and a privacy-preserving diagnostic report.**

### Install

FilmDeck is not in any store yet; it is installed as a ZIP from the [GitHub releases](https://github.com/NOkrep/FilmDeck/releases). Download the ZIP for your browser: `filmdeck-chrome-…zip` for Chrome, Edge, Brave and Opera, `filmdeck-firefox-…zip` for Firefox.

**Chrome / Edge / Brave / Opera (121+):**

1. Right-click the ZIP, choose *Extract All* and extract it to a **permanent folder**, for example `C:\FilmDeck`. The browser reads the extension from this folder every time it starts; do not delete or move it.
2. Type `chrome://extensions` in the address bar (`edge://extensions` in Edge) and turn on *Developer mode*.
3. Click *Load unpacked* and select the folder that contains `manifest.json`. Do not drag the ZIP onto the page; the browser does not install from a ZIP.
4. Reload any open video pages. The panel opens from the FilmDeck icon in the toolbar (if the icon is hidden, pin it from the puzzle-piece icon).

**Firefox (121+):** extract the ZIP to a folder → `about:debugging#/runtime/this-firefox` → *Load Temporary Add-on…* → `manifest.json` in the folder. A temporary add-on is removed when Firefox closes and has to be loaded again each time.

**From source (for developers):** follow the same steps but select the repository folder instead of the extracted ZIP. The engine source is split into parts in [`src/engine/`](src/engine/README.md); `injected.js` is generated from them.

#### If installation goes wrong

- **"Manifest file is missing or unreadable":** the selected folder must contain `manifest.json` directly. You may have picked the folder one level above or below.
- **The extension looks broken or shows errors, then fixes itself after a while:** if you extracted the ZIP into a folder synced by OneDrive (Desktop, Documents), the files may not have been downloaded to the computer yet. Extract the ZIP into a folder that is not synced and load it again. Do the same if you extracted it into a temporary folder.
- **The extension shows errors:** click the reload (↻) button on the FilmDeck card on the extensions page, then reload the video page.
- **The panel opens and disappears at once:** reload the page that was already open before you installed FilmDeck.
- If the problem continues, report it with the extension's Diagnostic report or on [GitHub Issues](https://github.com/NOkrep/FilmDeck/issues).

### Privacy

- **Zero storage:** no cookies, `localStorage` or `chrome.storage`; preferences stay in memory only while the page is open.
- **Permissions:** `activeTab` and `scripting`; `host_permissions` is empty. Content scripts load automatically on matching pages and frames; the panel opens only when you ask for it.
- **Diagnostic report:** contains no full address, time, playback position or page text. The domain name and platform are added only if you tick *Include site information in the report*, and they appear in the preview. Nothing is sent automatically; you preview the report first and share it only if you want to.

### Thanks

FilmDeck is what it is thanks to people who share their work openly. Thank you to all of them; we enjoyed using their work and happily recommend it.

**Components whose code we adapted** (via [Uiverse](https://uiverse.io/), under the MIT license; the license text is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)):

- [WhiteNervosa — checkboxes](https://uiverse.io/WhiteNervosa/green-donkey-82) (a variation of work by @mrhyddenn): the checkboxes in the diagnostic report.
- [gharsh11032000 (Harsh Gupta) — switches](https://uiverse.io/gharsh11032000/brave-pug-20): the accessibility preferences.
- [german_7619 (German Rozó) — tabs](https://uiverse.io/german_7619/brown-sloth-50), a variation by Spacious74 (VishalS): the vertical tabs in the panel.
- [Voxybuns — buttons](https://uiverse.io/Voxybuns/lucky-fireant-71): how the action buttons of the Easy-read panel and the dialogs rise and sink.
- [Nawsome — loader](https://uiverse.io/Nawsome/slimy-tiger-93): the moving squares while sources are measured, a quality change is pending and similar waits.
- [eslam-hany (Eslam Hany) — text field](https://uiverse.io/eslam-hany/strange-goose-48): the lines that grow from the right in the report comment and the subtitle fields.

Uiverse is a great place for anyone looking for free and open UI components; the components' code is also kept in the [uiverse-io/galaxy](https://github.com/uiverse-io/galaxy) archive.

**What inspired us:**

- [SevenGrid](https://sevengrid.app/): the names and colour palettes of the 20 themes come from its themes, with contrast adjusted for readability. No code, text or images from the site are used.
- [GitHub Octicons](https://github.com/primer/octicons): the GitHub mark in the diagnostic dialog. The mark is subject to GitHub's [logo guidelines](https://github.com/logos) and does not imply that GitHub endorses FilmDeck.

**Open-source players FilmDeck works with:** on sites that use these players, FilmDeck controls quality and tracks through their own interfaces; their code is not included in the package: [Video.js](https://github.com/videojs/video.js), [hls.js](https://github.com/video-dev/hls.js), [Shaka Player](https://github.com/shaka-project/shaka-player), [dash.js](https://github.com/Dash-Industry-Forum/dash.js).

**During development:** tests run in real Firefox and Chromium with [Playwright](https://playwright.dev/). The W3C [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/) and [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) guides shaped our keyboard, focus and contrast decisions.

### License

FilmDeck is distributed under the GNU General Public License, version 3 or, at your option, any later version: [GPL-3.0-or-later](LICENSE). Anyone who modifies and distributes it must also provide the source code under the same license. The copyright notice is in the [Lisans](#lisans) section above.

Third-party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Both files are included in the release packages. v0.8.6.2 and earlier were released under the MIT license; MIT still applies to those versions.

Developer: NOkrep ([GitHub](https://github.com/NOkrep/FilmDeck)). To report a problem, use the extension's Diagnostic report or [GitHub Issues](https://github.com/NOkrep/FilmDeck/issues).
