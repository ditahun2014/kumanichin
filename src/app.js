// KumaNichin — live search, tab populer, filter, tema, katalog
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// ikon SVG inline (duplikat kecil helper build.mjs, untuk render dinamis)
const icon=n=>`<svg class="icon icon-${n}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>`;
const metaHtml=a=>`${a.meta} · <span class="score-inline">${icon('star')}${a.score}</span> · ${a.channel}`;
// tema: default dark seperti aslinya, toggle tersimpan
if(localStorage.getItem('kuma-theme')==='light')document.documentElement.classList.add('light');
$('#themeBtn')?.addEventListener('click',()=>{const l=document.documentElement.classList.toggle('light');localStorage.setItem('kuma-theme',l?'light':'dark')});
const menuBtn=$('#menuBtn'),siteMenu=$('nav.menu');
const setMenu=open=>{siteMenu?.classList.toggle('open',open);menuBtn?.setAttribute('aria-expanded',String(open))};
menuBtn?.addEventListener('click',()=>setMenu(!siteMenu?.classList.contains('open')));
siteMenu?.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
// live search: ranking berjenjang, prioritas judul yang tampil — judul
// diawali query, kata di judul diawali query, judul mengandung query, alias
// diawali query, alias mengandung query, terakhir genre. Di dalam satu
// tingkat urut abjad judul biar hasilnya bisa ditebak.
let index=null;
const inp=$('#liveSearch'),box=$('#liveResults');
async function loadIndex(){if(!index)index=await(await fetch('/search-index.json')).json();return index}
const normText=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9']+/g,' ').replace(/\s+/g,' ').trim();
const escHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function searchRank(a,q){
 const title=normText(a.title),aliases=(a.aliases||[]).map(normText);
 if(title.startsWith(q))return 0;
 if(title.split(' ').some(w=>w.startsWith(q)))return 1;
 if(title.includes(q))return 2;
 if(aliases.some(x=>x.startsWith(q)))return 3;
 if(aliases.some(x=>x.includes(q)))return 4;
 const words=q.split(' ');
 if(words.length>1&&words.every(w=>title.includes(w)))return 2;
 if(words.length>1&&words.every(w=>aliases.join(' ').includes(w)))return 4;
 if((a.genres||[]).some(g=>normText(g).includes(q)))return 5;
 if(a.search&&a.search.includes(q))return 5;
 return -1;
}
function searchItems(items,rawQuery){
 const q=normText(rawQuery);if(!q)return items;
 return items.map(a=>({a,rank:searchRank(a,q)})).filter(x=>x.rank>=0)
  .sort((x,y)=>x.rank-y.rank||x.a.title.localeCompare(y.a.title)).map(x=>x.a);
}
inp?.addEventListener('input',async()=>{const q=inp.value.trim();if(q.length<1){box.style.display='none';return}
 const data=await loadIndex();const hits=searchItems(data,q).slice(0,8);
 box.innerHTML=hits.length?hits.map(a=>`<a href="${a.url}"><img src="${a.poster}" alt="" loading="lazy"><span><strong title="${escHtml(a.title)}">${escHtml(a.title)}</strong><small>${metaHtml(a)}</small></span></a>`).join(''):'<a>Tidak ditemukan</a>';
 box.style.display='block'});
document.addEventListener('click',e=>{if(box&&!e.target.closest('.head-right'))box.style.display='none'});
$('#searchForm')?.addEventListener('submit',e=>{e.preventDefault();location.href='/cari/?q='+encodeURIComponent(inp.value.trim())});
// tab Anime Popular
$$('.tabs button').forEach(b=>b.addEventListener('click',()=>{
 $$('.tabs button').forEach(x=>x.classList.toggle('active',x===b));
 $$('.tab-pane').forEach(p=>p.classList.toggle('active',p.id==='tab-'+b.dataset.tab))}));
// Filter Search sidebar -> katalog dengan query
$('#filterForm')?.addEventListener('submit',e=>{e.preventDefault();const p=new URLSearchParams();
 for(const [k,v] of new FormData(e.target))if(v)p.set(k,v);location.href='/anime/?'+p});
// katalog: filter/sortir client-side dari data-atribut kartu
const grid=$('#catalogGrid');
if(grid){const cards=$$('#catalogGrid .card');const q=new URLSearchParams(location.search);
 for(const k of['genre','status','type','season','studio','tahun']){const el=$('#f-'+k);if(el&&q.get(k))el.value=q.get(k)}
 const apply=()=>{const g=$('#f-genre')?.value||'',s=$('#f-status')?.value||'',t=$('#f-type')?.value||'',se=$('#f-season')?.value||'',st=$('#f-studio')?.value||'',y=$('#f-tahun')?.value||'',sort=$('#f-sort')?.value||'judul';
  let vis=cards.filter(c=>(!g||c.dataset.genres.split('|').includes(g))&&(!s||c.dataset.status===s)&&(!t||c.dataset.type===t)&&(!se||c.dataset.season===se)&&(!st||c.dataset.studio===st)&&(!y||c.dataset.year===y));
  vis.sort((a,b)=>sort==='skor'?b.dataset.score-a.dataset.score:sort==='tahun'?b.dataset.year-a.dataset.year:a.dataset.title.localeCompare(b.dataset.title));
  cards.forEach(c=>c.style.display='none');vis.forEach(c=>{c.style.display='';grid.appendChild(c)});
  const n=$('#catalogCount');if(n)n.textContent=vis.length+' judul'};
 $$('.toolbar select').forEach(el=>el.addEventListener('change',apply));apply()}
// halaman cari
const res=$('#searchResults');
if(res){const q=(new URLSearchParams(location.search).get('q')||'').trim();$('#searchTitle').textContent=q?`Hasil untuk “${q}”`:'Cari Anime';
 loadIndex().then(data=>{const hits=q?searchItems(data,q):data;
  res.innerHTML=hits.length?hits.map(a=>`<article class="card"><a href="${a.url}"><div class="thumb"><img src="${a.poster}" alt="Poster ${escHtml(a.title)}" loading="lazy"><span class="badge b-sub">Sub</span></div><div class="card-body"><h3 title="${escHtml(a.title)}">${escHtml(a.title)}</h3><div class="meta">${metaHtml(a)}</div></div></a></article>`).join(''):'<p>Tidak ada hasil.</p>'})}
