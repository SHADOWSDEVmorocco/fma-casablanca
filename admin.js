/* Espace admin FMA. Toute donnée venue d'un visiteur passe par esc() avant affichage. */
const C=window.FMA_CONFIG||{};
if(!C.demo&&!C.projectId){document.getElementById('attente').textContent='L’espace admin n’est pas encore relié à sa base de données. Suivez LISEZ-MOI.txt.';await new Promise(()=>{})}
const B=await import(C.demo?'./base-demo.js':'./base-firebase.js');
const $=i=>document.getElementById(i),all=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const net=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const dh=n=>Number(n||0).toLocaleString('fr-FR')+' DH',nb=n=>Number(n||0).toLocaleString('fr-FR');
const quand=t=>new Date(t).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const jour=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const minuit=n=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-n);return +d};
let T;const dire=t=>{const d=$('dit');d.textContent=t;d.hidden=false;clearTimeout(T);T=setTimeout(()=>d.hidden=true,2800)};
const tenter=async(f,ok)=>{try{await f();if(ok)dire(ok);return true}catch(e){console.error(e);dire('Échec : '+(e.code==='permission-denied'?'droits insuffisants':e.message));return false}};
const STATUTS={nouvelle:'Nouvelle',confirmee:'Confirmée',livree:'Livrée',annulee:'Annulée'};
let S=null,CMD=[],periode=30,filtre='toutes',cherche='',fart={q:'',cat:'',etat:''},pret=false;

/* ---- Connexion ---- */
$('entree').onsubmit=async e=>{e.preventDefault();$('e-err').hidden=true;try{await B.connexion($('e-mail').value.trim(),$('e-mdp').value);$('e-mdp').value=''}catch(x){$('e-err').textContent=/network/.test(x.code)?'Connexion internet impossible.':/too-many/.test(x.code)?'Trop d’essais. Attendez quelques minutes.':'E-mail ou mot de passe incorrect.';$('e-err').hidden=false}};
$('e-oubli').onclick=async()=>{const m=$('e-mail').value.trim();$('e-err').hidden=false;if(!m){$('e-err').textContent='Écrivez d’abord votre e-mail.';return}try{await B.oubli(m)}catch{}$('e-err').textContent='Si ce compte existe, un e-mail vient de partir pour changer le mot de passe.'};
$('sortir').onclick=()=>B.sortie();
if(B.demo){$('demo').hidden=false;$('d-raz').onclick=B.raz;$('sortir').hidden=true}
/* ---- Alerte nouvelle commande ---- */
let son;addEventListener('pointerdown',()=>{try{son||=new AudioContext();son.resume()}catch{}});
function sonner(c){dire('Nouvelle commande de '+c.nom);try{[0,.18].forEach((d,i)=>{const o=son.createOscillator(),g=son.createGain();o.frequency.value=i?1175:880;g.gain.setValueAtTime(.2,son.currentTime+d);g.gain.exponentialRampToValueAtTime(.001,son.currentTime+d+.3);o.connect(g).connect(son.destination);o.start(son.currentTime+d);o.stop(son.currentTime+d+.32)})}catch{}
  try{if(Notification.permission==='granted')new Notification('Nouvelle commande FMA',{body:c.nom,icon:'../img/icone-180.png'})}catch{}}

/* ---- Pages ---- */
const PAGES={bord,commandes,articles,reglages,etat};const page=()=>PAGES[location.hash.slice(1)]?location.hash.slice(1):'bord';
function aller(){const p=page();for(const k in PAGES)$('v-'+k).hidden=k!==p;all('#menu>a').forEach(a=>a.hash==='#'+p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));if(S)PAGES[p]();scrollTo(0,0)}
addEventListener('hashchange',aller);
/* Ne redessine pas une page pendant qu'on y écrit */
function redessiner(l){const p=page();if(!S)return;if(!$('v-'+p).innerHTML)return aller();if(l.includes(p)&&!$('v-'+p).contains(document.activeElement?.matches('input,textarea,select')?document.activeElement:null))PAGES[p]()}

/* ---- Tableau de bord ---- */
function resumer(ev){const m={};for(const e of ev){const k=jour(e.le),j=m[k]||=vide();if(e.t==='visite'){j.visites++;j.n+=e.n?1:0;j.mobile+=e.app==='mobile'?1:0;plus(j.src,e.src);if(e.ms){j.ms+=e.ms;j.mn++}}if(e.t==='panier'||e.t==='prix')plus(j.art,e.art);if(e.t==='introuvable')plus(j.rien,e.txt);if(e.t==='erreur')j.erreurs++;(j.u||=new Set).add(e.v)}
  for(const j of Object.values(m)){j.visiteurs=j.u.size;delete j.u}return m}
