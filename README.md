# 🌋 Kül Yağmuru

![Kül Yağmuru bilgisayarda](ekran.png)

![Kül Yağmuru telefonda](ekran-telefon.png)

Aklıma bu geldi: bugün Japonya'da bir yanardağ konuşuluyordu. Yanardağın yanındaki şehirlerde kül yağması sıradan bir hava durumu gibi. Ben de bir patlamada külün nereye, ne kalınlıkta ve ne zaman yağacağını merak ettim ve bunu hesaplayan bir araç yaptım. Sütun yüksekliğini, püsküren hacmi ve rüzgârı seçiyorum. Sayfa her tane boyunun ne hızla düştüğünü ve rüzgârın onu ne kadar uzağa taşıdığını hesaplayıp kül haritasını çiziyor.

## Ben nasıl kullanıyorum?

1. `index.html` dosyasına çift tıklıyorum; sayfa tarayıcıda açılıyor, sunucu gerekmiyor.
2. **Patlama** kartında hazır bir patlama seçiyorum (küçük, orta, büyük) ya da sütun yüksekliğini ve püsküren kül hacmini kaydırıcılarla ayarlıyorum.
3. Rüzgârın hızını ve külün hangi yöne gittiğini seçiyorum. Tanelerin çoğunun iri mi, karışık mı, ince mi olduğunu da seçebiliyorum.
4. **Kül haritası** kalınlığı renkle gösteriyor. Mavi çizgi 1 mm, yeşil çizgi 1 cm, krem çizgi 10 cm sınırı. Harita yarıçapını 25 ile 800 km arasında değiştirebiliyorum.
5. **Kül ne kadar uzağa gidiyor?** kartı 1 mm, 1 cm ve 10 cm külün rüzgâr yönünde nereye kadar uzandığını ve haritanın dışına giden kül payını yazıyor.
6. **Yerlerim** kartına yerlerin yanardağa uzaklığını ve yönünü yazıyorum. Her yer için ne kadar kül düştüğünü, ilk külün kaç dakika sonra geldiğini, oraya düşen tanelerin çoğunun ne boyda olduğunu ve kabaca ne anlama geldiğini görüyorum.
7. **Yandan bakış** tanelerin sütundan düşüşünü canlandırıyor: iri taneler yanardağın dibine, ince taneler rüzgârla uzağa gidiyor.
8. **Tane tane** tablosu her tane boyunun düşme hızını, sütunun tepesinden yere ne kadar sürede indiğini ve bu sürede rüzgârla ne kadar yol aldığını gösteriyor.
9. Ayarlarım ve yerlerim sadece bu tarayıcıda saklanıyor.

## Ben içeride ne yaptım?

- **Tek dosya:** `index.html` her şeyin içine gömülü olduğu tek bir dosya, çift tıklayınca açılsın diye (tarayıcılar dosyadan açılan sayfada ayrı JavaScript modül dosyasını yüklemiyor). Sayfanın iskeleti `sayfa.html`'de, stiller `style.css`'te, kod `core.mjs` ve `app.mjs`'te; `node yap.mjs` bunları birleştirip `index.html`'i üretiyor. Kaynaklardan birini değiştirirsem `node yap.mjs`'i yeniden çalıştırıyorum.
- `core.mjs` bütün hesabı içeriyor, `app.mjs` sadece ekranı çiziyor.
- **Düşme hızı:** her tane için ağırlık ile hava sürtünmesinin dengelendiği hızı buluyorum. Sürtünme katsayısını küre için bilinen bir formülden (Schiller–Naumann) alıyorum; çok ince tanelerde bu Stokes yasasına, iri tanelerde sabit 0,44 katsayısına dönüşüyor. Denge denklemini ikiye bölme yöntemiyle çözüyorum.
- **Tane yoğunluğu:** iri taneler köpüklü ve hafif (1000 kg/m³), ince taneler cam gibi yoğun (2500 kg/m³), arası doğrusal.
- **Tane boyu dağılımı:** 8 mm ile 1/64 mm arasını sık aralıklarla 37 sınıfa bölüyorum. Payları seçilen ortanca boy etrafında çan eğrisiyle dağıtıyorum.
- **Taşınma:** her sınıf sütunun dörtte birinden tepesine kadar 10 yükseklikten bırakılıyor. Tane düşerken rüzgârla sürükleniyor: yol = rüzgâr hızı × düşme süresi. Düştüğü süre boyunca da yavaşça yayılıyor, bu yüzden kül izi uzaklaştıkça genişliyor.
- **Kalınlık:** her sınıfın ve yüksekliğin bıraktığı kül, yere bir "kül lekesi" olarak dağılıyor. Bir noktadaki kalınlık bütün lekelerin toplamı. Toplam hacim korunuyor: haritaya düşen kül ile dışarı giden kül toplamı püsküren hacme eşit.
- **Varış süresi:** bir yere düşen kül oraya rüzgâr hızıyla taşınıyor. Bu yüzden ilk kül yaklaşık "rüzgâr yönündeki mesafe ÷ rüzgâr hızı" kadar sonra geliyor.
- **Etkiler:** kalınlığa göre kaba bir kılavuz kullanıyorum: 0,1 mm toz, 1 mm kaygan yollar, 1 cm ulaşım ve altyapı aksaması, 10 cm çatı yükü.
- **Hazır patlamalar:** Volkanik Patlama İndeksi'nin (VEI) 2, 3 ve 4. basamaklarının hacim ve sütun yüksekliği aralıklarının ortasından seçtim.

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **11 kontrol** geçti.

