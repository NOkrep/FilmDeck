# FilmDeck by NOk (v0.8.7 — kaynak geliştirmesi)

Sitelerin farklı ve eksik video denetimleri yerine her sitede aynı, tek bir denetim çubuğu. Firefox ve Chromium (Chrome, Edge, Brave, Opera) için Manifest V3 eklentisi.

*One control bar for every video site: speed, volume, quality, subtitles, picture and themes — in Firefox and Chromium.*

## Neler var

- **Araç çubuğu, dört grup:** Player (hız, `« 10s »` sarma, ses %0–300, Stereo/Mono, kalite), Subtitles (SRT/VTT yükleme, zamanlama, görünüm), Settings (dil, görüntü ve gece modu, 20 tema, yardım), Accessibility.
- **Kolay okunur düzen:** klasik panel, 100/125/150% boyut kademeleriyle.
- **Gömülü oynatıcılar:** iframe içindeki videolar üst sayfadaki tek panelden yönetilir; tam ekranda panel videoyla gelir.
- **Resim içinde resim, klavye kısayolları ve gizliliği koruyan teşhis raporu.**

## Kurulum (geliştirici modu)

**Firefox 121+:** `about:debugging#/runtime/this-firefox` → *Geçici Eklenti Yükle* → proje klasöründeki `manifest.json`.

**Chrome / Edge / Brave 121+:** `chrome://extensions` → *Geliştirici modu* → *Paketlenmemiş öğe yükle* → proje klasörü.

Eklentiyi yükledikten sonra açık video sayfalarını yenileyin. Panel, araç çubuğundaki FilmDeck simgesiyle açılır.

## Gizlilik

- **Sıfır depolama:** çerez, `localStorage` veya `chrome.storage` kullanılmaz; tercihler yalnız sayfa açıkken bellekte durur.
- **İzinler:** `activeTab` ve `scripting`; `host_permissions` boş. İçerik betikleri eşleşen sayfa ve çerçevelerde kendiliğinden yüklenir; panel yalnız kullanıcı isteğiyle açılır.
- **Teşhis raporu:** tam adres, alan adı, saat, izleme konumu veya sayfa metni içermez. Otomatik gönderim yoktur; kullanıcı önce önizler, isterse paylaşır.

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
