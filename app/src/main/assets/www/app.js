{
const LEAF='<div class="ph"><svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M50 92c-2-22 2-42 18-60 12-13 24-18 28-26-18 2-40 6-54 22-16 20-10 42 8 64z"/><path fill="currentColor" opacity=".55" d="M47 92C38 72 20 60 4 62c4 14 20 26 43 30z"/></svg></div>';
const IC={
  drop:'<path d="M12 3s-6 6.5-6 11a6 6 0 0 0 12 0c0-4.5-6-11-6-11z"/>',
  cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/>',
  sprout:'<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 10c0-3 2.5-5 6-5 0 3.5-2.5 5-6 5z"/>',
  pot:'<path d="M4 7h16v3H4zM5.5 10h13l-1.8 10H7.3z"/>',
  up:'<path d="M12 19V5M5 12l7-7 7 7"/>',
  down:'<path d="M12 5v14M5 12l7 7 7-7"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>',
  pics:'<rect x="3" y="6" width="14" height="13" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v11"/><path d="m3 16 4-4 4 4 3-3 3 3"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M8 12h2l1-2 2 4 1-2h2"/>'
};
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const DAY=864e5,TYPES={arrosage:'Arrosage',engrais:'Engrais',rempotage:'Rempotage',photo:'Photo du mois',galerie:'Photo',diagnostic:'Diagnostic',note:'Note'};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NATIVE=typeof window.Android!=='undefined';
let connErr='',fs=null,plants=[],logs=[],loaded=false,openId=null,tab='suivi';
const photoCache={};

/* ---------- réglages ---------- */
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let cfg=load('cfg')||{firebase:null,key:'',name:''};

function parseFirebase(txt){
  const m=String(txt).match(/\{[\s\S]*\}/);if(!m)return null;
  let s=m[0].replace(/\/\/.*$/gm,'').replace(/'/g,'"').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g,'$1"$2":').replace(/,\s*}/g,'}');
  try{const o=JSON.parse(s);return o.apiKey&&o.projectId?o:null}catch{return null}
}
const encodeCode=()=>btoa(unescape(encodeURIComponent(JSON.stringify({f:cfg.firebase,k:cfg.key}))));
/* Code du foyer court : NP1.<projet>.<clé API Web>.<clé Pl@ntNet>. Uniquement des lettres, chiffres, points et tirets,
   pour résister au copier-coller dans les messageries. On le retrouve même au milieu d'un message. */
/* ~<foyer> à la fin : foyer séparé hébergé sur le même projet Firebase (foyers/<id>/…). */
const shortCode=(house=cfg.house,key=cfg.key)=>cfg.firebase?`NP1.${cfg.firebase.projectId}.${cfg.firebase.apiKey}.${key||''}${house?'~'+house:''}`:'';
/* données du foyer : à la racine pour les foyers d'origine, sous foyers/<id> pour les foyers créés ensuite */
const col=n=>cfg.house?fs.collection('foyers').doc(cfg.house).collection(n):fs.collection(n);
const newHouseId=()=>{const a=new Uint8Array(12);crypto.getRandomValues(a);return [...a].map(x=>'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%56]).join('')};
function findCode(t){
  const s=String(t||'').replace(/\s+/g,'');
  const m=s.match(/NP1\.([a-z0-9-]{4,})\.(AIza[\w-]{35})(?:\.([A-Za-z0-9]{10,}))?(?:\.?~([A-Za-z0-9]{8,}))?/);
  if(m)return {f:{apiKey:m[2],projectId:m[1],authDomain:m[1]+'.firebaseapp.com'},k:m[3]||'',h:m[4]||''};
  const tok=(s.match(/[A-Za-z0-9+/=_-]{40,}/g)||[]);for(const x of tok){const o=decodeCode(x.replace(/-/g,'+').replace(/_/g,'/'));if(o)return o}
  return null;
}
function joinHouse(o){
  cfg={...cfg,firebase:o.f,key:o.k||cfg.key||'',house:o.h||'',name:($('#sName')?.value||$('#wName')?.value||cfg.name||'').trim()};save('cfg',cfg);
  toast('Foyer rejoint ! Connexion…');setTimeout(()=>location.reload(),700);
}
window.__importLink=t=>{const o=findCode(decodeURIComponent(String(t)));if(o)joinHouse(o);else toast('Ce lien d\'invitation n\'est pas valide.')};
const pendingScan={};
window.__scanDone=(id,json)=>{const cb=pendingScan[id];delete pendingScan[id];if(cb)cb(JSON.parse(json))};
function scanCode(){
  if(!NATIVE||!Android.scanQr)return toast('Le scan ne marche que dans l\'app Android.');
  const id='s'+Date.now();
  pendingScan[id]=r=>{
    if(!r.ok){if(r.text!=='annule')toast('Scanner indisponible : collez plutôt le code reçu.');return}
    const o=findCode(r.text);if(o)joinHouse(o);else toast('Ce QR code n\'est pas un code du foyer Nos plantes.');
  };
  Android.scanQr(id);
}
function decodeCode(t){try{const o=JSON.parse(decodeURIComponent(escape(atob(String(t).trim()))));return o&&o.f&&o.f.apiKey?o:null}catch{return null}}

/* ---------- utilitaires ---------- */
const toast=(m,ms=3400)=>{const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',ms)};
const startOfDay=ms=>{const d=new Date(ms);d.setHours(0,0,0,0);return d.getTime()};
const days=ms=>ms?Math.floor((startOfDay(Date.now())-startOfDay(ms))/DAY):null;
const fmt=ms=>new Date(ms).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:new Date(ms).getFullYear()!==new Date().getFullYear()?'numeric':undefined});
const ago=ms=>{const d=days(ms);return d===null?'jamais':d===0?"aujourd'hui":d===1?'hier':'il y a '+d+' jours'};
const winter=()=>SEASON.get().on?SEASON.current()==='hiver':(m=>m>=10||m<=1)(new Date().getMonth());
const metaOf=p=>CARE.meta(p.species,p.family);
/* intervalle d'arrosage du moment : base choisie pour la plante × saison × météo */
const every=p=>{const b=+p.waterEvery||7;return Math.max(1,Math.round(b*SEASON.factor(metaOf(p))))};
const dname=p=>(p&&(p.nickname||p.name))||'la plante';
const pimg=(id,alt='')=>id?`<img data-photo="${esc(id)}" alt="${esc(alt)}">`:LEAF;

function status(p){
  const base=+p.waterEvery||7,w=every(p),f=+p.fertEvery||30;
  const sinceW=p.lastWatered?days(p.lastWatered):null;
  const waterIn=sinceW===null?0:w-sinceW;
  const sinceP=p.lastPhoto?days(p.lastPhoto):null;
  const photoDue=sinceP===null||sinceP>=30;
  const sinceF=p.lastFertilized?days(p.lastFertilized):null;
  const fertDue=!winter()&&sinceF!==null&&sinceF>=f;
  const rp=SEASON.repot(p,metaOf(p));
  return {w,base,waterIn,sinceW,photoDue,sinceP,fertDue,repot:rp,repotDue:rp.state==='du'};
}

async function hydrate(root=document){
  for(const im of root.querySelectorAll('img[data-photo]:not([src])')){
    const id=im.dataset.photo;
    const c=photoCache[id];
    if(typeof c==='string'){if(c)im.src=c;continue}
    if(c||!fs)continue; // chargement déjà en cours
    photoCache[id]=col('photos').doc(id).get().then(s=>s.exists?s.data().data:'').catch(()=>'').then(v=>{
      photoCache[id]=v;
      if(v)document.querySelectorAll(`img[data-photo="${CSS.escape(id)}"]`).forEach(i=>{if(!i.getAttribute('src'))i.src=v});
    });
  }
}

/* ---------- réservoir d'eau : plein juste après l'arrosage, il baisse jusqu'au prochain ---------- */
function waterLevel(p){
  if(!p.lastWatered)return 0;
  const due=startOfDay(p.lastWatered)+every(p)*DAY;
  return Math.max(0,Math.min(1,(due-Date.now())/Math.max(DAY,due-p.lastWatered)));
}
let tankN=0;const lvlShown={};
function tank(p,key){
  const lv=waterLevel(p),k=key+p.id,from=lvlShown[k]??lv;lvlShown[k]=lv;
  const id='tk'+(++tankN),col=lv<=0?'#d2462a':lv<.3?'#e8902a':'#2a8fd6';
  return `<svg class="tank${lv<.3?' low':''}" viewBox="0 0 32 40" role="img" aria-label="Réservoir d'eau rempli à ${Math.round(lv*100)} %"><defs><clipPath id="${id}"><rect x="5" y="8" width="22" height="29" rx="5"/></clipPath></defs>
<rect x="11" y="2.5" width="10" height="5" rx="1.5" fill="currentColor" opacity=".6"/>
<g clip-path="url(#${id})"><rect x="5" y="8" width="22" height="29" fill="#fff" opacity=".9"/><g class="lvl" data-to="${lv.toFixed(3)}" style="transform:translateY(${((1-from)*30).toFixed(2)}px)"><path class="wv" fill="${col}" d="M-3 9q2-2 4 0t4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0V40H-3z"/><path fill="#fff" opacity=".35" d="M8 14h3v18H8z"/></g></g>
<rect x="5" y="8" width="22" height="29" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/>
<path d="M22 15h3M22 22.5h3M22 30h3" stroke="currentColor" stroke-width="1.6" opacity=".55"/></svg>`;
}
/* fait monter ou descendre l'eau jusqu'à son niveau réel (animation après un arrosage) */
function animateTanks(root=document){
  requestAnimationFrame(()=>requestAnimationFrame(()=>root.querySelectorAll('.tank .lvl[data-to]').forEach(g=>{g.style.transform=`translateY(${((1-+g.dataset.to)*30).toFixed(2)}px)`})));
}

/* ---------- rendu ---------- */
function render(){
  if(!loaded)return;
  if(dragOn){renderLater=true;return}
  const rooms=[...new Set(plants.map(p=>p.room).filter(Boolean))].sort();
  const rf=$('#roomF'),cur=rf.value;
  rf.innerHTML='<option value="">Toutes les pièces</option>'+rooms.map(r=>`<option${r===cur?' selected':''}>${esc(r)}</option>`).join('');
  $('#rooms').innerHTML=rooms.map(r=>`<option value="${esc(r)}">`).join('');
  const st=plants.map(p=>[p,status(p)]);
  const water=st.filter(([,s])=>s.waterIn<=0),photos=st.filter(([,s])=>s.photoDue),fert=st.filter(([,s])=>s.fertDue);
  $('#stats').innerHTML=[[plants.length,plants.length>1?'plantes':'plante',0],[water.length,'à arroser',water.length],[photos.length,'photos du mois',0]].map(([n,l,hot])=>`<div${hot?' class="hot"':''}><b>${n}</b><span>${l}</span></div>`).join('');
  const tasks=[];
  water.forEach(([p,s])=>tasks.push({p,kind:'arrosage',late:s.waterIn<0,txt:s.sinceW===null?'Pas encore arrosée dans l\'app':s.waterIn<0?`Arrosage en retard de ${-s.waterIn} j`:'À arroser aujourd\'hui',btn:'Arrosée',i:'drop',c:'w'}));
  fert.forEach(([p])=>tasks.push({p,kind:'engrais',txt:`Engrais : dernier ${ago(p.lastFertilized)}`,btn:'Engrais',i:'sprout',c:'f'}));
  if(SEASON.current()==='printemps')st.filter(([,s])=>s.repotDue).forEach(([p])=>tasks.push({p,kind:'rempotage',txt:'Rempotage conseillé ce printemps',btn:'Rempotée',i:'pot',c:'r'}));
  photos.forEach(([p,s])=>tasks.push({p,kind:'photo',txt:s.sinceP===null?'Première photo du mois':`Photo du mois : dernière ${ago(p.lastPhoto)}`,btn:'Photo',i:'cam',c:'ph'}));
  $('#todo').innerHTML=!plants.length?`<div class="empty cta"><label class="big" for="quickFile" aria-label="Ajouter une plante">${ic('cam')}</label><b>Ajoutez votre première plante</b><span>Prenez-la en photo : l'app reconnaît l'espèce toute seule.</span></div>`
    :!tasks.length?'<div class="empty">Rien à faire aujourd\'hui. Toutes les plantes sont à jour.</div>'
    :tasks.map(t=>`<div class="task${t.late?' late':''} orig" style="${oStyle(t.p)}">${t.p.photoId?pimg(t.p.photoId):'<div style="width:64px;height:64px;border-radius:16px;background:var(--mist)">'+LEAF+'</div>'}
      <div><b>${esc(dname(t.p))}</b><div class="what">${esc(t.txt)}${t.p.room?' · '+esc(t.p.room):''}</div></div>
      <button class="ib ${t.c}" data-task="${t.kind}" data-id="${esc(t.p.id)}">${ic(t.i)}${t.btn}</button></div>`).join('');
  const q=$('#q').value.trim().toLowerCase(),room=rf.value;
  const health={};logs.forEach(l=>{if(l.analysis&&(!health[l.plantId]||health[l.plantId].at<l.at))health[l.plantId]=l});
  const list=st.filter(([p])=>(!room||p.room===room)&&(!q||(p.name+' '+(p.nickname||'')+' '+(p.species||'')+' '+(p.room||'')).toLowerCase().includes(q))).sort(sorter());
  $('#grid').innerHTML=list.map(([p,s])=>{
    const o=originOf(p);
    return `<button class="card orig" style="${oStyle(p)}" data-open="${esc(p.id)}"><div class="pic">${pimg(p.photoId,p.name)}${s.photoDue?'<span class="badge">Photo du mois</span>':''}${health[p.id]?.analysis?.niveau>0?`<span class="badge hb${health[p.id].analysis.niveau>1?' bad':''}">${esc(health[p.id].analysis.etat)}</span>`:''}${s.repotDue?`<span class="badge rp" title="À rempoter" aria-label="À rempoter">${ic('pot')}</span>`:''}<span class="chip${s.waterIn<=0?' due':''}" aria-label="${s.waterIn<=0?'À arroser':'Prochain arrosage dans '+s.waterIn+' jours'}">${tank(p,'c')}${s.waterIn<=0?`<svg class="ic thirst" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s-6 6.5-6 11a6 6 0 0 0 12 0c0-4.5-6-11-6-11z"/><path d="M12 9.5v4.5M12 17h.01"/></svg>`:s.waterIn+' j'}</span></div>
    <div class="body">${o?`<div class="ostripe"></div>`:''}<h3>${esc(dname(p))}</h3>${p.nickname&&p.nickname!==p.name?`<span class="nick">${esc(p.name)}</span>`:''}${o?`<div class="opays">${flag(o)}${esc(o.pays)}</div>`:''}<div class="sp">${esc(p.species||'Espèce inconnue')}${p.room?' · <span style="font-style:normal">'+esc(p.room)+'</span>':''}</div>
    <div class="mtxt">Tous les ${s.w} jours${s.w!==s.base?' · '+SEASON.NAMES[SEASON.current()][1]:''}</div></div></button>`}).join('')
    ||(plants.length?'<div class="empty">Aucune plante ne correspond.</div>':'');
  hydrate();animateTanks($('#grid'));renderSeason();
  if(openId)renderPlant();
  if(NATIVE)try{Android.saveSchedule(JSON.stringify(plants.map(p=>({name:dname(p),lastWatered:p.lastWatered||0,waterEvery:every(p),lastPhoto:p.lastPhoto||0}))))}catch{}
}

const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`};
/* origine : base embarquée (genre, nom courant, famille), sinon pays trouvé par la base Perenual */
function originOf(p){return CARE.origin(p.species,p.family)||(p.db&&p.db.origine&&p.db.origine.length?CARE.flagOf(p.db.origine.join(' ')):null)}
/* couleur par défaut (celle du thème) pour les plantes dont l'origine est inconnue */
const defCol=()=>((THEMES[ui.theme]||THEMES.foret)[1].leaf2);
function oStyle(p){const o=originOf(p);const c=o?o.couleurs.filter(x=>x.toLowerCase()!=='#ffffff'):[defCol()];const a=c[0]||defCol(),b=c[1]||a;
  const cols=o?o.couleurs:[a];
  return `--o1:${a};--o2:${b};--ot:${rgba(a,.24)};--ot2:${rgba(b,.14)};--ostripe:linear-gradient(90deg,${cols.map((x,i,arr)=>`${x} ${i/arr.length*100}% ${(i+1)/arr.length*100}%`).join(',')})`}
const flag=o=>o?`<span class="flag" style="background:linear-gradient(90deg,${o.couleurs.map((x,i,arr)=>`${x} ${i/arr.length*100}% ${(i+1)/arr.length*100}%`).join(',')})"></span>`:'';
function careOf(p){return p.care&&p.care.lumiere?p.care:CARE.find(p.species,p.family)||CARE.generic}

/* ---------- fiche de la base Perenual (optionnelle) ---------- */
let dbBusy=false;
function dbHtml(p){
  const key=!!SEASON.get().pkey,db=p.db;
  if(!key&&!db)return '<div class="note dbn">Fiche encore plus précise possible avec la base de plantes Perenual (clé gratuite) : Réglages → Saisons, météo et base de plantes.</div>';
  if(db&&db.none)return `<div class="note dbn">La base Perenual ne connaît pas cette espèce.${key?' <button class="mini" type="button" id="dbGo">Réessayer</button>':''}</div>`;
  if(!db)return `<button class="ghost" type="button" id="dbGo"${dbBusy?' disabled':''}>${dbBusy?'Recherche…':'Compléter avec la base Perenual'}</button>`;
  const yes=v=>v===1||v===true?'oui':v===0||v===false?'non':'?';
  const rows=[['Nom dans la base',db.name+(db.common?' ('+db.common+')':'')],['Besoin en eau',db.eauFr||db.eau],['Arrosage conseillé',db.jours?`tous les ${db.jours[0]===db.jours[1]?db.jours[0]:db.jours[0]+' à '+db.jours[1]} jours`:''],
    ['Lumière',db.soleil.join(', ')],['Origine',(db.origine||[]).join(', ')],['Toxique pour les animaux',db.toxAnimaux==null?'':yes(db.toxAnimaux)],['Pousse',{High:'rapide',Moderate:'moyenne',Low:'lente'}[db.pousse]||'']].filter(r=>r[1]);
  return `<div class="dbbox"><h3>Base de plantes Perenual</h3><div class="facts">${rows.map(([k,v])=>`<div class="fact"><b>${k}</b>${esc(v)}</div>`).join('')}</div>
    ${db.jours?`<button class="mini" type="button" id="dbUse">Utiliser ${Math.round((db.jours[0]+db.jours[1])/2)} jours comme base d'arrosage</button>`:''}<div class="note">Données du ${fmt(db.at)}, en anglais à l'origine. <button class="mini" type="button" id="dbGo">Mettre à jour</button></div></div>`;
}
$('#pBody').addEventListener('click',async e=>{
  const p=plants.find(x=>x.id===openId);if(!p||!fs)return;
  if(e.target.id==='dbGo'){
    if(!p.species)return toast('Indiquez d\'abord l\'espèce de la plante.');
    dbBusy=true;renderPlant();
    try{const db=await SEASON.perenual(p.species);await col('plants').doc(p.id).update({db});toast(db.none?'Espèce introuvable dans la base.':'Fiche complétée.')}
    catch(err){toast(/401|403|HTTP 4/.test(String(err.message))?'La clé Perenual est refusée ou le quota du jour est atteint.':'Base Perenual injoignable. Réessayez plus tard.')}
    dbBusy=false;renderPlant();
  }
  if(e.target.id==='dbUse'&&p.db&&p.db.jours){const v=Math.round((p.db.jours[0]+p.db.jours[1])/2);await col('plants').doc(p.id).update({waterEvery:v});toast(`Base d'arrosage : tous les ${v} jours.`)}
});

function renderPlant(){
  const p=plants.find(x=>x.id===openId);
  if(!p){closeAll();return}
  const s=status(p),pl=logs.filter(l=>l.plantId===p.id).sort((a,b)=>b.at-a.at),c=careOf(p);
  $('#pName').innerHTML=esc(dname(p))+(p.nickname&&p.nickname!==p.name?`<span class="nickof">${esc(p.name)}</span>`:'');
  const ov=$('#ovPlant .sheet');ov.setAttribute('style',oStyle(p));ov.classList.add('orig');
  const lastCheck=pl.find(l=>l.analysis);
  const tabsHtml=[['suivi','Suivi'],['portrait','Portrait'],['entretien','Entretien'],['astuces','Astuces'],['photos','Photos']].map(([t,l])=>`<button role="tab" aria-selected="${tab===t}" data-tab="${t}">${l}</button>`).join('');
  let inner='';
  if(tab==='suivi'){
    inner=(lastCheck?checkHtml(lastCheck.analysis,lastCheck.at):'')+
    `<div class="hist">${pl.length?pl.slice(0,60).map(l=>editLog===l.id?editHtml(l):`<div class="ev"><div class="dot ${esc(l.type)}">${esc((TYPES[l.type]||'?')[0])}</div><div style="flex:1;min-width:0"><b>${esc(TYPES[l.type]||l.type)}</b> <small>${fmtT(l.at)}${l.byName?' · par '+esc(l.byName):''}</small>${l.note?'<div>'+esc(l.note)+'</div>':''}</div><button class="mini edit" type="button" data-edit="${esc(l.id)}" aria-label="Modifier">${ic('pen')}Modifier</button></div>`).join(''):'<div class="empty">Aucun soin noté pour l\'instant.</div>'}</div>
    <form id="noteF" class="row2" style="align-items:end"><label>Ajouter une note<input type="text" id="noteT" placeholder="ex. Nouvelle feuille, tache jaune…"></label><button class="ghost" type="submit">Ajouter</button></form>`;
  }else if(tab==='entretien'){
    const sn=SEASON.current(),SN=SEASON.NAMES[sn],m=metaOf(p),db=p.db&&!p.db.none?p.db:null;
    const facts=[['Lumière',c.lumiere+(db&&db.soleil.length?` (base Perenual : ${db.soleil.join(', ')})`:'')],['Arrosage',`Tous les ${s.base} jours au printemps${SEASON.get().on?`, en ce moment (${SN[0].toLowerCase()}) tous les ${s.w} jours`:''}.`+(db&&db.jours?` Perenual conseille tous les ${db.jours[0]===db.jours[1]?db.jours[0]:db.jours[0]+' à '+db.jours[1]} jours.`:'')],['Humidité',c.humidite],['Température',c.temperature],['Engrais','Une fois par mois de mars à septembre, rien en hiver.'],['Toxicité',c.toxicite]].filter(f=>f[1]);
    const tp=SEASON.get().on?SEASON.tips(p,m,c):[];
    inner=`${tp.length?`<div class="seas"><h3>${SN[1]} Conseils de saison : ${SN[0].toLowerCase()}</h3>${tp.map(x=>`<div class="stip"><span class="se" aria-hidden="true">${x.i}</span><div><b>${esc(x.t)}</b>${esc(x.d)}</div></div>`).join('')}</div>`:''}
    <div class="rpbox ${s.repot.state}">${ic('pot')}<div><b>Rempotage</b>${esc(s.repot.txt)}${p.lastRepotted?`<div class="note">Dernier rempotage : ${fmt(p.lastRepotted)}</div>`:''}
      <form id="repF" class="repf"><label>${p.lastRepotted?'Corriger la date du dernier rempotage':'Date du dernier rempotage'}<input type="date" id="repD" max="${new Date().toISOString().slice(0,10)}" required></label><button class="ghost" type="submit">Noter</button></form></div></div>
    <div class="facts">${facts.map(([k,v])=>`<div class="fact"><b>${k}</b>${esc(v)}</div>`).join('')}</div>
    ${c===CARE.generic&&!db?'<div class="note">Fiche générale : cette espèce n\'est pas encore dans la base de l\'app.</div>':''}
    ${dbHtml(p)}
    <form id="editF" class="sbody" style="padding:0"><div class="row2">
      <label>Nom<input type="text" id="eName" value="${esc(p.name)}" required></label>
      <label>Surnom<input type="text" id="eNick" maxlength="40" value="${esc(p.nickname||'')}" placeholder="ex. Gaston"></label></div>
      <label>Espèce<input type="text" id="eSpecies" value="${esc(p.species||'')}"></label><div class="row2">
      <label>Pièce<input type="text" id="eRoom" list="rooms" value="${esc(p.room||'')}"></label>
      <label>Arroser tous les (jours, au printemps)<input type="number" id="eWater" min="1" max="90" value="${esc(s.base)}"></label>
      <label>Engrais tous les (jours)<input type="number" id="eFert" min="7" max="365" value="${esc(+p.fertEvery||30)}"></label></div>
      <div class="acts"><button class="dark" type="submit">Enregistrer</button><button class="danger" type="button" id="delP">Supprimer la plante</button></div></form>`;
  }else if(tab==='portrait'){
    const po=PORTRAIT.find(p.species,p.family),pp=po||PORTRAIT.generic,o=originOf(p);
    inner=`${o?`<div class="opays big">${flag(o)}Originaire de : ${esc(o.pays)}</div>`:''}
    <h3>Histoire et anecdotes</h3><div class="story">${pp.h.map(t=>`<p>${esc(t)}</p>`).join('')}</div>
    <div class="pw"><div class="pwc plus"><h3>${ic('up')}Points forts</h3><ul>${pp.f.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>
    <div class="pwc minus"><h3>${ic('down')}Points faibles</h3><ul>${pp.w.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div></div>
    ${po?'':'<div class="note">Portrait général : cette espèce n\'est pas encore dans la base de l\'app.</div>'}`;
  }else if(tab==='astuces'){
    const mine=(p.myTips||[]).map((t,i)=>`<li class="mine"><button class="del" data-deltip="${i}" aria-label="Retirer">Retirer</button>${esc(t.text||t)}</li>`).join('');
    inner=`<h3>Astuces pour ${esc(c.nom||p.species||p.name)}</h3><ul class="tips">${c.astuces.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <h3>Signes à surveiller</h3><ul class="tips">${CARE.alertes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <h3>Nos astuces maison</h3>${mine?`<ul class="tips">${mine}</ul>`:'<div class="note">Ce que vous avez appris sur cette plante, pour tout le foyer.</div>'}
    <form id="tipF" class="row2" style="align-items:end"><label>Ajouter une astuce<input type="text" id="tipT" placeholder="ex. Elle aime la douche une fois par mois"></label><button class="ghost" type="submit">Ajouter</button></form>`;
  }else{
    const ph=pl.filter(l=>l.photoId);
    const nph=plantPhotoIds(p).length;
    inner=`<label class="pick small" for="gFile">${ic('pics')}Ajouter des photos</label>`+(nph?`<button class="pick small alt" id="reidB" type="button">${ic('sprout')}Reconnaître l'espèce avec ${nph>1?(nph>MAXPL?`les ${MAXPL} photos les plus récentes`:`les ${nph} photos`):'la photo'}</button><div id="reidBox"></div>`:'')+(ph.length?`<div class="photos">${ph.map(l=>`<figure>${pimg(l.photoId,'Photo du '+fmt(l.at))}<figcaption>${fmt(l.at)}${l.analysis?.etat?' · '+esc(l.analysis.etat):''}</figcaption>${l.photoId===p.photoId?'<div class="note">★ Photo principale</div>':`<button class="mini" data-main="${esc(l.photoId)}">Choisir comme principale</button>`}</figure>`).join('')}</div>`:'<div class="empty">Aucune photo pour l\'instant.</div>');
  }
  $('#pBody').innerHTML=`<div class="hero"><div class="pic">${pimg(p.photoId,dname(p))}${p.photoPinned?'<span class="pin">★ Choisie</span>':''}<button class="chg" type="button" id="chgMain">${ic('pics')}${p.photoId?'Changer':'Choisir une photo'}</button></div>
    <div style="display:grid;gap:10px;align-content:start"><div class="sp" style="font-size:17px">${esc(p.species||'Espèce inconnue')}${p.commonName?' · '+esc(p.commonName):''}</div>${originOf(p)?`<div class="opays big">${flag(originOf(p))}Originaire de : ${esc(originOf(p).pays)}</div>`:''}
    <div>${p.room?esc(p.room)+' · ':''}Arrosée ${ago(p.lastWatered)} · photo ${ago(p.lastPhoto)}</div>
    ${nickEdit?`<form class="nickf" id="nickF"><label>Surnom de la plante<input type="text" id="nickT" maxlength="40" value="${esc(p.nickname||'')}" placeholder="ex. Gaston"></label><button class="dark" type="submit">OK</button></form>`:`<div><button class="mini edit" type="button" id="nickB">${ic('pen')}${p.nickname?'Changer le surnom':'Donner un surnom'}</button></div>`}
    <div class="tankrow">${tank(p,'h')}<div><b>${s.sinceW===null?'Réservoir vide':s.waterIn<=0?'Réservoir vide : à arroser':'Réservoir à '+Math.round(waterLevel(p)*100)+' %'}</b><div class="mtxt">${s.sinceW===null?'Pas encore arrosée':s.waterIn<=0?'À arroser maintenant':'Prochain arrosage dans '+s.waterIn+' j'}</div></div></div>
    ${pl.some(l=>l.type==='arrosage')?`<button class="mini edit" type="button" data-editlast="arrosage">${ic('pen')}Modifier le dernier arrosage</button>`:''}
    </div></div>
    <div class="acts4"><button class="tile w" data-act="arrosage">${ic('drop')}Arrosée</button><button class="tile f" data-act="engrais">${ic('sprout')}Engrais</button><button class="tile r" data-act="rempotage">${ic('pot')}Rempotée</button><button class="tile ph" data-act="photo">${ic('cam')}Photo du mois</button><label class="tile g" for="gFile">${ic('pics')}Ajouter des photos</label><button class="tile d" data-act="diag">${ic('heart')}Diagnostic santé</button></div>
    <div class="tabs" role="tablist">${tabsHtml}</div>${inner}`;
  hydrate($('#pBody'));animateTanks($('#pBody'));
}

/* ---------- modifier un soin ou une note ---------- */
let editLog=null,nickEdit=false;
const fmtT=ms=>fmt(ms)+' à '+new Date(ms).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const toLocalInput=ms=>{const d=new Date(ms-new Date(ms).getTimezoneOffset()*60000);return d.toISOString().slice(0,16)};
function editHtml(l){
  return `<form class="ev editf" data-logid="${esc(l.id)}"><div class="dot ${esc(l.type)}">${esc((TYPES[l.type]||'?')[0])}</div><div style="flex:1;display:grid;gap:8px">
    <b>Modifier : ${esc(TYPES[l.type]||l.type)}</b>
    <label>Date et heure<input type="datetime-local" id="elAt" value="${toLocalInput(l.at)}" max="${toLocalInput(Date.now())}" required></label>
    <label>Note<input type="text" id="elNote" value="${esc(l.note||'')}" placeholder="ex. arrosée à fond, engrais liquide…"></label>
    <div class="acts"><button class="dark" type="submit">Enregistrer</button><button class="ghost" type="button" data-editcancel>Annuler</button><button class="danger" type="button" data-editdel>Supprimer</button></div></div></form>`;
}
const LASTF={arrosage:'lastWatered',engrais:'lastFertilized',rempotage:'lastRepotted',photo:'lastPhoto'};
async function syncLast(plantId,type,changed){
  const f=LASTF[type];if(!f)return;
  const ats=logs.filter(l=>l.plantId===plantId&&l.type===type&&!(changed.del&&l.id===changed.id)).map(l=>l.id===changed.id?changed.at:l.at);
  await col('plants').doc(plantId).update({[f]:ats.length?Math.max(...ats):null});
}
$('#pBody').addEventListener('submit',async e=>{
  const f=e.target.closest('.editf');if(!f)return;e.preventDefault();
  const l=logs.find(x=>x.id===f.dataset.logid);if(!l||!fs)return;
  const at=new Date($('#elAt').value).getTime();
  if(!at||at>Date.now()+60000)return toast('Choisissez une date passée.');
  try{
    await col('logs').doc(l.id).update({at,note:$('#elNote').value.trim(),editedBy:who(),editedAt:Date.now()});
    await syncLast(l.plantId,l.type,{id:l.id,at});
    editLog=null;toast('Modifié.');renderPlant();
  }catch{toast('Échec, réessayez.')}
});

function checkHtml(a,at){
  const cls=a.niveau===0?'bon':a.niveau===2?'mal':'surv';
  return `<div class="ai"><div><span class="state ${cls}">${esc(a.etat||'Bilan')}</span> <small class="note">Bilan du ${fmt(at)}</small></div>
  ${(a.maladies||[]).length?`<div><b>Pl@ntNet détecte peut-être :</b><ul style="margin:4px 0 0;padding-left:20px">${a.maladies.map(m=>`<li>${esc(m.nom)} <span class="pct">${Math.round(m.score*100)} %</span></li>`).join('')}</ul></div>`:''}
  ${a.ia?`<div class="note">${esc(a.ia)}</div>`:''}
  ${a.rempotage||a.engrais?`<div class="frg">${a.rempotage?`<div class="fr${a.rempotage.niv?' on':''}${a.rempotage.niv===2?' urg':''}">${ic('pot')}<div><b>Rempotage</b>${esc(a.rempotage.txt)}</div></div>`:''}${a.engrais?`<div class="fr${a.engrais.niv?' on':''}">${ic('sprout')}<div><b>Engrais</b>${esc(a.engrais.txt)}</div></div>`:''}</div>`:''}
  ${(a.besoins||[]).length?`<ul style="margin:0;padding-left:20px">${a.besoins.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:''}</div>`;
}

/* ---------- données ---------- */
const who=()=>cfg.name||'';
async function addLog(plantId,type,extra={}){
  const at=Date.now();
  await col('logs').add({plantId,type,at,byName:who(),...extra});
  const field={arrosage:'lastWatered',engrais:'lastFertilized',rempotage:'lastRepotted',photo:'lastPhoto'}[type];
  const patch={};if(field)patch[field]=at;
  if(type==='photo'&&extra.photoId&&!plants.find(x=>x.id===plantId)?.photoPinned)patch.photoId=extra.photoId;
  if(Object.keys(patch).length)await col('plants').doc(plantId).update(patch);
}
async function quick(plantId,type){
  if(!fs)return notReady();
  if(type==='photo')return openMonth(plantId);
  try{await addLog(plantId,type);const p=plants.find(x=>x.id===plantId);toast(`${TYPES[type]} noté pour ${dname(p)}.`)}
  catch(e){toast('Échec de l\'enregistrement, réessayez.')}
}
async function shrink(file,max=1024,q=.8){
  const url=URL.createObjectURL(file);
  try{
    const im=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=url});
    const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));
    const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    return c.toDataURL('image/jpeg',q);
  }finally{URL.revokeObjectURL(url)}
}
async function savePhoto(dataUrl,plantId){
  const ref=await col('photos').add({data:dataUrl,plantId:plantId||'',at:Date.now()});
  photoCache[ref.id]=dataUrl;return ref.id;
}
async function photoData(id){
  const c=photoCache[id];
  if(typeof c==='string')return c;
  if(c&&c.then){await c;return typeof photoCache[id]==='string'?photoCache[id]:''}
  if(!fs)return '';
  const v=await col('photos').doc(id).get().then(s=>s.exists?s.data().data:'').catch(()=>'');
  photoCache[id]=v;return v;
}
/* toutes les photos d'une plante, des plus récentes aux plus anciennes */
function plantPhotoIds(p){
  const ids=[];
  for(const l of logs.filter(l=>l.plantId===p.id).sort((a,b)=>b.at-a.at))
    for(const id of (l.photoIds&&l.photoIds.length?l.photoIds:[l.photoId]))if(id&&!ids.includes(id))ids.push(id);
  if(p.photoId&&!ids.includes(p.photoId))ids.push(p.photoId);
  return ids;
}
const MAXPL=5; // Pl@ntNet accepte au plus 5 images d'une même plante par analyse
async function plantPhotos(p){
  const out=[];
  for(const id of plantPhotoIds(p)){if(out.length>=MAXPL)break;const d=await photoData(id);if(d)out.push({d,id})}
  return out;
}

/* ---------- reconnaissance Pl@ntNet ---------- */
const pendingId={};
window.__identifyDone=(id,json)=>{const cb=pendingId[id];delete pendingId[id];if(cb)cb(JSON.parse(json))};
function identify(dataUrls,kind='all'){
  if(!Array.isArray(dataUrls))dataUrls=[dataUrls];
  return new Promise((ok,ko)=>{
    if(!NATIVE)return ko(new Error('natif'));
    if(!cfg.key)return ko(new Error('cle'));
    const id='r'+Date.now();
    pendingId[id]=r=>{
      if(r.status===200){try{ok(JSON.parse(r.body))}catch{ko(new Error('format'))}}
      else if(r.status===404)ok({results:[]});
      else ko(new Error(r.status===401||r.status===403?'cle':r.status===429?'quota':'reseau'));
    };
    const b64=dataUrls.slice(0,5).map(d=>d.split(',')[1]);
    if(Android.identifyMany)Android.identifyMany(id,kind,JSON.stringify(b64),cfg.key);
    else if(kind==='all')Android.identify(id,b64[0],cfg.key);
    else{delete pendingId[id];ko(new Error('natif'))}
    setTimeout(()=>{if(pendingId[id]){delete pendingId[id];ko(new Error('reseau'))}},60000);
  });
}

/* ---------- ajout ---------- */
let addPhotos=[],addPick=null;
const strip=(arr,sel)=>{$(sel).innerHTML=arr.map((d,i)=>`<figure><img src="${d}" alt="Photo ${i+1}"><button type="button" class="rm" data-rm="${i}" aria-label="Retirer la photo ${i+1}">×</button></figure>`).join('')};
function openAdd(){
  addPhotos=[];addPick=null;$('#aForm').reset();$('#aPrev').classList.add('hidden');$('#aAi').innerHTML='';$('#aFile').value='';$('#aStrip').innerHTML='';$('#aMoreL').classList.add('hidden');$('#aPickL').classList.remove('hidden');delete $('#fName').dataset.touched;
  $('#aPickTxt').textContent='Prendre une photo';
  $('#aDropTxt').textContent=cfg.key?'Prenez une photo de la plante (de préférence une feuille bien nette), l\'app reconnaîtra son espèce.':'Prenez une photo de la plante. Ajoutez une clé Pl@ntNet dans les réglages pour la reconnaissance automatique.';
  show('#ovAdd');
}
function applyCandidate(r){
  addPick=r;const sp=r.species||{};
  const sci=sp.scientificNameWithoutAuthor||'',common=(sp.commonNames||[])[0]||'';
  const fam=sp.family?.scientificNameWithoutAuthor||'';
  const care=CARE.find(sci,fam);
  $('#fSpecies').value=sci;
  if(!$('#fName').dataset.touched)$('#fName').value=common||care?.nom||sci;
  $('#fWater').value=care?.eau||7;
  document.querySelectorAll('.cand').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sci===sci));
}
$('#fName').addEventListener('input',e=>e.target.dataset.touched=1);
$('#aFile').addEventListener('change',e=>{handleAddFile(e.target.files[0]);e.target.value=''});
$('#aMore').addEventListener('change',e=>{handleAddFile(e.target.files[0]);e.target.value=''});
$('#aStrip').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;addPhotos.splice(+b.dataset.rm,1);strip(addPhotos,'#aStrip');if(addPhotos.length)runIdentify();else{$('#aAi').innerHTML='';$('#aMoreL').classList.add('hidden');$('#aPickL').classList.remove('hidden')}});
$('#quickFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!fs){notReady();return}openAdd();handleAddFile(f)});
function notReady(){if(!cfg.firebase){toast('Configurez d\'abord l\'app dans les réglages.');openSettings()}else{toast(connErr||'Connexion au foyer en cours, patientez un instant.',6000);window.scrollTo({top:0,behavior:'smooth'})}}
document.addEventListener('click',e=>{if(e.target.closest('label[for=quickFile]')&&!fs){e.preventDefault();notReady()}});
async function handleAddFile(f){
  if(!f)return;
  if(addPhotos.length>=5)return toast('5 photos au maximum par plante à l\'ajout.');
  try{addPhotos.push(await shrink(f))}catch{toast('Photo illisible, réessayez.');return}
  strip(addPhotos,'#aStrip');
  $('#aPickL').classList.add('hidden');$('#aMoreL').classList.toggle('hidden',addPhotos.length>=5);
  $('#aDropTxt').textContent=addPhotos.length>1?addPhotos.length+' photos : la reconnaissance utilise toutes les photos.':'Ajoutez une photo d\'une feuille ou d\'une fleur pour une reconnaissance plus sûre.';
  runIdentify();
}
let idRun=0;
async function runIdentify(){
  if(!cfg.key||!addPhotos.length)return;
  const run=++idRun;
  const box=$('#aAi');box.innerHTML=`<div class="ai"><div><span class="spin"></span>Reconnaissance de l'espèce (${addPhotos.length} photo${addPhotos.length>1?'s':''})…</div></div>`;
  try{
    const res=await identify(addPhotos);
    if(run!==idRun)return;
    const rs=(res.results||[]).slice(0,4);
    if(!rs.length){box.innerHTML='<div class="ai">Je n\'ai pas reconnu la plante. Essayez une photo plus nette d\'une feuille, de jour, ou saisissez l\'espèce.</div>';return}
    box.innerHTML=`<div class="ai"><b>Espèces possibles</b><div class="note">Touchez la bonne si la première n'est pas la vôtre.</div><div class="cands">${rs.map(r=>{const sp=r.species||{};return `<button type="button" class="cand" data-sci="${esc(sp.scientificNameWithoutAuthor)}" aria-pressed="false"><span><b>${esc((sp.commonNames||[])[0]||sp.scientificNameWithoutAuthor)}</b><br><span class="sp">${esc(sp.scientificNameWithoutAuthor)}</span></span><span class="pct">${Math.round((r.score||0)*100)} %</span></button>`}).join('')}</div></div>`;
    box.querySelectorAll('.cand').forEach((b,i)=>b.addEventListener('click',()=>applyCandidate(rs[i])));
    applyCandidate(rs[0]);
  }catch(err){
    const m={cle:'La clé Pl@ntNet est refusée. Vérifiez-la dans les réglages.',quota:'Le quota Pl@ntNet du jour est atteint, réessayez demain.',natif:'La reconnaissance ne marche que dans l\'app Android.'}[err.message]||'La reconnaissance a échoué (connexion ?).';
    box.innerHTML=`<div class="ai">${m} Vous pouvez saisir l'espèce vous-même.</div>`;
  }
}
$('#aForm').addEventListener('submit',async e=>{
  e.preventDefault();if(!fs)return toast('Configurez d\'abord l\'app dans les réglages.');
  const btn=$('#aSave');btn.disabled=true;btn.textContent='Enregistrement…';
  try{
    const now=Date.now(),sp=addPick?.species||{};
    const ref=col('plants').doc();
    const ids=[];for(const d of addPhotos)ids.push(await savePhoto(d,ref.id));
    const photoId=ids[0]||'';
    await ref.set({name:$('#fName').value.trim(),nickname:$('#fNick').value.trim(),species:$('#fSpecies').value.trim(),commonName:(sp.commonNames||[])[0]||'',family:sp.family?.scientificNameWithoutAuthor||'',
      room:$('#fRoom').value.trim(),waterEvery:+$('#fWater').value||7,fertEvery:+$('#fFert').value||30,photoId,createdAt:now,
      lastPhoto:photoId?now:null,lastWatered:null,lastFertilized:null,myTips:[]});
    if(photoId)await col('logs').add({plantId:ref.id,type:'photo',at:now,byName:who(),photoId,note:'Première photo'});
    for(const [i,id] of ids.slice(1).entries())await col('logs').add({plantId:ref.id,type:'galerie',at:now+i+1,byName:who(),photoId:id});
    closeAll();toast('Plante ajoutée.');
  }catch(err){toast('Échec de l\'enregistrement : '+(err.code||'réessayez'))}
  finally{btn.disabled=false;btn.textContent='Enregistrer la plante'}
});

/* ---------- photo du mois : bilan guidé ---------- */
const SYMPT=[
  ['jaunes','Des feuilles jaunissent',1,'Feuilles jaunes : espacez les arrosages et vérifiez que le pot draine bien.'],
  ['bruns','Bords ou pointes brunes et secs',1,'Pointes brunes : augmentez l\'humidité et utilisez une eau moins calcaire.'],
  ['molles','Feuilles molles ou tombantes',1,'Feuilles molles : touchez la terre. Sèche, arrosez à fond. Détrempée, laissez sécher et vérifiez les racines.'],
  ['taches','Taches sur les feuilles',1,'Taches : retirez les feuilles abîmées et éloignez la plante du soleil direct.'],
  ['nuisibles','Petites bêtes, toiles ou dépôt collant',2,'Nuisibles : isolez la plante, douchez le feuillage et traitez au savon noir dilué.'],
  ['etiree','Tiges étirées qui penchent vers la fenêtre',1,'Tiges étirées : rapprochez la plante de la lumière et tournez le pot chaque semaine.'],
  ['humide','Terre encore humide plusieurs jours après l\'arrosage',1,'Terre trop humide : arrosez moins souvent ; le prochain arrosage est repoussé.'],
  ['racines','Racines qui sortent du pot',1,'Racines à l\'étroit : prévoyez un rempotage au printemps dans un pot 2 à 4 cm plus grand.'],
  ['pourri','Base ou tige noire et molle',2,'Base molle : risque de pourriture. Dépotez, coupez les racines noires, rempotez en terre sèche.'],
  ['pousse','Nouvelles feuilles ou nouvelles pousses',0,'']
];
let mPlant=null,mData=null;
function openMonth(id){
  mPlant=plants.find(p=>p.id===id);if(!mPlant)return;
  mData=null;$('#mTitle').textContent='Photo du mois · '+dname(mPlant);$('#mPrev').classList.add('hidden');$('#mFile').value='';$('#mAi').innerHTML='';$('#mCmp').innerHTML='';
  $('#mChecks').innerHTML=SYMPT.map(([k,l])=>`<label><input type="checkbox" value="${k}">${esc(l)}</label>`).join('');
  $('#mSave').disabled=true;show('#ovMonth');
}
/* Rempotage et engrais : d'après les observations, les dates notées et la saison. */
function feedRepot(p,sel){
  const m=new Date().getMonth()+1,spring=m>=3&&m<=6;
  const sinceR=days(p.lastRepotted||p.createdAt),sinceF=days(p.lastFertilized),fe=+p.fertEvery||30;
  let r;
  if(sel.includes('pourri'))r={niv:2,txt:'Rempotage urgent : dépotez, coupez les racines noires et rempotez en terreau sec, sans attendre le printemps.'};
  else if(sel.includes('racines'))r={niv:1,txt:spring?'À rempoter maintenant : les racines sont à l\'étroit. Prenez un pot 2 à 4 cm plus large.':'À rempoter au printemps (mars à juin) : les racines sont à l\'étroit. D\'ici là, arrosez un peu plus souvent.'};
  else if(p.lastRepotted&&sinceR>=730)r={niv:1,txt:`Dernier rempotage il y a ${Math.floor(sinceR/365)} ans : ${spring?'c\'est le bon moment pour lui donner un pot un peu plus grand et du terreau neuf.':'prévoyez-en un au printemps.'}`};
  else if(!p.lastRepotted&&sinceR!==null&&sinceR>=365)r={niv:0,txt:'Aucun rempotage noté depuis plus d\'un an : vérifiez si des racines sortent par le fond du pot.'};
  else r={niv:0,txt:'Pas besoin de rempoter pour l\'instant.'+(p.lastRepotted?` Dernier rempotage il y a ${sinceR} j.`:'')};
  let f;
  if(winter())f={niv:0,txt:'Pas d\'engrais en hiver (novembre à février) : la plante se repose.'};
  else if(sel.includes('pourri')||sel.includes('humide'))f={niv:0,txt:'Pas d\'engrais pour l\'instant : réglez d\'abord l\'excès d\'eau.'};
  else if(sel.includes('bruns')&&sinceF!==null&&sinceF<fe)f={niv:1,txt:'Pas d\'engrais : les pointes brunes peuvent venir d\'un excès de sels. Rincez le terreau à grande eau une fois.'};
  else if(sinceF===null)f={niv:1,txt:'Engrais conseillé : aucun apport noté. Donnez un engrais pour plantes vertes à demi-dose.'};
  else if(sinceF>=fe)f={niv:1,txt:`Engrais conseillé : le dernier date de ${sinceF} j (rythme prévu : tous les ${fe} j).`};
  else f={niv:0,txt:`Pas besoin d'engrais : le dernier date de ${sinceF} j. Prochain dans environ ${fe-sinceF} j.`};
  if(f.niv&&sel.includes('jaunes')&&!sel.includes('humide'))f.txt+=' Des feuilles qui jaunissent peuvent aussi signaler un manque de nutriments.';
  return {rempotage:r,engrais:f};
}
function assess(box='#mChecks',plant=null){
  const sel=[...document.querySelectorAll(box+' input:checked')].map(i=>i.value);
  const items=SYMPT.filter(s=>sel.includes(s[0]));
  const lvl=Math.max(0,...items.map(s=>s[2]));
  const probs=items.filter(s=>s[2]>0);
  const besoins=probs.map(s=>s[3]);
  if(!probs.length)besoins.push(sel.includes('pousse')?'Elle pousse bien : continuez ainsi.':'Rien d\'anormal : gardez le même rythme.');
  if(winter())besoins.push('En hiver, arrosez moins souvent et éloignez-la des radiateurs.');
  const fr=plant?feedRepot(plant,sel):{};
  if(!plant&&!winter()&&!probs.length)besoins.push('Saison de croissance : pensez à l\'engrais une fois par mois.');
  return {etat:lvl===0?'Bon état':lvl===2?'Préoccupant':'À surveiller',niveau:lvl,observations:items.map(s=>s[1]).join(', '),besoins,symptomes:sel,...fr};
}
$('#mChecks').addEventListener('change',()=>{$('#mAi').innerHTML=checkHtml(assess('#mChecks',mPlant),Date.now())});
$('#mFile').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f||!mPlant)return;
  try{mData=await shrink(f)}catch{toast('Photo illisible, réessayez.');return}
  const pv=$('#mPrev');pv.src=mData;pv.classList.remove('hidden');$('#mSave').disabled=false;
  const prev=logs.filter(l=>l.plantId===mPlant.id&&l.photoId).sort((a,b)=>b.at-a.at)[0];
  if(prev){$('#mCmp').innerHTML=`<div class="note">Comparez avec la photo du ${fmt(prev.at)}</div><div class="cmp">${pimg(prev.photoId,'Photo précédente')}<img src="${mData}" alt="Nouvelle photo"></div>`;hydrate($('#mCmp'));pv.classList.add('hidden')}
  $('#mAi').innerHTML=checkHtml(assess('#mChecks',mPlant),Date.now());
});
$('#mSave').addEventListener('click',async e=>{
  if(!mPlant||!mData||!fs)return;
  const b=e.currentTarget;b.disabled=true;b.textContent='Enregistrement…';
  try{
    const a=assess('#mChecks',mPlant);
    const photoId=await savePhoto(mData,mPlant.id);
    await addLog(mPlant.id,'photo',{photoId,analysis:a,note:a.observations||''});
    if(a.symptomes.includes('humide')){const w=(+mPlant.waterEvery||7)+2;await col('plants').doc(mPlant.id).update({waterEvery:w});toast('Bilan enregistré. Arrosage passé à tous les '+w+' jours.')}
    else toast('Photo du mois enregistrée.');
    closeAll();
  }catch{toast('Échec de l\'envoi, réessayez.')}
  finally{b.disabled=false;b.textContent='Enregistrer la photo et le bilan'}
});

/* ---------- photos supplémentaires ---------- */
$('#gFile').addEventListener('change',async e=>{
  const files=[...e.target.files].slice(0,10);e.target.value='';
  const p=plants.find(x=>x.id===openId);if(!p||!files.length||!fs)return;
  toast(`Envoi de ${files.length} photo${files.length>1?'s':''}…`);
  let n=0;const now=Date.now();
  for(const f of files){try{const d=await shrink(f);const id=await savePhoto(d,p.id);await col('logs').add({plantId:p.id,type:'galerie',at:now+n,byName:who(),photoId:id});n++}catch{}}
  toast(n?`${n} photo${n>1?'s':''} ajoutée${n>1?'s':''}.`:'Échec de l\'envoi, réessayez.');
  tab='photos';renderPlant();
});

/* ---------- diagnostic de santé ---------- */
let dPlant=null,dPhotos=[],dRes=null,dTotal=0;
function dStripUpd(){
  strip(dPhotos.map(x=>x.d),'#dStrip');
  const n=dPhotos.length,old=dPhotos.filter(x=>x.id).length,neu=n-old;
  $('#dInfo').textContent=!n?'Aucune photo pour l\'instant.':
    `${n} photo${n>1?'s':''} analysée${n>1?'s':''} ensemble`+(old?` : ${old} déjà enregistrée${old>1?'s':''}`:'')+(neu?`${old?' et':' :'} ${neu} nouvelle${neu>1?'s':''}`:'')+'.'+
    (dTotal>old&&n>=MAXPL?` Pl@ntNet accepte ${MAXPL} photos par analyse : les plus récentes sont utilisées.`:'');
}
function openDiag(id){
  dPlant=plants.find(p=>p.id===id);if(!dPlant)return;
  dPhotos=[];dRes=null;$('#dTitle').textContent='Diagnostic · '+dname(dPlant);$('#dStrip').innerHTML='';$('#dAi').innerHTML='';$('#dFile').value='';
  const pid=dPlant.id,total=plantPhotoIds(dPlant).length;
  $('#dInfo').innerHTML=total?'<span class="spin"></span>Chargement des photos de la plante…':'';
  plantPhotos(dPlant).then(ph=>{if(!dPlant||dPlant.id!==pid)return;dPhotos=[...dPhotos.filter(x=>!x.id),...ph].slice(0,MAXPL);dTotal=total;dStripUpd()});
  $('#dChecks').innerHTML=SYMPT.map(([k,l])=>`<label><input type="checkbox" value="${k}">${esc(l)}</label>`).join('');
  $('#dSave').disabled=true;$('#ovPlant').classList.remove('on');show('#ovDiag');
}
$('#dFile').addEventListener('change',async e=>{
  const neu=[];for(const f of [...e.target.files].slice(0,MAXPL)){try{neu.push({d:await shrink(f)})}catch{}}
  e.target.value='';dPhotos=[...neu,...dPhotos.filter(x=>!x.id),...dPhotos.filter(x=>x.id)].slice(0,MAXPL);dStripUpd();dRes=null;$('#dSave').disabled=true;
});
$('#dStrip').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;dPhotos.splice(+b.dataset.rm,1);dStripUpd()});
$('#dRun').addEventListener('click',async()=>{
  if(!dPlant)return;
  const a=assess('#dChecks',dPlant);
  if(dPhotos.length&&cfg.key){
    $('#dAi').innerHTML='<div class="ai"><div><span class="spin"></span>Analyse des photos par Pl@ntNet…</div></div>';
    try{
      const r=await identify(dPhotos.map(x=>x.d),'diseases');
      a.maladies=(r.results||[]).filter(x=>(x.score||0)>=.1).slice(0,3).map(x=>({nom:String(x.description||x.name||'?'),code:String(x.name||''),score:+x.score||0}));
      if(a.maladies.some(m=>m.score>=.3)){a.niveau=Math.max(a.niveau,1);if(a.niveau===1)a.etat='À surveiller';a.besoins.unshift('Pl@ntNet a repéré un problème possible sur les photos : isolez la plante des autres et surveillez son évolution.')}
      a.ia=`Analyse de ${dPhotos.length} photo${dPhotos.length>1?'s':''} ensemble. `+(a.maladies.length?'Résultat Pl@ntNet à confirmer : la détection de maladies ne couvre qu\'une partie des plantes.':'Pl@ntNet n\'a détecté aucune maladie connue sur les photos.');
    }catch(err){a.ia=err.message==='quota'?'Quota Pl@ntNet atteint pour aujourd\'hui : bilan basé sur vos observations.':err.message==='cle'?'Le diagnostic photo de Pl@ntNet n\'est pas disponible avec votre clé : bilan basé sur vos observations.':'Analyse photo impossible pour le moment : bilan basé sur vos observations.'}
  }else if(!dPhotos.length)a.ia='Ajoutez des photos des parties abîmées pour une analyse par Pl@ntNet.';
  dRes=a;$('#dAi').innerHTML=checkHtml(a,Date.now());$('#dSave').disabled=false;
  $('#dAi').scrollIntoView({behavior:'smooth',block:'start'});
});
$('#dSave').addEventListener('click',async e=>{
  if(!dPlant||!dRes||!fs)return;
  const b=e.currentTarget;b.disabled=true;b.textContent='Enregistrement…';
  try{
    const ids=[],neuIds=[];for(const x of dPhotos){if(x.id)ids.push(x.id);else{const id=await savePhoto(x.d,dPlant.id);ids.push(id);neuIds.push(id)}}
    const now=Date.now();
    await col('logs').add({plantId:dPlant.id,type:'diagnostic',at:now,byName:who(),photoId:neuIds[0]||'',photoIds:neuIds,analysedIds:ids,analysis:dRes,note:dRes.observations||''});
    for(const [i,id] of neuIds.slice(1).entries())await col('logs').add({plantId:dPlant.id,type:'galerie',at:now-1-i,byName:who(),photoId:id,note:'Diagnostic'});
    const id=dPlant.id;closeAll();toast('Diagnostic enregistré.');openId=id;tab='suivi';show('#ovPlant');renderPlant();
  }catch{toast('Échec de l\'enregistrement, réessayez.')}
  finally{b.disabled=false;b.textContent='Enregistrer le diagnostic'}
});

