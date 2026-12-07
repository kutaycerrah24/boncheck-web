# BonCheck Prototype

Almanya’daki seçili mağazaların kampanyalarını ve broşürlerini tarayıcıda gösteren bir prototip. `dist` klasörü arayüzü, `scripts/refresh.py` veri toplama komutunu içerir.

[BonCheck’i tarayıcıda aç](https://kutaycerrah24.github.io/boncheck-web/)

## Yerelde çalıştırma

```sh
python -m http.server 3000 --directory dist
```

Tarayıcıda `http://localhost:3000` adresini aç. İlk açılış `dist/data/offers.json` içindeki son veriyi kullanır. Almanca ve İngilizce, açık ve koyu tema, mağaza renkleri, arama, favoriler, posta kodu ve tarih filtreleri tarayıcıda çalışır.

## Veriyi güncelleme

```sh
python -m pip install -r requirements.txt
python scripts/refresh.py
```

Komut, REWE ve EDEKA’nın seçili Würzburg şubelerinin yanı sıra Aldi Nord, Aldi Süd, Penny, Kaufland ve Rossmann’ın teklif sayfalarını okur. Kaynak başına son başarılı veriyi saklar. REWE sayfasındaki doğrudan okunabilen ürünler içe aktarılır. Şube, kampanya tarihleri ve uygulama şartları kartlarda kaynakta bulunduğu ölçüde görünür. Bitiş tarihi belirtilmeyen Aldi Nord kampanyaları için tarih bilgisi market sayfasından kontrol edilir. Diğer mağazaların resmî kampanya bağlantıları arayüzde bulunur.

## Günlük GitHub Actions güncellemesi

`.github/workflows/pages.yml` her gün 05.17 UTC’de kampanyaları kontrol etmek üzere zamanlanır. Güncellenen veriyi `main` dalına kaydeder ve `dist` klasörünü GitHub Pages’e yükler. Bir kaynak erişilemezse son başarılı verisi korunur. İstenirse **Actions → Refresh BonCheck and publish Pages → Run workflow** üzerinden ek bir güncelleme başlatılabilir.

## Görseller

Ana sayfa fotoğrafı [Pexels](https://www.pexels.com/photo/eco-friendly-packaging-with-fresh-vegetables-31031843/) kaynağından. Ürün fotoğrafları ilgili kampanya kaynağından gelir. Mağaza logolarının kaynakları `dist/assets/logos/SOURCES.md` dosyasında.
