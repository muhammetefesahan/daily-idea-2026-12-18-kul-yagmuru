import {
  HAZIRLAR, YONLER, taneSiniflari, kaynaklar, kalinlik, izgara, disariPayi, menzil, yerBilgisi, birimVektor, phiCap, taneAdi,
} from './core.mjs';

const $ = id => document.getElementById(id);
const ANAHTAR = 'kul-yagmuru-v1';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sayi = (x, k = 0) => x.toLocaleString('tr-TR', { maximumFractionDigits: k });
const anlamli = (x, k = 2) => x.toLocaleString('tr-TR', { maximumSignificantDigits: k });

function kalinlikYaz(mm) {
  if (mm >= 1000) return sayi(mm / 1000, 1) + ' m';
  if (mm >= 10) return sayi(mm / 10, 1) + ' cm';
  if (mm >= 1) return sayi(mm, 1) + ' mm';
  return sayi(mm, 2) + ' mm';
}
function sureYaz(s) {
  if (s < 60) return sayi(s) + ' sn';
  if (s < 3600) return sayi(s / 60) + ' dk';
  if (s < 86400) { const sa = Math.floor(s / 3600), dk = Math.round((s % 3600) / 60); return dk ? `${sa} sa ${dk} dk` : `${sa} sa`; }
  return sayi(s / 86400, 1) + ' gün';
}
function hacimYaz(km3) {
  const m3 = km3 * 1e9;
  const alt = m3 >= 1e9 ? anlamli(m3 / 1e9) + ' milyar m³' : m3 >= 1e6 ? anlamli(m3 / 1e6) + ' milyon m³' : anlamli(m3 / 1e3) + ' bin m³';
  return `${anlamli(km3)} km³ (${alt})`;
}
const yonAdi = aci => YONLER.find(y => y.aci === aci)?.ad ?? `${aci}°`;
const taneRenk = dMm => (dMm >= 2 ? '#ff8a3d' : dMm >= 0.0625 ? '#ffcf3a' : '#fff1d2');

// ---------- Durum ----------
const VARSAYILAN = {
  sutun: 10, hacimLog: Math.log10(0.03), ruzgar: 15, yon: 90, medyanPhi: 1, yaricap: 200,
  yerler: [
    { ad: 'Benim kasabam', mesafe: 30, yon: 90 },
    { ad: 'Komşu şehir', mesafe: 120, yon: 90 },
    { ad: 'Rüzgâr arkasındaki köy', mesafe: 25, yon: 270 },
  ],
};
let d = structuredClone(VARSAYILAN);
try {
  const k = JSON.parse(localStorage.getItem(ANAHTAR));
  if (k && typeof k === 'object') d = { ...d, ...k, yerler: Array.isArray(k.yerler) ? k.yerler : d.yerler };
} catch { /* bozuk kayıt: yok say */ }
const kaydet = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(d)); } catch { /* gizli pencere vb. */ } };
const params = () => ({ sutun: d.sutun, hacimKm3: 10 ** d.hacimLog, ruzgar: d.ruzgar, yon: d.yon, medyanPhi: d.medyanPhi, sapma: 1.5 });
let kay = [], sinif = [];