/* ---------- ré-identification avec toutes les photos ---------- */
let reidRes=[];
async function reidentify(p){
  const box=$('#reidBox');if(!box)return;
  if(!cfg.key){box.innerHTML='<div class="ai">Ajoutez votre clé Pl@ntNet dans les réglages pour la reconnaissance.</div>';return}
  box.innerHTML='<div class="ai"><div><span class="spin"></span>Chargement des photos…</div></div>';
  const ph=await plantPhotos(p);
  if(!ph.length){box.innerHTML='<div class="ai">Aucune photo disponible.</div>';return}
  box.innerHTML=`<div class="ai"><div><span class="spin"></span>Reconnaissance avec ${ph.length} photo${ph.length>1?'s':''} ensemble…</div></div>`;
  try{
    const res=await identify(ph.map(x=>x.d));
    reidRes=(res.results||[]).slice(0,4);
    const b=$('#reidBox');if(!b)return;
    if(!reidRes.length){b.innerHTML='<div class="ai">Pl@ntNet n\'a pas reconnu la plante sur ces photos.</div>';return}
    b.innerHTML=`<div class="ai"><b>Espèces possibles (${ph.length} photo${ph.length>1?'s':''} analysée${ph.length>1?'s':''} ensemble)</b><div class="note">Touchez la bonne pour mettre la fiche à jour.</div><div class="cands">${reidRes.map((r,i)=>{const sp=r.species||{};return `<button type="button" class="cand" data-reid="${i}" aria-pressed="${sp.scientificNameWithoutAuthor===p.species}"><span><b>${esc((sp.commonNames||[])[0]||sp.scientificNameWithoutAuthor)}</b><br><span class="sp">${esc(sp.scientificNameWithoutAuthor)}</span></span><span class="pct">${Math.round((r.score||0)*100)} %</span></button>`}).join('')}</div></div>`;
  }catch(err){
    const m={cle:'La clé Pl@ntNet est refusée. Vérifiez-la dans les réglages.',quota:'Le quota Pl@ntNet du jour est atteint, réessayez demain.',natif:'La reconnaissance ne marche que dans l\'app Android.'}[err.message]||'La reconnaissance a échoué (connexion ?).';
    const b=$('#reidBox');if(b)b.innerHTML=`<div class="ai">${m}</div>`;
  }
}

