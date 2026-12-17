# KumaNichin (clone statis)

Clone tampilan/struktur tema Blogger **KumaNichin** (https://kumanichin.blogspot.com) sebagai situs statis terpisah.
Isinya BUKAN konten donghua situs referensi: katalog 55 judul / 884 episode dari kanal YouTube resmi
**Muse Indonesia** (27) & **Ani-One Indonesia** (28, termasuk 3 film Crayon Shin-chan).
Poster, judul default, dan skor dari MyAnimeList. Episode diputar via embed YouTube resmi
(`youtube-nocookie.com`); bila embed dimatikan kanal (`embeddable:false` di data), tampil tombol "Tonton di YouTube".
Tidak ada rehost/unduhan video. Logo teks & deskripsi ditulis sendiri, bukan aset situs referensi.

## Build & preview
```bash
npm run build     # output: dist/ (1.004 halaman HTML)
npm run preview   # serve dist di http://localhost:3002
```
Deploy: arahkan Cloudflare Pages ke repo ini, build command `npm run build`, output directory `dist`.

## Struktur
- `data/anime.json` — katalog + konfigurasi situs (`site`). Edit di sini, lalu build ulang.
- `build.mjs` — generator statis (homepage, katalog, detail, episode, genre, movie, ongoing, jadwal, cari, statis, sitemap, search-index).
- `src/styles.css`, `src/app.js`, `src/favicon.svg` — disalin ke `dist/` saat build.
- `dist/` — hasil build (jangan edit manual).

## Placeholder yang WAJIB diganti sebelum deploy
Di `data/anime.json` → `site`: `baseUrl` (sekarang `https://example.com`), `email` (`halo@example.com`),
dan nama/logo final bila ingin ganti dari "KumaNichin".

## Catatan
- Live search memakai `dist/search-index.json` (judul MAL + alias Indonesia/Inggris/Jepang + genre).
- Tab Anime Popular: Mingguan = ongoing skor tertinggi, Bulanan = rilis 2025+ skor tertinggi, All Time = skor MAL tertinggi (bukan data views asli).
- Belum di-push ke GitHub / belum deploy. Repo baru perlu dibuat user dulu (Muse tidak punya izin membuat repo).
