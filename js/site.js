{
const $=i=>document.getElementById(i),all=(s,r=document)=>[...r.querySelectorAll(s)];
const net=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let cartes=[],fiche={},numWa='212605080454',ouvert=true;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const releve=()=>{cartes=all('#grille li[data-id]');for(const c of cartes)c.txt=net(c.textContent)};
releve();for(const c of cartes)fiche[c.dataset.id]={nom:c.querySelector('h3').textContent,photo:c.querySelector('img').getAttribute('src'),opts:[]};
/* Prix de la variante choisie, sinon prix de l'article (d = détail, g = gros) */
const prix=(id,o)=>{const f=fiche[id],k=mode==='gros'?'g':'d';return +(f?.opts?.find(x=>x.n===o)?.[k]||f?.[k]||0)};
let mode=lire('fma-mode','detail'),cat='tout',panier=lire('fma-panier',[]).filter(l=>fiche[l.id]),T;
const dh=n=>n.toLocaleString('fr-FR')+' DH';
const choix=c=>c.querySelector('select')?.value||c.dataset.opt||'';
let tel='';
const aModele=(c,t)=>[...(c.querySelector('select')?.options||[])].find(o=>o.text===t);
function filtrer(){
  const m=net($('q').value).split(/\s+/).filter(Boolean),mq=all('[name=marque]:checked').map(x=>x.value);let n=0;
  for(const c of cartes){
    const o=tel&&aModele(c,tel),accessoire=c.dataset.cat==='coques'||c.dataset.cat==='verres-trempes';
    const ok=(cat==='tout'||c.dataset.cat===cat)&&(!tel||(accessoire&&!!o))&&(!mq.length||mq.includes(c.dataset.marque))&&m.every(x=>c.txt.includes(x));
    c.hidden=!ok;n+=ok;
    const s=c.querySelector('select');
    if(ok&&o)s.value=o.value;
    else if(ok&&m.length&&s&&!s.touche){const p=[...s.options].filter(o=>m.filter(x=>net(o.text).includes(x)).length===m.length).sort((a,b)=>a.text.length-b.text.length)[0];if(p)s.value=p.value}
  }
  $('titre').textContent=(cat==='tout'?'Tous les articles':all('.cats button').find(b=>b.dataset.c===cat).textContent.trim())+(tel?' pour '+tel:'');
  $('bilan').textContent=`${n} article${n>1?'s':''}`;$('vide').hidden=n>0;
  $('raz').hidden=!(tel||m.length||mq.length||cat!=='tout');
  majMode();
}
function majMode(){$('m-'+mode).checked=true;$('note').textContent=(mode==='gros'?'Prix de gros, par quantité.':'Prix au détail.')+' Le prix et la disponibilité vous sont confirmés sur WhatsApp avant tout envoi.';
for(const c of cartes){const p=prix(c.dataset.id,choix(c)),e=c.querySelector('.px');e.hidden=!p;e.textContent=p?dh(p):'';c.querySelector('.ask').hidden=!!p;c.querySelector('.ask').href=wa()+encodeURIComponent(`Bonjour FMA, quel est le prix ${mode==='gros'?'de gros':'au détail'} de : ${fiche[c.dataset.id].nom}${choix(c)?' ('+choix(c)+')':''} ?`)}all('[data-plus]').forEach(b=>b.textContent=mode==='gros'?'Ajouter 10':'Ajouter');ecrire('fma-mode',mode);rendre()}
function rendre(){ecrire('fma-panier',panier);const n=panier.reduce((s,l)=>s+l.q,0);all('[data-nb]').forEach(e=>e.textContent=n);$('fc').hidden=!panier.length;$('pvide').hidden=!!panier.length;
$('pmode').textContent=mode==='gros'?'Commande en gros':'Commande au détail';
$('lignes').replaceChildren(...panier.map((l,i)=>{const f=fiche[l.id],li=document.createElement('li');li.innerHTML='<img alt=""><div><b></b><small></small></div><div class="qt"><button type="button">−</button><input inputmode="numeric"><button type="button">+</button></div>';
Donnees.photo(li.querySelector('img'),f.photo);li.querySelector('b').textContent=f.nom;li.querySelector('small').textContent=l.o;const[a,b]=li.querySelectorAll('button'),q=li.querySelector('input');q.value=l.q;q.setAttribute('aria-label','Quantité de '+f.nom);a.setAttribute('aria-label','Retirer un');b.setAttribute('aria-label','Ajouter un');
const set=v=>{if(v>0)l.q=Math.min(v,9999);else panier.splice(i,1);rendre()};a.onclick=()=>set(l.q-1);b.onclick=()=>set(l.q+1);q.onchange=()=>set(Math.floor(+q.value)>=0?Math.floor(+q.value):l.q);return li}));
const ok=panier.length&&panier.every(l=>prix(l.id,l.o));$('tot').textContent=ok?'Total articles : '+dh(panier.reduce((s,l)=>s+l.q*prix(l.id,l.o),0)):'';$('tot').hidden=!ok;lien()}
const val=i=>$(i).value.trim(),liv=()=>$('r-liv').checked;
const wa=()=>`https://wa.me/${numWa}?text=`,signature=()=>JSON.stringify([mode,panier,liv(),...['c-nom','c-tel','c-quart','c-adr','c-rem'].map(val)]);
function lien(){$('adr').hidden=!liv();const p=l=>prix(l.id,l.o),n=Donnees.actif?Donnees.numero(signature()):'';
$('c-env').href=wa()+encodeURIComponent([`Bonjour FMA, je souhaite commander (${mode==='gros'?'GROS':'détail'}) :`,n?'Commande n° '+n:'',...panier.map(l=>`- ${l.q} x ${fiche[l.id].nom}${l.o?' ('+l.o+')':''}${p(l)?' à '+dh(p(l)):''}`),$('tot').hidden?'':$('tot').textContent,'',liv()?'Livraison à Casablanca, paiement à la réception':'Retrait en boutique',`Nom : ${val('c-nom')}`,`Téléphone : ${val('c-tel')}`,...(liv()?[`Quartier : ${val('c-quart')}`,`Adresse : ${val('c-adr')}`]:[]),val('c-rem')?`Remarque : ${val('c-rem')}`:'','','Merci de me confirmer le prix total et le délai.'].join('\n').replace(/\n{3,}/g,'\n\n'));
$('g-env').href=wa()+encodeURIComponent(`Bonjour FMA, je souhaite un prix de GROS.\nNom : ${val('g-nom')}\nTéléphone : ${val('g-tel')}\nVille : ${val('g-ville')}\nArticles : ${val('g-art')}\nQuantité : ${val('g-qte')}`)}
const TEL=v=>/^(\+212|00212|0)[5-7]\d{8}$/.test(v.replace(/[\s.-]/g,''));
function verif(e,err,regles){const k=regles.find(([i,t])=>t?!t(val(i)):!val(i));const p=$(err);p.hidden=!k;all('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));if(k){e.preventDefault();p.textContent=k[2];$(k[0]).setAttribute('aria-invalid','true');$(k[0]).focus()}return !k}
$('c-env').onclick=e=>{if(!ouvert){e.preventDefault();return}lien();const bon=verif(e,'c-err',[['c-nom',0,'Indiquez votre nom.'],['c-tel',TEL,'Indiquez un numéro marocain à 10 chiffres, par exemple 06 12 34 56 78.'],...(liv()?[['c-quart',0,'Indiquez votre quartier pour la livraison.'],['c-adr',0,'Indiquez votre adresse pour la livraison.']]:[])]);
if(bon)Donnees.commande(Donnees.numero(signature()),{type:'commande',mode,lignes:JSON.stringify(panier.map(l=>({id:l.id,n:fiche[l.id].nom,o:l.o,q:l.q,p:prix(l.id,l.o)}))).slice(0,19000),total:$('tot').hidden?0:panier.reduce((s,l)=>s+l.q*prix(l.id,l.o),0),liv:liv(),nom:val('c-nom').slice(0,100),tel:val('c-tel').slice(0,30),quartier:liv()?val('c-quart').slice(0,100):'',adresse:liv()?val('c-adr').slice(0,300):'',remarque:val('c-rem').slice(0,500)})};
$('g-env').onclick=e=>{lien();const bon=verif(e,'g-err',[['g-nom',0,'Indiquez votre nom.'],['g-tel',TEL,'Indiquez un numéro marocain à 10 chiffres, par exemple 06 12 34 56 78.'],['g-art',0,'Indiquez les articles qui vous intéressent.']]);
if(bon)Donnees.commande(Donnees.numero('devis'+['g-nom','g-tel','g-ville','g-art','g-qte'].map(val)),{type:'devis',mode:'gros',nom:val('g-nom').slice(0,100),tel:val('g-tel').slice(0,30),ville:val('g-ville').slice(0,100),articles:val('g-art').slice(0,1000),quantite:val('g-qte').slice(0,100)})};
$('fc').onsubmit=$('fg').onsubmit=e=>e.preventDefault();
function dire(t){const d=$('dit');d.textContent=t;d.hidden=false;clearTimeout(T);T=setTimeout(()=>d.hidden=true,2400)}
$('grille').addEventListener('click',e=>{const a=e.target.closest('.ask');if(a)Donnees.evt('prix',a.closest('li').dataset.id);const b=e.target.closest('[data-plus]');if(!b)return;const c=b.closest('li'),o=choix(c),l=panier.find(l=>l.id===c.dataset.id&&l.o===o),n=mode==='gros'?10:1;l?l.q+=n:panier.push({id:c.dataset.id,o,q:n});rendre();Donnees.evt('panier',c.dataset.id);dire(`${n} × ${fiche[c.dataset.id].nom} dans le panier`)});
$('grille').addEventListener('change',e=>{e.target.touche=1;majMode()});
all('[name=mode]').forEach(r=>r.onchange=()=>{mode=r.value;majMode()});
const cadrer=()=>{if($('catalogue').getBoundingClientRect().top<0)$('catalogue').scrollIntoView()};
function choisirCat(v){cat=v;all('.cats button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.c===v))}
function choisirTel(v){tel=v;$('f-tel').value=v}
const viderMarques=()=>all('[name=marque]').forEach(x=>x.checked=false);
document.querySelector('.cats').onclick=e=>{const b=e.target.closest('button');if(!b)return;choisirCat(b.dataset.c);viderMarques();if(tel&&!['tout','coques','verres-trempes'].includes(cat))choisirTel('');filtrer();cadrer()};
all('[data-va]').forEach(b=>b.onclick=()=>{choisirCat(b.dataset.va);choisirTel('');viderMarques();$('q').value='';filtrer();$('catalogue').scrollIntoView()});
$('f-tel').onchange=e=>{choisirTel(e.target.value);choisirCat('tout');viderMarques();filtrer();cadrer()};
document.querySelector('.marques').onchange=()=>{filtrer();cadrer()};
let TR;$('q').addEventListener('input',()=>{clearTimeout(TR);TR=setTimeout(()=>{const t=$('q').value.trim();if(t.length>2)Donnees.evt($('vide').hidden?'recherche':'introuvable','',t.toLowerCase())},1500)});
$('q').oninput=()=>{if($('q').value&&(cat!=='tout'||tel)){choisirCat('tout');choisirTel('')}filtrer();cadrer()};
$('cherche').onsubmit=e=>{e.preventDefault();$('q').blur();$('catalogue').scrollIntoView()};
$('raz').onclick=()=>{$('q').value='';choisirTel('');choisirCat('tout');viderMarques();filtrer()};
const D=$('panier');all('[data-ouvrir]').forEach(b=>b.onclick=()=>D.showModal());$('fermer').onclick=()=>D.close();D.onclick=e=>{if(e.target===D)D.close()};
const champs=['c-nom','c-tel','c-quart','c-adr','c-rem','g-nom','g-tel','g-ville','g-art','g-qte'],sv=lire('fma-client',{});champs.forEach(i=>{if(sv[i])$(i).value=sv[i]});
document.addEventListener('input',e=>{if(champs.includes(e.target.id)){ecrire('fma-client',Object.fromEntries(champs.map(i=>[i,$(i).value])));$('c-err').hidden=$('g-err').hidden=true;e.target.removeAttribute('aria-invalid')}lien()});
const sc=document.querySelector('.scene');sc.onpointermove=e=>{const b=sc.getBoundingClientRect();sc.style.setProperty('--mx',((e.clientX-b.left)/b.width*2-1).toFixed(2))};sc.onpointerleave=()=>sc.style.setProperty('--mx',0);
choisirTel('');viderMarques();filtrer();

/* Catalogue et réglages venus de l'admin : on reconstruit la page avec ces données */
const vues=new IntersectionObserver(l=>l.forEach(x=>{if(x.isIntersecting){vues.unobserve(x.target);Donnees.photo(x.target,x.target.dataset.photo)}}),{rootMargin:'600px'});
function carte(id,p){
  const li=document.createElement('li'),n=esc(p.nom),o=p.opts||[],i='o-'+esc(id),fini=p.stock===false;
  Object.assign(li.dataset,{id,cat:p.cat,marque:p.marque||'Autres'});if(o.length===1)li.dataset.opt=o[0].n;
  li.innerHTML=`<div class="ph"><img width="800" height="800" alt="${n}">${fini?'<span class="fini">Rupture de stock</span>':''}</div><h3>${n}</h3><p class="desc">${esc(p.desc)}</p><div class="pied">${o.length>1?`<label class="vh" for="${i}">Modèle pour ${n}</label><select id="${i}">${o.map(x=>`<option>${esc(x.n)}</option>`).join('')}</select>`:o.length?`<p class="seul">${esc(o[0].n)}</p>`:''}<p class="px" hidden></p><a class="ask">Demander le prix<span class="vh"> de ${n} sur WhatsApp</span></a><button class="b" data-plus aria-label="Ajouter ${n} au panier"${fini?' disabled':''}>Ajouter</button></div>`;
  const g=li.querySelector('img');if(p.photo?.startsWith('photo:')){g.dataset.photo=p.photo;vues.observe(g)}else{g.loading='lazy';g.src=p.photo||'img/favicon.svg'}
  return li;
}
function appliquer(s){
  const P=Object.entries(s.produits||{}).filter(([,p])=>p.visible!==false).sort((a,b)=>(a[1].rang||0)-(b[1].rang||0)),K=s.categories||{},r=s.reglages||{};
  const rc=c=>K[c]?.rang??99;P.sort((a,b)=>rc(a[1].cat)-rc(b[1].cat));
  fiche=Object.fromEntries(P);const choisis=Object.fromEntries(cartes.map(c=>[c.dataset.id,choix(c)])),coches=all('[name=marque]:checked').map(x=>x.value);
  $('grille').replaceChildren(...P.map(([id,p])=>carte(id,p)));releve();
  for(const c of cartes){const e=c.querySelector('select');if(e&&[...e.options].some(o=>o.text===choisis[c.dataset.id]))e.value=choisis[c.dataset.id]}
  panier=panier.filter(l=>fiche[l.id]&&fiche[l.id].stock!==false);
  const cs=Object.entries(K).filter(([c])=>P.some(([,p])=>p.cat===c)).sort((a,b)=>rc(a[0])-rc(b[0])),bar=document.querySelector('.cats');
  if(cat!=='tout'&&!cs.some(([c])=>c===cat))cat='tout';
  bar.replaceChildren(bar.firstElementChild,...cs.map(([c,k])=>{const b=document.createElement('button');b.dataset.c=c;b.innerHTML='<span class="rond"><img width="800" height="800" alt=""></span>';b.append(k.nom);Donnees.photo(b.querySelector('img'),k.vig||P.find(([,p])=>p.cat===c)[1].photo);return b}));choisirCat(cat);
  const nb={};for(const[,p]of P)nb[p.marque||'Autres']=(nb[p.marque||'Autres']||0)+1;
  const f=document.querySelector('.marques');all('label',f).forEach(l=>l.remove());
  f.insertAdjacentHTML('beforeend',Object.keys(nb).sort((a,b)=>(a==='Autres')-(b==='Autres')||nb[b]-nb[a]||a.localeCompare(b)).map(m=>`<label><input type="checkbox" name="marque" id="mq-${esc(m)}" value="${esc(m)}"${coches.includes(m)?' checked':''}>${esc(m)}<span>${nb[m]}</span></label>`).join(''));
  const T=[...new Set(P.filter(([,p])=>['coques','verres-trempes'].includes(p.cat)).flatMap(([,p])=>(p.opts||[]).map(o=>o.n)).filter(t=>!/^Autre/.test(t)))],num=t=>+(t.match(/\d+/)||[10.5])[0];
  $('f-tel').innerHTML='<option value="">Choisir un modèle</option>'+[['iPhone',/^iPhone/],['Samsung Galaxy',/^Galaxy/],['Autres',/^(?!iPhone|Galaxy)/]].map(([g,x])=>[g,T.filter(t=>x.test(t)).sort((a,b)=>num(b)-num(a)||a.length-b.length)]).filter(x=>x[1].length).map(([g,l])=>`<optgroup label="${g}">${l.map(t=>`<option>${esc(t)}</option>`).join('')}</optgroup>`).join('');
  choisirTel(T.includes(tel)?tel:'');
  for(const k of['annonce','titre','soustitre'])if(r[k])all(`[data-r=${k}]`).forEach(e=>e.textContent=r[k]);
  if(/^\d{9,15}$/.test(r.whatsapp||'')&&r.whatsapp!==numWa){all('a[href^="https://wa.me/"]').forEach(a=>a.href=a.href.replace(numWa,r.whatsapp));numWa=r.whatsapp;all('[data-r=wa]').forEach(e=>e.textContent='0'+numWa.replace(/^212/,''))}
  if(r.tel)all('[data-r=tel]').forEach(e=>{e.textContent=r.tel;e.href='tel:'+r.tel.replace(/[^\d+]/g,'')});
  ouvert=r.ouvert!==false;$('ferme').hidden=ouvert;$('ferme').textContent=r.fermeMsg||'Les commandes en ligne sont suspendues pour le moment.';$('c-env').toggleAttribute('aria-disabled',!ouvert);
  filtrer();
}
Donnees.site(appliquer).catch(e=>Donnees.evt('erreur','','Catalogue non chargé : '+e.message));
}