/* ---------- fiche ---------- */
$('#pBody').addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;
  const p=plants.find(x=>x.id===openId);if(!p)return;
  if(t.dataset.tab){tab=t.dataset.tab;renderPlant();return}
  if(t.dataset.act==='diag'){openDiag(p.id);return}
  if(t.dataset.edit){editLog=t.dataset.edit;tab='suivi';renderPlant();$('#elAt')?.focus();return}
  if(t.dataset.editlast){const l=logs.filter(x=>x.plantId===p.id&&x.type===t.dataset.editlast).sort((a,b)=>b.at-a.at)[0];if(l){editLog=l.id;tab='suivi';renderPlant();$('.editf')?.scrollIntoView({behavior:'smooth',block:'center'})}return}
  if(t.hasAttribute('data-editcancel')){editLog=null;renderPlant();return}
  if(t.hasAttribute('data-editdel')){
    const l=logs.find(x=>x.id===editLog);if(!l)return;
    if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Confirmer la suppression';return}
    try{await col('logs').doc(l.id).delete();await syncLast(l.plantId,l.type,{id:l.id,del:true});editLog=null;toast('Supprimé.');renderPlant()}catch{toast('Échec, réessayez.')}
    return}
  if(t.id==='reidB'){reidentify(p);return}
  if(t.dataset.reid!=null){const r=reidRes[+t.dataset.reid];if(!r)return;const sp=r.species||{},sci=sp.scientificNameWithoutAuthor||'',fam=sp.family?.scientificNameWithoutAuthor||'';
    try{await col('plants').doc(p.id).update({species:sci,commonName:(sp.commonNames||[])[0]||'',family:fam});toast('Espèce mise à jour : '+sci)}catch{toast('Échec, réessayez.')}return}
  if(t.dataset.main){setMain(p,t.dataset.main);return}
  if(t.id==='chgMain'){openMain(p.id);return}
  if(t.id==='nickB'){nickEdit=true;renderPlant();const i=$('#nickT');if(i){i.focus();i.select()}return}
  if(t.dataset.act){quick(p.id,t.dataset.act);return}
  if(t.dataset.deltip!=null){const my=[...(p.myTips||[])];my.splice(+t.dataset.deltip,1);try{await col('plants').doc(p.id).update({myTips:my})}catch{toast('Échec, réessayez.')}return}
  if(t.id==='delP'){
    if(t.dataset.sure){try{
      await col('plants').doc(p.id).delete();
      for(const l of logs.filter(l=>l.plantId===p.id)){await col('logs').doc(l.id).delete().catch(()=>{});if(l.photoId)await col('photos').doc(l.photoId).delete().catch(()=>{})}
      closeAll();toast('Plante supprimée.')}catch{toast('Échec de la suppression.')}}
    else{t.dataset.sure=1;t.textContent='Toucher encore pour confirmer';setTimeout(()=>{if(t.isConnected){delete t.dataset.sure;t.textContent='Supprimer la plante'}},5000)}
  }
});
$('#pBody').addEventListener('submit',async e=>{
  e.preventDefault();const p=plants.find(x=>x.id===openId);if(!p||!fs)return;
  try{
    if(e.target.id==='repF'){
      const at=new Date($('#repD').value+'T12:00').getTime();if(!at||at>Date.now()+DAY)return toast('Choisissez une date passée.');
      const last=logs.filter(l=>l.plantId===p.id&&l.type==='rempotage').sort((a,b)=>b.at-a.at)[0];
      if(last)await col('logs').doc(last.id).update({at,editedBy:who(),editedAt:Date.now()});
      else await col('logs').add({plantId:p.id,type:'rempotage',at,byName:who(),note:'Date indiquée après coup'});
      if(last)await syncLast(p.id,'rempotage',{id:last.id,at});
      else await col('plants').doc(p.id).update({lastRepotted:Math.max(at,p.lastRepotted||0)});
      toast('Date du rempotage notée.');renderPlant();return}
    if(e.target.id==='nickF'){const v=$('#nickT').value.trim().slice(0,40);nickEdit=false;await col('plants').doc(p.id).update({nickname:v});toast(v?`Surnom enregistré : ${v}`:'Surnom retiré.');renderPlant();return}
    if(e.target.id==='noteF'){const v=$('#noteT').value.trim();if(!v)return;await col('logs').add({plantId:p.id,type:'note',at:Date.now(),byName:who(),note:v.slice(0,500)});toast('Note ajoutée.')}
    if(e.target.id==='tipF'){const v=$('#tipT').value.trim();if(!v)return;await col('plants').doc(p.id).update({myTips:[...(p.myTips||[]),{text:v.slice(0,300),byName:who()}]});toast('Astuce ajoutée.')}
    if(e.target.id==='editF'){await col('plants').doc(p.id).update({name:$('#eName').value.trim()||p.name,nickname:$('#eNick').value.trim(),species:$('#eSpecies').value.trim(),room:$('#eRoom').value.trim(),waterEvery:+$('#eWater').value||7,fertEvery:+$('#eFert').value||30});toast('Plante mise à jour.')}
  }catch{toast('Échec, réessayez.')}
});

