/* Version navigateur (iPhone surtout) : retour de Discord, installation sur l'écran d'accueil. */
{
window.ZREDIR=location.origin+location.pathname.replace(/index\.html$/,'');
window.ZykorNatif={plan(){},open(u){location.href=u},retour(){const q=new URLSearchParams(location.search);if(!q.has('code')&&!q.has('error'))return null;const r='zykor://connexion'+location.search;history.replaceState(null,'',location.pathname+location.hash);return r}};
const pose=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),droid=/Android/.test(ua);
/* les navigateurs intégrés à Discord, Instagram… ne savent pas installer l'app */
const integre=ios&&(!/Safari\//.test(ua)||/Instagram|FBAN|FBAV|Discord|TikTok|Snapchat/i.test(ua));
const P='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
if(!pose&&(ios||droid)&&!sessionStorage.getItem('zykor.vu'))addEventListener('DOMContentLoaded',()=>{
 const s=document.createElement('style');s.textContent='#inst{position:fixed;inset:0;z-index:60;overflow:auto;background:#030102 url(bg.webp) 0 0/cover;display:grid;align-content:safe center;justify-items:center;gap:20px;padding:calc(24px + env(safe-area-inset-top,0px)) 22px calc(24px + env(safe-area-inset-bottom,0px));text-align:center}#inst>img{width:112px;height:112px;border-radius:26px}#inst h1{font-size:40px}#inst ol{list-style:none;margin:0;padding:0;width:100%;max-width:380px;display:grid;gap:10px;text-align:left}#inst li{display:grid;grid-template-columns:36px minmax(0,1fr);gap:12px;align-items:center;background:#170c0eee;padding:13px 14px;line-height:1.35}#inst li>b{font:italic 800 30px/1 var(--disp);color:var(--hot);text-align:center}#inst li svg{display:inline;vertical-align:-5px}#inst .btn{width:100%;max-width:380px;min-height:54px}#inst .bk{min-height:46px;text-decoration:underline;text-underline-offset:4px}';document.head.append(s);
 const d=document.createElement('div');d.id='inst';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Installer Zykor');
 const e=t=>'<ol>'+t.map((x,i)=>'<li><b>'+(i+1)+'</b><span>'+x+'</span></li>').join('')+'</ol>';
 d.innerHTML='<img src="icone-180.png" alt=""><h1>Installe Zykor</h1>'+(droid?'<p>L’app Android te prévient avant chaque match.</p><a class="btn" href="Zykor.apk" download>Télécharger pour Android</a>':integre?'<p>Ouvre d’abord ce lien dans Safari pour pouvoir installer l’app.</p>'+e(['Touche le menu <strong>…</strong> ou l’icône de partage','Choisis <strong>Ouvrir dans Safari</strong>'])+'<button class="btn" data-i="lien">Copier le lien</button>':e(['Touche <strong>Partager</strong> '+P+' (il peut être dans le menu <strong>…</strong>)','Choisis <strong>Sur l’écran d’accueil</strong>','Touche <strong>Ajouter</strong>, puis ouvre Zykor depuis ton écran d’accueil']))+'<button class="bk" data-i="non">Continuer dans le navigateur</button>';
 d.addEventListener('click',async v=>{v.stopPropagation();const b=v.target.closest('[data-i]');if(!b)return;if(b.dataset.i==='lien'){try{await navigator.clipboard.writeText(window.ZREDIR);b.textContent='Lien copié'}catch{b.textContent=window.ZREDIR}return}try{sessionStorage.setItem('zykor.vu','1')}catch{}d.remove()});
 /* après un retour de Discord, on va droit au but */
 if(!/[?&](code|error)=/.test(window.ZDEPART||''))document.body.append(d)});
window.ZDEPART=location.search;
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
