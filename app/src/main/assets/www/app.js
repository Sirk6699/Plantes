{
const LEAF='<div class="ph"><svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M50 92c-2-22 2-42 18-60 12-13 24-18 28-26-18 2-40 6-54 22-16 20-10 42 8 64z"/><path fill="currentColor" opacity=".55" d="M47 92C38 72 20 60 4 62c4 14 20 26 43 30z"/></svg></div>';
const IC={
  drop:'<path d="M12 3s-6 6.5-6 11a6 6 0 0 0 12 0c0-4.5-6-11-6-11z"/>',
  cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/>',
  sprout:'<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 10c0-3 2.5-5 6-5 0 3.5-2.5 5-6 5z"/>',
  pot:'<path d="M4 7h16v3H4zM5.5 10h13l-1.8 10H7.3z"/>'
};
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const DAY=864e5,TYPES={arrosage:'Arrosage',engrais:'Engrais',rempotage:'Rempotage',photo:'Photo du mois',note:'Note'};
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
function decodeCode(t){try{const o=JSON.parse(decodeURIComponent(escape(atob(String(t).trim()))));return o&&o.f&&o.f.apiKey?o:null}catch{return null}}

/* ---------- utilitaires ---------- */
const toast=(m,ms=3400)=>{const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',ms)};
const startOfDay=ms=>{const d=new Date(ms);d.setHours(0,0,0,0);return d.getTime()};
const days=ms=>ms?Math.floor((startOfDay(Date.now())-startOfDay(ms))/DAY):null;
const fmt=ms=>new Date(ms).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:new Date(ms).getFullYear()!==new Date().getFullYear()?'numeric':undefined});
const ago=ms=>{const d=days(ms);return d===null?'jamais':d===0?"aujourd'hui":d===1?'hier':'il y a '+d+' jours'};
const winter=()=>{const m=new Date().getMonth();return m>=10||m<=1};
const pimg=(id,alt='')=>id?`<img data-photo="${esc(id)}" alt="${esc(alt)}">`:LEAF;

function status(p){
  const w=+p.waterEvery||7,f=+p.fertEvery||30;
  const sinceW=p.lastWatered?days(p.lastWatered):null;
  const waterIn=sinceW===null?0:w-sinceW;
  const sinceP=p.lastPhoto?days(p.lastPhoto):null;
  const photoDue=sinceP===null||sinceP>=30;
  const sinceF=p.lastFertilized?days(p.lastFertilized):null;
  const fertDue=!winter()&&sinceF!==null&&sinceF>=f;
  return {w,waterIn,sinceW,photoDue,sinceP,fertDue};
}

async function hydrate(root=document){
  for(const im of root.querySelectorAll('img[data-photo]:not([src])')){
    const id=im.dataset.photo;
    const c=photoCache[id];
    if(typeof c==='string'){if(c)im.src=c;continue}
    if(c||!fs)continue; // chargement déjà en cours
    photoCache[id]=fs.collection('photos').doc(id).get().then(s=>s.exists?s.data().data:'').catch(()=>'').then(v=>{
      photoCache[id]=v;
      if(v)document.querySelectorAll(`img[data-photo="${CSS.escape(id)}"]`).forEach(i=>{if(!i.getAttribute('src'))i.src=v});
    });
  }
}

