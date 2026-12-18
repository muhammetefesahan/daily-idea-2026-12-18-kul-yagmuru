import assert from 'node:assert/strict';
import {
  G, HAVA_YOGUNLUGU, HAZIRLAR, ETKILER, etki, surukleme, dusmeHizi, stokesHizi, taneYogunlugu, taneSiniflari,
  kaynaklar, kalinlik, baskinTane, izgara, erf, disariPayi, menzil, yerBilgisi, birimVektor,
} from './core.mjs';

let sayac = 0;
const kontrol = (ad, fn) => { try { fn(); sayac++; } catch (e) { console.error('✗ ' + ad); throw e; } };
const yakinOran = (a, b, oran, ad = '') => assert.ok(Math.abs(a - b) <= oran * Math.abs(b), `${ad} ${a} ≉ ${b}`);
const ORNEK = { sutun: 10, hacimKm3: 0.03, ruzgar: 15, yon: 90, medyanPhi: 1, sapma: 1.5 };

kontrol('sürükleme katsayısı 1000 civarında sıçramıyor', () => {
  yakinOran(surukleme(999.999), 0.44, 0.01);
  assert.ok(surukleme(0.01) > 2000);
});

kontrol('çok ince tane Stokes yasasına uyuyor', () => {
  // 10 mikron: Re çok küçük, sürükleme düzeltmesi önemsiz
  yakinOran(dusmeHizi(0.01, 2500), stokesHizi(0.01, 2500), 0.01, 'ince');
  // denge gerçekten sağlanıyor
  const d = 0.5, rho = 1600, v = dusmeHizi(d, rho);
  const Re = (HAVA_YOGUNLUGU * v * d / 1000) / 1.8e-5;
  yakinOran(v * v * surukleme(Re), (4 * G * (d / 1000) * (rho - HAVA_YOGUNLUGU)) / (3 * HAVA_YOGUNLUGU), 1e-6, 'denge');
});

kontrol('iri tane Newton bölgesinde', () => {
  const d = 0.02, rho = 1000; // 2 cm, Re binlerce
  const beklenen = Math.sqrt((4 * G * d * (rho - HAVA_YOGUNLUGU)) / (3 * 0.44 * HAVA_YOGUNLUGU));
  yakinOran(dusmeHizi(20, rho), beklenen, 1e-6);
});

kontrol('tane büyüdükçe daha hızlı düşüyor, sınıflar toplamı 1', () => {
  const s = taneSiniflari(1, 1.5);
  for (let i = 1; i < s.length; i++) assert.ok(s[i - 1].hiz > s[i].hiz, `phi ${s[i].phi}`);
  yakinOran(s.reduce((a, b) => a + b.oran, 0), 1, 1e-12);
  assert.equal(s.reduce((a, b) => (b.oran > a.oran ? b : a)).phi, 1);
  assert.equal(taneYogunlugu(-3), 1000); assert.equal(taneYogunlugu(6), 2500);
  assert.equal(taneYogunlugu(1.5), 1750);
});

kontrol('hacim korunuyor: haritadaki kül + dışarı giden = püsküren', () => {
  for (const p of [ORNEK, { ...ORNEK, ruzgar: 0 }, { ...ORNEK, sutun: 4, hacimKm3: 0.003, yon: 200 }]) {
    const kay = kaynaklar(p), R = 150, iz = izgara(kay, R, 300);
    const icHacim = iz.d.reduce((a, b) => a + b, 0) * (iz.h * 1000) ** 2;
    yakinOran(icHacim, p.hacimKm3 * 1e9 * (1 - disariPayi(kay, R)), 0.01, JSON.stringify(p));
  }
});

kontrol('rüzgâr yokken kül çevreye eşit dağılıyor', () => {
  const kay = kaynaklar({ ...ORNEK, ruzgar: 0 });
  const a = kalinlik(kay, 7, 0);
  for (const [x, y] of [[-7, 0], [0, 7], [0, -7], [7 / Math.SQRT2, 7 / Math.SQRT2]]) yakinOran(kalinlik(kay, x, y), a, 1e-9);
  assert.equal(menzil(kay, 0, 1), menzil(kay, 180, 1));
});

