/* Version téléphone : comptes admin, accès supporter, données du serveur et rappels de match. */
{
const N=window.ZykorNatif,C=window.ZCONF||{},ready=!!(C.url&&C.key),get=k=>{try{return JSON.parse(localStorage.getItem('zykor.'+k))}catch{return null}},put=(k,v)=>{try{v==null?localStorage.removeItem('zykor.'+k):localStorage.setItem('zykor.'+k,JSON.stringify(v))}catch{}};
/* sans serveur : mode test, tout reste sur ce téléphone */
window.ZPROD=ready;window.ZLOCAL=!ready;if(ready)window.ZBLOB=C.url+'/storage/v1/object/public/images/';
let ses=get('session'),role=get('role'),base=ready?get('serveur'):{v:0,d:get('base')||{}},refreshing=null;const garde=()=>{if(ready)return put('serveur',base);try{localStorage.setItem('zykor.base',JSON.stringify(base.d))}catch{throw{code:'quota_exceeded'}}};const subs=[];
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
const keep=r=>{ses={a:r.access_token,r:r.refresh_token,e:Date.now()+(r.expires_in||3600)*1e3,n:r.user?.user_metadata?.custom_claims?.global_name||r.user?.user_metadata?.full_name||r.user?.user_metadata?.name||ses?.n||'',p:r.user?.user_metadata?.avatar_url||ses?.p||''};put('session',ses)};
const raw=async(p,o={},tok)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),15000);try{return await fetch(C.url+p,{...o,signal:c.signal,cache:'no-store',headers:{apikey:C.key,...(tok?{Authorization:'Bearer '+tok}:{}),...(o.body&&typeof o.body==='string'?{'Content-Type':'application/json'}:{}),...o.headers}})}finally{clearTimeout(t)}};
const out=()=>{ses=null;put('session',null);put('role',null)};
/* renouvelle la session avant expiration ; une seule demande à la fois */
const token=async()=>{if(!ses)return null;if(ses.e-Date.now()>6e4)return ses.a;refreshing??=(async()=>{const r=await raw('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:ses.r})});if(r.ok)keep(await r.json());else if(r.status===400||r.status===401||r.status===403){out();location.reload()}else throw{code:'unavailable'}})().finally(()=>refreshing=null);await refreshing;return ses?.a};
const call=async(p,o)=>{const r=await raw(p,o,await token());if(!r.ok)throw{code:r.status===401||r.status===403?'invalid_argument':r.status===413?'quota_or_state':'unavailable'};return r};
const snap=(c,fc)=>({docs:Object.entries(base?.d[c]||{}).map(([id,v])=>({id,exists:true,data:()=>v})),metadata:{fromCache:!!fc,hasPendingWrites:false}});
const fire=fc=>{for(const[c,f]of subs)f(snap(c,fc));plan()};
let syncing=false,ok=!ready;const sync=async force=>{if(!ready||syncing)return;syncing=true;try{
  const v=await(await call('/rest/v1/rpc/content_version',{method:'POST',body:'{}'})).json();
  if(force||!ok||!base||base.v!==v){const d={};for(let i=0;;i+=1000){const l=await(await call('/rest/v1/content?select=kind,id,data&order=kind,id&limit=1000&offset='+i)).json();for(const x of l)(d[x.kind]??={})[x.id]=x.data;if(l.length<1000)break}
   base={v,d};put('serveur',base);ok=true;fire()}}catch{}finally{syncing=false}};
/* une base distante renvoie les lignes touchées : aucune ligne veut dire « pas admin » */
const write=async(c,id,v)=>{if(ready){const l=await(await call('/rest/v1/content?on_conflict=kind,id',{method:'POST',body:JSON.stringify({kind:c,id,data:v,updated_at:new Date().toISOString()}),headers:{Prefer:'resolution=merge-duplicates,return=representation'}})).json();if(!l.length)throw{code:'invalid_argument'}}base??={d:{}};base.d[c]={...base.d[c],[id]:v};garde();fire()};
const doc=(c,id)=>({id,set:v=>write(c,id,v),update:async v=>{if(!ready)return write(c,id,{...base.d[c]?.[id],...v});const l=await(await call(`/rest/v1/content?select=data&kind=eq.${c}&id=eq.${encodeURIComponent(id)}`)).json();if(!l.length)throw{code:'invalid_argument'};return write(c,id,{...l[0].data,...v})},delete:async()=>{if(ready){const l=await(await call(`/rest/v1/content?kind=eq.${c}&id=eq.${encodeURIComponent(id)}`,{method:'DELETE',headers:{Prefer:'return=representation'}})).json();if(!l.length)throw{code:'invalid_argument'}}if(base?.d[c]){const{[id]:_,...r}=base.d[c];base.d[c]=r;garde()}fire()}});
const db={doc:p=>doc(...p.split('/')),collection:c=>({doc:i=>doc(c,i||rid()),add:v=>doc(c,rid()).set(v),onSnapshot:f=>{subs.push([c,f]);if(base)setTimeout(()=>f(snap(c,!ok)))}})};
const b64=b=>new Promise((y,n)=>{const r=new FileReader;r.onload=()=>y(r.result.split(',')[1]);r.onerror=n;r.readAsDataURL(b)});
const assets={upload:async b=>{const id=rid();if(!ready){if(!N?.save(id,await b64(b)))throw{code:'quota_or_state'};return{id}}await call('/storage/v1/object/images/'+id,{method:'POST',body:b,headers:{'Content-Type':b.type}});return{id}},delete:async id=>{if(!ready)return N?.remove(id);await call('/storage/v1/object/images/'+id,{method:'DELETE'})}};
const droits=async()=>(await(await call('/rest/v1/rpc/est_admin',{method:'POST',body:'{}'})).json())===true;
const admin=()=>role==='admin'&&(!ready||!!ses);
window.claude={use:async n=>({db,assets:admin()?assets:null,user:{canEdit:async()=>admin()}})[n]||null};
/* suivi : toutes les 15 s pendant un match, sinon chaque minute ; jamais en arrière-plan */
const liveNow=()=>Object.values(base?.d.matches||{}).some(m=>{const d=Date.now()-new Date(m.start);return!m.done&&!m.off&&d>-6e4&&d<216e5});
let next=0;setInterval(()=>{if(document.hidden||Date.now()<next)return;next=Date.now()+6e4;sync().then(()=>next=Date.now()+(!ok?1e4:liveNow()?15e3:6e4))},1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)next=0});

/* rappels de match */
const J={val:'Valorant',r6:'Rainbow Six Siege',rl:'Rocket League',cod:'Call of Duty',fn:'Fortnite'};let last=null;
const plan=()=>{if(!base||!role)return;const fav=get('fav'),o=[];for(const m of Object.values(base.d.matches||{})){const t=+new Date(m.start);if(m.done||m.off||fav&&!fav.includes(m.game)||!(t>Date.now()))continue;const v=m.opp?'Zykor contre '+m.opp:m.comp||'Tournoi',x=J[m.game]+(m.comp&&m.opp?' · '+m.comp:'');if(t-9e5>Date.now())o.push({at:t-9e5,title:'Dans 15 minutes : '+v,text:x});o.push({at:t,title:'Coup d’envoi : '+v,text:x})}const j=JSON.stringify(o.sort((a,b)=>a.at-b.at));if(j!==last){last=j;N?.plan(j)}};
document.addEventListener('click',()=>setTimeout(plan,50));

/* écran d'entrée */
const css=document.createElement('style');css.textContent=`#gate{position:fixed;inset:0;z-index:50;overflow:auto;background:radial-gradient(75% 45% at 92% 6%,#e11d4859,transparent),radial-gradient(70% 45% at 0 100%,#7c3aed40,transparent),#07040b;display:flex;flex-direction:column;align-items:center;padding:calc(24px + env(safe-area-inset-top,0px)) 22px calc(28px + env(safe-area-inset-bottom,0px))}#gate>.dq{width:min(66vw,38vh,300px);margin:auto 0}#gate .c{width:100%;max-width:400px;display:grid;gap:10px;text-align:center}#gate h1{font-size:58px;line-height:1;letter-spacing:.03em}#gate .su{margin:0}#gate .c>.mut{margin-bottom:14px}#gate .btn{width:100%;min-height:52px;font-size:14px}#gate .er{color:var(--hot);font-size:14px;font-weight:600;min-height:21px;margin:0}.moi{display:flex;align-items:center;gap:14px;padding:14px 16px}.moi img{width:44px;height:44px;border-radius:50%}`;document.head.append(css);
const gate=document.createElement('div');gate.id='gate';gate.setAttribute('role','dialog');gate.setAttribute('aria-modal','true');gate.setAttribute('aria-label','Entrée dans l’app');
const shut=on=>{for(const i of['top','main'])document.getElementById(i).inert=on;on?document.body.append(gate):gate.remove();document.documentElement.style.overflow=on?'hidden':''};
const home=er=>{gate.innerHTML='<div class="dq"><img src="logo.webp" alt=""></div><div class="c"><h1>Zykor</h1><p class="su">Structure esport</p><p class="mut">Matchs, résultats et actualités de l’équipe.</p><button class="btn w" data-g="dc">Continuer avec Discord</button><button class="btn o" data-g="fan">Continuer sans compte</button>'+(ready?'':'<button class="btn k" data-g="test">Mode test admin</button>')+'<p class="er" role="alert"></p></div>';gate.querySelector('.er').textContent=er||''};
/* Discord s'ouvre dans le navigateur, puis renvoie vers l'app avec un code à usage unique (PKCE) */
const b64u=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const discord=async()=>{if(!ready){home('Le serveur n’est pas encore relié.');return}try{const r=await raw('/auth/v1/settings');if(r.ok&&(await r.json()).external?.discord===false){home('La connexion Discord n’est pas encore activée.');shut(true);return}}catch{home('Connexion impossible. Vérifiez votre réseau.');shut(true);return}const v=b64u(crypto.getRandomValues(new Uint8Array(48)));put('verif',v);const h=crypto.subtle?b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))):await N.sha(v);N.open(C.url+'/auth/v1/authorize?provider=discord&redirect_to='+encodeURIComponent(window.ZREDIR||'fr.zykor.app://connexion')+'&code_challenge='+h+'&code_challenge_method=s256')};
window.ZCODE=async()=>{const u=N?.retour?.();if(!u)return;const q=new URLSearchParams(u.split('#')[0].split('?')[1]||''),code=q.get('code'),v=get('verif');
 const fail=m=>{home(m);shut(true)};if(!code||!v)return fail(q.get('error')==='access_denied'?'Connexion annulée.':/email/i.test(q.get('error_description')||'')?'Ce compte Discord n’a pas d’adresse e-mail vérifiée. Vérifiez-la dans Discord, ou continuez sans compte.':code?'Reprenez la connexion depuis cette page.':'La connexion n’a pas abouti. Réessayez.');
 home('Connexion en cours…');shut(true);gate.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{const r=await raw('/auth/v1/token?grant_type=pkce',{method:'POST',body:JSON.stringify({auth_code:code,code_verifier:v})});put('verif',null);if(!r.ok)return fail('La connexion a expiré. Réessayez.');
  keep(await r.json());const a=await droits();role=a?'admin':'fan';put('role',role);location.hash=a?'staff':'accueil';location.reload()}catch{out();role=null;fail('Connexion impossible. Vérifiez votre réseau.')}};