// ---------- Girdiler ----------
$('hazirlar').innerHTML = HAZIRLAR.map((h, i) => `<button data-h="${i}">${h.ad}</button>`).join('');
$('hazirlar').addEventListener('click', e => {
  const b = e.target.closest('[data-h]'); if (!b) return;
  const h = HAZIRLAR[+b.dataset.h];
  d.sutun = h.sutun; d.hacimLog = Math.log10(h.hacimKm3);
  girdileriYaz(); guncelle();
});
$('yonler').innerHTML = YONLER.map(y => `<button data-y="${y.aci}" title="${y.ad}">${y.kisa}</button>`).join('');
$('yonler').addEventListener('click', e => {
  const b = e.target.closest('[data-y]'); if (!b) return;
  d.yon = +b.dataset.y; girdileriYaz(); guncelle();
});
function girdileriYaz() {
  $('sutun').value = d.sutun; $('hacim').value = d.hacimLog; $('ruzgar').value = d.ruzgar;
  $('tane').value = String(d.medyanPhi); $('yaricap').value = String(d.yaricap);
  $('sutunY').textContent = sayi(d.sutun, 1) + ' km';
  $('hacimY').textContent = hacimYaz(10 ** d.hacimLog);
  $('ruzgarY').textContent = `${d.ruzgar} m/s (saatte ${sayi(d.ruzgar * 3.6)} km)`;
  document.querySelectorAll('[data-y]').forEach(b => b.classList.toggle('secili', +b.dataset.y === d.yon));
  document.querySelectorAll('[data-h]').forEach(b => {
    const h = HAZIRLAR[+b.dataset.h];
    b.classList.toggle('secili', h.sutun === d.sutun && Math.abs(Math.log10(h.hacimKm3) - d.hacimLog) < 0.01);
  });
}
for (const [id, alan, cevir] of [['sutun', 'sutun', Number], ['hacim', 'hacimLog', Number], ['ruzgar', 'ruzgar', Number], ['tane', 'medyanPhi', Number], ['yaricap', 'yaricap', Number]]) {
  $(id).addEventListener('input', () => { d[alan] = cevir($(id).value); girdileriYaz(); guncelle(); });
}

// ---------- Harita ----------
const DURAKLAR = [[0, [58, 26, 30]], [0.3, [200, 50, 43]], [0.55, [255, 138, 61]], [0.8, [255, 207, 58]], [1, [255, 241, 210]]];
function renk(mm) {
  const t = Math.min(1, Math.max(0, (Math.log10(mm) + 2) / 5)); // 0,01 mm … 1000 mm
  for (let i = 1; i < DURAKLAR.length; i++) {
    const [t1, c1] = DURAKLAR[i];
    if (t <= t1) {
      const [t0, c0] = DURAKLAR[i - 1], f = (t - t0) / (t1 - t0);
      return c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
    }
  }
  return DURAKLAR.at(-1)[1];
}
$('lejant').innerHTML = `<span>0,01 mm</span><span class="serit" style="background:linear-gradient(90deg,${[0.01, 0.1, 1, 10, 100, 1000].map(m => `rgb(${renk(m)})`).join(',')})"></span><span>1 m</span>`;

