// Build statis KumaNichin (clone tampilan tema Blogger KumaNichin).
// Isi: katalog Muse Indonesia / Ani-One Indonesia, embed YouTube resmi, poster/judul/skor MAL.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(root, 'data/anime.json'), 'utf8'));
const site = data.site, anime = data.anime, dist = join(root, 'dist');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '&lt;': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const detailUrl = a => `/anime/${a.slug}/`;
const epUrl = (a, n) => `/anime/${a.slug}/episode-${n}/`;
const score = a => a.rating ? Number(a.rating).toFixed(2) : 'N/A';
// Ikon SVG inline orisinal (stroke konsisten, tanpa library/font eksternal).
const ICONS = {
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',
  theme: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
  play: '<path d="M8 5.5v13l10-6.5z"/>',
  external: '<path d="M7 17 17 7M9 7h8v8"/>',
  'arrow-left': '<path d="M19 12H5m6-6-6 6 6 6"/>',
  'arrow-right': '<path d="M5 12h14m-6-6 6 6-6 6"/>',
};
const icon = name => `<svg class="icon icon-${name}" viewBox="0 0 24 24" fill="${name === 'star' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;
const genres = [...new Set(anime.flatMap(a => a.genres || []))].sort();
const studios = [...new Set(anime.map(a => a.studio).filter(Boolean))].sort();
const seasons = [...new Set(anime.map(a => a.season && a.year ? `${a.season} ${a.year}` : null).filter(Boolean))].sort().reverse();
const years = [...new Set(anime.map(a => a.year).filter(Boolean))].sort((x, y) => y - x);
const byScore = [...anime].sort((x, y) => (y.rating || 0) - (x.rating || 0));
// episode terbaru: tanggal desc, lalu tahun & nomor episode
const allEps = anime.flatMap(a => a.episodes.map(e => ({ a, e })))
  .sort((x, y) => String(y.e.date || '').localeCompare(String(x.e.date || '')) || (y.a.year || 0) - (x.a.year || 0) || y.e.number - x.e.number);

function epCard({ a, e }) {
  return `<article class="card"><a href="${epUrl(a, e.number)}"><div class="thumb"><img src="${esc(a.posterUrl)}" alt="Poster ${esc(a.title)}" loading="lazy">
  <span class="badge b-sub">Sub</span><span class="badge b-eps">${esc(a.type)} Eps. ${e.number}</span></div>
  <div class="card-body"><div class="series" title="${esc(a.title)}">${esc(a.title)}</div><h3 title="${esc(a.title)} Episode ${e.number}">${esc(a.title)} Episode ${e.number}</h3>
  <div class="meta">${esc(a.channel)}${e.date ? ' · ' + esc(e.date) : ''}</div></div></a></article>`;
}
function titleCard(a) {
  return `<article class="card" data-title="${esc(a.title.toLowerCase())}" data-genres="${esc((a.genres || []).join('|'))}" data-status="${esc(a.status)}" data-type="${esc(a.type)}" data-season="${esc(a.season && a.year ? a.season + ' ' + a.year : '')}" data-studio="${esc(a.studio || '')}" data-year="${a.year || 0}" data-score="${a.rating || 0}">
  <a href="${detailUrl(a)}"><div class="thumb"><img src="${esc(a.posterUrl)}" alt="Poster ${esc(a.title)}" loading="lazy">
  <span class="badge b-score">${icon('star')}${score(a)}</span><span class="badge b-sub">Sub</span><span class="badge b-eps">${esc(a.type)} Eps. ${a.episodes.length}</span></div>
  <div class="card-body"><div class="series">${esc(a.status)} · ${a.year || ''}</div><h3 title="${esc(a.title)}">${esc(a.title)}</h3>
  <div class="meta">${esc((a.genres || []).slice(0, 3).join(', '))}</div></div></a></article>`;
}
function rankList(list) {
  return list.slice(0, 8).map((a, i) => `<div class="rank"><span class="no">${i + 1}</span>
  <a href="${detailUrl(a)}"><img src="${esc(a.posterUrl)}" alt="" loading="lazy"></a>
  <div><h4><a href="${detailUrl(a)}" title="${esc(a.title)}">${esc(a.title)}</a></h4><div class="g">Genre: ${esc((a.genres || []).slice(0, 4).join(', '))}</div></div>
  <span class="score">${score(a)}</span></div>`).join('');
}
const opts = (vals, all = 'All') => `<option value="">${all}</option>` + vals.map(v => `<option>${esc(v)}</option>`).join('');
function sidebar() {
  const mingguan = anime.filter(a => a.status === 'Ongoing').sort((x, y) => (y.rating || 0) - (x.rating || 0));
  const bulanan = anime.filter(a => (a.year || 0) >= 2025).sort((x, y) => (y.rating || 0) - (x.rating || 0));
  return `<aside>
  <div class="widget filter"><h3>Filter Search</h3><form id="filterForm">
    <label>Genre</label><select name="genre">${opts(genres)}</select>
    <label>Season</label><select name="season">${opts(seasons)}</select>
    <label>Studio</label><select name="studio">${opts(studios)}</select>
    <label>Status</label><select name="status">${opts(['Completed', 'Ongoing'])}</select>
    <label>Type</label><select name="type">${opts(['TV', 'Movie'])}</select>
    <button class="btn" type="submit">Search</button></form></div>
  <div class="widget"><h3>Anime Popular</h3>
    <div class="tabs"><button class="active" data-tab="mingguan">Mingguan</button><button data-tab="bulanan">Bulanan</button><button data-tab="alltime">All Time</button></div>
    <div class="tab-pane active" id="tab-mingguan"><h4>Popular Post Mingguan</h4>${rankList(mingguan)}</div>
    <div class="tab-pane" id="tab-bulanan"><h4>Popular Post Bulanan</h4>${rankList(bulanan)}</div>
    <div class="tab-pane" id="tab-alltime"><h4>Popular Post All time</h4>${rankList(byScore)}</div></div>
  <div class="widget"><h3>Project Anime Sub</h3>${anime.filter(a => a.status === 'Ongoing').slice(0, 6).map(a =>
    `<div class="list-row"><a href="${detailUrl(a)}" title="${esc(a.title)}">${esc(a.title)}</a><span>Episode ${a.episodes.length}</span></div>`).join('')}</div>
  <div class="widget"><h3>Genre</h3><div class="chips">${genres.map(g => `<a href="/genre/${slugify(g)}/">${esc(g)}</a>`).join('')}</div></div>
  <div class="widget"><h3>Studio</h3>${studios.slice(0, 8).map(s =>
    `<div class="list-row"><a href="/anime/?studio=${encodeURIComponent(s)}">${esc(s)}</a><span>${anime.filter(a => a.studio === s).length}</span></div>`).join('')}</div>
  <div class="widget"><h3>Season</h3>${seasons.slice(0, 8).map(s =>
    `<div class="list-row"><a href="/anime/?season=${encodeURIComponent(s)}">${esc(s)}</a><span>${anime.filter(a => `${a.season} ${a.year}` === s).length}</span></div>`).join('')}</div>
  <div class="widget"><h3>Movie Terbaru</h3>${anime.filter(a => a.type === 'Movie').map(a =>
    `<div class="list-row"><a href="${detailUrl(a)}" title="${esc(a.title)}">${esc(a.title)}</a><span>${icon('star')}${score(a)}</span></div>`).join('')}</div>
  </aside>`;
}
function layout({ title, description = site.description, path = '/', body, ogImage = '' }) {
  const full = path === '/' ? `${site.name} - ${site.tagline}` : `${title} - ${site.name}`;
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#de0c72"><link rel="canonical" href="${site.baseUrl}${path}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(description)}">${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ''}
<link rel="icon" href="/favicon.svg"><link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css"></head><body>
<header class="site"><div class="head-in">
<a class="logo" href="/" aria-label="${esc(site.name)} beranda">Kuma<span>Nichin</span><small>Anime Sub Indo</small></a>
<button class="icon-btn" id="menuBtn" aria-label="Menu" aria-expanded="false" aria-controls="siteMenu">${icon('menu')}</button>
<nav class="menu" id="siteMenu"><a href="/">Home</a><a href="/anime/">Anime List</a><a href="/movie/">Movie</a><a href="/ongoing/">Ongoing</a><a href="/jadwal/">Jadwal</a><a href="/tentang/">About</a>
<span class="drop"><button type="button">Taxonomy ${icon('chevron-down')}</button><span class="drop-menu">
<a href="/genre/">_Genre</a><a href="/anime/">_Season</a><a href="/anime/">_Studio</a><a href="/anime/">_Type</a></span></span>
<a href="/anime/">Bookmark</a></nav>
<div class="head-right"><form class="searchx" id="searchForm" role="search">
<input id="liveSearch" type="search" placeholder="Cari anime..." aria-label="Cari anime" autocomplete="off"><button aria-label="Cari">${icon('search')}</button></form>
<button class="icon-btn" id="themeBtn" aria-label="Ganti tema terang/gelap">${icon('theme')}</button><div id="liveResults"></div></div>
</div></header>
<main class="wrap"><div class="layout"><div>${body}</div>${sidebar()}</div></main>
<footer class="site"><div class="wrap"><div class="foot-grid">
<div><h4>Logo</h4><a class="logo" href="/">Kuma<span>Nichin</span></a></div>
<div><h4>Deskripsi Blog</h4><p>Katalog anime subtitle Indonesia. Episode diputar lewat pemutar resmi YouTube Muse Indonesia dan Ani-One Indonesia, tanpa unggah ulang berkas video.</p></div>
<div><h4>Disclaimer</h4><p>${esc(site.disclaimer)}</p></div>
<div><h4>Navigasi 1</h4><ul><li><a href="/">Home</a></li><li><a href="/anime/">Anime List</a></li><li><a href="/privacy/">Privacy Policy</a></li><li><a href="/contact/">Contact</a></li></ul></div>
<div><h4>Navigasi 2</h4><ul><li><a href="/movie/">Movie</a></li><li><a href="/ongoing/">Ongoing</a></li><li><a href="/jadwal/">Jadwal</a></li><li><a href="/genre/">Genre</a></li></ul></div>
<div><h4>Partner</h4><ul><li><a href="https://www.youtube.com/@MuseIndonesia" rel="noopener" target="_blank">Muse Indonesia</a></li>
<li><a href="https://www.youtube.com/@AniOneIndonesia" rel="noopener" target="_blank">Ani-One Indonesia</a></li>
<li><a href="https://myanimelist.net" rel="noopener" target="_blank">MyAnimeList</a></li></ul></div>
</div><p class="copy">© ${new Date().getFullYear()} ${esc(site.name)}. Poster, judul &amp; skor dari MyAnimeList; episode via embed YouTube resmi.</p></div></footer>
<script src="/app.js" defer></script></body></html>`;
}
const section = (kicker, title, inner, more = '') => `<section class="block">${kicker ? `<p class="kicker">${kicker}</p>` : ''}
<div class="sec-head"><h2>${title}</h2>${more}</div>${inner}</section>`;
const grid = cards => `<div class="grid">${cards}</div>`;