gate.addEventListener('click',e=>{e.stopPropagation();const g=e.target.closest('[data-g]')?.dataset.g;if(g==='fan'){role='fan';put('role',role);shut(false);plan()}if(g==='test'){role='admin';put('role',role);location.hash='staff';location.reload()}if(g==='dc')discord()});
/* bloc compte, affiché dans Alertes */
const ech=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
window.ZCOMPTE=()=>!ready?`<div class="card moi"><div><p class="b">Mode test : ${admin()?'admin':'supporter'}</p><p class="sm mut">Les données restent sur ce téléphone.</p></div></div><button class="btn k" style="margin-top:12px" data-z="role">Changer de rôle</button>`:ses?`<div class="card moi">${/^https:\/\/cdn\.discordapp\.com\//.test(ses.p)?`<img src="${ech(ses.p)}" alt="">`:''}<div><p class="b">${ech(ses.n||'Compte Discord')}</p><p class="sm mut">${admin()?'Staff':'Supporter'}</p></div></div><button class="btn k" style="margin-top:12px" data-z="out">Se déconnecter</button>`:'<div class="card moi"><p class="mut">Connectez-vous pour être reconnu comme membre du staff.</p></div><button class="btn w" style="margin-top:12px" data-z="dc">Continuer avec Discord</button>';
document.addEventListener('click',async e=>{const z=e.target.closest('[data-z]')?.dataset.z;if(z==='role'){role=null;put('role',null);location.hash='accueil';location.reload()}if(z==='dc'){if(ready)discord();else{home('Le serveur n’est pas encore relié.');shut(true)}}if(z==='out'){e.target.disabled=true;try{await raw('/auth/v1/logout?scope=local',{method:'POST'},ses.a)}catch{}out();location.hash='accueil';location.reload()}});
window.ZRETOUR=()=>{if(gate.isConnected&&role){shut(false);return 1}return 0};
/* les droits sont revérifiés à chaque ouverture : un admin ajouté ou retiré côté serveur change de rôle */
if(ses&&ready)droits().then(a=>{if(a!==admin()){role=a?'admin':'fan';put('role',role);location.reload()}}).catch(()=>{});
if(ready&&role==='admin'&&!ses)role=null;if(!role){home();shut(true)}window.ZCODE();
}