const kucuk = document.createElement('canvas');
function haritaCiz() {
  const cv = $('harita'), c = cv.getContext('2d'), W = cv.width, R = d.yaricap, n = 160;
  const iz = izgara(kay, R, n);
  kucuk.width = n; kucuk.height = n;
  const kc = kucuk.getContext('2d'), img = kc.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const mm = iz.d[i] * 1000;
    if (mm < 0.01) { img.data[i * 4 + 3] = 0; continue; }
    const [r, g, b] = renk(mm);
    img.data.set([r, g, b, 255], i * 4);
  }
  kc.putImageData(img, 0, 0);
  c.fillStyle = '#0d0709'; c.fillRect(0, 0, W, W);
  c.imageSmoothingEnabled = true; c.drawImage(kucuk, 0, 0, W, W);
  // Kalınlık sınırları (kareler yürüyüşü: her hücrede eşiği kesen kenarları birleştir)
  const hc = W / n, lg = v => Math.log10(Math.max(v, 1e-15));
  const KENAR = { 1: ['L', 'B'], 2: ['B', 'R'], 3: ['L', 'R'], 4: ['T', 'R'], 5: ['T', 'R', 'L', 'B'], 6: ['T', 'B'], 7: ['L', 'T'],
    8: ['L', 'T'], 9: ['T', 'B'], 10: ['L', 'T', 'B', 'R'], 11: ['T', 'R'], 12: ['L', 'R'], 13: ['B', 'R'], 14: ['L', 'B'] };
  c.lineWidth = 2.5; c.lineJoin = 'round';
  for (const [esik, r] of [[1, '#5fd7ff'], [10, '#5fcf7a'], [100, '#fff1d2']]) {
    const L = lg(esik / 1000);
    c.strokeStyle = r; c.beginPath();
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = lg(iz.d[j * n + i]), b = lg(iz.d[j * n + i + 1]), cc = lg(iz.d[(j + 1) * n + i + 1]), dd = lg(iz.d[(j + 1) * n + i]);
      const k = (a >= L ? 8 : 0) | (b >= L ? 4 : 0) | (cc >= L ? 2 : 0) | (dd >= L ? 1 : 0);
      const e = KENAR[k]; if (!e) continue;
      const f = (u, v) => (L - u) / (v - u);
      const nokta = ad => ad === 'T' ? [i + f(a, b), j] : ad === 'R' ? [i + 1, j + f(b, cc)] : ad === 'B' ? [i + f(dd, cc), j + 1] : [i, j + f(a, dd)];
      for (let m = 0; m < e.length; m += 2) {
        const [x1, y1] = nokta(e[m]), [x2, y2] = nokta(e[m + 1]);
        c.moveTo((x1 + 0.5) * hc, (y1 + 0.5) * hc); c.lineTo((x2 + 0.5) * hc, (y2 + 0.5) * hc);
      }
    }
    c.stroke();
  }
  const px = km => W / 2 + (km / R) * (W / 2), py = km => W / 2 - (km / R) * (W / 2);
  // Halkalar
  c.strokeStyle = 'rgba(201,185,160,.35)'; c.fillStyle = '#c9b9a0'; c.lineWidth = 1; c.font = '600 15px Rubik, system-ui';
  c.setLineDash([4, 6]);
  for (const f of [0.25, 0.5, 0.75, 1]) {
    c.beginPath(); c.arc(W / 2, W / 2, (f * W) / 2 - (f === 1 ? 2 : 0), 0, Math.PI * 2); c.stroke();
    c.fillText(`${sayi(R * f)} km`, W / 2 + 6, W / 2 - (f * W) / 2 + (f === 1 ? 20 : 16));
  }
  c.setLineDash([]);
  // Yanardağ
  c.fillStyle = '#c8322b'; c.strokeStyle = '#fff1d2'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(W / 2, W / 2 - 11); c.lineTo(W / 2 + 11, W / 2 + 8); c.lineTo(W / 2 - 11, W / 2 + 8); c.closePath(); c.fill(); c.stroke();
  // Yerler
  c.font = '600 16px Rubik, system-ui';
  for (const y of d.yerler) {
    const u = birimVektor(y.yon), x = px(u.x * y.mesafe), z = py(u.y * y.mesafe);
    if (!(y.mesafe >= 0) || x < 0 || x > W || z < 0 || z > W) continue;
    c.fillStyle = '#5fd7ff'; c.strokeStyle = '#0d0709'; c.lineWidth = 3;
    c.beginPath(); c.arc(x, z, 6, 0, Math.PI * 2); c.stroke(); c.fill();
    const t = y.ad || 'Yer', tw = c.measureText(t).width, sol = x < W / 2 - 1;
    const tx = Math.min(W - tw - 6, Math.max(6, sol ? x - 10 - tw : x + 10));
    c.strokeText(t, tx, z - 8); c.fillStyle = '#fff1d2'; c.fillText(t, tx, z - 8);
  }
  // Kuzey ve rüzgâr okları
  c.fillStyle = '#fff1d2'; c.font = '800 18px Rubik, system-ui'; c.fillText('K', 24, 30);
  c.strokeStyle = '#fff1d2'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 62); c.lineTo(30, 38); c.lineTo(25, 46); c.moveTo(30, 38); c.lineTo(35, 46); c.stroke();
  const u = birimVektor(d.yon), ox = W - 64, oy = W - 64;
  c.fillStyle = 'rgba(13,7,9,.75)'; c.beginPath(); c.arc(ox, oy, 44, 0, Math.PI * 2); c.fill();
  if (d.ruzgar > 0) {
    c.strokeStyle = '#ffcf3a'; c.lineWidth = 4; c.beginPath();
    const ax = ox + u.x * 26, ay = oy - u.y * 26;
    c.moveTo(ox - u.x * 26, oy + u.y * 26); c.lineTo(ax, ay); c.stroke();
    const a = Math.atan2(-u.y, u.x);
    c.fillStyle = '#ffcf3a'; c.beginPath(); c.moveTo(ax + Math.cos(a) * 6, ay + Math.sin(a) * 6);
    c.lineTo(ax + Math.cos(a + 2.5) * 14, ay + Math.sin(a + 2.5) * 14); c.lineTo(ax + Math.cos(a - 2.5) * 14, ay + Math.sin(a - 2.5) * 14); c.fill();
  }
  c.fillStyle = '#fff1d2'; c.font = '600 13px Rubik, system-ui'; c.textAlign = 'center';
  c.fillText(d.ruzgar > 0 ? `${d.ruzgar} m/s` : 'rüzgâr yok', ox, oy + 62 > W ? oy + 40 : oy + 62);
  c.textAlign = 'left';
}