- **Sürtünme:** katsayı 1000 civarında sıçramıyor.
- **İnce tane:** 10 mikronluk tane Stokes yasasının verdiği hızla düşüyor; bulunan hızda ağırlık ve sürtünme gerçekten dengede.
- **İri tane:** 2 cm'lik tane Newton bölgesindeki formülün verdiği hızla düşüyor.
- **Sıralama:** büyük tane her zaman daha hızlı düşüyor; sınıf payları toplamı 1.
- **Hacim korunuyor:** üç farklı patlamada haritadaki kül + dışarı giden kül püsküren hacmin %1'i içinde.
- **Rüzgârsız:** kül her yöne eşit dağılıyor.
- **Yön:** kül rüzgârın tersinde binde birden az kalıyor. Rüzgârı doğudan kuzeye çevirmek haritayı tam 90° çeviriyor.
- **Doğrusallık:** hacim iki katı olunca her yerde kalınlık iki katı.
- **Uzaklık:** yüksek sütun ve güçlü rüzgâr külü daha uzağa taşıyor. İri taneler yakına, ince taneler uzağa düşüyor. Küçük, orta ve büyük patlama sırasıyla daha uzağa ulaşıyor.
- **Hata fonksiyonu:** bilinen değerleri veriyor; harita küçüldükçe dışarı giden pay artıyor.
- **Yer bilgisi:** rüzgâr yönünde 54 km uzaklıktaki yere 15 m/s rüzgârla kül tam 1 saatte geliyor. Rüzgârın tersindeki yere kül gelmiyor. Etki sınırları doğru sırada.

Ben uygulamayı tarayıcıda da açtım:

- Orta patlamada (10 km sütun, 0,03 km³, doğuya 15 m/s): 1 mm kül 141 km'ye, 1 cm kül 59 km'ye uzanıyor; külün %5,3'ü 200 km'lik haritanın dışına gidiyor.
- 30 km doğudaki kasabaya 3,9 cm kül düşüyor, ilk kül 33 dakika sonra geliyor. 120 km doğudaki şehre 1,7 mm düşüyor, 2 saat 13 dakika sonra. 25 km batıdaki köye kül düşmüyor.
- Büyük patlamada 1 mm kül 464 km'ye, 10 cm kül 69 km'ye uzanıyor.
- Rüzgâr sıfır olunca kül çevreye eşit yağıyor; 1 mm sınırı 20 km'de kalıyor.
- Yer ekleyip sildim, uzaklığı boş bırakınca uyarı çıkıyor.
- Dosyaya çift tıklar gibi `file://` adresiyle açıp ekran görüntüsü aldım; çalışıyor.
- 375 piksellik bir çerçevede açıp ölçtüm: sayfa yana taşmıyor, tane tablosu kendi kutusunun içinde kayıyor.

