// Kül Yağmuru — hesap çekirdeği (arayüzden bağımsız, test edilebilir)
// Basit bir "taşınım + yayılma" modeli: kül, sütunun üst kısmından bırakılır, tane boyuna göre
// kendi düşme hızıyla iner, inerken rüzgârla sürüklenir ve yavaşça yayılır.
// Birimler: mesafe km, hız m/s, süre s, hacim m³, kalınlık m (arayüz mm gösterir).

export const G = 9.81;
export const HAVA_YOGUNLUGU = 1.0;   // kg/m³, sütun boyunca kaba bir ortalama
export const HAVA_VISKOZITE = 1.8e-5; // Pa·s
export const YAYILMA = 0.004;        // km²/s (= 4000 m²/s) yatay yayılma katsayısı
export const HESAP_ADIMI = 0.25;     // tane boyu sınıflarının aralığı (phi); sık olunca kül izi kesintisiz olur
export const SEVIYE_SAYISI = 10;     // sütunun dörtte birinden tepesine kadar kaç yükseklikten bırakılır

// Hazır patlamalar: Volkanik Patlama İndeksi (VEI) aralıklarının ortasından
export const HAZIRLAR = [
  { ad: 'Küçük (VEI 2 kadar)', sutun: 4, hacimKm3: 0.003 },
  { ad: 'Orta (VEI 3 kadar)', sutun: 10, hacimKm3: 0.03 },
  { ad: 'Büyük (VEI 4 kadar)', sutun: 18, hacimKm3: 0.3 },
];

export const YONLER = [
  { ad: 'Kuzey', kisa: 'K', aci: 0 }, { ad: 'Kuzeydoğu', kisa: 'KD', aci: 45 },
  { ad: 'Doğu', kisa: 'D', aci: 90 }, { ad: 'Güneydoğu', kisa: 'GD', aci: 135 },
  { ad: 'Güney', kisa: 'G', aci: 180 }, { ad: 'Güneybatı', kisa: 'GB', aci: 225 },
  { ad: 'Batı', kisa: 'B', aci: 270 }, { ad: 'Kuzeybatı', kisa: 'KB', aci: 315 },
];

// Kaba etki kılavuzu (kalınlık mm, alt sınır)
export const ETKILER = [
  { mm: 100, ad: 'Çok ağır', metin: 'Zayıf çatılar çökebilir, ıslak kül çok daha ağırdır. Ulaşım ve elektrik büyük ölçüde durur.' },
  { mm: 10, ad: 'Ağır', metin: 'Yollar ve havalimanları kapanabilir, elektrik ve su aksayabilir, bitkiler zarar görür.' },
  { mm: 1, ad: 'Belirgin', metin: 'Yollar kayganlaşır, yol çizgileri kaybolur, görüş düşer. Çatı ve oluk temizliği gerekir.' },
  { mm: 0.1, ad: 'Hafif', metin: 'Arabalar ve pencereler tozlanır. Solunum hassasiyeti olanlar maske takmalı.' },
  { mm: 0.01, ad: 'İz', metin: 'Gözle zor fark edilen ince bir toz; havada kül kokusu olabilir.' },
];
export function etki(mm) {
  return ETKILER.find(e => mm >= e.mm) || { mm: 0, ad: 'Yok', metin: 'Bu modele göre buraya kayda değer kül düşmüyor.' };
}

// ---------- Tek tanenin düşme hızı ----------
// Sürükleme katsayısı (küre): Schiller–Naumann, Re > 1000 için 0,44
export function surukleme(Re) {
  return Re < 1000 ? (24 / Re) * (1 + 0.15 * Re ** 0.687) : 0.44;
}
// Ağırlık = sürükleme dengesinde son hız (m/s). d: çap (mm), rho: tane yoğunluğu (kg/m³)
export function dusmeHizi(dMm, rho, rhoA = HAVA_YOGUNLUGU, mu = HAVA_VISKOZITE) {
  const d = dMm / 1000;
  const hedef = (4 * G * d * (rho - rhoA)) / (3 * rhoA); // v² · Cd(Re) bu değere eşit olmalı
  if (hedef <= 0) return 0;
  const f = v => v * v * surukleme((rhoA * v * d) / mu) - hedef; // v ile artan
  let a = 0, b = 1;
  while (f(b) < 0) b *= 2;
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; }
  return (a + b) / 2;
}
export const stokesHizi = (dMm, rho, rhoA = HAVA_YOGUNLUGU, mu = HAVA_VISKOZITE) => ((rho - rhoA) * G * (dMm / 1000) ** 2) / (18 * mu);

// İri, köpüklü taneler daha hafiftir: 2 mm üstü 1000, 1/16 mm altı 2500 kg/m³, arada doğrusal (phi ölçeğinde)
export function taneYogunlugu(phi) {
  if (phi <= -1) return 1000;
  if (phi >= 4) return 2500;
  return 1000 + ((phi + 1) / 5) * 1500;
}
export const phiCap = phi => 2 ** -phi; // mm
export function taneAdi(dMm) {
  if (dMm >= 2) return 'Lapilli (çakıl)';
  if (dMm >= 0.0625) return 'İri kül (kum)';
  return 'İnce kül (toz)';
}

