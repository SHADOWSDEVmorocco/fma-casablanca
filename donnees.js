/* Lien entre le site public et la base : lit le catalogue, enregistre commandes et visites. */
{
const C=window.FMA_CONFIG||{},actif=C.demo||!!C.projectId;
const base=`${C.hote||'https://firestore.googleapis.com'}/v1/projects/${C.projectId}/databases/(default)/documents`,cle='?key='+C.apiKey;
const nom=p=>`projects/${C.projectId}/databases/(default)/documents/${p}`;
const enc=v=>v===null?{nullValue:null}:typeof v==='string'?{stringValue:v}:typeof v==='boolean'?{booleanValue:v}:Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
const dec=v=>'mapValue'in v?champs(v.mapValue.fields):'arrayValue'in v?(v.arrayValue.values||[]).map(dec):'integerValue'in v?+v.integerValue:'nullValue'in v?null:Object.values(v)[0];
const champs=f=>Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,dec(v)]));
const lire=(k,s=localStorage)=>{try{return JSON.parse(s.getItem(k))}catch{return null}},ecrire=(k,v,s=localStorage)=>{try{s.setItem(k,JSON.stringify(v));return true}catch{return false}};
const hasard=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('');

async function creer(coll,id,data){
  if(C.demo){const d=lire('fma-demo')||{};(d[coll]||={})[id]={...data,le:Date.now()};ecrire('fma-demo',d);return}
  const r=await fetch(base+':commit'+cle,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({writes:[{update:{name:nom(coll+'/'+id),fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,enc(v)]))},updateTransforms:[{fieldPath:'le',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]})});
  if(!r.ok&&r.status!==409)throw Error('base '+r.status);
}

/* Visites : identifiant au hasard, sans nom ni adresse. Les appareils de l'admin ne sont pas comptés. */
const compter=actif&&!lire('fma-admin')&&(!navigator.webdriver||C.test);
let v=lire('fma-v'),nouveau=!v;if(compter&&nouveau){v=hasard(12);ecrire('fma-v',v)}
function origine(){
  const u=new URLSearchParams(location.search).get('utm_source');if(u)return u.slice(0,40).toLowerCase();
  let h='';try{h=new URL(document.referrer).hostname.replace(/^(www|m|l|lm)\./,'')}catch{}
  if(!h||h===location.hostname)return 'Accès direct';
  for(const[m,n]of[['facebook','Facebook'],['instagram','Instagram'],['google','Google'],['tiktok','TikTok'],['whatsapp','WhatsApp'],['bing','Bing']])if(h.includes(m))return n;
  return h.slice(0,40);
}
const app=matchMedia('(max-width:820px)').matches?'mobile':'ordinateur';let erreurs=0;
function evt(t,art='',txt='',ms=0){if(!compter)return;if(t==='erreur'&&++erreurs>3)return;
  creer('evenements',hasard(20),{t,v:v||'?',n:nouveau,src:origine(),app,ms:Math.round(ms),art:String(art).slice(0,80),txt:String(txt).slice(0,200)}).catch(()=>{})}
addEventListener('error',e=>e.message&&evt('erreur','',`${e.message} (${(e.filename||'').split('/').pop()}:${e.lineno||0})`));
addEventListener('load',()=>setTimeout(()=>{const s=lire('fma-s',sessionStorage);if(s&&Date.now()-s<18e5)return;ecrire('fma-s',Date.now(),sessionStorage);
  evt('visite','','',performance.getEntriesByType('navigation')[0]?.loadEventEnd||0)},300));

if(C.demo)document.getElementById('vers-admin').hidden=false;
window.Donnees={
  actif,evt,hasard,
  /* Un seul document contient tout le catalogue : une lecture par visite. */
  async site(appliquer){
    if(!actif)return;
    if(C.demo){const f=()=>{const s=lire('fma-demo')?.site;if(s)appliquer(s)};f();addEventListener('storage',e=>e.key==='fma-demo'&&f());return}
    const garde=lire('fma-site');if(garde)appliquer(garde);
    const r=await fetch(base+'/public/site'+cle);if(!r.ok)return;
    const s=champs((await r.json()).fields);if(JSON.stringify(s)!==JSON.stringify(garde)){ecrire('fma-site',s);appliquer(s)}
  },
  /* « photo:ID » = photo ajoutée depuis l'admin ; sinon chemin d'un fichier du site. */
  async photo(img,ref){
    if(!ref?.startsWith('photo:')){img.src=ref||'img/favicon.svg';return}
    const id=ref.slice(6);if(C.demo){img.src=lire('fma-demo')?.photos?.[id]||'img/favicon.svg';return}
    try{const u=base+'/photos/'+encodeURIComponent(id)+cle;let c=null,r;try{c=await caches.open('fma-photos');r=await c.match(u)}catch{}
      if(!r){r=await fetch(u);if(r.ok&&c)c.put(u,r.clone()).catch(()=>{})}
      const d=champs((await r.json()).fields).d;if(/^data:image\/(webp|jpeg|png);base64,/.test(d))img.src=d}catch{img.src='img/favicon.svg'}
  },
  /* Même demande renvoyée dans les 30 minutes : même numéro, pas de doublon. */
  numero(sig){const l=lire('fma-num');if(l&&l.sig===sig&&Date.now()-l.t<18e5)return l.id;const id=hasard(7);ecrire('fma-num',{sig,id,t:Date.now()});this._n={sig,id};return id},
  commande(id,c){if(!actif)return;const vide={type:'commande',mode:'detail',lignes:'[]',total:0,liv:false,nom:'',tel:'',quartier:'',adresse:'',remarque:'',ville:'',articles:'',quantite:'',statut:'nouvelle'};
    const fait=lire('fma-envoyes')||[];if(fait.includes(id))return;
    creer('commandes',id,{...vide,...c}).then(()=>ecrire('fma-envoyes',[...fait,id].slice(-20))).catch(e=>evt('erreur','','Commande non enregistrée : '+e.message));evt('commande',c.type||'commande')}
};
}