const pages = new Map();
const add = (path, html) => pages.set(path, html);

// Homepage — urutan section meniru aslinya
{
  const romance = anime.filter(a => (a.genres || []).includes('Romance'));
  const body =
    section('New Update', 'Episode Terbaru', grid(allEps.slice(0, 12).map(epCard).join('')),
      '<a class="more" href="/terbaru/">Selanjutnya</a>') +
    section('', 'Movie Terbaru', grid(anime.filter(a => a.type === 'Movie').map(titleCard).join('')), '<a class="more" href="/movie/">Selanjutnya</a>') +
    section('', 'Latest Romance', grid(romance.map(titleCard).join('')), '<a class="more" href="/genre/romance/">Selanjutnya</a>') +
    section('', 'Rekomendasi', grid(byScore.slice(0, 10).map(titleCard).join(''))) +
    section('', 'Latest Blog', `<div class="grid">${[['Tentang Situs Ini', '/tentang/', 'Cara katalog ini bekerja: embed resmi, bukan rehost.'],
      ['Jadwal Rilis', '/jadwal/', 'Anime ongoing dan hari tayangnya.'], ['Semua Genre', '/genre/', 'Jelajahi katalog berdasarkan genre.']]
      .map(([t, u, d]) => `<article class="card"><div class="card-body"><h3><a href="${u}">${t}</a></h3><div class="meta">${d}</div></div></article>`).join('')}</div>`);
  add('/', layout({ title: site.name, path: '/', body }));
}
// Episode terbaru (tujuan tombol Selanjutnya)
add('/terbaru/', layout({ title: 'Episode Terbaru', path: '/terbaru/', body: section('New Update', 'Episode Terbaru', grid(allEps.slice(0, 60).map(epCard).join(''))) }));
// Katalog
{
  const toolbar = `<div class="toolbar">
  <select id="f-genre" aria-label="Genre"><option value="">Semua Genre</option>${genres.map(g => `<option>${esc(g)}</option>`).join('')}</select>
  <select id="f-status" aria-label="Status"><option value="">Semua Status</option><option>Completed</option><option>Ongoing</option></select>
  <select id="f-type" aria-label="Tipe"><option value="">Semua Tipe</option><option>TV</option><option>Movie</option></select>
  <select id="f-season" aria-label="Season"><option value="">Semua Season</option>${seasons.map(s => `<option>${esc(s)}</option>`).join('')}</select>
  <select id="f-studio" aria-label="Studio"><option value="">Semua Studio</option>${studios.map(s => `<option>${esc(s)}</option>`).join('')}</select>
  <select id="f-tahun" aria-label="Tahun"><option value="">Semua Tahun</option>${years.map(y => `<option>${y}</option>`).join('')}</select>
  <select id="f-sort" aria-label="Urutkan"><option value="judul">Judul A-Z</option><option value="skor">Skor Tertinggi</option><option value="tahun">Tahun Terbaru</option></select>
  <span id="catalogCount"></span></div>`;
  add('/anime/', layout({ title: 'Anime List', path: '/anime/', body: section('', 'Anime List', toolbar + `<div class="grid" id="catalogGrid">${[...anime].sort((x, y) => x.title.localeCompare(y.title)).map(titleCard).join('')}</div>`) }));
}
add('/movie/', layout({ title: 'Movie', path: '/movie/', body: section('', 'Movie Terbaru', grid(anime.filter(a => a.type === 'Movie').map(titleCard).join(''))) }));
add('/ongoing/', layout({ title: 'Ongoing', path: '/ongoing/', body: section('', 'Anime Ongoing', grid(anime.filter(a => a.status === 'Ongoing').map(titleCard).join(''))) }));
{
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  const body = section('', 'Jadwal Rilis', days.map(d => {
    const list = anime.filter(a => a.status === 'Ongoing' && a.scheduleDay === d);
    return list.length ? `<h3>${d}</h3>` + list.map(a => `<div class="list-row"><a href="${detailUrl(a)}" title="${esc(a.title)}">${esc(a.title)}</a><span>${esc(a.scheduleTime || '')} WIB</span></div>`).join('') : '';
  }).join('') || '<p>Belum ada jadwal.</p>');
  add('/jadwal/', layout({ title: 'Jadwal', path: '/jadwal/', body }));
}
add('/genre/', layout({ title: 'Genre', path: '/genre/', body: section('', 'Genre', `<div class="chips">${genres.map(g => `<a href="/genre/${slugify(g)}/">${esc(g)} (${anime.filter(a => (a.genres || []).includes(g)).length})</a>`).join('')}</div>`) }));
for (const g of genres)
  add(`/genre/${slugify(g)}/`, layout({ title: `Genre: ${g}`, path: `/genre/${slugify(g)}/`, body: section('', `Genre: ${esc(g)}`, grid(anime.filter(a => (a.genres || []).includes(g)).map(titleCard).join(''))) }));