/* ---------- rendu ---------- */
function render(){
  if(!loaded)return;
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
  photos.forEach(([p,s])=>tasks.push({p,kind:'photo',txt:s.sinceP===null?'Première photo du mois':`Photo du mois : dernière ${ago(p.lastPhoto)}`,btn:'Photo',i:'cam',c:'ph'}));
  $('#todo').innerHTML=!plants.length?`<div class="empty cta"><label class="big" for="quickFile" aria-label="Ajouter une plante">${ic('cam')}</label><b>Ajoutez votre première plante</b><span>Prenez-la en photo : l'app reconnaît l'espèce toute seule.</span></div>`
    :!tasks.length?'<div class="empty">Rien à faire aujourd\'hui. Toutes les plantes sont à jour.</div>'
    :tasks.map(t=>`<div class="task${t.late?' late':''}">${t.p.photoId?pimg(t.p.photoId):'<div style="width:64px;height:64px;border-radius:16px;background:var(--mist)">'+LEAF+'</div>'}
      <div><b>${esc(t.p.name)}</b><div class="what">${esc(t.txt)}${t.p.room?' · '+esc(t.p.room):''}</div></div>
      <button class="ib ${t.c}" data-task="${t.kind}" data-id="${esc(t.p.id)}">${ic(t.i)}${t.btn}</button></div>`).join('');
  const q=$('#q').value.trim().toLowerCase(),room=rf.value;
  const list=st.filter(([p])=>(!room||p.room===room)&&(!q||(p.name+' '+(p.species||'')+' '+(p.room||'')).toLowerCase().includes(q))).sort((a,b)=>a[1].waterIn-b[1].waterIn);
  $('#grid').innerHTML=list.map(([p,s])=>{
    const pct=Math.max(0,Math.min(100,s.sinceW===null?0:(s.waterIn/s.w)*100));
    return `<button class="card" data-open="${esc(p.id)}"><div class="pic">${pimg(p.photoId,p.name)}${s.photoDue?'<span class="badge">Photo du mois</span>':''}<span class="chip${s.waterIn<=0?' due':''}">${ic('drop')}${s.sinceW===null||s.waterIn<=0?'À arroser':s.waterIn+' j'}</span></div>
    <div class="body"><h3>${esc(p.name)}</h3><div class="sp">${esc(p.species||'Espèce inconnue')}${p.room?' · <span style="font-style:normal">'+esc(p.room)+'</span>':''}</div>
    <div class="meter${s.waterIn<=0?' due':''}"><i style="width:${pct}%"></i></div>
    <div class="mtxt">Tous les ${s.w} jours</div></div></button>`}).join('')
    ||(plants.length?'<div class="empty">Aucune plante ne correspond.</div>':'');
  hydrate();
  if(openId)renderPlant();
  if(NATIVE)try{Android.saveSchedule(JSON.stringify(plants.map(p=>({name:p.name,lastWatered:p.lastWatered||0,waterEvery:+p.waterEvery||7,lastPhoto:p.lastPhoto||0}))))}catch{}
}

function careOf(p){return p.care&&p.care.lumiere?p.care:CARE.find(p.species,p.family)||CARE.generic}

