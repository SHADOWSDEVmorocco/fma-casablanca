/* Base en ligne : Firebase (connexion par e-mail et base Firestore). */
import{initializeApp,getAuth,connectAuthEmulator,onAuthStateChanged,signInWithEmailAndPassword,sendPasswordResetEmail,signOut,getFirestore,connectFirestoreEmulator,doc,collection,getDoc,getDocs,setDoc,updateDoc,deleteDoc,deleteField,onSnapshot,query,where,orderBy,limit,FieldPath,Timestamp,writeBatch,documentId}from'./firebase-sdk.js';
const C=window.FMA_CONFIG,app=initializeApp({projectId:C.projectId,apiKey:C.apiKey,authDomain:C.authDomain,appId:C.appId}),au=getAuth(app),db=getFirestore(app);
if(C.simulateur){connectAuthEmulator(au,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080)}
export const demo=false;
const S=doc(db,'public','site'),temps=d=>({...d,le:d.le?.toMillis?.()??Date.now()}),panne=e=>console.error(e);
export const auth=cb=>onAuthStateChanged(au,async u=>{if(!u)return cb(null);try{cb((await getDoc(doc(db,'admins',u.uid))).exists()?u:{refus:u.uid,email:u.email})}catch(e){cb({erreur:e.message})}});
export const connexion=(m,p)=>signInWithEmailAndPassword(au,m,p),oubli=m=>sendPasswordResetEmail(au,m),sortie=()=>signOut(au);
export const site=cb=>onSnapshot(S,d=>cb(d.exists()?d.data():null),panne);
export const commandes=cb=>onSnapshot(query(collection(db,'commandes'),orderBy('le','desc'),limit(500)),q=>cb(q.docs.map(d=>({id:d.id,...temps(d.data())}))),panne);
export const initialiser=s=>setDoc(S,s);
export const majProduit=(id,p)=>updateDoc(S,new FieldPath('produits',id),p||deleteField());
export const majCategorie=(id,c)=>updateDoc(S,new FieldPath('categories',id),c);
export const majReglages=r=>updateDoc(S,{reglages:r});
export const majCommande=(id,p)=>updateDoc(doc(db,'commandes',id),p);
export const supprCommande=id=>deleteDoc(doc(db,'commandes',id));
export const ajoutPhoto=async d=>{const r=doc(collection(db,'photos'));await setDoc(r,{d});return 'photo:'+r.id};
export const lirePhoto=async id=>(await getDoc(doc(db,'photos',id))).data()?.d||'';
export const supprPhoto=id=>deleteDoc(doc(db,'photos',id));
export const evenements=async(a,b)=>(await getDocs(query(collection(db,'evenements'),where('le','>=',Timestamp.fromMillis(a)),where('le','<',Timestamp.fromMillis(b)),orderBy('le','desc'),limit(8000)))).docs.map(d=>temps(d.data()));
export const stats=async(a,b)=>Object.fromEntries((await getDocs(query(collection(db,'stats'),where(documentId(),'>=',a),where(documentId(),'<=',b)))).docs.map(d=>[d.id,d.data()]));
export const ecrireStats=async m=>{const w=writeBatch(db);for(const[k,v]of Object.entries(m))w.set(doc(db,'stats',k),v);await w.commit()};