/* ---------- réglages ---------- */
function openSettings(){
  $('#sName').value=cfg.name||'';$('#sKey').value=cfg.key||'';$('#sCode').value='';
  const has=!!cfg.firebase;$('#sInvite').classList.toggle('hidden',!has);$('#sJoinT').textContent=has?'Changer de foyer':'Rejoindre un foyer';
  if(has){const c=shortCode();$('#sCodeTxt').textContent=c;
    try{const q=qrcode(0,'M');q.addData('nosplantes://foyer?c='+c);q.make();$('#sQr').innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch{$('#sQr').innerHTML=''}}
  $('#sApp').classList.toggle('hidden',!(NATIVE&&Android.shareApp));
  $('#sFb').value='';$('#sPid').value=cfg.firebase?.projectId||'';$('#sApi').value=cfg.firebase?.apiKey||'';
  renderPerso();renderSeasonSet();
  $('#sVer').textContent=NATIVE?'Version '+(Android.version()||''):'';
  show('#ovSet');
}
$('#sCopy').addEventListener('click',async()=>{
  const code=shortCode();if(!code)return;
  try{await navigator.clipboard.writeText(code);toast('Code copié.')}
  catch{const r=document.createRange();r.selectNodeContents($('#sCodeTxt'));const s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy');toast('Code copié.')}catch{toast('Appuyez longuement sur le code pour le copier.')}}
});
$('#sShare').addEventListener('click',()=>{
  const code=shortCode();if(!code)return;
  const msg=`Rejoins notre foyer dans l'app Nos plantes 🌿\nDans l'app : touche « J'ai reçu un code par message » (ou Réglages → « Rejoindre un foyer »), puis colle tout ce message.\n\n${code}`;
  if(NATIVE&&Android.shareText)Android.shareText(msg);else navigator.share?navigator.share({text:msg}).catch(()=>{}):toast('Copiez le code et envoyez-le.');
});
$('#sApp').addEventListener('click',()=>{if(!Android.shareApp())toast('Impossible de préparer le fichier, réessayez.')});
$('#sScan').addEventListener('click',scanCode);
/* foyer séparé pour des amis, sur le même projet Firebase */
$('#sFNew').addEventListener('click',()=>{
  const code=shortCode(newHouseId(),$('#sFKey').checked?cfg.key:'');
  $('#sFTxt').textContent=code;$('#sFOut').classList.remove('hidden');
  try{const q=qrcode(0,'M');q.addData('nosplantes://foyer?c='+code);q.make();$('#sFQr').innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch{$('#sFQr').innerHTML=''}
  $('#sFNew').textContent='Créer un autre foyer';
});
$('#sFShare').addEventListener('click',()=>{
  const code=$('#sFTxt').textContent;if(!code)return;
  const msg=`Voici ton foyer dans l'app Nos plantes 🌿\nInstalle l'app, touche « J'ai reçu un code par message » et colle tout ce message.\n\n${code}`;
  if(NATIVE&&Android.shareText)Android.shareText(msg);else navigator.share?navigator.share({text:msg}).catch(()=>{}):toast('Copiez le code et envoyez-le.');
});
$('#sImport').addEventListener('click',()=>{
  const o=findCode($('#sCode').value);
  if(!o)return toast('Code introuvable. Collez le code qui commence par NP1, ou tout le message reçu.');
  joinHouse(o);
});
$('#sForm').addEventListener('submit',e=>{
  e.preventDefault();
  const joined=findCode($('#sCode').value);if(joined){joinHouse(joined);return}
  const fbTxt=$('#sFb').value.trim();
  const clean=v=>v.replace(/[\s"'`,;]/g,'');
  const pid=clean($('#sPid').value).toLowerCase(),api=clean($('#sApi').value);
  let fb=cfg.firebase||null;
  if(fbTxt){fb=parseFirebase(fbTxt);if(!fb)return toast('Le bloc firebaseConfig n\'a pas pu être lu. Utilisez plutôt les deux champs.')}
  else if(pid||api){
    if(!pid||!api)return toast('Remplissez les deux champs Firebase : l\'identifiant du projet et la clé API Web.');
    if(!/^AIza[\w-]{20,}$/.test(api))return toast('La clé API Web doit commencer par AIza. Vérifiez-la.');
    fb={apiKey:api,projectId:pid,authDomain:pid+'.firebaseapp.com'};
  }
  SEASON.set({pkey:$('#zKey').value.trim()});
  const changed=JSON.stringify(fb)!==JSON.stringify(cfg.firebase);
  cfg={firebase:fb,key:$('#sKey').value.trim(),name:$('#sName').value.trim(),house:changed?'':(cfg.house||'')};save('cfg',cfg);
  closeAll();toast('Réglages enregistrés.');
  if(changed)location.reload();
});

/* ---------- navigation ---------- */
function show(sel){$(sel).classList.add('on');document.body.style.overflow='hidden'}
function closeAll(){document.querySelectorAll('.ov.on').forEach(o=>o.classList.remove('on'));document.body.style.overflow='';openId=null}
window.onBack=()=>{if(document.querySelector('.ov.on')){closeAll();return true}return false};
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeAll));
document.querySelectorAll('.ov').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)closeAll()}));