// ---------- Tane boyu dağılımı ----------
// phi = -log2(çap mm): -3 (8 mm) … 6 (1/64 mm). adim: sınıf aralığı (hesapta 0,25; tabloda 1)
export function phiListesi(adim = 1) {
  const l = [];
  for (let k = 0; k <= Math.round(9 / adim); k++) l.push(-3 + k * adim);
  return l;
}
export function taneSiniflari(medyanPhi = 1, sapma = 1.5, adim = 1) {
  const philer = phiListesi(adim);
  const ham = philer.map(phi => Math.exp(-((phi - medyanPhi) ** 2) / (2 * sapma * sapma)));
  const top = ham.reduce((a, b) => a + b, 0);
  return philer.map((phi, i) => {
    const dMm = phiCap(phi), rho = taneYogunlugu(phi);
    return { phi, dMm, ad: taneAdi(dMm), rho, oran: ham[i] / top, hiz: dusmeHizi(dMm, rho) };
  });
}

// ---------- Kaynaklar: her sınıf × her bırakma yüksekliği bir "kül lekesi" ----------
export function birimVektor(aci) {
  const r = (aci * Math.PI) / 180;
  return { x: Math.sin(r), y: Math.cos(r) };
}
export function kaynaklar(p) {
  const { sutun, hacimKm3, ruzgar, yon, medyanPhi = 1, sapma = 1.5 } = p;
  const V = hacimKm3 * 1e9; // m³
  const u = birimVektor(yon);
  const s0 = Math.max(1, 0.2 * sutun); // sütun / şemsiye bulutunun başlangıç genişliği (km)
  const liste = [];
  for (const sinif of taneSiniflari(medyanPhi, sapma, HESAP_ADIMI)) {
    for (let k = 0; k < SEVIYE_SAYISI; k++) {
      const z = sutun * (0.25 + (0.75 * (k + 0.5)) / SEVIYE_SAYISI); // sütunun üst dörtte üçünde eşit aralıklı
      const t = (z * 1000) / sinif.hiz;  // s
      const yol = (ruzgar * t) / 1000;   // km
      liste.push({
        phi: sinif.phi, hacim: (V * sinif.oran) / SEVIYE_SAYISI, t,
        x: u.x * yol, y: u.y * yol, sigma: Math.sqrt(s0 * s0 + 2 * YAYILMA * t),
      });
    }
  }
  return liste;
}

// Bir noktadaki kalınlık (m). Hacim / alan; Gauss yoğunluğu 1/km² → 1/m² için 1e6'ya böl
export function kalinlik(kay, x, y) {
  let top = 0;
  for (const k of kay) {
    const dx = x - k.x, dy = y - k.y, s2 = k.sigma * k.sigma;
    const e = (dx * dx + dy * dy) / (2 * s2);
    if (e > 40) continue;
    top += (k.hacim * Math.exp(-e)) / (2 * Math.PI * s2);
  }
  return top / 1e6;
}
// Noktaya en çok katkı veren tane sınıfı
export function baskinTane(kay, x, y) {
  const pay = new Map();
  for (const k of kay) {
    const dx = x - k.x, dy = y - k.y, s2 = k.sigma * k.sigma;
    const e = (dx * dx + dy * dy) / (2 * s2);
    if (e > 40) continue;
    const phi = Math.round(k.phi); // tablodaki tam sınıflara topla
    pay.set(phi, (pay.get(phi) || 0) + (k.hacim * Math.exp(-e)) / s2);
  }
  let en = null, enD = 0;
  for (const [phi, v] of pay) if (v > enD) { en = phi; enD = v; }
  return en;
}

export function izgara(kay, yaricap, n) {
  const h = (2 * yaricap) / n, d = new Float64Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    d[j * n + i] = kalinlik(kay, -yaricap + (i + 0.5) * h, yaricap - (j + 0.5) * h);
  }
  return { n, h, d };
}

// Hata fonksiyonu (Abramowitz–Stegun 7.1.26, hata < 1,5e-7)
export function erf(x) {
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
// Kare haritanın (±R km) dışına düşen hacim payı
export function disariPayi(kay, R) {
  let V = 0, ic = 0;
  for (const k of kay) {
    const c = k.sigma * Math.SQRT2;
    const px = (erf((R - k.x) / c) - erf((-R - k.x) / c)) / 2;
    const py = (erf((R - k.y) / c) - erf((-R - k.y) / c)) / 2;
    V += k.hacim; ic += k.hacim * px * py;
  }
  return V ? 1 - ic / V : 0;
}

// Rüzgâr ekseni boyunca, kalınlığın eşiği (mm) aştığı en uzak mesafe (km). Hiç aşmazsa null
export function menzil(kay, yon, esikMm, enCok = 2000) {
  const u = birimVektor(yon);
  let son = null;
  for (let r = 0; r <= enCok; r += r < 50 ? 0.25 : r < 300 ? 1 : 4) {
    if (kalinlik(kay, u.x * r, u.y * r) * 1000 >= esikMm) son = r;
  }
  return son;
}

// Bir yer için: kalınlık, etki, ilk külün varış süresi
export function yerBilgisi(p, kay, mesafe, yerYon) {
  const u = birimVektor(yerYon);
  const x = u.x * mesafe, y = u.y * mesafe;
  const mm = kalinlik(kay, x, y) * 1000;
  const r = birimVektor(p.yon);
  const ileri = x * r.x + y * r.y; // rüzgâr yönündeki mesafe bileşeni (km)
  // Buraya düşen kül, buraya rüzgâr hızıyla taşınır: süre ≈ rüzgâr yönündeki mesafe / hız
  const varisSaat = p.ruzgar > 0 && ileri > 0 && mm >= 0.01 ? (ileri * 1000) / p.ruzgar / 3600 : null;
  return { mm, etki: etki(mm), varisSaat, baskin: mm >= 0.01 ? baskinTane(kay, x, y) : null };
}

export function ozet(p, kay, R) {
  return {
    m1: menzil(kay, p.yon, 1), m10: menzil(kay, p.yon, 10), m100: menzil(kay, p.yon, 100),
    disari: disariPayi(kay, R),
  };
}