kontrol('kül rüzgârla gidiyor; yönü çevirmek haritayı çeviriyor', () => {
  const dogu = kaynaklar(ORNEK), kuzey = kaynaklar({ ...ORNEK, yon: 0 });
  assert.ok(kalinlik(dogu, 40, 0) > 1000 * kalinlik(dogu, -40, 0));
  for (const r of [5, 30, 80]) yakinOran(kalinlik(kuzey, 0, r), kalinlik(dogu, r, 0), 1e-9, `r=${r}`);
  yakinOran(birimVektor(90).x, 1, 1e-12);
});

kontrol('doğrusal: hacim iki katı, kalınlık iki katı', () => {
  const a = kaynaklar(ORNEK), b = kaynaklar({ ...ORNEK, hacimKm3: 0.06 });
  for (const x of [3, 20, 90]) yakinOran(kalinlik(b, x, 1), 2 * kalinlik(a, x, 1), 1e-12);
});

kontrol('yüksek sütun ve güçlü rüzgâr külü uzağa taşıyor', () => {
  const m = p => menzil(kaynaklar({ ...ORNEK, ...p }), ORNEK.yon, 1);
  assert.ok(m({ sutun: 16 }) > m({ sutun: 10 }));
  assert.ok(m({ ruzgar: 30 }) > m({ ruzgar: 15 }));
  // iri taneler yakına, ince taneler uzağa
  const kay = kaynaklar(ORNEK);
  assert.ok(baskinTane(kay, 5, 0) < baskinTane(kay, 150, 0));
  const hz = HAZIRLAR.map(h => menzil(kaynaklar({ ...ORNEK, sutun: h.sutun, hacimKm3: h.hacimKm3 }), 90, 1));
  assert.ok(hz[0] < hz[1] && hz[1] < hz[2], hz.join(','));
});

kontrol('erf ve dışarı payı', () => {
  yakinOran(erf(0.5), 0.5204998778, 1e-6); yakinOran(erf(-1), -0.8427007929, 1e-6);
  const kay = kaynaklar(ORNEK);
  const p50 = disariPayi(kay, 50), p200 = disariPayi(kay, 200);
  assert.ok(p50 > p200 && p200 > 0 && p50 < 1);
});

kontrol('yer bilgisi: varış süresi, ters rüzgâr, etki sınırları', () => {
  const kay = kaynaklar(ORNEK);
  const y = yerBilgisi(ORNEK, kay, 54, 90); // rüzgâr yönünde 54 km, 15 m/s → 1 saat
  yakinOran(y.varisSaat, 1, 1e-12);
  assert.ok(y.mm > 1);
  const ters = yerBilgisi(ORNEK, kay, 54, 270);
  assert.equal(ters.varisSaat, null); assert.equal(ters.etki.ad, 'Yok');
  assert.equal(yerBilgisi({ ...ORNEK, ruzgar: 0 }, kaynaklar({ ...ORNEK, ruzgar: 0 }), 5, 90).varisSaat, null);
  assert.equal(etki(150).ad, 'Çok ağır'); assert.equal(etki(10).ad, 'Ağır'); assert.equal(etki(9.99).ad, 'Belirgin');
  assert.equal(etki(0.5).ad, 'Hafif'); assert.equal(etki(0.001).ad, 'Yok');
  for (let i = 1; i < ETKILER.length; i++) assert.ok(ETKILER[i - 1].mm > ETKILER[i].mm);
});

console.log(`${sayac} kontrol geçti.`);

// index.html tek dosya ve kaynaklarla güncel mi (çift tıklayınca çalışsın diye)
{
  const { uret } = await import('./yap.mjs');
  const { readFileSync } = await import('node:fs');
  const h = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  if (h !== uret()) throw new Error('index.html eski: node yap.mjs çalıştır');
  if (/<script[^>]+src=/.test(h) || /href="style\.css"/.test(h)) throw new Error('index.html ayrı dosya yüklüyor');
  console.log('index.html tek dosya ve güncel.');
}