// ---------- Özet ----------
function ozetCiz() {
  const R = d.yaricap, m = e => menzil(kay, d.yon, e);
  const kutu = (s, km) => `<div class="kutu"><div class="s">${s}</div><div class="b">${km === null ? 'ulaşmıyor' : km < 1 ? '1 km içinde' : sayi(km) + ' km'}</div></div>`;
  const dis = disariPayi(kay, R);
  $('ozet').innerHTML = kutu('1 mm kül şuraya kadar', m(1)) + kutu('1 cm kül şuraya kadar', m(10)) + kutu('10 cm kül şuraya kadar', m(100))
    + `<div class="kutu"><div class="s">Haritanın dışına giden kül</div><div class="b">%${sayi(dis * 100, dis < 0.1 ? 1 : 0)}</div></div>`;
  $('ozetNot').innerHTML = d.ruzgar > 0
    ? `Mesafeler kül bulutunun ${yonAdi(d.yon).toLocaleLowerCase('tr')} yönündeki ekseni boyunca. Rüzgâr ${d.ruzgar} m/s iken kül bir saatte <b>${sayi(d.ruzgar * 3.6)} km</b> yol alıyor.`
    : 'Rüzgâr yokken kül yanardağın çevresine her yöne eşit yağıyor.';
}

// ---------- Yerler ----------
function yerlerKur() {
  $('yerler').innerHTML = d.yerler.map((y, i) => `<div class="yer" data-i="${i}">
    <div class="ust">
      <input class="ad" data-a="ad" value="${esc(y.ad)}" maxlength="40" aria-label="Yerin adı">
      <input type="number" data-a="mesafe" value="${y.mesafe}" min="0" max="5000" step="1" aria-label="Uzaklık (km)" title="Uzaklık (km)">
      <select data-a="yon" aria-label="Yanardağa göre yönü">${YONLER.map(o => `<option value="${o.aci}"${o.aci === y.yon ? ' selected' : ''}>${o.ad}</option>`).join('')}</select>
      <button class="sil" data-sil="${i}" aria-label="Sil">✕</button>
    </div>
    <div class="sonuc"></div></div>`).join('') || '<p class="not">Henüz yer yok.</p>';
  yerSonuclari();
}
function yerSonuclari() {
  const p = params();
  document.querySelectorAll('.yer').forEach(el => {
    const y = d.yerler[+el.dataset.i];
    const s = el.querySelector('.sonuc');
    if (!(y.mesafe >= 0)) { s.innerHTML = '<span class="metin">Uzaklığı km olarak yaz.</span>'; return; }
    const b = yerBilgisi(p, kay, y.mesafe, y.yon);
    const sev = ['Yok', 'İz', 'Hafif', 'Belirgin', 'Ağır', 'Çok ağır'].indexOf(b.etki.ad);
    const parca = [`<span class="rozet r${sev}">${b.etki.ad}</span>`];
    if (b.mm >= 0.01) parca.push(`<b>${kalinlikYaz(b.mm)}</b> kül`);
    if (b.varisSaat !== null) parca.push(`ilk kül yaklaşık <b>${sureYaz(b.varisSaat * 3600)}</b> sonra`);
    if (b.baskin !== null) parca.push(`çoğu ${taneAdi(phiCap(b.baskin)).toLocaleLowerCase('tr')}, ${anlamli(phiCap(b.baskin))} mm`);
    s.innerHTML = parca.join(' · ') + `<div class="metin">${b.etki.metin}</div>`;
  });
}
$('yerler').addEventListener('input', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const y = d.yerler[+el.closest('.yer').dataset.i], a = el.dataset.a;
  y[a] = a === 'ad' ? el.value : el.value === '' ? NaN : Number(el.value);
  kaydet(); yerSonuclari(); haritaCiz();
});
$('yerler').addEventListener('click', e => {
  const b = e.target.closest('[data-sil]'); if (!b) return;
  d.yerler.splice(+b.dataset.sil, 1); kaydet(); yerlerKur(); haritaCiz();
});
$('yerEkle').addEventListener('click', () => {
  d.yerler.push({ ad: `Yer ${d.yerler.length + 1}`, mesafe: 50, yon: d.yon }); kaydet(); yerlerKur(); haritaCiz();
  const son = document.querySelector('.yer:last-child .ad'); son?.focus(); son?.select();
});