/* ---------- personnalisation de l'affichage (propre à ce téléphone) ---------- */
const THEMES={
  foret:['Forêt',{bg:'#ffffff',card:'#ffffff',ink:'#14231a',mute:'#5b6b61',leaf:'#1d5236',leaf2:'#2f7a52',mist:'#eef5ef',line:'#dbe6de'},{bg:'#0f1a14',card:'#132119',ink:'#e8f0ea',mute:'#9db1a4',leaf:'#163f2a',leaf2:'#3c9a69',mist:'#16251c',line:'#24372b'}],
  ocean:['Océan',{bg:'#ffffff',card:'#ffffff',ink:'#10232e',mute:'#557080',leaf:'#134e6f',leaf2:'#1f7fa8',mist:'#eaf3f8',line:'#d3e3ec'},{bg:'#0d1820',card:'#111f29',ink:'#e6f0f5',mute:'#9bb3c2',leaf:'#10384f',leaf2:'#3a9cc8',mist:'#142430',line:'#213846'}],
  lavande:['Lavande',{bg:'#ffffff',card:'#ffffff',ink:'#221a33',mute:'#6a6080',leaf:'#4b3a78',leaf2:'#7a5cc2',mist:'#f2eefa',line:'#e0d8f0'},{bg:'#15121e',card:'#1a1625',ink:'#eee9f7',mute:'#aaa0c0',leaf:'#2f2550',leaf2:'#9b82e0',mist:'#1f1a2c',line:'#332b47'}],
  terre:['Terre cuite',{bg:'#ffffff',card:'#ffffff',ink:'#2e1a12',mute:'#7a6156',leaf:'#8a3b1f',leaf2:'#c0612f',mist:'#fbf0e9',line:'#efd9cb'},{bg:'#1c1310',card:'#22170f',ink:'#f6ebe4',mute:'#c0a597',leaf:'#5a2614',leaf2:'#e0844f',mist:'#281b16',line:'#3e2a21'}],
  sakura:['Sakura',{bg:'#ffffff',card:'#ffffff',ink:'#33161f',mute:'#7f5b67',leaf:'#9c3d63',leaf2:'#d0688f',mist:'#fdf0f4',line:'#f3d6e0'},{bg:'#1d1116',card:'#231419',ink:'#f8e9ef',mute:'#c6a1af',leaf:'#5e2238',leaf2:'#e889ab',mist:'#2a1820',line:'#44283a'}],
  ardoise:['Ardoise',{bg:'#ffffff',card:'#ffffff',ink:'#1a2026',mute:'#5e6a75',leaf:'#2e3a46',leaf2:'#4f6b84',mist:'#eef1f4',line:'#d9dfe5'},{bg:'#101418',card:'#141a20',ink:'#e7ecf0',mute:'#9eabb6',leaf:'#1f2a33',leaf2:'#7f9db5',mist:'#182028',line:'#2a343e'}]
};
const ACCENTS={soleil:['Soleil','#f4c430'],corail:['Corail','#ff8a65'],menthe:['Menthe','#5fd3a6'],ciel:['Ciel','#6cc4f5'],lilas:['Lilas','#c7a6ff'],rose:['Rose','#ff9fc4']};
const MODES=[['auto','Automatique'],['light','Clair'],['dark','Sombre']];
const SIZES=[[1,'Normale'],[1.12,'Grande'],[1.25,'Très grande']];
const LAYS=[['grille','Grille'],['grand','Grandes'],['liste','Liste']];
const UI0={theme:'foret',accent:'soleil',mode:'auto',size:1,lay:'grille',origin:true,day:true,anim:true,home:['day','season','todo','plants'],sort:'eau',order:[]};
let ui={...UI0,...(load('ui')||{})};
const saveUI=()=>save('ui',ui);
/* Les règles « sombre » de la feuille de style sont déplacées dans une balise à part,
   pour pouvoir forcer le mode clair ou sombre quel que soit le réglage du téléphone. */