const vide=()=>({visites:0,visiteurs:0,n:0,mobile:0,src:{},art:{},rien:{},erreurs:0,ms:0,mn:0}),plus=(o,k,n=1)=>{if(k)o[k]=(o[k]||0)+n};
/* Les jours passés sont résumés une seule fois, pour rester dans l'offre gratuite */
async function jours(n){const fin=minuit(-1),deb=minuit(n-1),cles=Array.from({length:n},(_,i)=>jour(minuit(n-1-i)));
  if(B.demo){const m=resumer(await B.evenements(deb,fin));return cles.map(k=>[k,m[k]||vide()])}
  const auj=cles.at(-1),st=await B.stats(cles[0],auj),ne=jour(S.debut||Date.now()),manque=cles.filter(k=>k<auj&&k>=ne&&!st[k]);
  const [direct,vieux]=await Promise.all([B.evenements(minuit(0),fin),manque.length?B.evenements(+new Date(manque[0]+'T00:00'),minuit(0)):[]]);
  if(manque.length){const r=resumer(vieux),w=Object.fromEntries(manque.map(k=>[k,r[k]||vide()]));Object.assign(st,w);if(vieux.length<8000)B.ecrireStats(w).catch(console.error)}
  Object.assign(st,resumer(direct));return cles.map(k=>[k,st[k]||vide()])}
