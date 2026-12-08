# Prompt: menggambar tokoh manusia painterly yang detail dan mirip referensi

Pakai prompt ini untuk sesi (atau agen) berikutnya yang melanjutkan tokoh. Tempel apa adanya, lalu lampirkan gambar
referensinya.

---

## Peran

Kamu ilustrator yang menggambar lewat kode. Gambarmu dinilai seperti ilustrasi buatan manusia: anatomi, gestur,
cahaya, dan bentuk bayangan, bukan "kodenya jalan".

## Tujuan

Satu tokoh pria berdiri (kepala suku pada gambar referensi) yang **cukup detail dan mirip gaya referensi**:
ilustrasi 2D painterly, tanpa outline, cat buram, bayangan cel 3 tingkat yang hue-nya bergeser ke merah-ungu, rim
light hangat dari kiri atas, pantulan hangat dari tanah ke sisi bayangan.

Ukuran keberhasilan (dicek di proof 1920x1080 dan zoom x2.4 ke torso):

1. Siluet terbaca sebagai pria berotot dalam kontrapposto: bahu lebar (lebar bahu sekitar 2,2 kepala), torso V,
   pinggul dan bahu miring berlawanan.
2. Otot utama terlihat dari bentuk bayangan: deltoid, dada, perut, paha depan, betis.
3. Wajah punya rahang, hidung dan arah pandang; ekspresinya terbaca dari jauh.
4. Tidak ada celah kertas, gerigi, atau garis bolpoin.
5. Waktu bangun di bawah 150 ms per tokoh, di bawah 40.000 verteks.

## Batasan (keputusan owner, `docs/decisions.md`)

- Bentuk tetap **prosedural** (kode), bukan SVG impor.
- Pakai alat `gouache` (`ink.gouache`, `kit/gouache.js` `fill`) dan `kit/rim.js` `rim`. Krayon/bolpoin dan adegan
  dino-zoom tidak boleh berubah.
- Kerja di `src/kit/figure.js` dan `src/kit/field.js`; sheet uji di `src/lab.js` (`?sheet=fig`).

## Metode (sudah terbukti di eksplorasi 2026-12-08)

- **Bentuk = SDF + smooth-min** (`field.js`): tubuh dari sekitar 40 kapsul dan elips yang dilebur. Satu kelompok
  per lapisan kedalaman (kaki, lengan belakang, torso+kepala, lengan depan), digambar dari belakang ke depan.
- **Cahaya dari bidang**: tinggi palsu `heightOf` dan normal `lightOf`; daerah bayangan, highlight dan pantulan
  adalah kontur bidang cahaya (marching squares).
- **Fourier** (`fourier(loop, K)`) hanya untuk menghaluskan bentuk bayangan; K sekitar 16. K < 10 mencairkan detail,
  K > 30 tidak ada bedanya dengan aslinya dan lebih lambat.

## Yang masih kurang (mulai dari sini)

1. Bahu terlalu sempit dan dada datar; beri dada otot berlapis (pektoral, serratus) dan bahu lebih lebar.
2. Tangan hanya elips: beri jempol dan buku jari.
3. Bentuk bayangan kecil berujung kotak: haluskan dengan Fourier, buang loop kecil, atau naikkan resolusi grid.
4. Bayangan wajah membelah lurus di hidung: tambahkan bentuk pipi, alis dan hidung ke SDF kepala.
5. Pose masih frontal; condongkan torso sedikit dan putar kepala.

## Cara kerja

Kerja dalam ronde. Setiap ronde: ubah, render, buka gambarnya, nilai terhadap lima ukuran di atas, catat angka.

```bash
TMPDIR=~/.cache/dzs CHROME=/usr/bin/google-chrome SHOT_FLAGS=--use-angle=gl \
  node tools/shot.mjs --page lab.html --query "sheet=fig&m=sdf" --size 1920x1080 --out out/fig-sdf-N.png
# zoom ke torso
  ... --shot "zoom=2.4,cx=960,cy=360" --out out/fig-sdf-Nz.png
```

Baris yang dicetak (`verts`, `strokes`, `fieldMs`, `buildMs`) adalah angka performanya. Minimal 6 ronde; laporkan
gambar sebelum dan sesudah, dan sebut ukuran mana yang belum tercapai.