const darkCss=(()=>{
  let txt='';
  for(const sh of document.styleSheets){let rules;try{rules=sh.cssRules}catch{continue}
    for(let i=rules.length-1;i>=0;i--){const r=rules[i];if(r.media&&/prefers-color-scheme:\s*dark/.test(r.conditionText||r.media.mediaText)){txt=[...r.cssRules].map(x=>x.cssText).join('\n')+'\n'+txt;sh.deleteRule(i)}}}
  const el=document.createElement('style');el.id='darkCss';document.head.appendChild(el);
  return {el,txt};
})();
const mqDark=matchMedia('(prefers-color-scheme: dark)');
function applyUI(){
  const dark=ui.mode==='dark'||(ui.mode==='auto'&&mqDark.matches);
  darkCss.el.textContent=ui.mode==='dark'?darkCss.txt:ui.mode==='light'?'':`@media (prefers-color-scheme: dark){${darkCss.txt}}`;
  const t=THEMES[ui.theme]||THEMES.foret,pal=dark?t[2]:t[1],r=document.documentElement;
  for(const [k,v] of Object.entries(pal))r.style.setProperty('--'+k,v);
  r.style.setProperty('--sun',(ACCENTS[ui.accent]||ACCENTS.soleil)[1]);
  r.style.colorScheme=dark?'dark':'light';
  const z=+ui.size||1;
  if(NATIVE&&Android.setTextZoom){try{Android.setTextZoom(Math.round(z*100))}catch{}}
  else r.style.zoom=z!==1?String(z):'';
  const b=document.body;
  b.classList.remove('lay-grand','lay-liste');if(ui.lay!=='grille')b.classList.add('lay-'+ui.lay);
  b.classList.toggle('no-origin',!ui.origin);b.classList.toggle('no-anim',!ui.anim);
  const ds=$('#dayS');if(ds)ds.classList.toggle('hidden',!ui.day);
  if(NATIVE&&Android.setBarColor)try{Android.setBarColor(pal.leaf)}catch{}
}
mqDark.addEventListener?.('change',()=>{if(ui.mode==='auto')applyUI()});
function renderPerso(){
  const pr=(v,cur)=>`aria-pressed="${String(v)===String(cur)}"`;
  $('#uTheme').innerHTML=Object.entries(THEMES).map(([k,[l,a]])=>`<button type="button" data-ui="theme" data-v="${k}" ${pr(k,ui.theme)}><span class="dot" style="background:linear-gradient(135deg,${a.leaf} 0 50%,${a.leaf2} 50% 75%,${a.mist} 75%)"></span>${l}</button>`).join('');
  $('#uAccent').innerHTML=Object.entries(ACCENTS).map(([k,[l,c]])=>`<button type="button" data-ui="accent" data-v="${k}" ${pr(k,ui.accent)}><span class="dot" style="background:${c}"></span>${l}</button>`).join('');
  $('#uMode').innerHTML=MODES.map(([k,l])=>`<button type="button" data-ui="mode" data-v="${k}" ${pr(k,ui.mode)}>${l}</button>`).join('');
  $('#uSize').innerHTML=SIZES.map(([k,l])=>`<button type="button" data-ui="size" data-v="${k}" ${pr(k,ui.size)}>${l}</button>`).join('');
  $('#uLay').innerHTML=LAYS.map(([k,l])=>`<button type="button" data-ui="lay" data-v="${k}" ${pr(k,ui.lay)}>${l}</button>`).join('');
  $('#uOrigin').checked=ui.origin;$('#uDay').checked=ui.day;$('#uAnim').checked=ui.anim;
}
$('#sPerso').addEventListener('click',e=>{
  const b=e.target.closest('[data-ui]');
  if(b){const k=b.dataset.ui;ui[k]=k==='size'?+b.dataset.v:b.dataset.v;saveUI();applyUI();renderPerso();return}
  if(e.target.id==='uReset'){ui={...UI0,home:ui.home,order:ui.order,sort:ui.sort};saveUI();applyUI();renderPerso();applyHome();toast('Affichage d\'origine rétabli.');return}
  if(e.target.id==='uHome'){closeAll();window.scrollTo({top:0});startReorder();return}
});
$('#sPerso').addEventListener('change',e=>{
  const m={uOrigin:'origin',uDay:'day',uAnim:'anim'}[e.target.id];if(!m)return;
  ui[m]=e.target.checked;saveUI();applyUI();if(m==='day'&&ui.day)renderDay();
});

/* ---------- ordre des plantes ---------- */
function sorter(){
  if(ui.sort==='nom')return (a,b)=>dname(a[0]).localeCompare(dname(b[0]),'fr');
  if(ui.sort==='perso'){const pos=id=>{const i=ui.order.indexOf(id);return i<0?1e6:i};return (a,b)=>pos(a[0].id)-pos(b[0].id)||a[1].waterIn-b[1].waterIn}
  return (a,b)=>a[1].waterIn-b[1].waterIn;
}

/* ---------- glisser-déposer après un appui long (accueil et plantes) ---------- */
let dragOn=false,renderLater=false;
function sortable(box,sel,o){
  let t=null,st=null,d=null,eatClick=false,auto=null,lastY=0;
  const kids=()=>[...box.querySelectorAll(sel)].filter(x=>x.parentElement===box);
  const items=()=>kids().filter(x=>!x.classList.contains('hidden'));
  let before='';
  const place=(x,y)=>{d.el.style.transform='';const r=d.el.getBoundingClientRect();d.el.style.transform=`translate(${o.axisY?0:x-d.gx-r.left}px,${y-d.gy-r.top}px)`};
  function begin(){
    t=null;const el=st.el;if(o.onStart)o.onStart(el);
    const r=el.getBoundingClientRect();
    d={el,gx:Math.min(Math.max(st.x-r.left,0),r.width),gy:Math.min(Math.max(st.y-r.top,0),r.height),id:st.id};
    before=kids().map(x=>x.getAttribute(o.key)).join('|');
    dragOn=true;eatClick=true;el.classList.add('dragging');try{navigator.vibrate&&navigator.vibrate(25)}catch{}
    place(st.x,st.y);lastY=st.y;
    auto=setInterval(()=>{const h=innerHeight,z=lastY<90?-12:lastY>h-160?12:0;if(z){const sc=document.querySelector('.ov.on .sheet');(sc||window).scrollBy(0,z)}},16);
  }
  function move(e){
    if(!st||e.pointerId!==st.id)return;
    if(!d){if(Math.hypot(e.clientX-st.x,e.clientY-st.y)>10){clearTimeout(t);t=null;st=null}return}
    e.preventDefault();lastY=e.clientY;
    const over=items().find(x=>{if(x===d.el)return false;const r=x.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom});
    if(over){const all=items();box.insertBefore(d.el,all.indexOf(over)>all.indexOf(d.el)?over.nextSibling:over)}
    place(e.clientX,e.clientY);
  }
  function end(e){
    if(!st||(e&&e.pointerId!==st.id))return;
    clearTimeout(t);t=null;st=null;if(!d)return;
    clearInterval(auto);d.el.classList.remove('dragging');d.el.style.transform='';
    const order=kids().map(x=>x.getAttribute(o.key));d=null;dragOn=false;
    if(order.join('|')!==before)o.onDrop(order);setTimeout(()=>{eatClick=false},350);
    if(renderLater){renderLater=false;render()}
  }
  box.addEventListener('pointerdown',e=>{
    if(e.button>0||st)return;
    const el=e.target.closest(sel);if(!el||el.parentElement!==box)return;
    if(e.target.closest('input,select,textarea,a,.x,[data-mv]'))return;
    if(o.handle&&!o.handle(e,el))return;
    st={el,x:e.clientX,y:e.clientY,id:e.pointerId};eatClick=false;
    if(o.now&&o.now())begin();else t=setTimeout(begin,o.delay||450);
  });
  addEventListener('pointermove',move,{passive:false});
  addEventListener('pointerup',end);addEventListener('pointercancel',e=>{if(st&&!d)end(e)});
  addEventListener('touchmove',e=>{if(d)e.preventDefault()},{passive:false});
  box.addEventListener('click',e=>{if(eatClick){e.stopPropagation();e.preventDefault();eatClick=false}},true);
  box.addEventListener('contextmenu',e=>{if(e.target.closest(sel))e.preventDefault()});
  box.addEventListener('dragstart',e=>{if(e.target.closest(sel))e.preventDefault()});
}
/* Accueil : appui long sur un titre de bloc, puis déplacement */
const HOME=$('#home');
function applyHome(){
  const DEF=['day','season','todo','plants'],order=[...ui.home];
  DEF.forEach((k,i)=>{if(!order.includes(k)){const prev=DEF.slice(0,i).reverse().find(x=>order.includes(x));order.splice(prev?order.indexOf(prev)+1:0,0,k)}});
  for(const k of order){const s=HOME.querySelector(`[data-sec="${k}"]`);if(s)HOME.appendChild(s)}
}
function startReorder(){if(HOME.classList.contains('reorder'))return;HOME.classList.add('reorder');$('#reBar').classList.remove('hidden')}
function stopReorder(){HOME.classList.remove('reorder');$('#reBar').classList.add('hidden');toast('Ordre de l\'accueil enregistré.')}
const saveHome=order=>{ui.home=order;saveUI()};
sortable(HOME,'section[data-sec]',{key:'data-sec',axisY:true,
  handle:(e,el)=>HOME.classList.contains('reorder')||!!e.target.closest('h2,.toolbar,.rbar'),
  now:()=>HOME.classList.contains('reorder'),
  onStart:()=>startReorder(),onDrop:saveHome});