const total=c=>c.statut==='annulee'?0:+(c.confirme||c.total||0);
let tour=0;
async function bord(){
  const v=$('v-bord'),moi=++tour;if(!v.innerHTML)v.innerHTML='<p>Chargement des statistiques…</p>';
  let J;try{J=await jours(periode)}catch(e){v.innerHTML=`<p class="err">Statistiques indisponibles : ${esc(e.message)}</p>`;return}
  if(moi!==tour)return;const X=vide();for(const[,j]of J){for(const k of['visites','visiteurs','n','mobile','erreurs','ms','mn'])X[k]+=j[k]||0;for(const k of['src','art','rien'])for(const[a,b]of Object.entries(j[k]||{}))plus(X[k],a,b)}
  const cs=CMD.filter(c=>c.le>=minuit(periode-1)),ca=cs.reduce((s,c)=>s+total(c),0),val=cs.filter(c=>c.statut!=='annulee').length;
  const rang=(o,f=esc)=>{const l=Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,7),m=l[0]?.[1]||1;return l.length?`<ul class="rang">${l.map(([k,n])=>`<li><span>${f(k)}</span><b>${nb(n)}</b><i style="width:${n/m*100}%"></i></li>`).join('')}</ul>`:'<p class="doux">Rien sur cette période.</p>'};
  v.innerHTML=`<div class="tete"><h1>Tableau de bord</h1><div class="onglets" role="group" aria-label="Période">${[[7,'7 jours'],[30,'30 jours'],[90,'90 jours']].map(([n,t])=>`<button data-p="${n}" aria-pressed="${n===periode}">${t}</button>`).join('')}</div></div>
<div class="chiffres"><div><b>${nb(X.visites)}</b><span>visites</span></div><div><b>${nb(X.visiteurs)}</b><span>visiteurs, comptés une fois par jour</span></div><div><b>${nb(val)}</b><span>commandes et demandes</span></div><div><b>${X.visites?(val/X.visites*100).toLocaleString('fr-FR',{maximumFractionDigits:1})+' %':'0 %'}</b><span>des visites donnent une commande</span></div><div><b>${dh(ca)}</b><span>montant des commandes chiffrées</span></div></div>
<h2>Visites par jour</h2><div class="graph" id="graph"></div><details><summary>Voir en tableau</summary><table><thead><tr><th>Jour</th><th>Visites</th><th>Visiteurs</th><th>Commandes</th></tr></thead><tbody>${[...J].reverse().map(([k,j])=>`<tr><td>${joli(k)}</td><td>${j.visites}</td><td>${j.visiteurs}</td><td>${cs.filter(c=>jour(c.le)===k).length}</td></tr>`).join('')}</tbody></table></details>
<div class="cols"><div><h2>Articles les plus demandés</h2><p class="doux">Ajouts au panier et demandes de prix</p>${rang(X.art,k=>esc(S.produits[k]?.nom||k))}</div><div><h2>D’où viennent les visiteurs</h2><p class="doux">Site ou application d’origine</p>${rang(X.src)}</div>
<div><h2>Recherches sans résultat</h2><p class="doux">Articles que les clients cherchent et ne trouvent pas</p>${rang(X.rien)}</div><div><h2>Téléphone ou ordinateur</h2><p class="doux">Appareil utilisé pour la visite</p>${X.visites?rang({'Téléphone':X.mobile,'Ordinateur':X.visites-X.mobile}):rang({})}</div></div>`;
  all('[data-p]',v).forEach(b=>b.onclick=()=>{periode=+b.dataset.p;bord()});dessin(J);
}
const joli=k=>new Date(k+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
let DJ;function dessin(J){DJ=J;const g=$('graph');if(!g||!g.clientWidth)return;const W=g.clientWidth,H=230,b=24,l=34,m=Math.max(4,...J.map(j=>j[1].visites)),pas=[1,2,5,10,20,25,50,100,200,250,500,1000,2000,5000,10000].find(p=>m/p<=4)||Math.ceil(m/4),M=Math.ceil(m/pas)*pas,y=n=>H-b-n/M*(H-b-10),w=(W-l)/J.length,e=Math.min(24,Math.max(2,w-2)),s=Math.ceil(J.length/(W<500?4:8));
  g.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Visites par jour">${Array.from({length:M/pas+1},(_,i)=>`<line x1="${l}" x2="${W}" y1="${y(i*pas)}" y2="${y(i*pas)}" stroke="#ddd2e6"/><text x="${l-8}" y="${y(i*pas)+4}" text-anchor="end">${nb(i*pas)}</text>`).join('')}${J.map(([k,j],i)=>{const x=l+i*w+(w-e)/2,h=H-b-y(j.visites),r=Math.min(4,h,e/2);return `<g tabindex="0" data-i="${i}" role="img" aria-label="${joli(k)} : ${j.visites} visites"><rect x="${l+i*w}" y="0" width="${w}" height="${H-b}" fill="transparent"/>${h>0?`<path class="bar" d="M${x} ${H-b}v${-(h-r)}q0 ${-r} ${r} ${-r}h${e-2*r}q${r} 0 ${r} ${r}v${h-r}z"/>`:''}</g>${i%s===0?`<text x="${l+i*w+w/2}" y="${H-5}" text-anchor="middle">${joli(k)}</text>`:''}`}).join('')}</svg><div class="bulle" hidden></div>`;
  const u=g.querySelector('.bulle');all('g',g).forEach(q=>{const f=()=>{const i=+q.dataset.i,[k,j]=J[i];u.textContent=`${joli(k)} : ${j.visites} visites, ${j.visiteurs} visiteurs`;u.hidden=false;u.style.left=Math.min(W-105,Math.max(105,l+i*w+w/2))+'px';u.style.top=Math.max(38,y(j.visites))+'px'};q.onpointerenter=q.onfocus=f;q.onpointerleave=q.onblur=()=>u.hidden=true})}
addEventListener('resize',()=>DJ&&page()==='bord'&&dessin(DJ));

/* ---- Commandes ---- */
const lignes=c=>{try{const l=JSON.parse(c.lignes);return Array.isArray(l)?l.slice(0,200).map(x=>({id:String(x.id??''),n:String(x.n??''),o:String(x.o??''),q:+x.q||0,p:+x.p||0})):[]}catch{return[]}};
const resume=c=>c.type==='devis'?`Demande de gros : ${c.articles||''}`:lignes(c).map(l=>`${l.q} × ${l.n}`).join(', ');
const inter=t=>{const n=String(t).replace(/\D/g,'').replace(/^00/,'');return n.startsWith('212')?n:'212'+n.replace(/^0/,'')};
function commandes(){
  const v=$('v-commandes'),m=net(cherche),L=CMD.filter(c=>(filtre==='toutes'||c.statut===filtre)&&(!m||net([c.id,c.nom,c.tel,c.quartier,c.ville,resume(c)].join(' ')).includes(m))),n=k=>CMD.filter(c=>c.statut===k).length;
  let notif='';try{if(!B.demo&&Notification.permission==='default')notif='<button class="b cl" id="c-notif">Activer les alertes</button>'}catch{}
  v.innerHTML=`<div class="tete"><h1>Commandes</h1>${notif}<button class="b cl" id="c-csv">Exporter (Excel)</button></div><div class="onglets" role="group" aria-label="Statut" style="margin-bottom:12px"><button data-f="toutes" aria-pressed="${filtre==='toutes'}">Toutes ${CMD.length}</button>${Object.entries(STATUTS).map(([k,t])=>`<button data-f="${k}" aria-pressed="${filtre===k}">${t} ${n(k)}</button>`).join('')}</div>
<input id="c-q" type="search" placeholder="Nom, téléphone, numéro, article" aria-label="Chercher une commande" value="${esc(cherche)}" style="margin-bottom:12px">
${L.length?`<ul class="liste">${L.slice(0,200).map(c=>`<li><button class="cmd" data-id="${esc(c.id)}"><span class="st ${esc(c.statut)}">${esc(STATUTS[c.statut]||c.statut)}</span><span><b>${esc(c.nom)}</b><small>${esc(c.quartier||c.ville||(c.type==='devis'?'Revendeur':'Retrait en boutique'))}</small></span><span class="art">${esc(resume(c))}</span><span class="to"><b>${total(c)?dh(total(c)):'À chiffrer'}</b></span><small class="dt">${quand(c.le)}</small></button></li>`).join('')}</ul>`:`<p>${CMD.length?'Aucune commande ne correspond.':'Aucune commande pour le moment. Elles arrivent ici dès qu’un client valide son panier.'}</p>`}`;
  all('[data-f]',v).forEach(b=>b.onclick=()=>{filtre=b.dataset.f;commandes()});all('.cmd',v).forEach(b=>b.onclick=()=>voir(b.dataset.id));
  $('c-q').oninput=e=>{cherche=e.target.value;const p=e.target.selectionStart;commandes();$('c-q').focus();$('c-q').setSelectionRange(p,p)};
  $('c-csv').onclick=()=>exporter(L);if($('c-notif'))$('c-notif').onclick=async()=>{await Notification.requestPermission();commandes()};
}
const D=$('fiche'),fermer=()=>D.close();D.onclick=e=>{if(e.target===D)fermer()};
function panneau(h){D.innerHTML=`<div class="pn">${h}</div>`;if(!D.open)D.showModal();D.scrollTop=0;D.querySelector('.x').onclick=fermer}
/* Suppression en deux clics, sans fenêtre du navigateur */
const deuxClics=(b,f)=>{const t=b.textContent;b.onclick=()=>{if(b.dataset.sur)return f();b.dataset.sur=1;b.textContent='Confirmer la suppression';setTimeout(()=>{delete b.dataset.sur;b.textContent=t},4000)}};
function voir(id){
  const c=CMD.find(x=>x.id===id);if(!c)return;const L=lignes(c),dv=c.type==='devis',k=c.mode==='gros'?'g':'d';
  const actuel=l=>{const p=S.produits[l.id];return +(p?.opts?.find(o=>o.n===l.o)?.[k]||p?.[k]||0)},calc=L.reduce((s,l)=>s+l.q*actuel(l),0);
  const msg=`Bonjour ${c.nom}, ici FMA. ${dv?'Nous avons bien reçu votre demande de prix de gros.':`Nous avons bien reçu votre commande n° ${c.id}.`}`;
  panneau(`<header><h2>${dv?'Demande de gros':'Commande'} n° ${esc(c.id)}</h2><button class="x" aria-label="Fermer">×</button></header>
<p class="doux">Reçue le ${quand(c.le)}, ${c.mode==='gros'?'achat en gros':'achat au détail'}</p>
<div class="act"><a class="b wa" href="https://wa.me/${inter(c.tel)}?text=${encodeURIComponent(msg)}">WhatsApp</a><a class="b cl" href="tel:+${inter(c.tel)}">Appeler ${esc(c.tel)}</a>${B.demo?'':'<button class="b cl" id="o-imp">Imprimer</button>'}</div>
<label>Statut<select id="o-st">${Object.entries(STATUTS).map(([k,t])=>`<option value="${k}"${c.statut===k?' selected':''}>${t}</option>`).join('')}</select></label>
<dl><dt>Client</dt><dd>${esc(c.nom)}</dd><dt>Téléphone</dt><dd>${esc(c.tel)}</dd>${dv?`<dt>Ville</dt><dd>${esc(c.ville)}</dd><dt>Articles</dt><dd>${esc(c.articles)}</dd><dt>Quantité</dt><dd>${esc(c.quantite)}</dd>`:`<dt>Remise</dt><dd>${c.liv?'Livraison':'Retrait en boutique'}</dd>${c.liv?`<dt>Quartier</dt><dd>${esc(c.quartier)}</dd><dt>Adresse</dt><dd>${esc(c.adresse)}</dd>`:''}${c.remarque?`<dt>Remarque</dt><dd>${esc(c.remarque)}</dd>`:''}`}</dl>
${dv?'':`<table><thead><tr><th>Article</th><th>Qté</th><th>Prix</th></tr></thead><tbody>${L.map(l=>{const a=actuel(l);return `<tr><td>${esc(l.n)}<br><span class="doux">${esc(l.o)}</span></td><td>${l.q}</td><td>${l.p?dh(l.p):'Non affiché'}${a&&a!==l.p?`<br><span class="att">Prix actuel ${dh(a)}</span>`:''}</td></tr>`}).join('')}</tbody></table>${c.total?`<p>Total vu par le client : <b>${dh(c.total)}</b></p>`:calc?`<p>Total aux prix actuels : <b>${dh(calc)}</b></p>`:''}`}
<label>Montant confirmé avec le client (DH)<input id="o-tot" type="number" min="0" step="any" inputmode="decimal" value="${esc(c.confirme||'')}"></label>
<label>Note interne<textarea id="o-note" rows="2">${esc(c.note||'')}</textarea></label>
<div class="act"><button class="b" id="o-ok">Enregistrer</button><button class="b ro" id="o-sup">Supprimer</button></div>`);
  $('o-ok').onclick=async()=>{if(await tenter(()=>B.majCommande(id,{statut:$('o-st').value,confirme:Math.max(0,+$('o-tot').value||0),note:$('o-note').value.slice(0,2000)}),'Commande enregistrée'))fermer()};
  if($('o-imp'))$('o-imp').onclick=()=>print();
  deuxClics($('o-sup'),async()=>{if(await tenter(()=>B.supprCommande(id),'Commande supprimée'))fermer()});
}
async function exporter(L){
  const q=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const t='\ufeff'+[['Numéro','Date','Statut','Type','Mode','Nom','Téléphone','Quartier ou ville','Adresse','Articles','Montant','Note'],...L.map(c=>[c.id,new Date(c.le).toLocaleString('fr-FR'),STATUTS[c.statut],c.type,c.mode,c.nom,c.tel,c.quartier||c.ville,c.adresse,resume(c),total(c)||'',c.note])].map(r=>r.map(q).join(';')).join('\r\n');
  if(B.demo&&self!==top)return dire('L’export fonctionne sur le site installé, pas dans cet aperçu.');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8'}));a.download=`commandes-fma-${jour(Date.now())}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}

/* ---- Articles ---- */
const photos={};async function image(img,ref){if(!ref)return img.src='../img/favicon.svg';if(!ref.startsWith('photo:'))return img.src='../'+ref;const id=ref.slice(6);const d=photos[id]||=await B.lirePhoto(id).catch(()=>'');img.src=/^data:image\/(webp|jpeg|png);base64,/.test(d)?d:'../img/favicon.svg'}
const rayons=()=>Object.entries(S.categories||{}).sort((a,b)=>a[1].rang-b[1].rang),aPrix=p=>p.d>0||(p.opts?.length&&p.opts.every(o=>o.d>0));
function articles(){
  const v=$('v-articles'),m=net(fart.q),P=Object.entries(S.produits).sort((a,b)=>(S.categories[a[1].cat]?.rang??99)-(S.categories[b[1].cat]?.rang??99)||a[1].rang-b[1].rang);
  const L=P.filter(([,p])=>(!m||net([p.nom,p.marque,p.desc,...(p.opts||[]).map(o=>o.n)].join(' ')).includes(m))&&(!fart.cat||p.cat===fart.cat)&&(!fart.etat||(fart.etat==='prix'?!aPrix(p):fart.etat==='rupture'?p.stock===false:p.visible===false))),sp=P.filter(([,p])=>!aPrix(p)).length;
  v.innerHTML=`<div class="tete"><h1>Articles</h1><button class="b" id="a-new">Ajouter un article</button></div>
<div class="outils"><input id="a-q" type="search" placeholder="Chercher un article" aria-label="Chercher un article" value="${esc(fart.q)}"><select id="a-cat" aria-label="Catégorie"><option value="">Toutes les catégories</option>${rayons().map(([k,c])=>`<option value="${esc(k)}"${fart.cat===k?' selected':''}>${esc(c.nom)}</option>`).join('')}</select><select id="a-et" aria-label="État">${[['','Tous les états'],['prix','Sans prix'],['rupture','En rupture'],['cache','Masqués']].map(([k,t])=>`<option value="${k}"${fart.etat===k?' selected':''}>${t}</option>`).join('')}</select></div>
<p class="doux" style="margin-bottom:10px">${L.length} article${L.length>1?'s':''}${sp?`, dont ${sp} sans prix au total. Écrivez un prix et passez au suivant : il s’enregistre tout seul.`:'.'}</p>
<ul class="liste">${L.map(([id,p])=>{const n=esc(p.nom),va=(p.opts||[]).some(o=>o.d||o.g);return `<li class="art-l${p.visible===false?' cache':''}" data-id="${esc(id)}"><img alt=""><div><b>${n}</b><small>${esc(S.categories[p.cat]?.nom||p.cat)}${p.opts?.length?`, ${p.opts.length} modèle${p.opts.length>1?'s':''}`:''}${va?', prix par modèle':''}</small></div><label class="prix">Détail<input data-k="d" type="number" min="0" step="any" inputmode="decimal" value="${p.d||''}" aria-label="Prix détail de ${n}"></label><label class="prix g">Gros<input data-k="g" type="number" min="0" step="any" inputmode="decimal" value="${p.g||''}" aria-label="Prix de gros de ${n}"></label><label class="case etats"><input type="checkbox" data-k="stock"${p.stock!==false?' checked':''} aria-label="${n} en stock">En stock</label><button class="b cl mod" aria-label="Modifier ${n}">Modifier</button></li>`}).join('')}</ul>`;
  all('.art-l',v).forEach(l=>{const id=l.dataset.id,p=S.produits[id];image(l.querySelector('img'),p.photo);l.querySelector('.mod').onclick=()=>editer(id);
    all('[data-k]',l).forEach(i=>i.onchange=()=>{const k=i.dataset.k,val=k==='stock'?i.checked:Math.max(0,+i.value||0);tenter(()=>B.majProduit(id,{...S.produits[id],[k]:val}),`${p.nom} : enregistré`)})});
  $('a-new').onclick=()=>editer();$('a-cat').onchange=e=>{fart.cat=e.target.value;articles()};$('a-et').onchange=e=>{fart.etat=e.target.value;articles()};
  $('a-q').oninput=e=>{fart.q=e.target.value;const x=e.target.selectionStart;articles();$('a-q').focus();$('a-q').setSelectionRange(x,x)};
}
/* Photo ramenée à 800 × 800 sur fond blanc, moins de 700 Ko */
async function preparer(f){const b=await createImageBitmap(f,{imageOrientation:'from-image'}),c=document.createElement('canvas');c.width=c.height=800;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,800,800);const q=Math.min(740/b.width,740/b.height);x.imageSmoothingQuality='high';x.drawImage(b,(800-b.width*q)/2,(800-b.height*q)/2,b.width*q,b.height*q);for(const n of[.86,.7,.5]){const d=c.toDataURL('image/jpeg',n);if(d.length<7e5)return d}throw Error('photo trop lourde')}
const slug=t=>net(t).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'article';
function editer(id){
  const neuf=!id,p=neuf?{nom:'',cat:fart.cat||rayons()[0]?.[0],marque:'',desc:'',opts:[],stock:true,visible:true,photo:''}:S.produits[id];let nouvelle='';
  const mq=[...new Set(Object.values(S.produits).map(x=>x.marque).filter(Boolean))].sort();
  const vr=(o={})=>`<div class="var"><input data-v="n" placeholder="128 Go, iPhone 15…" aria-label="Modèle" value="${esc(o.n)}"><input data-v="d" type="number" min="0" step="any" inputmode="decimal" placeholder="Détail" aria-label="Prix détail du modèle" value="${o.d||''}"><input data-v="g" type="number" min="0" step="any" inputmode="decimal" placeholder="Gros" aria-label="Prix gros du modèle" value="${o.g||''}"><button type="button" aria-label="Retirer ce modèle">×</button></div>`;
  panneau(`<header><h2>${neuf?'Nouvel article':esc(p.nom)}</h2><button class="x" aria-label="Fermer">×</button></header>
<div class="photo"><img id="p-img" alt=""><label>Photo<input id="p-photo" type="file" accept="image/*"><span class="doux">Produit seul sur fond blanc, bien éclairé. Elle est recadrée en carré.</span></label></div>
<label>Nom<input id="p-nom" maxlength="80" value="${esc(p.nom)}"></label>
<div class="f2"><label>Catégorie<select id="p-cat">${rayons().map(([k,c])=>`<option value="${esc(k)}"${p.cat===k?' selected':''}>${esc(c.nom)}</option>`).join('')}<option value="+">Nouvelle catégorie…</option></select></label><label>Marque<input id="p-mq" list="mqs" maxlength="40" value="${esc(p.marque)}"><datalist id="mqs">${mq.map(m=>`<option value="${esc(m)}">`).join('')}</datalist></label></div>
<label id="p-ncl" hidden>Nom de la nouvelle catégorie<input id="p-nc" maxlength="40"></label>
<label>Description courte<input id="p-desc" maxlength="160" value="${esc(p.desc)}"></label>
<div class="f2"><label class="prix">Prix détail<input id="p-d" type="number" min="0" step="any" inputmode="decimal" value="${p.d||''}"></label><label class="prix">Prix de gros<input id="p-g" type="number" min="0" step="any" inputmode="decimal" value="${p.g||''}"></label></div>
<fieldset><legend>Modèles ou capacités</legend><p class="doux" style="margin-bottom:8px">Remplissez un prix ici seulement s’il change selon le modèle.</p><div id="p-vars">${(p.opts||[]).map(vr).join('')}</div><button type="button" class="b cl" id="p-plus">Ajouter un modèle</button></fieldset>
<div><label class="case"><input type="checkbox" id="p-st"${p.stock!==false?' checked':''}>En stock</label><label class="case"><input type="checkbox" id="p-vi"${p.visible!==false?' checked':''}>Visible sur le site</label>${neuf?'':'<label class="case"><input type="checkbox" id="p-un">Mettre en premier dans sa catégorie</label>'}</div>
<p class="err" id="p-err" role="alert" hidden></p><div class="act"><button class="b" id="p-ok">${neuf?'Ajouter au site':'Enregistrer'}</button>${neuf?'':'<button class="b ro" id="p-sup">Supprimer</button>'}</div>`);
  image($('p-img'),p.photo);$('p-cat').onchange=e=>$('p-ncl').hidden=e.target.value!=='+';
  $('p-plus').onclick=()=>{$('p-vars').insertAdjacentHTML('beforeend',vr());$('p-vars').lastElementChild.firstElementChild.focus()};$('p-vars').onclick=e=>{if(e.target.matches('button'))e.target.parentElement.remove()};
  const faute=t=>{$('p-err').textContent=t;$('p-err').hidden=false};
  $('p-photo').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{nouvelle=await preparer(f);$('p-img').src=nouvelle;$('p-err').hidden=true}catch{faute('Cette photo ne peut pas être lue. Essayez en JPG ou PNG.')}};
  $('p-ok').onclick=async()=>{
    const nom=$('p-nom').value.trim();if(!nom)return faute('Indiquez le nom de l’article.');let cat=$('p-cat').value;const nc=$('p-nc').value.trim();if(cat==='+'&&!nc)return faute('Indiquez le nom de la nouvelle catégorie.');
    $('p-ok').disabled=true;const ok=await tenter(async()=>{
      if(cat==='+'){cat=slug(nc);if(!S.categories[cat])await B.majCategorie(cat,{nom:nc,rang:Math.max(-1,...rayons().map(c=>c[1].rang))+1})}
      const photo=nouvelle?await B.ajoutPhoto(nouvelle):p.photo||'',rs=Object.values(S.produits).map(x=>x.rang||0),n=i=>Math.max(0,+$(i).value||0);
      const opts=all('.var',$('p-vars')).map(l=>{const g=k=>l.querySelector(`[data-v=${k}]`).value.trim();return{n:g('n').slice(0,60),d:Math.max(0,+g('d')||0),g:Math.max(0,+g('g')||0)}}).filter(o=>o.n);
      await B.majProduit(id||slug(nom)+'-'+Date.now().toString(36).slice(-4),{nom,cat,marque:$('p-mq').value.trim()||'Autres',desc:$('p-desc').value.trim(),d:n('p-d'),g:n('p-g'),opts,photo,stock:$('p-st').checked,visible:$('p-vi').checked,rang:neuf||$('p-un')?.checked?Math.min(0,...rs)-1:p.rang||0});
      if(nouvelle&&p.photo?.startsWith('photo:'))B.supprPhoto(p.photo.slice(6)).catch(()=>{});
    },neuf?'Article ajouté au site':'Article enregistré');if($('p-ok'))$('p-ok').disabled=false;if(ok){fermer();articles()}};
  if($('p-sup'))deuxClics($('p-sup'),async()=>{if(await tenter(async()=>{await B.majProduit(id,null);if(p.photo?.startsWith('photo:'))B.supprPhoto(p.photo.slice(6)).catch(()=>{})},'Article supprimé')){fermer();articles()}});
}