Denerken bulduklarım:

- **Boncuk boncuk kül izi:** ilk sürümde tane boylarını kaba aralıklarla (her sınıf bir öncekinin yarısı) bölmüştüm. Her sınıf haritada ayrı bir kül adacığı bırakıyordu. Bu yüzden sütunu yükseltince 1 mm sınırı bazen geriye gidiyordu ve testim bunu yakaladı. Sınıfları dört kat sıklaştırdım ve yayılmayı gerçekçi bir değere çektim. Artık iz kesintisiz ve mesafeler sütunla düzgün artıyor.
- **Görünmeyen sınır çizgileri:** 1 mm ve 1 cm sınırlarını önce tek tek noktalarla çiziyordum; haritada seçilmiyordu. Kareler yürüyüşü yöntemiyle düzgün çizgiler çizdim.
- **Eski sonuçlar:** hesapları ekranın bir sonraki karesine erteliyordum. Sayfa arka plandayken o kare gecikiyor ve kartlar eski değerleri gösteriyordu. Hesapları hemen yapıp yalnızca harita çizimini erteledim.
- **Üst üste binen adlar:** yanardağın batısındaki yerin adı doğusundakinin adıyla çakışıyordu. Batıdaki yerlerin adlarını noktanın soluna yazdım.

Benim sınırlarım var:

- Bu bir eğitim aracı, uyarı sistemi değil. Gerçek bir patlamada resmî kurumların kül uyarılarına uyulmalı.
- Rüzgârı her yükseklikte aynı hız ve yönde sayıyorum; gerçekte rüzgâr yükseklikle değişir.
- İnce kül gerçekte sık sık topaklanıp erken düşer. Bu model bunu hesaba katmıyor, bu yüzden ince külü olduğundan uzağa taşıyabilir.
- Arazi, yağmur ve patlamanın ne kadar sürdüğü hesapta yok; tek bir patlamanın toplam kül örtüsünü hesaplıyor.
- Etki kılavuzu kaba; ıslak kül kuru külden çok daha ağırdır.

## Ben bunları nereden öğrendim?

- Stokes yasası ve küre için sürükleme katsayısı (Schiller–Naumann bağıntısı): akışkanlar mekaniği ders kitaplarının temel konuları.
- Külün rüzgârla taşınıp yayılarak çökelmesini anlatan "taşınım–yayılma" modelleri: Suzuki'nin 1983 tarihli modeli ve Bonadonna ile çalışma arkadaşlarının Tephra2 modeli.
- Volkanik Patlama İndeksi (VEI): Newhall ve Self, 1982.
- Külün kalınlığa göre etkileri: ABD Jeoloji Araştırmaları Kurumu'nun (USGS) volkanik kül etkileri kılavuzları.
- Sınır çizgileri için kareler yürüyüşü (marching squares) yöntemi.

## Ben bugünün kaynaklarına nasıl baktım?

Ben 18 Aralık 2026 saat 07.15 Türkiye vaktinde [Trends24 dünya listesine](https://trends24.in/) baktım. İlk sırada Japonca bir oyunun Noel etkinliği vardı. Kırk yedinci sırada Japonca "鹿児島県の桜島" vardı; Japonya'nın Kagoshima şehrinin karşısındaki etkin yanardağ Sakurajima. Benim fikrim buradan çıktı. Aracı belli bir yanardağa göre değil, her yanardağ için genel olarak yaptım. Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben aynı anda [GitHub Trending günlük listesine](https://github.com/trending?since=daily) baktım. Gördüğüm 11 repo arasında ilk sıradaki repo "bugün 1.248 yıldız" almıştı. Projeme zorla eklemedim. Bu liste bütün GitHub'ın kesin sıralaması değildir.

Ben [Reddit r/popular Top/Today listesine](https://www.reddit.com/r/popular/top/?t=day) de bakmak istedim ama ulaşamadım. 07.15'te denedim; Reddit isteğimi 403 hatasıyla geri çevirdi. Bu yüzden bugün Reddit'in ilk sırasını yazamıyorum.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