HOME.addEventListener('click',e=>{const b=e.target.closest('[data-mv]');if(!b)return;
  const sec=b.closest('section'),all=[...HOME.querySelectorAll('section[data-sec]')].filter(x=>!x.classList.contains('hidden')),i=all.indexOf(sec),j=i+(+b.dataset.mv);
  if(j<0||j>=all.length)return;HOME.insertBefore(sec,+b.dataset.mv>0?all[j].nextSibling:all[j]);saveHome([...HOME.querySelectorAll('section[data-sec]')].map(x=>x.dataset.sec))});
$('#reDone').addEventListener('click',stopReorder);
/* Plantes : appui long sur une carte, puis déplacement : l'ordre devient « Mon ordre » */
sortable($('#grid'),'.card',{key:'data-open',onDrop:order=>{
  const rest=ui.order.filter(id=>!order.includes(id));ui.order=[...order,...rest];
  const was=ui.sort;ui.sort='perso';saveUI();$('#sortF').value='perso';
  if(was!=='perso')toast('Ordre personnalisé enregistré (tri « Mon ordre »).');render()}});
$('#sortF').value=ui.sort;
$('#sortF').addEventListener('change',e=>{ui.sort=e.target.value;saveUI();render()});
applyUI();applyHome();

/* ---------- photo principale choisie ---------- */
let pmPlant=null;
async function setMain(p,photoId){
  try{await col('plants').doc(p.id).update({photoId,photoPinned:true});toast('Photo principale choisie : elle restera affichée.')}catch{toast('Échec, réessayez.')}
}
function openMain(id){
  pmPlant=plants.find(p=>p.id===id);if(!pmPlant)return;
  $('#pmTitle').textContent='Photo principale · '+dname(pmPlant);
  const ids=plantPhotoIds(pmPlant);
  $('#pmGrid').innerHTML=ids.length?ids.map(i=>`<button type="button" data-pm="${esc(i)}" aria-pressed="${i===pmPlant.photoId}" aria-label="Choisir cette photo">${pimg(i,'Photo de la plante')}</button>`).join(''):'<div class="empty">Aucune photo pour l\'instant : prenez-en une.</div>';
  $('#pmAuto').classList.toggle('hidden',!pmPlant.photoPinned);
  show('#ovMain');hydrate($('#pmGrid'));
}
const backToPlant=id=>{$('#ovMain').classList.remove('on');openId=id;renderPlant()};
$('#pmGrid').addEventListener('click',async e=>{const b=e.target.closest('[data-pm]');if(!b||!pmPlant)return;const id=pmPlant.id;await setMain(pmPlant,b.dataset.pm);backToPlant(id)});
$('#pmFile').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!pmPlant||!fs)return;
  try{const d=await shrink(f),id=await savePhoto(d,pmPlant.id);await col('logs').add({plantId:pmPlant.id,type:'galerie',at:Date.now(),byName:who(),photoId:id,note:'Photo principale'});await setMain(pmPlant,id);backToPlant(pmPlant.id)}catch{toast('Échec de l\'envoi, réessayez.')}
});
$('#pmAuto').addEventListener('click',async()=>{
  if(!pmPlant)return;const l=logs.filter(x=>x.plantId===pmPlant.id&&x.type==='photo'&&x.photoId).sort((a,b)=>b.at-a.at)[0];
  try{await col('plants').doc(pmPlant.id).update({photoPinned:false,photoId:l?l.photoId:pmPlant.photoId});toast('La photo principale suivra la dernière photo du mois.');backToPlant(pmPlant.id)}catch{toast('Échec, réessayez.')}
});

/* ---------- découvertes et actualités ---------- */
const DCAT=DISCOVER.CAT,DALL=DISCOVER.D;
const dayN=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000);
function seeded(arr,seed){const a=arr.slice();let s=seed%2147483647||1;for(let i=a.length-1;i>0;i--){s=s*16807%2147483647;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const dItems=()=>{const m=new Date().getMonth()+1;return DALL.filter(d=>d[0]!=='mois'||d[3]===m)};
function dCard(d,extra=''){const c=DCAT[d[0]];return `<article class="dcard" style="--c:${c[1]};--c2:${c[1]}66;--c3:${c[1]}38"><span class="dk">${c[2]} ${esc(c[0])}</span><h3>${esc(d[1])}</h3><p>${esc(d[2])}</p>${extra}</article>`}
let dayOff=0;
function renderDay(){
  const pool=seeded(DALL.filter(d=>d[0]!=='mois'),20261213);
  const d=pool[(dayN()+dayOff)%pool.length];
  $('#dayCard').innerHTML=dCard(d,`<div class="row"><button class="ghost" type="button" id="dayNext">Une autre !</button><button class="ghost" type="button" id="dayMore">Toutes les découvertes</button></div>`);
  $('#dayS').classList.toggle('hidden',ui.day===false);
}
$('#dayCard').addEventListener('click',e=>{if(e.target.id==='dayNext'){dayOff++;renderDay()}else if(e.target.id==='dayMore')openDisc('tout')});
let xCat='tout';
function openDisc(cat){xCat=cat;renderDisc();show('#ovDisc');$('#ovDisc .sbody').scrollTop=0}
function renderDisc(){
  const cats=[['tout','Tout','#2b6e45','🌿'],...Object.entries(DCAT).map(([k,v])=>[k,v[0],v[1],v[2]])];
  $('#xChips').innerHTML=cats.map(([k,l,c,e])=>`<button type="button" data-cat="${k}" style="--c:${c};--c3:${c}2e" aria-pressed="${xCat===k}">${e} ${esc(l)}</button>`).join('');
  const list=xCat==='tout'?seeded(dItems(),dayN()):dItems().filter(d=>d[0]===xCat);
  const m=xCat==='tout'?DALL.find(d=>d[0]==='mois'&&d[3]===new Date().getMonth()+1):null;
  $('#xList').innerHTML=(m?dCard(m):'')+list.filter(d=>d!==m).map(d=>dCard(d)).join('')+`<div class="note">${dItems().length} découvertes dans l'app, présentées dans un ordre différent chaque jour.</div>`;
}
$('#xChips').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;xCat=b.dataset.cat;renderDisc();$('#ovDisc .sbody').scrollTop=0});
$('#discBtn').addEventListener('click',()=>{closeAll();openDisc('tout')});
$('#newsBtn').addEventListener('click',()=>{closeAll();show('#ovNews');$('#ovNews .sheet').scrollTop=0;renderNews()});