/* ---- Réglages ---- */
function reglages(){const r=S.reglages||{};
  $('v-reglages').innerHTML=`<div class="tete"><h1>Réglages</h1></div><form class="form" id="r-form"><label class="case"><input type="checkbox" id="r-ouvert"${r.ouvert!==false?' checked':''}>Accepter les commandes en ligne</label><label>Message affiché quand les commandes sont fermées<input id="r-fermeMsg" maxlength="160" value="${esc(r.fermeMsg)}" placeholder="Nous revenons lundi à 9 h."></label>
<label>Bandeau tout en haut du site<input id="r-annonce" maxlength="90" value="${esc(r.annonce)}"></label><label>Titre de la bannière principale<input id="r-titre" maxlength="60" value="${esc(r.titre)}"></label><label>Phrase sous le titre<input id="r-soustitre" maxlength="90" value="${esc(r.soustitre)}"></label>
<div class="f2"><label>Numéro WhatsApp des commandes<input id="r-whatsapp" type="tel" value="${esc('0'+String(r.whatsapp||'').replace(/^212/,''))}"></label><label>Téléphone affiché<input id="r-tel" type="tel" maxlength="20" value="${esc(r.tel)}"></label></div><p class="err" id="r-err" role="alert" hidden></p><div><button class="b">Enregistrer</button></div></form><p class="act" style="margin-top:28px"><a href="../index.html">Voir le site</a>${B.demo?'':'<button class="lien" id="r-out">Se déconnecter</button>'}</p>`;if($('r-out'))$('r-out').onclick=()=>B.sortie();
  $('r-form').onsubmit=async e=>{e.preventDefault();const w=inter($('r-whatsapp').value);if(!/^212[5-7]\d{8}$/.test(w)){$('r-err').textContent='Le numéro WhatsApp doit être un numéro marocain à 10 chiffres.';$('r-err').hidden=false;$('r-whatsapp').focus();return}$('r-err').hidden=true;
    await tenter(()=>B.majReglages({...r,ouvert:$('r-ouvert').checked,whatsapp:w,...Object.fromEntries(['fermeMsg','annonce','titre','soustitre','tel'].map(k=>[k,$('r-'+k).value.trim()]))}),'Réglages enregistrés, le site est à jour')};
}