function renderPlant(){
  const p=plants.find(x=>x.id===openId);
  if(!p){closeAll();return}
  const s=status(p),pl=logs.filter(l=>l.plantId===p.id).sort((a,b)=>b.at-a.at),c=careOf(p);
  $('#pName').textContent=p.name;
  const lastCheck=pl.find(l=>l.type==='photo'&&l.analysis);
  const tabsHtml=[['suivi','Suivi'],['entretien','Entretien'],['astuces','Astuces'],['photos','Photos']].map(([t,l])=>`<button role="tab" aria-selected="${tab===t}" data-tab="${t}">${l}</button>`).join('');
  let inner='';
  if(tab==='suivi'){
    inner=(lastCheck?checkHtml(lastCheck.analysis,lastCheck.at):'')+
    `<div class="hist">${pl.length?pl.slice(0,60).map(l=>`<div class="ev"><div class="dot ${esc(l.type)}">${esc((TYPES[l.type]||'?')[0])}</div><div><b>${esc(TYPES[l.type]||l.type)}</b> <small>${fmt(l.at)}${l.byName?' · par '+esc(l.byName):''}</small>${l.note?'<div>'+esc(l.note)+'</div>':''}</div></div>`).join(''):'<div class="empty">Aucun soin noté pour l\'instant.</div>'}</div>
    <form id="noteF" class="row2" style="align-items:end"><label>Ajouter une note<input type="text" id="noteT" placeholder="ex. Nouvelle feuille, tache jaune…"></label><button class="ghost" type="submit">Ajouter</button></form>`;
  }else if(tab==='entretien'){
    const facts=[['Lumière',c.lumiere],['Arrosage',`Environ tous les ${c.eau||s.w} jours en saison, moins souvent en hiver.`],['Humidité',c.humidite],['Température',c.temperature],['Engrais','Une fois par mois de mars à septembre, rien en hiver.'],['Toxicité',c.toxicite]].filter(f=>f[1]);
    inner=`<div class="facts">${facts.map(([k,v])=>`<div class="fact"><b>${k}</b>${esc(v)}</div>`).join('')}</div>
    ${c===CARE.generic?'<div class="note">Fiche générale : cette espèce n\'est pas encore dans la base de l\'app.</div>':''}
    <form id="editF" class="sbody" style="padding:0"><div class="row2">
      <label>Nom<input type="text" id="eName" value="${esc(p.name)}" required></label>
      <label>Espèce<input type="text" id="eSpecies" value="${esc(p.species||'')}"></label></div>
      <div class="row2"><label>Pièce<input type="text" id="eRoom" list="rooms" value="${esc(p.room||'')}"></label>
      <label>Arroser tous les (jours)<input type="number" id="eWater" min="1" max="90" value="${esc(s.w)}"></label>
      <label>Engrais tous les (jours)<input type="number" id="eFert" min="7" max="365" value="${esc(+p.fertEvery||30)}"></label></div>
      <div class="acts"><button class="dark" type="submit">Enregistrer</button><button class="danger" type="button" id="delP">Supprimer la plante</button></div></form>`;
  }else if(tab==='astuces'){
    const mine=(p.myTips||[]).map((t,i)=>`<li class="mine"><button class="del" data-deltip="${i}" aria-label="Retirer">Retirer</button>${esc(t.text||t)}</li>`).join('');
    inner=`<h3>Astuces pour ${esc(c.nom||p.species||p.name)}</h3><ul class="tips">${c.astuces.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <h3>Signes à surveiller</h3><ul class="tips">${CARE.alertes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <h3>Nos astuces maison</h3>${mine?`<ul class="tips">${mine}</ul>`:'<div class="note">Ce que vous avez appris sur cette plante, pour tout le foyer.</div>'}
    <form id="tipF" class="row2" style="align-items:end"><label>Ajouter une astuce<input type="text" id="tipT" placeholder="ex. Elle aime la douche une fois par mois"></label><button class="ghost" type="submit">Ajouter</button></form>`;
  }else{
    const ph=pl.filter(l=>l.photoId);
    inner=ph.length?`<div class="photos">${ph.map(l=>`<figure>${pimg(l.photoId,'Photo du '+fmt(l.at))}<figcaption>${fmt(l.at)}${l.analysis?.etat?' · '+esc(l.analysis.etat):''}</figcaption></figure>`).join('')}</div>`:'<div class="empty">Aucune photo pour l\'instant.</div>';
  }
  $('#pBody').innerHTML=`<div class="hero"><div class="pic">${pimg(p.photoId,p.name)}</div>
    <div style="display:grid;gap:10px;align-content:start"><div class="sp" style="font-size:17px">${esc(p.species||'Espèce inconnue')}${p.commonName?' · '+esc(p.commonName):''}</div>
    <div>${p.room?esc(p.room)+' · ':''}Arrosée ${ago(p.lastWatered)} · photo ${ago(p.lastPhoto)}</div>
    <div class="meter${s.waterIn<=0?' due':''}"><i style="width:${Math.max(0,Math.min(100,s.sinceW===null?0:s.waterIn/s.w*100))}%"></i></div>
    <div class="mtxt">${s.sinceW===null?'Pas encore arrosée':s.waterIn<=0?'À arroser maintenant':'Prochain arrosage dans '+s.waterIn+' j'}</div>
    </div></div>
    <div class="acts4"><button class="tile w" data-act="arrosage">${ic('drop')}Arrosée</button><button class="tile f" data-act="engrais">${ic('sprout')}Engrais</button><button class="tile r" data-act="rempotage">${ic('pot')}Rempotée</button><button class="tile ph" data-act="photo">${ic('cam')}Photo du mois</button></div>
    <div class="tabs" role="tablist">${tabsHtml}</div>${inner}`;
  hydrate($('#pBody'));
}