add('/cari/', layout({ title: 'Cari Anime', path: '/cari/', body: section('', '<span id="searchTitle">Cari Anime</span>', '<div class="grid" id="searchResults"></div>') }));

// Detail + episode
for (const a of anime) {
  const eps = [...a.episodes].sort((x, y) => x.number - y.number);
  const rows = [['Judul', a.title], ['Judul Indonesia', a.titleId], ['Judul Inggris', a.titleEnglish], ['Judul Jepang', a.titleJapanese],
    ['Skor MAL', score(a)], ['Status', a.status], ['Tipe', a.type], ['Studio', a.studio], ['Season', a.season && a.year ? `${a.season} ${a.year}` : a.year],
    ['Durasi', a.duration], ['Sumber', a.source], ['Kanal Resmi', a.channel], ['Genre', (a.genres || []).join(', ')]]
    .filter(([, v]) => v).map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('');
  const body = `<p class="crumb"><a href="/">Home</a> / <a href="/anime/">Anime List</a> / ${esc(a.title)}</p>
  <section class="block"><div class="detail-head"><img class="poster" src="${esc(a.posterUrl)}" alt="Poster ${esc(a.title)}">
  <div><h1 style="margin-top:0">${esc(a.title)}</h1><p>${esc(a.synopsis || '')}</p>
  <table class="info-table">${rows}</table>
  <p>${eps.length ? `<a class="btn" href="${epUrl(a, eps[0].number)}">${icon('play')} Tonton Episode ${eps[0].number}</a>` : ''}
  ${a.malUrl ? ` <a class="btn ghost" href="${esc(a.malUrl)}" rel="noopener" target="_blank">MyAnimeList ${icon('external')}</a>` : ''}</p></div></div></section>
  ${section('', 'Daftar Episode', `<div class="ep-grid">${eps.map(e => `<a href="${epUrl(a, e.number)}"><strong>Episode ${e.number}</strong><br><small>${esc(e.title || '')}${e.date ? ' · ' + esc(e.date) : ''}</small></a>`).join('')}</div>`)}
  ${section('', 'Rekomendasi', grid(byScore.filter(x => x !== a && (x.genres || []).some(g => (a.genres || []).includes(g))).slice(0, 5).map(titleCard).join('')))}`;
  add(detailUrl(a), layout({ title: a.title, description: a.synopsis || site.description, path: detailUrl(a), body, ogImage: a.posterUrl }));

  eps.forEach((e, i) => {
    const prev = eps[i - 1], next = eps[i + 1];
    const player = e.embeddable === false
      ? `<div class="player player-disabled"><p>Embed untuk episode ini dimatikan oleh kanal resminya.</p><a class="btn" href="https://www.youtube.com/watch?v=${esc(e.youtubeId)}" rel="noopener" target="_blank">Tonton di YouTube ${esc(a.channel)} ${icon('external')}</a></div>`
      : `<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${esc(e.youtubeId)}?rel=0" title="${esc(a.title)} Episode ${e.number} — ${esc(a.channel)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
    const body = `<p class="crumb"><a href="/">Home</a> / <a href="${detailUrl(a)}">${esc(a.title)}</a> / Episode ${e.number}</p>
    <section class="block"><h1 style="margin-top:0">${esc(a.title)} Episode ${e.number} <span class="badge" style="position:static">Sub</span></h1>
    <p class="meta" style="color:var(--muted)">${e.date ? 'Released on ' + esc(e.date) + ' · ' : ''}Series <a href="${detailUrl(a)}">${esc(a.title)}</a> · ${esc(a.channel)}</p>
    ${player}
    <div class="ep-nav">${prev ? `<a class="btn ghost" href="${epUrl(a, prev.number)}">${icon('arrow-left')} Prev</a>` : ''}
    <a class="btn ghost" href="${detailUrl(a)}">All Episode</a>
    ${next ? `<a class="btn ghost" href="${epUrl(a, next.number)}">Next ${icon('arrow-right')}</a>` : ''}</div>
    <p>Nonton <strong>${esc(a.title)} Episode ${e.number}</strong> subtitle Indonesia lewat pemutar resmi YouTube ${esc(a.channel)}.
    <a href="https://www.youtube.com/watch?v=${esc(e.youtubeId)}" rel="noopener" target="_blank">Buka di YouTube ${icon('external')}</a></p></section>
    ${section('', 'Episode Lainnya', `<div class="ep-grid">${eps.map(x => `<a href="${epUrl(a, x.number)}" ${x.number === e.number ? 'aria-current="page" style="border-color:var(--color)"' : ''}>Episode ${x.number}</a>`).join('')}</div>`)}
    ${section('', 'Other Series', grid(byScore.filter(x => x !== a).slice(0, 5).map(titleCard).join('')))}`;
    add(epUrl(a, e.number), layout({ title: `${a.title} Episode ${e.number}`, description: `Nonton ${a.title} episode ${e.number} subtitle Indonesia via embed YouTube resmi ${a.channel}.`, path: epUrl(a, e.number), body, ogImage: a.posterUrl }));
  });
}
// Halaman statis
const statics = {
  '/tentang/': ['About', `<p>${esc(site.name)} adalah katalog anime subtitle Indonesia. Setiap episode diputar melalui embed resmi YouTube dari kanal <strong>Muse Indonesia</strong> dan <strong>Ani-One Indonesia</strong> — situs ini tidak menyimpan, mengunggah ulang, atau menyediakan unduhan berkas video apa pun.</p><p>Poster, judul default, dan skor diambil dari MyAnimeList. Tampilan situs ini meniru struktur tema Blogger KumaNichin sebagai referensi desain.</p><p>${esc(site.disclaimer)}</p>`],
  '/privacy/': ['Privacy Policy', `<p>Situs ini statis: tidak ada akun, tidak ada formulir yang menyimpan data pribadi, dan tidak ada pelacak pihak ketiga yang dipasang oleh kami. Preferensi tema terang/gelap disimpan lokal di browser Anda.</p><p>Saat memutar episode, pemutar YouTube (youtube-nocookie.com) dapat menetapkan cookie sesuai kebijakan Google/YouTube. Poster dimuat dari CDN MyAnimeList dan font dari Google Fonts.</p><p>Pertanyaan: <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>`],
  '/contact/': ['Contact', `<p>Hubungi kami di <a href="mailto:${esc(site.email)}">${esc(site.email)}</a> (placeholder — ganti dengan email asli sebelum deploy).</p>`],
  '/disclaimer/': ['Disclaimer', `<p>${esc(site.disclaimer)}</p><p>Seluruh hak cipta anime, poster, dan video dimiliki pemiliknya masing-masing. Ketersediaan episode mengikuti kebijakan kanal resmi dan dapat berubah sewaktu-waktu.</p>`],
  '/dmca/': ['DMCA', `<p>Situs ini hanya menampilkan katalog dan embed pemutar resmi YouTube. Apabila Anda pemilik hak cipta dan menemukan tautan yang menurut Anda melanggar, hubungi <a href="mailto:${esc(site.email)}">${esc(site.email)}</a> dengan judul, URL halaman, dan bukti kepemilikan.</p>`],
};
for (const [p, [t, inner]] of Object.entries(statics))
  add(p, layout({ title: t, path: p, body: section('', t, `<div class="prose">${inner}</div>`) }));
add('/404.html', layout({ title: '404', path: '/404.html', body: section('', 'Halaman Tidak Ditemukan', '<p><a class="btn" href="/">Kembali ke Home</a></p>') }));

rmSync(dist, { recursive: true, force: true }); mkdirSync(dist, { recursive: true });
for (const [path, html] of pages) {
  const file = path.endsWith('.html') ? join(dist, path) : join(dist, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, html);
}
copyFileSync(join(root, 'src/styles.css'), join(dist, 'styles.css'));
copyFileSync(join(root, 'src/app.js'), join(dist, 'app.js'));
copyFileSync(join(root, 'src/favicon.svg'), join(dist, 'favicon.svg'));
const index = anime.map(a => ({
  title: a.title, url: detailUrl(a), poster: a.posterUrl,
  aliases: [a.titleId, a.titleEnglish, a.titleJapanese, a.altTitle].filter(Boolean),
  genres: a.genres || [],
  meta: `${a.type} · ${a.year || ''}`, score: score(a), channel: a.channel,
  search: [a.title, a.titleId, a.titleEnglish, a.titleJapanese, a.altTitle, ...(a.genres || [])].filter(Boolean).join(' ').toLowerCase(),
}));
writeFileSync(join(dist, 'search-index.json'), JSON.stringify(index));
const urls = [...pages.keys()].filter(p => !p.endsWith('404.html'));
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${site.baseUrl}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.baseUrl}/sitemap.xml\n`);
console.log(`Build selesai: ${pages.size} halaman HTML, ${anime.length} judul, ${allEps.length} episode, ${genres.length} genre.`);