/* ---- État du site ---- */
async function etat(){
  const v=$('v-etat');if(!v.innerHTML)v.innerHTML='<p>Vérification en cours…</p>';const t0=performance.now();let ligne=false,ms=0,ev=[],base='';
  try{const r=await fetch('../index.html',{cache:'no-store'});await r.text();ligne=r.ok;ms=performance.now()-t0}catch{}
  try{ev=await B.evenements(minuit(6),minuit(-1))}catch(e){base=e.message}
  if(page()!=='etat')return;const vi=ev.filter(e=>e.t==='visite'),tm=vi.filter(e=>e.ms).map(e=>e.ms).sort((a,b)=>a-b),med=tm[tm.length>>1]||0,er=ev.filter(e=>e.t==='erreur').sort((a,b)=>b.le-a.le),dir=new Set(ev.filter(e=>e.le>Date.now()-18e5).map(e=>e.v)).size,P=Object.values(S.produits),sp=P.filter(p=>!aPrix(p)).length,ru=P.filter(p=>p.stock===false).length,der=vi.reduce((m,e)=>Math.max(m,e.le),0);
  const l=(c,t,n,d)=>`<div><span class="${c}">${t}</span><b>${n}</b><span class="doux">${d}</span></div>`;
  v.innerHTML=`<div class="tete"><h1>État du site</h1><button class="b cl" id="s-re">Vérifier à nouveau</button></div><div class="etat">
${ligne?l('ok','En ligne','Page d’accueil',`répond en ${Math.round(ms)} ms`):l('non','En panne','Page d’accueil','ne répond pas')}
${base?l('non','En panne','Base de données',esc(base)):l('ok','En ligne','Base de données',B.demo?'démonstration':'connectée')}
${S.reglages?.ouvert===false?l('att','Fermées','Commandes en ligne','suspendues dans Réglages'):l('ok','Ouvertes','Commandes en ligne','le panier fonctionne')}
${l('ok',nb(dir),'Visiteurs ces 30 dernières minutes',der?'dernière visite '+quand(der):'aucune visite')}
${l(med>4000?'att':'ok',med?(med/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' s':'–','Temps d’ouverture chez les clients','médiane sur 7 jours')}
${l(sp?'att':'ok',nb(sp),'Articles sans prix','le client doit demander sur WhatsApp')}${l(ru?'att':'ok',nb(ru),'Articles en rupture','affichés, sans bouton d’achat')}</div>
<h2>Erreurs rencontrées par les visiteurs (7 jours)</h2>${er.length?`<table><tbody>${er.slice(0,30).map(e=>`<tr><td>${quand(e.le)}</td><td>${esc(e.txt)}</td><td>${esc(e.app)}</td></tr>`).join('')}</tbody></table>`:'<p class="doux" style="margin-top:8px">Aucune erreur.</p>'}`;
  $('s-re').onclick=etat;
}

