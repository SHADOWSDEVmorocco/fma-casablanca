/* Base de démonstration : tout reste dans ce navigateur. */
const K='fma-demo';let mem=null;const abo={site:[],commandes:[]};
const lire=()=>{try{return JSON.parse(localStorage.getItem(K))||mem||{}}catch{return mem||{}}};
const ecrire=d=>{mem=d;try{localStorage.setItem(K,JSON.stringify(d))}catch(e){if(e.name==='QuotaExceededError')throw Error('Mémoire du navigateur pleine : trop de photos en démonstration.')}prevenir(d)};
const liste=d=>Object.entries(d.commandes||{}).map(([id,c])=>({id,...c})).sort((a,b)=>b.le-a.le);
const prevenir=d=>{abo.site.forEach(f=>f(d.site||null));abo.commandes.forEach(f=>f(liste(d)))};
addEventListener('storage',e=>e.key===K&&prevenir(lire()));
const modif=f=>{const d=lire();f(d);ecrire(d)};
export const demo=true;
export const auth=cb=>cb({email:'démonstration'});
export const connexion=async()=>{},oubli=async()=>{},sortie=async()=>{location.href='../index.html'};
export const site=cb=>{abo.site.push(cb);cb(lire().site||null)};
export const commandes=cb=>{abo.commandes.push(cb);cb(liste(lire()))};
export const initialiser=async s=>{const d=lire(),x=exemples(s);ecrire({site:s,commandes:{...x.commandes,...d.commandes},evenements:{...x.evenements,...d.evenements},photos:{}})};
export const majProduit=async(id,p)=>modif(d=>{if(p)d.site.produits[id]=p;else delete d.site.produits[id]});
export const majCategorie=async(id,c)=>modif(d=>{d.site.categories[id]=c});
export const majReglages=async r=>modif(d=>{d.site.reglages=r});
export const majCommande=async(id,p)=>modif(d=>Object.assign(d.commandes[id],p));
export const supprCommande=async id=>modif(d=>{delete d.commandes[id]});
export const ajoutPhoto=async s=>{const id='p'+Date.now().toString(36);modif(d=>{(d.photos||={})[id]=s});return 'photo:'+id};
export const lirePhoto=async id=>lire().photos?.[id]||'';
export const supprPhoto=async id=>modif(d=>{if(d.photos)delete d.photos[id]});
export const evenements=async(a,b)=>Object.values(lire().evenements||{}).filter(e=>e.le>=a&&e.le<b);
export const stats=async()=>({});
export const ecrireStats=async()=>{};
export const raz=()=>{mem=null;try{localStorage.removeItem(K)}catch{}location.reload()};

function exemples(s){
  let g=7;const h=()=>(g=(g*16807)%2147483647)/2147483647,un=l=>l[Math.floor(h()*l.length)],ids=Object.keys(s.produits),J=864e5,ev={},co={};let n=0;
  const minuit=new Date().setHours(0,0,0,0),src=['Facebook','Facebook','Facebook','Accès direct','Accès direct','WhatsApp','Google','Google','Instagram'];
  const mettre=(t,le,b,x={})=>{ev['x'+n++]={t,le,ms:0,art:'',txt:'',...b,...x}};
  for(let j=29;j>=0;j--){const nb=Math.round(9+(29-j)*.45+h()*9+([5,6].includes(new Date(minuit-j*J).getDay())?6:0));
    for(let i=0;i<nb;i++){const le=minuit-j*J+(9+h()*14)*36e5;if(le>Date.now())continue;const b={v:'x'+Math.floor(h()*260),n:h()<.6,src:un(src),app:h()<.82?'mobile':'ordinateur'};
      mettre('visite',le,b,{ms:Math.round(700+h()*1500)});if(h()<.42)mettre(h()<.6?'panier':'prix',le+6e4,b,{art:ids[Math.floor(h()*h()*ids.length)]});if(h()<.07)mettre('introuvable',le+3e4,b,{txt:un(['chargeur iphone','airpods','honor x8','galaxy a36','tecno spark'])})}}
  const gens=[['Exemple Client A','0600000001','Maarif','12 rue Exemple'],['Exemple Client B','0600000002','Hay El Farah','5 rue Exemple'],['Exemple Client C','0600000003','Sidi Moumen','Bloc 3, n° 8'],['Exemple Client D','0600000004','Derb Sultan','40 rue Exemple']];
  [[.02,'nouvelle'],[.2,'nouvelle'],[1.3,'confirmee'],[2.1,'livree'],[3.4,'livree'],[5.2,'annulee'],[8,'livree']].forEach(([j,statut],i)=>{const [nom,tel,quartier,adresse]=gens[i%4],L=[0,1].slice(0,1+i%2).map(()=>{const id=un(ids),p=s.produits[id];return{id,n:p.nom,o:p.opts[0]?.n||'',q:1+Math.floor(h()*2),p:0}});
    co['EXEMPL'+(i+2)]={type:'commande',mode:'detail',lignes:JSON.stringify(L),total:0,liv:i%3!==2,nom,tel,quartier,adresse,remarque:i===1?'Après 18 h':'',ville:'',articles:'',quantite:'',statut,le:Date.now()-j*J}});
  co.EXEMPL9={type:'devis',mode:'gros',lignes:'[]',total:0,liv:false,nom:'Exemple Téléboutique',tel:'0600000005',quartier:'',adresse:'',remarque:'',ville:'Mohammedia',articles:'Verres trempés iPhone 13 à 17',quantite:'50 par modèle',statut:'nouvelle',le:Date.now()-J*.6};
  return{evenements:ev,commandes:co,photos:{}};
}