// ---------- Tane tablosu ----------
function tanelerCiz() {
  const satir = sinif.filter(s => s.oran >= 0.001).map(s => {
    const t = (d.sutun * 1000) / s.hiz;
    return `<tr><td><span class="nokta" style="background:${taneRenk(s.dMm)}"></span>${s.ad}</td><td>${anlamli(s.dMm)} mm</td><td>%${sayi(s.oran * 100, s.oran < 0.01 ? 1 : 0)}</td>
      <td>${s.hiz >= 1 ? sayi(s.hiz, 1) : anlamli(s.hiz)} m/s</td><td>${sureYaz(t)}</td><td>${sayi((d.ruzgar * t) / 1000)} km</td></tr>`;
  }).join('');
  $('taneler').innerHTML = `<thead><tr><th>Tane</th><th>Boyu</th><th>Payı</th><th>Düşme hızı</th><th>Düşme süresi</th><th>Rüzgârla yol</th></tr></thead><tbody>${satir}</tbody>`;
}

// ---------- Yandan bakış ----------
let parcalar = [], zemin = new Float64Array(120), oynuyor = !matchMedia('(prefers-reduced-motion: reduce)').matches, hizCarpani = 1, sonZaman = 0;
function kesitSifirla() {
  parcalar = []; zemin = new Float64Array(120);
  const orta = sinif.reduce((a, b) => (b.oran > a.oran ? b : a));
  hizCarpani = Math.min(3000, Math.max(60, (d.sutun * 1000) / orta.hiz / 5)); // ortanca tane tepeden 5 saniyede insin
  $('kesitNot').innerHTML = `Animasyonda 1 saniye yaklaşık <b>${sureYaz(hizCarpani)}</b>. <span style="color:#ff8a3d">●</span> çakıl, <span style="color:#ffcf3a">●</span> iri kül, <span style="color:#fff1d2">●</span> ince kül. Yatay eksen rüzgâr yönünde ${sayi(d.yaricap)} km, dikey eksen ${sayi(d.sutun * 1.15, 1)} km.`;
  $('oynat').textContent = oynuyor ? '⏸ Durdur' : '▶ Oynat';
}
function kesitAdim(dt) {
  const R = d.yaricap, H = d.sutun, kum = [];
  let t = 0; for (const s of sinif) kum.push((t += s.oran));
  const yeni = Math.min(40, Math.round(dt * 260));
  for (let i = 0; i < yeni && parcalar.length < 1400; i++) {
    const r = Math.random(), s = sinif[kum.findIndex(k => r <= k)] || sinif.at(-1);
    parcalar.push({ x: (Math.random() - 0.5) * Math.max(1, 0.2 * H), z: H * (0.25 + 0.75 * Math.random()), s });
  }
  const sim = dt * hizCarpani;
  parcalar = parcalar.filter(p => {
    p.x += (d.ruzgar * sim) / 1000; p.z -= (p.s.hiz * sim) / 1000;
    if (p.z <= 0) {
      const b = Math.floor(((p.x + 0.05 * R) / (1.05 * R)) * zemin.length);
      if (b >= 0 && b < zemin.length) zemin[b] += p.s.dMm ** 1.5;
      return false;
    }
    return p.x < R * 1.02 && p.x > -0.06 * R;
  });
}
function kesitCiz() {
  const cv = $('kesit'), c = cv.getContext('2d'), W = cv.width, Hc = cv.height, R = d.yaricap, H = d.sutun;
  const zem = Hc - 26, X = km => ((km + 0.05 * R) / (1.05 * R)) * W, Z = km => zem - (km / (H * 1.15)) * (zem - 10);
  c.fillStyle = '#0d0709'; c.fillRect(0, 0, W, Hc);
  // Sütun
  const g = c.createLinearGradient(0, Z(H), 0, zem);
  g.addColorStop(0, 'rgba(201,185,160,.55)'); g.addColorStop(1, 'rgba(201,185,160,.15)');
  c.fillStyle = g; c.beginPath();
  const gen = Math.max(4, (X(Math.max(1, 0.2 * H) / 2) - X(0)));
  c.moveTo(X(0) - 6, zem); c.lineTo(X(0) - gen, Z(H)); c.lineTo(X(0) + gen + (d.ruzgar > 0 ? 14 : 0), Z(H)); c.lineTo(X(0) + 6, zem); c.fill();
  // Zemindeki birikinti
  const enb = Math.max(...zemin, 1e-9);
  c.fillStyle = '#c9b9a0';
  zemin.forEach((v, i) => { if (v > 0) { const h = Math.sqrt(v / enb) * 22; c.fillRect((i / zemin.length) * W, zem - h, W / zemin.length + 0.5, h); } });
  // Taneler
  for (const p of parcalar) {
    c.fillStyle = taneRenk(p.s.dMm);
    const r = p.s.dMm >= 2 ? 2.6 : p.s.dMm >= 0.0625 ? 1.8 : 1.2;
    c.fillRect(X(p.x) - r / 2, Z(p.z) - r / 2, r, r);
  }
  // Zemin, yanardağ, ölçek
  c.fillStyle = '#3a1a1e'; c.fillRect(0, zem, W, Hc - zem);
  c.fillStyle = '#c8322b'; c.beginPath(); c.moveTo(X(0) - 18, zem); c.lineTo(X(0) - 5, zem - 12); c.lineTo(X(0) + 5, zem - 12); c.lineTo(X(0) + 18, zem); c.fill();
  c.fillStyle = '#c9b9a0'; c.font = '600 12px Rubik, system-ui';
  for (const f of [0.25, 0.5, 0.75, 1]) { const x = X(R * f); c.fillRect(x, zem, 1, 5); c.fillText(`${sayi(R * f)} km`, Math.min(W - 48, x - 14), Hc - 6); }
  c.fillText(`${sayi(H, 1)} km`, X(0) + gen + 20, Z(H) + 4);
  if (d.ruzgar > 0) { c.fillStyle = '#ffcf3a'; c.fillText(`rüzgâr → ${d.ruzgar} m/s`, W - 130, 18); }
}
function dongu(z) {
  const dt = Math.min(0.05, (z - sonZaman) / 1000 || 0); sonZaman = z;
  if (oynuyor && !document.hidden) { kesitAdim(dt); kesitCiz(); }
  requestAnimationFrame(dongu);
}
$('oynat').addEventListener('click', () => { oynuyor = !oynuyor; $('oynat').textContent = oynuyor ? '⏸ Durdur' : '▶ Oynat'; });

// ---------- Hepsini güncelle ----------
let bekleyen = 0;
function guncelle() {
  kaydet();
  cancelAnimationFrame(bekleyen);
  const p = params();
  kay = kaynaklar(p); sinif = taneSiniflari(p.medyanPhi, p.sapma);
  ozetCiz(); yerSonuclari(); tanelerCiz(); kesitSifirla();
  // Harita en ağır çizim: kaydırıcı sürüklenirken her karede bir kez çiz
  bekleyen = requestAnimationFrame(() => { haritaCiz(); kesitCiz(); });
}

girdileriYaz();
{ const p = params(); kay = kaynaklar(p); sinif = taneSiniflari(p.medyanPhi, p.sapma); }
yerlerKur(); haritaCiz(); ozetCiz(); tanelerCiz(); kesitSifirla();
// İlk görüntü boş olmasın diye 15 saniyelik akışı önceden hesapla
for (let i = 0; i < 900; i++) kesitAdim(1 / 60);
kesitCiz();
requestAnimationFrame(dongu);