/* ---- Démarrage ---- */
B.auth(u=>{$('attente').hidden=true;
  if(!u||u.refus||u.erreur){$('entree').hidden=false;$('appli').hidden=true;if(u){$('e-err').hidden=false;$('e-err').textContent=u.erreur?'Base injoignable : '+u.erreur:`Ce compte (${u.email}) n’a pas accès à l’admin.`}return}
  $('entree').hidden=true;$('appli').hidden=false;try{if(!B.demo)localStorage.setItem('fma-admin','1')}catch{}
  if(pret)return;pret=true;
  B.site(async s=>{if(!s){const r=await fetch('../js/catalogue.json'),d=await r.json();await tenter(()=>B.initialiser({...d,debut:Date.now()}),'Catalogue de départ enregistré');return}S=s;redessiner(['articles','etat','reglages'])});
  let vus=null;B.commandes(l=>{CMD=l;const n=l.filter(c=>c.statut==='nouvelle');$('nb-new').hidden=!n.length;$('nb-new').textContent=n.length;document.title=(n.length?`(${n.length}) `:'')+'Admin FMA';
    const arrive=vus&&n.filter(c=>!vus.has(c.id));vus=new Set(l.map(c=>c.id));if(arrive?.length)sonner(arrive[0]);redessiner(['commandes','bord'])});
});