function checkHtml(a,at){
  const cls=a.niveau===0?'bon':a.niveau===2?'mal':'surv';
  return `<div class="ai"><div><span class="state ${cls}">${esc(a.etat||'Bilan')}</span> <small class="note">Bilan du ${fmt(at)}</small></div>
  ${(a.besoins||[]).length?`<ul style="margin:0;padding-left:20px">${a.besoins.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:''}</div>`;
}

/* ---------- données ---------- */
const who=()=>cfg.name||'';
async function addLog(plantId,type,extra={}){
  const at=Date.now();
  await fs.collection('logs').add({plantId,type,at,byName:who(),...extra});
  const field={arrosage:'lastWatered',engrais:'lastFertilized',rempotage:'lastRepotted',photo:'lastPhoto'}[type];
  const patch={};if(field)patch[field]=at;
  if(type==='photo'&&extra.photoId)patch.photoId=extra.photoId;
  if(Object.keys(patch).length)await fs.collection('plants').doc(plantId).update(patch);
}
async function quick(plantId,type){
  if(!fs)return notReady();
  if(type==='photo')return openMonth(plantId);
  try{await addLog(plantId,type);const p=plants.find(x=>x.id===plantId);toast(`${TYPES[type]} noté pour ${p?p.name:'la plante'}.`)}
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
  const ref=await fs.collection('photos').add({data:dataUrl,plantId:plantId||'',at:Date.now()});
  photoCache[ref.id]=dataUrl;return ref.id;
}

/* ---------- reconnaissance Pl@ntNet ---------- */
const pendingId={};
window.__identifyDone=(id,json)=>{const cb=pendingId[id];delete pendingId[id];if(cb)cb(JSON.parse(json))};
function identify(dataUrl){
  return new Promise((ok,ko)=>{
    if(!NATIVE)return ko(new Error('natif'));
    if(!cfg.key)return ko(new Error('cle'));
    const id='r'+Date.now();
    pendingId[id]=r=>{
      if(r.status===200){try{ok(JSON.parse(r.body))}catch{ko(new Error('format'))}}
      else if(r.status===404)ok({results:[]});
      else ko(new Error(r.status===401||r.status===403?'cle':r.status===429?'quota':'reseau'));
    };
    Android.identify(id,dataUrl.split(',')[1],cfg.key);
    setTimeout(()=>{if(pendingId[id]){delete pendingId[id];ko(new Error('reseau'))}},60000);
  });
}

/* ---------- ajout ---------- */
let addData=null,addPick=null;
function openAdd(){
  addData=null;addPick=null;$('#aForm').reset();$('#aPrev').classList.add('hidden');$('#aAi').innerHTML='';$('#aFile').value='';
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
$('#aFile').addEventListener('change',e=>handleAddFile(e.target.files[0]));
$('#quickFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!fs){notReady();return}openAdd();handleAddFile(f)});
function notReady(){if(!cfg.firebase){toast('Configurez d\'abord l\'app dans les réglages.');openSettings()}else{toast(connErr||'Connexion au foyer en cours, patientez un instant.',6000);window.scrollTo({top:0,behavior:'smooth'})}}
document.addEventListener('click',e=>{if(e.target.closest('label[for=quickFile]')&&!fs){e.preventDefault();notReady()}});
async function handleAddFile(f){
  if(!f)return;
  try{addData=await shrink(f)}catch{toast('Photo illisible, réessayez.');return}
  const pv=$('#aPrev');pv.src=addData;pv.classList.remove('hidden');$('#aPickTxt').textContent='Reprendre la photo';
  if(!cfg.key)return;
  const box=$('#aAi');box.innerHTML='<div class="ai"><div><span class="spin"></span>Reconnaissance de l\'espèce…</div></div>';
  try{
    const res=await identify(addData);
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
    const ref=fs.collection('plants').doc();
    const photoId=addData?await savePhoto(addData,ref.id):'';
    await ref.set({name:$('#fName').value.trim(),species:$('#fSpecies').value.trim(),commonName:(sp.commonNames||[])[0]||'',family:sp.family?.scientificNameWithoutAuthor||'',
      room:$('#fRoom').value.trim(),waterEvery:+$('#fWater').value||7,fertEvery:+$('#fFert').value||30,photoId,createdAt:now,
      lastPhoto:photoId?now:null,lastWatered:null,lastFertilized:null,myTips:[]});
    if(photoId)await fs.collection('logs').add({plantId:ref.id,type:'photo',at:now,byName:who(),photoId,note:'Première photo'});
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
  mData=null;$('#mTitle').textContent='Photo du mois · '+mPlant.name;$('#mPrev').classList.add('hidden');$('#mFile').value='';$('#mAi').innerHTML='';$('#mCmp').innerHTML='';
  $('#mChecks').innerHTML=SYMPT.map(([k,l])=>`<label><input type="checkbox" value="${k}">${esc(l)}</label>`).join('');
  $('#mSave').disabled=true;show('#ovMonth');
}
function assess(){
  const sel=[...document.querySelectorAll('#mChecks input:checked')].map(i=>i.value);
  const items=SYMPT.filter(s=>sel.includes(s[0]));
  const lvl=Math.max(0,...items.map(s=>s[2]));
  const probs=items.filter(s=>s[2]>0);
  const besoins=probs.map(s=>s[3]);
  if(!probs.length)besoins.push(sel.includes('pousse')?'Elle pousse bien : continuez ainsi.':'Rien d\'anormal : gardez le même rythme.');
  if(!winter()&&!probs.length)besoins.push('Saison de croissance : pensez à l\'engrais une fois par mois.');
  if(winter())besoins.push('En hiver, arrosez moins souvent et éloignez-la des radiateurs.');
  return {etat:lvl===0?'Bon état':lvl===2?'Préoccupant':'À surveiller',niveau:lvl,observations:items.map(s=>s[1]).join(', '),besoins,symptomes:sel};
}
$('#mChecks').addEventListener('change',()=>{$('#mAi').innerHTML=checkHtml(assess(),Date.now())});
$('#mFile').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f||!mPlant)return;
  try{mData=await shrink(f)}catch{toast('Photo illisible, réessayez.');return}
  const pv=$('#mPrev');pv.src=mData;pv.classList.remove('hidden');$('#mSave').disabled=false;
  const prev=logs.filter(l=>l.plantId===mPlant.id&&l.photoId).sort((a,b)=>b.at-a.at)[0];
  if(prev){$('#mCmp').innerHTML=`<div class="note">Comparez avec la photo du ${fmt(prev.at)}</div><div class="cmp">${pimg(prev.photoId,'Photo précédente')}<img src="${mData}" alt="Nouvelle photo"></div>`;hydrate($('#mCmp'));pv.classList.add('hidden')}
  $('#mAi').innerHTML=checkHtml(assess(),Date.now());
});
$('#mSave').addEventListener('click',async e=>{
  if(!mPlant||!mData||!fs)return;
  const b=e.currentTarget;b.disabled=true;b.textContent='Enregistrement…';
  try{
    const a=assess();
    const photoId=await savePhoto(mData,mPlant.id);
    await addLog(mPlant.id,'photo',{photoId,analysis:a,note:a.observations||''});
    if(a.symptomes.includes('humide')){const w=(+mPlant.waterEvery||7)+2;await fs.collection('plants').doc(mPlant.id).update({waterEvery:w});toast('Bilan enregistré. Arrosage passé à tous les '+w+' jours.')}
    else toast('Photo du mois enregistrée.');
    closeAll();
  }catch{toast('Échec de l\'envoi, réessayez.')}
  finally{b.disabled=false;b.textContent='Enregistrer la photo et le bilan'}
});

/* ---------- fiche ---------- */
$('#pBody').addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;
  const p=plants.find(x=>x.id===openId);if(!p)return;
  if(t.dataset.tab){tab=t.dataset.tab;renderPlant();return}
  if(t.dataset.act){quick(p.id,t.dataset.act);return}
  if(t.dataset.deltip!=null){const my=[...(p.myTips||[])];my.splice(+t.dataset.deltip,1);try{await fs.collection('plants').doc(p.id).update({myTips:my})}catch{toast('Échec, réessayez.')}return}
  if(t.id==='delP'){
    if(t.dataset.sure){try{
      await fs.collection('plants').doc(p.id).delete();
      for(const l of logs.filter(l=>l.plantId===p.id)){await fs.collection('logs').doc(l.id).delete().catch(()=>{});if(l.photoId)await fs.collection('photos').doc(l.photoId).delete().catch(()=>{})}
      closeAll();toast('Plante supprimée.')}catch{toast('Échec de la suppression.')}}
    else{t.dataset.sure=1;t.textContent='Toucher encore pour confirmer';setTimeout(()=>{if(t.isConnected){delete t.dataset.sure;t.textContent='Supprimer la plante'}},5000)}
  }
});
$('#pBody').addEventListener('submit',async e=>{
  e.preventDefault();const p=plants.find(x=>x.id===openId);if(!p||!fs)return;
  try{
    if(e.target.id==='noteF'){const v=$('#noteT').value.trim();if(!v)return;await fs.collection('logs').add({plantId:p.id,type:'note',at:Date.now(),byName:who(),note:v.slice(0,500)});toast('Note ajoutée.')}
    if(e.target.id==='tipF'){const v=$('#tipT').value.trim();if(!v)return;await fs.collection('plants').doc(p.id).update({myTips:[...(p.myTips||[]),{text:v.slice(0,300),byName:who()}]});toast('Astuce ajoutée.')}
    if(e.target.id==='editF'){await fs.collection('plants').doc(p.id).update({name:$('#eName').value.trim()||p.name,species:$('#eSpecies').value.trim(),room:$('#eRoom').value.trim(),waterEvery:+$('#eWater').value||7,fertEvery:+$('#eFert').value||30});toast('Plante mise à jour.')}
  }catch{toast('Échec, réessayez.')}
});

/* ---------- réglages ---------- */
function openSettings(){
  $('#sName').value=cfg.name||'';$('#sKey').value=cfg.key||'';$('#sCode').value='';
  $('#sFb').value='';$('#sPid').value=cfg.firebase?.projectId||'';$('#sApi').value=cfg.firebase?.apiKey||'';
  $('#sVer').textContent=NATIVE?'Version '+(Android.version()||''):'';
  show('#ovSet');
}
$('#sCopy').addEventListener('click',async()=>{
  if(!cfg.firebase)return toast('Rien à copier : ce téléphone n\'est pas encore configuré.');
  const code=encodeCode(),ta=$('#sCode');ta.value=code;
  try{await navigator.clipboard.writeText(code);toast('Code copié. Envoyez-le aux autres membres du foyer.')}
  catch{ta.select();try{document.execCommand('copy');toast('Code copié.')}catch{toast('Sélectionnez le code et copiez-le.')}}
});
$('#sImport').addEventListener('click',()=>{
  const o=decodeCode($('#sCode').value);if(!o)return toast('Ce code n\'est pas valide.');
  cfg={...cfg,firebase:o.f,key:o.k||'',name:$('#sName').value.trim()};save('cfg',cfg);toast('Foyer configuré.');location.reload();
});
$('#sForm').addEventListener('submit',e=>{
  e.preventDefault();
  const fbTxt=$('#sFb').value.trim();
  const clean=v=>v.replace(/[\s"'`,;]/g,'');
  const pid=clean($('#sPid').value).toLowerCase(),api=clean($('#sApi').value);
  let fb=null;
  if(fbTxt){fb=parseFirebase(fbTxt);if(!fb)return toast('Le bloc firebaseConfig n\'a pas pu être lu. Utilisez plutôt les deux champs.')}
  else if(pid||api){
    if(!pid||!api)return toast('Remplissez les deux champs Firebase : l\'identifiant du projet et la clé API Web.');
    if(!/^AIza[\w-]{20,}$/.test(api))return toast('La clé API Web doit commencer par AIza. Vérifiez-la.');
    fb={apiKey:api,projectId:pid,authDomain:pid+'.firebaseapp.com'};
  }
  const changed=JSON.stringify(fb)!==JSON.stringify(cfg.firebase);
  cfg={firebase:fb,key:$('#sKey').value.trim(),name:$('#sName').value.trim()};save('cfg',cfg);
  closeAll();toast('Réglages enregistrés.');
  if(changed)location.reload();
});