const FEEDS=[
  ['https://news.google.com/rss/search?q=plantes+d%27int%C3%A9rieur+OR+botanique+OR+jardinage&hl=fr&gl=FR&ceid=FR:fr','',false],
  ['https://www.jardiner-malin.fr/feed','Jardiner Malin',false],
  ['https://www.sciencesetavenir.fr/nature-environnement/rss.xml','Sciences et Avenir',true]
];
const PLANT_RE=/plante|arbre|fleur|botani|forêt|foret|végét|veget|graine|jardin|feuille|champignon|semence|orchid|cactus|pollinis/i;
const pendingFeed={};
window.__feedDone=(id,json)=>{const cb=pendingFeed[id];delete pendingFeed[id];if(cb)cb(JSON.parse(json))};
function fetchFeed(url){return new Promise(ok=>{
  if(!NATIVE||!Android.fetchFeed)return ok('');
  const id='f'+Date.now()+Math.random().toString(36).slice(2,6);
  pendingFeed[id]=r=>ok(r.status===200?r.body:'');
  Android.fetchFeed(id,url);
  setTimeout(()=>{if(pendingFeed[id]){delete pendingFeed[id];ok('')}},30000);
})}
function parseFeed(xml,src,filter){
  if(!xml)return [];
  const doc=new DOMParser().parseFromString(xml,'text/xml');
  return [...doc.querySelectorAll('item')].map(it=>{
    const g=t=>(it.getElementsByTagName(t)[0]?.textContent||'').trim();
    let title=g('title'),source=g('source')||src;
    if(source&&title.endsWith(' - '+source))title=title.slice(0,-(source.length+3));
    const desc=g('description').replace(/<[^>]*>/g,' ');
    return {title,link:g('link'),at:Date.parse(g('pubDate'))||0,source,txt:desc};
  }).filter(n=>n.title&&/^https:\/\//.test(n.link)&&(!filter||PLANT_RE.test(n.title+' '+n.txt)));
}
let newsLoading=false;
async function loadNews(force){
  try{const c=JSON.parse(localStorage.getItem('news')||'null');if(!force&&c&&Date.now()-c.at<3*3600e3&&c.items.length)return c.items}catch{}
  const res=await Promise.all(FEEDS.map(([u,s,f])=>fetchFeed(u).then(x=>parseFeed(x,s,f)).catch(()=>[])));
  const seen=new Set(),items=[];
  for(const n of res.flat().sort((a,b)=>b.at-a.at)){const k=n.title.toLowerCase().slice(0,60);if(seen.has(k))continue;seen.add(k);items.push(n);if(items.length>=60)break}
  if(items.length)try{localStorage.setItem('news',JSON.stringify({at:Date.now(),items}))}catch{}
  return items;
}
async function renderNews(force){
  if(newsLoading)return;newsLoading=true;
  $('#nList').innerHTML='<div class="empty"><span class="spin"></span>Chargement des actualités…</div>';
  const items=await loadNews(force);newsLoading=false;
  const head=`<div class="row" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div class="note">Sources : Google Actualités, Jardiner Malin, Sciences et Avenir.</div><button class="ghost" type="button" id="newsRe">Actualiser</button></div>`;
  $('#nList').innerHTML=head+(items.length?items.map(n=>`<a class="news" href="${esc(n.link)}" target="_blank" rel="noopener"><b>${esc(n.title)}</b><small>${esc(n.source||'')}${n.at?' · '+fmt(n.at):''}</small></a>`).join(''):`<div class="empty">${NATIVE?'Impossible de charger les actualités. Vérifiez la connexion internet puis touchez Actualiser.':'Les actualités ne s\'affichent que dans l\'app Android.'}</div>`);
}
$('#nList').addEventListener('click',e=>{if(e.target.id==='newsRe')renderNews(true)});
renderDay();

/* ---------- la saison sur l'accueil ---------- */
function renderSeason(){
  const S=SEASON.get(),box=$('#seasonS');box.classList.toggle('hidden',!S.on);if(!S.on)return;
  const sn=SEASON.current(),[nom,emo]=SEASON.NAMES[sn];
  $('#seasonT').textContent=`${emo} ${nom}`;
  const adj=plants.filter(p=>every(p)!==(+p.waterEvery||7));
  const more=adj.filter(p=>every(p)>(+p.waterEvery||7)).length,less=adj.length-more;
  const wl=SEASON.weatherLine();
  $('#seasonCard').innerHTML=`<div class="scard s-${sn}"><ul>${SEASON.general().map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    ${plants.length?`<div class="sadj">${ic('drop')}<span>${!adj.length?'Arrosages normaux en cette saison.':more?`${more} plante${more>1?'s':''} à arroser moins souvent`+(less?`, ${less} plus souvent`:'')+' en ce moment.':`${less} plante${less>1?'s':''} à arroser plus souvent en ce moment.`}</span></div>`:''}
    ${wl?`<div class="sadj">🌡️<span>${esc(wl)}</span></div>`:S.meteo?'':`<button class="mini" type="button" id="seasonMeteo">Ajuster aussi selon la météo locale</button>`}
    <div class="note">Les conseils de chaque plante sont dans sa fiche, onglet Entretien.${S.force?' Saison choisie à la main dans les Réglages.':''}</div></div>`;
}
$('#seasonCard').addEventListener('click',e=>{if(e.target.id==='seasonMeteo'){openSettings();setTimeout(()=>$('#sSeason')?.scrollIntoView({block:'start'}),200)}});
renderSeason();
/* ---------- réglages : saisons, météo, base Perenual (propres à ce téléphone) ---------- */
function renderSeasonSet(){
  const S=SEASON.get(),pr=(v,cur)=>`aria-pressed="${String(v)===String(cur)}"`;
  $('#zOn').checked=S.on;$('#zMeteo').checked=S.meteo;$('#zKey').value=S.pkey||'';
  $('#zHemi').innerHTML=[['N','Nord'],['S','Sud']].map(([k,l])=>`<button type="button" data-z="hemi" data-v="${k}" ${pr(k,S.hemi)}>${l}</button>`).join('');
  $('#zForce').innerHTML=[['','Auto'],['printemps','Printemps'],['ete','Été'],['automne','Automne'],['hiver','Hiver']].map(([k,l])=>`<button type="button" data-z="force" data-v="${k}" ${pr(k,S.force)}>${l}</button>`).join('');
  const [n,e]=SEASON.NAMES[SEASON.current()];
  $('#zNow').textContent=S.on?`Saison utilisée : ${e} ${n}${S.force?' (choisie à la main)':' (selon la date)'}.`:'Saisons désactivées : arrosage identique toute l\'année.';
  $('#zCityBox').classList.toggle('hidden',!S.meteo);
  $('#zCityNow').textContent=S.city?`Ville choisie : ${S.city.name}.`+(SEASON.weatherLine()?' '+SEASON.weatherLine():''):'Aucune ville choisie.';
}
const seasonChanged=()=>{renderSeasonSet();render();renderSeason()};
$('#sSeason').addEventListener('click',async e=>{
  const b=e.target.closest('[data-z]');
  if(b){SEASON.set({[b.dataset.z]:b.dataset.v});seasonChanged();return}
  const c=e.target.closest('[data-city]');
  if(c){const r=zFound[+c.dataset.city];SEASON.set({city:r});$('#zRes').innerHTML='';toast('Ville enregistrée.');
    try{await SEASON.refreshWeather(true)}catch{toast('Météo injoignable pour l\'instant.')}seasonChanged();return}
  if(e.target.id==='zFind'){
    const q=$('#zCity').value.trim();if(!q)return toast('Tapez le nom de votre ville.');
    $('#zRes').innerHTML='<span class="spin"></span>';
    try{zFound=await SEASON.findCity(q);$('#zRes').innerHTML=zFound.length?zFound.map((r,i)=>`<button type="button" class="ghost" data-city="${i}">${esc(r.name)}</button>`).join(''):'<div class="note">Ville introuvable.</div>'}
    catch{$('#zRes').innerHTML='<div class="note">Recherche impossible : vérifiez la connexion Internet.</div>'}
  }
});
let zFound=[];
$('#sSeason').addEventListener('change',async e=>{
  if(e.target.id==='zOn')SEASON.set({on:e.target.checked});
  if(e.target.id==='zMeteo'){SEASON.set({meteo:e.target.checked});if(e.target.checked)SEASON.refreshWeather().then(seasonChanged).catch(()=>{})}
  if(e.target.id==='zKey')SEASON.set({pkey:e.target.value.trim()});
  seasonChanged();
});
$('#zCity').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#zFind').click()}});
SEASON.refreshWeather().then(w=>{if(w){render();renderSeason()}}).catch(()=>{});

$('#homeBtn').addEventListener('click',()=>{closeAll();window.scrollTo({top:0,behavior:'smooth'})});
$('#setBtn').addEventListener('click',openSettings);
$('#grid').addEventListener('click',e=>{const c=e.target.closest('[data-open]');if(!c)return;openId=c.dataset.open;tab='suivi';editLog=null;nickEdit=false;show('#ovPlant');renderPlant()});
$('#todo').addEventListener('click',e=>{const b=e.target.closest('[data-task]');if(b)quick(b.dataset.id,b.dataset.task)});
$('#q').addEventListener('input',render);$('#roomF').addEventListener('change',render);

/* ---------- premiers réglages : rejoindre ou créer un foyer, pas à pas ---------- */
const FBC='https://console.firebase.google.com';
const RULES=`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}`;
function welcome(view='start'){
  const T=$('#todo'),name=`<label>Votre prénom (facultatif)<input type="text" id="wName" placeholder="ex. Sirk" value="${esc(cfg.name||'')}"></label>`;
  if(view==='start')T.innerHTML=`<div class="box join welcome wiz"><h3>Bienvenue dans Nos plantes 🌿</h3>
    <div>Quelqu'un chez vous utilise déjà l'app ? Scannez son QR code : il est dans ses Réglages.</div>
    <button class="primary big" type="button" id="wScan">Scanner le QR code</button>
    <button class="ghost" type="button" data-w="code">J'ai reçu un code par message</button>
    <hr style="border:0;border-top:1px solid var(--line);width:100%">
    <div>Personne n'utilise encore l'app chez vous ?</div>
    <button class="dark" type="button" data-w="create">Créer notre foyer</button></div>`;
  else if(view==='code')T.innerHTML=`<div class="box join wiz"><h3>Rejoindre avec un code</h3>
    <label>Collez le code ou tout le message reçu<textarea id="wCode" rows="3" spellcheck="false" autocapitalize="off" placeholder="NP1.…"></textarea></label>${name}
    <button class="primary big" type="button" id="wJoin">Rejoindre le foyer</button><button class="ghost" type="button" data-w="start">Retour</button></div>`;
  else T.innerHTML=`<div class="box invite wiz"><h3>Créer notre foyer</h3>
    <div>Le foyer est gratuit et privé : il est hébergé sur votre propre compte Google (Firebase). Comptez 5 minutes, une seule fois. Les liens s'ouvrent dans le navigateur ; revenez ensuite ici.</div>
    <ol>
      <li><b>Créez un projet</b> : <a href="${FBC}/" target="_blank" rel="noopener">ouvrir la console Firebase</a>, puis « Créer un projet ». Nommez-le par exemple « nos-plantes ». Google Analytics n'est pas utile.</li>
      <li><b>Activez la connexion anonyme</b> : <a href="${FBC}/project/_/authentication/providers" target="_blank" rel="noopener">ouvrir Authentication</a> → « Commencer » → « Anonyme » → Activer → Enregistrer.</li>
      <li><b>Créez la base de données</b> : <a href="${FBC}/project/_/firestore" target="_blank" rel="noopener">ouvrir Firestore</a> → « Créer une base de données » → emplacement en Europe → mode production. Puis onglet « Règles » : remplacez tout par le texte ci-dessous et « Publier ».
        <code class="blk" id="wRules">${esc(RULES)}</code><button class="mini" type="button" id="wCopyR">Copier les règles</button></li>
      <li><b>Copiez l'identifiant et la clé</b> : <a href="${FBC}/project/_/settings/general" target="_blank" rel="noopener">ouvrir les paramètres du projet</a>, onglet Général. Copiez « ID du projet » et « Clé API Web » (si elle n'apparaît pas, ajoutez d'abord une application Web avec le bouton &lt;/&gt;).
        <label>ID du projet<input type="text" id="wPid" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="ex. nos-plantes-1a2b3"></label>
        <label>Clé API Web<input type="text" id="wApi" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="commence par AIza…"></label></li>
      <li><b>Facultatif, reconnaissance des plantes en photo</b> : <a href="https://my.plantnet.org/" target="_blank" rel="noopener">créer un compte Pl@ntNet</a> (gratuit), puis dans « Settings », copiez la clé « API key ».
        <label>Clé Pl@ntNet<input type="text" id="wKey" autocomplete="off" spellcheck="false" autocapitalize="off"></label></li>
    </ol>${name}
    <div id="wMsg" role="status"></div>
    <button class="primary big" type="button" id="wTest">Vérifier et créer le foyer</button><button class="ghost" type="button" data-w="start">Retour</button></div>`;
  if(view==='create'){const d=load('wiz')||{};if(d.pid)$('#wPid').value=d.pid;if(d.api)$('#wApi').value=d.api;if(d.key)$('#wKey').value=d.key}
}
async function testFirebase(fb){
  const app=firebase.initializeApp(fb,'test'+Date.now());
  await Promise.race([firebase.auth(app).signInAnonymously(),new Promise((_,ko)=>setTimeout(()=>ko({code:'delai'}),20000))]);
  await Promise.race([firebase.firestore(app).collection('plants').limit(1).get(),new Promise((_,ko)=>setTimeout(()=>ko({code:'delai-base'}),20000))]);
}
const fbError=c=>/configuration-not-found|admin-restricted|operation-not-allowed/.test(c)?'La connexion « Anonyme » n\'est pas activée (étape 2).'
  :/api-key|invalid-api/.test(c)?'La clé API Web est refusée : recopiez-la (étape 4).'
  :/permission/.test(c)?'La base refuse l\'accès : vérifiez que les règles sont publiées (étape 3).'
  :/delai-base|unavailable|failed-precondition|not-found/.test(c)?'La base Firestore est introuvable : créez-la (étape 3), puis réessayez.'
  :/network|delai/.test(c)?'Pas de réponse : vérifiez la connexion Internet.'
  :/project/.test(c)?'Projet introuvable : recopiez l\'ID du projet (étape 4).':'Connexion impossible ('+c+').';
$('#todo').addEventListener('click',async e=>{
  const w=e.target.closest('[data-w]');if(w){welcome(w.dataset.w);window.scrollTo({top:0});return}
  if(e.target.id==='wScan')return scanCode();
  if(e.target.id==='wJoin'){const o=findCode($('#wCode').value);if(!o)return toast('Code introuvable. Il commence par NP1 : collez tout le message reçu.');joinHouse(o);return}
  if(e.target.id==='wCopyR'){try{await navigator.clipboard.writeText(RULES);toast('Règles copiées.')}catch{toast('Appuyez longuement sur le texte pour le copier.')}return}
  if(e.target.id==='wTest'){
    const clean=v=>v.replace(/[\s"'`,;]/g,'');
    const pid=clean($('#wPid').value).toLowerCase(),api=clean($('#wApi').value),key=clean($('#wKey').value),msg=$('#wMsg');
    save('wiz',{pid,api,key});
    if(!pid)return msg.innerHTML='<span class="ko">Collez l\'ID du projet (étape 4).</span>';
    if(!/^AIza[\w-]{20,}$/.test(api))return msg.innerHTML='<span class="ko">La clé API Web commence par AIza (étape 4).</span>';
    const fb={apiKey:api,projectId:pid,authDomain:pid+'.firebaseapp.com'};
    e.target.disabled=true;msg.innerHTML='<span class="spin"></span> Vérification…';
    try{await testFirebase(fb)}catch(err){e.target.disabled=false;msg.innerHTML=`<span class="ko">${esc(fbError(String(err.code||err.message||'')))}</span>`;return}
    msg.innerHTML='<span class="ok">Tout fonctionne ! Création du foyer…</span>';
    cfg={firebase:fb,key,name:($('#wName').value||'').trim(),house:''};save('cfg',cfg);localStorage.removeItem('wiz');
    setTimeout(()=>location.reload(),900);
  }
});

/* ---------- démarrage ---------- */
(async()=>{
  if(NATIVE&&Android.takeLink){const l=Android.takeLink();if(l){const o=findCode(decodeURIComponent(l));if(o&&(!cfg.firebase||o.f.projectId!==cfg.firebase.projectId||o.f.apiKey!==cfg.firebase.apiKey||(o.h||'')!==(cfg.house||''))){joinHouse(o);return}}}
  if(!cfg.firebase){
    welcome();$('#grid').innerHTML='';return;
  }
  $('#todo').innerHTML='<div class="empty"><span class="spin"></span>Connexion au foyer…</div>';
  try{
    if(!firebase.apps.length)firebase.initializeApp(cfg.firebase);
    await Promise.race([firebase.auth().signInAnonymously(),new Promise((_,ko)=>setTimeout(()=>ko({code:'delai'}),20000))]);
    fs=firebase.firestore();
    try{await fs.enablePersistence({synchronizeTabs:false})}catch{}
    connErr='';
  }catch(err){
    const c=String(err.code||err.message||'');
    connErr=/configuration-not-found|admin-restricted|operation-not-allowed/.test(c)?'La connexion « Anonyme » n\'est pas activée dans Firebase. Allez dans Authentication → Méthode de connexion → Anonyme → Activer, puis touchez Réessayer.'
      :/api-key|invalid-api/.test(c)?'La clé API Web Firebase est refusée. Vérifiez-la dans les Réglages (elle commence par AIza).'
      :/network|delai/.test(c)?'Impossible de joindre Firebase. Vérifiez la connexion Internet, puis touchez Réessayer.'
      :/project|not-found/.test(c)?'Projet Firebase introuvable. Vérifiez l\'identifiant du projet dans les Réglages.'
      :'Connexion à Firebase impossible.';
    $('#todo').innerHTML=`<div class="empty cta"><b>${esc(connErr)}</b><span class="note">Code technique : ${esc(c)}</span><button class="dark" id="retry">Réessayer</button></div>`;
    $('#retry').addEventListener('click',()=>location.reload());
    return;
  }
  const timer=setTimeout(()=>{if(!loaded)$('#todo').innerHTML='<div class="empty">Les données mettent du temps à arriver. Vérifiez la connexion Internet.</div>'},10000);
  let gotP=false,gotL=false;
  const ready=()=>{if(gotP&&gotL){loaded=true;clearTimeout(timer);render()}};
  const fail=err=>{clearTimeout(timer);$('#todo').innerHTML=`<div class="empty">Accès refusé à la base (${esc(err.code||'')}). Vérifiez les règles Firestore.</div>`};
  col('plants').onSnapshot(s=>{plants=s.docs.map(d=>({id:d.id,...d.data()}));gotP=true;ready()},fail);
  col('logs').orderBy('at','desc').limit(1500).onSnapshot(s=>{logs=s.docs.map(d=>({id:d.id,...d.data()}));gotL=true;ready()},fail);
})();
}