/* ---------- navigation ---------- */
function show(sel){$(sel).classList.add('on');document.body.style.overflow='hidden'}
function closeAll(){document.querySelectorAll('.ov.on').forEach(o=>o.classList.remove('on'));document.body.style.overflow='';openId=null}
window.onBack=()=>{if(document.querySelector('.ov.on')){closeAll();return true}return false};
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeAll));
document.querySelectorAll('.ov').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)closeAll()}));
$('#homeBtn').addEventListener('click',()=>{closeAll();window.scrollTo({top:0,behavior:'smooth'})});
$('#setBtn').addEventListener('click',openSettings);
$('#grid').addEventListener('click',e=>{const c=e.target.closest('[data-open]');if(!c)return;openId=c.dataset.open;tab='suivi';show('#ovPlant');renderPlant()});
$('#todo').addEventListener('click',e=>{const b=e.target.closest('[data-task]');if(b)quick(b.dataset.id,b.dataset.task)});
$('#q').addEventListener('input',render);$('#roomF').addEventListener('change',render);

/* ---------- démarrage ---------- */
(async()=>{
  if(!cfg.firebase){
    $('#todo').innerHTML='<div class="empty">Bienvenue ! Touchez « Réglages » en bas de l\'écran pour configurer l\'app : collez le code du foyer reçu d\'un autre membre, ou la configuration Firebase si vous êtes le premier.</div>';
    $('#grid').innerHTML='';return;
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
  fs.collection('plants').onSnapshot(s=>{plants=s.docs.map(d=>({id:d.id,...d.data()}));gotP=true;ready()},fail);
  fs.collection('logs').orderBy('at','desc').limit(1500).onSnapshot(s=>{logs=s.docs.map(d=>({id:d.id,...d.data()}));gotL=true;ready()},fail);
})();
}
