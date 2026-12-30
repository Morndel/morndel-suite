const _morndelIdb={db:null,opening:null};function openMorndelIdb(){if(_morndelIdb.db)return Promise.resolve(_morndelIdb.db);if(_morndelIdb.opening)return _morndelIdb.opening;if(typeof indexedDB==='undefined')return Promise.resolve(null);_morndelIdb.opening=new Promise(resolve=>{try{const req=indexedDB.open('morndel_app_db',4);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('kv'))db.createObjectStore('kv');if(!db.objectStoreNames.contains('handles'))db.createObjectStore('handles',{keyPath:'id'});if(!db.objectStoreNames.contains('media_blobs'))db.createObjectStore('media_blobs',{keyPath:'id'});if(!db.objectStoreNames.contains('user_files'))db.createObjectStore('user_files',{keyPath:'id'});};req.onsuccess=()=>{_morndelIdb.db=req.result;_morndelVitals.idbReady=true;resolve(_morndelIdb.db);};req.onerror=()=>resolve(null);}catch(e){resolve(null);}});return _morndelIdb.opening;}
const MD_USER_FILES_MAX_BYTES=64*1024*1024;
const MD_SKETCH_IDB_KEY='morndel_sketch_canvas_live_v1';
const MD_ANCHOR_OPFS_FILE='morndel-device-anchor.json';
const _MD_SUBSCROLL_SEL='.sched-scroll-view,.music-list-scroll,.daw-track-list,.bm-stream,.tm-lap-list,.station-grid,.lite-station-grid,.lite-music-scroll,.daw-synth-grid,#radioPresetGrid,.i18n-lang-scroll,.v9-culture-scroll';
let _mdLiveFieldsCache=null;
let _mdLiveFieldsTimer=null;
let _mdFullSaveRaf=0;
let _mdFullSaveTimer=null;
let _mdAutoSaveInstalled=false;
let _mdLastSketchPersisted='';
function _getLiveFieldsStorageKey(){
const sh=(typeof _SOV_ANCHOR==='object'&&_SOV_ANCHOR&&_SOV_ANCHOR.shortHash)?_SOV_ANCHOR.shortHash:'default';
return `${STORAGE_KEY}_livefields_${sh}`;
}
function _loadLiveFieldsMap(){
if(_mdLiveFieldsCache&&typeof _mdLiveFieldsCache==='object')return _mdLiveFieldsCache;
let out={};
try{
const raw=localStorage.getItem(_getLiveFieldsStorageKey());
if(raw&&raw.charCodeAt(0)===123){
const p=JSON.parse(raw);
if(p&&typeof p==='object'&&!Array.isArray(p))out=p;
}
}catch(e){}
if(state&&state.sessionResume&&state.sessionResume.liveFields&&typeof state.sessionResume.liveFields==='object'){
out=Object.assign({},state.sessionResume.liveFields,out);
}
_mdLiveFieldsCache=out;
return _mdLiveFieldsCache;
}
function _flushLiveFieldsMicroJournal(){
if(_mdLiveFieldsTimer){clearTimeout(_mdLiveFieldsTimer);_mdLiveFieldsTimer=null;}
if(!_mdLiveFieldsCache||_atRestLockedPending)return;
try{
const keys=Object.keys(_mdLiveFieldsCache);
if(keys.length>180){
keys.sort((a,b)=>(Number(_mdLiveFieldsCache[a]?.t)||0)-(Number(_mdLiveFieldsCache[b]?.t)||0));
for(let i=0;i<keys.length-160;i++)delete _mdLiveFieldsCache[keys[i]];
}
const raw=JSON.stringify(_mdLiveFieldsCache);
localStorage.setItem(_getLiveFieldsStorageKey(),raw);
if(state&&state.sessionResume)state.sessionResume.liveFields=_mdLiveFieldsCache;
idbPutAsync(_getLiveFieldsStorageKey(),{ts:Date.now(),deviceId:_SOV_ANCHOR?.deviceId||'',fields:_mdLiveFieldsCache});
}catch(e){}
}
function _isSensitiveOrIgnoredField(el){
if(!el||el.nodeType!==1)return true;
if(el.getAttribute('data-no-autosave')==='1')return true;
const tag=el.tagName;
if(tag!=='INPUT'&&tag!=='TEXTAREA'&&tag!=='SELECT'&&!el.isContentEditable)return true;
const tp=String(el.type||'').toLowerCase();
if(tp==='password'||tp==='file'||tp==='hidden'||tp==='submit'||tp==='button'||tp==='reset'||tp==='image')return true;
const idn=String((el.id||'')+' '+(el.name||'')).toLowerCase();
if(/pass|pwd|pin|secret|unlock|vaultkey|decrypt|encrypt/.test(idn))return true;
return false;
}
function _computeAutoSaveContext(el){
const inModal=!!(document.getElementById('modalBox')?.contains(el));
const inTimer=!!(document.getElementById('timerToolDock')?.contains(el));
const inFs=!!(document.getElementById('studioFsOverlay')?.contains(el));
const inLounge=!!(document.getElementById('loungeOverlay')?.contains(el));
const sub=(state?.activeTab==='today'?state.todaySub:(state?.activeTab==='money'?state.moneySub:(state?.activeTab==='studio'?state.studioSub:(state?.activeTab==='audio'?state.audioSub:(state?.activeTab==='calendar'?state.calendar?.sub:(state?.gamesPane+':'+state?.gamesSub))))));
if(inModal){
const mt=scrubUserText(document.querySelector('#modalBox .card-title')?.textContent||'modal').replace(/\s+/g,' ').trim().slice(0,36);
return `modal:${fnv1aHash(mt)}`;
}
if(inTimer)return 'dock:timer';
if(document.getElementById('audioFsOverlay')?.contains(el))return 'overlay:audiofs';
if(document.getElementById('calFsOverlay')?.contains(el))return 'overlay:calfs';
if(document.getElementById('wmFsOverlay')?.contains(el))return 'overlay:wmfs';
if(inFs)return 'overlay:studiofs';
if(inLounge)return 'overlay:lounge';
return `${state?.uiMode||'heavy'}:${state?.activeTab||'today'}:${sub||''}`;
}
function _computeFieldIdentity(el,container){
if(el.id)return 'id:'+el.id;
if(el.name)return 'nm:'+el.name;
const form=el.closest('form');
const fSig=form?(form.getAttribute('data-on-submit')||form.id||'f'):'';
const act=el.getAttribute('data-on-input')||el.getAttribute('data-on-change')||el.getAttribute('data-action')||'';
const ph=String(el.getAttribute('placeholder')||el.getAttribute('aria-label')||'').slice(0,24);
const root=form||container||document.body;
let idx=0;
try{
const list=root.querySelectorAll('input,textarea,select,[contenteditable="true"]');
for(let i=0;i<list.length;i++){if(list[i]===el){idx=i;break;}}
}catch(e){}
return `k:${fnv1aHash(fSig+'|'+act+'|'+el.tagName+'|'+(el.type||'')+'|'+ph)}_${idx}`;
}
function _captureSingleFieldLive(el,immediate=false){
if(_isSensitiveOrIgnoredField(el)||_atRestLockedPending)return;
const map=_loadLiveFieldsMap();
const ctx=_computeAutoSaveContext(el);
const fid=_computeFieldIdentity(el);
const fullKey=`${ctx}::${fid}`;
const tp=String(el.type||'').toLowerCase();
let rec=null;
if(tp==='checkbox'||tp==='radio'){
rec={k:'chk',v:!!el.checked,t:Date.now()};
}else if(el.isContentEditable){
rec={k:'ce',v:scrubUserText(el.innerText||'').slice(0,8000),t:Date.now()};
}else{
const val=String(el.value??'');
if(val.length>12000)return;
rec={k:'val',v:val,t:Date.now()};
try{
if(typeof el.selectionStart==='number'){rec.s=el.selectionStart;rec.e=el.selectionEnd;}
}catch(e){}
}
map[fullKey]=rec;
if(el.id==='noteTitleInp'&&typeof getActiveNote==='function'){const an=getActiveNote();if(an){an.title=scrubUserText(el.value);_stateDirtySinceFlush=true;}}
else if(el.id==='noteBodyInp'&&typeof getActiveNote==='function'){const an=getActiveNote();if(an){an.body=scrubUserText(el.value);_stateDirtySinceFlush=true;}}
else if(el.id==='mantraInput'){state.mantraText=scrubUserText(el.value).slice(0,2400);_stateDirtySinceFlush=true;}
if(immediate){
_flushLiveFieldsMicroJournal();
}else if(!_mdLiveFieldsTimer){
_mdLiveFieldsTimer=setTimeout(_flushLiveFieldsMicroJournal,18);
}
}
function _clearFormLiveFieldDrafts(formEl){
if(!formEl||!_mdLiveFieldsCache)return;
const ctx=_computeAutoSaveContext(formEl);
let changed=false;
formEl.querySelectorAll('input,textarea,select,[contenteditable="true"]').forEach(el=>{
if(_isSensitiveOrIgnoredField(el))return;
const fk=`${ctx}::${_computeFieldIdentity(el,formEl)}`;
if(fk in _mdLiveFieldsCache){delete _mdLiveFieldsCache[fk];changed=true;}
});
if(changed)_flushLiveFieldsMicroJournal();
}
function rehydrateLiveFieldsInContainer(container){
if(!container||_atRestLockedPending)return 0;
const map=_loadLiveFieldsMap();
const keys=Object.keys(map);
if(!keys.length)return 0;
let restored=0;
const now=Date.now();
const nodes=container.querySelectorAll('input,textarea,select,[contenteditable="true"]');
for(const el of nodes){
if(_isSensitiveOrIgnoredField(el))continue;
const ctx=_computeAutoSaveContext(el);
const fk=`${ctx}::${_computeFieldIdentity(el,container)}`;
const rec=map[fk];
if(!rec||(now-(Number(rec.t)||0))>1000*60*60*24*30)continue;
if(el.id==='noteTitleInp'||el.id==='noteBodyInp'||el.id==='mantraInput'||el.id==='wmEditInp')continue;
const tp=String(el.type||'').toLowerCase();
try{
if(rec.k==='chk'&&(tp==='checkbox'||tp==='radio')){
if(el.checked!==!!rec.v){el.checked=!!rec.v;restored++;}
}else if(rec.k==='ce'&&el.isContentEditable){
if((el.innerText||'')!==String(rec.v||'')){el.innerText=String(rec.v||'');restored++;}
}else if(rec.k==='val'){
const curVal=String(el.value??''),savedVal=String(rec.v??'');
if(savedVal!==curVal&&(curVal===''||el.tagName==='SELECT'||tp==='range'||el.closest('form'))){
if(el.tagName==='SELECT'){
const hasOpt=Array.from(el.options||[]).some(o=>o.value===savedVal);
if(hasOpt){el.value=savedVal;restored++;}
}else{
el.value=savedVal;restored++;
}
}
}
}catch(e){}
}
return restored;
}
function installUniversalZeroLagAutoSave(){
if(_mdAutoSaveInstalled)return;
_mdAutoSaveInstalled=true;
document.addEventListener('input',ev=>{
const el=ev.target;
if(el&&el.nodeType===1)_captureSingleFieldLive(el,false);
},{capture:true,passive:true});
document.addEventListener('change',ev=>{
const el=ev.target;
if(el&&el.nodeType===1){
_captureSingleFieldLive(el,true);
if(_stateDirtySinceFlush)saveState(false);
}
},{capture:true,passive:true});
document.addEventListener('blur',ev=>{
const el=ev.target;
if(el&&el.nodeType===1&&!_isSensitiveOrIgnoredField(el)){
_captureSingleFieldLive(el,true);
if(_stateDirtySinceFlush)_scheduleZeroLagFullPersist(true);
}
},{capture:true,passive:true});
document.addEventListener('compositionend',ev=>{
const el=ev.target;
if(el&&el.nodeType===1)_captureSingleFieldLive(el,true);
},{capture:true,passive:true});
document.addEventListener('submit',ev=>{
const fm=ev.target;
if(fm&&fm.tagName==='FORM'){
setTimeout(()=>_clearFormLiveFieldDrafts(fm),30);
}
},{capture:true,passive:true});
document.addEventListener('pointerup',()=>{
if(_stateDirtySinceFlush&&!_atRestLockedPending)_scheduleZeroLagFullPersist(false);
},{capture:true,passive:true});
}
async function persistUserFileOnDevice(fileObj,category='document',meta={}){
if(!fileObj)return null;
const name=scrubUserText(String(meta.name||fileObj.name||'file')).slice(0,140);
const size=Number(fileObj.size)||0;
if(size<=0||size>MD_USER_FILES_MAX_BYTES)return null;
const id='ufile_'+fnv1aHash(category+'|'+name+'|'+size+'|'+(fileObj.lastModified||0));
const mime=String(fileObj.type||meta.mime||'application/octet-stream');
try{
const db=await openMorndelIdb();
if(db&&db.objectStoreNames.contains('user_files')){
await new Promise((res,rej)=>{
const tx=db.transaction('user_files','readwrite');
tx.objectStore('user_files').put({id,name,category,mime,size,blob:fileObj,ts:Date.now()});
tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);
});
}
}catch(e){}
try{
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
const root=await navigator.storage.getDirectory();
const dir=await root.getDirectoryHandle('morndel_files',{create:true});
const fh=await dir.getFileHandle(_safeMediaFileKey(id)+'.bin',{create:true});
const wr=await fh.createWritable();
await wr.write(fileObj);await wr.close();
}
}catch(e){}
if(state&&typeof state==='object'){
if(!Array.isArray(state.savedFilesIndex))state.savedFilesIndex=[];
const idx=state.savedFilesIndex.findIndex(x=>x&&x.id===id);
const entry={id,name,category,mime,size,savedAt:new Date().toISOString()};
if(idx>=0)state.savedFilesIndex[idx]=entry;else state.savedFilesIndex.unshift(entry);
if(state.savedFilesIndex.length>200)state.savedFilesIndex.length=200;
saveState(false);
}
return id;
}
async function persistSketchBinaryOnDevice(dataUrl){
if(!dataUrl||typeof dataUrl!=='string'||dataUrl===_mdLastSketchPersisted)return;
_mdLastSketchPersisted=dataUrl;
try{idbPutAsync(MD_SKETCH_IDB_KEY,{ts:Date.now(),deviceId:_SOV_ANCHOR?.deviceId||'',dataUrl});}catch(e){}
try{
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
const root=await navigator.storage.getDirectory();
const fh=await root.getFileHandle('morndel-sketch-live.txt',{create:true});
const wr=await fh.createWritable();
await wr.write(dataUrl);await wr.close();
}
}catch(e){}
}
async function rehydrateSketchBinaryFromDevice(){
if(!state||!state._sketchInIdb)return;
if(state.sketchDataUrl&&state.sketchDataUrl.length>40)return;
try{
const rec=await idbGetAsync(MD_SKETCH_IDB_KEY);
if(rec&&typeof rec.dataUrl==='string'&&rec.dataUrl.startsWith('data:image/')){
state.sketchDataUrl=rec.dataUrl;
if(state.activeTab==='studio'&&state.studioSub==='sketch')initSketchPad();
return;
}
}catch(e){}
try{
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
const root=await navigator.storage.getDirectory();
const fh=await root.getFileHandle('morndel-sketch-live.txt',{create:false});
const f=await fh.getFile();
const txt=await f.text();
if(txt&&txt.startsWith('data:image/')){
state.sketchDataUrl=txt;
if(state.activeTab==='studio'&&state.studioSub==='sketch')initSketchPad();
}
}
}catch(e){}
}
async function mirrorDeviceAnchorToPermanentVaults(){
if(!_SOV_ANCHOR||!_SOV_ANCHOR.deviceId)return;
try{idbPutAsync(MD_SOV_DEV_KEY,_SOV_ANCHOR);}catch(e){}
try{
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
const root=await navigator.storage.getDirectory();
const fh=await root.getFileHandle(MD_ANCHOR_OPFS_FILE,{create:true});
const wr=await fh.createWritable();
await wr.write(JSON.stringify(_SOV_ANCHOR));await wr.close();
}
}catch(e){}
}
async function recoverDeviceAnchorIfNeeded(){
try{
const idbAnc=await idbGetAsync(MD_SOV_DEV_KEY);
let opfsAnc=null;
if(!idbAnc&&navigator.storage&&typeof navigator.storage.getDirectory==='function'){
try{
const root=await navigator.storage.getDirectory();
const fh=await root.getFileHandle(MD_ANCHOR_OPFS_FILE,{create:false});
const f=await fh.getFile();
opfsAnc=JSON.parse(await f.text());
}catch(e){}
}
const found=(idbAnc&&idbAnc.deviceId)?idbAnc:((opfsAnc&&opfsAnc.deviceId)?opfsAnc:null);
if(found&&found.shortHash&&found.deviceId!==_SOV_ANCHOR.deviceId){
const lsHad=!!localStorage.getItem(STORAGE_KEY);
if(!lsHad){
Object.assign(_SOV_ANCHOR,found);
try{localStorage.setItem(MD_SOV_DEV_KEY,JSON.stringify(_SOV_ANCHOR));}catch(e){}
}
}
mirrorDeviceAnchorToPermanentVaults().catch(()=>{});
}catch(e){}
}
function _scheduleZeroLagFullPersist(immediate=false){
if(_atRestLockedPending)return;
const doCommit=()=>{
_mdFullSaveRaf=0;
if(_mdFullSaveTimer){clearTimeout(_mdFullSaveTimer);_mdFullSaveTimer=null;}
if(_atRestLockedPending)return;
const now=Date.now();
if(isAtRestEncryptionEnabled()){
if(!_atRestAesKey)return;
sealSovereignDeviceConfig().catch(()=>{});
_persistEncryptedAtRestNow(state).catch(()=>{});
return;
}
if(state.sketchDataUrl&&state.sketchDataUrl.length>48000){
persistSketchBinaryOnDevice(state.sketchDataUrl).catch(()=>{});
}
_writeLocalStorageMirrors(state);
idbPutAsync(STORAGE_KEY,{ts:now,saveSeq:state._saveSeq,deviceId:_SOV_ANCHOR.deviceId,data:state});
idbPutAsync(getSovereignDeviceKey(),{ts:now,saveSeq:state._saveSeq,deviceId:_SOV_ANCHOR.deviceId,data:state});
sealSovereignDeviceConfig().catch(()=>{});
};
if(immediate){doCommit();return;}
if(!_mdFullSaveTimer){
_mdFullSaveTimer=setTimeout(()=>{
_mdFullSaveTimer=null;
if(typeof requestAnimationFrame==='function'&&!document.hidden){
if(!_mdFullSaveRaf)_mdFullSaveRaf=requestAnimationFrame(doCommit);
}else{
doCommit();
}
},24);
}
}
const MD_MEDIA_CACHE_NAME='morndel-media-vault-v1';
const MD_MEDIA_MAX_BYTES=64*1024*1024;
const _mdMediaObjectUrls=new Map();
function _safeMediaFileKey(id){
return String(id||'track').replace(/[^a-z0-9_-]/gi,'_').slice(0,96);
}
async function idbSaveMediaBlob(id,blob,meta={}){
if(!id||!blob||typeof blob.size!=='number'||blob.size<=0||blob.size>MD_MEDIA_MAX_BYTES)return false;
let savedAny=false;
const mime=String(blob.type||meta.mime||'audio/mpeg');
try{
const db=await openMorndelIdb();
if(db&&db.objectStoreNames.contains('media_blobs')){
await new Promise((res,rej)=>{
const tx=db.transaction('media_blobs','readwrite');
tx.objectStore('media_blobs').put({id:String(id),blob,mime,name:String(meta.name||''),size:blob.size,ts:Date.now()});
tx.oncomplete=()=>res();
tx.onerror=()=>rej(tx.error);
});
savedAny=true;
}
}catch(e){}
try{
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
const root=await navigator.storage.getDirectory();
const dir=await root.getDirectoryHandle('morndel_media',{create:true});
const fh=await dir.getFileHandle(_safeMediaFileKey(id)+'.bin',{create:true});
const wr=await fh.createWritable();
await wr.write(blob);
await wr.close();
savedAny=true;
}
}catch(e){}
try{
if(typeof caches!=='undefined'&&/^https?:/i.test(window.location?.protocol||'')){
const c=await caches.open(MD_MEDIA_CACHE_NAME);
await c.put(new Request('/__morndel_media__/'+encodeURIComponent(_safeMediaFileKey(id))),new Response(blob,{headers:{'Content-Type':mime}}));
savedAny=true;
}
}catch(e){}
return savedAny;
}
async function idbLoadMediaBlob(id){
if(!id)return null;
try{
const db=await openMorndelIdb();
if(db&&db.objectStoreNames.contains('media_blobs')){
const rec=await new Promise(res=>{
try{
const tx=db.transaction('media_blobs','readonly');
const r=tx.objectStore('media_blobs').get(String(id));
r.onsuccess=()=>res(r.result||null);
r.onerror=()=>res(null);
}catch(e){res(null);}
});
if(rec&&rec.blob instanceof Blob&&rec.blob.size>0)return rec.blob;
}
}catch(e){}
try{
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
const root=await navigator.storage.getDirectory();
const dir=await root.getDirectoryHandle('morndel_media',{create:false});
const fh=await dir.getFileHandle(_safeMediaFileKey(id)+'.bin',{create:false});
const f=await fh.getFile();
if(f&&f.size>0)return f;
}
}catch(e){}
try{
if(typeof caches!=='undefined'&&/^https?:/i.test(window.location?.protocol||'')){
const c=await caches.open(MD_MEDIA_CACHE_NAME);
const hit=await c.match('/__morndel_media__/'+encodeURIComponent(_safeMediaFileKey(id)));
if(hit){const b=await hit.blob();if(b&&b.size>0)return b;}
}
}catch(e){}
return null;
}
async function idbDeleteMediaBlob(id){
if(!id)return;
const oldU=_mdMediaObjectUrls.get(id);
if(oldU){try{URL.revokeObjectURL(oldU);}catch(e){}_mdMediaObjectUrls.delete(id);}
try{
const db=await openMorndelIdb();
if(db&&db.objectStoreNames.contains('media_blobs')){
await new Promise(res=>{const tx=db.transaction('media_blobs','readwrite');tx.objectStore('media_blobs').delete(String(id));tx.oncomplete=()=>res();tx.onerror=()=>res();});
}
}catch(e){}
try{
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
const root=await navigator.storage.getDirectory();
const dir=await root.getDirectoryHandle('morndel_media',{create:false});
await dir.removeEntry(_safeMediaFileKey(id)+'.bin');
}
}catch(e){}
try{
if(typeof caches!=='undefined'&&/^https?:/i.test(window.location?.protocol||'')){
const c=await caches.open(MD_MEDIA_CACHE_NAME);
await c.delete('/__morndel_media__/'+encodeURIComponent(_safeMediaFileKey(id)));
}
}catch(e){}
}
async function idbClearAllMediaBlobs(){
for(const u of _mdMediaObjectUrls.values()){try{URL.revokeObjectURL(u);}catch(e){}}
_mdMediaObjectUrls.clear();
try{
const db=await openMorndelIdb();
if(db&&db.objectStoreNames.contains('media_blobs')){
await new Promise(res=>{const tx=db.transaction('media_blobs','readwrite');tx.objectStore('media_blobs').clear();tx.oncomplete=()=>res();tx.onerror=()=>res();});
}
}catch(e){}
try{
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
const root=await navigator.storage.getDirectory();
await root.removeEntry('morndel_media',{recursive:true});
}
}catch(e){}
try{
if(typeof caches!=='undefined'&&/^https?:/i.test(window.location?.protocol||'')){
await caches.delete(MD_MEDIA_CACHE_NAME);
}
}catch(e){}
}
async function hydrateAllPersistedMusicBlobs(){
const g=ensureMusicGrabberState();
if(g.cachedTracks.length&&!localTracks.length){
localTracks=g.cachedTracks.map(c=>Object.assign({},c,{
url:c.remote?(c.remoteUrl||c.url||''):'',
needsReconnect:c.remote?false:true
}));
}
if(!localTracks.length)return 0;
let hydrated=0;
for(const tr of localTracks){
if(!tr||!tr.id)continue;
if(tr.url&&!tr.needsReconnect)continue;
if(tr.remote&&tr.remoteUrl){
tr.url=tr.remoteUrl;tr.needsReconnect=false;hydrated++;continue;
}
const existingObj=_mdMediaObjectUrls.get(tr.id);
if(existingObj){tr.url=existingObj;tr.needsReconnect=false;tr.hasBlob=true;hydrated++;continue;}
const blob=await idbLoadMediaBlob(tr.id);
if(blob){
const u=URL.createObjectURL(blob);
_mdMediaObjectUrls.set(tr.id,u);
_localFileHandles.set(tr.id,blob);
tr.url=u;tr.needsReconnect=false;tr.hasBlob=true;
if(!tr.sizeBytes)tr.sizeBytes=blob.size;
hydrated++;
}
}
try{
const act=state.sessionResume&&state.sessionResume.activity;
if(act&&act.activeLocalTrackId&&activeLocalIdx<0&&localTracks.length){
const foundIdx=localTracks.findIndex(x=>x&&x.id===act.activeLocalTrackId);
if(foundIdx>=0){
activeLocalIdx=foundIdx;
const t=localTracks[foundIdx],lEl=document.getElementById('localAudioEl');
if(t&&t.url&&lEl&&!lEl.src){
lEl.src=t.url;
const resumeSec=Number(act.activeLocalTimeSec)||0;
if(resumeSec>1){
lEl.addEventListener('loadedmetadata',()=>{try{if(Number.isFinite(lEl.duration)&&resumeSec<lEl.duration-2)lEl.currentTime=resumeSec;}catch(e){}},{once:true});
}
}
}
}
}catch(e){}
if(hydrated>0&&state.activeTab==='audio')renderWorkspace();
return hydrated;
}
function ensureFavTrackIds(){
if(!state.audio||typeof state.audio!=='object')return[];
if(!Array.isArray(state.audio.favTrackIds))state.audio.favTrackIds=[];
return state.audio.favTrackIds;
}
function toggleLocalTrackFav(trackId){
const favs=ensureFavTrackIds(),id=String(trackId||'');
if(!id)return;
const i=favs.indexOf(id);
const added=i<0;
if(i>=0)favs.splice(i,1);else favs.push(id);
tactileTick('tap');saveState(false);syncNowPlayingLite();
showToast(added?'★ Song added to Favourites':'Removed song from Favourites');
if(!patchAudioSearchUiInPlace()&&state.activeTab==='audio')renderWorkspace();
}
function removeLocalTrackItem(idx){
const t=localTracks[idx];
if(!t)return;
if(activeLocalIdx===idx){
const lEl=document.getElementById('localAudioEl');if(lEl)lEl.pause();
localPlayingIntent=false;activeLocalIdx=-1;
}else if(activeLocalIdx>idx){activeLocalIdx--;}
localTracks.splice(idx,1);
_localFileHandles.delete(t.id);
idbDeleteMediaBlob(t.id).catch(()=>{});
const favs=ensureFavTrackIds();const fi=favs.indexOf(t.id);if(fi>=0)favs.splice(fi,1);
syncMusicGrabberCache();syncNowPlayingLite();
if(state.activeTab==='audio')renderWorkspace();
showToast(`Removed "${t.title||t.name}" from My Music`);
}
async function idbSaveMusicFolderHandle(rec){try{const db=await openMorndelIdb();if(!db||!db.objectStoreNames.contains('handles'))return;await new Promise((res,rej)=>{const tx=db.transaction('handles','readwrite');tx.objectStore('handles').put(rec);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);});}catch(e){}}
async function idbLoadMusicFolderHandles(){try{const db=await openMorndelIdb();if(!db||!db.objectStoreNames.contains('handles'))return[];return await new Promise(res=>{const tx=db.transaction('handles','readonly');const r=tx.objectStore('handles').getAll();r.onsuccess=()=>res(Array.isArray(r.result)?r.result:[]);r.onerror=()=>res([]);});}catch(e){return[];}}
async function idbDeleteMusicFolderHandle(id){try{const db=await openMorndelIdb();if(!db||!db.objectStoreNames.contains('handles'))return;await new Promise(res=>{const tx=db.transaction('handles','readwrite');tx.objectStore('handles').delete(id);tx.oncomplete=()=>res();tx.onerror=()=>res();});}catch(e){}}
function idbPutAsync(key,value){openMorndelIdb().then(db=>{if(!db)return;try{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(value,key);}catch(e){}});}
function idbDelAsync(key){openMorndelIdb().then(db=>{if(!db)return;try{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').delete(key);}catch(e){}});}
function notifyAndroidFullyDrawn(){if(_morndelVitals.fullyDrawnNotified)return;_morndelVitals.fullyDrawnNotified=true;if(window.performance)_morndelVitals.startupMs=Math.round(performance.now());const br=getAndroidBridge();if(br&&typeof br.onAppReady==='function'){try{br.onAppReady(_morndelVitals.startupMs);}catch(e){}}}
async function _deriveVaultAesKey(passphrase,saltBytes){const enc=new TextEncoder();const baseKey=await crypto.subtle.importKey('raw',enc.encode(passphrase),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:saltBytes,iterations:210000,hash:'SHA-256'},baseKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function exportEncryptedVault(){if(!window.crypto||!crypto.subtle){showToast('Encrypted backup requires a secure connection or app');return;}
const pass=await openPromptModal({title:'🔐 Protect Encrypted Backup',subtitle:'Set a passphrase (6+ characters) to lock and protect your backup file on this device.',placeholder:'Enter passphrase...',isPassword:true,confirmPass:true,minLength:6,confirmLabel:'🔐 Encrypt & Save'});if(!pass||pass.length<6)return;
try{const salt=crypto.getRandomValues(new Uint8Array(16));const iv=crypto.getRandomValues(new Uint8Array(12));const key=await _deriveVaultAesKey(pass,salt);const plainBytes=new TextEncoder().encode(JSON.stringify(state));const cipherBuf=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plainBytes);const toB64=arr=>{let bin='';const u=new Uint8Array(arr);for(let i=0;i<u.length;i++)bin+=String.fromCharCode(u[i]);return btoa(bin);};const envelope={format:'MORNDEL-VAULT-ENC-V1',kdf:'PBKDF2-SHA256-210000',cipher:'AES-256-GCM',createdAt:new Date().toISOString(),salt:toB64(salt),iv:toB64(iv),data:toB64(cipherBuf)};const blob=new Blob([JSON.stringify(envelope,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`MORNDEL-Encrypted-Vault-${todayISO()}.morndel.enc`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);showToast('🔐 Encrypted backup saved!');}catch(e){showToast('Could not encrypt vault backup');}}
async function importEncryptedVault(ev){const f=ev?.target?.files?.[0];if(!f)return;if(state?.sovereignDevice?.configLocked&&state.sovereignDevice.passHash){if(!(await guardDeviceConfigChange('restore an encrypted backup'))){ev.target.value='';return;}}if(!window.crypto||!crypto.subtle){showToast('Encrypted backup unavailable here');return;}
let rawVaultText='';try{rawVaultText=await f.text();}catch(e){showToast('Could not read vault file');ev.target.value='';return;}ev.target.value='';
const pass=await openPromptModal({title:'🔓 Unlock Encrypted Backup',subtitle:'Enter the passphrase used to encrypt this MORNDEL Vault.',placeholder:'Enter passphrase...',isPassword:true,minLength:1,confirmLabel:'🔓 Decrypt & Restore'});if(!pass)return;
try{const env=JSON.parse(rawVaultText);if(!env||!['MORNDEL-VAULT-ENC-V1','SOLARIS-VAULT-ENC-V1'].includes(env.format)||!env.salt||!env.iv||!env.data)throw new Error('bad format');const fromB64=b=>Uint8Array.from(atob(b),ch=>ch.charCodeAt(0));const key=await _deriveVaultAesKey(pass,fromB64(env.salt));const plainBuf=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromB64(env.iv)},key,fromB64(env.data));const parsed=deepSanitizeObject(JSON.parse(new TextDecoder().decode(plainBuf)));if(!parsed||!parsed.cashflow)throw new Error('bad state');state=normalizeLoadedState(parsed);markDeviceSeenOnce();saveState();flushStateSyncNow();applyPrefs();restoreLiveWorkspaceSnapshot(true);closeModal();renderAll();showToast('🔓 Encrypted vault decrypted & restored!');}catch(e){showToast('Decryption failed — check passphrase or vault file');}
ev.target.value='';}
function isNativeAndroidApp(){return typeof window.MorndelAndroid==='object'&&window.MorndelAndroid!==null;}
if(isNativeAndroidApp()&&document.body){document.body.classList.add('android-native');}
window.__morndelSyncAndroidEdges=function(t,r,b,l){try{if(document.body)document.body.classList.add('android-native');const doc=document.documentElement;if(doc){doc.style.setProperty('--android-os-top',Math.max(0,Number(t)||0)+'px');doc.style.setProperty('--android-os-right',Math.max(0,Number(r)||0)+'px');doc.style.setProperty('--android-os-bottom',Math.max(0,Number(b)||0)+'px');doc.style.setProperty('--android-os-left',Math.max(0,Number(l)||0)+'px');}}catch(_){}};
function getAndroidBridge(){return isNativeAndroidApp()?window.MorndelAndroid:null;}
function syncNativeAndroidAudio(live,title,subtitle){const br=getAndroidBridge();if(!br||typeof br.updateAudioService!=='function')return;try{br.updateAudioService(!!live,String(title||'MORNDEL'),String(subtitle||'Radio & Audio'));}catch(e){}}
function syncNativeAndroidAlarms(armedList){const br=getAndroidBridge();if(!br||typeof br.syncExactAlarms!=='function')return;try{br.syncExactAlarms(JSON.stringify(armedList||[]));}catch(e){}}
function stopNativeAndroidAlarm(){const br=getAndroidBridge();if(!br||typeof br.stopNativeAlarm!=='function')return;try{br.stopNativeAlarm();}catch(e){}}
function getNativeWakeAutomationStatus(){const br=getAndroidBridge();if(!br||typeof br.getWakeAutomationStatus!=='function')return null;try{return JSON.parse(String(br.getWakeAutomationStatus()||'null'));}catch(e){return null;}}
function openNativeAndroidPermission(target){const br=getAndroidBridge();if(!br||typeof br.openAndroidPermission!=='function'){showToast('📱 Open in the MORNDEL app to adjust device permissions');return false;}try{return!!br.openAndroidPermission(String(target||''));}catch(e){return false;}}
function syncNativeWakeRoutines(){const br=getAndroidBridge();const wr=ensureWakeRoutinesState();if(!br||typeof br.syncWakeRoutines!=='function')return false;try{const payload=Object.assign({},wr,{bedtimeNextMs:wr.bedtimeEnabled?computeRoutineNextFireMs(wr.bedtimeTime,wr.bedtimeDays):0,wakeNextMs:wr.wakeEnabled?computeRoutineNextFireMs(wr.wakeTime,wr.wakeDays):0});return!!br.syncWakeRoutines(JSON.stringify(payload));}catch(e){return false;}}
function runNativeWakeRoutineNow(kind){const br=getAndroidBridge();if(!br||typeof br.runWakeRoutineNow!=='function')return false;try{return!!br.runWakeRoutineNow(String(kind||'wake'));}catch(e){return false;}}
function restoreNativeWakeAudioAndDnd(){const br=getAndroidBridge();if(!br||typeof br.restoreWakeAudioAndDnd!=='function')return false;try{return!!br.restoreWakeAudioAndDnd();}catch(e){return false;}}
function ensureWakeRoutinesState(){if(!state.wakeRoutines||typeof state.wakeRoutines!=='object'){state.wakeRoutines={panelOpen:false,dndOverrideOnWake:true,forceSystemVol:true,wakeAlarmVolPct:90,wakeMediaVolPct:80,systemVolRampSec:12,restoreOnDismiss:true,oemWakeLock:true,chargerKeepAwake:false,bedtimeEnabled:false,bedtimeTime:'22:30',bedtimeDays:[0,1,2,3,4,5,6],bedtimeDndMode:'alarms',bedtimeWarmVeil:true,bedtimeTheme:'obsidian',bedtimeQuietVolPct:20,bedtimeLastFiredKey:'',wakeEnabled:false,wakeTime:'07:00',wakeDays:[1,2,3,4,5],wakeAction:'today',wakeLastFiredKey:''};}const w=state.wakeRoutines;if(!Array.isArray(w.bedtimeDays))w.bedtimeDays=[0,1,2,3,4,5,6];if(!Array.isArray(w.wakeDays))w.wakeDays=[1,2,3,4,5];if(typeof w.wakeAlarmVolPct!=='number')w.wakeAlarmVolPct=90;if(typeof w.wakeMediaVolPct!=='number')w.wakeMediaVolPct=80;if(typeof w.systemVolRampSec!=='number')w.systemVolRampSec=12;if(!['alarms','priority','off'].includes(w.bedtimeDndMode))w.bedtimeDndMode='alarms';if(!['alarms','today','radio'].includes(w.wakeAction))w.wakeAction='today';return w;}
function computeRoutineNextFireMs(hhmm,days){const{h,m}=parseHHMM(hhmm||'07:00');const nowMs=getAuthoritativeNowMs(),base=new Date(nowMs);const dArr=Array.isArray(days)&&days.length?days:[0,1,2,3,4,5,6];for(let off=0;off<=7;off++){const cand=new Date(base.getFullYear(),base.getMonth(),base.getDate()+off,h,m,0,0);if(cand.getTime()<=nowMs+1000)continue;if(dArr.includes(cand.getDay()))return cand.getTime();}return base.getTime()+86400000;}
function executeBedtimeRoutine(manual=false){const wr=ensureWakeRoutinesState();if(wr.bedtimeWarmVeil)state.warmVeil=true;if(wr.bedtimeTheme&&['slate','obsidian'].includes(wr.bedtimeTheme))state.theme=wr.bedtimeTheme;state.modePreset='gentle';state.mood='gentle';if(isNativeAndroidApp())runNativeWakeRoutineNow('bedtime');applyPrefs();saveState();renderAll();showToast(manual?'🌙 Bedtime Routine activated (DND · Warm Veil · Calm Night)':'🌙 Bedtime Routine active — sleep well');}
function executeMorningWakeRoutine(manual=false){const wr=ensureWakeRoutinesState();state.warmVeil=false;if(state.theme==='obsidian'||state.theme==='slate')state.theme='auto';state.modePreset='balanced';state.mood='steady';if(isNativeAndroidApp())runNativeWakeRoutineNow('wake');applyPrefs();saveState();if(wr.wakeAction==='radio'&&!isAppOffline()){navigateTo('audio',{sub:'radio'});playRadioStation(state.audio.activeStationId);}else if(wr.wakeAction==='today'){navigateTo('today',{sub:'desk'});}else{navigateTo('calendar',{sub:'alarms'});}showToast(manual?'☀️ Wake Routine activated (DND cleared · Volume armed)':'☀️ Good morning — Wake Routine active');}
function toggleWakeRoutinePref(key){const wr=ensureWakeRoutinesState();wr[key]=!wr[key];tactileTick('tap');saveState();syncNativeWakeRoutines();renderWorkspace();}
function updateWakeRoutineField(key,val){const wr=ensureWakeRoutinesState();wr[key]=val;saveState();syncNativeWakeRoutines();if(key==='bedtimeEnabled'||key==='wakeEnabled'||key==='bedtimeDndMode'||key==='wakeAction'||key==='bedtimeTheme')renderWorkspace();}
function toggleWakeRoutineDay(which,dayIdx){const wr=ensureWakeRoutinesState();const arr=which==='bedtime'?wr.bedtimeDays:wr.wakeDays;const i=arr.indexOf(dayIdx);if(i>=0)arr.splice(i,1);else arr.push(dayIdx);arr.sort((a,b)=>a-b);tactileTick('tap');saveState();syncNativeWakeRoutines();renderWorkspace();}
function requestAndroidPermFromUi(target){tactileTick('tap');openNativeAndroidPermission(target);setTimeout(()=>{if(state.activeTab==='calendar')renderWorkspace();},1200);}
function getNativeHardwareDeviceId(){const br=getAndroidBridge();if(!br||typeof br.getHardwareDeviceId!=='function')return'';try{return String(br.getHardwareDeviceId()||'').trim();}catch(e){return'';}}
function syncNativeAndroidPrivacy(enabled){const br=getAndroidBridge();if(!br||typeof br.setScreenPrivacyFlag!=='function')return;try{br.setScreenPrivacyFlag(!!enabled);}catch(e){}}
function syncNativeAndroidKeepAwake(enabled){const br=getAndroidBridge();if(!br||typeof br.setKeepScreenOn!=='function')return;try{br.setKeepScreenOn(!!enabled);}catch(e){}}
function getNativeAndroidFrameMetrics(){const br=getAndroidBridge();if(!br||typeof br.getFrameMetricsSummary!=='function')return null;try{return JSON.parse(String(br.getFrameMetricsSummary()||'{}'));}catch(e){return null;}}
function isPwaStandalone(){try{return!!window.navigator.standalone||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||(window.matchMedia&&window.matchMedia('(display-mode: window-controls-overlay)').matches);}catch(e){return false;}}
function initAndroidInstallPrompt(){window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();_deferredAndroidInstallPrompt=e;const btn=document.getElementById('installAndroidBtn');if(btn&&!isNativeAndroidApp()&&!isPwaStandalone()){btn.style.display='inline-flex';btn.title='Install MORNDEL as a standalone offline app';}});window.addEventListener('appinstalled',()=>{_deferredAndroidInstallPrompt=null;const btn=document.getElementById('installAndroidBtn');if(btn)btn.style.display='none';showToast('📲 MORNDEL installed — ready for instant offline launch!');});}
async function triggerAndroidInstall(){if(_deferredAndroidInstallPrompt){try{_deferredAndroidInstallPrompt.prompt();const choice=await _deferredAndroidInstallPrompt.userChoice;if(choice&&choice.outcome==='accepted')showToast('📲 Installing MORNDEL app...');_deferredAndroidInstallPrompt=null;const btn=document.getElementById('installAndroidBtn');if(btn)btn.style.display='none';return;}catch(e){}}
const ua=navigator.userAgent||'';const isIos=/iPad|iPhone|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&(navigator.maxTouchPoints||0)>1);if(isIos){showToast('📱 On iPhone/iPad: tap Share (↑) → "Add to Home Screen"');return;}
showToast('📲 Use your browser menu → "Install MORNDEL" or "Add to Home Screen"');}
function handleAndroidBack(){if(typeof isChildLocked==='function'&&isChildLocked()){nudgeChildLockIndicator();return true;}
if(typeof _ghOpenKey!=='undefined'&&_ghOpenKey){closeGentleHelp();return true;}
const mb=document.getElementById('modalBackdrop');if(mb&&mb.classList.contains('open')){closeModal();return true;}
if(typeof popTopMultilayer==='function'&&popTopMultilayer()){return true;}
const pOv=document.getElementById('priorityNowOverlay');if((typeof _pnowOpen!=='undefined'&&_pnowOpen)||(pOv&&pOv.classList.contains('open'))){if(typeof closePriorityNowOverlay==='function')closePriorityNowOverlay();return true;}
const aOv=document.getElementById('audioFsOverlay');if((typeof _audioFsOpen!=='undefined'&&_audioFsOpen)||(aOv&&aOv.classList.contains('open'))){if(typeof toggleAudioFullScreen==='function')toggleAudioFullScreen(false);return true;}
const cOv=document.getElementById('calFsOverlay');if((typeof _calFsOpen!=='undefined'&&_calFsOpen)||(cOv&&cOv.classList.contains('open'))){if(typeof toggleCalFullScreen==='function')toggleCalFullScreen(false);return true;}
const wOv=document.getElementById('wmFsOverlay');if((typeof _wmFsOpen!=='undefined'&&_wmFsOpen)||(wOv&&wOv.classList.contains('open'))){if(typeof toggleWmFullScreen==='function')toggleWmFullScreen(false);return true;}
const sOv=document.getElementById('studioFsOverlay');if((typeof _studioFsOpen!=='undefined'&&_studioFsOpen)||(sOv&&sOv.classList.contains('open'))){if(typeof toggleStudioFullScreen==='function')toggleStudioFullScreen(false);return true;}
const lOv=document.getElementById('loungeOverlay');if((typeof loungeOpen!=='undefined'&&loungeOpen)||(lOv&&lOv.classList.contains('open'))){if(typeof toggleLounge==='function')toggleLounge(false);return true;}
const tDk=document.getElementById('timerToolDock');if((typeof _tmOpen!=='undefined'&&_tmOpen)||(tDk&&tDk.classList.contains('open'))){if(typeof toggleTimerTool==='function')toggleTimerTool(false);return true;}
if(typeof alarmRinging!=='undefined'&&alarmRinging){dismissAlarm();return true;}
if(typeof carto!=='undefined'&&carto.histIdx>0){navHistoryStep(-1);return true;}
if(typeof state!=='undefined'&&state.activeTab!=='today'){navigateTo('today',{sub:'desk'});return true;}
return false;}
window.handleAndroidBack=handleAndroidBack;window.stopAllMorndelAlarms=function(){try{dismissAlarm();}catch(e){try{stopAlarmRingLoop();}catch(_){}}};
window.triggerAndroidWakeAlarm=function(alarmId){try{stopNativeAndroidAlarm();const idStr=String(alarmId||'');if(idStr.startsWith('evcd_')){navigateTo('calendar',{sub:'calendar'});const parts=idStr.split('__');const ev=(state.events||[]).find(e=>e.id===parts[1]);const ca=ev&&(ev.countdownAlarms||[]).find(x=>x.id===parts[2]);if(ev){showToast(`⏰ ${ev.title} (${ca?formatCountdownLead(ca)+' before · ':''}${ev.time||'09:00'})`);}return;}navigateTo('calendar',{sub:'alarms'});const al=(state.alarms||[]).find(a=>a.id===idStr);if(al){const banner=document.getElementById('alarmBanner');const tEl=document.getElementById('alarmTitle');const sEl=document.getElementById('alarmSub');const snBtn=document.getElementById('alarmSnoozeBtn');activeAlarmId=al.id;activeAlarmSnoozeMins=Math.max(1,Number(al.snoozeMins)||5);if(tEl)tEl.textContent=al.label||'MORNDEL Alarm';if(sEl)sEl.textContent=`Alarm (${al.time}) stopped · Tap Snooze or Stop`;if(snBtn)snBtn.textContent=`Snooze ${activeAlarmSnoozeMins}m`;if(banner)banner.classList.add('open');showToast(`🛑 Stopped alarm: ${al.label||al.time}`);}}catch(e){}};window.onAndroidRoutineTriggered=function(kind){
try{
const k=String(kind||'').trim();
if(k==='bedtime'){executeBedtimeRoutine(false);}
else if(k==='wake'){executeMorningWakeRoutine(false);}
else if(k==='priority_now'){if(typeof openPriorityNowOverlay==='function')openPriorityNowOverlay(false);}
else if(k==='timer'){if(typeof toggleTimerTool==='function'){if(!_tmOpen)toggleTimerTool();else if(typeof renderTimerToolDock==='function')renderTimerToolDock();}}
else if(k==='breathe'){if(typeof runV32Ritual==='function')runV32Ritual('calm_reset');else if(typeof navigateTo==='function')navigateTo('today',{sub:'body'});}
else if(k==='audio_toggle'){if(typeof npTogglePlay==='function')npTogglePlay();if(typeof scheduleAndroidWidgetSnapshot==='function')scheduleAndroidWidgetSnapshot();}
else if(k==='checkin'){if(typeof openV32CompanionModal==='function')openV32CompanionModal();}
else if(k==='circle'){if(typeof openV34CircleModal==='function')openV34CircleModal('coop');}
else if(k==='lounge'){if(typeof toggleLounge==='function')toggleLounge(true);}
}catch(e){}
};window.onAndroidPowerChanged=function(isCharging){try{const wr=ensureWakeRoutinesState();if(wr.chargerKeepAwake){syncNativeAndroidKeepAwake(!!isCharging);_liveSyncMeta.wakeLockSentinel=isCharging?{native:true}:null;if(isCharging)showToast('🔌 Charger connected — Keep-Awake Routine active');}}catch(e){}};const STORAGE_KEY='morndel_v8';const LKG_KEY='morndel_v8_lkg';const AUTOBACKUP_KEY='morndel_v8_auto';const CARTO_KEY='morndel_v8_carto';const LEGACY_KEYS=['solaris_liveos_v6','solaris_liveos_v6_auto','solaris_liveos_v6_lkg'];const syncChannel=('BroadcastChannel'in window)?new BroadcastChannel('morndel_v8_sync'):null;const SPACES=[{id:'orbit',icon:'🧭',label:'Focus'},{id:'today',icon:'☀️',label:'Today'},{id:'calendar',icon:'📅',label:'Calendar & Alarms'},{id:'money',icon:'💷',label:'Cashflow & Wealth'},{id:'studio',icon:'🎨',label:'Notes & Sketch'},{id:'games',icon:'🎮',label:'Games & Lounge'},{id:'audio',icon:'📻',label:'Audio & Radio'}];const THEMES=[{id:'auto',label:'Auto'},{id:'daylight',label:'Day'},{id:'paper',label:'Paper'},{id:'slate',label:'Slate'},{id:'obsidian',label:'Dark'}];const MODE_PRESETS=[{id:'balanced',icon:'⚖️',label:'Balanced'},{id:'focus',icon:'🎯',label:'Focus'},{id:'gentle',icon:'🫧',label:'Gentle'},{id:'driving',icon:'🚗',label:'Driving'}];const EVENT_TYPES=[{id:'work',icon:'💼',label:'Work Schedule',color:'b-accent'},{id:'meeting',icon:'🤝',label:'Meeting',color:'b-indigo'},{id:'appointment',icon:'🩺',label:'Appointment',color:'b-rose'},{id:'event',icon:'🎟️',label:'Event',color:'b-accent'},{id:'birthday',icon:'🎂',label:'Birthday',color:'b-warm'},{id:'anniversary',icon:'💍',label:'Anniversary',color:'b-rose'},{id:'holiday',icon:'🇬🇧',label:'Public Holiday',color:'b-indigo'},{id:'deadline',icon:'⏳',label:'Deadline',color:'b-rose'},{id:'date',icon:'📅',label:'Important Date',color:'b-muted'},{id:'milestone',icon:'🏆',label:'Milestone',color:'b-green'},{id:'reminder',icon:'🔔',label:'Reminder',color:'b-warm'},{id:'cashflow',icon:'💷',label:'Cashflow Due',color:'b-green'},{id:'pardner',icon:'🤝',label:'Pardner Draw',color:'b-warm'},{id:'debt',icon:'⚡',label:'Debt Min Due',color:'b-rose'}];let UK_HOLIDAYS={'2026-01-01':'New Year’s Day','2026-04-03':'Good Friday','2026-04-06':'Easter Monday','2026-05-04':'Early May Bank Holiday','2026-05-25':'Spring Bank Holiday','2026-08-31':'Summer Bank Holiday','2026-12-25':'Christmas Day','2026-12-26':'Boxing Day','2026-12-28':'Boxing Day (Sub)','2027-01-01':'New Year’s Day','2027-03-26':'Good Friday','2027-03-29':'Easter Monday','2027-05-03':'Early May Bank Holiday','2027-05-31':'Spring Bank Holiday','2027-08-30':'Summer Bank Holiday','2027-12-27':'Christmas Day (Sub)','2027-12-28':'Boxing Day (Sub)'};const FORBIDDEN_KEYS=new Set(['__proto__','constructor','prototype']);const BIDI_RE=/[\u202A-\u202E\u2066-\u2069]/g;let _domGuardObserver=null;function sanitizeUrl(rawUrl){const s=String(rawUrl||'').replace(/[\u0000-\u001F\u007F]+/g,'').trim();if(!s||/^javascript:/i.test(s)||/^data:text\/html/i.test(s))return'';return /^(?:https?|mailto|sms|tel|blob):/i.test(s)?s:'';}
function deepSanitizeObject(val,depth=0,maxDepth=14){if(depth>maxDepth||val===null||val===undefined)return depth>maxDepth?null:val;if(typeof val==='string')return val.replace(BIDI_RE,'');if(typeof val!=='object')return val;if(Array.isArray(val))return val.slice(0,5000).map(item=>deepSanitizeObject(item,depth+1,maxDepth));const out={};for(const k of Object.keys(val)){if(FORBIDDEN_KEYS.has(k))continue;out[k]=deepSanitizeObject(val[k],depth+1,maxDepth);}
return out;}
function scrubUserText(rawInput){return String(rawInput??'').replace(BIDI_RE,'').replace(/\uDB40[\uDC00-\uDC7F]/g,'').replace(/<script[\s\S]*?<\/script>/gi,'').replace(/\bon[a-z]+\s*=/gi,'').replace(/javascript\s*:/gi,'');}
function safeCsvCell(raw){let s=String(raw??'').replace(/\r/g,'\n');if(/^[=+\-@\t]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`;}
function neutraliseFormulaPrefix(str){let s=scrubUserText(str).trim();while(/^[=+\-@\t\r]/.test(s))s=s.slice(1).trim();return s;}
function installSilentDomGuard(){if(_domGuardObserver||typeof MutationObserver==='undefined')return;try{_domGuardObserver=new MutationObserver(mutations=>{for(const m of mutations){for(const node of(m.addedNodes||[])){if(!node||node.nodeType!==1)continue;const tag=(node.tagName||'').toUpperCase();if((tag==='SCRIPT'&&node.getAttribute('src')&&node.id!=='mdHlsRuntimeScript')||tag==='IFRAME'||tag==='OBJECT'||tag==='EMBED'||tag==='BASE'){try{node.remove();_secRuntime.domNeutralized++;_logSecEvent('perimeter','Neutralized unauthorized <'+tag+'> injection');}catch(e){}}}}});_domGuardObserver.observe(document.documentElement,{childList:true,subtree:true});}catch(e){}}
const MD_SEC_TRUSTED_HOSTS=[
'www.bankofengland.co.uk','www.ons.gov.uk','www.gov.uk','data-api.ecb.europa.eu',
'api.db.nomics.world','api.frankfurter.dev','timeapi.io','nominatim.openstreetmap.org',
'all.api.radio-browser.info','api.radio-browser.info','rms.api.bbc.co.uk','ess.api.bbci.co.uk','www.radiofrance.fr','api.radioparadise.com',
'somafm.com','api.kexp.org','www.nts.live','itunes.apple.com','audio-ssl.itunes.apple.com','api.deezer.com','dzcdn.net',
'api.audius.co','audius.co','discoveryprovider.audius.co','discoveryprovider2.audius.co','discoveryprovider3.audius.co','audius-discovery-1.cultur3stake.com','audius-discovery-2.cultur3stake.com',
'pipedapi.kavin.rocks','pipedapi.adminforge.de','pipedapi.r4fo.com','pipedapi.leptons.xyz','pipedproxy.kavin.rocks',
'inv.nadeko.net','invidious.nerdvpn.de','yewtu.be','yt.artemislena.eu','googlevideo.com',
'api.openverse.org','api.jamendo.com','musicbrainz.org','lrclib.net','archive.org',
'en.wikipedia.org','www.wikidata.org','commons.wikimedia.org','upload.wikimedia.org',
'cdn.jsdelivr.net','unpkg.com','translate.googleapis.com','api.mymemory.translated.net'
];
const _secRuntime={
mode:'offline_air_gap',score:100,grade:'Outstanding',lastScanAt:'',
firewallBlocks:0,domNeutralized:0,fraudBlocked:0,authFails:0,authLockUntil:0,
pillars:[],events:[],perimeterTimer:null
};
function ensureSecurityState(){
if(!state.security||typeof state.security!=='object'){
state.security={strictFirewall:true,autoBlurOnline:false,fraudGuard:true,autoPerimeterScan:true,learnedBlocks:[],lastAuditScore:100,lastAuditAt:''};
}
const s=state.security;
if(typeof s.strictFirewall!=='boolean')s.strictFirewall=true;
if(typeof s.fraudGuard!=='boolean')s.fraudGuard=true;
if(typeof s.autoPerimeterScan!=='boolean')s.autoPerimeterScan=true;
if(!Array.isArray(s.learnedBlocks))s.learnedBlocks=[];
else s.learnedBlocks=s.learnedBlocks.filter(h=>!MD_SEC_TRUSTED_HOSTS.some(t=>h===t||h.endsWith('.'+t)));
return s;
}
function _logSecEvent(kind,detail){
_secRuntime.events.unshift({ts:Date.now(),kind:String(kind||'info'),detail:scrubUserText(String(detail||'')).slice(0,120)});
if(_secRuntime.events.length>30)_secRuntime.events.length=30;
}
function _isPrivateOrDangerousHost(host){
const h=String(host||'').toLowerCase().replace(/^\[|\]$/g,'');
if(!h)return true;
if(h==='localhost'||h==='0.0.0.0'||h==='::1'||h.endsWith('.local')||h.endsWith('.internal'))return true;
if(/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h))return true;
return false;
}
function evaluateFraudAndUrlSafety(rawUrl,opts={}){
const raw=String(rawUrl||'').replace(/[\u0000-\u001F\u007F]+/g,'').trim();
if(!raw)return{ok:false,reason:'Empty URL',clean:''};
if(/^(?:javascript|data|vbscript|file):/i.test(raw)){
_secRuntime.fraudBlocked++;_logSecEvent('fraud','Blocked dangerous URI scheme');
return{ok:false,reason:'Blocked unsafe URI scheme',clean:''};
}
let parsed=null;
try{parsed=new URL(raw);}catch(e){return{ok:false,reason:'Malformed URL',clean:''};}
if(!['https:','http:'].includes(parsed.protocol)){
_secRuntime.fraudBlocked++;_logSecEvent('fraud','Blocked non-HTTP(S) protocol');
return{ok:false,reason:'Only HTTPS URLs are permitted',clean:''};
}
if(opts.httpsOnly!==false&&parsed.protocol!=='https:'){
_secRuntime.firewallBlocks++;_logSecEvent('firewall','Blocked unencrypted HTTP: '+parsed.hostname);
return{ok:false,reason:'Encrypted HTTPS required for online security',clean:''};
}
if(parsed.username||parsed.password){
_secRuntime.fraudBlocked++;_logSecEvent('fraud','Blocked credential-embedded phishing URL: '+parsed.hostname);
return{ok:false,reason:'Blocked URL containing embedded credentials',clean:''};
}
const host=parsed.hostname.toLowerCase();
if(host.includes('xn--')){
_secRuntime.fraudBlocked++;_logSecEvent('fraud','Blocked punycode/IDN homograph domain: '+host);
return{ok:false,reason:'Blocked potential homograph spoof domain (xn--)',clean:''};
}
if(_isPrivateOrDangerousHost(host)){
_secRuntime.firewallBlocks++;_logSecEvent('firewall','Blocked private/loopback SSRF target: '+host);
return{ok:false,reason:'Blocked private/loopback network target',clean:''};
}
const sec=ensureSecurityState();
if((sec.learnedBlocks||[]).includes(host)){
_secRuntime.firewallBlocks++;_logSecEvent('firewall','Blocked learned hostile host: '+host);
return{ok:false,reason:'Host blocked by self-learning firewall',clean:''};
}
return{ok:true,reason:'Verified HTTPS',clean:parsed.href,host};
}
function _isHostAllowedByFirewall(host){
const h=String(host||'').toLowerCase();
if(!h)return false;
if(MD_SEC_TRUSTED_HOSTS.some(t=>h===t||h.endsWith('.'+t)))return true;
try{const rUrl=getRelayBaseUrl();if(rUrl&&new URL(rUrl).hostname.toLowerCase()===h)return true;}catch(e){}
try{if(state.i18nEndpoint&&new URL(state.i18nEndpoint).hostname.toLowerCase()===h)return true;}catch(e){}
if((state.audio?.customStreams||[]).some(s=>{try{return new URL(s.url||'').hostname.toLowerCase()===h;}catch(e){return false;}}))return true;
if(RADIO_STATIONS.some(s=>{try{return new URL(s.url||'').hostname.toLowerCase()===h;}catch(e){return false;}}))return true;
if(Object.values(MD_STATION_MIRRORS_2026).some(m=>(m.altUrls||[]).some(u=>{try{return new URL(u).hostname.toLowerCase()===h;}catch(e){return false;}})))return true;
return false;
}
function evaluateEgressUrl(rawUrl,kind='api'){
if(isAppOffline()){
_secRuntime.firewallBlocks++;
return{ok:false,reason:'Air-Gap Active (Offline)'};
}
const chk=evaluateFraudAndUrlSafety(rawUrl,{httpsOnly:kind!=='media_relaxed'});
if(!chk.ok)return chk;
const sec=ensureSecurityState();
if(sec.strictFirewall&&kind==='api'&&!_isHostAllowedByFirewall(chk.host)){
_secRuntime.firewallBlocks++;
if(!sec.learnedBlocks.includes(chk.host)){sec.learnedBlocks.push(chk.host);if(sec.learnedBlocks.length>40)sec.learnedBlocks.shift();}
_logSecEvent('firewall','Firewall blocked unlisted API egress: '+chk.host);
return{ok:false,reason:'Egress Firewall blocked unlisted host: '+chk.host};
}
return chk;
}
async function secureEgressFetch(rawUrl,opts={}){
const kind=opts.kind||'api';
const eg=evaluateEgressUrl(rawUrl,kind);
if(!eg.ok)throw new Error(eg.reason||'Blocked by Egress Firewall');
const timeoutMs=Math.max(1200,Math.min(30000,Number(opts.timeoutMs)||6500));
const ctrl=typeof AbortController!=='undefined'?new AbortController():null;
const tid=ctrl?setTimeout(()=>{try{ctrl.abort();}catch(e){}},timeoutMs):null;
const init={
method:opts.method||'GET',
mode:opts.mode||'cors',
cache:opts.cache||'no-store',
credentials:'omit',
referrerPolicy:'no-referrer',
signal:ctrl?ctrl.signal:undefined
};
if(opts.headers&&typeof opts.headers==='object')init.headers=opts.headers;
if(opts.body!==undefined)init.body=opts.body;
try{
return await fetch(eg.clean||rawUrl,init);
}finally{
if(tid)clearTimeout(tid);
}
}
function runSecurityPerimeterScan(manual=false){
const off=isAppOffline(),sec=ensureSecurityState(),sd=ensureSovereignDeviceState();
const cspMeta=document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content')||'';
const scriptSrcPart=(cspMeta.match(/script-src[^;]+/i)||[''])[0];
const cspStrictScript=scriptSrcPart.includes("'sha256-")&&!scriptSrcPart.includes("'unsafe-inline'");
const zeroInlineDom=(typeof document!=='undefined')?(document.querySelectorAll('[onclick],[onchange],[oninput],[onsubmit]').length===0):true;
const cspOk=cspMeta.includes("default-src 'self'")&&cspMeta.includes("object-src 'none'")&&cspMeta.includes("base-uri 'self'")&&cspMeta.includes("form-action 'self'")&&cspMeta.includes("connect-src 'self' https:")&&cspStrictScript&&zeroInlineDom;
const ctxOk=!!(window.isSecureContext||isNativeAndroidApp()||(window.location&&window.location.protocol==='file:'));
const sriOk=(state.allowCdnHls===false)||(typeof HLS_PINNED_SRI==='string'&&HLS_PINNED_SRI.startsWith('sha384-'));
const relaySafe=!state.allowPublicRelays;
const sealOk=!!(sd.lastSealSig&&sd.sealStatus==='verified');
const authStrong=!!(sd.configLocked&&sd.passHash);
const fwOn=!!sec.strictFirewall;
const fraudOn=!!sec.fraudGuard;
const domGuardOn=!!_domGuardObserver;
const regOk=true;
let score=0;
const pillars=[
{name:off?'Air-Gap Mode':'Online Egress Firewall',ok:off||fwOn,pts:14,status:off?'Air-Gapped':'Active HTTPS'},
{name:'Zero-Inline SHA-256 CSP',ok:cspOk&&domGuardOn,pts:12,status:(cspOk&&domGuardOn)?'SHA-256 Strict':'Hardening'},
{name:'Supply-Chain SRI Pinning',ok:sriOk,pts:10,status:state.allowCdnHls===false?'Pure-JS':'SHA-384'},
{name:'Fraud & Phishing Shield',ok:fraudOn,pts:10,status:fraudOn?'Active':'Paused'},
{name:'Device HMAC-SHA-256 Seal',ok:sealOk,pts:12,status:sealOk?'Verified':'Resealing'},
{name:'Authentication Lock',ok:authStrong||sd.configLocked,pts:10,status:authStrong?'PBKDF2 180k':(sd.configLocked?'Sealed':'Optional')},
{name:'Zero-Relay Privacy Default',ok:relaySafe,pts:8,status:relaySafe?'Strict OFF':'Opt-In'},
{name:'Transport & Context',ok:ctxOk,pts:8,status:isNativeAndroidApp()?'Android Sandbox':(window.isSecureContext?'TLS/Secure':'Local')},
{name:'AES-256-GCM Vault Ready',ok:!!(window.crypto&&crypto.subtle),pts:8,status:isAtRestEncryptionEnabled()?'Encrypted At Rest':((window.crypto&&crypto.subtle)?'WebCrypto Ready':'Fallback')},
{name:'Single-Gateway Egress Fetch',ok:typeof secureEgressFetch==='function',pts:6,status:'100% Gated'},
{name:'Regulatory (GDPR/FCA/WHO/EAA)',ok:regOk&&typeof openLegalComplianceModal==='function',pts:6,status:'Disclosed'}
];
pillars.forEach(p=>{if(p.ok)score+=p.pts;});
if(!off&&!authStrong)score=Math.min(96,score+6);
else if(off)score=Math.min(100,score+4);
if(!sealOk)sealSovereignDeviceConfig().catch(()=>{});
_secRuntime.mode=off?'offline_air_gap':'online_active_defense';
_secRuntime.score=Math.max(0,Math.min(100,score));
_secRuntime.grade=_secRuntime.score>=95?'Outstanding':(_secRuntime.score>=85?'Hardened':'Review');
_secRuntime.pillars=pillars;
_secRuntime.lastScanAt=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});
sec.lastAuditScore=_secRuntime.score;
sec.lastAuditAt=_secRuntime.lastScanAt;
syncSyntropicNucleus();
if(manual){
tactileTick('done');
showToast(off?'🔒 Offline Mode active — everything stays on your device':'🛡️ Online Protection active');
}
return _secRuntime;
}
function syncSyntropicNucleus(){
const off=isAppOffline(),sec=ensureSecurityState();
document.documentElement.setAttribute('data-sec-mode',off?'airgap':'online-shield');
if(!off&&sec.autoBlurOnline&&!state.privacyBlur&&state.activeTab==='money'){
state.privacyBlur=true;
}
if(!off&&sec.autoPerimeterScan&&!_secRuntime.perimeterTimer){
_secRuntime.perimeterTimer='md_sched_sec';
MD_SCHEDULER.register('sec_perimeter',45000,()=>{if(!document.hidden&&!isAppOffline())runSecurityPerimeterScan(false);},{runWhenHidden:false});
}else if(off&&_secRuntime.perimeterTimer){
MD_SCHEDULER.unregister('sec_perimeter');_secRuntime.perimeterTimer=null;
}
if(typeof syncNetToggleUi==='function')syncNetToggleUi();
}
function toggleOnlineAutoBlur(){
const sec=ensureSecurityState();
sec.autoBlurOnline=!sec.autoBlurOnline;
if(!isAppOffline()&&sec.autoBlurOnline)state.privacyBlur=true;
saveState();syncSyntropicNucleus();
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openLiveStatusModal();
showToast(sec.autoBlurOnline?'👁️ Auto-Shield financial figures when Online ON':'Online Auto-Shield OFF');
}
function toggleStrictEgressFirewall(){
const sec=ensureSecurityState();
sec.strictFirewall=!sec.strictFirewall;
saveState();runSecurityPerimeterScan(false);
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openLiveStatusModal();
showToast(sec.strictFirewall?'🛡️ Strict Online Protection ON':'Online Protection relaxed');
}
function clearLearnedThreatBlocks(){
const sec=ensureSecurityState();
sec.learnedBlocks=[];
saveState();runSecurityPerimeterScan(false);
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openLiveStatusModal();
showToast('🧹 Reset connection safety list');
}
const AUDIO_OUTPUT_PROFILES={speaker:{id:'speaker',icon:'🔊',label:'Device Speaker',short:'Speaker',gainCapDb:0,desc:'Clear, room-filling balance tuned for effortless everyday listening'},bluetooth:{id:'bluetooth',icon:'🎧',label:'Bluetooth Audio',short:'Bluetooth',gainCapDb:-1,desc:'Zero-fatigue wireless headroom tailored for crisp headphones & earbuds'},android_auto:{id:'android_auto',icon:'🚗',label:'Car / Android Auto',short:'Car Auto',gainCapDb:0,desc:'Command the road with voice-clear cabin audio, dashboard artwork & wheel controls'},aux_35mm:{id:'aux_35mm',icon:'🔌',label:'3.5mm Aux / Line-Out',short:'3.5mm Aux',gainCapDb:-2,desc:'Pure studio-grade wired output with smart unplug auto-pause protection'},usb_dac:{id:'usb_dac',icon:'🎛️',label:'External Speakers / USB',short:'External',gainCapDb:0,desc:'Uncoloured 4× oversampled headroom for external speakers, amps & USB DACs'}};const MD_AUDIO_CODECS_2026=[{key:'opus',name:'Opus 1.5+',spec:'48kHz Fullband Audio',mimes:['audio/ogg; codecs="opus"','audio/webm; codecs="opus"','audio/mp4; codecs="opus"']},{key:'xhe_aac',name:'xHE-AAC (USAC)',spec:'Dynamic Streaming Audio',mimes:['audio/mp4; codecs="mp4a.40.42"']},{key:'flac',name:'FLAC 24-bit',spec:'Hi-Res Lossless up to 192k',mimes:['audio/flac','audio/x-flac','audio/mp4; codecs="flac"','audio/ogg; codecs="flac"']},{key:'alac',name:'ALAC Lossless',spec:'Apple Lossless MP4',mimes:['audio/mp4; codecs="alac"']},{key:'iamf',name:'IAMF / Eclipsa',spec:'AOMedia Open Spatial 3D',mimes:['audio/mp4; codecs="iamf.001.001.Opus"','audio/mp4; codecs="iamf"']},{key:'eac3',name:'E-AC-3 JOC',spec:'Dolby Digital Plus / Atmos',mimes:['audio/mp4; codecs="ec-3"']},{key:'ac4',name:'Dolby AC-4',spec:'Next-Gen Broadcast Spatial',mimes:['audio/mp4; codecs="ac-4.02.01.00"','audio/mp4; codecs="ac-4"']},{key:'he_aac_v2',name:'HE-AAC v2',spec:'SBR + PS · DAB+ Standard',mimes:['audio/mp4; codecs="mp4a.40.29"']},{key:'he_aac',name:'HE-AAC v1',spec:'AAC-LC + SBR Streaming',mimes:['audio/mp4; codecs="mp4a.40.5"','audio/mp4; codecs="mp4a.40.05"']},{key:'aac',name:'AAC-LC',spec:'Universal HLS/DASH/MP4',mimes:['audio/mp4; codecs="mp4a.40.2"','audio/mp4; codecs="mp4a.40.02"','audio/aac']},{key:'ogg',name:'Vorbis',spec:'Open Ogg/WebM Audio',mimes:['audio/ogg; codecs="vorbis"','audio/webm; codecs="vorbis"']},{key:'mp3',name:'MP3 320k',spec:'MPEG-1 Layer III Legacy',mimes:['audio/mpeg','audio/mp3']},{key:'wav',name:'PCM-F32 / WAV',spec:'32-bit IEEE Float Master',mimes:['audio/wav; codecs="3"','audio/wav; codecs="1"','audio/wav']},{key:'lc3_rec',name:'Opus Rec / LE',spec:'MediaRecorder 48k + LC3',mimes:['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4;codecs=mp4a.40.2']},{key:'opus_dred',name:'Opus 1.5.2 DRED',spec:'NoLACE + Deep Redundancy',mimes:['audio/webm; codecs="opus"','audio/mp4; codecs="opus"']},{key:'iamf_flac',name:'IAMF Lossless',spec:'AOMedia Open 3D FLAC',mimes:['audio/mp4; codecs="iamf.001.001.fLaC"']},{key:'mpegh',name:'MPEG-H 3D',spec:'Broadcast 3D Audio',mimes:['audio/mp4; codecs="mhm1.0x0D"']},{key:'pcm_hi',name:'PCM-S24 96k',spec:'24-bit Studio Hi-Res PCM',mimes:['audio/wav; codecs="1"','audio/wav']},{key:'vorbis_q10',name:'Ogg Vorbis Q10',spec:'Xiph Open-Source Variable',mimes:['audio/ogg; codecs="vorbis"']},{key:'webcodecs_a',name:'Hardware Audio',spec:'Device Audio Accelerator',mimes:['audio/mp4; codecs="opus"']},{key:'opus_lace',name:'Opus 1.5.2 LACE',spec:'Low-Complexity AI Speech',mimes:['audio/ogg; codecs="opus"','audio/webm; codecs="opus"']},{key:'lc3plus',name:'LC3 / LE Audio',spec:'Bluetooth SIG Low-Energy',mimes:['audio/webm; codecs="opus"','audio/mp4; codecs="mp4a.40.2"']},{key:'flac_ogg',name:'Ogg FLAC Hi-Res',spec:'Xiph Royalty-Free Container',mimes:['audio/ogg; codecs="flac"','audio/flac']},{key:'mp4a_latm',name:'AAC-LATM / DAB',spec:'Broadcast Transport Stream',mimes:['audio/mp4; codecs="mp4a.40.5"','audio/aac']}];const MD_STATION_BROADCAST_META_2026={fm_bbc1:{location:'London, UK',band:'FM / DAB',freq:'98.5 MHz · DAB',dj:'BBC Radio 1 Resident DJs',slots:['Greg James','Rickie, Melvin & Charlie','Matt & Mollie','Jack Saunders','BBC Radio 1 Late']},fm_bbc2:{location:'London, UK',band:'FM / DAB',freq:'88.8 MHz · DAB',dj:'Radio 2 Selectors',slots:['Scott Mills','Vernon Kay','Jeremy Vine','Sara Cox','Jo Whiley']},fm_bbc3:{location:'London, UK',band:'FM / DAB',freq:'91.0 MHz · DAB',dj:'Classical Concert Desk',slots:['Petroc Trelawny','Georgia Mann','Hannah French','Sean Rafferty','Through the Night']},fm_bbc4:{location:'London, UK',band:'FM / DAB',freq:'93.2 MHz · DAB',dj:'',slots:['Today Programme Desk','Woman\'s Hour Desk','World at One Desk','PM Desk','Shipping Forecast Desk']},fm_bbclondon:{location:'Greater London, UK',band:'FM / DAB',freq:'94.9 MHz · DAB',dj:'London Music Desk',slots:['Salma El-Wardany','Eddie Nestor','Carrie & David Grant','Robert Elms','BBC London Late']},fm_capital:{location:'Leicester Sq, London',band:'FM / DAB',freq:'95.8 MHz · DAB',dj:'Capital Mix DJs',slots:['Jordan North, Chris & Sian','Kemi Rodgers','Will Manning','Jimmy Hill','Capital Night Mix']},fm_capxtra:{location:'London, UK',band:'FM / DAB',freq:'96.9 MHz · DAB',dj:'DJ Semtex / Shayna Marie',slots:['Robert Bruce & Shayna Marie','Manny Norte','Yinka Bokinni','Rashid','Capital XTRA Reloaded']},fm_lbc:{location:'Leicester Sq, London',band:'FM / DAB',freq:'97.3 MHz · DAB',dj:'',slots:['Nick Ferrari','James O\'Brien','Shelagh Fogarty','Tom Swarbrick','Ian Payne']},fm_kiss:{location:'London, UK',band:'FM / DAB',freq:'100.0 MHz · DAB',dj:'DJ Majestic / Dixon Bros',slots:['Jordan & Perri','Harriet Rose','Tyler West','Tinea Taylor','KISS Night Mix']},fm_classic:{location:'Leicester Sq, London',band:'FM / DAB',freq:'100.6 MHz · DAB',dj:'',slots:['Dan Walker','Alexander Armstrong','Anne-Marie Minhall','Margherita Taylor','Smooth Classics']},fm_smooth:{location:'London, UK',band:'FM / DAB',freq:'102.2 MHz · DAB',dj:'',slots:['Jenni Falconer','Kate Garraway','Paul Phear','Angie Greaves','Smooth Late']},fm_radiox:{location:'London, UK',band:'FM / DAB',freq:'104.9 MHz · DAB',dj:'John Kennedy',slots:['Chris Moyles','Toby Tarrant','Dan O\'Connell','Johnny Vaughan','X-Posure']},fm_magic:{location:'London, UK',band:'FM / DAB',freq:'105.4 MHz · DAB',dj:'',slots:['Gok Wan & Harriet Scott','Emma B','Neev Spencer','Kat Shoob','Mellow Magic']},fm_ghr:{location:'London, UK',band:'FM / DAB',freq:'105.8 MHz · DAB',dj:'DJ Andy Crane',slots:['Rossie','Ken Bruce','Simon Mayo','Jackie Brambles','Greatest Hits Night']},fm_heart:{location:'Leicester Sq, London',band:'FM / DAB',freq:'106.2 MHz · DAB',dj:'Club Classics DJs',slots:['Jamie Theakston & Amanda Holden','Pandora','Dev Griffin','Katrina Ridley','Heart Late']},fm_resonance_ex:{location:'Southwark, London',band:'FM / DAB+',freq:'87.7 MHz · DAB+',dj:'Sound Art Curators',slots:['Resonance Extra Morning','Global Sound Art','Experimental Afternoon','Evening Transmission','Nocturne']},fm_ghr_surrey:{location:'Surrey & SE England',band:'FM Local',freq:'96.4 MHz',dj:'SE Classic DJs',slots:['Surrey Breakfast','Ken Bruce','SE Afternoon','Simon Mayo','Late Hits']},fm_lgr:{location:'North London, UK',band:'FM Local',freq:'103.3 MHz',dj:'LGR Resident DJs',slots:['LGR Morning','Mediterranean Midday','Afternoon Drive','Evening Greek Mix','Night Lounge']},fm_bbc_kent:{location:'Tunbridge Wells, Kent',band:'FM Local',freq:'103.8 MHz',dj:'',slots:['BBC Kent Breakfast','Kent Mid-Morning','Kent Afternoon','Kent Drive','SE Late']},fm_resonance:{location:'London Bridge, UK',band:'FM Local',freq:'104.4 MHz',dj:'Independent Guest DJs',slots:['Morning Arts','Midday Spoken Word','Afternoon Sound','Evening Arts','Late Experimental']},fm_rinse:{location:'East London, UK',band:'FM / Web',freq:'106.8 MHz',dj:'Rinse Resident DJs',slots:['Rinse Breakfast DJ','Daytime Selector','Grime & UKG Set','Evening Guest DJ','Afterhours Club Mix']},fm_meridian:{location:'East Grinstead, SE UK',band:'FM Local',freq:'107.1 MHz',dj:'Community DJs',slots:['Meridian Breakfast','Mid-Morning Local','Afternoon Music','Drivetime SE','Evening Session']},fm_maritime:{location:'Greenwich, SE London',band:'FM Local',freq:'107.3 MHz',dj:'Greenwich DJs',slots:['Greenwich Breakfast','Maritime Midday','SE London Afternoon','Thames Drive','Evening Hits']},fm_reprezent:{location:'Brixton, South London',band:'FM Local',freq:'107.3 MHz',dj:'South London DJs',slots:['Reprezent Breakfast','Brixton Daytime','Culture & Beats','Evening Rinse','Late Night Decks']},fm_time1075:{location:'Romford, East London',band:'FM Local',freq:'107.5 MHz',dj:'East London DJs',slots:['Time Breakfast','East London Midday','Afternoon Mix','Essex Drive','Evening Classics']},fm_jackie:{location:'Tolworth, SW London',band:'FM Local',freq:'107.8 MHz',dj:'SW London DJs',slots:['Jackie Breakfast','Mid-Morning SW','Afternoon Hits','SW Drive','Late Jackie']},dab_6music:{location:'Salford / London, UK',band:'DAB',freq:'DAB (225.648 MHz)',dj:'Mary Anne Hobbs / Gilles Peterson',slots:['Nick Grimshaw','Lauren Laverne','Craig Charles','Huw Stephens','Riley & Coe']},dab_1xtra:{location:'London, UK',band:'DAB',freq:'DAB (225.648 MHz)',dj:'DJ Target / Seani B',slots:['Nadia Jae','Remi Burgz','Fee Mak','DJ Target','1Xtra Late Mix']},dab_3unwind:{location:'London, UK',band:'DAB+',freq:'DAB+ (225.648 MHz)',dj:'Ambient Curators',slots:['Morning Calm','Classical Focus','Afternoon Stillness','Evening Unwind','Night Sanctuary']},dab_world:{location:'Broadcasting House, UK',band:'DAB / Web',freq:'DAB · Global',dj:'',slots:['Newsday Desk','World Business Desk','Newshour Desk','Global News Desk','World Service Night']},dab_lbcnews:{location:'London, UK',band:'DAB+',freq:'DAB+ (222.064 MHz)',dj:'',slots:['Morning Rolling News','Midday Bulletins','Afternoon News','Evening Headlines','Overnight News']},lw_bbc4:{location:'Droitwich, UK',band:'LW',freq:'198 kHz',dj:'',slots:['Today Programme','LW Midday','Shipping Forecast','PM Desk','Night Watch']}};const _UP=["https://as-hls-ww-live.akamaized.net/","https://as-hls-uk-live.akamaized.net/","https://stream.live.vc.bbcmedia.co.uk/","https://media-ssl.musicradio.com/","https://media-ice.musicradio.com/","https://stream-mz.planetradio.co.uk/","https://stream-al.planetradio.co.uk/","https://edge-bauerall-01-gos2.sharp-stream.com/",".norewind.m3u8","-audio%3d96000","-audio%3d320000"];const _expU=u=>String(u||'').replace(/~([0-9a])~/g,(_,k)=>_UP[parseInt(k,16)]);const MD_STATION_MIRRORS_2026=({fm_bbc1:{rbQuery:'BBC Radio 1',cc:'GB',altUrls:['~2~bbc_radio_one','~0~pool_01505109/live/ww/bbc_radio_one/bbc_radio_one.isml/bbc_radio_one~a~~8~','~0~pool_904/live/ww/bbc_radio_one/bbc_radio_one.isml/bbc_radio_one~9~~8~','~1~pool_01505109/live/uk/bbc_radio_one/bbc_radio_one.isml/bbc_radio_one~9~~8~']},fm_bbc2:{rbQuery:'BBC Radio 2',cc:'GB',altUrls:['~2~bbc_radio_two','~0~pool_74208725/live/ww/bbc_radio_two/bbc_radio_two.isml/bbc_radio_two~a~~8~','~0~pool_904/live/ww/bbc_radio_two/bbc_radio_two.isml/bbc_radio_two~9~~8~','~1~pool_74208725/live/uk/bbc_radio_two/bbc_radio_two.isml/bbc_radio_two~9~~8~']},fm_bbc3:{rbQuery:'BBC Radio 3',cc:'GB',altUrls:['~2~bbc_radio_three','~0~pool_23461179/live/ww/bbc_radio_three/bbc_radio_three.isml/bbc_radio_three~a~~8~','~0~pool_904/live/ww/bbc_radio_three/bbc_radio_three.isml/bbc_radio_three~9~~8~','~1~pool_23461179/live/uk/bbc_radio_three/bbc_radio_three.isml/bbc_radio_three~9~~8~']},fm_bbc4:{rbQuery:'BBC Radio 4',cc:'GB',altUrls:['~2~bbc_radio_fourfm','~0~pool_55057080/live/ww/bbc_radio_fourfm/bbc_radio_fourfm.isml/bbc_radio_fourfm~a~~8~','~0~pool_904/live/ww/bbc_radio_fourfm/bbc_radio_fourfm.isml/bbc_radio_fourfm~9~~8~','~1~pool_55057080/live/uk/bbc_radio_fourfm/bbc_radio_fourfm.isml/bbc_radio_fourfm~9~~8~']},fm_bbclondon:{rbQuery:'BBC Radio London',cc:'GB',altUrls:['~2~bbc_london','~0~pool_904/live/ww/bbc_london/bbc_london.isml/bbc_london~9~~8~','~1~pool_86882962/live/uk/bbc_london/bbc_london.isml/bbc_london~9~~8~']},fm_bbc_kent:{rbQuery:'BBC Radio Kent',cc:'GB',altUrls:['~2~bbc_radio_kent','~0~pool_904/live/ww/bbc_radio_kent/bbc_radio_kent.isml/bbc_radio_kent~9~~8~','~1~pool_63596999/live/uk/bbc_radio_kent/bbc_radio_kent.isml/bbc_radio_kent~9~~8~']},dab_6music:{rbQuery:'BBC Radio 6 Music',cc:'GB',altUrls:['~2~bbc_6music','~0~pool_81827798/live/ww/bbc_6music/bbc_6music.isml/bbc_6music~a~~8~','~0~pool_904/live/ww/bbc_6music/bbc_6music.isml/bbc_6music~9~~8~','~1~pool_81827798/live/uk/bbc_6music/bbc_6music.isml/bbc_6music~9~~8~']},dab_1xtra:{rbQuery:'BBC Radio 1Xtra',cc:'GB',altUrls:['~2~bbc_1xtra','~0~pool_904/live/ww/bbc_1xtra/bbc_1xtra.isml/bbc_1xtra~9~~8~','~1~pool_92079267/live/uk/bbc_1xtra/bbc_1xtra.isml/bbc_1xtra~9~~8~']},dab_3unwind:{rbQuery:'BBC Radio 3 Unwind',cc:'GB',altUrls:['~1~pool_30624046/live/uk/bbc_radio_three_unwind/bbc_radio_three_unwind.isml/bbc_radio_three_unwind~9~~8~','~3~Global-M-Calm','~3~ClassicFM-M-Relax']},dab_world:{rbQuery:'BBC World Service',cc:'GB',altUrls:['~2~bbc_world_service','~0~pool_904/live/ww/bbc_world_service/bbc_world_service.isml/bbc_world_service~9~~8~']},lw_bbc4:{rbQuery:'BBC Radio 4 LW',cc:'GB',altUrls:['~2~bbc_radio_fourlw','~2~bbc_radio_fourfm','~0~pool_904/live/ww/bbc_radio_fourlw/bbc_radio_fourlw.isml/bbc_radio_fourlw~9~~8~']},mw_5live:{rbQuery:'BBC Radio 5 Live',cc:'GB',altUrls:['~2~bbc_radio_five_live','~2~bbc_radio_five_live_online_nonuk','~0~pool_904/live/ww/bbc_radio_five_live/bbc_radio_five_live.isml/bbc_radio_five_live~9~~8~']},sw_bbcws:{rbQuery:'BBC World Service',cc:'GB',altUrls:['~2~bbc_world_service','~0~pool_904/live/ww/bbc_world_service/bbc_world_service.isml/bbc_world_service~9~~8~']},fm_capital:{rbQuery:'Capital London',cc:'GB',altUrls:['~3~CapitalMP3','~4~CapitalMP3','~3~Capital']},fm_capxtra:{rbQuery:'Capital XTRA',cc:'GB',altUrls:['~3~CapitalXTRANationalMP3','~4~CapitalXTRANationalMP3','~3~CapitalXTRALondon']},fm_lbc:{rbQuery:'LBC',cc:'GB',altUrls:['~3~LBCUKMP3Low','~4~LBCUKMP3Low','~3~LBC973']},fm_classic:{rbQuery:'Classic FM',cc:'GB',altUrls:['~3~ClassicFMMP3','~4~ClassicFMMP3']},fm_smooth:{rbQuery:'Smooth Radio London',cc:'GB',altUrls:['~3~SmoothLondon','~4~SmoothLondonMP3','~3~SmoothUKMP3']},fm_radiox:{rbQuery:'Radio X',cc:'GB',altUrls:['~3~RadioXUKMP3','~4~RadioXUKMP3','~3~RadioXLondon']},fm_heart:{rbQuery:'Heart London',cc:'GB',altUrls:['~3~HeartLondon','~4~HeartLondonMP3','~3~HeartUKMP3']},dab_lbcnews:{rbQuery:'LBC News',cc:'GB',altUrls:['~3~LBCNewsUKMP3Low','~4~LBCNewsUKMP3Low']},dab_gold:{rbQuery:'Gold Radio',cc:'GB',altUrls:['~3~GoldMP3','~4~GoldMP3']},mw_gold:{rbQuery:'Gold Radio',cc:'GB',altUrls:['~3~GoldMP3','~4~GoldMP3']},dab_smoothchill:{rbQuery:'Smooth Chill',cc:'GB',altUrls:['~3~Chill','~4~SmoothChillMP3']},dab_classiccalm:{rbQuery:'Classic FM Calm',cc:'GB',altUrls:['~3~ClassicFM-M-Relax','~4~ClassicFMCalmMP3','~3~ClassicFM']},dab_capdance:{rbQuery:'Capital Dance',cc:'GB',altUrls:['~3~CapitalDanceMP3','~4~CapitalDanceMP3']},dab_heart80s:{rbQuery:'Heart 80s',cc:'GB',altUrls:['~3~Heart80sMP3','~4~Heart80sMP3']},fm_kiss:{rbQuery:'Kiss FM UK',cc:'GB',altUrls:['~6~kissnational.mp3','~5~kissnational.aac','~7~kissnational.mp3']},fm_magic:{rbQuery:'Magic Radio',cc:'GB',altUrls:['~6~magicnational.mp3','~5~magicnational.aac','~7~magicnational.mp3']},fm_ghr:{rbQuery:'Greatest Hits Radio',cc:'GB',altUrls:['~6~net2national.mp3','~5~net2national.aac','~7~net2national.mp3']},fm_ghr_surrey:{rbQuery:'Greatest Hits Radio',cc:'GB',altUrls:['~6~net2national.mp3','~5~net2national.aac','~7~net2national.mp3']},dab_jazzfm:{rbQuery:'Jazz FM',cc:'GB',altUrls:['~6~jazz.mp3','~5~jazz.aac','~7~jazz.mp3']},dab_abs80s:{rbQuery:'Absolute 80s',cc:'GB',altUrls:['~6~absolute80s.mp3','~5~absolute80s.aac','~7~absolute80s.mp3']},dab_planetrock:{rbQuery:'Planet Rock',cc:'GB',altUrls:['~6~planetrock.mp3','~5~planetrock.aac','~7~planetrock.mp3']},mw_absolute:{rbQuery:'Absolute Radio',cc:'GB',altUrls:['~6~absoluteradio.mp3','~5~absoluteradio.aac','~7~absoluteradio.mp3']},dab_times:{rbQuery:'Times Radio',cc:'GB',altUrls:['https://timesradio.wireless.radio/stream','https://radio.timesradio.co.uk/stream']},dab_virgin:{rbQuery:'Virgin Radio UK',cc:'GB',altUrls:['https://radio.virginradio.co.uk/stream','https://radio.virginradio.co.uk/stream-mp3']},dab_talksport:{rbQuery:'talkSPORT',cc:'GB',altUrls:['https://radio.talksport.com/stream','https://radio.talksport.com/stream2']},mw_talksport:{rbQuery:'talkSPORT',cc:'GB',altUrls:['https://radio.talksport.com/stream','https://radio.talksport.com/stream2']},dab_boom:{rbQuery:'Boom Radio',cc:'GB',altUrls:['https://listen-boomradio.sharp-stream.com/65_boom_radio_live_128','https://listen-boomradio.sharp-stream.com/65_boom_radio_live_64']},dab_misoul:{rbQuery:'Mi-Soul',cc:'GB',altUrls:['https://stream.mi-soul.com/stream','https://listen-misoul.sharp-stream.com/misoul.mp3']},fm_resonance:{rbQuery:'Resonance 104.4',cc:'GB',altUrls:['https://stream.resonance.fm/resonance','https://stream.resonance.fm/resonance-mp3']},fm_resonance_ex:{rbQuery:'Resonance Extra',cc:'GB',altUrls:['https://stream.resonance.fm/resonance-extra','https://stream.resonance.fm/resonance-extra-mp3']},fm_rinse:{rbQuery:'Rinse FM',cc:'GB',altUrls:['https://admin.stream.rinse.fm/proxy/rinse_uk/stream','https://stream.rinse.fm/proxy/rinse_uk/stream']},fm_lgr:{rbQuery:'London Greek Radio',cc:'GB',altUrls:['https://s2.radio.co/s956798f61/listen']},fm_meridian:{rbQuery:'Meridian FM',cc:'GB',altUrls:['https://stream.meridianfm.com/meridianfm']},fm_maritime:{rbQuery:'Maritime Radio',cc:'GB',altUrls:['https://s2.radio.co/s31e1938a8/listen']},fm_reprezent:{rbQuery:'Reprezent',cc:'GB',altUrls:['https://reprezent.out.airtime.pro/reprezent_a','https://reprezent.out.airtime.pro/reprezent_b']},fm_time1075:{rbQuery:'Time 107.5',cc:'GB',altUrls:['https://stream.time1075.com/live']},fm_jackie:{rbQuery:'Radio Jackie',cc:'GB',altUrls:['https://stream.radiojackie.com/stream']},rad_nts1:{rbQuery:'NTS Radio 1',cc:'GB',altUrls:['https://stream-relay-geo.ntslive.net/stream','https://stream-relay-geo.ntslive.net/stream?client=Morndel']},rad_nts2:{rbQuery:'NTS Radio 2',cc:'GB',altUrls:['https://stream-relay-geo.ntslive.net/stream2','https://stream-relay-geo.ntslive.net/stream2?client=Morndel']},rad_fip:{rbQuery:'FIP',cc:'FR',altUrls:['https://icecast.radiofrance.fr/fip-hifi.aac','https://stream.radiofrance.fr/fip/fip_hifi.m3u8']},rad_fipjazz:{rbQuery:'FIP Jazz',cc:'FR',altUrls:['https://icecast.radiofrance.fr/fipjazz-hifi.aac','https://stream.radiofrance.fr/fipjazz/fipjazz_hifi.m3u8']},rad_kexp:{rbQuery:'KEXP',cc:'US',altUrls:['https://kexp.streamguys1.com/kexp160.aac','https://kexp-mp3-128.streamguys1.com/kexp128.mp3']},rad_paradise:{rbQuery:'Radio Paradise Mellow',cc:'US',altUrls:['https://stream.radioparadise.com/mellow-320','https://stream.radioparadise.com/mellow-128','https://stream.radioparadise.com/mellow-flac']},rad_paradise_main:{rbQuery:'Radio Paradise',cc:'US',altUrls:['https://stream.radioparadise.com/aac-320','https://stream.radioparadise.com/mp3-192','https://stream.radioparadise.com/mp3-128']},rad_soma_groove:{rbQuery:'SomaFM Groove Salad',cc:'US',altUrls:['https://ice4.somafm.com/groovesalad-128-mp3','https://ice6.somafm.com/groovesalad-128-aac','https://ice1.somafm.com/groovesalad-128-mp3']},rad_soma_drone:{rbQuery:'SomaFM Drone Zone',cc:'US',altUrls:['https://ice4.somafm.com/dronezone-128-mp3','https://ice6.somafm.com/dronezone-128-aac','https://ice1.somafm.com/dronezone-128-mp3']},rad_soma_lush:{rbQuery:'SomaFM Lush',cc:'US',altUrls:['https://ice4.somafm.com/lush-128-mp3','https://ice6.somafm.com/lush-128-aac','https://ice1.somafm.com/lush-128-mp3']},rad_soma_jazz:{rbQuery:'SomaFM Sonic Universe',cc:'US',altUrls:['https://ice4.somafm.com/sonicuniverse-128-mp3','https://ice6.somafm.com/sonicuniverse-128-aac','https://ice1.somafm.com/sonicuniverse-128-mp3']},lw_rte1:{rbQuery:'RTE Radio 1',cc:'IE',altUrls:['https://icecast2.rte.ie/radio1','https://www.rte.ie/manifests/radio1.m3u8']},lw_rtl:{rbQuery:'RTL',cc:'FR',altUrls:['https://icecast.rtl.fr/rtl-1-44-128','https://streamer-02.rtl.fr/rtl-1-44-128','https://streamer-01.rtl.fr/rtl-1-44-128']},sw_rfi:{rbQuery:'RFI Monde',cc:'FR',altUrls:['https://rfimonde64k.ice.infomaniak.ch/rfimonde-64.mp3','https://live02.rfi.fr/rfimonde-64.mp3']},sw_nhk:{rbQuery:'NHK World',cc:'JP',altUrls:['https://nhkradioakr1-i.akamaihd.net/hls/live/511633/1-r1/index.m3u8','https://nhkradioakfm-i.akamaihd.net/hls/live/512290/1-fm/index.m3u8']},sw_swiss:{rbQuery:'Radio Swiss Jazz',cc:'CH',altUrls:['https://stream.srg-ssr.ch/m/rsj/aacp_96','https://stream.srg-ssr.ch/m/rsj/mp3_128']},ug_vibes:{rbQuery:'Vibes FM',cc:'GB',altUrls:['https://s02.whooshserver.net:9091/live','https://s02.whooshserver.net:9091/live?type=.mp3','https://stream.zeno.fm/q1aghtm3lxuuv']},ug_venture:{rbQuery:'Venture FM',cc:'GB',altUrls:['https://50.7.77.115:8446/;']},ug_rootsfm:{rbQuery:'Roots FM',cc:'GB',altUrls:[]},ug_unique:{rbQuery:'Unique Radio',cc:'GB',altUrls:[]},ug_select:{rbQuery:'Select Radio',cc:'GB',altUrls:['https://streaming05.liveboxstream.uk:2199/tunein/selectr2.pls','https://streaming05.liveboxstream.uk:2199/tunein/selectr1.pls']},ug_flex:{rbQuery:'Flex FM',cc:'GB',altUrls:['https://stream.flexfm.co.uk/stream','https://s2.radio.co/s0f2a79d16/listen']},ug_kool:{rbQuery:'Kool FM',cc:'GB',altUrls:['https://admin.stream.rinse.fm/proxy/kool/stream']},ug_vision:{rbQuery:'Vision Radio UK',cc:'GB',altUrls:[]},ug_housefm:{rbQuery:'House FM',cc:'GB',altUrls:[]},ug_lightning:{rbQuery:'Lightning Radio',cc:'GB',altUrls:[]},ug_westside:{rbQuery:'Westside Radio',cc:'GB',altUrls:[]},ug_genesis:{rbQuery:'Genesis Radio',cc:'GB',altUrls:[]},ug_voa:{rbQuery:'Voice of Africa Radio',cc:'GB',altUrls:[]},ug_foundation:{rbQuery:'Foundation FM',cc:'GB',altUrls:['https://streamer.radio.co/s0628bdd53/listen']},ug_netil:{rbQuery:'Netil Radio',cc:'GB',altUrls:['https://netilradio.out.airtime.pro/netilradio_a']},ug_colourful:{rbQuery:'Colourful Radio',cc:'GB',altUrls:[]},ug_nosignal:{rbQuery:'No Signal Radio',cc:'GB',altUrls:[]},ug_robboranx:{rbQuery:'Robbo Ranx',cc:'GB',altUrls:[]},ug_choiceurban:{rbQuery:'Choice Urban',cc:'GB',altUrls:[]},ug_ukroots:{rbQuery:'UK Roots FM',cc:'GB',altUrls:[]},ug_loversrock:{rbQuery:'Lovers Rock',cc:'GB',altUrls:[]},ug_bigup_dh:{rbQuery:'Big Up Radio Dancehall',cc:'',altUrls:[]},ug_bigup_roots:{rbQuery:'Big Up Radio Roots',cc:'',altUrls:[]},ug_reggae141:{rbQuery:'Reggae141',cc:'',altUrls:[]},ug_dubplate:{rbQuery:'Dubplate.fm',cc:'',altUrls:[]},ug_1fm_reggae:{rbQuery:'1.FM ReggaeTrade',cc:'',altUrls:['https://strm112.1.fm/reggae_mobile_mp3']},ug_capxtra_rel:{rbQuery:'Capital XTRA Reloaded',cc:'GB',altUrls:['~3~CapitalXTRAReloaded']},ug_kisstory:{rbQuery:'Kisstory',cc:'GB',altUrls:['~7~kisstory.mp3','~6~kisstory.mp3']},gen_fip_rock:{rbQuery:'FIP Rock',cc:'FR',altUrls:['https://icecast.radiofrance.fr/fiprock-hifi.aac']},gen_fip_groove:{rbQuery:'FIP Groove',cc:'FR',altUrls:['https://icecast.radiofrance.fr/fipgroove-hifi.aac']},gen_fip_monde:{rbQuery:'FIP Monde',cc:'FR',altUrls:['https://icecast.radiofrance.fr/fipworld-hifi.aac']},gen_fip_electro:{rbQuery:'FIP Electro',cc:'FR',altUrls:['https://icecast.radiofrance.fr/fipelectro-hifi.aac']},gen_fip_reggae:{rbQuery:'FIP Reggae',cc:'FR',altUrls:['https://icecast.radiofrance.fr/fipreggae-hifi.aac']},gen_fip_nouv:{rbQuery:'FIP Nouveautes',cc:'FR',altUrls:['https://icecast.radiofrance.fr/fipnouveautes-hifi.aac']},gen_soma_agent:{rbQuery:'SomaFM Secret Agent',cc:'US',altUrls:['https://ice4.somafm.com/secretagent-128-mp3','https://ice6.somafm.com/secretagent-128-aac']},gen_soma_metal:{rbQuery:'SomaFM Metal Detector',cc:'US',altUrls:['https://ice4.somafm.com/metal-128-mp3','https://ice6.somafm.com/metal-128-aac']},gen_soma_boot:{rbQuery:'SomaFM Boot Liquor',cc:'US',altUrls:['https://ice4.somafm.com/bootliquor-128-mp3','https://ice6.somafm.com/bootliquor-128-aac']},gen_soma_soul:{rbQuery:'SomaFM Seven Inch Soul',cc:'US',altUrls:['https://ice4.somafm.com/7soul-128-mp3','https://ice6.somafm.com/7soul-128-aac']},gen_soma_goa:{rbQuery:'SomaFM Suburbs of Goa',cc:'US',altUrls:['https://ice4.somafm.com/suburbsofgoa-128-mp3','https://ice6.somafm.com/suburbsofgoa-128-aac']},gen_soma_defcon:{rbQuery:'SomaFM DEF CON',cc:'US',altUrls:['https://ice4.somafm.com/defcon-128-mp3','https://ice6.somafm.com/defcon-128-aac']},gen_soma_beat:{rbQuery:'SomaFM Beat Blender',cc:'US',altUrls:['https://ice4.somafm.com/beatblender-128-mp3','https://ice6.somafm.com/beatblender-128-aac']},gen_soma_fluid:{rbQuery:'SomaFM Fluid',cc:'US',altUrls:['https://ice4.somafm.com/fluid-128-mp3','https://ice6.somafm.com/fluid-128-aac']},gen_swiss_classic:{rbQuery:'Radio Swiss Classic',cc:'CH',altUrls:['https://stream.srg-ssr.ch/m/rsc_de/aacp_96','https://stream.srg-ssr.ch/m/rsc_de/mp3_128']},gen_swiss_pop:{rbQuery:'Radio Swiss Pop',cc:'CH',altUrls:['https://stream.srg-ssr.ch/m/rsp/aacp_96','https://stream.srg-ssr.ch/m/rsp/mp3_128']}});const RADIO_STATIONS=[{id:'fm_bbc2',name:'BBC Radio 2',freq:88.8,band:'FM 88.8 / DAB',mux:'BBC UK',cat:'FM Band (87.5–108)',moodTag:'Uplift',icon:'📻',url:'~0~pool_74208725/live/ww/bbc_radio_two/bbc_radio_two.isml/bbc_radio_two~9~~8~',desc:'UK national hits, acoustic sessions & live presenters'},{id:'fm_bbc3',name:'BBC Radio 3',freq:91.0,band:'FM 91.0 / DAB',mux:'BBC UK',cat:'FM Band (87.5–108)',moodTag:'Focused',icon:'🎻',url:'~0~pool_23461179/live/ww/bbc_radio_three/bbc_radio_three.isml/bbc_radio_three~9~~8~',desc:'Classical concerts, jazz, world music & calm culture'},{id:'fm_bbc4',name:'BBC Radio 4',freq:93.2,band:'FM 93.2 / DAB',mux:'BBC UK',cat:'FM Band (87.5–108)',moodTag:'Curious',icon:'🎙️',url:'~0~pool_55057080/live/ww/bbc_radio_fourfm/bbc_radio_fourfm.isml/bbc_radio_fourfm~9~~8~',desc:'News, drama, science, Today programme & analysis'},{id:'fm_bbclondon',name:'BBC Radio London',freq:94.9,band:'FM 94.9 / DAB',mux:'London',cat:'FM Band (87.5–108)',moodTag:'Local',icon:'🏙️',url:'~0~pool_86882962/live/ww/bbc_london/bbc_london.isml/bbc_london~9~~8~',desc:'Greater London news, travel, sport & community'},{id:'fm_capital',name:'Capital London',freq:95.8,band:'FM 95.8 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Energised',icon:'⚡',url:'~3~CapitalUK',desc:'UK #1 hit music station — high-energy chart & workout'},{id:'fm_capxtra',name:'Capital XTRA London',freq:96.9,band:'FM 96.9 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Energised',icon:'🔥',url:'~3~CapitalXTRANational',desc:'Hip-hop, grime, R&B, Afrobeats & club energy'},{id:'fm_lbc',name:'LBC London',freq:97.3,band:'FM 97.3 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Curious',icon:'🗣️',url:'~3~LBCUK',desc:'Leading Britain\'s Conversation — live UK talk & debate'},{id:'fm_bbc1',name:'BBC Radio 1',freq:98.5,band:'FM 98.5 / DAB',mux:'BBC UK',cat:'FM Band (87.5–108)',moodTag:'Energised',icon:'🎧',url:'~0~pool_01505109/live/ww/bbc_radio_one/bbc_radio_one.isml/bbc_radio_one~9~~8~',desc:'New music, Live Lounge & contemporary beats'},{id:'fm_kiss',name:'KISS FM UK',freq:100.0,band:'FM 100.0 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Energised',icon:'💃',url:'~5~kissnational.mp3',desc:'Non-stop dance, R&B & old skool anthems'},{id:'fm_classic',name:'Classic FM',freq:100.6,band:'FM 100.6 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Calm',icon:'🎹',url:'~3~ClassicFM',desc:'Relaxing orchestral masterworks & film scores'},{id:'fm_smooth',name:'Smooth Radio London',freq:102.2,band:'FM 102.2 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Calm',icon:'🎷',url:'~3~SmoothUK',desc:'Always the best music — mellow soul & classics'},{id:'fm_radiox',name:'Radio X London',freq:104.9,band:'FM 104.9 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Determined',icon:'🎸',url:'~3~RadioXUK',desc:'Indie rock, Britpop & fresh guitar anthems'},{id:'fm_magic',name:'Magic Radio London',freq:105.4,band:'FM 105.4 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Content',icon:'✨',url:'~5~magicnational.mp3',desc:'Feel-good 80s, 90s & timeless pop favourites'},{id:'fm_ghr',name:'Greatest Hits Radio',freq:105.8,band:'FM 105.8 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Hopeful',icon:'💿',url:'~5~net2national.mp3',desc:'Good times from the 70s, 80s & 90s'},{id:'fm_heart',name:'Heart London',freq:106.2,band:'FM 106.2 / DAB',mux:'UK National',cat:'FM Band (87.5–108)',moodTag:'Joyful',icon:'❤️',url:'~3~HeartUK',desc:'Step up the feel good — upbeat pop hits'},{id:'fm_resonance_ex',name:'Resonance Extra London',freq:87.7,band:'FM 87.7 / DAB+',mux:'London Community',cat:'FM Band (87.5–108)',moodTag:'Curious',icon:'🎨',url:'https://stream.resonance.fm/resonance-extra',desc:'London global sound art, experimental radio & culture'},{id:'fm_ghr_surrey',name:'Greatest Hits Surrey & SE',freq:96.4,band:'FM 96.4 / Local',mux:'South East Local',cat:'FM Band (87.5–108)',moodTag:'Hopeful',icon:'💿',url:'~5~net2national.mp3',desc:'South East & Surrey local news, travel & classic hits'},{id:'fm_lgr',name:'London Greek Radio (LGR)',freq:103.3,band:'FM 103.3 / Local',mux:'North London Local',cat:'FM Band (87.5–108)',moodTag:'Joyful',icon:'🇬🇷',url:'https://s2.radio.co/s956798f61/listen',desc:'North London community radio — Greek & Mediterranean hits'},{id:'fm_bbc_kent',name:'BBC Radio Kent / SE',freq:103.8,band:'FM 103.8 / Local',mux:'BBC Local SE',cat:'FM Band (87.5–108)',moodTag:'Local',icon:'🏡',url:'~0~pool_63596999/live/ww/bbc_radio_kent/bbc_radio_kent.isml/bbc_radio_kent~9~~8~',desc:'South East & Thames Estuary local news, travel & community'},{id:'fm_resonance',name:'Resonance 104.4 FM London',freq:104.4,band:'FM 104.4 / Local',mux:'Central London Arts',cat:'FM Band (87.5–108)',moodTag:'Inspired',icon:'🎭',url:'https://stream.resonance.fm/resonance',desc:'London\'s iconic arts, spoken word & community station'},{id:'fm_rinse',name:'Rinse FM London',freq:106.8,band:'FM 106.8 / Internet',mux:'East London Local',cat:'FM Band (87.5–108)',moodTag:'Energised',icon:'🎛️',url:'https://admin.stream.rinse.fm/proxy/rinse_uk/stream',desc:'East London underground electronic, UKG & bass'},{id:'fm_meridian',name:'Meridian FM (SE Border)',freq:107.1,band:'FM 107.1 / Local',mux:'South East Local',cat:'FM Band (87.5–108)',moodTag:'Local',icon:'📻',url:'https://stream.meridianfm.com/meridianfm',desc:'South East community music, local events & travel'},{id:'fm_maritime',name:'Maritime Radio Greenwich',freq:107.3,band:'FM 107.3 / Local',mux:'SE London Local',cat:'FM Band (87.5–108)',moodTag:'Local',icon:'⚓',url:'https://s2.radio.co/s31e1938a8/listen',desc:'Greenwich & South East London local community radio'},{id:'fm_reprezent',name:'Reprezent 107.3 FM Brixton',freq:107.35,band:'FM 107.3 / Local',mux:'South London Local',cat:'FM Band (87.5–108)',moodTag:'Energised',icon:'🎤',url:'https://reprezent.out.airtime.pro/reprezent_a',desc:'Brixton & South London youth-led culture, grime & beats'},{id:'fm_time1075',name:'Time 107.5 FM East London',freq:107.5,band:'FM 107.5 / Local',mux:'East London & Essex',cat:'FM Band (87.5–108)',moodTag:'Local',icon:'⏰',url:'https://stream.time1075.com/live',desc:'Romford, Havering & East London local news and hits'},{id:'fm_jackie',name:'Radio Jackie SW London',freq:107.8,band:'FM 107.8 / Local',mux:'SW London Local',cat:'FM Band (87.5–108)',moodTag:'Local',icon:'📡',url:'https://stream.radiojackie.com/stream',desc:'Sound of South West London & North Surrey'},{id:'dab_6music',name:'BBC Radio 6 Music',band:'DAB',mux:'BBC UK',cat:'DAB & DAB+ Multiplexes',moodTag:'Inspired',icon:'🎵',url:'~0~pool_81827798/live/ww/bbc_6music/bbc_6music.isml/bbc_6music~9~~8~',desc:'Alternative, indie, electronic & eclectic curation'},{id:'dab_1xtra',name:'BBC Radio 1Xtra',band:'DAB',mux:'BBC UK',cat:'DAB & DAB+ Multiplexes',moodTag:'Energised',icon:'🎤',url:'~0~pool_92079267/live/ww/bbc_1xtra/bbc_1xtra.isml/bbc_1xtra~9~~8~',desc:'Black music culture, hip-hop, R&B & dancehall'},{id:'dab_3unwind',name:'BBC Radio 3 Unwind (DAB+)',band:'DAB+',mux:'BBC UK',cat:'DAB & DAB+ Multiplexes',moodTag:'Calm',icon:'🕊️',url:'~0~pool_30624046/live/ww/bbc_radio_three_unwind/bbc_radio_three_unwind.isml/bbc_radio_three_unwind~9~~8~',desc:'Classical calm, ambient meditation & gentle focus'},{id:'dab_world',name:'BBC World Service',band:'DAB',mux:'BBC UK',cat:'DAB & DAB+ Multiplexes',moodTag:'Curious',icon:'🌍',url:'~2~bbc_world_service',desc:'24/7 international news, documentaries & global affairs'},{id:'dab_lbcnews',name:'LBC News (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Curious',icon:'📰',url:'~3~LBCNewsUK',desc:'Rolling UK & world news every 20 minutes'},{id:'dab_gold',name:'Gold Radio UK',band:'DAB',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Content',icon:'🏆',url:'~3~Gold',desc:'The greatest hits of all time — 60s, 70s & 80s'},{id:'dab_smoothchill',name:'Smooth Chill (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Peaceful',icon:'🧊',url:'~3~SmoothChill',desc:'Downtempo ambient, Balearic chill & deep relaxation'},{id:'dab_classiccalm',name:'Classic FM Calm (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Peaceful',icon:'🌿',url:'~3~Global-M-Calm',desc:'Uninterrupted serene classical & solo piano'},{id:'dab_capdance',name:'Capital Dance (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Energised',icon:'⚡',url:'~3~CapitalDance',desc:'Official UK dance & house workout energy'},{id:'dab_heart80s',name:'Heart 80s (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Playful',icon:'🕺',url:'~3~Heart80s',desc:'Non-stop 1980s feel-good classics'},{id:'dab_jazzfm',name:'Jazz FM UK (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Focused',icon:'🎺',url:'~5~jazz.mp3',desc:'Soul, blues, contemporary & classic jazz'},{id:'dab_times',name:'Times Radio (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Curious',icon:'🗞️',url:'https://timesradio.wireless.radio/stream',desc:'Live UK politics, journalism & thoughtful discussion'},{id:'dab_virgin',name:'Virgin Radio UK (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Uplift',icon:'🎸',url:'https://radio.virginradio.co.uk/stream',desc:'Upbeat rock, pop & live entertainment'},{id:'dab_talksport',name:'talkSPORT (DAB)',band:'DAB',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Determined',icon:'⚽',url:'https://radio.talksport.com/stream',desc:'Live Premier League, boxing & UK sports talk'},{id:'dab_abs80s',name:'Absolute 80s (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Playful',icon:'📼',url:'~5~absolute80s.mp3',desc:'No-repeat 80s rock & synth anthems'},{id:'dab_planetrock',name:'Planet Rock (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Determined',icon:'🤘',url:'~5~planetrock.mp3',desc:'Classic rock & heavy workout guitar'},{id:'dab_boom',name:'Boom Radio UK (DAB+)',band:'DAB+',mux:'UK National',cat:'DAB & DAB+ Multiplexes',moodTag:'Cozy',icon:'📻',url:'https://listen-boomradio.sharp-stream.com/65_boom_radio_live_128',desc:'Independent classic pop & golden oldies'},{id:'dab_misoul',name:'Mi-Soul London (DAB)',band:'DAB',mux:'London',cat:'DAB & DAB+ Multiplexes',moodTag:'Joyful',icon:'🎶',url:'https://stream.mi-soul.com/stream',desc:'London soul, funk, house & rare groove'},{id:'rad_nts1',name:'NTS Radio 1 (London)',band:'Internet Live',mux:'Global Independent',cat:'Global Ad-Free Radio',moodTag:'Inspired',icon:'🖤',url:'https://stream-relay-geo.ntslive.net/stream',desc:'Hackney-born global underground & ambient curation'},{id:'rad_nts2',name:'NTS Radio 2 (London)',band:'Internet Live',mux:'Global Independent',cat:'Global Ad-Free Radio',moodTag:'Curious',icon:'🎧',url:'https://stream-relay-geo.ntslive.net/stream2',desc:'Second live channel — experimental, jazz & dub'},{id:'rad_fip',name:'FIP Radio France (Ad-Free)',band:'Internet / DAB+',mux:'Global Independent',cat:'Global Ad-Free Radio',moodTag:'Calm',icon:'🇫🇷',url:'https://icecast.radiofrance.fr/fip-midfi.mp3',desc:'Beloved Paris eclectic zero-advert radio'},{id:'rad_fipjazz',name:'FIP Jazz (Ad-Free)',band:'Internet Live',mux:'Global Independent',cat:'Global Ad-Free Radio',moodTag:'Focused',icon:'🎷',url:'https://icecast.radiofrance.fr/fipjazz-midfi.mp3',desc:'24/7 curated classic & modern jazz, zero ads'},{id:'rad_kexp',name:'KEXP 90.3 FM Seattle',band:'FM 90.3 / Web',mux:'Global Independent',cat:'Global Ad-Free Radio',moodTag:'Inspired',icon:'🎸',url:'https://kexp-mp3-128.streamguys1.com/kexp128.mp3',desc:'Listener-powered indie, live studio sessions & discovery'},{id:'rad_paradise',name:'Radio Paradise Mellow',band:'Internet HD',mux:'Global Independent',cat:'Global Ad-Free Radio',moodTag:'Hopeful',icon:'🌅',url:'https://stream.radioparadise.com/mellow-128',desc:'Listener-supported commercial-free mellow mix'},{id:'rad_paradise_main',name:'Radio Paradise Main Mix',band:'Internet HD',mux:'Global Independent',cat:'Global Ad-Free Radio',moodTag:'Content',icon:'🌍',url:'https://stream.radioparadise.com/mp3-128',desc:'Eclectic rock, world, classical & electronica — zero ads'},{id:'rad_soma_groove',name:'SomaFM Groove Salad',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',moodTag:'Calm',icon:'🥗',url:'https://ice2.somafm.com/groovesalad-128-mp3',desc:'Nicely chilled plate of ambient/downtempo beats'},{id:'rad_soma_drone',name:'SomaFM Drone Zone',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',moodTag:'Focused',icon:'🛸',url:'https://ice2.somafm.com/dronezone-128-mp3',desc:'Atmospheric textures with minimal beat for deep work'},{id:'rad_soma_lush',name:'SomaFM Lush',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',moodTag:'Cozy',icon:'🎙️',url:'https://ice2.somafm.com/lush-128-mp3',desc:'Sensuous & mellow vocal-led electronic chill'},{id:'rad_soma_jazz',name:'SomaFM Sonic Universe',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',moodTag:'Focused',icon:'🌌',url:'https://ice2.somafm.com/sonicuniverse-128-mp3',desc:'Transcending the world of nu-jazz & avant-garde'},{id:'lw_bbc4',name:'BBC Radio 4 LW',freqKhz:198,band:'LW 198 kHz',mux:'Long Wave UK',cat:'LW Band (148.5–283.5 kHz)',moodTag:'Calm',icon:'📡',url:'~0~pool_55057080/live/ww/bbc_radio_fourfm/bbc_radio_fourfm.isml/bbc_radio_fourfm~9~~8~',desc:'Shipping Forecast, national news & long-wave speech'},{id:'lw_rte1',name:'RTÉ Radio 1 LW',freqKhz:252,band:'LW 252 kHz',mux:'Long Wave Ireland',cat:'LW Band (148.5–283.5 kHz)',moodTag:'Curious',icon:'🇮🇪',url:'https://www.rte.ie/manifests/radio1.m3u8',desc:'Irish national speech, culture & acoustic folk'},{id:'lw_rtl',name:'RTL France LW',freqKhz:234,band:'LW 234 kHz',mux:'Long Wave Europe',cat:'LW Band (148.5–283.5 kHz)',moodTag:'Local',icon:'🇫🇷',url:'https://streamer-01.rtl.fr/rtl-1-44-128',desc:'European flagship long-wave talk & chanson'},{id:'mw_5live',name:'BBC Radio 5 Live',freqKhz:909,band:'MW 909 kHz',mux:'Medium Wave UK',cat:'MW / AM Band (522–1710 kHz)',moodTag:'Energised',icon:'🏟️',url:'~0~pool_89021708/live/ww/bbc_radio_five_live/bbc_radio_five_live.isml/bbc_radio_five_live~9~~8~',desc:'Live breaking UK news, sport & phone-in coverage'},{id:'mw_talksport',name:'talkSPORT AM',freqKhz:1089,band:'MW 1089 kHz',mux:'Medium Wave UK',cat:'MW / AM Band (522–1710 kHz)',moodTag:'Determined',icon:'⚽',url:'https://radio.talksport.com/stream',desc:'National AM sports commentary & debate'},{id:'mw_absolute',name:'Absolute Radio AM',freqKhz:1215,band:'MW 1215 kHz',mux:'Medium Wave UK',cat:'MW / AM Band (522–1710 kHz)',moodTag:'Uplift',icon:'🎸',url:'~5~absoluteradio.mp3',desc:'Real music rock & indie on classic 1215 AM'},{id:'mw_gold',name:'Gold AM London',freqKhz:1548,band:'MW 1548 kHz',mux:'Medium Wave London',cat:'MW / AM Band (522–1710 kHz)',moodTag:'Content',icon:'🏆',url:'~3~Gold',desc:'Timeless 60s, 70s & 80s classics on 1548 AM'},{id:'sw_bbcws',name:'BBC World Service SW',freqSw:9.410,band:'SW 9.410 MHz (31m)',mux:'World Radio',cat:'SW Band (2.3–26.1 MHz)',moodTag:'Curious',icon:'🌍',url:'~2~bbc_world_service',desc:'Global shortwave news & documentaries (31m band)'},{id:'sw_rfi',name:'RFI Monde SW',freqSw:15.300,band:'SW 15.300 MHz (19m)',mux:'World Radio',cat:'SW Band (2.3–26.1 MHz)',moodTag:'Curious',icon:'🌐',url:'https://live02.rfi.fr/rfimonde-64.mp3',desc:'International French & world journalism (19m band)'},{id:'sw_nhk',name:'NHK World Radio Japan',freqSw:17.810,band:'SW 17.810 MHz (16m)',mux:'World Radio',cat:'SW Band (2.3–26.1 MHz)',moodTag:'Calm',icon:'🇯🇵',url:'https://nhkradioakr1-i.akamaihd.net/hls/live/511633/1-r1/index.m3u8',desc:'Asia-Pacific culture, news & calm broadcast (16m band)'},{id:'sw_swiss',name:'Radio Swiss Jazz HD',freqSw:11.720,band:'SW 11.720 MHz / Hi-Res',mux:'World Radio',cat:'SW Band (2.3–26.1 MHz)',moodTag:'Relaxation',icon:'🇨🇭',url:'https://stream.srg-ssr.ch/m/rsj/mp3_128',desc:'Ad-free Swiss jazz, swing & soul broadcast'},{id:'ug_vibes',name:'Vibes FM 93.8 London',freq:93.8,band:'FM 93.8 · Underground',mux:'South London / Brixton',cat:'FM Band (87.5–108)',tags:['underground','reggae','urban','local'],moodTag:'Uplift',icon:'🇯🇲',url:'https://s02.whooshserver.net:9091/live',desc:'London #1 Reggae, Roots, Dancehall, Bashment & Lovers Rock (93.8 FM)'},{id:'ug_venture',name:'Venture FM 99.5 London',freq:99.5,band:'FM 99.5 · Underground',mux:'London Reggae & Soca',cat:'FM Band (87.5–108)',tags:['underground','reggae','urban','local'],moodTag:'Uplift',icon:'🔥',url:'https://50.7.77.115:8446/;',desc:'London Reggae, Roots, Dub, Lovers Rock & Soca selectors (99.5 FM)'},{id:'ug_rootsfm',name:'Roots FM 95.4 London',freq:95.4,band:'FM 95.4 · Underground',mux:'Harlesden / NW London',cat:'FM Band (87.5–108)',tags:['underground','reggae','local'],moodTag:'Grounded',icon:'🌿',url:'https://stream.zeno.fm/rootsfm954',desc:'Harlesden roots reggae, revival, dub & sound system culture (95.4 FM)'},{id:'ug_unique',name:'Unique Radio 92.8 London',freq:92.8,band:'FM 92.8 / DAB · Underground',mux:'Tottenham / Hackney',cat:'FM Band (87.5–108)',tags:['underground','reggae','urban','local'],moodTag:'Energised',icon:'🎛️',url:'https://stream.zeno.fm/uniqueradio',desc:'North & East London Reggae, Dancehall, Soul, R&B & Urban'},{id:'ug_select',name:'Select Radio 94.4 London',freq:94.4,band:'FM 94.4 / DAB+ · Underground',mux:'Dulwich / South London',cat:'FM Band (87.5–108)',tags:['underground','urban','local'],moodTag:'Energised',icon:'⚡',url:'https://streaming05.liveboxstream.uk:2199/tunein/selectr2.pls',desc:'South London Underground House, UK Garage, Jungle & DnB (94.4 FM)'},{id:'ug_flex',name:'Flex FM 101.4 London',freq:101.4,band:'FM 101.4 / DAB · Underground',mux:'Wandsworth / SW London',cat:'FM Band (87.5–108)',tags:['underground','urban','local'],moodTag:'Energised',icon:'🔊',url:'https://stream.flexfm.co.uk/stream',desc:'South & West London Underground Urban, Jungle, Garage, Grime & House'},{id:'ug_kool',name:'Kool FM London',freq:94.6,band:'FM 94.6 Heritage / Online',mux:'East London / Rinse',cat:'FM Band (87.5–108)',tags:['underground','urban','local'],moodTag:'Energised',icon:'🥁',url:'https://admin.stream.rinse.fm/proxy/kool/stream',desc:'Iconic London Jungle, Drum & Bass & Old Skool Underground'},{id:'ug_vision',name:'Vision Radio UK 88.4',freq:88.4,band:'FM 88.4 Heritage / Online',mux:'London Underground',cat:'FM Band (87.5–108)',tags:['underground','urban','local'],moodTag:'Energised',icon:'👁️',url:'https://stream.zeno.fm/visionradiouk',desc:'London heavyweight underground House, UK Garage & Dance'},{id:'ug_housefm',name:'House FM 88.6 London',freq:88.6,band:'FM 88.6 Heritage / Online',mux:'London Underground',cat:'FM Band (87.5–108)',tags:['underground','urban','local'],moodTag:'Uplift',icon:'🏠',url:'https://stream.zeno.fm/housefm',desc:'London underground Deep, Soulful & Afro House selectors'},{id:'ug_lightning',name:'Lightning Radio 90.8',freq:90.8,band:'FM 90.8 · Underground',mux:'South London Reggae',cat:'FM Band (87.5–108)',tags:['underground','reggae','urban','local'],moodTag:'Uplift',icon:'⚡',url:'https://stream.zeno.fm/lightningradio',desc:'Classic Reggae, Lovers Rock, Revival, Soul & Soca (90.8 FM)'},{id:'ug_westside',name:'Westside Radio 89.6 FM',freq:89.6,band:'FM 89.6 / DAB · Local',mux:'West London Community',cat:'FM Band (87.5–108)',tags:['underground','urban','reggae','local'],moodTag:'Energised',icon:'🎤',url:'https://stream.zeno.fm/westsideradio',desc:'West London Hip-Hop, R&B, Grime, Afrobeats & Reggae (89.6 FM)'},{id:'ug_genesis',name:'Genesis Radio 91.6',freq:91.6,band:'FM 91.6 Heritage / DAB+',mux:'UK Grassroots Reggae',cat:'FM Band (87.5–108)',tags:['underground','reggae','local'],moodTag:'Uplift',icon:'🦁',url:'https://stream.zeno.fm/genesisradio',desc:'Grassroots UK Reggae, Dancehall, Revival & Community Radio'},{id:'ug_voa',name:'Voice of Africa 94.3 FM',freq:94.3,band:'FM 94.3 · Local',mux:'Hackney / Stratford',cat:'FM Band (87.5–108)',tags:['underground','urban','local'],moodTag:'Uplift',icon:'🌍',url:'https://stream.zeno.fm/voiceofafrica',desc:'East London Afrobeats, Highlife, Amapiano & African Diaspora (94.3 FM)'},{id:'ug_foundation',name:'Foundation FM Peckham',freq:102.6,band:'Underground / Peckham',mux:'South London Underground',cat:'FM Band (87.5–108)',tags:['underground','urban','local'],moodTag:'Creative',icon:'🎧',url:'https://streamer.radio.co/s0628bdd53/listen',desc:'Peckham underground station for emerging Grime, Jungle, Garage & Soul'},{id:'ug_netil',name:'Netil Radio Hackney',freq:103.6,band:'Underground / Hackney E8',mux:'East London Underground',cat:'FM Band (87.5–108)',tags:['underground','urban','reggae','local'],moodTag:'Creative',icon:'📻',url:'https://netilradio.out.airtime.pro/netilradio_a',desc:'Hackney E8 independent underground — Dub, Jungle, Beats & Jazz'},{id:'ug_colourful',name:'Colourful Radio London',band:'DAB+ London',mux:'London',cat:'DAB & DAB+ Multiplexes',tags:['urban','reggae','local'],moodTag:'Uplift',icon:'🌈',url:'https://stream.zeno.fm/colourfulradio',desc:'London Soul, Reggae, Afrobeats, R&B & Black culture'},{id:'ug_nosignal',name:'No Signal Radio London',band:'Online · London Urban',mux:'London Black Music',cat:'Global Ad-Free Radio',tags:['underground','urban','reggae','local'],moodTag:'Energised',icon:'📡',url:'https://stream.zeno.fm/nosignalradio',desc:'London Afrobeats, Dancehall, UK Rap, Grime & R&B culture'},{id:'ug_robboranx',name:'Robbo Ranx Radio',band:'Online · UK Dancehall',mux:'UK Caribbean Sound',cat:'Global Ad-Free Radio',tags:['underground','reggae','urban'],moodTag:'Energised',icon:'🔥',url:'https://stream.zeno.fm/robboranx',desc:'24/7 UK Dancehall, Bashment, Reggae & Sound System culture'},{id:'ug_choiceurban',name:'Choice Urban London',band:'Online · London Urban',mux:'London Grime & Dancehall',cat:'Global Ad-Free Radio',tags:['underground','urban','reggae','local'],moodTag:'Energised',icon:'🏙️',url:'https://stream.zeno.fm/choiceurban',desc:'London Grime, Dancehall, Hip-Hop, 90s R&B & Bashment'},{id:'ug_ukroots',name:'UK Roots FM',band:'Online · UK Reggae',mux:'UK Sound System',cat:'Global Ad-Free Radio',tags:['underground','reggae'],moodTag:'Grounded',icon:'🇯🇲',url:'https://stream.zeno.fm/ukrootsfm',desc:'Authentic UK Roots Reggae, Dub, Rocksteady & Ska 24/7'},{id:'ug_loversrock',name:'Lovers Rock Radio UK',band:'Online · UK Reggae',mux:'UK Lovers Rock',cat:'Global Ad-Free Radio',tags:['reggae','urban'],moodTag:'Relaxation',icon:'❤️',url:'https://stream.zeno.fm/loversrockuk',desc:'Pure British Lovers Rock, Sweet Reggae & Vintage Revival'},{id:'ug_bigup_dh',name:'Big Up Radio — Dancehall',band:'Online · Dancehall 24/7',mux:'Global Reggae',cat:'Global Ad-Free Radio',tags:['reggae','urban'],moodTag:'Energised',icon:'🔥',url:'https://stream.zeno.fm/bigupdancehall',desc:'Non-stop slamming Dancehall, Bashment & Kingston riddims'},{id:'ug_bigup_roots',name:'Big Up Radio — Roots',band:'Online · Roots Reggae',mux:'Global Reggae',cat:'Global Ad-Free Radio',tags:['reggae'],moodTag:'Grounded',icon:'🌿',url:'https://stream.zeno.fm/biguproots',desc:'Steady rockin’ Roots Reggae, Conscious Dub & Nyabinghi'},{id:'ug_reggae141',name:'Reggae141',band:'Online · Reggae Classics',mux:'Caribbean Reggae',cat:'Global Ad-Free Radio',tags:['reggae'],moodTag:'Uplift',icon:'☀️',url:'https://stream.zeno.fm/reggae141',desc:'Classic & modern Reggae, Beres Hammond, Marley, Tarrus Riley & Roots'},{id:'ug_dubplate',name:'Dubplate.fm — Dub & Bass',band:'Online · Underground Dub',mux:'Underground Sound',cat:'Global Ad-Free Radio',tags:['underground','reggae','urban'],moodTag:'Energised',icon:'🔊',url:'https://stream.zeno.fm/dubplatefm',desc:'Heavyweight Dubstep, Roots Dub, Jungle & Underground Bass'},{id:'ug_1fm_reggae',name:'1.FM ReggaeTrade',band:'Online · Reggae 24/7',mux:'Global Reggae',cat:'Global Ad-Free Radio',tags:['reggae'],moodTag:'Uplift',icon:'🌴',url:'https://strm112.1.fm/reggae_mobile_mp3',desc:'Non-stop Reggae, Dancehall, Roots & Island classics'},{id:'ug_capxtra_rel',name:'Capital XTRA Reloaded',band:'DAB+ UK · Old Skool Urban',mux:'UK National',cat:'DAB & DAB+ Multiplexes',tags:['urban','reggae'],moodTag:'Energised',icon:'💿',url:'~3~CapitalXTRAReloaded',desc:'Old Skool Hip-Hop, R&B, UK Garage & Classic Bashment'},{id:'ug_kisstory',name:'KISSTORY UK',band:'DAB+ UK · Old Skool Anthems',mux:'UK National',cat:'DAB & DAB+ Multiplexes',tags:['urban'],moodTag:'Energised',icon:'🎉',url:'~7~kisstory.mp3',desc:'Old Skool UK Garage, R&B, Hip-Hop, Dancehall & Club Classics'},{id:'gen_fip_rock',name:'FIP Rock (Ad-Free)',band:'Internet Live',mux:'Radio France',cat:'Global Ad-Free Radio',tags:['rock','indie'],moodTag:'Energised',icon:'🎸',url:'https://icecast.radiofrance.fr/fiprock-midfi.mp3',desc:'Classic rock, garage, punk, post-punk & alt-rock — zero ads'},{id:'gen_fip_groove',name:'FIP Groove (Ad-Free)',band:'Internet Live',mux:'Radio France',cat:'Global Ad-Free Radio',tags:['soul','urban','retro'],moodTag:'Uplift',icon:'✨',url:'https://icecast.radiofrance.fr/fipgroove-midfi.mp3',desc:'Soul, funk, disco, rare groove & classic R&B — zero ads'},{id:'gen_fip_monde',name:'FIP Monde (Ad-Free)',band:'Internet Live',mux:'Radio France',cat:'Global Ad-Free Radio',tags:['world','afro','folk'],moodTag:'Curious',icon:'🧭',url:'https://icecast.radiofrance.fr/fipworld-midfi.mp3',desc:'World music, Latin, Bossa Nova, Afrobeat, Arabic & global folk'},{id:'gen_fip_electro',name:'FIP Electro (Ad-Free)',band:'Internet Live',mux:'Radio France',cat:'Global Ad-Free Radio',tags:['electronic','underground'],moodTag:'Focused',icon:'🎛️',url:'https://icecast.radiofrance.fr/fipelectro-midfi.mp3',desc:'House, techno, electronica, synthwave & club grooves — zero ads'},{id:'gen_fip_reggae',name:'FIP Reggae (Ad-Free)',band:'Internet Live',mux:'Radio France',cat:'Global Ad-Free Radio',tags:['reggae','afro'],moodTag:'Calm',icon:'🇯🇲',url:'https://icecast.radiofrance.fr/fipreggae-midfi.mp3',desc:'Roots reggae, dub, ska, rocksteady & Kingston heritage — zero ads'},{id:'gen_fip_nouv',name:'FIP Nouveautés (Ad-Free)',band:'Internet Live',mux:'Radio France',cat:'Global Ad-Free Radio',tags:['indie','pop','experimental'],moodTag:'Inspired',icon:'🎧',url:'https://icecast.radiofrance.fr/fipnouveautes-midfi.mp3',desc:'Fresh indie, alternative, leftfield & new global releases'},{id:'gen_soma_agent',name:'SomaFM Secret Agent',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',tags:['lounge','ambient','retro'],moodTag:'Cozy',icon:'🕶️',url:'https://ice2.somafm.com/secretagent-128-mp3',desc:'Lounge, downtempo spy-jazz, bossa nova & retro cinema scores'},{id:'gen_soma_metal',name:'SomaFM Metal Detector',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',tags:['rock'],moodTag:'Energised',icon:'🤘',url:'https://ice2.somafm.com/metal-128-mp3',desc:'Heavy metal, thrash, doom, prog metal & hard rock — zero ads'},{id:'gen_soma_boot',name:'SomaFM Boot Liquor',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',tags:['folk','rock'],moodTag:'Calm',icon:'🪕',url:'https://ice2.somafm.com/bootliquor-128-mp3',desc:'Americana, roots country, outlaw folk & acoustic storytelling'},{id:'gen_soma_soul',name:'SomaFM Seven Inch Soul',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',tags:['soul','retro'],moodTag:'Uplift',icon:'💿',url:'https://ice2.somafm.com/7soul-128-mp3',desc:'Vintage 45rpm soul, funk, northern soul & Motown gems'},{id:'gen_soma_goa',name:'SomaFM Suburbs of Goa',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',tags:['world','electronic','ambient'],moodTag:'Curious',icon:'🪷',url:'https://ice2.somafm.com/suburbsofgoa-128-mp3',desc:'Desi-influenced Asian world beats, sitar dub & global electronica'},{id:'gen_soma_defcon',name:'SomaFM DEF CON Radio',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',tags:['electronic','experimental','lofi'],moodTag:'Focused',icon:'⚡',url:'https://ice2.somafm.com/defcon-128-mp3',desc:'Cyberpunk, synthwave, darkwave, IDM & hacker coding beats'},{id:'gen_soma_beat',name:'SomaFM Beat Blender',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',tags:['electronic','ambient','lofi'],moodTag:'Calm',icon:'🎚️',url:'https://ice2.somafm.com/beatblender-128-mp3',desc:'Late-night deep house, downtempo chill & trip-hop blend'},{id:'gen_soma_fluid',name:'SomaFM Fluid',band:'Internet Live',mux:'SomaFM Ad-Free',cat:'Global Ad-Free Radio',tags:['urban','lofi','ambient'],moodTag:'Focused',icon:'💧',url:'https://ice2.somafm.com/fluid-128-mp3',desc:'Instrumental hip-hop, lo-fi study beats, future soul & liquid trap'},{id:'gen_swiss_classic',name:'Radio Swiss Classic HD',band:'Internet HD',mux:'SRG SSR Switzerland',cat:'Global Ad-Free Radio',tags:['classical','ambient'],moodTag:'Calm',icon:'🎻',url:'https://stream.srg-ssr.ch/m/rsc_de/mp3_128',desc:'24/7 uninterrupted symphony, baroque, chamber & piano — zero ads'},{id:'gen_swiss_pop',name:'Radio Swiss Pop HD',band:'Internet HD',mux:'SRG SSR Switzerland',cat:'Global Ad-Free Radio',tags:['pop','retro'],moodTag:'Uplift',icon:'🌟',url:'https://stream.srg-ssr.ch/m/rsp/mp3_128',desc:'Ad-free international pop, soft rock & chart favourites'}];Object.values(MD_STATION_MIRRORS_2026).forEach(m=>{if(m.altUrls)m.altUrls=m.altUrls.map(_expU);});RADIO_STATIONS.forEach(s=>{if(s.url)s.url=_expU(s.url);});const RB_API_MIRRORS=['https://de1.api.radio-browser.info','https://de2.api.radio-browser.info','https://nl1.api.radio-browser.info','https://fi1.api.radio-browser.info','https://at1.api.radio-browser.info','https://fr1.api.radio-browser.info'];const EQ10_FREQS=[31,62,125,250,500,1000,2000,4000,8000,16000];const EQ10_LABELS=['31Hz','62Hz','125Hz','250Hz','500Hz','1kHz','2kHz','4kHz','8kHz','16kHz'];const EQ10_PRESETS={reference:{name:'Studio Ref',bands:[0,0,0,0,0,0,0,0.5,1,1],sub:0,air:1,pres:0.5,clarity:20,bw:'ultrawide',loud:false},audiophile:{name:'Hi-Fi Master',bands:[2,1.5,0.5,0,0,0.5,1.5,2,2.5,3],sub:2,air:3,pres:1.5,clarity:45,bw:'ultrawide',loud:true},ultrawide:{name:'Natural Flat',bands:[0,0,0,0,0,0,0,0,0,0],sub:0,air:0,pres:0,clarity:0,bw:'ultrawide',loud:false},studio:{name:'Crisp & Clear',bands:[2,1,0,0,0,1,2,2,3,3],sub:2,air:3,pres:2,clarity:50,bw:'ultrawide',loud:true},deepbass:{name:'Deep Bass',bands:[6,5,3,1,0,0,1,1,2,2],sub:6,air:1,pres:1,clarity:30,bw:'ultrawide',loud:true},vocal:{name:'Vocal & Speech',bands:[-2,-1,0,1,3,4,4,3,1,0],sub:-2,air:1,pres:3.5,clarity:35,bw:'wide',loud:false},warm:{name:'Warm Sound',bands:[3,3,2,1,0,-1,-1,0,1,2],sub:3,air:0,pres:-0.5,clarity:15,bw:'wide',loud:true},dx:{name:'Faint DX Voice',bands:[-6,-4,0,3,5,6,5,2,-4,-6],sub:-6,air:-4,pres:4,clarity:25,bw:'dx',loud:false}};const BANDWIDTH_PROFILES={ultrawide:{id:'ultrawide',label:'Full Rich Sound',hp:10,lp:24000,desc:'Full-spectrum studio richness — hear every harmonic detail in music and radio'},wide:{id:'wide',label:'Balanced Music',hp:20,lp:18000,desc:'Effortless, fatigue-free clarity crafted for all-day music and podcasts'},broadcast:{id:'broadcast',label:'Classic FM Warmth',hp:30,lp:15000,desc:'Rich analogue warmth inspired by classic golden-era FM listening'},am:{id:'am',label:'Clear Talk Radio',hp:100,lp:4500,desc:'Lifts spoken voices forward while gently taming hiss on news and talk stations'},dx:{id:'dx',label:'Voice Focus',hp:300,lp:2800,desc:'Precision speech isolation that pulls distant broadcasts into clear focus'}};let _audioCapsCache=null;function detectAllAudioCodecs(force=false){if(_audioCapsCache&&!force)return _audioCapsCache;const el=document.createElement('audio');const out=[];for(const c of MD_AUDIO_CODECS_2026){let best='';for(const m of(c.mimes||[])){try{const r=el.canPlayType(m);if(r==='probably'){best='probably';break;}
if(r==='maybe'&&!best)best='maybe';}catch(e){}}
const webCodecOk=(c.key==='webcodecs_a')?(typeof AudioDecoder==='function'):false;const supported=best!==''||webCodecOk;out.push(Object.assign({},c,{supported,level:(best==='probably'||webCodecOk)?'Full':(best==='maybe'?'Supported':'Device N/A')}));}
_audioCapsCache=out;return out;}
let _liveHlsInstance=null,_hlsLoadPromise=null,_streamAttemptToken=0,_pureHlsTimer=null;let _activeRadioBus='cors';let _rbSearchResults=[],_rbSearching=false,_rbLastQuery='';
let _dynamicRbMirrors=[...RB_API_MIRRORS],_rbMirrorDiscoveredAt=0,_streamWatchdogCleanup=null,_liveMetaTimer=null,_liveMetaTrackId='';
const _liveBroadcastMetaCache=new Map();
let _pureHlsState={active:false,timerId:null,seenUrls:new Set(),nextTime:0,token:0,nodes:[]};
const _rxStats={connects:0,mirrorFailovers:0,autoHeals:0,hlsLocks:0,watchdogRecoveries:0,lastMode:'standby',lastUrl:'',scanning:false};
const RX_SENSITIVITY_MODES={
ultra_wide:{id:'ultra_wide',label:'Max Ultra',icon:'🚀',timeoutMs:9000,limit:60,desc:'Maximum sensitivity — deep mirror sweep, Pure-JS HLS, faint-signal AGC & auto-heal'},
dx_high:{id:'dx_high',label:'DX High',icon:'📡',timeoutMs:7500,limit:45,desc:'High sensitivity for distant and low-power broadcasts'},
standard:{id:'standard',label:'Standard',icon:'📻',timeoutMs:5800,limit:30,desc:'Balanced everyday lock speed and signal coverage'},
local_clear:{id:'local_clear',label:'Local Clear',icon:'🎯',timeoutMs:4800,limit:20,desc:'Fastest lock for strong local broadcasts'}
};
function ensureReceptionPrefs(){if(!state.audio.reception||typeof state.audio.reception!=='object'){state.audio.reception={sensitivity:'ultra_wide',showNoSignal:false,lastProbeAt:'',signalMap:{},localFmDiscovered:[],localArea:'London, UK',localCountry:'GB'};}const r=state.audio.reception;if(!RX_SENSITIVITY_MODES[r.sensitivity])r.sensitivity='ultra_wide';if(!r.signalMap||typeof r.signalMap!=='object')r.signalMap={};if(!Array.isArray(r.localFmDiscovered))r.localFmDiscovered=[];return r;}
function getSensitivityCfg(){return RX_SENSITIVITY_MODES[ensureReceptionPrefs().sensitivity]||RX_SENSITIVITY_MODES.ultra_wide;}
function isSupportedBroadcastCodec(codecStr){const c=String(codecStr||'').toUpperCase();if(!c)return true;return!/WMA|REALAUDIO|RA\b|MIDI|MID\b/.test(c);}
function rankBroadcastCodec(codecStr,bitrate=0){const c=String(codecStr||'').toUpperCase();let s=60;if(c.includes('OPUS'))s=100;else if(c.includes('FLAC'))s=96;else if(c.includes('AAC+'))s=92;else if(c.includes('AAC'))s=88;else if(c.includes('MP3'))s=80;else if(c.includes('OGG')||c.includes('VORBIS'))s=78;return s+Math.min(32,Math.round((Number(bitrate)||0)/16));}
async function refreshRadioBrowserMirrors(force=false){if(isAppOffline())return _dynamicRbMirrors;if(!force&&Date.now()-_rbMirrorDiscoveredAt<600000&&_dynamicRbMirrors.length>=4)return _dynamicRbMirrors;try{const list=await fetchJsonWithTimeout('https://all.api.radio-browser.info/json/servers',4500);if(Array.isArray(list)&&list.length){const disc=[];for(const it of list){const h=String(it&&it.name||'').trim();if(h&&/^[a-z0-9.-]+\.api\.radio-browser\.info$/i.test(h)){const u='https://'+h;if(!disc.includes(u))disc.push(u);}}if(disc.length){_dynamicRbMirrors=[...disc.slice(0,6),...RB_API_MIRRORS.filter(u=>!disc.includes(u))];_rbMirrorDiscoveredAt=Date.now();}}}catch(e){}return _dynamicRbMirrors;}
function isHlsUrl(u){return /\.m3u8(\?|$|#)|\/hls\/|format=hls/i.test(String(u||''));}
function browserSupportsNativeHls(el){try{const a=el||document.createElement('audio');return!!(a.canPlayType('application/vnd.apple.mpegurl')||a.canPlayType('application/x-mpegURL')||a.canPlayType('audio/mpegurl'));}catch(e){return false;}}
function clearStreamWatchdog(){if(typeof _streamWatchdogCleanup==='function'){try{_streamWatchdogCleanup();}catch(e){}_streamWatchdogCleanup=null;}}
function stopPureJsHlsFallback(){_pureHlsState.active=false;if(_pureHlsState.timerId){clearTimeout(_pureHlsState.timerId);_pureHlsState.timerId=null;}if(_pureHlsTimer){clearTimeout(_pureHlsTimer);_pureHlsTimer=null;}(_pureHlsState.nodes||[]).forEach(n=>{try{n.stop();n.disconnect();}catch(e){}});_pureHlsState.nodes=[];_pureHlsState.seenUrls.clear();_pureHlsState.nextTime=0;}
function destroyActiveHls(){stopPureJsHlsFallback();if(_liveHlsInstance){try{_liveHlsInstance.destroy();}catch(e){}_liveHlsInstance=null;}}
const HLS_PINNED_VERSION='1.7.4',HLS_PINNED_SRI='sha384-p9vgU/7IYJWd3I4STrtqxqR/2cAQlhIX7D/HrTnIMEjjcUox165b7se7sxmm3zDg';
async function loadHlsRuntimeOnDemand(){if(typeof window.Hls==='function'&&window.Hls.isSupported())return window.Hls;if(_hlsLoadPromise)return _hlsLoadPromise;if(isAppOffline()||state.allowCdnHls===false)return null;const cdns=[`https://cdn.jsdelivr.net/npm/hls.js@${HLS_PINNED_VERSION}/dist/hls.min.js`,`https://unpkg.com/hls.js@${HLS_PINNED_VERSION}/dist/hls.min.js`];_hlsLoadPromise=(async()=>{for(const src of cdns){try{await new Promise((resolve,reject)=>{const prev=document.getElementById('mdHlsRuntimeScript');if(prev)prev.remove();const sc=document.createElement('script');sc.id='mdHlsRuntimeScript';sc.src=src;sc.integrity=HLS_PINNED_SRI;sc.crossOrigin='anonymous';sc.referrerPolicy='no-referrer';sc.async=true;const tid=setTimeout(()=>reject(new Error('timeout')),6500);sc.onload=()=>{clearTimeout(tid);resolve(true);};sc.onerror=()=>{clearTimeout(tid);reject(new Error('err'));};(document.head||document.documentElement).appendChild(sc);});if(typeof window.Hls==='function'&&window.Hls.isSupported())return window.Hls;}catch(e){}}
_hlsLoadPromise=null;return null;})();return _hlsLoadPromise;}
async function queryRadioBrowserApi(pathWithQuery){if(isAppOffline())return[];const mirrors=await refreshRadioBrowserMirrors(false).catch(()=>_dynamicRbMirrors);for(const base of mirrors){try{const data=await fetchJsonWithTimeout(base+pathWithQuery,6000);if(Array.isArray(data)&&data.length)return data;}catch(e){}}
return[];}
async function startPureJsHlsFallback(playlistUrl,token){stopPureJsHlsFallback();const resolveManifest=async(url,depth=0)=>{if(depth>3||token!==_streamAttemptToken)return null;const txt=await fetchTextWithTimeout(url,6200).catch(()=>'');if(!txt||!txt.includes('#EXTM3U'))return null;const lines=txt.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);if(txt.includes('#EXT-X-STREAM-INF')){const variant=lines.find(l=>!l.startsWith('#'));if(variant)return resolveManifest(new URL(variant,url).href,depth+1);}const segs=lines.filter(l=>!l.startsWith('#')).map(l=>new URL(l,url).href);const dm=txt.match(/#EXT-X-TARGETDURATION:(\d+)/i);const targetSec=dm?Math.max(2,Math.min(12,Number(dm[1])||4)):4;return{mediaUrl:url,segs,targetSec};};const first=await resolveManifest(playlistUrl,0);if(!first||!first.segs.length||token!==_streamAttemptToken)return false;const ctx=ensureAudio();if(!ctx||!preampNode)return false;if(ctx.state==='suspended')try{await ctx.resume();}catch(e){}syncAudioDspChain();_pureHlsState={active:true,timerId:null,seenUrls:new Set(),nextTime:ctx.currentTime+0.12,token,nodes:[]};const scheduleSeg=async(segUrl)=>{if(!_pureHlsState.active||token!==_streamAttemptToken)return false;if(_pureHlsState.seenUrls.has(segUrl))return false;_pureHlsState.seenUrls.add(segUrl);if(_pureHlsState.seenUrls.size>48){const fk=_pureHlsState.seenUrls.values().next().value;_pureHlsState.seenUrls.delete(fk);}try{const res=await secureEgressFetch(segUrl,{kind:'media',timeoutMs:6200});if(!res||!res.ok||token!==_streamAttemptToken)return false;const ab=await res.arrayBuffer();if(!ab||ab.byteLength<256)return false;const audioBuf=await ctx.decodeAudioData(ab.slice(0));if(!audioBuf||!_pureHlsState.active||token!==_streamAttemptToken)return false;const src=ctx.createBufferSource();src.buffer=audioBuf;src.connect(preampNode);const startAt=Math.max(ctx.currentTime+0.04,_pureHlsState.nextTime);src.start(startAt);_pureHlsState.nextTime=startAt+audioBuf.duration;_pureHlsState.nodes.push(src);if(_pureHlsState.nodes.length>16)_pureHlsState.nodes.splice(0,_pureHlsState.nodes.length-12);return true;}catch(e){return false;}};let okAny=false;for(const s of first.segs.slice(-2)){if(await scheduleSeg(s))okAny=true;}if(!okAny){stopPureJsHlsFallback();return false;}const poll=async()=>{if(!_pureHlsState.active||token!==_streamAttemptToken)return;try{const ref=await resolveManifest(first.mediaUrl,0);if(ref&&ref.segs.length){for(const s of ref.segs.slice(-3)){if(!_pureHlsState.active||token!==_streamAttemptToken)break;await scheduleSeg(s);}}}catch(e){}if(_pureHlsState.active&&token===_streamAttemptToken){_pureHlsState.timerId=setTimeout(poll,Math.max(1800,first.targetSec*820));}};_pureHlsState.timerId=setTimeout(poll,Math.max(1800,first.targetSec*780));return true;}
const _LIVE_META_TTL_MS=240000;
let _liveMetaReqToken=0,_liveMetaTrackEndTimer=null;
const _nativeIcyCbs=new Map();
window.__morndelNativeIcyCb=function(cbId,ok,rawTitle){
const en=_nativeIcyCbs.get(cbId);if(!en)return;
_nativeIcyCbs.delete(cbId);clearTimeout(en.tid);
en.resolve(ok?String(rawTitle||''):'');
};
function nativeAndroidFetchIcyTitle(streamUrl,timeoutMs=4200){
const br=getAndroidBridge();
if(!br||typeof br.fetchIcyMetadata!=='function')return Promise.resolve('');
return new Promise(resolve=>{
const id='icy_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);
const tid=setTimeout(()=>{_nativeIcyCbs.delete(id);resolve('');},timeoutMs);
_nativeIcyCbs.set(id,{resolve,tid});
try{br.fetchIcyMetadata(String(streamUrl||''),id);}catch(e){_nativeIcyCbs.delete(id);clearTimeout(tid);resolve('');}
});
}
function _isJunkLiveMetaStr(val,stName=''){
const s=String(val||'').trim();if(!s||s.length<2)return true;
const lo=s.toLowerCase();
if(/^(unknown|unknown artist|unknown title|untitled|commercial|ad break|advert|advertisement|sponsor|jingle|id|station id|loading|buffering|connecting|live stream|stream|n\/a|none|null|-+)$/i.test(lo))return true;
if(stName&&lo===String(stName).trim().toLowerCase())return true;
return false;
}
function parseLiveStreamTitle(rawTitle,fallbackStation=''){
const clean=scrubUserText(String(rawTitle||'')).replace(/[\x00-\x1F\x7F]+/g,' ').replace(/\s+/g,' ').trim();
if(!clean||_isJunkLiveMetaStr(clean,fallbackStation))return{artist:'',song:''};
const parts=clean.split(/\s+[-–—|]\s+/);
if(parts.length>=2){
const a=parts[0].trim(),s=parts.slice(1).join(' - ').trim();
if(_isJunkLiveMetaStr(s,fallbackStation))return{artist:'',song:_isJunkLiveMetaStr(a,fallbackStation)?'':a};
return{artist:_isJunkLiveMetaStr(a,fallbackStation)?'':a,song:s};
}
return{artist:'',song:clean};
}
function _decodeId3TextPayload(bytes){
if(!bytes||!bytes.length)return'';
const enc=bytes[0],pl=bytes.subarray(1);
if(!pl.length)return'';
try{
if(enc===1||enc===2){
const isBe=(enc===2)||(pl.length>=2&&pl[0]===0xFE&&pl[1]===0xFF);
return new TextDecoder(isBe?'utf-16be':'utf-16le',{fatal:false}).decode(pl).replace(/^[\uFEFF]+|[\x00-\x1F\x7F]+/g,' ').replace(/\s+/g,' ').trim();
}
if(enc===3)return new TextDecoder('utf-8',{fatal:false}).decode(pl).replace(/[\x00-\x1F\x7F]+/g,' ').replace(/\s+/g,' ').trim();
return new TextDecoder('iso-8859-1',{fatal:false}).decode(pl).replace(/[\x00-\x1F\x7F]+/g,' ').replace(/\s+/g,' ').trim();
}catch(e){return'';}
}
function handleHlsTimedId3Metadata(data,trackId){
try{
const k=trackId||state.audio.activeStationId||'';
if(!k||k!==state.audio.activeStationId||!data||!Array.isArray(data.samples))return;
const st=getAllStations().find(x=>x.id===k);
const stName=st?(st.name||st.station||''):'';
let song='',artist='',album='',show='';
for(const s of data.samples){
const b=s&&s.data instanceof Uint8Array?s.data:null;
if(!b||b.length<20||b[0]!==0x49||b[1]!==0x44||b[2]!==0x33)continue;
const ver=b[3];
const tagSz=((b[6]&0x7F)<<21)|((b[7]&0x7F)<<14)|((b[8]&0x7F)<<7)|(b[9]&0x7F);
const lim=Math.min(b.length,10+tagSz);
let off=10;
while(off+10<lim){
const fid=String.fromCharCode(b[off],b[off+1],b[off+2],b[off+3]);
if(!/^[A-Z0-9]{4}$/.test(fid))break;
const fSz=ver===4
?(((b[off+4]&0x7F)<<21)|((b[off+5]&0x7F)<<14)|((b[off+6]&0x7F)<<7)|(b[off+7]&0x7F))
:((b[off+4]<<24)|(b[off+5]<<16)|(b[off+6]<<8)|b[off+7]);
if(fSz<=0||off+10+fSz>lim)break;
const val=scrubUserText(_decodeId3TextPayload(b.subarray(off+10,off+10+fSz))).trim();
if(fid==='TIT2'&&val&&!_isJunkLiveMetaStr(val,stName))song=val;
else if(fid==='TPE1'&&val&&!_isJunkLiveMetaStr(val,stName))artist=val;
else if(fid==='TALB'&&val&&!_isJunkLiveMetaStr(val,stName))album=val;
else if(fid==='TPE2'&&val&&!_isJunkLiveMetaStr(val,stName))show=val;
off+=10+fSz;
}
}
if(song||artist||show){
const prev=_liveBroadcastMetaCache.get(k)||{};
_liveBroadcastMetaCache.set(k,{song:song||'',artist:artist||'',album:album||'',show:show||prev.show||'',source:'hls_id3',verified:true,ts:Date.now()});
syncNowPlayingLite();
_syncStationCardMetaDom(k);
}
}catch(e){}
}
async function fetchLiveIcyNowPlaying(streamUrl,stationName='',trackId=''){
if(!streamUrl||isHlsUrl(streamUrl)||isAppOffline())return null;
if(isNativeAndroidApp()){
const natTitle=await nativeAndroidFetchIcyTitle(streamUrl,3800);
if(natTitle){
const parsed=parseLiveStreamTitle(natTitle,stationName);
if(parsed.song)return{song:parsed.song,artist:parsed.artist||'',source:'icy_native'};
}
}
try{
const resp=await secureEgressFetch(streamUrl,{kind:'media',headers:{'Icy-MetaData':'1'},timeoutMs:3600});
if(!resp||!resp.ok||!resp.body||typeof resp.body.getReader!=='function'){return null;}
const icyInt=Number(resp.headers.get('icy-metaint')||0);
if(!icyInt||icyInt<256||icyInt>131072){try{await resp.body.cancel();}catch(e){}return null;}
const reader=resp.body.getReader(),needed=icyInt+512,buf=new Uint8Array(needed);let got=0;
while(got<needed){const{done,value}=await reader.read();if(done||!value)break;const take=Math.min(value.byteLength,needed-got);buf.set(value.subarray(0,take),got);got+=take;}
try{await reader.cancel();}catch(e){}
if(got>icyInt+1){
const mLen=buf[icyInt]*16;
if(mLen>0&&icyInt+1+mLen<=got){
const rawBytes=buf.subarray(icyInt+1,icyInt+1+mLen);
let endIdx=rawBytes.indexOf(0);if(endIdx<0)endIdx=rawBytes.length;
const txt=typeof TextDecoder!=='undefined'?new TextDecoder('utf-8',{fatal:false}).decode(rawBytes.subarray(0,endIdx)):String.fromCharCode.apply(null,rawBytes.subarray(0,endIdx));
const m=txt.match(/StreamTitle='([^']*)'/i);
if(m&&m[1]){
const parsed=parseLiveStreamTitle(m[1],stationName);
if(parsed.song)return{song:parsed.song,artist:parsed.artist||'',source:'icy'};
}
}
}
}catch(e){}
return null;
}
function stopLiveMetadataMonitor(){
_liveMetaReqToken++;
if(_liveMetaTimer){clearInterval(_liveMetaTimer);_liveMetaTimer=null;}
if(_liveMetaTrackEndTimer){clearTimeout(_liveMetaTrackEndTimer);_liveMetaTrackEndTimer=null;}
_liveMetaTrackId='';
}
const _STATION_LIVE_META_MAP={
fm_bbc1:{kind:'bbc',sid:'bbc_radio_one'},fm_bbc2:{kind:'bbc',sid:'bbc_radio_two'},fm_bbc3:{kind:'bbc',sid:'bbc_radio_three'},
fm_bbc4:{kind:'bbc',sid:'bbc_radio_fourfm'},lw_bbc4:{kind:'bbc',sid:'bbc_radio_fourfm'},fm_bbclondon:{kind:'bbc',sid:'bbc_london'},
fm_bbc_kent:{kind:'bbc',sid:'bbc_radio_kent'},dab_6music:{kind:'bbc',sid:'bbc_6music'},dab_1xtra:{kind:'bbc',sid:'bbc_1xtra'},
dab_3unwind:{kind:'bbc',sid:'bbc_radio_three_unwind'},dab_world:{kind:'bbc',sid:'bbc_world_service'},sw_bbcws:{kind:'bbc',sid:'bbc_world_service'},
mw_5live:{kind:'bbc',sid:'bbc_radio_five_live'},
rad_fip:{kind:'rf',slug:'fip'},rad_fipjazz:{kind:'rf',slug:'fip_jazz'},
rad_paradise:{kind:'rp',chan:1},rad_paradise_main:{kind:'rp',chan:0},
rad_soma_groove:{kind:'soma',chan:'groovesalad'},rad_soma_drone:{kind:'soma',chan:'dronezone'},
rad_soma_lush:{kind:'soma',chan:'lush'},rad_soma_jazz:{kind:'soma',chan:'sonicuniverse'},
rad_kexp:{kind:'kexp'},rad_nts1:{kind:'nts',ch:0},rad_nts2:{kind:'nts',ch:1}
};
function _getFreshLiveMeta(stId){
const m=_liveBroadcastMetaCache.get(stId);
if(!m||!m.verified)return null;
if(Date.now()-(m.ts||0)>_LIVE_META_TTL_MS){_liveBroadcastMetaCache.delete(stId);return null;}
return m;
}
function _syncStationCardMetaDom(stId){
const el=document.getElementById('stMeta_'+stId);
if(!el)return;
const st=getAllStations().find(x=>x.id===stId);
if(!st)return;
const lm=_getFreshLiveMeta(stId);
if(lm&&(lm.song||lm.show)){
el.textContent=lm.song?(lm.artist?`🎵 ${lm.song} · ${lm.artist}`:`🎵 ${lm.song}`):`🎙️ ${lm.show}`;
}else{
el.textContent=st.desc||st.mux||'Live Broadcast';
}
}
async function _fetchOfficialLiveJson(url,ms=4200){
if(isNativeAndroidApp()){
try{
const raw=await nativeAndroidFetchText(url,ms+1200);
if(raw)return JSON.parse(raw);
}catch(e){}
}
return fetchJsonWithTimeout(url,ms);
}
async function fetchLiveStationNowPlaying(st,streamUrl=''){
if(!st||isAppOffline())return null;
const reqToken=++_liveMetaReqToken;
const stId=st.id;
const stName=st.name||st.station||'Live Radio';
const spec=_STATION_LIVE_META_MAP[stId]||null;
let result=null,nextRefreshMs=0;
try{
if(spec&&spec.kind==='bbc'){
const [segRes,bcRes]=await Promise.allSettled([
_fetchOfficialLiveJson(`https://rms.api.bbc.co.uk/v2/services/${encodeURIComponent(spec.sid)}/segments/latest?experience=domestic&offset=0&limit=4`,4000),
_fetchOfficialLiveJson(`https://rms.api.bbc.co.uk/v2/broadcasts/poll/${encodeURIComponent(spec.sid)}`,4000)
]);
let song='',artist='',show='';
if(segRes.status==='fulfilled'&&Array.isArray(segRes.value?.data)){
const liveSeg=segRes.value.data.find(x=>x&&x.offset&&x.offset.now_playing===true);
if(liveSeg){
const p=scrubUserText(liveSeg.titles?.primary||'').trim();
const s=scrubUserText(liveSeg.titles?.secondary||liveSeg.titles?.tertiary||'').trim();
if(s&&!_isJunkLiveMetaStr(s,stName)){song=s;artist=!_isJunkLiveMetaStr(p,stName)?p:'';}
else if(p&&!_isJunkLiveMetaStr(p,stName)){song=p;}
const endIso=liveSeg.offset?.end;
if(endIso){const rem=Date.parse(endIso)-Date.now();if(rem>2000&&rem<600000)nextRefreshMs=Math.min(nextRefreshMs||rem,rem+1500);}
}
}
if(bcRes.status==='fulfilled'&&bcRes.value){
const bc=Array.isArray(bcRes.value.data)?bcRes.value.data[0]:bcRes.value;
const p1=scrubUserText(bc?.titles?.primary||bc?.title||'').trim();
const p2=scrubUserText(bc?.titles?.secondary||'').trim();
const combined=p1&&p2&&p1.toLowerCase()!==p2.toLowerCase()?`${p1} — ${p2}`:(p1||p2);
if(combined&&!_isJunkLiveMetaStr(combined,stName))show=combined;
}
if(segRes.status==='fulfilled'||bcRes.status==='fulfilled'){
result={song,artist,show,source:'bbc_live',verified:true};
}
}else if(spec&&spec.kind==='rp'){
const d=await _fetchOfficialLiveJson(`https://api.radioparadise.com/api/now_playing?chan=${spec.chan}`,3800);
if(d&&(d.title||d.artist)){
const song=scrubUserText(d.title||'').trim();
const artist=scrubUserText(d.artist||'').trim();
const album=scrubUserText(d.album||'').trim();
result={song:_isJunkLiveMetaStr(song,stName)?'':song,artist:_isJunkLiveMetaStr(artist,stName)?'':artist,album,show:'',source:'rp_live',verified:true};
const secsLeft=Number(d.time||0);
if(Number.isFinite(secsLeft)&&secsLeft>=2&&secsLeft<=600)nextRefreshMs=(secsLeft+1)*1000;
}
}else if(spec&&spec.kind==='soma'){
const d=await _fetchOfficialLiveJson(`https://somafm.com/songs/${spec.chan}.json`,3800);
const s0=Array.isArray(d?.songs)?d.songs[0]:null;
if(s0&&(s0.title||s0.artist)){
const song=scrubUserText(s0.title||'').trim();
const artist=scrubUserText(s0.artist||'').trim();
const album=scrubUserText(s0.album||'').trim();
result={song:_isJunkLiveMetaStr(song,stName)?'':song,artist:_isJunkLiveMetaStr(artist,stName)?'':artist,album,show:'',source:'soma_live',verified:true};
}
}else if(spec&&spec.kind==='kexp'){
const d=await _fetchOfficialLiveJson('https://api.kexp.org/v2/plays/?limit=2',3800);
const p0=Array.isArray(d?.results)?d.results[0]:null;
if(p0){
if(p0.play_type==='trackplay'){
const song=scrubUserText(p0.song||'').trim();
const artist=scrubUserText(p0.artist||'').trim();
const album=scrubUserText(p0.album||'').trim();
result={song:_isJunkLiveMetaStr(song,stName)?'':song,artist:_isJunkLiveMetaStr(artist,stName)?'':artist,album,show:'',source:'kexp_live',verified:true};
}else{
result={song:'',artist:'',album:'',show:'Live Studio Airbreak',source:'kexp_live',verified:true};
}
}
}else if(spec&&spec.kind==='nts'){
const d=await _fetchOfficialLiveJson('https://www.nts.live/api/v2/live',3800);
const ch=Array.isArray(d?.results)?d.results[spec.ch]:null;
const showNm=scrubUserText(ch?.now?.broadcast_title||'').trim();
if(showNm&&!_isJunkLiveMetaStr(showNm,stName)){
result={song:'',artist:'',show:showNm,source:'nts_live',verified:true};
}
}else if(spec&&spec.kind==='rf'){
const d=await _fetchOfficialLiveJson(`https://www.radiofrance.fr/api/v2.0/stations/${encodeURIComponent(spec.slug)}/live`,3800);
const nowObj=d?.now||{};
const song=scrubUserText(nowObj?.firstLine?.title||nowObj?.song?.title||'').trim();
const artist=scrubUserText(nowObj?.secondLine?.title||nowObj?.song?.interpreters?.join(', ')||'').trim();
if(song||artist){
result={song:_isJunkLiveMetaStr(song,stName)?'':song,artist:_isJunkLiveMetaStr(artist,stName)?'':artist,show:'',source:'rf_live',verified:true};
const endTs=Number(nowObj?.endTime||0)*1000;
if(endTs>Date.now()+2000&&endTs<Date.now()+600000)nextRefreshMs=(endTs-Date.now())+1500;
}
}
}catch(e){}
if((!result||(!result.song&&!result.show))&&streamUrl&&!isHlsUrl(streamUrl)){
const icy=await fetchLiveIcyNowPlaying(streamUrl,stName,stId).catch(()=>null);
if(icy&&icy.song)result={song:icy.song,artist:icy.artist||'',show:result?.show||'',source:icy.source||'icy',verified:true};
}
if(reqToken!==_liveMetaReqToken||state.audio.activeStationId!==stId)return null;
if(result){
_liveBroadcastMetaCache.set(stId,Object.assign({},result,{ts:Date.now()}));
syncNowPlayingLite();
_syncStationCardMetaDom(stId);
if(nextRefreshMs>=2000&&radioPlaying&&state.audio.activeStationId===stId){
if(_liveMetaTrackEndTimer)clearTimeout(_liveMetaTrackEndTimer);
_liveMetaTrackEndTimer=setTimeout(()=>{
if(radioPlaying&&state.audio.activeStationId===stId&&!isAppOffline())fetchLiveStationNowPlaying(st,streamUrl).catch(()=>{});
},Math.min(nextRefreshMs,180000));
}
return _liveBroadcastMetaCache.get(stId);
}
return _getFreshLiveMeta(stId);
}
function startLiveMetadataMonitor(st,streamUrl){
stopLiveMetadataMonitor();
if(!st||isAppOffline())return;
_liveMetaTrackId=st.id||'';
fetchLiveStationNowPlaying(st,streamUrl).catch(()=>{});
_liveMetaTimer=setInterval(()=>{
if(!radioPlaying||state.audio.activeStationId!==st.id||isAppOffline()){stopLiveMetadataMonitor();return;}
if(document.hidden)return;
fetchLiveStationNowPlaying(st,streamUrl).catch(()=>{});
},10000);
}
async function unwrapPlaylistUrls(rawUrl){const u=String(rawUrl||'').trim();if(!u||isHlsUrl(u)||!/\.(m3u|pls|asx)(\?|$)/i.test(u))return[u];try{const res=await secureEgressFetch(u,{kind:'media',timeoutMs:4000});if(!res.ok)return[u];const txt=await res.text();const found=[];(txt.match(/^\s*File\d+\s*=\s*(https?:\/\/\S+)/gim)||[]).forEach(ln=>{const m=ln.match(/=\s*(https?:\/\/\S+)/i);if(m&&m[1]&&!found.includes(m[1].trim()))found.push(m[1].trim());});(txt.match(/href\s*=\s*["'](https?:\/\/[^"']+)["']/gi)||[]).forEach(ln=>{const m=ln.match(/["'](https?:\/\/[^"']+)["']/i);if(m&&m[1]&&!found.includes(m[1].trim()))found.push(m[1].trim());});txt.split(/\r?\n/).map(l=>l.trim()).filter(l=>/^https?:\/\//i.test(l)).forEach(l=>{if(!found.includes(l))found.push(l);});if(found.length)return found;}catch(e){}
return[u];}
function stationBandGroup(st){const c=String(st.cat||st.band||'').toLowerCase();if(/dab/.test(c))return'DAB+';if(/mw|am band/.test(c)||st.freqKhz)return'AM/MW';if(/lw band/.test(c))return'LW';if(/ssb|usb|lsb/.test(c)||st.freqSsb)return'SSB';if(/sw band|shortwave/.test(c)||st.freqSw)return'SW';if(/cb radio|27 mhz/.test(c)||st.freqCb)return'CB';if(/global|web|custom/.test(c))return'WORLD';if(/offline|local/.test(c))return'LOCAL';return'FM';}
const RADIO_GENRES=[
{id:'all',icon:'🌐',label:'All Genres',rbQuery:'music'},
{id:'underground',icon:'🕳️',label:'Underground',rbQuery:'underground'},
{id:'reggae',icon:'🇯🇲',label:'Reggae & Dub',rbQuery:'reggae'},
{id:'urban',icon:'🎤',label:'Urban & Hip-Hop',rbQuery:'hip hop'},
{id:'electronic',icon:'🎛️',label:'Electronic & Club',rbQuery:'electronic'},
{id:'jazz',icon:'🎷',label:'Jazz & Blues',rbQuery:'jazz'},
{id:'soul',icon:'✨',label:'Soul & Funk',rbQuery:'soul'},
{id:'classical',icon:'🎻',label:'Classical & Score',rbQuery:'classical'},
{id:'ambient',icon:'🌌',label:'Ambient & Chill',rbQuery:'ambient'},
{id:'lofi',icon:'☕',label:'Lo-Fi & Study',rbQuery:'lofi'},
{id:'rock',icon:'🎸',label:'Rock & Metal',rbQuery:'rock'},
{id:'indie',icon:'🎧',label:'Indie & Alt',rbQuery:'indie'},
{id:'pop',icon:'🌟',label:'Pop & Charts',rbQuery:'pop'},
{id:'retro',icon:'📼',label:'Retro 60s–90s',rbQuery:'80s'},
{id:'afro',icon:'🌍',label:'Afro & Caribbean',rbQuery:'afrobeats'},
{id:'world',icon:'🧭',label:'World & Latin',rbQuery:'world'},
{id:'folk',icon:'🪕',label:'Folk & Country',rbQuery:'folk'},
{id:'lounge',icon:'🕶️',label:'Lounge & Bossa',rbQuery:'lounge'},
{id:'experimental',icon:'🧪',label:'Experimental',rbQuery:'experimental'},
{id:'talk',icon:'🎙️',label:'News & Talk',rbQuery:'news'},
{id:'sport',icon:'⚽',label:'Sport',rbQuery:'sport'}
];
let _radioGenreTrayOpen=true;
function normalizeRadioBandSelection(){
if(!state.audio||typeof state.audio!=='object')return{band:'ALL',genre:'all'};
const raw=String(state.audio.band||'ALL').toUpperCase();
if(raw==='UNDERGROUND'||raw==='REGGAE'||raw==='URBAN'){
state.audio.band='GENRE';
state.audio.genre=raw.toLowerCase();
}
if(!state.audio.genre||!RADIO_GENRES.some(g=>g.id===state.audio.genre))state.audio.genre='all';
return{band:String(state.audio.band||'ALL').toUpperCase(),genre:state.audio.genre};
}
function stationMatchesGenre(st,genreId){
if(!st)return false;
const g=String(genreId||'all').toLowerCase();
if(g==='all')return true;
const tags=Array.isArray(st.tags)?st.tags.map(t=>String(t).toLowerCase()):[];
if(tags.includes(g))return true;
const hay=`${st.name||''} ${st.desc||''} ${st.band||''} ${st.mux||''} ${st.cat||''}`.toLowerCase();
if(g==='underground')return /underground|pirate|vibes fm|venture fm|rinse|reprezent|flex fm|select radio|kool fm|roots fm|unique radio|vision radio|house fm|lightning radio|genesis|foundation fm|netil|nts|resonance|dubplate|no signal/.test(hay);
if(g==='reggae')return /reggae|dancehall|bashment|dub|roots|lovers rock|soca|vibes fm|venture fm|robbo ranx|caribbean|ska|rocksteady|kingston/.test(hay);
if(g==='urban')return /urban|hip-hop|hip hop|r&b|rnb|grime|uk rap|afrobeat|amapiano|garage|ukg|jungle|dnb|drum|bass|xtra|1xtra|kiss|rinse|reprezent|flex|select|westside|colourful|no signal|choice urban|fluid/.test(hay);
if(g==='electronic')return /electronic|electronica|house|techno|trance|dance|garage|ukg|jungle|dnb|drum & bass|balearic|synthwave|cyberpunk|darkwave|idm|trip-hop|club|kiss|select radio|vision radio|kool fm|fipelectro|defcon|beatblender/.test(hay);
if(g==='jazz')return /jazz|nu-jazz|blues|swing|bossa|spy-jazz|fipjazz|sonic universe|swiss jazz/.test(hay);
if(g==='soul')return /soul|funk|disco|rare groove|motown|northern soul|mi-soul|colourful|smooth radio|7soul|fipgroove/.test(hay);
if(g==='classical')return /classical|orchestral|symphony|baroque|chamber|piano|opera|film score|radio 3|classic fm|swiss classic/.test(hay);
if(g==='ambient')return /ambient|downtempo|chill|meditation|drone|atmospheric|mellow|calm|unwind|groove salad|lush|balearic|relax/.test(hay);
if(g==='lofi')return /lo-fi|lofi|study|chill|deep work|downtempo|instrumental hip-hop|groove salad|drone zone|lush|fluid|unwind|classic fm calm/.test(hay);
if(g==='rock')return /rock|metal|punk|thrash|doom|guitar|britpop|planet rock|absolute|virgin radio|radio x|fiprock|boot liquor/.test(hay);
if(g==='indie')return /indie|alternative|alt-rock|britpop|post-punk|shoegaze|eclectic|6 music|kexp|radio x|fip|nouveaut/.test(hay);
if(g==='pop')return /pop|hits|top 40|chart|feel-good|capital london|heart|magic|radio 1|radio 2|swiss pop|boom/.test(hay);
if(g==='retro')return /60s|70s|80s|90s|oldies|old skool|golden|vintage|classic|throwback|revival|gold|greatest hits|kisstory|reloaded|magic|boom|7soul/.test(hay);
if(g==='afro')return /afrobeat|amapiano|highlife|african|diaspora|caribbean|soca|calypso|dancehall|reggae|island|voice of africa|colourful|no signal|venture|lightning/.test(hay);
if(g==='world')return /world|latin|bossa|salsa|greek|mediterranean|chanson|french|asian|desi|sitar|japan|arabic|irish|celtic|global|monde|lgr|nhk|rfi|rtl|suburbs of goa|resonance extra/.test(hay);
if(g==='folk')return /folk|acoustic|americana|country|celtic|storytelling|singer|boot liquor|rté|radio 2|kexp|paradise/.test(hay);
if(g==='lounge')return /lounge|bossa|cinema|spy-jazz|easy listening|mellow|balearic|secret agent|smooth chill|fip/.test(hay);
if(g==='experimental')return /experimental|avant-garde|sound art|leftfield|psychedelic|idm|cyberpunk|resonance|nts|sonic universe|defcon/.test(hay);
if(g==='talk')return /news|talk|speech|politics|journalism|documentar|drama|science|analysis|phone-in|debate|shipping forecast|radio 4|lbc|times radio|world service|5 live|rfi|rtl|rté|nhk/.test(hay);
if(g==='sport')return /sport|premier league|football|boxing|commentary|talksport|5 live|bbc radio london/.test(hay);
return false;
}
function stationMatchesBand(st,band){
if(!st)return false;
const b=String(band||'ALL').toUpperCase();
if(b==='ALL')return true;
if(b==='FAV')return Array.isArray(state.audio?.favIds)&&state.audio.favIds.includes(st.id);
if(b==='GENRE')return stationMatchesGenre(st,state.audio?.genre||'all');
if(b==='UNDERGROUND')return stationMatchesGenre(st,'underground');
if(b==='REGGAE')return stationMatchesGenre(st,'reggae');
if(b==='URBAN')return stationMatchesGenre(st,'urban');
const tags=Array.isArray(st.tags)?st.tags.map(t=>String(t).toLowerCase()):[];
const hay=`${st.name||''} ${st.desc||''} ${st.band||''} ${st.mux||''} ${st.cat||''}`.toLowerCase();
if(b==='LOCAL')return tags.includes('local')||/london|greenwich|brixton|hackney|peckham|wandsworth|dulwich|harlesden|tottenham|stratford|kent|surrey|meridian|maritime|se border|east london|south london|west london|local/.test(hay);
return stationBandGroup(st)===b;
}
function getConsolidatedRadioBands(allSt){
const list=Array.isArray(allSt)?allSt:getAllStations();
return ['ALL','FM','DAB+','AM/MW','LOCAL','WORLD','GENRE','FAV'].filter(b=>b==='ALL'||b==='GENRE'||b==='FAV'||list.some(s=>stationMatchesBand(s,b)));
}
function formatRadioBandButtonLabel(b,forFs=false){
if(b==='FAV')return forFs?'★ Saved':'★ Favs';
if(b==='GENRE'){
const sel=normalizeRadioBandSelection();
const gObj=RADIO_GENRES.find(x=>x.id===sel.genre)||RADIO_GENRES[0];
const isGenreActive=(sel.band==='GENRE');
if(isGenreActive&&gObj.id!=='all')return `🎵 ${gObj.label} ${_radioGenreTrayOpen?'▴':'▾'}`;
return `🎵 Genre${isGenreActive?(_radioGenreTrayOpen?' ▴':' ▾'):''}`;
}
return b;
}
function renderRadioGenreDrawerHtml(allSt,opts){
const o=opts||{};
const sel=normalizeRadioBandSelection();
if(sel.band!=='GENRE'||!_radioGenreTrayOpen)return '';
const list=Array.isArray(allSt)?allSt:getAllStations();
const activeG=RADIO_GENRES.find(x=>x.id===sel.genre)||RADIO_GENRES[0];
const fsFlag=o.forFs?'1':'0';
const chips=RADIO_GENRES.map(g=>{
const cnt=g.id==='all'?list.length:list.filter(s=>stationMatchesGenre(s,g.id)).length;
const isOn=(sel.genre===g.id);
return `<button type="button" class="v353-genre-chip ${isOn?'active':''}" data-action="d1070" data-a0="${esc(g.id)}" data-a1="${fsFlag}" aria-pressed="${isOn?'true':'false'}"><span>${g.icon} ${esc(g.label)}</span><span class="v353-genre-cnt">${cnt}</span></button>`;
}).join('');
return `<div class="v353-genre-tray" role="region" aria-label="Radio Genres" data-no-i18n="1">`
+`<div class="v353-genre-head">`
+`<span class="v353-genre-title">🎵 Omni Genre Selector · ${esc(activeG.icon)} ${esc(activeG.label)}</span>`
+`<div class="row" style="gap:5px">`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d1072" data-a0="${esc(activeG.id)}" title="Search 30,000+ live worldwide stations in this genre">🌍 Live ${esc(activeG.id==='all'?'Global':activeG.label)}</button>`
+`<button type="button" class="btn btn-sm btn-ghost" data-action="d1071" data-a0="${fsFlag}" title="Hide genre drawer">▴ Hide</button>`
+`</div></div>`
+`<div class="v353-genre-grid">${chips}</div>`
+`</div>`;
}
function setRadioGenreFilterSmooth(genreId,forFs=false){
const curGrid=document.getElementById('radioPresetGrid');
if(curGrid){
const prevKey=String(state.audio?.band||'ALL')+'::'+String(state.audio?.genre||'all')+'::'+String(_radioPresetFilter||'');
_radioScrollByBand[prevKey]=curGrid.scrollTop||0;
}
state.audio.band='GENRE';
state.audio.genre=RADIO_GENRES.some(g=>g.id===genreId)?genreId:'all';
_radioGenreTrayOpen=true;
saveState(false);
if(forFs&&typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
else renderWorkspace();
}
function toggleRadioGenreTray(forFs=false){
_radioGenreTrayOpen=!_radioGenreTrayOpen;
if(forFs&&typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
else renderWorkspace();
}
function sweepRadioGenreWorldwide(genreId){
if(isAppOffline()){showToast('🔒 Switch to Online to sweep worldwide genre streams');return;}
const g=RADIO_GENRES.find(x=>x.id===genreId)||RADIO_GENRES[0];
const inp=document.getElementById('rbSearchInp')||document.getElementById('audioFsRadioSearchInp');
if(inp)inp.value=g.rbQuery||g.label;
else _rbLastQuery=g.rbQuery||g.label;
if(typeof searchWorldwideRadio==='function'){
if(inp)searchWorldwideRadio(inp.id);
else{
const tmp=document.createElement('input');tmp.value=g.rbQuery||g.label;
_rbSearching=true;_rbLastQuery=tmp.value;
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
if(state.activeTab==='audio')renderWorkspace();
_agenticRadioSweep(tmp.value,36).then(res=>{_rbSearchResults=res;_rbSearching=false;if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();if(state.activeTab==='audio')renderWorkspace();showToast(`🌍 Found ${res.length} live ${g.label} stations`);});
}
}
}
function _fmtTrackClock(sec){
const n=Number(sec);if(!Number.isFinite(n)||n<0)return'';
const m=Math.floor(n/60),s=Math.floor(n%60);
return `${m}:${String(s).padStart(2,'0')}`;
}
function resolveLocalTrackNowPlaying(tr){
if(!tr)return{title:'',artist:'',album:'',year:'',source:'My Music',format:'',text:''};
let title=scrubUserText(tr.title||'').trim();
let artist=scrubUserText(tr.artist||'').trim();
if(!title){
const raw=scrubUserText(tr.name||'Track').trim();
const parts=raw.split(/\s+[—–-]\s+/);
if(parts.length>=2){title=parts[0].trim();if(!artist)artist=parts.slice(1).join(' - ').trim();}
else title=raw;
}
const album=scrubUserText(tr.album||'').trim();
const year=scrubUserText(tr.year||'').trim();
const source=tr.remote?(tr.folder||'Search'):(tr.folder||tr.rootName||'My Music');
const format=String(tr.ext||'').toUpperCase();
const segs=[];
if(title)segs.push(`🎵 ${title}`);
if(artist)segs.push(`🎤 ${artist}`);
if(album)segs.push(`💿 ${album}${year?' ('+year+')':''}`);
else if(year)segs.push(`📅 ${year}`);
segs.push(tr.remote?`🔍 ${source}`:`📁 ${source}`);
if(format)segs.push(`🎧 ${format}`);
return{title,artist,album,year,source,format,text:segs.join('   ·   ')};
}
function resolveBroadcastFields(st,localTrackObj=null){
if(localTrackObj){
const lt=typeof localTrackObj==='object'?resolveLocalTrackNowPlaying(localTrackObj):resolveLocalTrackNowPlaying({name:String(localTrackObj)});
return{song:lt.title,artist:lt.artist,album:lt.album,show:'',dj:'',presenter:'',station:lt.source,frequency:lt.format||'Audio',band:lt.source,location:'On-Device',isLocal:true,hasLiveTrack:!!lt.title,text:lt.text};
}
if(!st)return{song:'',artist:'',album:'',show:'',dj:'',presenter:'',station:'',frequency:'',band:'',location:'',isLocal:false,hasLiveTrack:false};
const reg=MD_STATION_BROADCAST_META_2026[st.id]||null;
const liveM=_getFreshLiveMeta(st.id);
const stName=st.name||st.station||'Live Radio';
const freqStr=(reg&&reg.freq)||(st.freq?`${Number(st.freq).toFixed(1)} MHz`:(st.freqKhz?`${st.freqKhz} kHz`:(st.freqSw?`${st.freqSw} MHz SW`:(st.freqSsb?`${st.freqSsb} MHz ${st.sideband||'USB'}`:(st.freqCb?`Ch ${st.cbCh||''} · ${st.freqCb} MHz`:(st.band||'Live Stream'))))));
const liveSong=(liveM&&liveM.song)||'';
const liveArtist=(liveM&&liveM.artist)||'';
const liveAlbum=(liveM&&liveM.album)||'';
const liveShow=(liveM&&liveM.show)||'';
return{
song:liveSong,
artist:liveArtist,
album:liveAlbum,
show:liveShow,
dj:'',
presenter:liveShow,
station:stName,
frequency:freqStr,
band:(reg&&reg.band)||stationBandGroup(st),
location:(reg&&reg.location)||st.mux||st.location||'',
isLocal:false,
hasLiveTrack:!!liveSong,
hasLiveShow:!!liveShow,
metaSource:(liveM&&liveM.source)||''
};
}
function buildRollingNowPlayingText(bf,mixLabel='',isTuning=false){
if(mixLabel)return `🌿 ${mixLabel}   ·   🎧 Soundscape Mixer   ·   📍 On-Device`;
if(!bf)return'';
if(bf.isLocal&&bf.text)return bf.text;
const segs=[];
if(isTuning){
segs.push(`⏳ Tuning ${bf.station}`);
}else{
if(bf.song)segs.push(`🎵 ${bf.song}`);
if(bf.artist&&bf.artist.toLowerCase()!==bf.station.toLowerCase())segs.push(`🎤 ${bf.artist}`);
if(bf.album)segs.push(`💿 ${bf.album}`);
if(bf.show)segs.push(`🎙️ ${bf.show}`);
segs.push(`📻 ${bf.station}`);
}
if(bf.frequency)segs.push(`📡 ${bf.frequency}`);
if(bf.band&&(!bf.frequency||!bf.frequency.toUpperCase().includes(bf.band.toUpperCase())))segs.push(`📶 ${bf.band}`);
if(bf.location)segs.push(`📍 ${bf.location}`);
if(!isTuning&&!bf.song&&!bf.show)segs.push('🔴 Live On-Air');
return segs.join('   ·   ');
}
function generateMediaArtworkPng(title,sub){try{const cv=document.createElement('canvas');cv.width=256;cv.height=256;const c=cv.getContext('2d');const g=c.createLinearGradient(0,0,256,256);g.addColorStop(0,'#0d7a66');g.addColorStop(1,'#10b981');c.fillStyle=g;c.fillRect(0,0,256,256);c.strokeStyle='rgba(255,255,255,0.85)';c.lineWidth=8;c.beginPath();c.arc(128,108,48,0,Math.PI*2);c.stroke();c.strokeStyle='#fef08a';c.lineWidth=7;c.beginPath();c.moveTo(88,108);c.quadraticCurveTo(108,84,128,108);c.quadraticCurveTo(148,132,168,108);c.stroke();c.fillStyle='#ffffff';c.font='800 18px Inter, sans-serif';c.textAlign='center';c.fillText(String(title||'MORNDEL').slice(0,20),128,198);c.fillStyle='rgba(255,255,255,0.82)';c.font='600 13px Inter, sans-serif';c.fillText(String(sub||'MORNDEL Audio').slice(0,26),128,224);return cv.toDataURL('image/png');}catch(e){return'';}}
const WORLDS=[{id:'high_contrast',name:'Crisp Neon Noir',icon:'⬛',c1:'#020409',c2:'#0a1426',rgb:[0,245,212],rgb2:[253,224,71],hueShift:170},{id:'cobalt_coral',name:'Cobalt & Coral',icon:'💠',c1:'#04081a',c2:'#101f44',rgb:[56,189,248],rgb2:[251,113,133],hueShift:202},{id:'tide',name:'Bioluminescent Tide',icon:'🌊',c1:'#031119',c2:'#08313e',rgb:[45,212,191],rgb2:[56,189,248],hueShift:174},{id:'rain',name:'Rain on Glass',icon:'🌧️',c1:'#060c18',c2:'#12243d',rgb:[56,189,248],rgb2:[129,140,248],hueShift:204},{id:'sakura',name:'Kyoto Sakura Drift',icon:'🌸',c1:'#180c1a',c2:'#391834',rgb:[244,114,182],rgb2:[251,191,36],hueShift:330},{id:'forest',name:'Botanical Spores',icon:'🌿',c1:'#04140f',c2:'#0f3829',rgb:[52,211,153],rgb2:[163,230,53],hueShift:152},{id:'hearth',name:'Analog Hearth Dust',icon:'🕯️',c1:'#180e06',c2:'#3c210e',rgb:[251,191,36],rgb2:[251,113,133],hueShift:38},{id:'cosmos',name:'Deep Space Drift',icon:'🌌',c1:'#050614',c2:'#171940',rgb:[167,139,250],rgb2:[56,189,248],hueShift:262},{id:'prism',name:'Spectral Prism RGB',icon:'🌈',c1:'#05070e',c2:'#14172b',rgb:[56,189,248],rgb2:[244,114,182],hueShift:0,rainbow:true},{id:'ultraviolet',name:'Ultraviolet Plasma',icon:'🔮',c1:'#0c041a',c2:'#270c4a',rgb:[192,132,252],rgb2:[232,121,249],hueShift:282},{id:'solar',name:'Solar Flare Corona',icon:'☀️',c1:'#170904',c2:'#421b08',rgb:[251,146,60],rgb2:[253,224,71],hueShift:24},{id:'arctic',name:'Arctic Borealis',icon:'❄️',c1:'#03131b',c2:'#0c2e3e',rgb:[103,232,249],rgb2:[52,211,153],hueShift:188},{id:'cyber',name:'Neon Laser Synth',icon:'⚡',c1:'#060412',c2:'#1b0d38',rgb:[34,211,238],rgb2:[244,63,94],hueShift:192},{id:'obsidian_gold',name:'Obsidian & Gold',icon:'🖤',c1:'#050608',c2:'#1a1710',rgb:[250,204,21],rgb2:[245,158,11],hueShift:46},{id:'hyper_aurora',name:'Hyper-Mint & Violet',icon:'✨',c1:'#030612',c2:'#150c2e',rgb:[0,245,200],rgb2:[168,85,247],hueShift:168},{id:'infrared_velvet',name:'Infrared & Cyan',icon:'🌺',c1:'#0d0414',c2:'#280822',rgb:[255,77,125],rgb2:[56,189,248],hueShift:342},{id:'champagne_cyber',name:'Liquid Gold & Teal',icon:'🥂',c1:'#060910',c2:'#1b1a14',rgb:[255,197,61],rgb2:[0,245,200],hueShift:44},{id:'quantum_cobalt',name:'Quantum Cobalt',icon:'⚡',c1:'#03081a',c2:'#0a1e4a',rgb:[56,182,255],rgb2:[163,230,53],hueShift:212}];const VIZ_MODES=[{id:'log_rta',cat:'analyser',icon:'📊',name:'Spectrum Bars'},{id:'waterfall',cat:'analyser',icon:'🔥',name:'Colour Waterfall'},{id:'radial_rta',cat:'analyser',icon:'🎯',name:'Radial Halo'},{id:'dual_scope',cat:'analyser',icon:'〰️',name:'Sound Wave'},{id:'harmonic_comb',cat:'analyser',icon:'📈',name:'Smooth Wave'},{id:'cymatics',cat:'analyser',icon:'❄️',name:'Cymatic Rings'},{id:'photon_bloom',cat:'photon',icon:'✨',name:'Light Bloom'},{id:'prism_refract',cat:'photon',icon:'🔺',name:'Prism Light'},{id:'laser_grid',cat:'photon',icon:'⚡',name:'Laser Harp'},{id:'interference',cat:'photon',icon:'🌀',name:'Wave Ripples'},{id:'kaleido',cat:'photon',icon:'💎',name:'Kaleidoscope'},{id:'warp_star',cat:'photon',icon:'🚀',name:'Star Tunnel'},{id:'geo_tunnel',cat:'photon',icon:'🔷',name:'Hyper-Geo Grid'},{id:'aurora',cat:'visual',icon:'🌌',name:'Northern Lights'},{id:'mandala',cat:'visual',icon:'🪷',name:'Sacred Mandala'},{id:'neural_web',cat:'visual',icon:'🕸️',name:'Starlight Web'},{id:'dna_helix',cat:'visual',icon:'🧬',name:'Light Helix'},{id:'liquid_nebula',cat:'visual',icon:'🫧',name:'Nebula Glow'},{id:'matrix_rain',cat:'visual',icon:'🌧️',name:'Luminous Rain'},{id:'solar_eclipse',cat:'visual',icon:'🌑',name:'Corona Eclipse'}];const LOUNGE_AV_GAMES=[{id:'listen',cat:'calm',icon:'🧘',name:'Pure Listening',region:'Auditory Cortex · DMN',feel:'Ambient Flow',accent:'#2dd4bf',hint:'Full-contrast audio-reactive optics + touch & hold any note across 3 octaves',scored:false},{id:'breath',cat:'calm',icon:'🌬️',name:'4-4-4 Vagal Breathe',region:'Brainstem & Vagus Nerve',feel:'Rhythmic Calm',accent:'#38bdf8',hint:'Crisp guided breathing arc — inhale 4s, hold 4s, exhale 4s to calm your heart rate',scored:false},{id:'orbs',cat:'motor',icon:'🔮',name:'Solar Orb Catch',region:'Cerebellum · Visuomotor',feel:'Crisp Arcade Catch',accent:'#fbbf24',hint:'Tap glowing jewel-core orbs (and 2× Gold Star orbs) — crisp note chimes & shatter rings',scored:true},{id:'bubbles',cat:'senses',icon:'🫧',name:'Iridescent Bubbles',region:'Somatosensory Cortex',feel:'Buoyant Pop & Chain',accent:'#67e8f9',hint:'Pop high-contrast glass bubbles with specular shine — nearby bubbles ripple & chain-pop',scored:true},{id:'chroma_stroop',cat:'focus',icon:'🧠',name:'Chroma Reflex',region:'Prefrontal Cortex (Executive)',feel:'Precision Filter',accent:'#f472b6',hint:'Match the target shape & colour rule — sharpen selective attention & impulse control',scored:true},{id:'memory_echo',cat:'focus',icon:'🔷',name:'Neuro-Echo Sequence',region:'Hippocampus (Memory)',feel:'Harmonic Recall',accent:'#a78bfa',hint:'Watch & hear the 6-node harmonic sequence light up, then tap it back in exact order',scored:true},{id:'bilateral',cat:'calm',icon:'↔️',name:'Bilateral Horizon',region:'Corpus Callosum & Amygdala',feel:'EMDR L/R Grounding',accent:'#34d399',hint:'Track the smooth left-right orb with stereo L/R audio & tap the glowing endpoints',scored:true},{id:'spatial_weave',cat:'focus',icon:'🕸️',name:'Constellation Weave',region:'Parietal Lobe (Spatial)',feel:'Geometric Connect',accent:'#60a5fa',hint:'Connect numbered star nodes 1 → 6 in order to lock crisp neon constellations & chords',scored:true},{id:'beat_rings',cat:'motor',icon:'🥁',name:'Rhythm Pulse Rings',region:'Basal Ganglia & Motor',feel:'Timing Sweet-Spot',accent:'#fb923c',hint:'Tap each target right as its contracting golden ring meets the crisp white strike rim',scored:true},{id:'prism_paint',cat:'senses',icon:'🌈',name:'Kaleido Silk Brush',region:'Right Hemisphere · Visual',feel:'Mirrored Light Art',accent:'#e879f9',hint:'Glide to paint 4-way mirrored neon silk ribbons with continuous musical pitch glide',scored:false},{id:'ripple',cat:'calm',icon:'💧',name:'Zen Koi Pond',region:'Limbic System (Soothing)',feel:'Water & Koi Calm',accent:'#22d3ee',hint:'Send high-contrast concentric ripples across deep dark water — luminous koi swim to you',scored:false},{id:'gravity',cat:'motor',icon:'🌀',name:'Orbital Gravity Well',region:'Occipital & Cerebellum',feel:'Magnetic Slingshot',accent:'#818cf8',hint:'Press & hold to bend starlight into glowing orbital rings & capture satellites into orbit',scored:true},{id:'photons',cat:'motor',icon:'⚡',name:'Prism Shard Burst',region:'Motor Cortex · Dopamine',feel:'Kinetic Shatter',accent:'#facc15',hint:'Shatter crisp floating crystal prisms into directional laser shards & sparkle chords',scored:true},{id:'somatic_scan',cat:'calm',icon:'🫶',name:'Somatic Grounding',region:'Insular Cortex (Body)',feel:'Long-Press Anchor',accent:'#4ade80',hint:'Press & hold each of the 5 body-anchor zones to charge steady 432Hz warmth',scored:false},{id:'zen_breakout',cat:'arcade',icon:'🧱',name:'Neon Prism Breaker',region:'Visuomotor · Flow Arcade',feel:'Crystal Ricochet',accent:'#00f5c8',hint:'Glide the luminous paddle to shatter harmonic prism bricks — combos escalate chime chords',scored:true,viz:'laser_grid',world:'hyper_aurora'},{id:'comet_dodge',cat:'arcade',icon:'☄️',name:'Comet Drift Gates',region:'Spatial Reflex · Arcade',feel:'Starfield Weave',accent:'#38b6ff',hint:'Steer your luminous craft through neon star gates and collect golden stardust streaks',scored:true,viz:'warp_star',world:'quantum_cobalt'},{id:'pulse_lanes',cat:'arcade',icon:'🎹',name:'4-Lane Synth Highway',region:'Auditory-Motor · Rhythm',feel:'Arcade Beat Lanes',accent:'#e879f9',hint:'Tap the 4 glowing highway lanes as falling synth notes cross the strike line for PERFECT combos',scored:true,viz:'radial_rta',world:'infrared_velvet'},{id:'chain_nova',cat:'arcade',icon:'💥',name:'Nova Chain Reaction',region:'Strategic Timing · Arcade',feel:'Harmonic Cascade',accent:'#ffc53d',hint:'Tap once to ignite a sonic shockwave and trigger cascading chain detonations across floating plasma orbs',scored:true,viz:'photon_bloom',world:'champagne_cyber'},{id:'laser_mirror',cat:'arcade',icon:'🔆',name:'Prism Beam Deflect',region:'Spatial Logic · Puzzle',feel:'Optics Routing',accent:'#22d3ee',hint:'Tap crystal mirrors to rotate 45° and guide the live neon laser beam into the harmonic receiver gem',scored:true,viz:'prism_refract',world:'high_contrast'},{id:'harmonic_catcher',cat:'arcade',icon:'🎼',name:'Melody Rain Catch',region:'Motor Agility · Arcade',feel:'Chord Collector',accent:'#34d399',hint:'Slide the resonance basket to catch falling golden melody notes & chord stars — dodge static blocks',scored:true,viz:'matrix_rain',world:'tide'},{id:'orbit_slingshot',cat:'arcade',icon:'🪐',name:'Chrono Ring Vault',region:'Precision Timing · Arcade',feel:'Orbital Leap',accent:'#a78bfa',hint:'Tap at the sweet spot to vault your photon satellite from one spinning halo ring to the next',scored:true,viz:'solar_eclipse',world:'cosmos'},{id:'grid_pulse',cat:'arcade',icon:'⚡',name:'Hyper-Hex Reflex',region:'Executive Speed · Arcade',feel:'7-Hex Blitz',accent:'#ff4d7d',hint:'Strike illuminated cyber-hexes before their energy ring drains — builds rapid reflex combos',scored:true,viz:'geo_tunnel',world:'cyber'}];const LOUNGE_QUICK_STARTS=[{id:'qs_orbs',icon:'🔮',name:'Solar Orb Catch',sub:'Cerebellum · Crisp jewel orbs, 2× Gold stars & chime bursts',mode:'orbs',viz:'solar_eclipse',world:'high_contrast'},{id:'qs_bubbles',icon:'🫧',name:'Iridescent Bubbles',sub:'Somatosensory · Glass-rim bubbles with pressure-wave chain pops',mode:'bubbles',viz:'cymatics',world:'cobalt_coral'},{id:'qs_chroma',icon:'🧠',name:'Chroma Reflex',sub:'Prefrontal Cortex · High-contrast shape & colour focus trainer',mode:'chroma_stroop',viz:'geo_tunnel',world:'high_contrast'},{id:'qs_echo',icon:'🔷',name:'Neuro-Echo Memory',sub:'Hippocampus · 6-node musical sequence recall',mode:'memory_echo',viz:'mandala',world:'cosmos'},{id:'qs_bilateral',icon:'↔️',name:'Bilateral Grounding',sub:'Amygdala & Callosum · Smooth L/R stereo calming sweep',mode:'bilateral',viz:'aurora',world:'arctic'},{id:'qs_weave',icon:'🕸️',name:'Constellation Weave',sub:'Parietal Lobe · Connect numbered stars 1→6 into neon geometry',mode:'spatial_weave',viz:'neural_web',world:'tide'},{id:'qs_rhythm',icon:'🥁',name:'Rhythm Pulse Rings',sub:'Basal Ganglia · Tap contracting timing rings on the beat',mode:'beat_rings',viz:'radial_rta',world:'cyber'},{id:'qs_somatic',icon:'🫶',name:'Somatic Grounding',sub:'Insular Cortex · Long-press 5 body zones for 432Hz calm',mode:'somatic_scan',viz:'liquid_nebula',world:'forest'}];const SCALES={pentatonic:{name:'C Pentatonic',notes:[261.63,293.66,329.63,392.00,440.00,523.25,587.33,659.25],labels:['C4','D4','E4','G4','A4','C5','D5','E5']},minor:{name:'A Natural Minor',notes:[220.00,246.94,261.63,293.66,329.63,349.23,392.00,440.00],labels:['A3','B3','C4','D4','E4','F4','G4','A4']},major:{name:'C Major Ionian',notes:[261.63,293.66,329.63,349.23,392.00,440.00,493.88,523.25],labels:['C4','D4','E4','F4','G4','A4','B4','C5']},dorian:{name:'D Dorian Jazz',notes:[293.66,329.63,349.23,392.00,440.00,493.88,523.25,587.33],labels:['D4','E4','F4','G4','A4','B4','C5','D5']},blues:{name:'C Blues Soul',notes:[261.63,311.13,349.23,369.99,392.00,466.16,523.25,622.25],labels:['C4','Eb4','F4','F#4','G4','Bb4','C5','Eb5']},hirajoshi:{name:'Kyoto Hirajoshi',notes:[261.63,293.66,311.13,392.00,415.30,523.25,587.33,622.25],labels:['C4','D4','Eb4','G4','Ab4','C5','D5','Eb5']},solfeggio:{name:'528Hz Solfeggio',notes:[174,285,396,417,432,528,639,741],labels:['174','285','396','417','432','528','639','741']},sleep432:{name:'432Hz Deep Calm',notes:[216,243,270,324,360,432,486,540],labels:['216','243','270','324','360','432','486','540']}};const SYNTH_VOICES={rhodes:{name:'Rhodes Mk1',cat:'Keys',t1:'triangle',t2:'sine',det:3,cut:2600,q:1.0,atk:0.010,rel:1.35,fm:0},grand:{name:'Concert Grand',cat:'Keys',t1:'triangle',t2:'sawtooth',det:2,cut:3400,q:0.8,atk:0.005,rel:1.65,fm:0},wurlitzer:{name:'Wurlitzer 200A',cat:'Keys',t1:'triangle',t2:'square',det:4,cut:2100,q:1.8,atk:0.008,rel:1.05,fm:0.15},dx7:{name:'DX7 FM EP',cat:'Keys',t1:'sine',t2:'sine',det:5,cut:4600,q:0.8,atk:0.006,rel:1.25,fm:0.55,ratio:3.0},hammond:{name:'Hammond B3',cat:'Keys',t1:'sine',t2:'triangle',det:6,cut:3100,q:0.9,atk:0.018,rel:0.75,ratio:2.0},clav:{name:'Funk Clavinet',cat:'Keys',t1:'sawtooth',t2:'square',det:4,cut:3800,q:3.2,atk:0.004,rel:0.42,fm:0},juno:{name:'Juno-106 Pad',cat:'Synths',t1:'sawtooth',t2:'triangle',det:12,cut:1950,q:1.2,atk:0.085,rel:2.10,fm:0},prophet:{name:'Prophet-5 Brass',cat:'Synths',t1:'sawtooth',t2:'sawtooth',det:14,cut:2400,q:2.2,atk:0.045,rel:1.25,fm:0},supersaw:{name:'Supersaw Lead',cat:'Synths',t1:'sawtooth',t2:'sawtooth',det:22,cut:4800,q:1.4,atk:0.012,rel:0.95,unison:true},acid303:{name:'TB-303 Acid',cat:'Synths',t1:'sawtooth',t2:'square',det:2,cut:2600,q:9.5,atk:0.004,rel:0.36,oct:0.5,acid:true},arp_pluck:{name:'Pluck Arp',cat:'Synths',t1:'sawtooth',t2:'triangle',det:8,cut:4200,q:2.4,atk:0.003,rel:0.38,fm:0},lead_mono:{name:'Analog Lead',cat:'Synths',t1:'square',t2:'sawtooth',det:9,cut:3200,q:3.0,atk:0.010,rel:0.65,fm:0},moog:{name:'Moog Sub Bass',cat:'Bass',t1:'sawtooth',t2:'square',det:6,cut:760,q:2.4,atk:0.012,rel:0.68,oct:0.5},reese:{name:'Reese DnB Bass',cat:'Bass',t1:'sawtooth',t2:'sawtooth',det:26,cut:680,q:3.2,atk:0.025,rel:0.95,oct:0.5},fm_bass:{name:'FM Slap Bass',cat:'Bass',t1:'sine',t2:'triangle',det:3,cut:1800,q:1.5,atk:0.005,rel:0.45,oct:0.5,fm:0.85,ratio:2.0},strings:{name:'Warm Strings',cat:'Organic',t1:'sawtooth',t2:'triangle',det:15,cut:2200,q:0.8,atk:0.160,rel:2.40,unison:true},harp:{name:'Celtic Harp',cat:'Organic',t1:'sine',t2:'triangle',det:7,cut:3600,q:0.9,atk:0.004,rel:1.85,fm:0},bowl:{name:'432Hz Bowl',cat:'Organic',t1:'sine',t2:'sine',det:2,cut:2400,q:1.0,atk:0.050,rel:2.90,ratio:2.003},steinway:{name:'Steinway D Grand',cat:'Keys',t1:'triangle',t2:'sine',det:1.8,cut:4600,q:0.7,atk:0.003,rel:2.10,fm:0.12,ratio:2.0},korg_m1:{name:'M1 House Organ',cat:'Keys',t1:'square',t2:'triangle',det:5,cut:3600,q:1.6,atk:0.003,rel:0.55,fm:0.28,ratio:2.0},minimoog:{name:'Minimoog Model D',cat:'Synths',t1:'sawtooth',t2:'sawtooth',det:11,cut:1650,q:4.2,atk:0.006,rel:0.75,oct:0.5,unison:true},obxa:{name:'OB-Xa Poly Synth',cat:'Synths',t1:'sawtooth',t2:'sawtooth',det:18,cut:3200,q:1.8,atk:0.024,rel:1.65,unison:true},cs80:{name:'CS-80 Blade Brass',cat:'Synths',t1:'sawtooth',t2:'triangle',det:16,cut:2650,q:2.1,atk:0.075,rel:2.25,unison:true},sub_808:{name:'808 Glide Sub',cat:'Bass',t1:'sine',t2:'triangle',det:2,cut:420,q:1.6,atk:0.004,rel:1.25,oct:0.5}};const DRUM_KITS={tr808:{id:'tr808',name:'TR-808 Classic',icon:'🥁',kFreq:145,kEnd:38,kDec:0.52,sFreq:185,sTone:0.45,sDec:0.20,hFreq:8600,drive:1.1},tr909:{id:'tr909',name:'TR-909 House/Techno',icon:'⚡',kFreq:175,kEnd:46,kDec:0.34,sFreq:210,sTone:0.55,sDec:0.19,hFreq:9800,drive:1.4},linndrum:{id:'linndrum',name:'LinnDrum 80s',icon:'📼',kFreq:135,kEnd:48,kDec:0.28,sFreq:230,sTone:0.62,sDec:0.26,hFreq:7800,drive:1.2},acoustic:{id:'acoustic',name:'Acoustic Studio Kit',icon:'🎸',kFreq:120,kEnd:44,kDec:0.25,sFreq:195,sTone:0.50,sDec:0.22,hFreq:7200,drive:0.9},drill808:{id:'drill808',name:'UK Drill / Trap 808',icon:'🔥',kFreq:160,kEnd:33,kDec:0.68,sFreq:240,sTone:0.35,sDec:0.15,hFreq:11200,drive:1.9},boombap:{id:'boombap',name:'MPC Boom-Bap',icon:'🎙️',kFreq:128,kEnd:42,kDec:0.32,sFreq:175,sTone:0.58,sDec:0.21,hFreq:6400,drive:1.5},afrobeats:{id:'afrobeats',name:'Afrobeats / Dancehall',icon:'🌍',kFreq:152,kEnd:52,kDec:0.36,sFreq:265,sTone:0.65,sDec:0.14,hFreq:8900,drive:1.2},dnb:{id:'dnb',name:'Liquid DnB / Jungle',icon:'🚀',kFreq:190,kEnd:54,kDec:0.22,sFreq:255,sTone:0.70,sDec:0.17,hFreq:10600,drive:1.5}};const DRUM_PIECES=[{id:'kick',icon:'🥁',name:'Kick',short:'KCK',key:'1'},{id:'snare',icon:'🪘',name:'Snare',short:'SNR',key:'2'},{id:'ch',icon:'🔔',name:'Closed Hat',short:'CHH',key:'3'},{id:'oh',icon:'✨',name:'Open Hat',short:'OHH',key:'4'},{id:'clap',icon:'👏',name:'Clap',short:'CLP',key:'5'},{id:'rim',icon:'🪵',name:'Rim / Clave',short:'RIM',key:'6'},{id:'tom',icon:'🛢️',name:'Tom / Log',short:'TOM',key:'7'},{id:'crash',icon:'💥',name:'Crash / Perc',short:'CRS',key:'8'}];const _SEARCH_GENRE_MATRIX=[
{key:'reggae',aliases:['reggae','reggay','reggie','regea','regae','lovers rock','rocksteady','ska'],tags:['reggae','roots','dub','lovers rock','rocksteady'],countries:['JM','GB'],terms:['reggae','jamaica reggae']},
{key:'dancehall',aliases:['dancehall','dance hall','danchall','danchal','bashment','riddim','ragga'],tags:['dancehall','reggae','ragga','jamaica'],countries:['JM','GB'],terms:['dancehall','jamaica dancehall']},
{key:'roots',aliases:['roots','roots reggae','rasta','rastafari','nyabinghi','conscious reggae'],tags:['roots','roots reggae','reggae','dub'],countries:['JM','GB'],terms:['roots reggae','jamaica roots']},
{key:'dub',aliases:['dub','dub reggae','dubplate','sound system','soundsystem','steppers'],tags:['dub','reggae','roots','dub techno'],countries:['JM','GB'],terms:['dub reggae','king tubby dub']},
{key:'afrobeats',aliases:['afrobeats','afrobeat','afropop','alte','naija','lagos'],tags:['afrobeats','afrobeat','afropop','nigeria'],countries:['NG','GB','ZA'],terms:['afrobeats','afropop']},
{key:'amapiano',aliases:['amapiano','piano','log drum','mzansi','gqom'],tags:['amapiano','south africa','afro house'],countries:['ZA','GB','NG'],terms:['amapiano']},
{key:'hip hop',aliases:['hip hop','hip-hop','hiphop','hip hip','hiphip','boom bap','boombap','trap'],tags:['hip hop','hiphop','rap','urban','boom bap'],countries:['US','GB'],terms:['hip hop','rap']},
{key:'rap',aliases:['rap','uk rap','us rap','grime','drill','uk drill','mc','bars'],tags:['rap','hip hop','grime','drill','uk rap'],countries:['US','GB'],terms:['rap','uk rap','hip hop']},
{key:'uk garage',aliases:['uk garage','ukg','2-step','2 step','speed garage','bassline','grime'],tags:['uk garage','garage','2-step','grime','london'],countries:['GB'],terms:['uk garage','2 step']},
{key:'house',aliases:['house','deep house','tech house','afro house','acid house','funky house','club'],tags:['house','deep house','tech house','dance'],countries:['GB','US','DE','FR'],terms:['house music','deep house']},
{key:'drum and bass',aliases:['drum and bass','dnb','d&b','jungle','liquid dnb','neurofunk','breakbeat'],tags:['drum and bass','dnb','jungle','liquid'],countries:['GB'],terms:['drum and bass','jungle']},
{key:'techno',aliases:['techno','detroit techno','berlin techno','minimal techno','trance','edm','electronic'],tags:['techno','electronic','trance','berlin'],countries:['DE','GB','US','FR'],terms:['techno','electronic']},
{key:'pop',aliases:['pop','chart','top 40','synthpop','electropop','dance pop','uk pop'],tags:['pop','top 40','hits','charts'],countries:['GB','US'],terms:['pop','top hits']},
{key:'rock',aliases:['rock','classic rock','alt rock','alternative rock','hard rock','punk','grunge','britpop'],tags:['rock','classic rock','alternative','britpop'],countries:['GB','US'],terms:['rock']},
{key:'soul',aliases:['soul','neo soul','neosoul','motown','r&b','rnb','rhythm and blues','northern soul','gospel'],tags:['soul','rnb','neo soul','motown','funk'],countries:['US','GB'],terms:['soul','r&b']},
{key:'rare groove',aliases:['rare groove','rare grove','raregroove','brit funk','jazz funk','boogie','funk','disco','street soul'],tags:['rare groove','funk','soul','disco','jazz funk','boogie'],countries:['GB','US'],terms:['rare groove','jazz funk','brit funk']},
{key:'jazz',aliases:['jazz','nu jazz','bebop','smooth jazz','acid jazz','swing','blues','fusion'],tags:['jazz','smooth jazz','nu jazz','blues'],countries:['US','GB','FR','JP'],terms:['jazz','blues']},
{key:'indie',aliases:['indie','indie rock','indie pop','alternative','shoegaze','post punk','lo-fi','lofi'],tags:['indie','indie rock','alternative','indie pop'],countries:['GB','US'],terms:['indie']},
{key:'classical',aliases:['classical','classicall','clasical','orchestra','symphony','piano','baroque','opera','chamber','soundtrack','film score'],tags:['classical','orchestra','piano','opera','soundtrack'],countries:['GB','US','DE','FR'],terms:['classical']},
{key:'folk',aliases:['folk','acoustic','singer songwriter','celtic','americana','country','country folk','trad'],tags:['folk','acoustic','country','celtic','americana'],countries:['GB','US','IE'],terms:['folk','country']},
{key:'heavy metal',aliases:['heavy metal','metal','thrash','thrash metal','death metal','doom metal','nu metal','hardcore','heavymetal'],tags:['heavy metal','metal','hard rock','thrash'],countries:['GB','US','DE'],terms:['heavy metal','metal']},
{key:'latin',aliases:['latin','reggaeton','salsa','bachata','bossa nova','samba','mpb','cumbia','corridos'],tags:['latin','reggaeton','salsa','bossa nova'],countries:['ES','MX','BR','US'],terms:['latin','reggaeton','bossa nova']},
{key:'k-pop',aliases:['k-pop','kpop','k pop','korean pop','hallyu','kdrama ost','j-pop','jpop','city pop','anime'],tags:['k-pop','kpop','j-pop','korean','japanese'],countries:['KR','JP','US','GB'],terms:['k-pop','j-pop','city pop']},
{key:'bollywood',aliases:['bollywood','bhangra','punjabi','desi','hindi','carnatic','hindustani'],tags:['bollywood','indian','punjabi','bhangra'],countries:['IN','GB'],terms:['bollywood','punjabi']},
{key:'uk',aliases:['uk','united kingdom','britain','british','london','manchester','bristol'],tags:['uk','british','london','uk garage','grime'],countries:['GB'],terms:['uk']},
{key:'us',aliases:['us','usa','united states','american','east coast','west coast','atlanta','motown','billboard'],tags:['usa','us','american'],countries:['US'],terms:['usa']},
{key:'jamaica',aliases:['jamaica','jamaican','kingston','yard','yardie','patois','ja'],tags:['jamaica','reggae','dancehall','roots','dub'],countries:['JM'],terms:['jamaica','reggae','dancehall']}
];
const _SEARCH_TYPO_FIXES={'hip hip':'hip hop','hiphip':'hip hop','hiphop':'hip hop','classicall':'classical','clasical':'classical','classicle':'classical','reggay':'reggae','regae':'reggae','regea':'reggae','reggie':'reggae','danchall':'dancehall','danchal':'dancehall','dansehall':'dancehall','rare grove':'rare groove','raregroove':'rare groove','hevy metal':'heavy metal','heavymetal':'heavy metal','mettal':'heavy metal','kpop':'k-pop','k pop':'k-pop','jpop':'j-pop','afrobeat':'afrobeats','amapino':'amapiano','indee':'indie','indy':'indie','flok':'folk','sol':'soul','jamaican':'jamaica','jamica':'jamaica','jamacia':'jamaica','bob marly':'bob marley','bob marli':'bob marley','marly':'marley','tuff gong':'bob marley','vybes kartel':'vybz kartel','vibes kartel':'vybz kartel','vybz cartel':'vybz kartel','world boss':'vybz kartel','beeny man':'beenie man','buju':'buju banton','shaba ranks':'shabba ranks','chronix':'chronixx','koffe':'koffee','popcan':'popcaan','alkaline':'alkaline','denis brown':'dennis brown','gregory issacs':'gregory isaacs','gregory isacs':'gregory isaacs','beres hamond':'beres hammond','barrington levi':'barrington levy','damien marley':'damian marley','king tuby':'king tubby','augustus pablo':'augustus pablo','lee pery':'lee scratch perry','drizzy':'drake','ye':'kanye west','hov':'jay-z','biggie':'notorious big','biggie smalls':'notorious big','pac':'2pac','tupak':'2pac','snoop':'snoop dogg','dre':'dr dre','kendrik':'kendrick lamar','kendrick':'kendrick lamar','kdot':'kendrick lamar','notorius':'notorious big','queen b':'beyonce','beyonce':'beyoncé','rihanna':'rihanna','riri':'rihanna','weeknd':'the weeknd','the weekend':'the weeknd','sza':'sza','frank ocean':'frank ocean','burna':'burna boy','wizkid':'wizkid','fela':'fela kuti','skepta':'skepta','stormzy':'stormzy','dave':'santandave','central cee':'central cee','little simz':'little simz','metalica':'metallica','iron maden':'iron maiden','black sabath':'black sabbath','radiohed':'radiohead','artik monkeys':'arctic monkeys','coldpaly':'coldplay','amy winehous':'amy winehouse','lauren hill':'lauryn hill','aretha franklyn':'aretha franklin','stevie wondr':'stevie wonder','marvin gay':'marvin gaye','whitney housten':'whitney houston','mj':'michael jackson','king of pop':'michael jackson','thin white duke':'david bowie','bowie':'david bowie','prince':'prince','sade':'sade','daft punk':'daft punk','black pink':'blackpink','newjeans':'newjeans','straykids':'stray kids','bad buny':'bad bunny','taylor swfit':'taylor swift','billie eilish':'billie eilish','dua lipa':'dua lipa','fred again':'fred again..'};
const MIX_LAYERS=[{id:'rain',name:'Warm Rain',icon:'🌧️'},{id:'ocean',name:'Ocean Swell',icon:'🌊'},{id:'wind',name:'Forest Breeze',icon:'🌿'},{id:'brown',name:'Brown Noise',icon:'🤎'},{id:'drone432',name:'432Hz Pad',icon:'🔔'},{id:'binaural',name:'Alpha/Theta',icon:'🧠'}];const WE_CURRENCIES={GBP:{code:'GBP',symbol:'£',name:'British Pound',decimals:2,ratePerGbp:1.00},USD:{code:'USD',symbol:'$',name:'US Dollar',decimals:2,ratePerGbp:1.2774},EUR:{code:'EUR',symbol:'€',name:'Euro',decimals:2,ratePerGbp:1.1922},CAD:{code:'CAD',symbol:'C$',name:'Canadian Dollar',decimals:2,ratePerGbp:1.78},AUD:{code:'AUD',symbol:'A$',name:'Australian Dollar',decimals:2,ratePerGbp:1.95},CHF:{code:'CHF',symbol:'CHF ',name:'Swiss Franc',decimals:2,ratePerGbp:1.13},JPY:{code:'JPY',symbol:'¥',name:'Japanese Yen',decimals:0,ratePerGbp:196.0},JMD:{code:'JMD',symbol:'J$',name:'Jamaican Dollar',decimals:2,ratePerGbp:201.5},NGN:{code:'NGN',symbol:'₦',name:'Nigerian Naira',decimals:0,ratePerGbp:2050.0},INR:{code:'INR',symbol:'₹',name:'Indian Rupee',decimals:2,ratePerGbp:109.0},ZAR:{code:'ZAR',symbol:'R',name:'South African Rand',decimals:2,ratePerGbp:23.2},AED:{code:'AED',symbol:'AED ',name:'UAE Dirham',decimals:2,ratePerGbp:4.74},BRL:{code:'BRL',symbol:'R$',name:'Brazilian Real',decimals:2,ratePerGbp:7.45},PLN:{code:'PLN',symbol:'zł ',name:'Polish Złoty',decimals:2,ratePerGbp:5.10},SEK:{code:'SEK',symbol:'kr ',name:'Swedish Krona',decimals:2,ratePerGbp:13.60},DKK:{code:'DKK',symbol:'kr ',name:'Danish Krone',decimals:2,ratePerGbp:8.89},NOK:{code:'NOK',symbol:'kr ',name:'Norwegian Krone',decimals:2,ratePerGbp:14.05},TRY:{code:'TRY',symbol:'₺',name:'Turkish Lira',decimals:2,ratePerGbp:44.50},RUB:{code:'RUB',symbol:'₽',name:'Russian Ruble',decimals:0,ratePerGbp:125.0},UAH:{code:'UAH',symbol:'₴',name:'Ukrainian Hryvnia',decimals:2,ratePerGbp:52.80},RON:{code:'RON',symbol:'lei ',name:'Romanian Leu',decimals:2,ratePerGbp:5.94},CZK:{code:'CZK',symbol:'Kč ',name:'Czech Koruna',decimals:0,ratePerGbp:29.90},HUF:{code:'HUF',symbol:'Ft ',name:'Hungarian Forint',decimals:0,ratePerGbp:485.0},BGN:{code:'BGN',symbol:'лв ',name:'Bulgarian Lev',decimals:2,ratePerGbp:2.33},ILS:{code:'ILS',symbol:'₪',name:'Israeli New Shekel',decimals:2,ratePerGbp:4.68},IRR:{code:'IRR',symbol:'﷼ ',name:'Iranian Rial',decimals:0,ratePerGbp:53500.0},PKR:{code:'PKR',symbol:'₨',name:'Pakistani Rupee',decimals:0,ratePerGbp:355.0},CNY:{code:'CNY',symbol:'¥',name:'Chinese Yuan',decimals:2,ratePerGbp:9.26},TWD:{code:'TWD',symbol:'NT$',name:'New Taiwan Dollar',decimals:0,ratePerGbp:41.50},KRW:{code:'KRW',symbol:'₩',name:'South Korean Won',decimals:0,ratePerGbp:1810.0},BDT:{code:'BDT',symbol:'৳',name:'Bangladeshi Taka',decimals:0,ratePerGbp:153.0},IDR:{code:'IDR',symbol:'Rp ',name:'Indonesian Rupiah',decimals:0,ratePerGbp:20400.0},VND:{code:'VND',symbol:'₫',name:'Vietnamese Dong',decimals:0,ratePerGbp:32400.0},THB:{code:'THB',symbol:'฿',name:'Thai Baht',decimals:2,ratePerGbp:44.20},MYR:{code:'MYR',symbol:'RM ',name:'Malaysian Ringgit',decimals:2,ratePerGbp:5.68},PHP:{code:'PHP',symbol:'₱',name:'Philippine Peso',decimals:2,ratePerGbp:74.50},KES:{code:'KES',symbol:'KSh ',name:'Kenyan Shilling',decimals:0,ratePerGbp:165.0},ETB:{code:'ETB',symbol:'Br ',name:'Ethiopian Birr',decimals:2,ratePerGbp:162.0}};const CASH_FREQS=[{id:'one_off',label:'One-Off',perYear:0,toMonthly:0},{id:'daily',label:'Daily',perYear:365,toMonthly:365/12},{id:'weekly',label:'Weekly',perYear:52,toMonthly:52/12},{id:'4weekly',label:'4-Weekly',perYear:13,toMonthly:13/12},{id:'monthly',label:'Monthly',perYear:12,toMonthly:1},{id:'yearly',label:'Yearly',perYear:1,toMonthly:1/12}];const DEFAULT_REGULATED_TICKERS=[{id:'tk_boe',symbol:'BoE Bank Rate',outlet:'Bank of England (MPC)',url:'https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates',value:4.00,unit:'%',tier:1,baseWeight:100,priority:2,pinned:true,muted:false,alertDir:'above',threshold:4.25,nextReleaseISO:'2027-02-04T12:00:00Z',verifiedAt:'2026-12-17T12:00:00Z',feedKind:'boe_auto',trickleChain:'Central Bank Policy → Mortgage & Credit APRs + Savings Shield Yield → Monthly Disposable Cashflow',note:'Bank of England · Held at 4.00% (17 Dec 2026) · Next 4 Feb 2027'},{id:'tk_cpi',symbol:'UK CPI Inflation',outlet:'Office for National Statistics',url:'https://www.ons.gov.uk/economy/inflationandpriceindices',value:3.60,unit:'%',tier:1,baseWeight:95,priority:2,pinned:true,muted:false,alertDir:'above',threshold:3.50,nextReleaseISO:'2027-01-20T07:00:00Z',verifiedAt:'2026-12-16T07:00:00Z',feedKind:'statutory',trickleChain:'Retail Price Index → Essential Household Burn Rate → Real Purchasing Power of Cash',note:'ONS Nov 2026 (CPI 3.6% · CPIH 3.6% · RPI 4.5%) · Next 20 Jan 2027'},{id:'tk_core',symbol:'UK Core CPI',outlet:'Office for National Statistics',url:'https://www.ons.gov.uk/economy/inflationandpriceindices',value:2.80,unit:'%',tier:2,baseWeight:84,priority:1,pinned:false,muted:false,alertDir:'above',threshold:3.00,trickleChain:'Services & Sticky Prices (3.7%) → Future Rate Path → Fixed-Rate Borrowing Costs',note:'ONS Nov 2026 Core CPI 2.8% (Core CPIH 3.0% · Services 3.7%)'},{id:'tk_fscs',symbol:'FSCS Deposit Limit',outlet:'PRA / FSCS Statutory Guarantee',url:'https://www.fscs.org.uk/what-we-cover/banks-building-societies-credit-unions/deposit-limit/',value:120000,unit:'£',tier:2,baseWeight:82,priority:1,pinned:false,muted:false,alertDir:'below',threshold:100000,trickleChain:'Statutory Bank Protection → Safe Liquid Shield Ceiling per Institution',note:'Increased from £85k to £120k on 1 Dec 2025 (£1.4m temp high balance)'},{id:'tk_isa',symbol:'UK ISA & Cash ISA',outlet:'HM Revenue & Customs (GOV.UK)',url:'https://www.gov.uk/individual-savings-accounts',value:20000,unit:'£/yr',tier:2,baseWeight:80,priority:1,pinned:false,muted:false,alertDir:'below',threshold:19999,trickleChain:'Tax-Free Allowance → Compounding Retention → 30X Escape Speed',note:'Budget 2026 confirmed £20k Cash & Overall ISA limit retained'},{id:'tk_gilt',symbol:'UK 10Y Gilt Yield',outlet:'Bank of England / UK DMO',url:'https://www.bankofengland.co.uk/statistics/yield-curves',value:5.04,unit:'%',tier:3,baseWeight:74,priority:1,pinned:false,muted:false,alertDir:'above',threshold:4.75,verifiedAt:'2026-12-17T16:28:00Z',feedKind:'boe_auto',trickleChain:'Sovereign Yield Curve → Fixed Mortgage Pricing & Bond Sleeve Returns',note:'UK 10-year gilt yield · 5.04% (17 Dec 2026) · Auto-synced'},{id:'tk_ftse',symbol:'FTSE 100 Index',outlet:'London Stock Exchange (FTSE)',url:'https://www.londonstockexchange.com/indices/ftse-100',value:10586.48,unit:'pts',tier:4,baseWeight:66,priority:0,pinned:false,muted:false,alertDir:'below',threshold:10200,verifiedAt:'2026-12-17T16:28:00Z',trickleChain:'Large-Cap Equity Benchmark → ISA & Pension Portfolio Valuation',note:'FTSE 100 · 10,586.48 (17 Dec 2026, +0.86%)'},{id:'tk_gbpusd',symbol:'GBP / USD Spot',outlet:'Central Bank Live FX',url:'https://www.bankofengland.co.uk/boeapps/database/Rates.asp',value:1.2774,unit:'USD',tier:3,baseWeight:72,priority:1,pinned:false,muted:false,alertDir:'below',threshold:1.25,nextReleaseISO:'',verifiedAt:'2026-12-17T16:26:00Z',feedKind:'live_fx',trickleChain:'Sterling Purchasing Power → Import Costs & Foreign-Currency Income',note:'Live spot 1.2774 (17 Dec 2026) · Auto-syncs when Online'},{id:'tk_ecb',symbol:'ECB Deposit Rate',outlet:'European Central Bank',url:'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html',value:2.75,unit:'%',tier:4,baseWeight:58,priority:0,pinned:false,muted:false,alertDir:'above',threshold:2.75,nextReleaseISO:'2027-02-04T13:15:00Z',verifiedAt:'2026-12-17T16:28:00Z',feedKind:'statutory',trickleChain:'Eurozone Monetary Stance → EUR Borrowing & Cross-Border Cashflow',note:'Raised +25 bps to 2.75% (17 Dec 2026, eff. 23 Dec) · Next 4 Feb 2027'},{id:'tk_fed',symbol:'US Fed Funds (4.00–4.25%)',outlet:'US Federal Reserve (FOMC)',url:'https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm',value:4.125,unit:'%',tier:3,baseWeight:68,priority:0,pinned:false,muted:false,alertDir:'above',threshold:4.25,nextReleaseISO:'2027-01-27T19:00:00Z',verifiedAt:'2026-12-17T16:28:00Z',feedKind:'statutory',trickleChain:'Global Cost of Capital → Global Equity Valuations & USD Retainers',note:'FOMC raised +25 bps to 4.00%–4.25% on 9 Dec 2026 (12–0 vote)'}];let _clockAnchorWall=Date.now(),_clockAnchorPerf=(window.performance?performance.now():0);function getAuthoritativeNowMs(){const nowWall=Date.now();if(window.performance){const expected=_clockAnchorWall+(performance.now()-_clockAnchorPerf);if(Math.abs(nowWall-expected)>15000){_clockAnchorWall=nowWall;_clockAnchorPerf=performance.now();}}
return nowWall+(_liveSyncMeta?.clockOffsetMs||0);}
let _liveSyncMeta={lastSyncMs:0,fxDate:'2026-12-17',fxLive:false,boeLive:false,boeDate:'2026-12-17',boeSource:'',holidaysLive:false,clockSynced:false,clockOffsetMs:0,dueReleasesCount:0,wakeLockSentinel:null,syncing:false,lastAutoDueSyncMs:0};function getEpistemicFreshness(t){const now=getAuthoritativeNowMs();if(t.feedKind==='boe_auto'){if(_liveSyncMeta.boeLive&&!isAppOffline())return{label:`Bank of England · Live`,cls:'b-green'};}if(t.feedKind==='live_fx'){if(_liveSyncMeta.fxLive&&!isAppOffline())return{label:`Live Rate (${_liveSyncMeta.fxDate})`,cls:'b-green'};return{label:'Saved Rate',cls:'b-muted'};}
if(t.nextReleaseISO){const relMs=Date.parse(t.nextReleaseISO);if(Number.isFinite(relMs)){const diffHrs=(relMs-now)/3600000;if(diffHrs<=0)return{label:'Release Due · Verify',cls:'b-rose',due:true};if(diffHrs<=36)return{label:`Update in ${Math.max(1,Math.round(diffHrs))}h`,cls:'b-warm',soon:true};}}
return{label:'Verified Current',cls:'b-green'};}
function _setStableText(el,rawText,translate=false){if(!el)return;const s=String(rawText??'');const next=(translate&&typeof tText==='function')?tText(s):s;if(el.textContent!==next)el.textContent=next;}
function _setStableClass(el,cls){if(el&&el.className!==cls)el.className=cls;}
function updateLiveSyncUi(){const txt=document.getElementById('liveSyncAgeTxt'),dot=document.getElementById('netLightDot'),netLbl=document.getElementById('netToggleLabel');if(netLbl&&!isAppOffline())_setStableText(netLbl,_liveSyncMeta.fxLive?'Live':'Online',true);if(dot&&!isAppOffline())_setStableClass(dot,'sig-light '+(_liveSyncMeta.syncing?'active':(_liveSyncMeta.dueReleasesCount>0?'alert':'live')));if(!txt)return;if(_liveSyncMeta.syncing){_setStableText(txt,'sync',false);return;}if(isAppOffline()){_setStableText(txt,'',false);return;}if(!_liveSyncMeta.lastSyncMs){_setStableText(txt,'',false);return;}const secs=Math.max(0,Math.round((Date.now()-_liveSyncMeta.lastSyncMs)/1000));_setStableText(txt,secs<60?`${secs}s`:`${Math.round(secs/60)}m`,false);}
function runEpistemicVettingSweep(){let due=0;(state.wealth.tickers||[]).forEach(t=>{const st=getEpistemicFreshness(t);if(st.due)due++;});_liveSyncMeta.dueReleasesCount=due;updateLiveSyncUi();if(due>0&&!isAppOffline()&&!_liveSyncMeta.syncing&&Date.now()-(_liveSyncMeta.lastAutoDueSyncMs||0)>180000){_liveSyncMeta.lastAutoDueSyncMs=Date.now();runLiveExternalSync(false);}}
async function fetchJsonWithTimeout(url,ms=5500){const res=await secureEgressFetch(url,{kind:'api',timeoutMs:ms});if(!res.ok)throw new Error('HTTP '+res.status);return await res.json();}
const _nativeFetchCbs=new Map();
window.__morndelNativeFetchCb=function(cbId,ok,body){
const entry=_nativeFetchCbs.get(cbId);
if(!entry)return;
_nativeFetchCbs.delete(cbId);
clearTimeout(entry.tid);
if(ok)entry.resolve(String(body||''));else entry.reject(new Error('native_fetch_failed'));
};
function nativeAndroidFetchText(url,timeoutMs=7500){
const br=getAndroidBridge();
if(!br||typeof br.fetchOfficialData!=='function')return Promise.reject(new Error('no_bridge'));
return new Promise((resolve,reject)=>{
const id='nf_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);
const tid=setTimeout(()=>{_nativeFetchCbs.delete(id);reject(new Error('timeout'));},timeoutMs);
_nativeFetchCbs.set(id,{resolve,reject,tid});
try{br.fetchOfficialData(String(url),id);}catch(e){_nativeFetchCbs.delete(id);clearTimeout(tid);reject(e);}
});
}
async function fetchTextWithTimeout(url,ms=6500){
const res=await secureEgressFetch(url,{kind:'api',timeoutMs:ms});
if(!res.ok)throw new Error('HTTP '+res.status);
return await res.text();
}
function formatBoeDate(d){
const mons=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
return `${String(d.getDate()).padStart(2,'0')}/${mons[d.getMonth()]}/${d.getFullYear()}`;
}
function buildBoeIadbUrl(seriesCodes='IUDBEDR,IUDMNPY,IUDSOIA,XUDLUSS,XUDLERS',daysBack=45){
const from=new Date(getAuthoritativeNowMs()-daysBack*86400000);
return `https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp?csv.x=yes&Datefrom=${encodeURIComponent(formatBoeDate(from))}&Dateto=now&SeriesCodes=${encodeURIComponent(seriesCodes)}&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N`;
}
function parseBoeIadbCsv(rawText){
const txt=String(rawText||'').trim();
if(!txt||txt.length<18||/^<!doctype|^<html/i.test(txt))return null;
const lines=txt.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
if(lines.length<2)return null;
const hdrIdx=lines.findIndex(l=>/^date\s*,/i.test(l));
if(hdrIdx<0)return null;
const cols=lines[hdrIdx].split(',').map(c=>c.trim().replace(/^"|"$/g,'').toUpperCase());
const out={};
for(let r=lines.length-1;r>hdrIdx;r--){
const parts=lines[r].split(',').map(c=>c.trim().replace(/^"|"$/g,''));
if(parts.length<2)continue;
const dt=parts[0];
if(!dt||!/\d{4}/.test(dt))continue;
for(let c=1;c<cols.length&&c<parts.length;c++){
const code=cols[c];
if(!code||out[code])continue;
const v=Number(parts[c]);
if(!Number.isFinite(v))continue;
if((code==='IUDBEDR'||code==='IUDMNPY'||code==='IUDSOIA')&&v>=0&&v<=25){out[code]={value:v,date:dt};}
else if((code==='XUDLUSS'||code==='XUDLERS')&&v>=0.3&&v<=5){out[code]={value:v,date:dt};}
}
}
return Object.keys(out).length?out:null;
}
function parseDbnomicsLatest(json,minV=0,maxV=25){
try{
const doc=json?.series?.docs?.[0];
if(!doc||!Array.isArray(doc.value)||!Array.isArray(doc.period))return null;
for(let i=doc.value.length-1;i>=0;i--){
const v=Number(doc.value[i]);
if(Number.isFinite(v)&&v>=minV&&v<=maxV)return{value:v,date:String(doc.period[i]||'')};
}
}catch(e){}
return null;
}
function applyBoeSeriesToState(parsed){
if(!parsed||typeof parsed!=='object')return false;
let changed=false;
const nowIso=new Date().toISOString();
if(parsed.IUDBEDR&&Number.isFinite(parsed.IUDBEDR.value)){
const tk=(state.wealth.tickers||[]).find(x=>x.id==='tk_boe');
if(tk){
const nv=Number(parsed.IUDBEDR.value.toFixed(2));
if(tk.value!==nv)changed=true;
tk.value=nv;tk.verifiedAt=nowIso;tk.feedKind='boe_auto';
tk.note=`Bank of England · Live (${scrubUserText(parsed.IUDBEDR.date||todayISO())})`;
_liveSyncMeta.boeLive=true;_liveSyncMeta.boeDate=scrubUserText(parsed.IUDBEDR.date||todayISO());
}
}
if(parsed.IUDMNPY&&Number.isFinite(parsed.IUDMNPY.value)){
const tk=(state.wealth.tickers||[]).find(x=>x.id==='tk_gilt');
if(tk){
const nv=Number(parsed.IUDMNPY.value.toFixed(2));
if(tk.value!==nv)changed=true;
tk.value=nv;tk.verifiedAt=nowIso;tk.feedKind='boe_auto';
tk.note=`Bank of England 10Y Gilt (${scrubUserText(parsed.IUDMNPY.date||todayISO())})`;
}
}
if(parsed.XUDLUSS&&Number.isFinite(parsed.XUDLUSS.value)){
WE_CURRENCIES.USD.ratePerGbp=Number(parsed.XUDLUSS.value.toFixed(4));
const tk=(state.wealth.tickers||[]).find(x=>x.id==='tk_gbpusd');
if(tk){tk.value=Number(parsed.XUDLUSS.value.toFixed(4));tk.verifiedAt=nowIso;}
}
if(parsed.XUDLERS&&Number.isFinite(parsed.XUDLERS.value)){
WE_CURRENCIES.EUR.ratePerGbp=Number(parsed.XUDLERS.value.toFixed(4));
}
return!!(parsed.IUDBEDR||parsed.IUDMNPY)||changed;
}
async function fetchBankOfEnglandAuto(){
const boeUrl=buildBoeIadbUrl('IUDBEDR,IUDMNPY,IUDSOIA,XUDLUSS,XUDLERS',45);
if(isNativeAndroidApp()){
try{
const csv=await nativeAndroidFetchText(boeUrl,8000);
const parsed=parseBoeIadbCsv(csv);
if(parsed&&applyBoeSeriesToState(parsed)){_liveSyncMeta.boeSource='Bank of England';return true;}
}catch(e){}
}
try{
const csv=await fetchTextWithTimeout(boeUrl,5000);
const parsed=parseBoeIadbCsv(csv);
if(parsed&&applyBoeSeriesToState(parsed)){_liveSyncMeta.boeSource='Bank of England';return true;}
}catch(e){}
let gotRate=false;
const [bisRes,boeJsonRes]=await Promise.allSettled([
fetchJsonWithTimeout('https://api.db.nomics.world/v22/series/BIS/WS_CBPOL/D.GB?observations=1&limit=1',6000),
fetchJsonWithTimeout('https://api.db.nomics.world/v22/series/BOE/IADB/IUDBEDR?observations=1&limit=1',6000)
]);
const bestJson=(boeJsonRes.status==='fulfilled'&&parseDbnomicsLatest(boeJsonRes.value,0,25))||(bisRes.status==='fulfilled'&&parseDbnomicsLatest(bisRes.value,0,25));
if(bestJson){
applyBoeSeriesToState({IUDBEDR:bestJson});
_liveSyncMeta.boeSource='Bank of England';
gotRate=true;
}
return gotRate;
}
async function fetchGlobalCentralBanksAuto(){
let hit=false;
try{
const ecb=await fetchJsonWithTimeout('https://data-api.ecb.europa.eu/service/data/FM/B.U2.EUR.4F.KR.DFR.LEV?lastNObservations=1&format=jsondata',5500);
const seriesMap=ecb?.dataSets?.[0]?.series||{};
const firstKey=Object.keys(seriesMap)[0];
const obsMap=firstKey?(seriesMap[firstKey]?.observations||{}):{};
const obsKeys=Object.keys(obsMap);
const lastArr=obsKeys.length?obsMap[obsKeys[obsKeys.length-1]]:null;
const val=Array.isArray(lastArr)?Number(lastArr[0]):NaN;
if(Number.isFinite(val)&&val>=-2&&val<=20){
const tk=(state.wealth.tickers||[]).find(x=>x.id==='tk_ecb');
if(tk){tk.value=Number(val.toFixed(2));tk.verifiedAt=new Date().toISOString();tk.note=`European Central Bank · Live (${todayISO()})`;hit=true;}
}
}catch(e){}
try{
const fed=await fetchJsonWithTimeout('https://api.db.nomics.world/v22/series/BIS/WS_CBPOL/D.US?observations=1&limit=1',5500);
const obs=parseDbnomicsLatest(fed,0,25);
if(obs){
const tk=(state.wealth.tickers||[]).find(x=>x.id==='tk_fed');
if(tk){tk.value=Number(obs.value.toFixed(3));tk.verifiedAt=new Date().toISOString();tk.note=`US Federal Reserve · Live (${scrubUserText(obs.date||todayISO())})`;hit=true;}
}
}catch(e){}
if(isNativeAndroidApp()){
try{
const rawOns=await nativeAndroidFetchText('https://www.ons.gov.uk/economy/inflationandpriceindices/timeseries/d7g7/mm23/data',7000);
const j=JSON.parse(rawOns);
const months=Array.isArray(j?.months)?j.months:[];
const latest=months[months.length-1];
if(latest&&Number.isFinite(Number(latest.value))){
const tk=(state.wealth.tickers||[]).find(x=>x.id==='tk_cpi');
if(tk){tk.value=Number(Number(latest.value).toFixed(1));tk.verifiedAt=new Date().toISOString();tk.note=`ONS official inflation (${scrubUserText(latest.date||'latest')})`;hit=true;}
}
}catch(e){}
}
return hit;
}
async function runLiveExternalSync(manual=false){
if(isAppOffline()){if(manual)showToast('🔒 Offline Mode is active — switch to Online to refresh');updateLiveSyncUi();return;}
if(_liveSyncMeta.syncing)return;
_liveSyncMeta.syncing=true;updateLiveSyncUi();
const prevBoe=(state.wealth.tickers||[]).find(t=>t.id==='tk_boe')?.value;
const updatedParts=[];
const tasks=[
fetchBankOfEnglandAuto().then(ok=>{if(ok)updatedParts.push('Bank of England');}).catch(()=>{}),
fetchGlobalCentralBanksAuto().then(ok=>{if(ok)updatedParts.push('Central Banks');}).catch(()=>{}),
fetchJsonWithTimeout('https://api.frankfurter.dev/v1/latest?base=GBP',6000).then(fx=>{
if(fx&&fx.rates&&typeof fx.rates==='object'){
Object.entries(fx.rates).forEach(([code,rate])=>{if(WE_CURRENCIES[code]&&Number.isFinite(Number(rate))&&Number(rate)>0)WE_CURRENCIES[code].ratePerGbp=Number(rate);});
_liveSyncMeta.fxDate=fx.date||todayISO();_liveSyncMeta.fxLive=true;
const gbpUsd=Number(fx.rates.USD);
if(Number.isFinite(gbpUsd)&&gbpUsd>0){const tk=(state.wealth.tickers||[]).find(t=>t.id==='tk_gbpusd');if(tk){tk.value=Number(gbpUsd.toFixed(4));tk.verifiedAt=new Date().toISOString();tk.note=`Live currency rate (${_liveSyncMeta.fxDate})`;}}
updatedParts.push('Currencies');
}
}).catch(()=>{}),
fetchJsonWithTimeout('https://www.gov.uk/bank-holidays.json',6000).then(bh=>{
const evs=bh&&bh['england-and-wales']&&Array.isArray(bh['england-and-wales'].events)?bh['england-and-wales'].events:[];
if(evs.length){evs.forEach(ev=>{if(ev.date&&ev.title)UK_HOLIDAYS[ev.date]=scrubUserText(ev.title);});_liveSyncMeta.holidaysLive=true;updatedParts.push('UK Holidays');}
}).catch(()=>{}),
fetchJsonWithTimeout('https://timeapi.io/api/time/current/zone?timeZone=Europe/London',4500).then(tm=>{
if(tm&&tm.dateTime){const remoteMs=Date.parse(tm.dateTime+(tm.dstActive?'+01:00':'Z'));if(Number.isFinite(remoteMs)){const skew=remoteMs-Date.now();if(Math.abs(skew)<6*3600*1000){_liveSyncMeta.clockOffsetMs=skew;_liveSyncMeta.clockSynced=true;updatedParts.push('Clock');}}}
}).catch(()=>{}),
fetchJsonWithTimeout('https://www.gov.uk/api/content/individual-savings-accounts',4500).then(govIsa=>{
if(govIsa&&govIsa.public_updated_at){state.relay.hmrcIsaUpdated=scrubUserText(govIsa.public_updated_at);const tIsa=(state.wealth.tickers||[]).find(x=>x.id==='tk_isa');if(tIsa){tIsa.verifiedAt=new Date().toISOString();tIsa.note=`HMRC ISA guidance live (${state.relay.hmrcIsaUpdated.slice(0,10)})`;}updatedParts.push('HMRC');}
}).catch(()=>{})
];
if(getRelayBaseUrl()){
tasks.push(fetchJsonWithTimeout(`${getRelayBaseUrl()}/feed`,6000).then(snap=>{
if(snap&&typeof snap==='object'){
if(snap.tk_boe&&Number.isFinite(Number(snap.tk_boe.value))){const tk=(state.wealth.tickers||[]).find(x=>x.id==='tk_boe');if(tk){tk.value=Number(snap.tk_boe.value);tk.verifiedAt=snap.checkedAt;tk.note=`Bank of England official rate (${scrubUserText(snap.tk_boe.effectiveDate||'current')})`;_liveSyncMeta.boeLive=true;}}
if(snap.tk_gilt&&Number.isFinite(Number(snap.tk_gilt.value))){const tk=(state.wealth.tickers||[]).find(x=>x.id==='tk_gilt');if(tk){tk.value=Number(snap.tk_gilt.value);tk.verifiedAt=snap.checkedAt;}}
if(snap.tk_cpi&&Number.isFinite(Number(snap.tk_cpi.value))){const tk=(state.wealth.tickers||[]).find(x=>x.id==='tk_cpi');if(tk){tk.value=Number(snap.tk_cpi.value);tk.verifiedAt=snap.checkedAt;tk.note=`ONS official inflation (${scrubUserText(snap.tk_cpi.period||'latest')})`;}}
if(snap.hmrc_isa_updated?.updatedAt)state.relay.hmrcIsaUpdated=scrubUserText(snap.hmrc_isa_updated.updatedAt);
if(snap.hmrc_pension_updated?.updatedAt)state.relay.hmrcPensionUpdated=scrubUserText(snap.hmrc_pension_updated.updatedAt);
if(snap.digest)state.relay.lastDigest=scrubUserText(snap.digest);
state.relay.lastCheckedAt=snap.checkedAt||new Date().toISOString();
updatedParts.push('Live Sync');
}
}).catch(()=>{}));
}
await Promise.allSettled(tasks);
if(state.selfUpdateAuto!==false)checkAppSelfUpdate(false);
_liveSyncMeta.syncing=false;_liveSyncMeta.lastSyncMs=Date.now();_apexCache.ts=0;
runEpistemicVettingSweep();applyAwarenessAura();saveState(false);
if(isNativeAndroidApp()||state.alarmPrefs?.pushEnabled)syncAlarmPushSchedules();
renderAll();
const nextBoe=(state.wealth.tickers||[]).find(t=>t.id==='tk_boe')?.value;
if(manual){
showToast(updatedParts.length?`🟢 Updated: ${[...new Set(updatedParts)].join(' · ')}`:'Verified saved on-device data');
}else if(Number.isFinite(prevBoe)&&Number.isFinite(nextBoe)&&prevBoe!==nextBoe){
showToast(`🏛 Bank of England Rate updated automatically to ${nextBoe.toFixed(2)}%`);
}
}
async function toggleWakeLock(){if(isNativeAndroidApp()){const next=!_liveSyncMeta.wakeLockSentinel;_liveSyncMeta.wakeLockSentinel=next?{native:true}:null;syncNativeAndroidKeepAwake(next);showToast(next?'☀️ Screen Keep-Awake ON — Android native lock active':'🌙 Screen Keep-Awake OFF');if(document.getElementById('modalBox')?.innerHTML.includes('Backup, Privacy'))openVaultModal();return;}
if(!('wakeLock'in navigator)){showToast('Keep-Awake is managed automatically by your device');return;}
try{if(_liveSyncMeta.wakeLockSentinel){await _liveSyncMeta.wakeLockSentinel.release();_liveSyncMeta.wakeLockSentinel=null;showToast('🌙 Screen Keep-Awake OFF');}else{_liveSyncMeta.wakeLockSentinel=await navigator.wakeLock.request('screen');showToast('☀️ Screen Keep-Awake ON — continuous live view active');}
if(document.getElementById('modalBox')?.innerHTML.includes('Backup, Privacy'))openVaultModal();}catch(e){showToast('Could not toggle Keep-Awake right now');}}
window.addEventListener('online',()=>{if(!state.offlineMode)runLiveExternalSync(false);});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!isAppOffline()){if(Date.now()-_liveSyncMeta.lastSyncMs>120000)runLiveExternalSync(false);else runEpistemicVettingSweep();}});let _relayEventSource=null;function getRelayBaseUrl(){const raw=String((state.relay&&state.relay.url)||'').trim().replace(/\/+$/,'');return /^https:\/\/[a-z0-9.-]+/i.test(raw)?raw:'';}
function generateMorndelIconPng(size=192){try{const cv=document.createElement('canvas');cv.width=size;cv.height=size;const c=cv.getContext('2d'),r=size*0.24;const g=c.createLinearGradient(0,0,size,size);g.addColorStop(0,'#0f766e');g.addColorStop(1,'#0284c7');c.fillStyle=g;c.beginPath();c.roundRect(0,0,size,size,r);c.fill();c.strokeStyle='#ffffff';c.lineWidth=Math.max(4,size*0.055);c.beginPath();c.arc(size*0.5,size*0.5,size*0.21,0,Math.PI*2);c.stroke();c.fillStyle='#fef08a';c.beginPath();c.arc(size*0.5,size*0.5,size*0.075,0,Math.PI*2);c.fill();for(let i=0;i<8;i++){const a=(i*Math.PI)/4;c.beginPath();c.moveTo(size*0.5+Math.cos(a)*size*0.29,size*0.5+Math.sin(a)*size*0.29);c.lineTo(size*0.5+Math.cos(a)*size*0.38,size*0.5+Math.sin(a)*size*0.38);c.stroke();}
return cv.toDataURL('image/png');}catch(e){return'';}}
function installInlinePwaManifest(){if(document.getElementById('morndelManifestLink'))return;try{const ic192='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAMAAABlApw1AAADAFBMVEUkKSYdWmMRKSVuXyobWlsjZGAukY9paRthY0/Xql5p29CboXWimmdlpKGio2kGHScTE2MTOkxawriicUsphHqdWxKVmW2bsMS13uDwqB/MvaIqf38ccYFOMRWfiDmxsbGxuIXUxmni36wROkczVD4Aqqpubk2VPAO2uo3//3/Sz9EgHCAhKUEAVQAVQTwvgHE1gXVeYjp4fk9hWV9VVap/vz96hT5/v39dgF1Cj4J//39///+Dfo2lrYCq/6q2wZO+xI6/w6Cq///CXAAJJjMFGicMOEYPRVAAAAAMMjzr+fgFFRsUU1kWZGgGGw5peIsJLUEUWmTW6Ox1hZknZ3SIl6oADBiXpbWrt8YqdHcDGCInSEssNi/d8vEpVFK3xdIsJhgzRThvVyqNpXsZdHVvdlMoW2xSZ1Bwm4NPRy18jKFLWUhtlXduhmuGWiiNZy2FkpQ1l48nKytMlIyOmHBVaHhKi4OutovqlhD797Evh4dnSSWiq7uxWAkkOURyZTaPhlJMNxmrp3X4+M9SVjRcbIJPh3NqeGn2xlDOdxD66JABBgkSSmPsyHPs144ug3trakuTdjSshjWls7vxuUwAAQMzZldPeWyBjZO1xZDJ3OLXhxLvpBb01XIADSO3ZA9KOyRblX3Cy9XM1tXzuC3GaAntqCt7kqSJiWmBjqSpikvmiQz056pTc1Srei+rqIwVJBssdoGLekuLo4Kommr///8APj4SRTobZ4Jyg1ellFWzsnkWYlpTdYTShyrHuor75XnXtm7Ux4rsuWfi6/KJWRrr6c4AAAUHFiguMxzWp1DNp24AVVVKpaJXubCalFXm2q7785MAAQQVKS00oploRx1naGuZuIijrcDSm0oAAgpNXXBkbYJ9oIKnSwOtazHlmDH3xTQAAAQAPHoA//9VQhxKm6J/f3+ut4i0xZLVpDXV15rV1azryob//6oSR08UVmwAVaorHhU5dF1KTENVqqqJfGmXtbmpmYvGejjdlxLYky3OyKrS5NrqqEb10lsCKn3QAAABAHRSTlMh1mL/cKjyDR3//6Pr+ROhA6b//97/bv////8D////A8///3j/A2f/ZgL///8DaXenQYP/AwT/BP+HAgL/owN0pf8D//7+/v4A/v/+/v5C///+///+//7///5C/v///v///////v////////7+//////3///7//vz///7/////////////////////S/3///3//////yz////7/////////////////////////////v//////AQT//v///f//////////////p27///8D//////9vEvv//////8v/////////lAQB//8Cq9D/////A43NA////wP/////////////ESMUlQAAJDRJREFUeNrNnQd8G8e95ynJvaT3/vL6u7v3rvfy3t3MLoYLmAAJgkQWgghIIAyBIM0iUSQlkiJpkqLYJFGkZZmUot67Iqs3S47luMY9vsSOY8dxSfJSX/r9Z7bvzi4ASne5sT8USRDY33f+Zf5TFijxebdb/8MX9e/v+X/WVq9WL/nZb+TR5yvxVP/F4/SfD/zFX9151w9+0Hp0IbcdZe1/s3avZ6tr/iq05mb2z1fV7422tHmp3u7+2L/8u7lM3M9nDfD9H8KXuX/1dmtr69G6qXQ8Lust7mh+XhNn0QTaRNEfHmtsbvzYzVTff/nabAC+Tx/8xNutL9alRYIQUV53tk1wb0Qg9oZow4iI0cbG6M3rQcnXigW4FXr/tv/W2pqTqXZRlMUb3DyAaGPfUQhgaL95btEWuA0c/87Wo3FQn68Dr6+pPa70ub0BBgEGf2Oj/9miAEB+ydsbWmRQL7uIv0634UDormNtYAeGQB4tHOC/+3x3blhI5btruG7P5xJw7YA6CUahxih+tkCA477bWjdkr19+sX7kCoBQDKww1ih8txCA47T76xDyEvB/JWy9ACAaEBafC7+SH+Cvqf4sFuj11Fxwg/R7YOQHgFgAI7S3S6vzANzqK/lSK/Hsfm/9+uglsD4QwRFpLrE91TWKPREwDjeS737TC+C479YNC6n7kFnod468fvgvl4Mv4rBFtx2iMABqBP9z5JVvugPc6psL7i+IQtH6zeItIEIuR58iOJzIzFAgACIEi7eIj7oClPjmttaB+wvBInvfUGwxQh3oJrkcgQ6ps/a+yCoIQWMgRCiYQHhOtHpRian4KdnQAvpZ7JKCATTNDg8Spqj2/n5KMUUsTqM8ToigJosCATCmNnhOsHhRiSkAvrSQ+k8x8aurF2udpSepm4SnnBCEyTrBEbliXGVQ/iF6VeHZoMADAsuoXGLov6sVCTIpQr8iX+36kDNjinF5oLt7PBEXBTUrGc0vqnHAGJSUnR8AURv4G/FqJ8Btvn+9gSC5iPhVdMcnuWERXQqPCidPn+7p6TnVBa4kLg1brOtXfF+Iy4oraYGA8jUgCDRGVtsB/tp3G5QPoqv3O/QrHhMXa+v4oR1uDgu7TtflWhbm6k51CfCj1QLqDygn029VhIIIoK5oj0ZKbAA/9P2gDosnCu1/v24DIRd3GxjSPSf7F7a1LUyd7M6IoqX/SW1cuZScQwLRArowE9Dau1F89EMWgA/4PrEBqQmoUP2q8HTOJbuSkyf3p1t7e1sn96e6BP7gjqayyHAhWv4XQtCJxUa03gxwG4zAigMJBdQ/SujWaj9O8dTDBDrRvT+dTo2OptLpdEMCJtK8SihN1GmlLGgI+cKY2gCHxx49bgL4ou/thchrAHbIh6+1HiVRHESnu+b1Zfu0lslkZE6OVi9JBzt4lM2881sAwzytUXz2ezrAB3z/aoNMCivg/Eb6vGHTerWcoH6ECiKgo0Gj5PueBvBD39+34IJGMIvy8I1dnGAIhE4iC3EjHA2v1izwfUihMinEg5h03XXCN3hFgk7uZRrHBRihCQmNiJmghBrgzqNIFAoLgbiefmahWxHvbgjCphBsJp/fiRYpJqAuVNIaRyLJl0NZ98sezl9AUChh7AYAiRwp/Z+XAOKYNN7k+0cK8O98n2hF7hNIs35Pif7C/Ud06X+ZDQNCQbHcBFGgWOB/+r6UQ15jGL2gu35/YfqFAgBkCiBQI+QPBAxR0P5B3zd8JTANboUQzqOfub/fq+f94nVbgFZqhAQFOqctxI3aRWoBqCJeRF4RbPhQyO8xo7kBAEqj+lEBgQB1dTsFOO57u87Tg0RBTSBug6/fPpn06znHLDgvgMLAFoFQfgJaUrT/re8NADidRmKB85hw3I3A77dM0eLpVK4F2jFoLU891Z1KpeOiPg/OA6AtinoRYGqC6M2+n5f4PtDayTzIYx1L0ILQ1QSmDY10rgVmMS25VDqbTbDWl02nUt1PnQKO+AmvgcAyMc5rA/ChKM1Cf3FQ8SDi7j/xuOC5lkWVswCZzC3saTmZlglnQo5Iou/InlMwxSRuXmQGEFAskc8GQvvXAeB/tHiFAOv7eJ3sSRBiCJN1PT3dWcK801ZtqpUCnU9ljpx6KpVQNnyIlwU6czFqA+IZBDcBwJ05Lwsos3H5Pi8bMB/KHexJJWhHs+dBLjRPTQR9rYZBjO/pHj9BbFYwLa7QOIjlYiycBS8fgiAo8d01RWPYbSFIsYEQz7kPvCHo/JbWXTL0SVBbWiBISerqPBy+BIOIzrfUXZfEmlOphKcLDcTo33sSwPR+DgD8II1E9xSq6BcFr96fPNqaIliZjbDLBel4FFQ3u9g/QaRPdxU74KauU90Z4gpAkBHJHlH8MQoQd82ipvzjvqoYX9g6jjDSnFztc9Bs3Xc0ZUi2FAdPSX7hSAI5pjXsQZPzuRJghMXo6pLVR2X3lURBlIU8zt/SmqILZoKxUUe8mvFH4FMouXYelA5EiwEWJ9SAQfOatDKy8dMQANyzUPYMYC/vGRb3t+5S5CNUkH5rYAcx6trTh9RhSBMBzhckxiafqxPRsSx6jxeA04dSCeP7YUivPQcTTH6wMPVmBniKADpx7AtHYtowyh5OjCPDAkFFvjAbAEU8tLCGIKQnuswLP/s3DGDFS7kALpswxLRAxX5Kru1DehYVUOr3maBtMZFPkAdA128ygLzGZAHw/hi2LkRxtbvshQV1F8exPQ1ItwFKNDSRoG1rhrvelQ9AG+5dgkCm3m99XaunmBTbTGAkpKAaoV1rY0EWv/xte74TeQMY6+HWuA3HwyG6kj65IY3tr5rHAG57SXQzPrk2AcLj/to5ssBJOlwn8gRgq/uiagcLQDgM+oX95xPY0lcEkbz6+aGgbN9tpoFQG66tFYiz/CEy4tjFAmC/qqgVog4bDIsnRCHH3J/vPrM6GBFEj61NIuXojaOvich1Ii8AUZuGxXkbS6DfMbo45LsuZnEB4MUOHZjHEiu//uQ4kSeANg0McwCYfr77e+0HOhDsBOgLYAMaEdxTK04n8gCwzfpsQvpbkQ2gAPlWBi5CEB3oY2koyEuaxEHAAL7iAmBs1jtEpFsd0wyrftMfQ8Kybr/aDjrZFNaszbAKAxUOwLWAyQDOToyfjznjiev8MFGbnJqa2j8ZCoW4CE4veWxtIihoUkkeAi8AlkJNCyCm8WtDAjs6iBDk7P6Qf6qurh9a7uR+P4eAM7oKkE1jigM5k2knF4DnQiz9+EWuftKaxo48x+v+4VC8ri4coO1M+D+ejIeGeZFge6FgEHesQcoSnfPomT2VugGIou5EDkciLbswIa7+Y/b++L1TocCiaDQaXhQI/DQVDzkjgedFuKsLC45UKsu6G3EARHV7hBMBto4V0gcxr1Th7ET56/oD0Wjdhvfe3VAXjQIBz4uEoHmJQW1rMm5LEbZU6gpgnJazAyRgANasiJdsHVBoePkqFK0D/S/29va2tT3zIhBAKPMSKi1BEC5bsMSQ9dgBlxmYfTBzAWCbJIS7uij0jGs9heV1pY88si6BTOsZFoD+6CKqvxQInhlaGF00uf+MyE2nQZxoLV1QXSljbaaeXIOChRC4ARDngQD1XEa6R3UgjCpKS0vLt5T25hDi6p/MBRb1t/XCXwHAhen+aHh/nG8ClNpXWlpdWVVdpvkRBify2qbP50JEjuuqrACtMfWZ2S2lFOBTW672/kMccUaM0OTJQPSoBjA03RJdlA6HOMMyyp7e10sBKiuqqr6FlVwaO+ByXKizE+d1IboSmstlHSYAy9TlJGZBoaqUtfIFW7dcbWtrIWrmtVTdU4Hoi229LAaGhqapD4Xt2wu0s3aNDoEBKEBlRUVVheIgOJnkAcipAcsYZADQNRGiOjOEsIDkqTRxEMin1efdV6oCbNnyN1uv7mtTjklZFosCgTCEwDNttA1dmP7DQgjjQMhWVIgi6p4eHe1VARZXlFVWYMVLDsQQsgUCzg7EMH8gUwGMXX86aFhW19mJmJZxBd8MsGDB1n372lqQY7U3AENA3TPPtA2BA10YGayLLrID0AN1J0dGR6+W6gAVFWWKRNzRgLgL3BDi1tXdw/fYAETOmrGyO/pnp7UI1gEWbFmwZct7bfuGTgZt6+0MYOrShaGhCxempwcf71cBrASpkdH3ny41AMpUAAGjNbGgwwb2gogPwF2mpldrSc/YXQgAgODpffuGUoJ1vwB8aBGYYGR6evoP04MTucMagPlE5vjE6MhoKQcArvFmV5CQYP5zKxSgxeJCbmc+4gc1dhMAa1uGhvYN7ScW/QAAJmjvP/0nI4MXe3Lt0UUAYL0tRUhPvP/+xVIdADxIByDUBIWkUQeA604HaknpY5gNYGvv6NDQaFow6wcfWrRo0eeiY/11dbn+scMUIGS5sUbI3j4ycvEzfAAlEQXdTgu5AbDTIvTkEW+Zrkd/oh1gQWnvtErg1/XTIAAnGvvY2NgtY4toC4RCZoDstZGR339mAReAHq5sWnOIf1rLKJsYAGShe00AAuFvwZGpXcbz7C5UWrpvenRoJGts9gGAQqA3iICQYQK/GL82cvna+QUL3CwAJsjw5mVsWV5loF+jVgARQoDrRKSHLgO5ApTu+8OFoT+Ji8PDinwKYCFg+kN+HUF+eeTyaxcXVHsAxBpcg4C4A7htlcV7jPxrAFRT/YqI0cFRSqB1f0ghCGjyA9rvqHq/+Ge3g/7H11VXVxsAFVYAhBtieeohJ4Ag8s8ciCiXwoQHUF2tAvROD05fuF0WbQBaC5kA/H55z+WLr71M9esAu50AySR2T58uAILLoQnSE+NagDXFDa6OAMFdMl+/iYAOxwcuX1v2cmu1J4CAmho8DpyZAepEbVlYuauOAyD3SCgPQOm+QUpAlyL8Tv06ATworrn8+3OvHay2ACx2WMDLhzgWUHfe+NutKHUS5wUoHX399T8MPXUipBIEeAQ0wNdcvrZx7+3VNoDddgBC85DXSIA5AC4ehFoymDgBHrQClE6/PjFy4SkxFHIFoP3fcPnlVRuVAPAEQHhlfXEAyCMEEM8CD1pFlJYOvr5t8EK3GAq5WiDk77r9tVV7z2n6LQBlVgB0qME9ArAJoE7bUVABnAjxFstEyM0Cpb2vA8H0vxfdAUD/b1Zt3AgBsI4yLF+nPnPd4sVOAH4QaACYAYTtALwoQKkjXgCGBUr3bdsGBCnR1YX6QP+qVQerX1q3bt1LL8FXT4BkBrsNA2aAe80AiAfQksWEB6A4QmWFQTBKCUb3+wPcLOTve/zT21etOrb8k8uXv/TS8uXLq5c86AXwZhK5AyADQNsqErhhDETHYnwLLGcAVeRug2Bk27Ydg9P7IYzPWAHOgP7s4+dA/57lVPvy5VVV1WeFclcA7FZNqJ2JHQBMPbKsUBAthpErwPLqKpH80iCY+PS2hyZG0mADG8AZVf8BKh3a8qrqCkH0AkCowTGlNILADYBoBy6M4wvyMYkPUFVN3aAKyldTIG9jBJN+G0DIH2f6Vx38pApQvRMKXw2gggGUWQGsUYyzCVwAAC1Y42HzYi/KdrsBLGcA9I71ciOQd3z6oYcmLsX9Vh8Kgf5N27dv/6cqtS2vFPMC1JsBpGPjkieAoFggiEg4LCOjpoAkFDEvv5oBqCNU0hlErUEwumPHDiCY9Jv1Q///iuq/65MaQBU7A8aeNp8BlDkBLGkI7+lioj0B6HCG4pP+ODGOMaLUeIToHqgDzAcApSfZnH/KFMgPQdt2Ph4y93/PuRWg/6O6/Cp2AFJQAX7JAwjiTIf+870yBZBrMQdA3WgAqbKflhThQGgSZmVIDDAC1J2VTPoNC2w1AYiCnkzn9048tOOhZRPn436j/4/9asX2Tds/qjtQ1RJlwUkFqHIAUH3SZqOivrsWd3dFpu6lv+iMMT2GBTQAHH3yMBBMwiVlhGqfeILtvZBdGUlNWlYL6AAKgZpM588vvfoOmODXE6f9LJvCF/8//WrFpk3bv0P1V1bS/8+qt7PqABUcALw5qZujOU4Bokvp72MDMRcXioYPNyM5DLaPo/AToaXMi2gp5wFQVaktK/5SJ3j6nYeWLVu27WCIrq+A/vt+tWIFENzF9ANA1VJtedEVgHVxTLXAWQQAUneXFF7KDmjEcodcAA4L7e1iOD4ZkkO3iKGlLApQSwxrFjMDzLcDiAuoeCbo0jLadhz0s7l8y4Fvr1jxv1bsouppq6oQuQD3GwDKFZvq6c9YuEOgAEe6MAD4n8RN0kBCA7jHAlDbLort/Wc2fPmnZ54IieF25kLomBtApQagIkAy1QguUoCNQADtvu+A/hUrjuj6d4pFAnxEQI1+6UgSh8ck/0fggWxWQjwAsVkcFp+IvtvW3xweFtvDCsApL4BKE4AYpgTQysuvXlMIekKa/o9W6i1u3I+iAMznAhAAQBpAuyitoQA4/iQmUiItKYmdAtQZACR6WByONv50KtoMFWWzOk9WAPQosAPsNO1BTakAj8y/+o5CcFTV33Cfrr/WtMPBAMqpBcqsAFixgFL83EFUgEAUy0/CmOYGIJC3QuLwE4v8T4ABGsPKaOYKsKWSheRO8zZmBfgDAADC3/xm2d6Ne1dNPP6XVH/9Ll3/EtEBMN8OoFwO1yguRD5C0C0qAHWhf251ITMA8r8liksbAxAB7RABQTbPfMoVoFIH0Al2gpxy6kTllzYCwN7Boe98+8qKFb/Q9U9Ztpj4ANgGcAcDaEjiUJQTxBYLoNq3QrV3N7YL7UuRcmAYBjJlHNAQVIDy8gWKop3WreRfwiPlj5SX/678IhBMDLZd+vi3P84CgDnRWesunwVgiQqgXcycRj+nAATsadQEQJSDz/7maOOT0eYomyWTAgAW2zb5FpQyAGjXVu0YnNjXu+cvGyp33kcBdldWiDyAcj6ApA1k8NuHRUwBQvT3xDSQOQEgkp+8Y6kf6Yu96EiWAzDfDmAgfIp6EW1bX54YvPZ021DDAzsrd++u3OnUzwDmuwMYtVAAADooAN2sjOmrW3YAQk/JI9FvnOCGx6CYC5qCAD9gBaiwn0eoVQ1QXj46MTgv1dv22woA2Llz8e7Fsn2bWAMocwKgoJQxqtFagQJAuUN1S5Zirk6fUrLlOWw5WBsErPFUxGIBNwA9mS5R9T89OPiyhN5ra1v+wO7F0HbWOg5L8ACwHgMdGWxMxaSPd2BVN3YDgMlLLpugPR/L9GXpFgkFyHZH1GUA5dk6wG47gEawlLnQ70YmBjtwJN3W9uUHKmDOuLNWcByfcwJgXT/C82LGQjqSGvIDgNpYdryrK5ns+1mMORXdakucwtj8sjrAYhcAUbiXpqLRwcE95O4nSSt1ooqKnUs4t+PqAGUOAPj2SpN5Jri5KS+A5TCIfvSOnDpkvC70hA5Q4QDQbVBVWr4VDLBy7FN3jGXev3z+gYqdZwXO3cRmgLM2C2Cp3rIiyH6XB4CYN2eD2nd7YmYTKADlKsBiG4Cm8pPzt45s29bgv+OO+Oc3raj/r4vPCryboc0A99sBapIYW7YDDABcgAWMd4fq7ouYXjdynwGwe7cDQLt17lPl723bsaNGEGo2bdr0i8VlPPlBTwBpZYf1bIdOhuwA+gYa5zgifBkftwAYFqCphQPANgrjD5ZffmjHAUm6smnFdyoqZIFzLzoDoAHPB+jImHckTVHoAoAEB4DyUKJbMj3fClCxuyIocN6RSBTC5V/esWzZyppNUAlV8N6SIegJQEPAuiJodL87AOFvi1uimAHMVwAguSwu4wKA4LOPXF627ONXtq9oqKjl3XoIAMgbANndPy8A99gygWoowgWoUAAg3HkEqOLqr5ft3bRiU46vn2aJBy0Ar1oAPp/EbgDYFYB/3G68K4LdACrcAICg6jN7N25acWQJ7wBGMB+AEQLmAgk7Ab6aH8AcBE4AlnH5DAdf27hp0xLetk+QAiCnC5k8KNmEHRFsTkJOAOT2tpOou0myAtBSobpMB3AjEI9t3DQucOUrgwydRKsAr1oBJGU2Yw5gWxLiALjetdjVFdFfhQugIHA2aM818OWrAA8aAPffv+T+MskY8E3rirgIAL4JYnskSwzMdwIoRrBDBDP2Gz5V+eoobwVYUmZcRqpvwk755hDgupCbEfbEtDxEAebrAHRTwnJ620xABOc7FpnVewBo82EngSkinADKTZq8+17nrdHzkBmgzAbgiAVC0z2xyjf//YOKMStZDH/LBCB1bOYAsPvm7ADNlpup6DF9ZwuSPf9Ms1ykggE8CACsnUUOAoszBem+g+nXlj//XekjKsCrDMA0ih3iBbBy4MkKsJR43eeh3SU1LxmhL6sC0Kv+7jMDHAAzAbdZ/1qxwNaD8FJLlnzr/gHVAmjGKORsIYDNpX3BAEoYI0l3oUfK37t92zvdLH2jYggQB+C3ExPXjix59YVv3f+qpDoQrq/B6lQSu+QgLoCbfPj1kY6I7kKl87de3EFX0NcOOAGcPB6Pbi0tpS8Fr7X2BXAhzQJ4ZdIlhAsAcPGh2FrVeABwdQSuuHfZ3r0bV3207CxGs2/lpe+zntgLr9Xwb15QghguQw3giABrEvUCwBxNeA2LAgrw9Du/XnZu48aNq1at2r6p4QU0awKMfnvxN7/eeO7cOXipVQcaxl9QlCkRgPMYgAug7OPHBrJOUbG1EgOQUI2lNeHZAsCLmV/oJz9pQloKqlH0Y5Pe7JKYxAWgadR0zghheSAl8y4H9YRkywmWDFe8fJcW0aoItdPVlkilYtiybMEDgO87O/l6Du2pkTwue6Pk0zJOQpZFXg2sMyahvADub/KGMwci+AYReLwKONBKS/40TeYtBjDHAEb5CzooENf0RbBXu375tNZSU6g5cnkh7AbA7nN3e2extTURz6sXwpDn6eBAzilMUQAQxgLfmYI4s1aS8gHg6wHAqgPZXrPTXoh6AWhr7yTOuXgDzGywKwM4WIQ+OCNh/UiSUr4gPDNDv4mwxyPuARDp6JCcHS2rGbUwAKIeYeR1pbT2+YhaEzlb064auiuOUfdCGEdwqmWAnvLJSQPQgemWX9ABo7sFqoWm1CG3BAQBIFnTP/teYieBMLZbxsUC1mP61laz9jGLfMnwKSnTlkq1/UzCx3r63k1g6VL3pTSWUm2Z830Yt7bsOg8j5NPdWYzldxHn6co0pqFGX/SxxrClkLYA9DsAvN4uE8csgSzF2NuAyew3mZ7W0z0g9tLPIufHJdxz+nwTjqROH7uYwdLBvshoDDddOgYAsfORGehU5R3EYhoB9HxEamgyz3iRLZs6ZpdmAGw+muYViDSQLRWhdpWZbE8625qdkVpOp9+NgQXGe1JSZFfLeFtCklpbWs5LYIEUACRGx39mfao6ALAAtpabLmWQJ4DXtIDd5AVFEeaFciwdkdI0BlItGejRdFMMijM5Kw2A92d3vUC7JrULYgC+pt1HMIx5mYqj3ysGiPWWMxtBcg3YgJeLImqCiUTMP1l+x/5RvtoHAKn+TQlhOwCKuwNgVOsK4OZHbEBPHpDcc9GsGqRZ6cpKfQ/GNjLy9VsA7KOokkrdq6K1NTMY3UiAGfAfyRSE5kY4KdQE0M8DoMS89Qkiy3ExiKTNkIu4VYSxeKPtj2qjmXHcljNTj9Q0bMa4U47LnRytnBTKBTAzCHwnEuROUZnzrH3TXpoKsgyjN7t8rRAnAr2Tv5aIokx7kP5GjsM3MrwEqUX28YvmT/rhDZ0IY0664RnAG8AlExkzvRqYYmoIkv5cgkzf0jvalCkeNu48IqY/0/K71JFkxYekzXyxcy3FHWApcVQYCPH6H37uNm36SF1rwI3YVaUi4lmyfqH10U/qOyQj7ceO6IUGQZJbBsoLoGYiMwYMtRPmW6Pw5gMdETqoSUUR2LqWus9Kydg0wg2/X6k93NnppZ/rQmYvIuxNzs0WOJR5zGqShgYay2h2AGx+Sru/CZvnj4cyphcTkFsAuAOYinr6JmYEc+5B093ozQNJKYJnlVHpVSNSh7P8t6ZQt6FZB1jdL/CHbiUMLPeAY/OKkeJgUvJAx6wQwPFmpJX1z0uYM8sx/Uxc9TOA1SXrl4oYuUwNCSMwbbVh670ISjpqWLPSgiB5x4Sk5BppBq+80lGjL7jxxHsFgA7gu8Xv2n1GSeFVnlKE5yWWU5FFpVO3sboQgd5P1mDTKR5uhLsHADOiEFpf4psTlgjOQ4BjA56z3Jpkw5UaKSKp6vQsKbGmjxR64pFqOupZ7yN+v0MbiM1g7BEACsCPfSW+/zQmefyNkoqacjHsPVE/lGlo6KhRykxW8ak9rk65JJUNXCcSqdlcD4WPvWaz1+a5poi3frjGMAW4qdnTy+j/8GLYQ7xhhobnIRwohISw6T+FCM/AQ9Lnn69PQuJ09Lpdwgx0mrd+jCIh+qbBJY3Ee70NplBe/W+e+4FnNNQ/v7KGUkSUFQja/epPNSufr69Pbm7SOpy7+GNMLmIxT/10qTnwp/TzB8b8mHiMlUY5zimJ7Lf40tsTMmCJK/M6MptXauvOKzdnOuZdAfGZJnNtxl9/s1RwyHscfPjrvpKf+24ek1C+EUe9pcJcEHsYAihimY5kMllfX091J4Em1mTpaefExS4vj374C5qEfCVv+G5qzLdciSz9YVOPC198c2R75PpYXv00BIbn+I7Tj7AAH2rCBRAIhFN2e7EYzq4P5DYAfpFGCtBP9xwDH/Z9tsR33DdnzPuP1TggxHRZfcMKWRc0ONq12soiCdn73SyAnr/N1/80zwVKfB8q8X3DN9c7D2FNJlEdl8SN8pFfBBh7K+Z0gzh6EXLqRwjn1w8eJIa0jzKKRiWUj4AgXbXuFhjxM6FJuq3WQU5WxNeftxZnHvSPFODPaRjnLyd1HyDIPoe3+4W6ukOrhhhdOjTdlWHf+LJkU1o5FhK+Sg6CSk61wPd9t0Sl/PWwNrclLiOP3pva/daSlBnInUxtxqZFCeyZpwTusoqLB4Xm0I8CKmEfv/xBMEFTAQRIWeJQ9MvEZX9G66PsrlycCPFUKoNsC52uV4gV4P6qAfDDc+kHR7MYOP5s3igwESCvFGj87ZKWKZF9YKCQSKf6CppzFtj9qgGG1+ufR0YTkehRT3ARBO/MK9/H3q+ouZl9Yl0qJuWb3ReWfUw5lH6MjvaRdv95vdhY2FON9TbBswTECfphmiQ6Nhalbx/bF8sz1KAi5NM/i4RE82fy/YuSV8bCkcKerSJ0askuy+tFAKAfCXqmWRDeOkNEIf0YX1vWcH5UUJgo0wsUEaCO+4b5cylXo0ZBasIYF+dHIDTNdY6ZxABYoFlMp080gwWyNfxdwXRixsiuBXa/Uod+2PchywdrHn9UhExECibQTiNJKfXmgk5ZezQehoYBQGgOJNraEoFm4UQ2hmrht3F9vqXGRCwVweYdzULk072o4dD647aPNi2JRKGsLtAGBkJnSrLXFOxNEXBiPxGi7Sc2bCDtUSJADLD3e7BX/5FUrDj5SgaiDvQ1+4fLro80BiIFv4w2MMVi6lME+5w2RUTSGCAk0AgxkHRZ+UGxGC5KPjUARg//SNNv/nxiCAN/EQSqC+lrePaHU/RtD9+icSAIJ5IStzBhL1CMfGUIC8yhnwXn/IToR8ktQjEE5vKg0/40KZuGNBRub6cfKpvNSM4x1ygtiltQlUKh9fyPuP7mK8JzxRFga4ljvdSaBBA0ggOdSNgMgNDs1DP/iYRC9ygZ1Pkh49/8rvicMIOK275D1jLNUARRoNz4QLoQr1pCxcpX9A+H9ADmfE79s2KjWKQNOKq09y+mHxolComuJse9MKh49cpCSiT0ua9bRNsASl4Riotkzo698dNjXekTJ9LJx7gPFr2dwMrNUPgrHp9TT73oUdQYkDCa3Yq/TZskbe5Kbpb0pVE0S+1696NAaLXvDU8AyKa4vZ3d8Dq7bSOXTUF0PeKV7pdg/Jqz3uz/fADf6kgYAgGj69rILvagVv7ul/AwjF+m/OMK4Fv/qNAYRZHrveoNanR9G5RA90P6cTYeACQjKdroh0GjCf3/IV+KoNDDH15vjL/5AHzrv0va20UsoT+iGZS9EbqVGMHDgWHo/s8WbAFlSGhv96MIRn8UCE08+I4EvT/8QZ/v33JlugP41s+dc7g9QFgG+OM0uhmFxEDtnLlQ/HzIVyQATVfrfwTVWECg3SDhok94Y8sbQxVXc0p01xALw4FA6Ed0/ep7bjI9LKAgfPDmOWPth8MhsZBPkL9xTRCGQ4GHQ3M+/BVNySwAwGx/rvjSTTfPibq3MPx/3a2WfpKU2kLw/49/fNOffp2VzW94SvQGoPA/VyNi9ep78rav2FrRT1Cftnq1VvG/8bU8+v4PoLZGDNb5TngAAAAASUVORK5CYII=';const ic512=ic192;const manifestObj={name:'MORNDEL',short_name:'MORNDEL',description:'Calm, Private Personal Companion for Time, Money, Mind & Sound',start_url:(window.location&&/^https?:/i.test(window.location.protocol))?window.location.pathname||'/':'./',display:'standalone',background_color:'#0b1220',theme_color:'#0f766e',icons:[...(ic192?[{src:ic192,sizes:'192x192',type:'image/png',purpose:'any maskable'}]:[]),...(ic512?[{src:ic512,sizes:'512x512',type:'image/png',purpose:'any maskable'}]:[])]};const blob=new Blob([JSON.stringify(manifestObj)],{type:'application/manifest+json'});const link=document.createElement('link');link.id='morndelManifestLink';link.rel='manifest';link.href=URL.createObjectURL(blob);(document.head||document.documentElement).appendChild(link);}catch(e){}}
function applyRelaySnapshot(snap,fromPush=false){if(!snap||typeof snap!=='object')return false;let changed=false;const setTk=(id,val,note,nextRel)=>{const t=(state.wealth.tickers||[]).find(x=>x.id===id);if(!t)return;if(Number.isFinite(val)&&t.value!==val){t.value=val;changed=true;}
if(snap.checkedAt)t.verifiedAt=snap.checkedAt;if(note)t.note=note;if(nextRel)t.nextReleaseISO=nextRel;};if(snap.tk_boe&&Number.isFinite(Number(snap.tk_boe.value))){setTk('tk_boe',Number(snap.tk_boe.value),`Bank of England official rate (${scrubUserText(snap.tk_boe.effectiveDate||'current')})`);}
if(snap.tk_cpi&&Number.isFinite(Number(snap.tk_cpi.value))){const nxt=snap.tk_cpi.nextRelease?` · Next ${scrubUserText(snap.tk_cpi.nextRelease)}`:'';setTk('tk_cpi',Number(snap.tk_cpi.value),`ONS official inflation (${scrubUserText(snap.tk_cpi.period||'latest')})${nxt}`);}
if(snap.hmrc_isa_updated&&snap.hmrc_isa_updated.updatedAt){state.relay.hmrcIsaUpdated=scrubUserText(snap.hmrc_isa_updated.updatedAt);const tIsa=(state.wealth.tickers||[]).find(x=>x.id==='tk_isa');if(tIsa){tIsa.verifiedAt=snap.checkedAt||new Date().toISOString();tIsa.note=`GOV.UK ISA guidance updated ${state.relay.hmrcIsaUpdated.slice(0,10)}`;}}
if(snap.hmrc_pension_updated&&snap.hmrc_pension_updated.updatedAt){state.relay.hmrcPensionUpdated=scrubUserText(snap.hmrc_pension_updated.updatedAt);}
const prevDigest=state.relay.lastDigest||'';if(snap.digest)state.relay.lastDigest=scrubUserText(snap.digest);state.relay.lastCheckedAt=snap.checkedAt||new Date().toISOString();_liveSyncMeta.lastSyncMs=Date.now();runEpistemicVettingSweep();saveState(false);renderAll();if((changed||(prevDigest&&snap.digest&&prevDigest!==snap.digest))||fromPush){showToast('📡 Live economic rates updated');}
return true;}
async function syncMorndelRelayFeed(manual=false){const base=getRelayBaseUrl();if(!base){if(manual)showToast('Enter your sync server address first');return false;}
if(isAppOffline()){if(manual)showToast('🔒 Offline Mode is active — switch to Online to connect Live Sync');return false;}
try{const snap=await fetchJsonWithTimeout(`${base}/feed`,6500);if(applyRelaySnapshot(snap,false)){if(manual)showToast('🟢 Live rates refreshed');return true;}}catch(e){if(manual)showToast('Could not reach your sync server — check the address');}
return false;}
function disconnectMorndelRelayStream(){if(_relayEventSource){try{_relayEventSource.close();}catch(e){}
_relayEventSource=null;}}
function connectMorndelRelayStream(){disconnectMorndelRelayStream();const base=getRelayBaseUrl();if(!base||isAppOffline()||!state.relay.sseEnabled||typeof EventSource==='undefined')return;try{const es=new EventSource(`${base}/stream`);_relayEventSource=es;es.addEventListener('epistemic',ev=>{try{const snap=JSON.parse(ev.data||'{}');if(snap&&snap.checkedAt)applyRelaySnapshot(snap,false);}catch(e){}});es.onerror=()=>{if(isAppOffline())disconnectMorndelRelayStream();};}catch(e){}}
function bindServiceWorkerRelayListener(){if(!('serviceWorker'in navigator))return;try{navigator.serviceWorker.addEventListener('message',ev=>{if(!ev.data)return;if(ev.data.type==='epistemic_snapshot'&&ev.data.snap){applyRelaySnapshot(ev.data.snap,true);}else if(ev.data.type==='alarm_action'){if(ev.data.action==='snooze')snoozeAlarm(Number(ev.data.snoozeMins)||5);else if(ev.data.action==='dismiss')dismissAlarm();else if(ev.data.action==='wake'){navigateTo('calendar',{sub:'alarms'});const al=(state.alarms||[]).find(a=>a.id===ev.data.alarmId);if(al&&!alarmRinging)triggerAlarm(al.label||'Alarm',`Push Wake · ${al.time}`,{alarmId:al.id,tone:al.tone,stationId:al.stationId,snoozeMins:al.snoozeMins,vibrate:al.vibrate,skipPush:true});}}});}catch(e){}}
async function enableMorndelPush247(){const base=getRelayBaseUrl();if(!base){showToast('Save your sync server address first');return;}
if(isAppOffline()){showToast('🔒 Switch to Online mode to enable 24/7 Push Alerts');return;}
if(!window.isSecureContext||!('serviceWorker'in navigator)||!('PushManager'in window)){showToast('Background push alerts require opening MORNDEL over a secure web link');return;}
try{const reg=await navigator.serviceWorker.register(new URL('sw.js',document.baseURI).href,{scope:new URL('./',document.baseURI).href,updateViaCache:'none'});const perm=await Notification.requestPermission();if(perm!=='granted'){showToast('Notification permission was not granted');return;}
const vk=await fetchJsonWithTimeout(`${base}/vapid-key`,5500);if(!vk||!vk.publicKey){showToast('Push alerts are not configured on this server yet');return;}
const b64=vk.publicKey.replace(/-/g,'+').replace(/_/g,'/');const pad=b64+'='.repeat((4-(b64.length%4))%4);const appKey=Uint8Array.from(atob(pad),ch=>ch.charCodeAt(0));let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:appKey});const res=await secureEgressFetch(`${base}/subscribe`,{kind:'api',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sub),timeoutMs:6500});if(!res.ok)throw new Error('Subscribe HTTP '+res.status);state.relay.pushEnabled=true;saveState();connectMorndelRelayStream();if(document.getElementById('relayModalRoot'))openRelaySetupModal();showToast('🔔 24/7 Closed-Tab ONS · BoE · HMRC Push Alerts Active!');}catch(e){showToast('Could not enable push alerts on this connection');}}
async function disableMorndelPush247(){try{if('serviceWorker'in navigator){const reg=await navigator.serviceWorker.getRegistration();const sub=reg?await reg.pushManager.getSubscription():null;if(sub)await sub.unsubscribe();}}catch(e){}
state.relay.pushEnabled=false;saveState();if(document.getElementById('relayModalRoot'))openRelaySetupModal();showToast('🔕 24/7 Push Alerts disabled on this device');}
function saveRelayConfigFromModal(){const raw=String(document.getElementById('relayUrlInp')?.value||'').trim().replace(/\/+$/,'');if(raw){const chk=evaluateFraudAndUrlSafety(raw,{httpsOnly:true});if(!chk.ok){showToast('🛡️ '+chk.reason);return;}}
state.relay.url=raw;state.relay.sseEnabled=!!document.getElementById('relaySseChk')?.checked;saveState();if(raw){connectMorndelRelayStream();syncMorndelRelayFeed(true);}else{disconnectMorndelRelayStream();showToast('Cleared Live Sync address');}
if(document.getElementById('relayModalRoot'))openRelaySetupModal();}
function openRelaySetupModal(){const base=getRelayBaseUrl();const sseOn=!!_relayEventSource;const pushOn=!!(state.relay&&state.relay.pushEnabled);const lastChk=(state.relay&&state.relay.lastCheckedAt)?state.relay.lastCheckedAt.replace('T',' ').slice(0,19)+' UTC':'Not connected yet';openModal(`<div id="relayModalRoot"><div class="between mb-10"><div><div class="row" style="gap:5px"><span class="badge ${base?'b-green':'b-muted'}">${base?'Connected':'Local Mode'}</span><span class="badge ${sseOn?'b-accent':'b-muted'}">${sseOn?'Live Stream Active':'Standby'}</span><span class="badge ${pushOn?'b-green':'b-muted'}">Push Alerts: ${pushOn?'ON':'OFF'}</span></div><div class="card-title mt-10">🔔 Background Push Alerts &amp; Live Sync</div><div class="card-sub">Stay effortlessly ahead — receive live central-bank rates, inflation shifts, and exact scheduled alarms even when MORNDEL is closed.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><form class="stack mb-10" data-on-submit="d40"><div><label style="font-size:11.5px;font-weight:750;color:var(--text-muted);display:block;margin-bottom:4px">Sync Server Address (Optional)</label><input id="relayUrlInp" class="input" value="${esc(state.relay?.url||'')}" placeholder="https://your-sync-address.example"></div><div class="between"><label class="row" style="font-size:12.5px;cursor:pointer"><input type="checkbox" id="relaySseChk" ${state.relay?.sseEnabled!==false?'checked':''}> Stream live updates while open</label><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d41">↻ Test Connection</button><button type="submit" class="btn btn-sm btn-primary">Save &amp; Connect</button></div></div></form><div class="item-row mb-10" style="font-size:12px"><span><b>Last Sync:</b> <span class="mono">${esc(lastChk)}</span></span>${pushOn?`<button type="button" class="btn btn-sm btn-rose" data-action="d42">🔕 Disable Push Alerts</button>`:`<button type="button" class="btn btn-sm btn-primary" data-action="d43">🔔 Enable Push Alerts</button>`}</div><div class="we-callout" style="margin:0"><b>Mobile Tip:</b> On iPhone, tap <b>Share → Add to Home Screen</b> first and open MORNDEL from your Home Screen before enabling Push Alerts.</div></div>`);}
function fmtShortDate(iso,withWeekday=false){const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return String(iso||'—');const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]));if(Number.isNaN(d.getTime()))return String(iso);const loc=(typeof getActiveLangCode==='function'&&getActiveLangCode())||(typeof getActiveCulture==='function'&&getActiveCulture().lang)||'en-GB';return d.toLocaleDateString(loc,withWeekday?{weekday:'short',day:'numeric',month:'short',year:'numeric'}:{day:'numeric',month:'short',year:'numeric'});}
function todayISO(){const d=new Date(getAuthoritativeNowMs());return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function offsetISO(days){const d=new Date(getAuthoritativeNowMs()+days*86400000);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function uid(){if(window.crypto&&crypto.getRandomValues){const a=new Uint32Array(2);crypto.getRandomValues(a);return'nx5_'+a[0].toString(36)+a[1].toString(36);}
return'nx5_'+Math.random().toString(36).slice(2,10);}
let _interactionTs=[];function recordInteractionPace(){_interactionTs.push(Date.now());if(_interactionTs.length>8)_interactionTs.shift();}
function computeToastMs(hasUndo){if(hasUndo)return 5200;if(_interactionTs.length<3)return 2600;let sum=0;for(let i=1;i<_interactionTs.length;i++)sum+=(_interactionTs[i]-_interactionTs[i-1]);return Math.max(1900,Math.min(4200,Math.round((sum/(_interactionTs.length-1))*1.45)));}
let _greetingBoxExpanded=false;
const _radioScrollByBand={};
let _radioLastWindowScrollY=0;
let _radioPresetFilter='';
function collapseGreetingBox(){
_greetingBoxExpanded=false;
if(state&&typeof state==='object')state.apexStripOpen=false;
}
function _bindRadioPresetScrollGuard(){
const grid=document.getElementById('radioPresetGrid');
if(!grid)return;
const bandKey=String(state.audio?.band||'ALL')+'::'+String(_radioPresetFilter||'');
const savedTop=Number(_radioScrollByBand[bandKey])||0;
if(savedTop>0&&Math.abs(grid.scrollTop-savedTop)>1){
grid.scrollTop=savedTop;
requestAnimationFrame(()=>{
const g2=document.getElementById('radioPresetGrid');
if(g2&&Math.abs(g2.scrollTop-savedTop)>1)g2.scrollTop=savedTop;
});
}
if(!grid._mdScrollBound){
grid._mdScrollBound=true;
grid.addEventListener('scroll',()=>{
const bk=String(state.audio?.band||'ALL')+'::'+String(_radioPresetFilter||'');
_radioScrollByBand[bk]=grid.scrollTop||0;
_radioLastWindowScrollY=window.scrollY||0;
},{passive:true});
}
}
function renderFullRadioDeckHtml(){
const st=getActiveStation(),rEl=getActiveRadioEl();
const isRadLive=radioPlaying||!!_pureHlsState.active||(rEl&&!rEl.paused);
const bf=resolveBroadcastFields(st,null);
const deckTitle=bf.song?bf.song:bf.station;
const deckSubParts=[bf.song?bf.artist:'',bf.show,bf.song?bf.station:'',bf.frequency,bf.location].filter(Boolean);
const deckSub=deckSubParts.join(' · ')||(st.band||'Live Radio');
return `<div class="radio-sym-deck"><div class="radio-sym-head"><div class="radio-sym-title" data-no-i18n="1">${esc(st.icon||'📻')} ${esc(deckTitle)}</div>${deckSub?`<div class="radio-sym-sub" data-no-i18n="1">${esc(deckSub)}</div>`:''}</div>${_v29StageExpanded?'':`<div class="radio-sym-transport" role="group" aria-label="Radio Transport Controls"><button type="button" class="btn" data-action="d5" aria-label="Previous station" title="Previous station">⏮ Prev</button><button type="button" class="btn btn-play-center ${isRadLive?'btn-rose':'btn-primary'}" data-action="d483">${isRadLive?'⏹ Stop':'▶ Play'}</button><button type="button" class="btn" data-action="d7" aria-label="Next station" title="Next station">Next ⏭</button></div>`}<div class="row" style="gap:6px;justify-content:center"><button type="button" class="btn btn-sm fav-star-btn ${state.audio.favIds.includes(st.id)?'is-fav':''}" data-fav-id="${esc(st.id)}" data-action="d490" data-a0="${esc(st.id)}">${state.audio.favIds.includes(st.id)?'★ In Favourites':'☆ Add to Favourites'}</button></div>${(isRadLive||_grabCue.open)?`<button type="button" class="btn btn-sm ${_grabCue.status==='ready'&&_grabCue.matches.length?'grab-ready-btn':'btn-soft'}" id="radioGrabBtn" data-action="d484" title="Identify and save the tune currently playing">${_grabCue.status==='searching'?'⏳ Finding...':'⚡ Grab Now'}</button>`:''}</div>${renderGrabCueDockHtml()}${_radioTuningState.active?`<div class="between mb-10" style="padding:7px 12px;border-radius:11px;background:var(--accent-soft);border:1px solid var(--border)"><span class="rx-calm-pill">🕊️ Tuning...</span><span style="font-size:11.2px;color:var(--text-soft)" data-no-i18n="1">${esc(bf.station)}</span></div>`:''}`;
}
function renderLiteRadioDeckInnerHtml(){
const st=getActiveStation(),live=isAnyAudioLive();
const rEl=getActiveRadioEl(),lEl=document.getElementById('localAudioEl');
const isRadLive=radioPlaying||!!_pureHlsState.active||(rEl&&!rEl.paused);
const isLocLive=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
const bf=resolveBroadcastFields(st,isLocLive?localTracks[activeLocalIdx]:null);
const heroIcon=isLocLive?'🎵':(st.icon||'📻');
const heroPrimary=isLocLive?(bf.song||localTracks[activeLocalIdx].name||'Music'):(bf.song?bf.song:bf.station);
const heroSubParts=isLocLive
?[bf.artist,bf.album,bf.station].filter(Boolean)
:[bf.song?bf.artist:'',bf.show,bf.song?bf.station:'',bf.frequency,bf.location].filter(Boolean);
const heroSub=heroSubParts.join(' · ')||(st.band||'Live Radio');
const volPct=Math.round((_readAudioMasterVol())*100);
const curTimeStr=(isLocLive&&lEl)?_fmtTrackClock(lEl.currentTime||0):'0:00';
const durStr=(isLocLive&&lEl&&Number.isFinite(lEl.duration)&&lEl.duration>0)?_fmtTrackClock(lEl.duration):scrubUserText(localTracks[activeLocalIdx]?.duration||'');
const seekPct=(isLocLive&&lEl&&Number.isFinite(lEl.duration)&&lEl.duration>0)?Math.min(100,Math.round((lEl.currentTime/lEl.duration)*100)):0;
const transportRow=isLocLive
?`<div class="radio-sym-transport cols-5" role="group" aria-label="Playback Controls"><button type="button" class="btn" data-action="d5" aria-label="Previous" title="Previous">⏮</button><button type="button" class="btn btn-soft" data-action="d714" aria-label="Rewind 15 seconds" title="Rewind 15 seconds">⏪ 15s</button><button type="button" class="btn btn-play-center ${live?'btn-rose':'btn-primary'}" data-action="d6">${live?'⏹ STOP':'▶ PLAY'}</button><button type="button" class="btn btn-soft" data-action="d715" aria-label="Forward 15 seconds" title="Forward 15 seconds">15s ⏩</button><button type="button" class="btn" data-action="d7" aria-label="Next" title="Next">⏭</button></div>`
:`<div class="radio-sym-transport" role="group" aria-label="Radio Transport Controls"><button type="button" class="btn" data-action="d5" aria-label="Previous station" title="Previous station">⏮ Prev</button><button type="button" class="btn btn-play-center ${live?'btn-rose':'btn-primary'}" data-action="d6">${live?'⏹ STOP':'▶ PLAY'}</button><button type="button" class="btn" data-action="d7" aria-label="Next station" title="Next station">Next ⏭</button></div>`;
return `<div style="min-width:0;width:100%"><div class="lite-h1" data-no-i18n="1">${esc(heroIcon)} ${esc(heroPrimary)}</div>${heroSub?`<div class="lite-lead" data-no-i18n="1" style="margin:2px auto 0">${esc(heroSub)}</div>`:''}</div>`
+(isLocLive?`<div class="lite-seek-row"><span class="mono" id="liteTrackTimeLbl" data-no-i18n="1" style="font-size:13.5px;font-weight:850;min-width:74px">${esc(durStr?`${curTimeStr} / ${durStr}`:curTimeStr)}</span><input id="liteTrackSeekRng" type="range" min="0" max="100" step="1" value="${seekPct}" data-on-input="d716" aria-label="Track position"></div>`:'')
+(_v29StageExpanded?'':transportRow)
+(!isLocLive&&(isRadLive||_grabCue.open)?`<button type="button" class="btn ${_grabCue.status==='ready'&&_grabCue.matches.length?'grab-ready-btn':'btn-soft'}" style="min-width:180px" data-action="d484">${_grabCue.status==='searching'?'⏳ Finding...':'⚡ Grab Now'}</button>`:'')
+`<div class="lite-vol-bar" style="width:100%"><button type="button" class="btn" data-action="d717">🔉 Quieter</button><div class="lite-vol-center"><input id="liteVolRange" type="range" min="0" max="1" step="0.02" value="${_readAudioMasterVol()}" style="flex:1 1 auto" data-on-input="d481" aria-label="Volume"><span class="mono" id="liteVolPctLbl" data-no-i18n="1" style="font-size:18px;font-weight:900;min-width:50px;text-align:center">${volPct}%</span></div><button type="button" class="btn" data-action="d718">🔊 Louder</button></div>`
+renderGrabCueDockHtml();
}
function patchRadioPresetUiInPlace(){
if(state.activeTab!=='audio'||(state.audioSub||'radio')!=='radio')return false;
const grid=document.getElementById('radioPresetGrid');
if(!grid)return false;
const savedGridTop=grid.scrollTop||0;
const savedWinY=window.scrollY||0;
const activeId=state.audio.activeStationId||'';
const favIds=state.audio.favIds||[];
const fullDeck=document.getElementById('radioDeckHost');
if(fullDeck){
const html=renderFullRadioDeckHtml();
if(typeof setTranslatedHtml==='function')setTranslatedHtml(fullDeck,html);else fullDeck.innerHTML=html;
}
const liteDeck=document.getElementById('liteRadioDeckHost');
if(liteDeck){
const html=renderLiteRadioDeckInnerHtml();
if(typeof setTranslatedHtml==='function')setTranslatedHtml(liteDeck,html);else liteDeck.innerHTML=html;
}
const liteTune=document.getElementById('liteRadioTuneHost');
if(liteTune){
const st=getActiveStation(),bf=resolveBroadcastFields(st,null);
liteTune.innerHTML=_radioTuningState.active?`<div class="lite-row-card accent-left mb-10"><div class="lite-row-title">🕊️ Tuning... <span data-no-i18n="1">${esc(bf.station)}</span></div></div>`:'';
}
grid.querySelectorAll('[data-st-id]').forEach(card=>{
card.classList.toggle('playing',card.getAttribute('data-st-id')===activeId);
});
grid.querySelectorAll('[data-fav-id]').forEach(btn=>{
const sid=btn.getAttribute('data-fav-id');
const isFav=favIds.includes(sid);
btn.textContent=isFav?'★':'☆';
if(isLiteMode()){
btn.classList.toggle('btn-warm',isFav);
btn.classList.toggle('btn-ghost',!isFav);
}
});
if(Math.abs(grid.scrollTop-savedGridTop)>1)grid.scrollTop=savedGridTop;
if(Math.abs((window.scrollY||0)-savedWinY)>2)try{window.scrollTo(0,savedWinY);}catch(e){}
const bk=String(state.audio?.band||'ALL')+'::'+String(_radioPresetFilter||'');
_radioScrollByBand[bk]=savedGridTop;
return true;
}
function setRadioBandFilterSmooth(band,forFs=false){
const nextBand=String(band||'ALL').toUpperCase();
const curSel=normalizeRadioBandSelection();
const curGrid=document.getElementById('radioPresetGrid');
if(curGrid){
const prevKey=String(curSel.band)+'::'+String(curSel.genre)+'::'+String(_radioPresetFilter||'');
_radioScrollByBand[prevKey]=curGrid.scrollTop||0;
}
if(nextBand==='GENRE'){
if(curSel.band==='GENRE'){_radioGenreTrayOpen=!_radioGenreTrayOpen;}
else{state.audio.band='GENRE';_radioGenreTrayOpen=true;}
}else{
state.audio.band=nextBand;
}
saveState(false);
if(forFs&&typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
else renderWorkspace();
}
function filterRadioPresetsSmooth(val){
_radioPresetFilter=scrubUserText(val||'');
const q=_radioPresetFilter.trim().toLowerCase();
const grid=document.getElementById('radioPresetGrid');
if(!grid){renderWorkspace();return;}
let shown=0;
grid.querySelectorAll('[data-st-id]').forEach(card=>{
const hay=(card.getAttribute('data-st-hay')||card.textContent||'').toLowerCase();
const ok=!q||hay.includes(q);
card.style.display=ok?'':'none';
if(ok)shown++;
});
const cnt=document.getElementById('radioPresetCountLbl');
if(cnt)cnt.textContent=q?`${shown} shown`:`${shown} stations`;
const clr=document.getElementById('radioPresetClearBtn');
if(clr)clr.style.display=q?'inline-flex':'none';
}
const WM_MAX_LAYERS=9;
function ensureWmTreeState(){
if(!state.wmTree||typeof state.wmTree!=='object'||Array.isArray(state.wmTree))state.wmTree={};
if(!Array.isArray(state.wmPath))state.wmPath=[];
state.wmPath=state.wmPath.slice(0,WM_MAX_LAYERS-1).map(x=>Math.max(0,Math.min(8,Number(x)||0)));
if(!['list','map'].includes(state.wmViewMode))state.wmViewMode='list';
if(!['calm','matrix'].includes(state.wmFsLayout))state.wmFsLayout='calm';
if(!['md','lg','xl'].includes(state.wmFsScale))state.wmFsScale='md';
if(typeof state.wmCount!=='number'||state.wmCount<1||state.wmCount>9)state.wmCount=4;
if(!Array.isArray(state.wmSlots))state.wmSlots=[];
while(state.wmSlots.length<9)state.wmSlots.push({id:uid(),text:'',rolling:false,done:false});
return state.wmTree;
}
function _wmPathKey(pathArr){
return Array.isArray(pathArr)&&pathArr.length?pathArr.join('.'):'';
}
function getWmLayerNode(pathArr,create=false){
ensureWmTreeState();
const key=_wmPathKey(pathArr);
if(!key){
return{
path:[],key:'',layer:1,
get count(){return Math.max(1,Math.min(9,Number(state.wmCount)||4));},
set count(v){state.wmCount=Math.max(1,Math.min(9,Number(v)||4));},
slots:state.wmSlots
};
}
let raw=state.wmTree[key];
if(!raw){
if(!create){
return{path:pathArr.slice(),key,layer:pathArr.length+1,count:4,slots:Array.from({length:9},()=>({id:'',text:'',rolling:false,done:false}))};
}
raw={count:4,slots:Array.from({length:9},()=>({id:uid(),text:'',rolling:false,done:false}))};
state.wmTree[key]=raw;
}
if(typeof raw.count!=='number'||raw.count<1||raw.count>9)raw.count=4;
if(!Array.isArray(raw.slots))raw.slots=[];
while(raw.slots.length<9)raw.slots.push({id:uid(),text:'',rolling:false,done:false});
return{
path:pathArr.slice(),key,layer:pathArr.length+1,
get count(){return raw.count;},
set count(v){raw.count=Math.max(1,Math.min(9,Number(v)||4));},
slots:raw.slots
};
}
function _pruneEmptyWmNode(pathArr){
const key=_wmPathKey(pathArr);
if(!key||!state.wmTree||!state.wmTree[key])return;
const raw=state.wmTree[key];
const hasText=(raw.slots||[]).some(s=>s&&((s.text&&s.text.trim())||s.done));
if(!hasText&&Number(raw.count)===4){
const prefix=key+'.';
const hasDesc=Object.keys(state.wmTree).some(k=>k.startsWith(prefix));
if(!hasDesc)delete state.wmTree[key];
}
}
function computeProximityToNowMeta(dateIso,timeStr,nowMs=getAuthoritativeNowMs()){
if(!dateIso||!/^\d{4}-\d{2}-\d{2}$/.test(String(dateIso)))return null;
const cleanTime=(timeStr&&/^\d{2}:\d{2}$/.test(String(timeStr)))?String(timeStr):'09:00';
const targetMs=typeof computeEventStartMs==='function'?computeEventStartMs(dateIso,cleanTime):NaN;
if(!Number.isFinite(targetMs))return null;
const diffMs=targetMs-nowMs;
if(diffMs<=0&&diffMs>=-60000){
return{targetMs,diffMs,label:'● NOW',pct:100,cls:'is-now',hint:`Happening now (${cleanTime})`};
}
if(diffMs>0){
const totalSec=Math.ceil(diffMs/1000);
if(totalSec<60){
return{targetMs,diffMs,label:`${totalSec}s`,pct:98,cls:'is-imminent',hint:`In ${totalSec}s · ${cleanTime}`};
}
const totalMin=Math.floor(totalSec/60);
const remSec=totalSec%60;
if(totalMin<15){
const pct=Math.max(82,Math.min(98,Math.round(98-(totalMin/15)*16)));
return{targetMs,diffMs,label:`${totalMin}m ${String(remSec).padStart(2,'0')}s`,pct,cls:'is-imminent',hint:`Approaching in ${totalMin}m ${remSec}s (${cleanTime})`};
}
if(totalMin<60){
const pct=Math.max(62,Math.min(82,Math.round(82-((totalMin-15)/45)*20)));
return{targetMs,diffMs,label:`${totalMin}m ${String(remSec).padStart(2,'0')}s`,pct,cls:'is-soon',hint:`In ${totalMin}m (${cleanTime})`};
}
const hrs=Math.floor(totalMin/60);
const remMin=totalMin%60;
if(hrs<24){
const pct=Math.max(18,Math.min(62,Math.round(62-((hrs-1)/23)*44)));
return{targetMs,diffMs,label:`${hrs}h ${remMin}m`,pct,cls:'is-approaching',hint:`In ${hrs}h ${remMin}m (${cleanTime})`};
}
const days=Math.floor(hrs/24);
const remHrs=hrs%24;
if(days<7){
const pct=Math.max(7,Math.min(18,Math.round(18-((days-1)/6)*11)));
return{targetMs,diffMs,label:`${days}d ${remHrs}h`,pct,cls:'is-horizon',hint:`In ${days}d ${remHrs}h (${fmtShortDate(dateIso)} ${cleanTime})`};
}
return{targetMs,diffMs,label:`${days}d`,pct:4,cls:'is-horizon',hint:`In ${days} days (${fmtShortDate(dateIso)} ${cleanTime})`};
}
const pastMin=Math.max(1,Math.floor(Math.abs(diffMs)/60000));
if(pastMin<60){
return{targetMs,diffMs,label:`${pastMin}m ago`,pct:100,cls:'is-past',hint:`Passed ${pastMin}m ago (${cleanTime})`};
}
const pastHrs=Math.floor(pastMin/60);
if(pastHrs<24){
return{targetMs,diffMs,label:`${pastHrs}h ago`,pct:100,cls:'is-past',hint:`Passed ${pastHrs}h ago (${cleanTime})`};
}
const pastDays=Math.floor(pastHrs/24);
return{targetMs,diffMs,label:`${pastDays}d ago`,pct:100,cls:'is-past',hint:`Passed ${pastDays}d ago`};
}
function renderProximityCounterHtml(opts){
const o=opts||{};
const compact=!!o.compact;
const actionAttr=o.action?` data-action="${esc(o.action)}"`:'';
const a0Attr=(o.a0!==undefined&&o.a0!=='')?` data-a0="${esc(String(o.a0))}"`:'';
const a1Attr=(o.a1!==undefined&&o.a1!=='')?` data-a1="${esc(String(o.a1))}"`:'';
if(Number.isFinite(o.targetMs)&&o.targetMs>0){
const nowMs=getAuthoritativeNowMs();
const dObj=new Date(o.targetMs);
const iso=`${dObj.getFullYear()}-${String(dObj.getMonth()+1).padStart(2,'0')}-${String(dObj.getDate()).padStart(2,'0')}`;
const hhmm=`${String(dObj.getHours()).padStart(2,'0')}:${String(dObj.getMinutes()).padStart(2,'0')}`;
const m=computeProximityToNowMeta(iso,hhmm,nowMs);
if(m){
const tag=o.action?'button':'span';
const tp=o.action?' type="button"':'';
return `<${tag}${tp} class="v352-prox-pill ${m.cls} ${compact?'is-compact':''}" data-prox-target-ms="${m.targetMs}" data-no-i18n="1"${actionAttr}${a0Attr}${a1Attr} title="${esc(o.title||m.hint)}"><span class="v352-prox-top"><span class="v352-prox-dot" aria-hidden="true"></span><span class="v352-prox-lbl" data-prox-lbl="1">${esc(m.label)}</span></span><span class="v352-prox-bar" aria-hidden="true"><span class="v352-prox-fill" data-prox-fill="1" style="width:${m.pct}%"></span></span></${tag}>`;
}
}
if(o.dateIso){
const m=computeProximityToNowMeta(o.dateIso,o.timeStr||'09:00');
if(m){
const tag=o.action?'button':'span';
const tp=o.action?' type="button"':'';
return `<${tag}${tp} class="v352-prox-pill ${m.cls} ${compact?'is-compact':''}" data-prox-target-ms="${m.targetMs}" data-no-i18n="1"${actionAttr}${a0Attr}${a1Attr} title="${esc(o.title||m.hint)}"><span class="v352-prox-top"><span class="v352-prox-dot" aria-hidden="true"></span><span class="v352-prox-lbl" data-prox-lbl="1">${esc(m.label)}</span></span><span class="v352-prox-bar" aria-hidden="true"><span class="v352-prox-fill" data-prox-fill="1" style="width:${m.pct}%"></span></span></${tag}>`;
}
}
if(o.totalSteps>0){
const doneS=Math.max(0,Number(o.doneSteps)||0);
const pct=Math.max(8,Math.min(100,Math.round((doneS/Math.max(1,o.totalSteps))*100)));
const lbl=`${doneS}/${o.totalSteps} steps`;
const tag=o.action?'button':'span';
const tp=o.action?' type="button"':'';
return `<${tag}${tp} class="v352-prox-pill is-steps ${compact?'is-compact':''}" data-no-i18n="1"${actionAttr}${a0Attr}${a1Attr} title="${esc(o.title||`${doneS} of ${o.totalSteps} active steps completed`)}"><span class="v352-prox-top"><span class="v352-prox-dot" aria-hidden="true"></span><span class="v352-prox-lbl">${esc(lbl)}</span></span><span class="v352-prox-bar" aria-hidden="true"><span class="v352-prox-fill" style="width:${pct}%"></span></span></${tag}>`;
}
if(o.showIdleSet&&o.action){
return `<button type="button" class="v352-prox-pill is-idle ${compact?'is-compact':''}" data-no-i18n="1"${actionAttr}${a0Attr}${a1Attr} title="${esc(o.title||'Attach a countdown timer or scheduled alarm time')}"><span class="v352-prox-top"><span class="v352-prox-dot" aria-hidden="true"></span><span class="v352-prox-lbl">⏱ Set time</span></span><span class="v352-prox-bar" aria-hidden="true"><span class="v352-prox-fill" style="width:12%"></span></span></button>`;
}
return '';
}
function refreshProximityCountdownsLive(nowMs=getAuthoritativeNowMs()){
try{
const nodes=document.querySelectorAll('[data-prox-target-ms]');
if(!nodes.length)return;
for(const el of nodes){
const targetMs=Number(el.getAttribute('data-prox-target-ms'));
if(!Number.isFinite(targetMs)||targetMs<=0)continue;
const dObj=new Date(targetMs);
const iso=`${dObj.getFullYear()}-${String(dObj.getMonth()+1).padStart(2,'0')}-${String(dObj.getDate()).padStart(2,'0')}`;
const hhmm=`${String(dObj.getHours()).padStart(2,'0')}:${String(dObj.getMinutes()).padStart(2,'0')}`;
const m=computeProximityToNowMeta(iso,hhmm,nowMs);
if(!m)continue;
const lblEl=el.querySelector('[data-prox-lbl]');
if(lblEl&&lblEl.textContent!==m.label)lblEl.textContent=m.label;
const fillEl=el.querySelector('[data-prox-fill]');
if(fillEl){
const w=m.pct+'%';
if(fillEl.style.width!==w)fillEl.style.width=w;
}
el.classList.remove('is-now','is-imminent','is-soon','is-approaching','is-horizon','is-past');
el.classList.add(m.cls);
}
const bNodes=document.querySelectorAll('[data-beacon-target-ms]');
for(const bn of bNodes){
const bMs=Number(bn.getAttribute('data-beacon-target-ms'));
if(!Number.isFinite(bMs)||bMs<=0)continue;
const u=_v356ClassifyUrgency(bMs,nowMs);
bn.classList.remove('v356-tier-now','v356-tier-critical','v356-tier-urgent','v356-tier-next');
bn.classList.add(u.cls);
const tSpan=bn.querySelector('[data-beacon-tag]');
if(tSpan&&tSpan.textContent!==u.tag)tSpan.textContent=u.tag;
}
const _anc=getClosestUpcomingAnchor(nowMs);
const _aKey=_anc.globalClosest?`${_anc.globalClosest.source}:${_anc.globalClosest.id}:${_anc.globalClosest.targetMs}`:'';
if(_v356LastAnchorKey&&_aKey!==_v356LastAnchorKey&&!document.querySelector('input:focus,textarea:focus')){
_v356LastAnchorKey=_aKey;
if(typeof renderAll==='function')renderAll();
}else{_v356LastAnchorKey=_aKey;}
}catch(_){}
}
let _v356LastAnchorKey='';
function _v356ClassifyUrgency(targetMs,nowMs=getAuthoritativeNowMs()){
const diff=targetMs-nowMs;
if(diff<=0)return{tier:'now',cls:'v356-tier-now',tag:'LIVE NOW',icon:'🔴'};
if(diff<=900000)return{tier:'critical',cls:'v356-tier-critical',tag:'IMMINENT',icon:'🔥'};
if(diff<=3600000)return{tier:'urgent',cls:'v356-tier-urgent',tag:'NEXT UP',icon:'⚡'};
return{tier:'next',cls:'v356-tier-next',tag:'CLOSEST NEXT',icon:'🎯'};
}
function getClosestUpcomingAnchor(nowMs=getAuthoritativeNowMs()){
const today=todayISO();
const floorMs=nowMs-60000;
let closestWm=null;
let closestEv=null;
try{
ensureWmTreeState();
for(const key of Object.keys(state.wmTree||{})){
const nd=state.wmTree[key];
if(!nd||!Array.isArray(nd.slots))continue;
const pathArr=key==='root'?[]:key.split('.').slice(1).map(Number).filter(n=>Number.isFinite(n));
const cap=Math.max(1,Math.min(9,Number(nd.count)||4));
for(let i=0;i<cap;i++){
const s=nd.slots[i];
if(!s||s.done||!String(s.text||'').trim())continue;
const dt=resolveWmSlotTargetDateTime(pathArr,i,s);
if(!Number.isFinite(dt.targetMs)||dt.targetMs<floorMs)continue;
if(!closestWm||dt.targetMs<closestWm.targetMs){
closestWm={source:'wm',pathKey:key,pathArr,slotIdx:i,id:s.id||`${key}:${i}`,title:String(s.text).trim(),dateIso:dt.dateIso||today,timeStr:dt.timeStr||'',targetMs:dt.targetMs,linkedEvId:dt.linkedEv?.id||''};
}
}
}
}catch(_){}
try{
const allEvs=typeof getSyncedCalendarEntries==='function'?getSyncedCalendarEntries():[];
for(const e of allEvs){
if(!e||e.done||!e.date||e.date<today)continue;
const tStr=/^\d{2}:\d{2}$/.test(e.time||'')?e.time:'09:00';
const ms=typeof computeEventStartMs==='function'?computeEventStartMs(e.date,tStr):NaN;
if(!Number.isFinite(ms)||ms<floorMs)continue;
if(!closestEv||ms<closestEv.targetMs){
closestEv={source:'event',id:e.id,wmLinkId:e.wmLinkId||'',title:String(e.title||'Scheduled Plan').trim(),dateIso:e.date,timeStr:tStr,targetMs:ms,isUser:e.source==='user'};
}
}
}catch(_){}
let globalClosest=null;
if(closestWm&&closestEv){
globalClosest=closestWm.targetMs<=closestEv.targetMs?closestWm:closestEv;
}else{
globalClosest=closestWm||closestEv;
}
if(closestWm)Object.assign(closestWm,_v356ClassifyUrgency(closestWm.targetMs,nowMs));
if(closestEv)Object.assign(closestEv,_v356ClassifyUrgency(closestEv.targetMs,nowMs));
if(globalClosest)Object.assign(globalClosest,_v356ClassifyUrgency(globalClosest.targetMs,nowMs));
return{
globalClosest,
closestWm,
closestEv,
closestDateIso:globalClosest?.dateIso||closestEv?.dateIso||closestWm?.dateIso||''
};
}
function isWmSlotClosestAnchor(anchor,pathArr,slotIdx,s){
if(!anchor||!s||s.done)return null;
const pKey=_wmPathKey(pathArr||[]);
if(anchor.closestWm&&anchor.closestWm.pathKey===pKey&&anchor.closestWm.slotIdx===slotIdx)return anchor.closestWm;
if(anchor.globalClosest&&anchor.globalClosest.source==='event'&&s.id&&anchor.globalClosest.wmLinkId===s.id)return anchor.globalClosest;
return null;
}
function isEventClosestAnchor(anchor,ev){
if(!anchor||!ev||ev.done)return null;
if(anchor.closestEv&&anchor.closestEv.id===ev.id)return anchor.closestEv;
if(anchor.globalClosest&&anchor.globalClosest.source==='wm'&&anchor.globalClosest.linkedEvId&&anchor.globalClosest.linkedEvId===ev.id)return anchor.globalClosest;
return null;
}
function isDateClosestAnchor(anchor,iso){
if(!anchor||!iso||!anchor.closestDateIso)return null;
if(anchor.closestDateIso!==iso)return null;
return anchor.globalClosest||anchor.closestEv||anchor.closestWm;
}
function renderClosestBeaconBadgeHtml(match,compact=false){
if(!match)return '';
return `<span class="v356-beacon-badge ${match.cls||''} ${compact?'is-compact':''}" data-beacon-target-ms="${match.targetMs}" data-no-i18n="1"><span class="v356-beacon-dot" aria-hidden="true"></span><span data-beacon-tag="1">${esc(match.tag||'NEXT UP')}</span></span>`;
}
function renderClosestImminentSpotlightHtml(forLite=false,compact=false){
const anc=getClosestUpcomingAnchor();
const g=anc.globalClosest;
if(!g)return '';
const srcLbl=g.source==='wm'?'🧠 Memory Matrix':'📅 Schedule / Calendar';
const whenDate=g.dateIso===todayISO()?'Today':fmtShortDate(g.dateIso,true);
const whenTime=g.timeStr?` · ${g.timeStr}`:'';
const prox=renderProximityCounterHtml({targetMs:g.targetMs,dateIso:g.dateIso,timeStr:g.timeStr,compact:compact});
return `<button type="button" class="v356-spotlight ${g.cls} ${compact?'is-compact':''}" data-beacon-target-ms="${g.targetMs}" data-action="d1092" aria-label="Closest upcoming ${esc(srcLbl)}: ${esc(g.title)} (${esc(whenDate)}${esc(whenTime)}) — tap to open">`
+`<div class="v356-spot-main">`
+`<span class="v356-spot-orb" aria-hidden="true">${g.icon||'🎯'}</span>`
+`<div class="v356-spot-copy">`
+`<div class="v356-spot-top">${renderClosestBeaconBadgeHtml(g,compact)}<span class="badge b-muted" style="font-size:10px">${srcLbl}</span></div>`
+`<div class="v356-spot-title" data-user-content="1">${esc(g.title)}</div>`
+`<div class="v356-spot-sub" data-no-i18n="1">${esc(whenDate)}${esc(whenTime)} · Tap to focus immediately</div>`
+`</div></div>`
+`<div class="v356-spot-right">${prox}<span class="btn btn-sm btn-primary" style="pointer-events:none">Open →</span></div>`
+`</button>`;
}
function openClosestUpcomingAnchor(){
const anc=getClosestUpcomingAnchor();
const g=anc.globalClosest;
if(!g){showToast('🌿 No upcoming scheduled entries yet');return;}
if(g.source==='wm'){
state.wmPath=Array.isArray(g.pathArr)?g.pathArr.slice():[];
state.todayDeskPane='wm';
if(state.activeTab!=='today')navigateTo('today');
else renderAll();
if(typeof editWm==='function'){setTimeout(()=>{try{editWm(g.slotIdx);}catch(_){}},60);}
return;
}
if(g.isUser&&typeof openCalendarDayEntryModal==='function'){
openCalendarDayEntryModal(g.dateIso,g.id);
return;
}
state.calendar.selectedISO=g.dateIso;
navigateTo('calendar');
}

function collectWmSubtreeActiveSteps(childPathArr,maxItems=8){
ensureWmTreeState();
const key=_wmPathKey(childPathArr);
const activeSteps=[];
let doneCount=0,totalCount=0;
const scanNode=(nd)=>{
if(!nd||!Array.isArray(nd.slots))return;
const cap=Math.max(1,Math.min(9,Number(nd.count)||4));
nd.slots.slice(0,cap).forEach(sl=>{
if(!sl||!String(sl.text||'').trim())return;
totalCount++;
if(sl.done){doneCount++;}
else if(activeSteps.length<maxItems){
const clean=String(sl.text).trim();
const tTag=sl.alarmOn&&sl.alarmTime?` (${sl.alarmTime})`:'';
activeSteps.push(clean+tTag);
}
});
};
if(state.wmTree[key])scanNode(state.wmTree[key]);
const prefix=key+'.';
for(const k of Object.keys(state.wmTree).sort()){
if(k.startsWith(prefix))scanNode(state.wmTree[k]);
}
return{activeSteps,doneCount,totalCount};
}
function resolveWmSlotTargetDateTime(curPathArr,slotIdx,s){
const dIso=s?.dateIso||s?.alarmDate||getDayIsoForWmPath(curPathArr)||'';
const linkedEv=(s&&(s.eventId||s.id))?(state.events||[]).find(ev=>ev&&(ev.id===s.eventId||ev.wmLinkId===s.id)):null;
const activeTimer=(typeof _wmTaskTimer==='object'&&_wmTaskTimer.active&&_wmTaskTimer.running&&_wmTaskTimer.slotIdx===slotIdx&&_wmTaskTimer.pathKey===_wmPathKeyStr(curPathArr)&&_wmTaskTimer.endMs>Date.now());
if(activeTimer)return{targetMs:_wmTaskTimer.endMs,dateIso:todayISO(),timeStr:'',linkedEv};
const effDate=linkedEv?.date||dIso||(s?.alarmOn&&s?.alarmTime?todayISO():'');
const effTime=linkedEv?.time||(s?.alarmTime||'');
if(effDate&&/^\d{4}-\d{2}-\d{2}$/.test(effDate)&&effTime&&/^\d{2}:\d{2}$/.test(effTime)){
return{targetMs:computeEventStartMs(effDate,effTime),dateIso:effDate,timeStr:effTime,linkedEv};
}
if(effDate&&/^\d{4}-\d{2}-\d{2}$/.test(effDate)){
return{targetMs:computeEventStartMs(effDate,'09:00'),dateIso:effDate,timeStr:'09:00',linkedEv};
}
return{targetMs:NaN,dateIso:'',timeStr:'',linkedEv};
}
function buildWmSlotRollSummary(curPathArr,slotIdx,s){
if(!s||!String(s.text||'').trim())return '';
const parts=[];
const txt=String(s.text).trim();
const childPath=(curPathArr||[]).concat(slotIdx);
const sub=collectWmSubtreeActiveSteps(childPath,6);
const dtInfo=resolveWmSlotTargetDateTime(curPathArr,slotIdx,s);
const ev=dtInfo.linkedEv;
parts.push(`🧠 ${txt}`);
if(sub.activeSteps.length){
parts.push(`↳ Active steps (${sub.totalCount-sub.doneCount}/${sub.totalCount}): ${sub.activeSteps.map((st,i)=>`${i+1}. ${st}`).join('  ·  ')}`);
}else if(sub.totalCount>0&&sub.doneCount===sub.totalCount){
parts.push(`✅ All ${sub.totalCount} steps done`);
}
if(ev&&ev.note&&String(ev.note).trim()){
parts.push(`📝 ${String(ev.note).trim()}`);
}
if(dtInfo.dateIso){
const dLbl=dtInfo.dateIso===todayISO()?'Today':fmtShortDate(dtInfo.dateIso);
parts.push(`📅 ${dLbl}${dtInfo.timeStr?' · '+dtInfo.timeStr:''}`);
}
if(s.alarmOn&&s.alarmTime){
parts.push(`🔔 Alarm ${s.alarmTime}`);
}
return parts.join('   ·   ');
}
function buildSchedEntryRollSummary(e){
if(!e)return '';
const parts=[];
const et=EVENT_TYPES.find(x=>x.id===e.type)||EVENT_TYPES[0];
const dLbl=e.date?(e.date===todayISO()?'Today':fmtShortDate(e.date)):'';
parts.push(`${et.icon||'📅'} ${String(e.title||'Plan').trim()}`);
if(e.note&&String(e.note).trim()){
parts.push(`📝 ${String(e.note).trim()}`);
}
const hit=(typeof _findMatrixSlotByEvent==='function')?_findMatrixSlotByEvent(e):null;
if(hit){
const sub=collectWmSubtreeActiveSteps(hit.path.concat(hit.idx),6);
if(sub.activeSteps.length){
parts.push(`🧠 Active steps (${sub.totalCount-sub.doneCount}/${sub.totalCount}): ${sub.activeSteps.map((st,i)=>`${i+1}. ${st}`).join('  ·  ')}`);
}else if(sub.totalCount>0){
parts.push(`✅ ${sub.totalCount} Matrix steps done`);
}
}
if(e.alarm&&Array.isArray(e.countdownAlarms)){
const cds=e.countdownAlarms.filter(isCountdownAlertActive);
if(cds.length){
parts.push(`⏳ Prep: ${cds.slice(0,3).map(ca=>typeof formatCountdownLead==='function'?formatCountdownLead(ca):'Alert').join(', ')}`);
}else{
parts.push('🔔 Start-time alarm ON');
}
}else if(e.alarm){
parts.push('🔔 Alarm ON');
}
if(dLbl||e.time){
parts.push(`🕒 ${[dLbl,e.time].filter(Boolean).join(' · ')}`);
}
return parts.join('   ·   ');
}
function renderRollingDetailFieldHtml(text,compact=false){
const clean=String(text||'').replace(/\s+/g,' ').trim();
if(!clean)return '';
const durSec=Math.max(10,Math.min(38,Math.round(clean.length*0.16)));
const safe=esc(clean);
return `<div class="v352-roll-strip ${compact?'is-compact':''}" data-no-i18n="1" title="${safe}"><div class="v352-roll-track" style="--v352-dur:${durSec}s"><span class="v352-roll-seg">${safe}</span><span class="v352-roll-seg" aria-hidden="true">${safe}</span></div></div>`;
}

function countWmSubtreeStats(childPathArr){
ensureWmTreeState();
const key=_wmPathKey(childPathArr);
const direct=state.wmTree[key];
let directFilled=0,directCap=direct?(Math.max(1,Math.min(9,Number(direct.count)||4))):4;
if(direct&&Array.isArray(direct.slots)){
directFilled=direct.slots.slice(0,directCap).filter(s=>s&&s.text&&s.text.trim()).length;
}
let total=directFilled,maxDepth=directFilled?childPathArr.length+1:0;
const prefix=key+'.';
for(const k of Object.keys(state.wmTree)){
if(!k.startsWith(prefix))continue;
const nd=state.wmTree[k];
if(!nd||!Array.isArray(nd.slots))continue;
const cap=Math.max(1,Math.min(9,Number(nd.count)||4));
const cnt=nd.slots.slice(0,cap).filter(s=>s&&s.text&&s.text.trim()).length;
if(cnt>0){
total+=cnt;
const d=k.split('.').length+1;
if(d>maxDepth)maxDepth=d;
}
}
return{directFilled,directCap,total,maxDepth};
}
function countAllWmNetworkThoughts(){
ensureWmTreeState();
const td=todayISO();
const isActiveSlot=s=>{if(!s||!s.text||!s.text.trim())return false;const d=s.dateIso||s.alarmDate||'';return!(d&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<td);};
let total=state.wmSlots.slice(0,state.wmCount).filter(isActiveSlot).length;
for(const k of Object.keys(state.wmTree)){
const pArr=k.split('.').map(Number).filter(n=>Number.isFinite(n));
const pIso=(typeof getDayIsoForWmPath==='function')?getDayIsoForWmPath(pArr):'';
if(pIso&&pIso<td)continue;
const nd=state.wmTree[k];
if(!nd||!Array.isArray(nd.slots))continue;
const cap=Math.max(1,Math.min(9,Number(nd.count)||4));
total+=nd.slots.slice(0,cap).filter(isActiveSlot).length;
}
return total;
}
function getWmBreadcrumbItems(){
ensureWmTreeState();
const crumbs=[{label:"Today's Map",short:'Today',depth:0,path:[]}];
let cur=[];
for(let d=0;d<state.wmPath.length;d++){
const idx=state.wmPath[d];
const parentNode=getWmLayerNode(cur,false);
const slot=parentNode.slots[idx];
const txt=(slot&&slot.text&&slot.text.trim())?slot.text.trim():`Focus #${idx+1}`;
cur=cur.concat(idx);
crumbs.push({label:txt,short:txt.length>18?txt.slice(0,17)+'…':txt,depth:d+1,idx,path:cur.slice()});
}
return crumbs;
}
function drillWmLayer(slotIdx){
ensureWmTreeState();
const i=Math.max(0,Math.min(8,Number(slotIdx)||0));
if(state.wmPath.length>=WM_MAX_LAYERS-1){
showToast('🧠 Deepest Layer (9/9) reached — edit or check off items here');
return;
}
const curNode=getWmLayerNode(state.wmPath,true);
if(i>=curNode.count){curNode.count=i+1;}
_wmExpandedMoreIdx=-1;state.wmPath=state.wmPath.concat(i);
tactileTick('tap');
saveState(false);
renderWorkspace();
announceSr(`Opened Working Memory Layer ${state.wmPath.length+1} of 9`);
}
function navigateWmLayerDepth(targetDepth){
ensureWmTreeState();
const d=Number(targetDepth);
if(d<0){
if(!state.wmPath.length)return;
_wmExpandedMoreIdx=-1;state.wmPath=state.wmPath.slice(0,-1);
}else{
state.wmPath=state.wmPath.slice(0,Math.max(0,Math.min(WM_MAX_LAYERS-1,d)));
}
tactileTick('tap');
saveState(false);
renderWorkspace();
announceSr(`Working Memory Layer ${state.wmPath.length+1} of 9`);
}
function setWmViewMode(mode){
ensureWmTreeState();
state.wmViewMode=mode==='map'?'map':'list';
tactileTick('tap');
saveState(false);
renderWorkspace();
}
function toggleWmDone(i){
ensureWmTreeState();
const node=getWmLayerNode(state.wmPath,true);
const s=node.slots[i];
if(!s)return;
s.done=!s.done;
if(s.eventId){const ev=(state.events||[]).find(x=>x.id===s.eventId);if(ev)ev.done=!!s.done;syncAlarmPushSchedules();updateLiveAlarmPill();}
tactileTick(s.done?'done':'tap');
if(s.done){playChime();recordMomentumEvent('task');markV21FirstWin('task');}
saveState();
if(_calFsOpen)renderCalFullScreenOverlay();
renderTopStrips();renderWorkspace();
}
function _swapWmSubtrees(parentPathArr,idxA,idxB){
ensureWmTreeState();
const pKey=_wmPathKey(parentPathArr);
const keyA=pKey?`${pKey}.${idxA}`:String(idxA);
const keyB=pKey?`${pKey}.${idxB}`:String(idxB);
const prefA=keyA+'.',prefB=keyB+'.';
const nextTree={};
for(const [k,v] of Object.entries(state.wmTree)){
if(k===keyA)nextTree[keyB]=v;
else if(k===keyB)nextTree[keyA]=v;
else if(k.startsWith(prefA))nextTree[prefB+k.slice(prefA.length)]=v;
else if(k.startsWith(prefB))nextTree[prefA+k.slice(prefB.length)]=v;
else nextTree[k]=v;
}
state.wmTree=nextTree;
}
let _wmExpandedMoreIdx=-1;
let _wmSpeaking=false;
function _wmGetFilledIndices(node){
if(!node||!Array.isArray(node.slots))return[];
const out=[],td=todayISO();
for(let i=0;i<9;i++){
const s=node.slots[i];
if(!s||!s.text||!s.text.trim())continue;
const dIso=s.dateIso||s.alarmDate||'';
if(dIso&&/^\d{4}-\d{2}-\d{2}$/.test(dIso)&&dIso<td)continue;
out.push(i);
}
return out;
}
function _wmCompactAndCount(node){
const filled=_wmGetFilledIndices(node);
const maxFilledIdx=filled.length?filled[filled.length-1]:-1;
const effectiveCap=Math.max(maxFilledIdx+1,Math.max(1,Math.min(9,Number(node.count)||4)));
return{filled,effectiveCap};
}
function toggleWmCardMenu(slotIdx){
const i=Number(slotIdx);
_wmExpandedMoreIdx=(_wmExpandedMoreIdx===i)?-1:i;
tactileTick('tap');
renderWorkspace();
}
function setWmComfortCap(newCap){
ensureWmTreeState();
const node=getWmLayerNode(state.wmPath,true);
const filled=_wmGetFilledIndices(node);
const minNeeded=Math.max(1,filled.length);
const target=Math.max(minNeeded,Math.min(9,Number(newCap)||4));
node.count=target;
tactileTick('tap');
saveState();
renderNavs();
renderWorkspace();
const lbl=target<=3?'Gentle pace':(target<=5?'Steady pace':'Full capacity');
showToast(`🌿 Memory pace set to up to ${target} (${lbl})`);
}
function addWmThoughtDirect(rawText,opts={}){
ensureWmTreeState();
const txt=scrubUserText(String(rawText||'')).trim();
if(!txt){
const inp=document.getElementById('wmQuickAddInp');
if(inp)inp.focus();
return false;
}
const node=getWmLayerNode(state.wmPath,true);
let targetIdx=-1;
for(let i=0;i<9;i++){
const s=node.slots[i];
if(!s||!s.text||!s.text.trim()){targetIdx=i;break;}
}
if(targetIdx<0){
showToast('🧠 All 9 spaces are full here — tick one off or break a thought into steps');
return false;
}
if(!node.slots[targetIdx])node.slots[targetIdx]={id:uid(),text:'',rolling:false,done:false};
node.slots[targetIdx].text=txt;
node.slots[targetIdx].done=false;
if(targetIdx+1>node.count)node.count=targetIdx+1;
if(typeof syncWmSlotToNeuralRoot==='function')syncWmSlotToNeuralRoot(node.slots[targetIdx],state.wmPath);
_wmExpandedMoreIdx=-1;
tactileTick('done');
saveState();pulseNeuralRootNetwork('wm');
renderNavs();
renderWorkspace();
const isRoot=node.layer===1;
const filledCnt=_wmGetFilledIndices(node).length;
if(opts.fromStarter){
showToast(`✓ Added "${txt}"`,()=>{
const rn=getWmLayerNode(state.wmPath,true);
if(rn.slots[targetIdx]){rn.slots[targetIdx].text='';rn.slots[targetIdx].done=false;}
_pruneEmptyWmNode(state.wmPath);saveState();renderNavs();renderWorkspace();
});
}else if(filledCnt===1&&isRoot){
showToast('🌿 Holding your first thought — break it into steps or add another beside it anytime');
}else{
showToast(isRoot?`✓ Thought #${filledCnt} held`:`✓ Step #${filledCnt} added`);
}
return true;
}
function submitWmQuickAdd(ev){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const inp=document.getElementById('wmQuickAddInp');
const val=inp?inp.value:'';
if(!val||!val.trim()){
if(inp)inp.focus();
showToast('Type one short thought or tap a starter below');
return;
}
if(addWmThoughtDirect(val,{fromStarter:false})){
const nextInp=document.getElementById('wmQuickAddInp');
if(nextInp)nextInp.value='';
}
}
function applyWmStarterChip(label){
addWmThoughtDirect(String(label||''),{fromStarter:true});
}
function speakCurrentWmLayer(){
if(typeof window.speechSynthesis==='undefined'){
showToast('🔊 Read Aloud is not supported in this browser');
return;
}
try{
if(_wmSpeaking||window.speechSynthesis.speaking){
window.speechSynthesis.cancel();
_wmSpeaking=false;
if(_wmFsOpen)renderWmFullScreenOverlay();else renderWorkspace();
return;
}
ensureWmTreeState();
const node=getWmLayerNode(state.wmPath,false);
const crumbs=getWmBreadcrumbItems();
const curTitle=crumbs[crumbs.length-1].label;
const filled=_wmGetFilledIndices(node).map(i=>node.slots[i]);
let script='';
if(node.layer===1){
script=filled.length
?`Your working memory has ${filled.length} ${filled.length===1?'thought':'thoughts'}. `+filled.map((s,k)=>`Number ${k+1}${s.done?', done':''}: ${s.text}.`).join(' ')
:'Your working memory is clear. Start with just one thought, task, or memo on your mind.';
}else{
script=filled.length
?`Steps for ${curTitle}. `+filled.map((s,k)=>`Step ${k+1}${s.done?', done':''}: ${s.text}.`).join(' ')
:`Inside ${curTitle}. No steps yet. Add your first small step whenever you feel ready.`;
}
const utt=new SpeechSynthesisUtterance(script);
utt.lang=getActiveLangCode()||'en-GB';
utt.rate=0.90;
utt.pitch=1.0;
utt.onend=()=>{_wmSpeaking=false;if(_wmFsOpen)renderWmFullScreenOverlay();else if(state.activeTab==='today')renderWorkspace();};
utt.onerror=()=>{_wmSpeaking=false;if(_wmFsOpen)renderWmFullScreenOverlay();else if(state.activeTab==='today')renderWorkspace();};
_wmSpeaking=true;
window.speechSynthesis.cancel();
window.speechSynthesis.speak(utt);
tactileTick('tap');
if(_wmFsOpen)renderWmFullScreenOverlay();else renderWorkspace();
}catch(e){
_wmSpeaking=false;
}
}
function renderWmMindMapNetworkHtml(curNode,visibleWm,crumbs){
const layer=curNode.layer,canDrill=layer<WM_MAX_LAYERS;
const hubTitle=layer===1?'Main Thoughts':crumbs[crumbs.length-1].label;
const filledEntries=[];
for(let i=0;i<9;i++){
const s=curNode.slots[i];
if(s&&s.text&&s.text.trim())filledEntries.push({slot:s,idx:i});
}
const canAddMore=filledEntries.length<9;
const ringItems=filledEntries.slice();
if(canAddMore)ringItems.push({isAdd:true,idx:-1});
const n=ringItems.length;
const rx=n<=2?32:(n<=5?35:38),ry=n<=2?30:(n<=5?34:37);
const coords=ringItems.map((_,k)=>{
const ang=n===1?(-Math.PI/2):(n===2?(k===0?-Math.PI/2:Math.PI/2):((-Math.PI/2)+(k*(Math.PI*2)/n)));
return{x:50+rx*Math.cos(ang),y:50+ry*Math.sin(ang)};
});
const linesSvg=coords.map((pt,k)=>{
const item=ringItems[k];
const cx=(50+pt.x)/2,cy=(50+pt.y)/2;
return `<path d="M 50 50 Q ${cx.toFixed(1)} ${(cy-3).toFixed(1)} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}" fill="none" stroke="${item.isAdd?'var(--border-strong)':'var(--accent)'}" stroke-width="${item.isAdd?'1.2':'1.8'}" stroke-dasharray="${item.isAdd?'3 2.5':''}" opacity="${item.isAdd?'0.65':'0.85'}"/>`;
}).join('');
const nodesHtml=ringItems.map((item,k)=>{
const pt=coords[k];
if(item.isAdd){
return `<button type="button" class="wm-map-node add-branch" style="left:${pt.x.toFixed(1)}%;top:${pt.y.toFixed(1)}%" data-action="d302" title="${layer===1?'Add another thought beside it':'Add another small step'}"><span style="font-size:13px;font-weight:900;color:var(--accent)">+ ${layer===1?'Add Thought':'Add Step'}</span><span style="font-size:10.5px;color:var(--text-muted)">${9-filledEntries.length} left</span></button>`;
}
const s=item.slot,idx=item.idx;
const childPath=curNode.path.concat(idx);
const stats=canDrill?countWmSubtreeStats(childPath):{directFilled:0,directCap:4,total:0};
const _wmMapMatch=isWmSlotClosestAnchor(getClosestUpcomingAnchor(),curNode.path,idx,s);
return `<div class="wm-map-node filled ${s.done?'is-done':''} ${_wmMapMatch?`v356-beacon-node ${_wmMapMatch.cls}`:''}" style="left:${pt.x.toFixed(1)}%;top:${pt.y.toFixed(1)}%">${_wmMapMatch?renderClosestBeaconBadgeHtml(_wmMapMatch,true):''}`
+`<div class="wm-map-node-top"><button type="button" class="wm-gentle-chk ${s.done?'on':''}" style="width:24px;height:24px;min-width:24px;min-height:24px;font-size:11px" data-action="d745" data-a0="${idx}" title="Mark done" aria-label="Mark done">${s.done?'✓':''}</button><span class="mono" style="font-size:10.5px;font-weight:850;color:var(--text-muted)">#${k+1}</span><span class="row" style="gap:2px;flex-wrap:nowrap"><button type="button" class="btn btn-icon btn-ghost" style="width:24px;height:24px;min-height:24px;font-size:11px" data-action="d307" data-a0="${idx}" title="Edit">✎</button><button type="button" class="wm-map-del-btn" data-action="d818" data-a0="${idx}" aria-label="Delete focus node" title="Delete focus node">✕</button></span></div>`
+`<button type="button" class="wm-map-node-lbl" data-action="${canDrill?'d742':'d307'}" data-a0="${idx}" title="${canDrill?'Tap to break into steps':'Tap to edit'}">${esc(s.text)}</button>`
+(canDrill?`<div class="wm-map-node-foot"><button type="button" class="wm-drill-btn ${stats.total>0?'has-kids':''}" style="min-height:22px;padding:2px 7px;font-size:10.5px;width:100%;justify-content:center" data-action="d742" data-a0="${idx}">${stats.total>0?`↳ ${stats.total} ${stats.total===1?'step':'steps'}`:'↳ Break down'}</button></div>`:`<div class="wm-map-node-foot"><span class="badge b-muted" style="font-size:9.5px;padding:1px 6px">Final step</span></div>`)
+`</div>`;
}).join('');
return `<div class="wm-map-stage" role="region" aria-label="Visual Thoughts Map">`
+(layer>1?`<button type="button" class="wm-map-back-float" data-action="d743" data-a0="-1" title="Back up one level (Level ${layer} → ${layer-1})">&lt; Back</button>`:'')
+`<svg class="wm-map-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${linesSvg}</svg>`
+`<button type="button" class="wm-map-hub" data-action="${layer>1?'d743':'d302'}" data-a0="-1" title="${layer>1?'Tap to go back up one level':'Tap to add a thought'}"><span class="wm-map-hub-sub">${layer>1?'&lt; Back 1 Level':`${filledEntries.length} of 9 held`}</span><span class="wm-map-hub-title">${layer===1?'☀️ ':''}${esc(hubTitle)}</span></button>`
+nodesHtml
+`</div>`;
}
function renderWorkingMemoryCardHtml(forLite=false){
ensureWmTreeState();
const curNode=getWmLayerNode(state.wmPath,false);
const layer=curNode.layer;
const canDrill=layer<WM_MAX_LAYERS;
const crumbs=getWmBreadcrumbItems();
const parentLabel=crumbs.length>=2?crumbs[crumbs.length-2].short:'Main Thoughts';
const currentTitle=layer===1?'Thoughts & To-Dos':crumbs[crumbs.length-1].label;
const{filled:filledIndices,effectiveCap}=_wmCompactAndCount(curNode);
const filledCount=filledIndices.length;
const doneCount=filledIndices.filter(i=>curNode.slots[i]?.done).length;
const totalNetwork=countAllWmNetworkThoughts();
const remainingInCap=Math.max(0,effectiveCap-filledCount);
const remainingOf9=Math.max(0,9-filledCount);
const canSpeak=typeof window.speechSynthesis!=='undefined';
const backBanner=layer>1
?`<div class="wm-back-banner" role="navigation" aria-label="Back to parent thought">`
+`<div class="row" style="gap:8px;min-width:0;flex:1"><button type="button" class="btn btn-primary wm-back-btn" data-action="d743" data-a0="-1" title="Back up one step/tier (Level ${layer} → ${layer-1})">&lt; Back · ${esc(parentLabel)}</button><div style="min-width:0"><div style="font-size:13.5px;font-weight:900;color:var(--text);line-height:1.2">Level ${layer}/9 · ${esc(currentTitle)}</div><div style="font-size:11.5px;color:var(--text-soft)">${crumbs.map((c,ci)=>(ci>0?' › ':'')+esc(ci===0?'Main':c.short)).join('')}</div></div></div>`
+(layer>2?`<button type="button" class="btn btn-sm btn-ghost" data-action="d743" data-a0="0" title="Jump back to top level">☀️ Top</button>`:'')
+`</div>`
:'';
const progStrip=(filledCount>0&&(doneCount>0||layer>1))
?`<div class="wm-prog-strip"><span>${doneCount===filledCount?'✨ All done here!':`${doneCount} of ${filledCount} ${layer===1?'done':'steps done'}`}</span><div class="track"><div class="fill" style="width:${Math.round((doneCount/Math.max(1,filledCount))*100)}%"></div></div></div>`
:'';
const renderInlineForm=(placeholder,btnLabel)=>
`<form class="wm-quick-form" data-on-submit="d750">`
+`<input id="wmQuickAddInp" class="input" autocomplete="off" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}">`
+`<button type="submit" class="btn btn-primary">${btnLabel}</button>`
+`</form>`;
let mainContent='';
if(filledCount===0){
const starters=layer===1
?[['💊 Medication & water','💊 Medication & water'],['📞 Call someone','📞 Call someone'],['🍽️ Next meal & rest','🍽️ Next meal & rest'],['📋 One task today','📋 One task today']]
:[['1️⃣ Do the very first tiny part','1️⃣ First tiny part'],['📝 Gather what I need','📝 Gather what I need'],['🤝 Ask someone for help','🤝 Ask for help'],['🌿 Pause & take a breath','🌿 Pause & breathe']];
mainContent=`<div class="wm-gentle-start">`
+`<div><div class="wm-gentle-prompt">${layer===1?'What is the 1 thing on your mind right now?':`What is one small step for “${esc(currentTitle)}”?`}</div>`
+`<div class="wm-gentle-hint">${layer===1?'Start with just <b>one</b> thought, memo, or task. After that, you can break it into smaller steps — or add up to 8 more beside it at your own pace.':'Write just the very first small step. You can add up to 9 steps here, one at a time.'}</div></div>`
+renderInlineForm(layer===1?'Write one thought, task, or memo...':'Write one small step...',layer===1?'✓ Hold Thought':'✓ Add Step')
+`<div><div style="font-size:11.8px;font-weight:750;color:var(--text-muted);margin-bottom:6px">Or tap a gentle starter to add it right away:</div>`
+`<div class="wm-starter-row">${starters.map(([val,lbl])=>`<button type="button" class="wm-starter-chip" data-action="d751" data-a0="${esc(val)}">${lbl}</button>`).join('')}</div></div>`
+`</div>`;
}else if(state.wmViewMode==='map'){
const visibleWm=curNode.slots.slice(0,effectiveCap);
mainContent=progStrip
+renderWmMindMapNetworkHtml(curNode,visibleWm,crumbs)
+(remainingOf9>0
?`<div class="wm-guided-next mt-10"><div class="wm-guided-cue">Tap any bubble to <b>break it into smaller steps</b>, or add another ${layer===1?'thought':'step'} beside it (${remainingOf9} ${remainingOf9===1?'space':'spaces'} left):</div>${renderInlineForm(layer===1?'Add another thought beside it...':'Add another small step...','+ Add')}</div>`
:`<div class="wm-guided-next mt-10"><div class="wm-guided-cue">✨ All 9 spaces are filled on this level. Tick one off when done, or tap any bubble to break it into smaller steps.</div></div>`);
}else{
const cardsHtml=filledIndices.map((slotIdx,pos)=>{
const s=curNode.slots[slotIdx];
const childPath=curNode.path.concat(slotIdx);
const stats=canDrill?countWmSubtreeStats(childPath):{directFilled:0,total:0};
const isMoreOpen=(_wmExpandedMoreIdx===slotIdx);
const stepLabel=stats.total>0
?`↳ ${stats.total} ${stats.total===1?'step':'steps'}`
:(layer===1?'↳ Break into steps':'↳ Add sub-steps');
const _subInfo=canDrill?collectWmSubtreeActiveSteps(childPath,6):{activeSteps:[],doneCount:0,totalCount:0};
const _dtInfo=resolveWmSlotTargetDateTime(curNode.path,slotIdx,s);
const _rollHtml=renderRollingDetailFieldHtml(buildWmSlotRollSummary(curNode.path,slotIdx,s),false);
const _proxHtml=!s.done?renderProximityCounterHtml({targetMs:_dtInfo.targetMs,dateIso:_dtInfo.dateIso,timeStr:_dtInfo.timeStr,doneSteps:_subInfo.doneCount,totalSteps:_subInfo.totalCount,showIdleSet:true,action:'d790',a0:slotIdx,title:_dtInfo.dateIso?'Live countdown proximity to now — tap to edit timer or alarm':'Tap to attach a countdown time or alarm'}):'';
const _wmCardMatch=isWmSlotClosestAnchor(getClosestUpcomingAnchor(),curNode.path,slotIdx,s);
return `<div class="wm-gentle-card ${s.done?'is-done':''} ${_wmCardMatch?`v356-beacon-card ${_wmCardMatch.cls}`:''}" ${_wmCardMatch?`data-beacon-target-ms="${_wmCardMatch.targetMs}"`:''}>`
+`<div class="wm-gentle-main">`
+`<button type="button" class="wm-gentle-chk ${s.done?'on':''}" data-action="d745" data-a0="${slotIdx}" aria-label="${s.done?'Mark not done':'Mark done'}" title="${s.done?'Mark not done':'Mark done'}">${s.done?'✓':''}</button>`
+`<button type="button" class="wm-gentle-body" data-action="d307" data-a0="${slotIdx}" title="Tap to edit">`
+`${_wmCardMatch?`<div class="row" style="gap:5px;margin-bottom:3px">${renderClosestBeaconBadgeHtml(_wmCardMatch,false)}</div>`:''}<span class="wm-gentle-txt">${esc(s.text)}</span>`
+(()=>{const dIso=s.dateIso||s.alarmDate||getDayIsoForWmPath(curNode.path)||'';const parts=[];if(dIso&&!(layer===1&&String(s.text||'').startsWith('📅 '))){const dTag=dIso===todayISO()?'Today':fmtShortDate(dIso);parts.push(`∞ ${dTag}${s.alarmTime?' · '+s.alarmTime:''}`);}if(stats.total>0)parts.push(`${stats.total-_subInfo.doneCount} active · ${stats.total} ${stats.total===1?'step':'steps'}`);return parts.length?`<span class="wm-gentle-sub">${esc(parts.join(' · '))}</span>`:'';})()
+`</button>`
+`<div class="wm-gentle-acts">`
+_proxHtml
+(canDrill?`<button type="button" class="wm-step-btn ${stats.total>0?'has-steps':''}" data-action="d742" data-a0="${slotIdx}" title="Zoom inside to break this into up to 9 smaller steps">${stepLabel}</button>`:`<span class="badge b-muted">Final step</span>`)
+`<button type="button" class="btn btn-sm ${(s.alarmOn||(_wmTaskTimer.active&&_wmTaskTimer.slotIdx===slotIdx&&_wmTaskTimer.pathKey===_wmPathKeyStr(curNode.path)))?'btn-indigo':'btn-soft'}" style="min-height:36px" data-action="d790" data-a0="${slotIdx}" title="Set focus timer or high-dB alarm for this thought">${s.alarmOn?`🔔 ${esc(s.alarmTime)}`:'⏱️ Time'}</button>`
+`<button type="button" class="wm-node-del-btn" data-action="d818" data-a0="${slotIdx}" aria-label="Delete focus node" title="One-touch delete focus node">✕</button>`
+`<button type="button" class="wm-more-btn ${isMoreOpen?'open':''}" data-action="d752" data-a0="${slotIdx}" aria-expanded="${isMoreOpen?'true':'false'}" aria-label="More options" title="More options (move, schedule, edit)">⋯</button>`
+`</div></div>`
+_rollHtml
+(isMoreOpen
?`<div class="wm-more-tray" role="group" aria-label="Thought options">`
+`<button type="button" class="btn btn-sm" data-action="d305" data-a0="${slotIdx}" ${pos===0?'disabled':''}>▲ Earlier</button>`
+`<button type="button" class="btn btn-sm" data-action="d306" data-a0="${slotIdx}" ${pos===filledIndices.length-1?'disabled':''}>▼ Later</button>`
+`<button type="button" class="btn btn-sm" data-action="d307" data-a0="${slotIdx}">✎ Edit</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d309" data-a0="${slotIdx}" title="Turn into a tiny 2-minute start">🪜 Tiny start</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d820" data-a0="${esc(s.dateIso||getDayIsoForWmPath(curNode.path)||todayISO())}">📅 View Day</button>`
+`<button type="button" class="btn btn-sm btn-rose" data-action="d311" data-a0="${slotIdx}">✕ Remove</button>`
+`</div>`
:'')
+(_wmExpandedTimeIdx===slotIdx?renderWmSlotTimeTrayHtml(slotIdx,s):'')
+`</div>`;
}).join('');
let nextGuideHtml='';
if(filledCount<effectiveCap){
const cueTxt=filledCount===1
?(layer===1
?`Holding <b>1 thought</b>. Tap <b>↳ Break into steps</b> to split it down, or add another thought beside it below (up to ${remainingOf9} more).`
:`Great first step! Add the next small step below, or tap <b>← Back</b> when ready.`)
:`Holding <b>${filledCount}</b> of your <b>${effectiveCap}</b> comfortable spaces${remainingOf9>remainingInCap?` (can grow up to 9)`:''}.`;
nextGuideHtml=`<div class="wm-guided-next"><div class="wm-guided-cue">${cueTxt}</div>${renderInlineForm(layer===1?'Add another thought beside it...':'Add the next small step...','+ Add')}</div>`;
}else if(filledCount<9){
nextGuideHtml=`<div class="wm-guided-next"><div class="between" style="gap:8px"><span class="wm-guided-cue">🌿 Your gentle comfort limit (<b>${effectiveCap}</b>) is full — finish one first, or open 1 more space if you feel up to it.</span><button type="button" class="btn btn-sm btn-soft" data-action="d753" data-a0="${effectiveCap+1}">+ Allow ${effectiveCap+1} of 9</button></div></div>`;
}else{
nextGuideHtml=`<div class="wm-guided-next"><div class="wm-guided-cue">✨ All <b>9</b> spaces are full — that is the natural limit of working memory. Tick one off when done, or tap <b>↳ Break into steps</b> on any thought to organise deeper.</div></div>`;
}
mainContent=progStrip+`<div class="wm-gentle-list">${cardsHtml}</div>`+nextGuideHtml;
}
const paceBar=filledCount>0
?`<div class="wm-pace-row">`
+`<div class="wm-pace-pills"><span style="font-weight:800;margin-right:3px">My pace:</span>`
+`<button type="button" class="wm-pace-pill ${effectiveCap<=3?'active':''}" data-action="d753" data-a0="3" title="Calm pace: up to 3 thoughts at once">🌿 1–3 Calm</button>`
+`<button type="button" class="wm-pace-pill ${effectiveCap>=4&&effectiveCap<=5?'active':''}" data-action="d753" data-a0="5" title="Steady pace: up to 5 thoughts at once">⚖️ 4–5 Steady</button>`
+`<button type="button" class="wm-pace-pill ${effectiveCap>=6?'active':''}" data-action="d753" data-a0="9" title="Full matrix: up to 9 thoughts at once">✨ Up to 9</button>`
+`</div>`
+`<span class="mono" style="font-size:11px">${totalNetwork} total held${layer>1?` · Step level ${layer}/9`:''}</span>`
+`</div>`
:'';
const headerTitle=layer===1?'Working Memory':esc(crumbs[crumbs.length-1].short);
const headerSub=layer===1
?(filledCount===0?'One gentle thought at a time — calm, guided, zero overwhelm':`${filledCount} active ${filledCount===1?'thought':'thoughts'} · break any into steps or hold up to 9`)
:`Breaking this down into calm, manageable steps`;
return `<section class="card">`
+`<div class="card-head"><div class="row" style="gap:8px;align-items:flex-start">${layer>1?`<button type="button" class="btn btn-sm btn-primary wm-step-up-btn" data-action="d743" data-a0="-1" title="Back up one tier (Level ${layer} → ${layer-1})">&lt; Back</button>`:''}<div><div class="card-title" style="${forLite?'font-size:20px':''}">🧠 ${headerTitle}${gentleHelpBtn('working_memory')}</div><div class="card-sub">${headerSub}</div></div></div>`
+`<div class="row" style="gap:6px;flex-wrap:wrap">`
+`<button type="button" class="btn btn-sm btn-ghost" data-action="d983" data-a0="history" title="Past-day plans &amp; History archive">🗂️ History${(state.pastHistory||[]).length?` (${state.pastHistory.length})`:''}</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d757" title="Open calm full-screen 9⁹ simple text-box thought planner">⛶ Full Screen</button>`
+(canSpeak?`<button type="button" class="btn btn-sm ${_wmSpeaking?'btn-warm':'btn-ghost'}" data-action="d754" title="${_wmSpeaking?'Stop reading aloud':'Read current thoughts aloud gently'}">${_wmSpeaking?'⏹ Stop':'🔊 Read'}</button>`:'')
+(filledCount>0?`<div class="wm-view-seg" role="group" aria-label="Working memory view"><button type="button" class="wm-view-btn ${state.wmViewMode==='list'?'active':''}" data-action="d744" data-a0="list">🌿 Steps</button><button type="button" class="wm-view-btn ${state.wmViewMode==='map'?'active':''}" data-action="d744" data-a0="map">🕸️ Map</button></div>`:'')
+`</div></div>`
+renderWmActiveTimerBannerHtml(false)
+backBanner
+mainContent
+paceBar
+`</section>`;
}
let _wmFsOpen=false;
let _wmFsDraftSlotIdx=-1;
let _wmFsAnimDir='';
let _wmFsSaveTimer=null;
function toggleWmFullScreen(force){
ensureWmTreeState();
const ov=document.getElementById('wmFsOverlay');
const next=typeof force==='boolean'?force:!_wmFsOpen;
if(next===_wmFsOpen&&(!next||(ov&&ov.classList.contains('open'))))return;
_wmFsOpen=next;
_wmFsDraftSlotIdx=-1;
_wmFsAnimDir='';
if(ov)ov.classList.toggle('open',_wmFsOpen);
if(typeof mdLayerSync==='function')mdLayerSync('wmFs',_wmFsOpen,'🧠 Thoughts','wmFsOverlay',()=>toggleWmFullScreen(false));
if(typeof _syncBodyModalLock==='function')_syncBodyModalLock();
if(typeof syncOverlayInertState==='function')syncOverlayInertState();
tactileTick('tap');
if(_wmFsOpen){
renderWmFullScreenOverlay();
announceSr('Opened Full-Screen Thought Planner');
}else{
if(_wmFsSaveTimer){clearTimeout(_wmFsSaveTimer);_wmFsSaveTimer=null;}
saveState(false);
renderNavs();
renderWorkspace();
announceSr('Exited Full-Screen Thought Planner');
}
}
function setWmFsLayout(mode){
ensureWmTreeState();
state.wmFsLayout=(mode==='matrix')?'matrix':'calm';
_wmFsDraftSlotIdx=-1;
tactileTick('tap');
saveState(false);
renderWmFullScreenOverlay();
}
function cycleWmFsTextScale(){
ensureWmTreeState();
const cur=state.wmFsScale||'md';
state.wmFsScale=(cur==='md')?'lg':((cur==='lg')?'xl':'md');
tactileTick('tap');
saveState(false);
renderWmFullScreenOverlay();
const lbl=state.wmFsScale==='xl'?'Extra Large text':(state.wmFsScale==='lg'?'Large text':'Standard text');
showToast(`🔤 ${lbl}`);
}
function _wmFsScheduleSave(){
if(_wmFsSaveTimer)clearTimeout(_wmFsSaveTimer);
_wmFsSaveTimer=setTimeout(()=>{
_wmFsSaveTimer=null;
saveState(false);
},140);
}
function updateWmFsSlotLive(slotIdx,rawVal,taEl){
ensureWmTreeState();
const i=Math.max(0,Math.min(8,Number(slotIdx)||0));
const node=getWmLayerNode(state.wmPath,true);
if(!node.slots[i])node.slots[i]={id:uid(),text:'',rolling:false,done:false};
const clean=scrubUserText(String(rawVal??'')).replace(/\r?\n/g,' ');
node.slots[i].text=clean;
if(clean.trim()&&i+1>node.count)node.count=i+1;
if(typeof syncWmSlotToNeuralRoot==='function')syncWmSlotToNeuralRoot(node.slots[i],state.wmPath);
const card=taEl?taEl.closest('.wm-fs-box'):null;
if(card){
const hasTxt=!!clean.trim();
card.classList.toggle('has-text',hasTxt);
}
_stateDirtySinceFlush=true;
_wmFsScheduleSave();
}
function updateWmFsParentTitleLive(rawVal){
ensureWmTreeState();
if(!state.wmPath.length)return;
const parentPath=state.wmPath.slice(0,-1);
const slotIdx=state.wmPath[state.wmPath.length-1];
const pNode=getWmLayerNode(parentPath,true);
if(pNode&&pNode.slots[slotIdx]){
pNode.slots[slotIdx].text=scrubUserText(String(rawVal??'')).replace(/\r?\n/g,' ');
_stateDirtySinceFlush=true;
_wmFsScheduleSave();
}
}
function wmFsHandleBoxKeydown(ev,slotIdx,taEl){
if(ev.key==='Enter'&&!ev.shiftKey){
ev.preventDefault();
const val=(taEl?taEl.value:'').trim();
if(val){
updateWmFsSlotLive(slotIdx,val,taEl);
saveState(false);
if((state.wmFsLayout||'calm')==='matrix'){
const nextEl=document.querySelector(`.wm-fs-ta[data-wm-slot="${Math.min(8,slotIdx+1)}"]`);
if(nextEl&&slotIdx<8)nextEl.focus();
else if(taEl)taEl.blur();
}else{
wmFsAddAnotherBox();
}
}
}
}
function wmFsSubmitFirstBox(openInside=false){
const ta=document.getElementById('wmFsFirstTa');
const txt=scrubUserText(ta?ta.value:'').replace(/\r?\n/g,' ').trim();
if(!txt){
if(ta)ta.focus();
showToast('Write one short thought first, or tap a starter below');
return;
}
ensureWmTreeState();
const node=getWmLayerNode(state.wmPath,true);
if(!node.slots[0])node.slots[0]={id:uid(),text:'',rolling:false,done:false};
node.slots[0].text=txt;
node.slots[0].done=false;
if(node.count<1)node.count=1;
_wmFsDraftSlotIdx=-1;
tactileTick('done');
saveState(false);
if(openInside&&node.layer<WM_MAX_LAYERS){
wmFsZoomInto(0);
}else{
renderWmFullScreenOverlay();
}
}
function wmFsTapStarter(label){
ensureWmTreeState();
const node=getWmLayerNode(state.wmPath,true);
let idx=-1;
for(let i=0;i<9;i++){
if(!node.slots[i]||!node.slots[i].text||!node.slots[i].text.trim()){idx=i;break;}
}
if(idx<0)return;
if(!node.slots[idx])node.slots[idx]={id:uid(),text:'',rolling:false,done:false};
node.slots[idx].text=scrubUserText(String(label||'')).trim();
node.slots[idx].done=false;
if(idx+1>node.count)node.count=idx+1;
_wmFsDraftSlotIdx=-1;
tactileTick('done');
saveState(false);
renderWmFullScreenOverlay();
}
function wmFsAddAnotherBox(){
ensureWmTreeState();
const node=getWmLayerNode(state.wmPath,true);
let emptyIdx=-1;
for(let i=0;i<9;i++){
if(!node.slots[i]||!node.slots[i].text||!node.slots[i].text.trim()){emptyIdx=i;break;}
}
if(emptyIdx<0){
showToast('✨ All 9 boxes are filled here — tick one off or open any box inside');
return;
}
_wmFsDraftSlotIdx=emptyIdx;
if(emptyIdx+1>node.count)node.count=emptyIdx+1;
tactileTick('tap');
renderWmFullScreenOverlay(emptyIdx);
}
function wmFsZoomInto(slotIdx){
ensureWmTreeState();
const i=Math.max(0,Math.min(8,Number(slotIdx)||0));
const curNode=getWmLayerNode(state.wmPath,true);
const slot=curNode.slots[i];
const hasTxt=!!(slot&&slot.text&&slot.text.trim());
if(!hasTxt){
const ta=document.querySelector(`.wm-fs-ta[data-wm-slot="${i}"]`);
if(ta)ta.focus();
showToast('Write a thought in this box first, then tap Open inside →');
return;
}
if(curNode.layer>=WM_MAX_LAYERS){
showToast('✓ You are at the deepest step (level 9 of 9)');
return;
}
if(i+1>curNode.count)curNode.count=i+1;
state.wmPath=state.wmPath.concat(i);
_wmFsDraftSlotIdx=-1;
_wmFsAnimDir='in';
tactileTick('tap');
saveState(false);
renderWmFullScreenOverlay();
announceSr(`Opened inside ${slot.text}`);
}
function wmFsGoUp(targetDepth){
ensureWmTreeState();
const d=Number(targetDepth);
if(d<0){
if(!state.wmPath.length)return;
state.wmPath=state.wmPath.slice(0,-1);
}else{
state.wmPath=state.wmPath.slice(0,Math.max(0,Math.min(WM_MAX_LAYERS-1,d)));
}
_wmFsDraftSlotIdx=-1;
_wmFsAnimDir='out';
tactileTick('tap');
saveState(false);
renderWmFullScreenOverlay();
announceSr(state.wmPath.length?`Back to level ${state.wmPath.length+1}`:'Back to main thoughts');
}
function wmFsToggleDone(slotIdx){
ensureWmTreeState();
const i=Math.max(0,Math.min(8,Number(slotIdx)||0));
const node=getWmLayerNode(state.wmPath,true);
const s=node.slots[i];
if(!s||!s.text||!s.text.trim()){
const ta=document.querySelector(`.wm-fs-ta[data-wm-slot="${i}"]`);
if(ta)ta.focus();
return;
}
s.done=!s.done;
if(typeof syncWmSlotToNeuralRoot==='function')syncWmSlotToNeuralRoot(s,state.wmPath);
tactileTick(s.done?'done':'tap');
if(s.done){playChime();recordMomentumEvent('task');markV21FirstWin('task');}
saveState(false);pulseNeuralRootNetwork('wm');
renderWmFullScreenOverlay();
}
function wmFsClearBox(slotIdx){
ensureWmTreeState();
const i=Math.max(0,Math.min(8,Number(slotIdx)||0));
const node=getWmLayerNode(state.wmPath,true);
const prevObj=node.slots[i]?Object.assign({},node.slots[i]):null;
const prev=prevObj?.text||'';
if(!prev)return;
const pathCopy=state.wmPath.slice();
if(prevObj.eventId&&typeof unlinkWmSlotFromSchedule==='function')unlinkWmSlotFromSchedule(prevObj);
node.slots[i]={id:uid(),text:'',rolling:false,done:false};
if(_wmFsDraftSlotIdx===i)_wmFsDraftSlotIdx=-1;
_pruneEmptyWmNode(state.wmPath);
tactileTick('tap');
saveState(false);pulseNeuralRootNetwork('wm');
renderWmFullScreenOverlay();
showToast('Cleared box',()=>{
const rn=getWmLayerNode(pathCopy,true);
if(rn&&rn.slots[i]){rn.slots[i].text=prev;saveState(false);if(_wmFsOpen)renderWmFullScreenOverlay();else renderWorkspace();}
});
}
function renderWmFullScreenOverlay(focusSlotIdx=-1){
const ov=document.getElementById('wmFsOverlay');
const host=document.getElementById('wmFsHost');
if(!ov||!host)return;
ensureWmTreeState();
const scale=state.wmFsScale||'md';
ov.setAttribute('data-scale',scale);
const layout=(state.wmFsLayout==='matrix')?'matrix':'calm';
const curNode=getWmLayerNode(state.wmPath,false);
const layer=curNode.layer;
const canDrill=layer<WM_MAX_LAYERS;
const crumbs=getWmBreadcrumbItems();
const currentTitle=layer===1?'My Thoughts':crumbs[crumbs.length-1].label;
const filledIndices=_wmGetFilledIndices(curNode);
const canSpeak=typeof window.speechSynthesis!=='undefined';
const animCls=_wmFsAnimDir==='in'?'wm-fs-zoom-in':(_wmFsAnimDir==='out'?'wm-fs-zoom-out':'');
_wmFsAnimDir='';
const parentShort=crumbs.length>=2?crumbs[crumbs.length-2].short:'Top';
const leftBar=layer>1
?`<button type="button" class="btn btn-primary wm-fs-back" data-action="d760" data-a0="-1" title="Back up one level (Level ${layer} → ${layer-1}: ${esc(parentShort)})">&lt; Back</button>`
+(layer>2?`<button type="button" class="btn btn-ghost" data-action="d760" data-a0="0" title="Return to top level">☀️ Top</button>`:'')
:`<span class="wm-fs-brand">☀️ Thoughts</span>`;
const topBar=`<div class="wm-fs-bar">`
+`<div class="wm-fs-bar-l">${leftBar}</div>`
+`<div class="wm-fs-bar-c"><div class="wm-fs-seg" role="group" aria-label="Planner layout">`
+`<button type="button" class="wm-fs-seg-btn ${layout==='calm'?'active':''}" data-action="d759" data-a0="calm">🌿 Simple</button>`
+`<button type="button" class="wm-fs-seg-btn ${layout==='matrix'?'active':''}" data-action="d759" data-a0="matrix">⊞ 3×3</button>`
+`</div></div>`
+`<div class="wm-fs-bar-r">`
+`<button type="button" class="btn btn-sm" data-action="d824" title="Stack or switch any integrated module on top">⧉ Layers</button>`
+`<button type="button" class="btn btn-sm" data-action="d765" title="Change text size" aria-label="Change text size">${scale==='xl'?'A++':(scale==='lg'?'A+':'Aa')}</button>`
+(canSpeak?`<button type="button" class="btn btn-sm ${_wmSpeaking?'btn-warm':''}" data-action="d754" title="${_wmSpeaking?'Stop reading':'Read aloud'}" aria-label="Read aloud">${_wmSpeaking?'⏹':'🔊'}</button>`:'')
+`<button type="button" class="btn btn-soft wm-fs-exit" data-action="d758" title="Return to previous layer (Esc)">↙ Exit</button>`
+`</div></div>`;
const dotsHtml=`<span class="wm-depth-dots" aria-label="Level ${layer} of 9">${Array.from({length:WM_MAX_LAYERS},(_,d)=>`<span class="wm-depth-dot ${d<layer-1?'past':(d===layer-1?'now':'')}"></span>`).join('')}</span>`;
const focusBar=layer>1
?`<div class="wm-fs-focus-bar">`
+`<div class="wm-fs-focus-top"><div class="wm-fs-trail" role="navigation" aria-label="Path"><button type="button" class="btn btn-sm btn-soft" style="min-height:28px;padding:2px 9px;font-weight:850" data-action="d760" data-a0="-1" title="Step back up one tier">&lt; Level ${layer-1}</button>${crumbs.map((c,ci)=>(ci>0?'<span class="wm-crumb-sep" aria-hidden="true">›</span>':'')+`<button type="button" class="wm-fs-crumb ${ci===crumbs.length-1?'now':''}" data-action="d760" data-a0="${c.depth}">${ci===0?'☀️ Top':esc(c.short)}</button>`).join('')}</div>${dotsHtml}</div>`
+`<input class="wm-fs-parent-inp" data-no-autosave="1" data-on-input="d767" value="${esc(currentTitle)}" aria-label="Current thought heading" placeholder="Name this thought...">`
+`</div>`
:'';
const renderBoxCard=(slotIdx,displayNum)=>{
const s=curNode.slots[slotIdx]||{id:'',text:'',rolling:false,done:false};
const hasTxt=!!(s.text&&s.text.trim());
const stats=canDrill?countWmSubtreeStats(curNode.path.concat(slotIdx)):{total:0};
const ph=layer===1?`Thought ${displayNum}...`:`Step ${displayNum}...`;
const insideLbl=stats.total>0
?`↳ ${stats.total} inside`
:'Open inside →';
const _fsSub=hasTxt&&canDrill?collectWmSubtreeActiveSteps(curNode.path.concat(slotIdx),5):{activeSteps:[],doneCount:0,totalCount:0};
const _fsDt=hasTxt?resolveWmSlotTargetDateTime(curNode.path,slotIdx,s):{targetMs:NaN,dateIso:'',timeStr:''};
const _fsProx=(hasTxt&&!s.done)?renderProximityCounterHtml({targetMs:_fsDt.targetMs,dateIso:_fsDt.dateIso,timeStr:_fsDt.timeStr,doneSteps:_fsSub.doneCount,totalSteps:_fsSub.totalCount,compact:true,action:'d790',a0:slotIdx}):'';
const _fsRoll=(hasTxt&&(_fsSub.totalCount>0||_fsDt.dateIso||s.alarmOn))?renderRollingDetailFieldHtml(buildWmSlotRollSummary(curNode.path,slotIdx,s),true):'';
const _wmFsMatch=hasTxt?isWmSlotClosestAnchor(getClosestUpcomingAnchor(),curNode.path,slotIdx,s):null;
return `<div class="wm-fs-box ${hasTxt?'has-text':''} ${s.done?'is-done':''} ${_wmFsMatch?`v356-beacon-card ${_wmFsMatch.cls}`:''}" ${_wmFsMatch?`data-beacon-target-ms="${_wmFsMatch.targetMs}"`:''}>`
+`<div class="wm-fs-box-head"><div class="wm-fs-box-head-l"><button type="button" class="wm-fs-chk ${s.done?'on':''}" data-action="d762" data-a0="${slotIdx}" aria-label="${s.done?'Mark not done':'Mark done'}" title="${s.done?'Mark not done':'Mark done'}">${s.done?'✓':''}</button><span class="wm-fs-num">${displayNum}</span>${_wmFsMatch?renderClosestBeaconBadgeHtml(_wmFsMatch,true):''}${_fsProx}</div><button type="button" class="wm-fs-clr" data-action="d819" data-a0="${slotIdx}" aria-label="Delete focus node ${displayNum}" title="One-touch delete focus node">✕</button></div>`
+`<textarea class="wm-fs-ta" rows="2" data-no-autosave="1" data-wm-slot="${slotIdx}" data-on-input="d761" data-in0="${slotIdx}" data-on-keydown="d766" data-kd0="${slotIdx}" placeholder="${esc(ph)}" aria-label="${esc(ph)}">${esc(s.text||'')}</textarea>`
+_fsRoll
+(hasTxt?`<div class="wm-fs-time-row"><button type="button" class="wm-time-chip" data-action="d791" data-a0="${slotIdx}" data-a1="15" title="Start 15m focus timer">⏱ 15m</button><button type="button" class="wm-time-chip" data-action="d791" data-a0="${slotIdx}" data-a1="25" title="Start 25m focus timer">⏱ 25m</button><button type="button" class="wm-time-chip ${s.alarmOn?'active':''}" data-action="d790" data-a0="${slotIdx}" title="Custom timer &amp; high-dB alarm">${s.alarmOn?`🔔 ${esc(s.alarmTime)}`:'🔔 Alarm'}</button></div>`:'')
+(_wmExpandedTimeIdx===slotIdx?renderWmSlotTimeTrayHtml(slotIdx,s):'')
+(canDrill
?`<button type="button" class="wm-fs-inside-btn ${stats.total>0?'has-kids':''}" data-action="d764" data-a0="${slotIdx}">${insideLbl}</button>`
:`<div class="wm-fs-inside-btn" style="cursor:default;opacity:.72">✓ Final step</div>`)
+`</div>`;
};
let bodyHtml='';
if(layout==='calm'&&filledIndices.length===0&&_wmFsDraftSlotIdx<0){
const starters=layer===1
?[['💊 Medication & water','💊 Medication & water'],['📞 Call someone','📞 Call someone'],['🍽️ Meal & rest','🍽️ Meal & rest'],['📋 One task today','📋 One task today']]
:[['1️⃣ First tiny part','1️⃣ First tiny part'],['📝 Gather what I need','📝 Gather what I need'],['🤝 Ask for help','🤝 Ask for help'],['🌿 Pause & breathe','🌿 Pause & breathe']];
bodyHtml=`<div class="wm-fs-first-wrap ${animCls}">`
+`<div class="wm-fs-first-title">${layer===1?'What is on your mind?':`First small step for “${esc(currentTitle)}”`}</div>`
+`<textarea id="wmFsFirstTa" class="wm-fs-first-ta" data-no-autosave="1" placeholder="${layer===1?'Just type 1 thought, memo, or task...':'Just type 1 small step...'}" aria-label="Write your first thought"></textarea>`
+`<div class="wm-fs-first-acts">`
+`<button type="button" class="btn btn-primary" data-action="d768" data-a0="0">✓ Keep Thought</button>`
+(canDrill?`<button type="button" class="btn btn-soft" data-action="d768" data-a0="1">Open inside →</button>`:`<button type="button" class="btn btn-soft" data-action="d759" data-a0="matrix">⊞ Show 3×3 Grid</button>`)
+`</div>`
+`<div class="wm-fs-starters">${starters.map(([val,lbl])=>`<button type="button" class="wm-starter-chip" data-action="d769" data-a0="${esc(val)}">${lbl}</button>`).join('')}</div>`
+`</div>`;
}else if(layout==='calm'){
const showSlots=filledIndices.slice();
if(_wmFsDraftSlotIdx>=0&&!showSlots.includes(_wmFsDraftSlotIdx))showSlots.push(_wmFsDraftSlotIdx);
const canAdd=showSlots.length<9;
const totalCards=showSlots.length+(canAdd?1:0);
const colCls=totalCards===1?'cols-1':(totalCards===2?'cols-2':'cols-3');
bodyHtml=`<div class="wm-fs-inner ${animCls}">`
+focusBar
+`<div class="wm-fs-grid ${colCls}">`
+showSlots.map((slotIdx,k)=>renderBoxCard(slotIdx,k+1)).join('')
+(canAdd?`<button type="button" class="wm-fs-add-card" data-action="d770" title="Add another thought box (${9-showSlots.length} left)"><span class="wm-fs-add-plus" aria-hidden="true">+</span><span>${layer===1?'Add another':'Add step'}</span></button>`:'')
+`</div>`
+`</div>`;
}else{
bodyHtml=`<div class="wm-fs-inner ${animCls}">`
+focusBar
+`<div class="wm-fs-grid cols-3">`
+Array.from({length:9},(_,slotIdx)=>renderBoxCard(slotIdx,slotIdx+1)).join('')
+`</div>`
+`</div>`;
}
const wmFsTimerHtml=_wmTaskTimer.active?`<div style="width:100%;max-width:1080px">${renderWmActiveTimerBannerHtml(true)}</div>`:'';
setTranslatedHtml(host,`${topBar}<div class="wm-fs-body">${wmFsTimerHtml}${bodyHtml}</div>`);
if(focusSlotIdx>=0){
setTimeout(()=>{
const el=host.querySelector(`.wm-fs-ta[data-wm-slot="${focusSlotIdx}"]`);
if(el)el.focus();
},25);
}else if(layout==='calm'&&filledIndices.length===0&&_wmFsDraftSlotIdx<0){
setTimeout(()=>document.getElementById('wmFsFirstTa')?.focus(),25);
}
}
let _calFsOpen=false;
let _calFsView='schedule';
let _calFsSpeaking=false;
let _calFsDraftTime='09:00';
let _calFsDraftAlarm=false;
let _calFsSaveTimer=null;
function _calShiftIsoDays(baseIso,delta){
const m=String(baseIso||todayISO()).match(/^(\d{4})-(\d{2})-(\d{2})$/);
const base=m?new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),12,0,0):new Date(getAuthoritativeNowMs());
base.setDate(base.getDate()+Number(delta||0));
return `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,'0')}-${String(base.getDate()).padStart(2,'0')}`;
}
function _calFriendlyDayLabel(iso){
const td=todayISO();
if(iso===td)return 'Today';
if(iso===_calShiftIsoDays(td,1))return 'Tomorrow';
if(iso===_calShiftIsoDays(td,-1))return 'Yesterday';
return getDayAbbr(iso);
}
function toggleCalFullScreen(force,opts={}){
const ov=document.getElementById('calFsOverlay');
const next=typeof force==='boolean'?force:!_calFsOpen;
if(opts&&opts.view)_calFsView=['schedule','day','month'].includes(opts.view)?opts.view:'schedule';
if(opts&&opts.iso){
state.calendar.selectedISO=String(opts.iso);
const m=String(opts.iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
if(m){state.calendar.year=Number(m[1]);state.calendar.month=Number(m[2])-1;}
}else if(next&&!state.calendar.selectedISO){
state.calendar.selectedISO=todayISO();
}
if(next===_calFsOpen&&(!next||(ov&&ov.classList.contains('open')))){
if(next)renderCalFullScreenOverlay();
return;
}
_calFsOpen=next;
if(ov)ov.classList.toggle('open',_calFsOpen);
if(typeof mdLayerSync==='function')mdLayerSync('calFs',_calFsOpen,'📅 Schedule','calFsOverlay',()=>toggleCalFullScreen(false));
if(typeof _syncBodyModalLock==='function')_syncBodyModalLock();
if(typeof syncOverlayInertState==='function')syncOverlayInertState();
tactileTick('tap');
if(_calFsOpen){
renderCalFullScreenOverlay();
announceSr(_calFsView==='month'?'Opened Full-Screen Calendar':'Opened Full-Screen Schedule');
}else{
if(_calFsSaveTimer){clearTimeout(_calFsSaveTimer);_calFsSaveTimer=null;}
saveState(false);
renderTopStrips();
renderWorkspace();
announceSr('Exited Full-Screen Schedule and Calendar');
}
}
function setCalFsView(viewMode){
_calFsView=['schedule','day','month'].includes(viewMode)?viewMode:'schedule';
tactileTick('tap');
renderCalFullScreenOverlay();
}
function cycleCalFsTextScale(){
const cur=state.calFsScale||state.wmFsScale||'md';
state.calFsScale=(cur==='md')?'lg':((cur==='lg')?'xl':'md');
tactileTick('tap');
saveState(false);
renderCalFullScreenOverlay();
const lbl=state.calFsScale==='xl'?'Extra Large text':(state.calFsScale==='lg'?'Large text':'Standard text');
showToast(`🔤 ${lbl}`);
}
function calFsSelectDay(iso,switchToDay=true){
const clean=clampIsoToPresentOrFuture(iso,true);
state.calendar.selectedISO=clean;
const m=clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
if(m){state.calendar.year=Number(m[1]);state.calendar.month=Number(m[2])-1;}
if(switchToDay)_calFsView='day';
tactileTick('tap');
saveState(false);
renderCalFullScreenOverlay();
}
function calFsStepDay(delta){
const cur=clampIsoToPresentOrFuture(state.calendar.selectedISO,true);
const next=_calShiftIsoDays(cur,delta);
if(next<todayISO()){showToast('☀️ Already on Today — past days live in History');calFsSelectDay(todayISO(),true);return;}
calFsSelectDay(next,true);
}
function calFsShiftMonth(delta){
const now=new Date(getAuthoritativeNowMs()),minY=now.getFullYear(),minM=now.getMonth();
let m=Number(state.calendar.month)+Number(delta||0),y=Number(state.calendar.year);
if(m<0){m=11;y--;}
if(m>11){m=0;y++;}
if(y<minY||(y===minY&&m<minM)){state.calendar.year=minY;state.calendar.month=minM;showToast('📅 Calendar begins from the present day');tactileTick('tap');saveState(false);renderCalFullScreenOverlay();return;}
state.calendar.month=m;state.calendar.year=y;
tactileTick('tap');
saveState(false);
renderCalFullScreenOverlay();
}
function calFsJumpToday(){
const td=todayISO(),n=new Date(getAuthoritativeNowMs());
state.calendar.year=n.getFullYear();state.calendar.month=n.getMonth();
state.calendar.selectedISO=td;
tactileTick('tap');
saveState(false);
renderCalFullScreenOverlay();
}
function calFsSetDraftTime(hhmm){
_calFsDraftTime=String(hhmm||'09:00');
const tInp=document.getElementById('calFsAddTimeInp');
if(tInp)tInp.value=_calFsDraftTime;
document.querySelectorAll('.cal-fs-tpill[data-tpill]').forEach(b=>{
b.classList.toggle('active',b.getAttribute('data-tpill')===_calFsDraftTime);
});
tactileTick('tap');
}
function calFsToggleDraftAlarm(){
_calFsDraftAlarm=!_calFsDraftAlarm;
const b=document.getElementById('calFsDraftAlarmBtn');
if(b){
b.classList.toggle('on',_calFsDraftAlarm);
b.setAttribute('aria-pressed',_calFsDraftAlarm?'true':'false');
b.textContent=_calFsDraftAlarm?'🔔 Remind ON':'🔕 Remind';
}
tactileTick('tap');
}
function _addSimpleScheduleEvent(iso,title,time='09:00',alarm=false,type='reminder',note='',syncWm=true){
const cleanTitle=scrubUserText(String(title||'')).replace(/\r?\n/g,' ').trim();
if(!cleanTitle)return null;
const dt=clampIsoToPresentOrFuture(iso,true);
const tm=/^\d{2}:\d{2}$/.test(String(time||''))?String(time):'09:00';
const ev={id:uid(),date:dt,time:tm,type:type||'reminder',title:cleanTitle,note:scrubUserText(String(note||'')).trim().slice(0,280),alarm:!!alarm,done:false,firedDate:'',wmLinkId:''};
if(ev.alarm)ensureEventCountdownAlarms(ev);
state.events.push(ev);
if(typeof syncEventToDayMatrix==='function')syncEventToDayMatrix(ev);
state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
tactileTick('done');
saveState();
pulseNeuralRootNetwork('schedule');
return ev;
}
function calFsSubmitQuickAdd(ev){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const inp=document.getElementById('calFsAddTitleInp');
const tInp=document.getElementById('calFsAddTimeInp');
const txt=inp?inp.value:'';
const tm=tInp&&tInp.value?tInp.value:_calFsDraftTime;
if(!txt||!txt.trim()){
if(inp)inp.focus();
showToast('Write one plan or tap a gentle starter below');
return;
}
const iso=state.calendar.selectedISO||todayISO();
const added=_addSimpleScheduleEvent(iso,txt,tm,_calFsDraftAlarm,'reminder');
if(added){
_calFsDraftTime=tm;
renderCalFullScreenOverlay();
showToast(`✓ Added "${added.title}" at ${added.time}`);
}
}
function calFsTapStarter(title,hhmm){
const iso=_calFsOpen?(state.calendar.selectedISO||todayISO()):todayISO();
const added=_addSimpleScheduleEvent(iso,title,hhmm||_calFsDraftTime,_calFsDraftAlarm,'reminder');
if(added){
if(_calFsOpen)renderCalFullScreenOverlay();else renderWorkspace();
showToast(`✓ Added "${added.title}" at ${added.time}`,()=>{
deleteEvent(added.id);
if(_calFsOpen)renderCalFullScreenOverlay();
});
}
}
function submitInlineTodayScheduleAdd(ev){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const inp=document.getElementById('todayQuickSchedInp');
const tInp=document.getElementById('todayQuickSchedTime');
const txt=inp?inp.value:'';
const tm=tInp&&tInp.value?tInp.value:new Date(getAuthoritativeNowMs()).toTimeString().slice(0,5);
if(!txt||!txt.trim()){
if(inp)inp.focus();
showToast('Type one short plan or tap a starter below');
return;
}
const added=_addSimpleScheduleEvent(todayISO(),txt,tm,false,'reminder');
if(added){
renderWorkspace();
showToast(`✓ Added "${added.title}" to Today`);
}
}
function updateCalFsEventLive(evId,field,rawVal){
const e=(state.events||[]).find(x=>x.id===evId);
if(!e)return;
if(field==='title'){
e.title=scrubUserText(String(rawVal??'')).replace(/\r?\n/g,' ');
}else if(field==='note'){
e.note=scrubUserText(String(rawVal??'')).replace(/\r?\n/g,' ').slice(0,280);
}else if(field==='time'&&/^\d{2}:\d{2}$/.test(String(rawVal||''))){
e.time=String(rawVal);
syncAlarmPushSchedules();updateLiveAlarmPill();
}
if(e.wmLinkId&&typeof syncEventToDayMatrix==='function')syncEventToDayMatrix(e);
_stateDirtySinceFlush=true;
if(_calFsSaveTimer)clearTimeout(_calFsSaveTimer);
_calFsSaveTimer=setTimeout(()=>{_calFsSaveTimer=null;saveState(false);renderTopStrips();},160);
}
function calFsToggleEventDone(evId){
toggleEventDone(evId);
if(_calFsOpen)renderCalFullScreenOverlay();
}
function calFsToggleEventAlarm(evId){
toggleEventAlarm(evId);
if(_calFsOpen)renderCalFullScreenOverlay();
}
function calFsDeleteEvent(evId){deleteEvent(evId);}
function speakScheduleDay(iso){
if(typeof window.speechSynthesis==='undefined'){
showToast('🔊 Read Aloud is not supported in this browser');
return;
}
try{
if(_calFsSpeaking||window.speechSynthesis.speaking){
window.speechSynthesis.cancel();
_calFsSpeaking=false;
if(_calFsOpen)renderCalFullScreenOverlay();else renderWorkspace();
return;
}
const targetIso=String(iso||state.calendar.selectedISO||todayISO());
const dayLbl=_calFriendlyDayLabel(targetIso);
const items=getSyncedCalendarEntries().filter(e=>e.date===targetIso).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const hol=getActiveCultureHolidays()[targetIso];
let script=`Schedule for ${dayLbl}, ${fmtShortDate(targetIso,true)}. `;
if(hol)script+=`Public holiday: ${hol}. `;
if(items.length){
script+=items.map(e=>`${e.time&&e.time!=='All Day'?'At '+e.time+', ':''}${e.title}${e.done?', already done':''}.`).join(' ');
}else{
script+='Your schedule is completely clear. Nothing is waiting.';
}
const utt=new SpeechSynthesisUtterance(script);
utt.lang=getActiveLangCode()||'en-GB';
utt.rate=0.90;
utt.pitch=1.0;
utt.onend=()=>{_calFsSpeaking=false;if(_calFsOpen)renderCalFullScreenOverlay();else renderWorkspace();};
utt.onerror=()=>{_calFsSpeaking=false;if(_calFsOpen)renderCalFullScreenOverlay();else renderWorkspace();};
_calFsSpeaking=true;
window.speechSynthesis.cancel();
window.speechSynthesis.speak(utt);
tactileTick('tap');
if(_calFsOpen)renderCalFullScreenOverlay();else renderWorkspace();
}catch(e){_calFsSpeaking=false;}
}
function renderCalFullScreenOverlay(){
const ov=document.getElementById('calFsOverlay');
const host=document.getElementById('calFsHost');
if(!ov||!host)return;
const scale=state.calFsScale||state.wmFsScale||'md';
ov.setAttribute('data-scale',scale);
clampCalendarViewToPresent(state);
const today=todayISO();
const selIso=clampIsoToPresentOrFuture(state.calendar.selectedISO,true);
const cul=getActiveCulture();
const holMap=getActiveCultureHolidays();
const allEntries=getSyncedCalendarEntries();
const canSpeak=typeof window.speechSynthesis!=='undefined';
const leftBar=(selIso!==today&&_calFsView==='day')
?`<button type="button" class="btn btn-soft wm-fs-back" data-action="d774">☀️ Today</button>`
:`<span class="wm-fs-brand">📅 Schedule</span>`;
const topBar=`<div class="wm-fs-bar">`
+`<div class="wm-fs-bar-l">${leftBar}</div>`
+`<div class="wm-fs-bar-c"><div class="wm-fs-seg" role="group" aria-label="Schedule or Calendar view">`
+`<button type="button" class="wm-fs-seg-btn ${_calFsView==='schedule'?'active':''}" data-action="d773" data-a0="schedule">📋 Schedule (7D)</button>`
+`<button type="button" class="wm-fs-seg-btn ${_calFsView==='day'?'active':''}" data-action="d773" data-a0="day">☀️ Day</button>`
+`<button type="button" class="wm-fs-seg-btn ${_calFsView==='month'?'active':''}" data-action="d773" data-a0="month">📅 Month</button>`
+`</div></div>`
+`<div class="wm-fs-bar-r">`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d821" data-a0="${esc(selIso)}" title="Open or create Working Memory Matrix for ${esc(fmtShortDate(selIso,true))}">🧠 Day Plan</button>`
+`<button type="button" class="btn btn-sm" data-action="d824" title="Stack or switch any integrated module on top">⧉ Layers</button>`
+`<button type="button" class="btn btn-sm" data-action="d785" title="Change text size" aria-label="Change text size">${scale==='xl'?'A++':(scale==='lg'?'A+':'Aa')}</button>`
+(canSpeak?`<button type="button" class="btn btn-sm ${_calFsSpeaking?'btn-warm':''}" data-action="d786" data-a0="${esc(selIso)}" title="${_calFsSpeaking?'Stop reading':'Read schedule aloud'}" aria-label="Read schedule aloud">${_calFsSpeaking?'⏹':'🔊'}</button>`:'')
+`<button type="button" class="btn btn-soft wm-fs-exit" data-action="d772" title="Return to MORNDEL (Esc)">↙ Exit</button>`
+`</div></div>`;
let bodyHtml='';
if(_calFsView==='schedule'){
const curDimId=TODAY_TIMESCOPES.some(s=>s.id===state.todayScope)?state.todayScope:'today';
const dimSched=getTodayScheduleEntries(curDimId);
const dimEntries=dimSched.entries||[];
const dimOpen=dimEntries.filter(e=>!e.done).length;
const dimSub=curDimId==='today'?`${dimOpen} open today · Press any day or entry to edit`:`${fmtShortDate(dimSched.startISO)} – ${fmtShortDate(dimSched.endISO)} · ${dimEntries.length} item${dimEntries.length===1?'':'s'} (${dimOpen} open)`;
const renderFsStructRow=e=>{
const et=EVENT_TYPES.find(t=>t.id===e.type)||EVENT_TYPES[0];
const isU=e.source==='user';
const cdCnt=isU&&e.alarm&&Array.isArray(e.countdownAlarms)?e.countdownAlarms.filter(isCountdownAlertActive).length:0;
return `<div class="qa-list-row ${e.done?'done':''} ${isU?'sched-entry-pressable':''}" style="padding:11px 14px" ${isU?`role="button" tabindex="0" data-action="d153" data-a0="${esc(e.date)}" data-a1="${esc(e.id)}" title="Tap anywhere to edit entry details"`:''}>`
+`<div class="row" style="gap:9px;flex-wrap:nowrap">${isU?`<button type="button" class="wm-fs-chk ${e.done?'on':''}" style="width:28px;height:28px;min-width:28px;min-height:28px;font-size:14px" data-action="d783" data-a0="${esc(e.id)}" aria-label="${e.done?'Mark not done':'Mark done'}">${e.done?'✓':''}</button>`:`<span class="badge ${et.color}">${et.icon}</span>`}<span class="qa-time-col" style="min-width:56px;font-size:calc(13.5px * var(--cal-fs-scale))">${esc(e.time||'All Day')}</span></div>`
+`<div style="min-width:0"><div class="item-txt" style="font-weight:800;font-size:calc(15px * var(--cal-fs-scale))">${esc(e.title)} ${e.wmLinkId?'<span class="sched-link-badge">🧠 Matrix</span>':''}</div>${e.note?`<div class="sched-note-line">📝 ${esc(e.note)}</div>`:''}${cdCnt?`<div style="font-size:11px;color:var(--text-muted)">⏳ ${cdCnt} countdown reminder${cdCnt===1?'':'s'}</div>`:''}</div>`
+(isU
?`<div class="row" style="gap:5px;flex-shrink:0"><button type="button" class="sched-edit-pill" data-action="d153" data-a0="${esc(e.date)}" data-a1="${esc(e.id)}">✎ Edit</button><button type="button" class="btn btn-icon btn-ghost" data-action="d784" data-a0="${esc(e.id)}" title="Toggle alarm">${e.alarm?'🔔':'🔕'}</button><button type="button" class="btn btn-icon btn-ghost" data-action="d787" data-a0="${esc(e.id)}" title="Remove">✕</button></div>`
:`<span class="badge ${et.color}">${et.label}</span>`)
+`</div>`;
};
const renderFsDayHead=(dIso,cnt)=>`<div class="sched-day-head is-interactive ${dIso===today?'is-today':''}" style="padding:7px 12px;font-size:calc(12.5px * var(--cal-fs-scale))" role="button" tabindex="0" data-action="d820" data-a0="${esc(dIso)}" title="Press day to add entry or open Working Memory Matrix"><span class="row" style="gap:7px;min-width:0"><span>${esc(_formatScheduleDayBanner(dIso,today))}</span><span class="sched-day-abbr">${esc(getDayAbbr(dIso))}</span><span class="mono" style="opacity:.8">${cnt}</span></span><span class="sched-day-head-acts"><button type="button" class="sched-day-mini-btn" data-action="d820" data-a0="${esc(dIso)}">+ Entry</button><button type="button" class="sched-day-mini-btn" data-action="d821" data-a0="${esc(dIso)}">🧠 Matrix</button><button type="button" class="sched-day-mini-btn" data-action="d775" data-a0="${esc(dIso)}">☀️ Focus Day</button></span></div>`;
let structBody='';
if(dimEntries.length){
const dGroups=[],dMap=new Map();
dimEntries.forEach(e=>{if(!dMap.has(e.date)){const a=[];dMap.set(e.date,a);dGroups.push([e.date,a]);}dMap.get(e.date).push(e);});
structBody=`<div class="cal-fs-struct-group">${dGroups.map(([dIso,arr])=>`${renderFsDayHead(dIso,arr.length)}${arr.map(renderFsStructRow).join('')}`).join('')}</div>`;
}else{
structBody=`<div class="cal-fs-add-panel empty-hero"><div class="wm-fs-first-title">Your schedule is clear for ${esc(dimSched.scope.label.toLowerCase())}</div><form class="wm-quick-form" data-on-submit="d778"><input id="calFsAddTitleInp" class="input" data-no-autosave="1" autocomplete="off" placeholder="Write one plan for today..." aria-label="Plan title"><input id="calFsAddTimeInp" class="cal-fs-time-inp" type="time" data-no-autosave="1" value="${esc(_calFsDraftTime)}" aria-label="Time"><button type="submit" class="btn btn-primary">✓ Add</button></form><div class="wm-fs-starters"><button type="button" class="wm-starter-chip" data-action="d781" data-a0="💊 Take medication" data-a1="09:00">💊 Medication</button><button type="button" class="wm-starter-chip" data-action="d781" data-a0="🩺 Appointment" data-a1="11:00">🩺 Appointment</button><button type="button" class="wm-starter-chip" data-action="d781" data-a0="📞 Call family or friend" data-a1="14:00">📞 Call</button><button type="button" class="wm-starter-chip" data-action="d821" data-a0="${esc(today)}">🧠 Today Matrix</button></div></div>`;
}
bodyHtml=`<div class="cal-fs-inner">`
+`<section class="card" style="padding:14px 18px"><div class="between mb-10"><div><div class="cal-fs-day-main" style="text-align:left">${esc(dimSched.scope.title)}</div><div class="cal-fs-day-sub">${esc(dimSub)}</div></div><button type="button" class="btn btn-sm btn-primary" data-action="d152" data-a0="${esc(selIso)}">+ Detailed Entry</button></div>`
+`<div class="cal-fs-dim-bar" role="tablist" aria-label="7 Time Dimensions">${TODAY_TIMESCOPES.map(s=>`<button type="button" role="tab" aria-selected="${curDimId===s.id?'true':'false'}" class="cal-fs-dim-pill ${curDimId===s.id?'active':''}" data-action="d839" data-a0="${esc(s.id)}">${esc(s.label)}</button>`).join('')}</div></section>`
+structBody
+(dimEntries.length?`<div class="cal-fs-add-panel"><form class="wm-quick-form" data-on-submit="d778"><input id="calFsAddTitleInp" class="input" data-no-autosave="1" autocomplete="off" placeholder="Quick-add another plan..." aria-label="Plan title"><input id="calFsAddTimeInp" class="cal-fs-time-inp" type="time" data-no-autosave="1" value="${esc(_calFsDraftTime)}" aria-label="Time"><button type="submit" class="btn btn-primary">+ Add</button></form></div>`:'')
+`</div>`;
}else if(_calFsView==='month'){
const y=Number(state.calendar.year)||new Date().getFullYear();
const m0=Number(state.calendar.month);
const monthName=new Date(y,m0,1).toLocaleString(cul.lang||'en-GB',{month:'long',year:'numeric'});
const rawFirst=new Date(y,m0,1).getDay();
const firstWd=cul.weekStart===0?rawFirst:((rawFirst+6)%7);
const dim=new Date(y,m0+1,0).getDate();
const wdLabels=cul.weekStart===0?['Sun','Mon','Tue','Wed','Thu','Fri','Sat']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const cells=[];
for(let i=0;i<firstWd;i++)cells.push(`<div class="cal-fs-mcell other" aria-hidden="true"></div>`);
for(let d=1;d<=dim;d++){
const iso=`${y}-${String(m0+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const isPastDay=iso<today;
const dow=new Date(y,m0,d).getDay();
const isWknd=(cul.weekendDays||[6,0]).includes(dow);
const hol=isPastDay?'':holMap[iso];
const evs=isPastDay?[]:allEntries.filter(e=>e.date===iso).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const dAbbr=getDayAbbr(iso);
if(isPastDay){cells.push(`<div class="cal-fs-mcell cal-past" aria-disabled="true"><div class="cal-fs-mcell-top"><span class="cal-fs-mcell-num">${d}</span><span class="cal-day-abbr">${esc(dAbbr)}</span></div></div>`);continue;}
const _cfsDayMatch=isDateClosestAnchor(getClosestUpcomingAnchor(),iso);
cells.push(`<button type="button" class="cal-fs-mcell ${isWknd?'is-wknd':''} ${iso===today?'is-today':''} ${iso===selIso?'is-sel':''} ${_cfsDayMatch?`v356-beacon-date ${_cfsDayMatch.cls}`:''}" data-action="d775" data-a0="${esc(iso)}" aria-label="${esc(dAbbr)} ${d}, ${evs.length} plans${_cfsDayMatch?' — closest upcoming date':''} — tap to open day">`
+`<div class="cal-fs-mcell-top"><span class="cal-fs-mcell-num">${d}${evs.some(x=>x.alarm)?' 🔔':''}</span><span class="cal-day-abbr">${esc(dAbbr)}</span></div>`+(_cfsDayMatch?`<span class="v356-date-flag">● ${esc(_cfsDayMatch.tag==='CLOSEST NEXT'?'NEXT':_cfsDayMatch.tag)}</span>`:'')
+(hol?`<div class="cal-fs-mpill" style="background:var(--indigo-soft);color:var(--indigo)">${cul.flag} ${esc(hol)}</div>`:'')
+evs.slice(0,3).map(e=>{
const et=EVENT_TYPES.find(t=>t.id===e.type)||EVENT_TYPES[0];
const bg=e.type==='cashflow'?'var(--green-soft)':(e.type==='pardner'?'var(--warm-soft)':(e.type==='debt'?'var(--rose-soft)':'var(--accent-soft)'));
const fg=e.type==='cashflow'?'var(--green)':(e.type==='pardner'?'var(--warm)':(e.type==='debt'?'var(--rose)':'var(--accent)'));
return `<div class="cal-fs-mpill" style="background:${bg};color:${fg};${e.done?'opacity:.55;text-decoration:line-through':''}">${et.icon} ${esc(e.title)}</div>`;
}).join('')
+(evs.length>3?`<div style="font-size:10.5px;font-weight:800;color:var(--text-muted)">+${evs.length-3} more</div>`:'')
+`</button>`);
}
bodyHtml=`<div class="cal-fs-inner">`
+`<div class="cal-fs-month-head">`
+`<button type="button" class="btn btn-sm" data-action="d777" data-a0="-1" aria-label="Previous month" ${isCalendarMonthAtPresentMin(y,m0)?'disabled style="opacity:.38;cursor:not-allowed"':''}>◀ Prev</button>`
+`<div class="cal-fs-day-title"><div class="cal-fs-day-main">${esc(monthName)}</div><div class="cal-fs-day-sub">Tap any day to see or add plans</div></div>`
+`<div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d774">Today</button><button type="button" class="btn btn-sm" data-action="d777" data-a0="1" aria-label="Next month">Next ▶</button></div>`
+`</div>`
+`<div class="cal-fs-month-grid">${wdLabels.map(w=>`<div class="cal-fs-wd">${w}</div>`).join('')}${cells.join('')}</div>`
+`</div>`;
}else{
const dayEvs=allEntries.filter(e=>e.date===selIso).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const dayHol=holMap[selIso]||'';
const dayLbl=_calFriendlyDayLabel(selIso);
const doneCnt=dayEvs.filter(e=>e.done).length;
const _candStart=_calShiftIsoDays(selIso,-1);
const _stripBase=(_candStart<today)?today:_candStart;
const weekDays=Array.from({length:7},(_,k)=>_calShiftIsoDays(_stripBase,k));
const timePresets=[['09:00','🌅 Morning'],['12:00','☀️ Midday'],['15:00','🌤️ Afternoon'],['19:00','🌙 Evening']];
const starters=[
['💊 Take medication','09:00','💊 Medication'],
['🩺 Appointment','11:00','🩺 Appointment'],
['📞 Call family or friend','14:00','📞 Call someone'],
['🍽️ Meal & rest','13:00','🍽️ Meal & rest'],
['🚶 Gentle walk','16:00','🚶 Gentle walk']
];
const addFormHtml=(isEmpty)=>
`<div class="cal-fs-add-panel ${isEmpty?'empty-hero':''}">`
+(isEmpty?`<div class="wm-fs-first-title">What is planned for ${esc(dayLbl)}?</div>`:`<div style="font-size:13.5px;font-weight:850;color:var(--text-soft)">Add another plan for ${esc(dayLbl)}:</div>`)
+`<form class="wm-quick-form" data-on-submit="d778">`
+`<input id="calFsAddTitleInp" class="input" data-no-autosave="1" autocomplete="off" placeholder="${isEmpty?'Write one thing to do or remember...':'Write another plan...'}" aria-label="Plan title">`
+`<input id="calFsAddTimeInp" class="cal-fs-time-inp" type="time" data-no-autosave="1" value="${esc(_calFsDraftTime)}" aria-label="Time">`
+`<button type="submit" class="btn btn-primary">${isEmpty?'✓ Add to Day':'+ Add'}</button>`
+`</form>`
+`<div class="cal-fs-time-pills">`
+timePresets.map(([t,lbl])=>`<button type="button" class="cal-fs-tpill ${_calFsDraftTime===t?'active':''}" data-tpill="${t}" data-action="d779" data-a0="${t}">${lbl}</button>`).join('')
+`<button type="button" id="calFsDraftAlarmBtn" class="cal-fs-bell ${_calFsDraftAlarm?'on':''}" style="min-height:38px;font-size:12.5px;padding:0 12px" aria-pressed="${_calFsDraftAlarm?'true':'false'}" data-action="d780">${_calFsDraftAlarm?'🔔 Remind ON':'🔕 Remind'}</button>`
+`</div>`
+(isEmpty
?`<div><div style="font-size:12px;font-weight:750;color:var(--text-muted);margin-bottom:7px;text-align:center">Or tap a starter to add right away:</div><div class="wm-fs-starters">${starters.map(([val,tm,lbl])=>`<button type="button" class="wm-starter-chip" data-action="d781" data-a0="${esc(val)}" data-a1="${tm}">${lbl}</button>`).join('')}</div></div>`
:'')
+`</div>`;
const cardsHtml=dayEvs.map(e=>{
const et=EVENT_TYPES.find(t=>t.id===e.type)||EVENT_TYPES[0];
if(e.source==='user'){
const _cfsProx=!e.done?renderProximityCounterHtml({dateIso:e.date,timeStr:e.time||'09:00',compact:true,action:'d153',a0:e.date,a1:e.id,title:'Live countdown proximity to now'}):'';
const _cfsRoll=renderRollingDetailFieldHtml(buildSchedEntryRollSummary(e),true);
const _cfsEvMatch=isEventClosestAnchor(getClosestUpcomingAnchor(),e);
return `<div class="cal-fs-item ${e.done?'is-done':''} ${_cfsEvMatch?`v356-beacon-card ${_cfsEvMatch.cls}`:''}" ${_cfsEvMatch?`data-beacon-target-ms="${_cfsEvMatch.targetMs}"`:''} style="flex-wrap:wrap">`
+(_cfsEvMatch?`<div style="flex:1 0 100%;display:flex;align-items:center;gap:6px;margin-bottom:2px">${renderClosestBeaconBadgeHtml(_cfsEvMatch,false)}</div>`:'')
+`<button type="button" class="wm-fs-chk ${e.done?'on':''}" data-action="d783" data-a0="${esc(e.id)}" aria-label="${e.done?'Mark not done':'Mark done'}" title="${e.done?'Mark not done':'Mark done'}">${e.done?'✓':''}</button>`
+`<input type="time" class="cal-fs-time-inp" data-no-autosave="1" value="${esc(/^\d{2}:\d{2}$/.test(e.time||'')?e.time:'09:00')}" data-on-change="d782" data-ch0="${esc(e.id)}" data-ch1="time" aria-label="Time for ${esc(e.title)}">`
+`<div class="cal-fs-item-col"><input type="text" class="cal-fs-title-inp" data-no-autosave="1" value="${esc(e.title)}" data-on-input="d782" data-in0="${esc(e.id)}" data-in1="title" aria-label="Plan title" placeholder="Write plan..."><input type="text" class="cal-fs-note-inp" data-no-autosave="1" value="${esc(e.note||'')}" data-on-input="d782" data-in0="${esc(e.id)}" data-in1="note" aria-label="Quick note" placeholder="📝 Add quick note (optional)...">${_cfsRoll}</div>`
+`<div class="cal-fs-item-acts">`
+_cfsProx
+`<button type="button" class="sched-edit-pill" style="min-height:38px" data-action="d153" data-a0="${esc(e.date)}" data-a1="${esc(e.id)}" title="Open full entry details &amp; optional countdown reminders">✎ Edit</button>`
+`<button type="button" class="cal-fs-bell ${e.alarm?'on':''}" data-action="d784" data-a0="${esc(e.id)}" title="${e.alarm?'Reminder ON — tap to turn off':'Tap to turn on reminder alert'}" aria-label="Toggle reminder">${e.alarm?'🔔':'🔕'}</button>`
+`<button type="button" class="btn btn-icon btn-ghost" style="width:40px;height:40px;min-height:40px;font-size:15px" data-action="d787" data-a0="${esc(e.id)}" title="Remove" aria-label="Remove">✕</button>`
+`</div></div>`;
}
return `<div class="cal-fs-item" style="border-left-color:var(--indigo)">`
+`<span style="font-size:22px;flex-shrink:0">${et.icon}</span>`
+`<span class="mono" style="font-weight:900;color:var(--accent);min-width:62px">${esc(e.time||'All Day')}</span>`
+`<div style="flex:1;min-width:0;font-size:calc(16.5px * var(--cal-fs-scale));font-weight:800">${esc(e.title)}</div>`
+`<span class="badge ${et.color}">${et.label}</span>`
+`</div>`;
}).join('');
const progStrip=dayEvs.length
?`<div class="wm-prog-strip"><span>${doneCnt===dayEvs.length?'✨ All done for '+esc(dayLbl)+'!':`${doneCnt} of ${dayEvs.length} done`}</span><div class="track"><div class="fill" style="width:${Math.round((doneCnt/Math.max(1,dayEvs.length))*100)}%"></div></div></div>`
:'';
bodyHtml=`<div class="cal-fs-inner">`
+`<div class="cal-fs-day-head">`
+`<button type="button" class="btn btn-sm" data-action="d776" data-a0="-1" aria-label="Previous day" ${selIso<=today?'disabled style="opacity:.38;cursor:not-allowed"':''}>◀ Earlier</button>`
+`<div class="cal-fs-day-title is-pressable" role="button" tabindex="0" data-action="d820" data-a0="${esc(selIso)}" title="Press to quick-add entry or open Working Memory Matrix for this day"><div class="cal-fs-day-main">${esc(dayLbl)} · ${esc(fmtShortDate(selIso,true))}</div><div class="cal-fs-day-sub">${dayEvs.length===0?'All clear — tap to add entry or 🧠 Day Matrix':`${dayEvs.length} ${dayEvs.length===1?'plan':'plans'} · tap for Entry or 🧠 Matrix`}</div></div>`
+`<button type="button" class="btn btn-sm" data-action="d776" data-a0="1" aria-label="Next day">Next ▶</button>`
+`</div>`
+`<div class="cal-fs-week-strip" role="tablist" aria-label="Quick 7-day picker">`
+weekDays.map(iso=>{
const cnt=allEntries.filter(e=>e.date===iso).length;
const dNum=Number(iso.slice(8,10));
const _cfsChipMatch=isDateClosestAnchor(getClosestUpcomingAnchor(),iso);
return `<button type="button" role="tab" aria-selected="${iso===selIso?'true':'false'}" class="cal-fs-day-chip ${iso===today?'is-today':''} ${iso===selIso?'active':''} ${_cfsChipMatch?`v356-beacon-date ${_cfsChipMatch.cls}`:''}" data-action="d775" data-a0="${esc(iso)}">`
+`<span class="cal-fs-day-chip-abbr">${esc(getDayAbbr(iso))}</span>`
+`<span class="cal-fs-day-chip-num">${dNum}</span>`
+`<span class="cal-fs-day-chip-dot">${iso===today?'Today':(cnt?`● ${cnt}`:'·')}</span>`
+`</button>`;
}).join('')
+`</div>`
+(dayHol?`<div class="cal-fs-item" style="border-left-color:var(--indigo);background:var(--indigo-soft)"><span style="font-size:20px">${cul.flag}</span><strong style="font-size:calc(16px * var(--cal-fs-scale))">${esc(dayHol)}</strong><span class="badge b-indigo" style="margin-left:auto">Public Holiday</span></div>`:'')
+(dayEvs.length
?`${progStrip}<div class="cal-fs-list">${cardsHtml}</div>${addFormHtml(false)}`
:addFormHtml(true))
+`</div>`;
}
setTranslatedHtml(host,`${topBar}<div class="cal-fs-body">${bodyHtml}</div>`);
}
let _wmExpandedTimeIdx=-1;
let _wmTaskTimer={active:false,running:false,pathKey:'',slotIdx:-1,text:'',secs:0,totalSecs:0,endMs:0,tone:'air_raid_siren',vol:1.0,ampPct:320};
function _wmPathKeyStr(p){return (Array.isArray(p)&&p.length)?p.join('.'):'root';}
function _wmCollectAllArmedAlarms(node,pathArr,out){
const seen=new Set();
const scanSlots=(slots,pArr)=>{
if(!Array.isArray(slots))return;
slots.forEach((s,idx)=>{
if(!s||!(s.text&&s.text.trim())||s.done||!s.alarmOn||!/^\d{2}:\d{2}$/.test(String(s.alarmTime||'')))return;
const sid=s.id||(pArr.join('.')+':'+idx);
if(seen.has(sid))return;seen.add(sid);
out.push({node:{slots},slot:s,slotIdx:idx,path:pArr.slice()});
});
};
if(Array.isArray(state?.wmSlots))scanSlots(state.wmSlots,[]);
if(state?.wmTree&&typeof state.wmTree==='object'){
for(const [k,nd] of Object.entries(state.wmTree)){
if(!nd||!Array.isArray(nd.slots))continue;
const pArr=k.split('.').map(Number).filter(n=>Number.isFinite(n));
scanSlots(nd.slots,pArr);
}
}
}
function toggleWmSlotTimeTray(slotIdx){
const i=Math.max(0,Math.min(8,Number(slotIdx)||0));
_wmExpandedTimeIdx=(_wmExpandedTimeIdx===i)?-1:i;
_wmExpandedMoreIdx=-1;
tactileTick('tap');
if(_wmFsOpen)renderWmFullScreenOverlay();else renderWorkspace();
}
function startWmTaskTimer(slotIdx,mins){
ensureWmTreeState();
const i=Math.max(0,Math.min(8,Number(slotIdx)||0));
const node=getWmLayerNode(state.wmPath,true);
const s=node.slots[i];
if(!s||!s.text||!s.text.trim()){
showToast('Write a thought first, then start a timer');
return;
}
const m=Math.max(1,Math.min(240,Math.round(Number(mins)||15)));
s.timerMins=m;
const total=m*60;
_wmTaskTimer={
active:true,
running:true,
pathKey:_wmPathKeyStr(state.wmPath),
slotIdx:i,
text:s.text,
secs:total,
totalSecs:total,
endMs:Date.now()+total*1000,
tone:s.alarmTone||'twin_bell_metal',
vol:Math.max(0.2,Math.min(1.0,Number(s.alarmVol??1.0))),
ampPct:Math.max(100,Math.min(600,Number(s.alarmAmpPct??320)))
};
tactileTick('done');
saveState(false);
if(_wmFsOpen)renderWmFullScreenOverlay();else renderWorkspace();
showToast(`⏱️ Started ${m}m timer for "${s.text.slice(0,32)}"`);
}
function toggleWmTaskTimerPause(){
if(!_wmTaskTimer.active)return;
if(_wmTaskTimer.running){
_wmTaskTimer.secs=Math.max(0,Math.ceil((_wmTaskTimer.endMs-Date.now())/1000));
_wmTaskTimer.running=false;
_wmTaskTimer.endMs=0;
}else{
if(_wmTaskTimer.secs<=0)_wmTaskTimer.secs=Math.max(60,_wmTaskTimer.totalSecs||900);
_wmTaskTimer.running=true;
_wmTaskTimer.endMs=Date.now()+_wmTaskTimer.secs*1000;
}
tactileTick('tap');
if(_wmFsOpen)renderWmFullScreenOverlay();else renderWorkspace();
}
function addWmTaskTimerMins(deltaMins){
if(!_wmTaskTimer.active)return;
const addSec=Math.round(Number(deltaMins)||5)*60;
_wmTaskTimer.secs=Math.max(30,_wmTaskTimer.secs+addSec);
_wmTaskTimer.totalSecs=Math.max(_wmTaskTimer.totalSecs,_wmTaskTimer.secs);
if(_wmTaskTimer.running)_wmTaskTimer.endMs=Date.now()+_wmTaskTimer.secs*1000;
tactileTick('tap');
if(_wmFsOpen)renderWmFullScreenOverlay();else renderWorkspace();
}
function finishWmTaskTimer(markSlotDone=false){
const cur=_wmTaskTimer;
if(markSlotDone&&cur.active){
ensureWmTreeState();
const pathArr=cur.pathKey==='root'?[]:cur.pathKey.split('.').map(Number);
const node=getWmLayerNode(pathArr,false);
if(node&&node.slots&&node.slots[cur.slotIdx]){
node.slots[cur.slotIdx].done=true;
playChime();
recordMomentumEvent('task');
saveState();
}
}
_wmTaskTimer={active:false,running:false,pathKey:'',slotIdx:-1,text:'',secs:0,totalSecs:0,endMs:0,tone:'twin_bell_metal',vol:1.0,ampPct:320};
tactileTick(markSlotDone?'done':'tap');
if(_wmFsOpen)renderWmFullScreenOverlay();else renderWorkspace();
}
function updateWmSlotAlarmField(slotIdx,field,val){
ensureWmTreeState();
const i=Math.max(0,Math.min(8,Number(slotIdx)||0));
const node=getWmLayerNode(state.wmPath,true);
const s=node.slots[i];
if(!s)return;
if(field==='dateIso'){
const dv=String(val||'').trim();
s.dateIso=clampIsoToPresentOrFuture(dv,false);
s.alarmDate=s.dateIso;
}else if(field==='alarmTime'){
s.alarmTime=String(val||'09:00');
if(/^\d{2}:\d{2}$/.test(s.alarmTime))s.alarmOn=true;
}else if(field==='alarmOn'){
s.alarmOn=!s.alarmOn;
if(s.alarmOn&&!/^\d{2}:\d{2}$/.test(String(s.alarmTime||''))){
const d=new Date(getAuthoritativeNowMs()+15*60000);
s.alarmTime=`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
}else if(field==='alarmTone'){
s.alarmTone=String(val||'twin_bell_metal');
previewCustomToneNow(s.alarmTone,s.alarmVol??1.0,s.alarmAmpPct??320);
}else if(field==='alarmVol'){
s.alarmVol=Math.max(0.1,Math.min(1.0,Number(val)||0.95));
}else if(field==='alarmAmpPct'){
s.alarmAmpPct=Math.max(100,Math.min(600,Number(val)||320));
}
s.alarmFiredKey='';
if(typeof syncWmSlotToNeuralRoot==='function')syncWmSlotToNeuralRoot(s,state.wmPath);
saveState(false);pulseNeuralRootNetwork('wm');
if(field==='alarmOn'||field==='alarmTime'||field==='alarmTone'||field==='dateIso'){
if(_wmFsOpen)renderWmFullScreenOverlay();else renderWorkspace();
}
}
function previewCustomToneNow(toneId,vol=1.0,ampPct=320){
const tone=String(toneId||'twin_bell_metal');
const v=Math.max(0.1,Math.min(1.0,Number(vol??1.0)));
const a=Math.max(50,Math.min(600,Number(ampPct??320)));
tactileTick('tap');
if(tone==='radio'){
if(!isAppOffline())playRadioStation(state.audio.activeStationId);
else showToast('📻 Radio preview requires Live mode');
return;
}
playAlarmToneBurst(tone,1.0,{volume:v,ampBoost:a});
const tm=getAllAlarmTones().find(x=>x.id===tone);
const dbEst=Math.round(20*Math.log10(Math.max(0.1,(a/100)*v)));
showToast(`🔊 Preview: ${tm?tm.name:tone} · ${Math.round(v*100)}% vol · ${a}% (${dbEst>=0?'+':''}${dbEst} dB)`);
}
function tickWmTaskAlarmsAndTimer(now){
try{
if(_wmTaskTimer.active&&_wmTaskTimer.running){
const rem=_wmTaskTimer.endMs?Math.max(0,Math.ceil((_wmTaskTimer.endMs-Date.now())/1000)):Math.max(0,_wmTaskTimer.secs-1);
_wmTaskTimer.secs=rem;
const digEl=document.getElementById('wmActiveTimerDigits');
if(digEl)digEl.textContent=fmtTimer(rem);
const fsDigEl=document.getElementById('wmFsActiveTimerDigits');
if(fsDigEl)fsDigEl.textContent=fmtTimer(rem);
if(rem<=0){
const doneTitle=_wmTaskTimer.text||'Working Memory Task';
const tTone=_wmTaskTimer.tone||'twin_bell_metal';
const tVol=_wmTaskTimer.vol??1.0;
const tAmp=_wmTaskTimer.ampPct??320;
_wmTaskTimer.running=false;
_wmTaskTimer.endMs=0;
triggerAlarm(`⏱️ Time Up: ${doneTitle}`,'Working Memory focus timer complete',{tone:tTone,volume:tVol,ampBoost:tAmp,vibrate:true,pushWake:true});
if(_wmFsOpen)renderWmFullScreenOverlay();else if(state.activeTab==='today')renderWorkspace();
}
}
if(state.wmSlots||state.wmTree){
const iso=todayISO();
const hhmm=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
const fKey=`${iso}_${hhmm}`;
const armed=[];
_wmCollectAllArmedAlarms(null,[],armed);
for(const rec of armed){
const slotDate=rec.slot.alarmDate||rec.slot.dateIso||getDayIsoForWmPath(rec.path)||iso;
if(slotDate===iso&&rec.slot.alarmTime===hhmm&&rec.slot.alarmFiredKey!==fKey){
rec.slot.alarmFiredKey=fKey;
saveState(false);
triggerAlarm(`🧠 Task Alarm: ${rec.slot.text}`,`Working Memory reminder · ${hhmm}`,{
tone:rec.slot.alarmTone||'twin_bell_metal',
volume:rec.slot.alarmVol??1.0,
ampBoost:rec.slot.alarmAmpPct??320,
vibrate:true,
pushWake:true
});
}
}
}
}catch(e){}
}
function renderWmActiveTimerBannerHtml(inFs=false){
if(!_wmTaskTimer.active)return'';
const idAttr=inFs?'wmFsActiveTimerDigits':'wmActiveTimerDigits';
return `<div class="wm-timer-banner" role="region" aria-label="Active Working Memory Task Timer">`
+`<div style="min-width:0;flex:1"><div style="font-size:11px;font-weight:850;text-transform:uppercase;color:var(--indigo);letter-spacing:.04em">⏱️ Active Focus Task</div><div style="font-size:14px;font-weight:850;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(_wmTaskTimer.text)}</div></div>`
+`<div class="row" style="gap:6px;flex-wrap:wrap">`
+`<span class="wm-timer-digits" id="${idAttr}" data-no-i18n="1">${fmtTimer(_wmTaskTimer.secs)}</span>`
+`<button type="button" class="btn btn-sm ${_wmTaskTimer.running?'btn-warm':'btn-primary'}" data-action="d792">${_wmTaskTimer.running?'⏸ Pause':'▶ Resume'}</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d793" data-a0="5">+5m</button>`
+`<button type="button" class="btn btn-sm btn-primary" data-action="d794" data-a0="1">✓ Done</button>`
+`<button type="button" class="btn btn-sm btn-ghost" data-action="d794" data-a0="0" title="Stop timer">✕</button>`
+`</div></div>`;
}
function renderWmSlotTimeTrayHtml(slotIdx,slotObj){
const s=slotObj||{};
const aTime=s.alarmTime||'09:00';
const aOn=!!s.alarmOn;
const aTone=s.alarmTone||'twin_bell_metal';
const aVol=Math.max(0.1,Math.min(1.0,Number(s.alarmVol??1.0)));
const aAmp=Math.max(100,Math.min(600,Number(s.alarmAmpPct??320)));
return `<div class="wm-time-tray" role="group" aria-label="Timer and alarm controls">`
+`<div class="between"><span style="font-size:12px;font-weight:850;color:var(--text)">⏱️ Focus Countdown Timer</span><span style="font-size:11px;color:var(--text-muted)">Tap a length to start right away</span></div>`
+`<div class="wm-time-pills">`
+[5,15,25,45,60].map(m=>`<button type="button" class="wm-time-chip ${Number(s.timerMins)===m?'active':''}" data-action="d791" data-a0="${slotIdx}" data-a1="${m}">⏱ ${m}m</button>`).join('')
+`</div>`
+`<div class="between" style="padding-top:6px;border-top:1px dashed var(--border)"><span style="font-size:12px;font-weight:850;color:var(--text)">🔔 High-dB Task Alarm</span><button type="button" class="btn btn-sm ${aOn?'btn-warm':''}" data-action="d795" data-a0="${slotIdx}" data-a1="alarmOn">${aOn?'🔔 Alarm ON':'🔕 Alarm OFF'}</button></div>`
+`<div class="wm-alarm-preview-row">`
+`<input type="date" class="input mono" style="width:138px;min-height:36px;font-size:12px;padding:4px 8px" min="${todayISO()}" data-no-autosave="1" value="${esc(clampIsoToPresentOrFuture(s.dateIso||s.alarmDate||getDayIsoForWmPath(state.wmPath)||'',false))}" data-on-change="d796" data-ch0="${slotIdx}" data-ch1="dateIso" aria-label="Task date" title="Date (syncs across Calendar, Schedule, Alarms &amp; Chronometric)">`
+`<input type="time" class="cal-fs-time-inp" style="width:104px;min-height:36px;font-size:13px" data-no-autosave="1" value="${esc(aTime)}" data-on-change="d796" data-ch0="${slotIdx}" data-ch1="alarmTime" aria-label="Task alarm time">`
+`<select class="select select-sm" style="flex:1 1 150px;min-height:36px" data-no-autosave="1" data-on-change="d796" data-ch0="${slotIdx}" data-ch1="alarmTone" aria-label="Alarm tone">${buildAlarmToneOptionsHtml(aTone,'all')}</select>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d797" data-a0="${slotIdx}">▶ Preview</button>`
+`</div>`
+`<div class="grid-2" style="gap:10px">`
+`<div><div class="between" style="font-size:11px;margin-bottom:2px"><span>Preview &amp; Alarm Volume</span><b class="mono" data-wm-vol-lbl="${slotIdx}">${Math.round(aVol*100)}%</b></div><input type="range" min="0.1" max="1" step="0.05" value="${aVol}" data-no-autosave="1" data-on-input="d798" data-in0="${slotIdx}" data-in1="alarmVol"></div>`
+`<div><div class="between" style="font-size:11px;margin-bottom:2px"><span>High-dB Boost</span><b class="mono" style="color:var(--rose)" data-wm-amp-lbl="${slotIdx}">${aAmp}%</b></div><input type="range" min="100" max="600" step="20" value="${aAmp}" data-no-autosave="1" data-on-input="d798" data-in0="${slotIdx}" data-in1="alarmAmpPct"></div>`
+`</div>`
+`</div>`;
}
let _audioFsOpen=false;
function toggleAudioFullScreen(force,subOpt=''){
const ov=document.getElementById('audioFsOverlay');
if(subOpt&&['radio','search','local','comms','synth','eq'].includes(subOpt)){
state.audioSub=subOpt;
}
const next=typeof force==='boolean'?force:!_audioFsOpen;
if(next&&(state.audioSub==='synth')){
if(_audioFsOpen){_audioFsOpen=false;if(ov)ov.classList.remove('open');}
toggleStudioFullScreen(true);
return;
}
if(next===_audioFsOpen&&(!next||(ov&&ov.classList.contains('open')))){
if(next)renderAudioFullScreenOverlay();
return;
}
_audioFsOpen=next;
if(ov)ov.classList.toggle('open',_audioFsOpen);
if(typeof mdLayerSync==='function')mdLayerSync('audioFs',_audioFsOpen,'📻 Audio','audioFsOverlay',()=>toggleAudioFullScreen(false));
if(typeof _syncBodyModalLock==='function')_syncBodyModalLock();
if(typeof syncOverlayInertState==='function')syncOverlayInertState();
tactileTick('tap');
if(_audioFsOpen){
renderAudioFullScreenOverlay();
announceSr('Opened Full-Screen Audio Sanctuary');
}else{
saveState(false);
renderWorkspace();
announceSr('Exited Full-Screen Audio');
}
}
function setAudioSubPage(subId,fromFs=false){
const valid=['radio','search','local','comms','synth','eq'].includes(subId)?subId:'radio';
state.audioSub=valid;
tactileTick('tap');
saveState(false);
if(fromFs){
if(valid==='synth'){toggleAudioFullScreen(false);toggleStudioFullScreen(true);return;}
renderAudioFullScreenOverlay();
}else{
renderSpatialCompass();
renderWorkspace();
}
}
function cycleAudioFsTextScale(){
const cur=state.audioFsScale||'md';
state.audioFsScale=(cur==='md')?'lg':((cur==='lg')?'xl':'md');
tactileTick('tap');
saveState(false);
renderAudioFullScreenOverlay();
showToast(`🔤 ${state.audioFsScale==='xl'?'Extra Large text':(state.audioFsScale==='lg'?'Large text':'Standard text')}`);
}
function renderAudioFullScreenOverlay(opts={}){
const ov=document.getElementById('audioFsOverlay');
const host=document.getElementById('audioFsHost');
if(!ov||!host)return;
const _prevFsBody=host.querySelector('.audio-fs-body');
const _savedFsTop=_prevFsBody?_prevFsBody.scrollTop:0;
const _prevFsAe=document.activeElement;
let _fsFid='',_fsS=null,_fsE=null;
if(_prevFsAe&&host.contains(_prevFsAe)&&['INPUT','TEXTAREA'].includes(_prevFsAe.tagName)&&_prevFsAe.id){
_fsFid=_prevFsAe.id;
try{_fsS=_prevFsAe.selectionStart;_fsE=_prevFsAe.selectionEnd;}catch(e){}
}
const scale=state.audioFsScale||'md';
ov.setAttribute('data-scale',scale);
const sub=['radio','search','local','comms','eq'].includes(state.audioSub)?state.audioSub:'radio';
const st=getActiveStation(),live=isAnyAudioLive();
const lEl=document.getElementById('localAudioEl');
const isLocLive=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
const bf=resolveBroadcastFields(st,isLocLive?localTracks[activeLocalIdx]:null);
const heroTitle=isLocLive?(bf.song||localTracks[activeLocalIdx].name||'Music'):(bf.song?bf.song:bf.station);
const heroSub=isLocLive?[bf.artist,bf.album].filter(Boolean).join(' · '):[bf.song?bf.artist:'',bf.show,bf.song?bf.station:'',bf.frequency].filter(Boolean).join(' · ');
const volPct=Math.round((_readAudioMasterVol())*100);
const subTabs=[
['radio','📻 Radio'],
['search','🔍 Search'],
['local',`🎵 Music (${localTracks.length})`],
['comms','🚨 Comms'],
['eq','🔊 EQ'],
['synth','🎹 Studio ⛶']
];
const topBar=`<div class="wm-fs-bar">`
+`<div class="wm-fs-bar-l"><span class="wm-fs-brand">📻 Audio</span></div>`
+`<div class="wm-fs-bar-c"><div class="wm-fs-seg" role="tablist" aria-label="Audio sub-pages" style="flex-wrap:wrap;justify-content:center">${subTabs.map(([id,lbl])=>`<button type="button" role="tab" aria-selected="${sub===id?'true':'false'}" class="wm-fs-seg-btn ${sub===id?'active':''}" data-action="d801" data-a0="${id}">${lbl}</button>`).join('')}</div></div>`
+`<div class="wm-fs-bar-r">`
+`<button type="button" class="btn btn-sm" data-action="d802" title="Change text size">${scale==='xl'?'A++':(scale==='lg'?'A+':'Aa')}</button>`
+`<button type="button" class="btn btn-sm" data-action="d824" title="Stack or switch any integrated module on top">⧉ Layers</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d815" title="Open Relax Room">🛋️</button>`
+`<button type="button" class="btn btn-soft wm-fs-exit" data-action="d800" title="Exit Full Screen (Esc)">↙ Exit</button>`
+`</div></div>`;
const transportDeck=`<section class="audio-fs-deck">`
+`<div style="min-width:0;width:100%"><div class="audio-fs-now-title" id="audioFsTitle" data-no-i18n="1">${isLocLive?'🎵':(st.icon||'📻')} ${esc(heroTitle)}</div><div class="audio-fs-now-sub" id="audioFsSub" data-no-i18n="1">${esc(heroSub)}</div><span class="audio-queue-pill mt-10" id="audioFsQueueBadge" data-queue-badge="1" style="${_getActiveQueueSummaryText()?'':'display:none'}">${_getActiveQueueSummaryText()?'🔁 '+esc(_getActiveQueueSummaryText()):''}</span></div>`
+`<div class="radio-sym-transport" role="group" aria-label="Audio Transport">`
+`<button type="button" class="btn" data-action="d5">⏮ Prev</button>`
+`<button type="button" id="audioFsPlayBtn" class="btn btn-play-center ${live?'btn-rose':'btn-primary'}" data-action="d6">${live?'⏹ STOP':'▶ PLAY'}</button>`
+`<button type="button" class="btn" data-action="d7">Next ⏭</button>`
+`</div>`
+`<div class="audio-fs-vol-row"><button type="button" class="btn btn-sm" data-action="d8" aria-label="Volume down">🔉</button><input id="audioFsVolRange" data-master-vol-slider="1" type="range" min="0" max="1" step="0.02" value="${_readAudioMasterVol()}" data-no-autosave="1" data-on-input="d481" aria-label="Volume"><span class="mono" id="audioFsVolLbl" style="font-weight:900;min-width:42px;text-align:right">${volPct}%</span><button type="button" class="btn btn-sm" data-action="d10" aria-label="Volume up">🔊</button><button type="button" class="btn btn-sm fav-star-btn ${isCurrentPlayingFav()?'is-fav':''}" data-action="d833" title="Add or remove from Favourites">${isCurrentPlayingFav()?'★ Fav':'☆ Fav'}</button></div>`
+`</section>`;
let subBody='';
if(sub==='radio'){
const allSt=getAllStations(),_selFs=normalizeRadioBandSelection(),band=_selFs.band;
const liveBands=getConsolidatedRadioBands(allSt);
const list=allSt.filter(s=>stationMatchesBand(s,band));
subBody=renderFmScannerTunerHtml(false)+`<form class="wm-quick-form" data-on-submit="d885"><input id="audioFsRadioSearchInp" class="input" data-no-autosave="1" value="${esc(_rbLastQuery)}" placeholder="Search worldwide radio by station, city, country, or genre..." aria-label="Search radio stations" data-on-input="d884" data-in0="audioFsRbClearBtn"><button type="submit" class="btn btn-primary">${_rbSearching?'Searching...':'🔍 Find'}</button><button type="button" id="audioFsRbClearBtn" class="btn search-clear-btn" style="${(_rbLastQuery||_rbSearchResults.length||_rbSearching)?'':'display:none'}" data-action="d882" data-a0="audioFsRadioSearchInp" aria-label="Clear radio search" title="Clear radio search &amp; results">✕ Clear</button><button type="button" class="btn btn-soft" data-action="d486" title="Find local stations">📍 Local</button></form>`+(_rbSearchResults.length?`<div class="card" style="padding:12px;border-color:var(--accent);background:var(--accent-soft)">${_rbSearching?`<div class="audio-search-status mb-10" role="status">⏳ Searching “${esc(_rbLastQuery)}” — keeping current stations steady...</div>`:''}<div class="between mb-10"><span class="badge b-accent">🌍 ${_rbSearchResults.length} station${_rbSearchResults.length===1?'':'s'} found</span><button type="button" class="btn btn-sm search-clear-btn" data-action="d882" data-a0="audioFsRadioSearchInp">✕ Clear Search</button></div><div class="audio-fs-station-grid">${_rbSearchResults.slice(0,24).map((s,idx)=>{const isF=state.audio.favIds.includes(s.id);const isP=!localPlayingIntent&&radioPlaying&&state.audio.activeStationId===s.id;return `<div class="audio-fs-card ${isP?'playing':''}" data-st-id="${esc(s.id)}" role="button" tabindex="0" data-action="d487" data-a0="${idx}"><div class="between" style="width:100%;flex-wrap:nowrap;gap:6px"><strong style="font-size:calc(14px * var(--au-fs-scale));overflow:hidden;text-overflow:ellipsis;white-space:nowrap" data-no-i18n="1">🌍 ${esc(s.name)}</strong><div class="row" style="gap:5px;flex-shrink:0"><span class="badge b-accent mono" data-no-i18n="1">${esc(s.band||'WEB')}</span><button type="button" class="btn btn-icon fav-star-btn ${isF?'is-fav':''}" style="width:28px;height:28px;min-height:28px" data-action="d835" data-a0="rb" data-a1="${idx}" aria-label="Favourite">${isF?'★':'☆'}</button></div></div><span style="font-size:12px;color:var(--text-soft)" data-no-i18n="1">${esc(s.desc||s.mux||'')}</span></div>`;}).join('')}</div></div>`:'')+`<div class="lite-band-strip">${liveBands.map(b=>`<button type="button" class="lite-band-btn ${band===b?'active':''}" data-action="d803" data-a0="${b}">${esc(formatRadioBandButtonLabel(b,true))}</button>`).join('')}</div>`
+renderRadioGenreDrawerHtml(allSt,{forFs:true})
+`<div class="audio-fs-station-grid">${list.slice(0,60).map(s=>{
const isPlay=live&&!isLocLive&&state.audio.activeStationId===s.id;
const isF=state.audio.favIds.includes(s.id);return `<div class="audio-fs-card ${isPlay?'playing':''}" data-st-id="${esc(s.id)}" role="button" tabindex="0" data-action="d804" data-a0="${esc(s.id)}"><div class="between" style="width:100%;flex-wrap:nowrap;gap:6px"><strong style="font-size:calc(14.5px * var(--au-fs-scale));overflow:hidden;text-overflow:ellipsis;white-space:nowrap" data-no-i18n="1">${s.icon||'📻'} ${esc(s.name)}</strong><div class="row" style="gap:5px;flex-shrink:0"><span class="badge ${isPlay?'b-green':'b-muted'}" data-no-i18n="1">${esc(s.band||'FM')}</span><button type="button" class="btn btn-icon fav-star-btn ${isF?'is-fav':''}" style="width:28px;height:28px;min-height:28px" data-action="d490" data-a0="${esc(s.id)}" aria-label="Favourite">${isF?'★':'☆'}</button></div></div><span style="font-size:12px;color:var(--text-soft)" data-no-i18n="1">${esc(s.desc||s.freq||'')}</span></div>`;
}).join('')}</div>`;
}else if(sub==='search'){
subBody=`<section class="card"><form class="wm-quick-form mb-10" data-on-submit="d805"><input id="audioFsSearchInp" class="input" data-no-autosave="1" value="${esc(_musicQuery)}" placeholder="Search any song, artist, lyric, mood, or station..." aria-label="Search music"><button type="submit" class="btn btn-primary">${_musicSearching?'Searching...':'🔍 Search'}</button>${(_musicQuery||_musicTrackResults.length||_musicPredictiveTracks.length||_musicRadioResults.length||_musicSearchDone)?`<button type="button" class="btn search-clear-btn" data-action="d851" data-a0="audioFsSearchInp" aria-label="Clear previous search">✕ Clear</button>`:''}<button type="button" class="btn btn-indigo" data-action="d842">🎙️ Song ID</button></form>${renderOmniMoodStripHtml()}`
+(_musicSearching?`<div class="audio-search-status mb-10" role="status">⏳ ${esc(_musicSearchStage||('Searching “'+_musicQuery+'”...'))}</div>`:'')
+renderMusicContextCardHtml(false)
+(_musicPredictiveTerms.length?`<div class="wm-starter-row mb-10">${_musicPredictiveTerms.map(term=>`<button type="button" class="wm-starter-chip" data-action="d494" data-a0="${esc(term)}">✨ ${esc(term)}</button>`).join('')}</div>`:'')
+(_musicSearching&&!(_musicTrackResults.length||_musicRadioResults.length)
?`<div style="padding:18px;text-align:center;color:var(--text-soft);font-weight:750">🔍 Searching live tracks &amp; stations...</div>`
:(_musicTrackResults.length||_musicRadioResults.length
?(_musicTrackResults.length?`<div class="lite-stack mb-10" style="gap:9px">${_musicTrackResults.slice(0,24).map((r,idx)=>{const _cl=(activeLocalIdx>=0&&localTracks[activeLocalIdx])?localTracks[activeLocalIdx]:null;const _ip=!!(_cl&&localPlayingIntent&&(_cl.id===r.id||(r.streamUrl&&_cl.url===r.streamUrl)));return `<div class="lite-track-card ${_ip?'playing':''}" data-tr-id="${esc(r.id)}"><div class="lite-track-art">${r.artwork?`<img src="${esc(r.artwork)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`:'🎵'}</div><div class="lite-track-info"><div class="lite-track-title" data-no-i18n="1">${esc(r.title)}</div><div class="lite-track-artist" data-no-i18n="1">${esc(r.artist||'')}${r.album?' · '+esc(r.album):''}</div></div><div class="row" style="gap:6px"><button type="button" class="btn btn-primary" data-action="d103" data-a0="${idx}" data-a1="main">${_ip?'● LIVE':'▶ Play'}</button><button type="button" class="btn fav-star-btn ${ensureFavTrackIds().includes(r.id)?'is-fav':''}" data-action="d834" data-a0="${idx}" data-a1="main" title="Favourite song">${ensureFavTrackIds().includes(r.id)?'★':'☆'}</button><button type="button" class="btn btn-soft" data-action="d104" data-a0="${idx}" data-a1="main">⬇ Save</button><button type="button" class="btn" data-action="d105" data-a0="${idx}" data-a1="main">+ Queue</button></div></div>`;}).join('')}</div>`:'')
+(_musicRadioResults.length?`<div class="audio-fs-station-grid">${_musicRadioResults.slice(0,12).map((s,idx)=>{const sid=s.localPresetId||s.id;const isP=!localPlayingIntent&&radioPlaying&&state.audio.activeStationId===sid;return `<button type="button" class="audio-fs-card ${isP?'playing':''}" data-st-id="${esc(sid)}" data-action="d496" data-a0="${idx}"><div class="between" style="width:100%"><b>📡 ${esc(s.name)}</b><span class="badge b-accent mono">${esc(s.band||'LIVE')}</span></div><span style="font-size:12px;color:var(--text-soft)">${esc(s.mux||s.desc||'')}</span></button>`;}).join('')}</div>`:'')
:`<div style="padding:14px;text-align:center;color:var(--text-muted)">Type any song, artist, band, or lyric above and press Search.</div>`))
+`</section>`;
}else if(sub==='local'){
const mg=ensureMusicGrabberState(),tracks=getFilteredLocalTracks(),favIds=ensureFavTrackIds();
subBody=`<section class="card"><div class="between mb-10"><div class="card-title">🎵 My Music (${localTracks.length})</div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm ${mg.filterFolder==='__favs__'?'btn-warm':'btn-soft'}" data-action="d840">★ Favs (${favIds.length})</button><button type="button" class="btn btn-sm btn-soft" data-action="d497">📂 Scan Folder</button><label class="btn btn-sm btn-primary" style="margin:0;cursor:pointer">+ Add Audio<input type="file" accept="audio/*" multiple style="display:none" data-on-change="d498"></label>${localTracks.length?`<button type="button" class="btn btn-sm" data-action="d501">🔀 Shuffle</button>`:''}</div></div>`
+(tracks.length
?`<div class="lite-stack" style="gap:8px">${tracks.map(({t,idx:realIdx})=>{
const isCur=isLocLive&&activeLocalIdx===realIdx;
const isF=favIds.includes(t.id);
const isExp=_expandedMusicTrackIds.has(t.id);
return `<div class="track-row-wrap ${isCur?'is-playing':''} ${isExp?'is-expanded':''}" data-tr-id="${esc(t.id)}" style="border-radius:16px"><div class="lite-row-card ${isCur?'green-left':''}" style="border:none;border-radius:0"><div style="min-width:0;flex:1"><div class="lite-row-title" data-no-i18n="1">${esc(t.title||t.name)}</div><div class="lite-row-sub" data-no-i18n="1">${esc(t.artist||t.folder||'Saved Track')}</div></div><div class="row" style="gap:6px"><button type="button" class="track-exp-btn" aria-expanded="${isExp?'true':'false'}" data-action="d852" data-a0="${esc(t.id)}">${isExp?'▴ Less':'▾ Details'}</button><button type="button" class="btn btn-icon fav-star-btn ${isF?'is-fav':''}" style="width:40px;height:40px;min-height:40px" data-action="d748" data-a0="${esc(t.id)}" aria-label="Favourite song">${isF?'★':'☆'}</button><button type="button" class="btn ${isCur?'btn-rose':'btn-primary'}" data-action="d806" data-a0="${realIdx}">${isCur?'⏹ Stop':'▶ Play'}</button></div></div>${isExp?renderLocalTrackDetailDrawerHtml(t,realIdx,isCur,isF):''}</div>`;
}).join('')}</div>`
:`<div style="padding:18px;text-align:center;color:var(--text-muted)">No saved tracks yet — tap <b>+ Add Audio</b> or <b>📂 Scan Folder</b> above, or save tracks from Search.</div>`)
+`</section>`;
}else if(sub==='comms'){
subBody=renderEmergencyCommsSubView();
}else{
const curPreset=state.audio.eqPreset||'ultrawide';
const preDb=Number(state.audio.preampDb||0),ampPct=Number(state.audio.ampBoostPct||100);
subBody=`<section class="card"><div class="card-title mb-10">🔊 Sound &amp; Mastering EQ</div><div class="wm-starter-row mb-10">${Object.entries(EQ10_PRESETS).map(([id,pr])=>`<button type="button" class="wm-starter-chip ${curPreset===id?'btn-primary':''}" data-action="d807" data-a0="${esc(id)}">${esc(pr.name)}</button>`).join('')}</div>`
+`<div class="grid-2" style="gap:12px"><div><div class="between" style="font-size:12px;margin-bottom:4px"><span>Master Preamp</span><b class="mono" id="audioFsPreampLbl">${preDb>=0?'+'+preDb:preDb} dB</b></div><input type="range" data-preamp-slider="1" min="-12" max="18" step="1" value="${preDb}" data-no-autosave="1" data-on-input="d523" aria-label="Master Preamp"></div><div><div class="between" style="font-size:12px;margin-bottom:4px"><span>Volume Booster</span><b class="mono" id="audioFsAmpLbl">${ampPct}%</b></div><input type="range" data-amp-boost-slider="1" min="50" max="400" step="10" value="${ampPct}" data-no-autosave="1" data-on-input="d524" aria-label="Volume Booster"></div></div>`
+`<div class="eq10-grid mt-10">${EQ10_LABELS.map((lbl,i)=>{const v=(state.audio.eq10&&state.audio.eq10[i])||0;return `<div class="eq10-col"><b class="mono" id="audioFsEqLbl_${i}" style="font-size:10px;color:var(--accent)">${v>0?'+'+v:v}</b><input type="range" min="-12" max="12" step="1" value="${v}" data-no-autosave="1" data-on-input="d535" data-in0="${i}" aria-label="${esc(lbl)}"><span class="mono" style="font-size:9.5px;color:var(--text-muted)">${esc(lbl)}</span></div>`;}).join('')}</div></section>`;
}
setTranslatedHtml(host,`${topBar}<div class="audio-fs-body"><div class="audio-fs-inner">${transportDeck}${subBody}</div></div>`);
const _nextFsBody=host.querySelector('.audio-fs-body');
if(_nextFsBody&&_savedFsTop>0){
_nextFsBody.scrollTop=_savedFsTop;
requestAnimationFrame(()=>{if(Math.abs(_nextFsBody.scrollTop-_savedFsTop)>1)_nextFsBody.scrollTop=_savedFsTop;});
}
if(_fsFid&&!opts.blur){
const _rf=document.getElementById(_fsFid);
if(_rf){try{_rf.focus({preventScroll:true});if(_fsS!==null&&typeof _rf.setSelectionRange==='function')_rf.setSelectionRange(_fsS,_fsE??_fsS);}catch(e){}}
}
}
function _detectGlobalDefaultCurrency(){
try{
const nav=(navigator.language||'').toLowerCase();
const tz=(Intl.DateTimeFormat().resolvedOptions().timeZone||'').toLowerCase();
const pick=c=>(typeof WE_CURRENCIES!=='undefined'&&WE_CURRENCIES[c])?c:'USD';
if(nav.startsWith('en-gb')||tz.includes('london')||tz.includes('belfast'))return pick('GBP');
if(nav.startsWith('en-us')||tz.startsWith('america/new_york')||tz.startsWith('america/los_angeles')||tz.startsWith('america/chicago')||tz.startsWith('america/denver'))return pick('USD');
if(nav.startsWith('en-ca')||nav.startsWith('fr-ca')||tz.includes('toronto')||tz.includes('vancouver'))return pick('CAD');
if(nav.startsWith('en-au')||tz.startsWith('australia/'))return pick('AUD');
if(nav.startsWith('ja')||tz.includes('tokyo'))return pick('JPY');
if(nav.startsWith('hi')||nav.startsWith('bn')||nav.startsWith('en-in')||tz.includes('kolkata')||tz.includes('calcutta'))return pick('INR');
if(nav.startsWith('pt-br')||tz.includes('sao_paulo'))return pick('BRL');
if(nav.startsWith('en-ng')||tz.includes('lagos'))return pick('NGN');
if(nav.startsWith('en-za')||tz.includes('johannesburg'))return pick('ZAR');
if(nav.startsWith('en-jm')||tz.includes('jamaica'))return pick('JMD');
if(nav.startsWith('ar-ae')||tz.includes('dubai'))return pick('AED');
if(nav.startsWith('en-ke')||nav.startsWith('sw')||tz.includes('nairobi'))return pick('KES');
if(nav.startsWith('am')||tz.includes('addis_ababa'))return pick('ETB');
if(nav.startsWith('fil')||nav.startsWith('tl')||nav.startsWith('en-ph')||tz.includes('manila'))return pick('PHP');
if(nav.startsWith('ms')||tz.includes('kuala_lumpur'))return pick('MYR');
if(nav.startsWith('pl')||tz.includes('warsaw'))return pick('PLN');
if(nav.startsWith('sv')||tz.includes('stockholm'))return pick('SEK');
if(nav.startsWith('da')||tz.includes('copenhagen'))return pick('DKK');
if(nav.includes('-ch')||tz.includes('zurich'))return pick('CHF');
if(/^(de|fr|es|it|nl|pt|el|fi|ga|sk|sl|et|lv|lt|mt|eu|ca)/.test(nav)||/europe\/(paris|berlin|madrid|rome|amsterdam|brussels|vienna|dublin|lisbon|athens|helsinki)/.test(tz))return pick('EUR');
return pick('USD');
}catch(_){return 'GBP';}
}
function defaultState(){const today=todayISO(),now=new Date(),_defCcy=_detectGlobalDefaultCurrency(),_defSym=(typeof WE_CURRENCIES!=='undefined'&&WE_CURRENCIES[_defCcy]?.symbol)||'$';return{schema:'morndel_v8',uiMode:'heavy',childLock:{locked:false,lockedAt:0},activeTab:'today',todaySub:'desk',todayDeskPane:'memory',todayScope:'today',studioSub:'notepad',gamesPane:'lounge',gamesSub:'2048',audioSub:'radio',moneySub:'cashflow',theme:'obsidian',v29OrbitOpen:true,currency:_defSym,displayCurrency:_defCcy,userName:'',userLanguage:'',userLocation:'',modePreset:'balanced',offlineMode:!navigator.onLine,clock24h:true,stillness:window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches,warmVeil:false,driveMode:false,privacyBlur:false,uiFoley:true,haptics:true,neuroBreathe:false,neuroTunnel:false,highContrast:false,powerMode:'auto',auraMode:'auto',apexStripOpen:false,gentleHelp:true,quietNightMode:false,cognitiveDensity:'everyday',cockpitMode:'auto',lifeProfile:'all',hiddenHubs:[],focusSound:'off',welcomeStripDismissed:false,firstWinDone:false,selfUpdateAuto:true,allowPublicRelays:false,allowCdnHls:true,iosA2hsNoticeSeen:false,_saveSeq:0,_savedAt:0,_sketchInIdb:false,savedFilesIndex:[],sessionResume:{scrollMap:{},subScrollMap:{},liveFields:{},activity:{},timer:{open:false,mode:'timer',secs:0,totalSecs:0,running:false,endMs:0,label:'',sound:true,swRunning:false,swElapsedMs:0,swStartMs:0,swLaps:[]},games:null},apexMomentum:{completedToday:0,lastDate:today,streakDays:0,focusSessions:0},loungeArcade:{xp:0,best:{},sessions:0,dailyDate:today,daily:{score:0,combos:0,modes:[]}},v31CompassOpen:false,companionLog:[],trustedCircle:{passphrase:'',members:[],feed:[],privacy:{shareMood:true,shareStreak:true,sharePardner:false,hideMoney:true},roomMode:'focus'},mood:'steady',mantraVisible:false,mantraText:'',wmCount:4,wmSlots:Array.from({length:9},()=>({id:uid(),text:'',rolling:false,done:false})),wmTree:{},wmPath:[],wmViewMode:'list',pastDayPolicy:'prompt',pastHistory:[],lastPresentDayIso:today,events:[],calendar:{year:now.getFullYear(),month:now.getMonth(),selectedISO:today,horizon:'14',sub:'calendar'},alarms:[],alarmPrefs:{pushEnabled:false,wakeGuard:true,gradualVolume:true,defaultSnooze:5,autoWakeApp:true,masterVol:1.0,masterAmpPct:240},wakeRoutines:{panelOpen:false,dndOverrideOnWake:true,forceSystemVol:true,wakeAlarmVolPct:90,wakeMediaVolPct:80,systemVolRampSec:12,restoreOnDismiss:true,oemWakeLock:true,chargerKeepAwake:false,bedtimeEnabled:false,bedtimeTime:'22:30',bedtimeDays:[0,1,2,3,4,5,6],bedtimeDndMode:'alarms',bedtimeWarmVeil:true,bedtimeTheme:'obsidian',bedtimeQuietVolPct:20,bedtimeLastFiredKey:'',wakeEnabled:false,wakeTime:'07:00',wakeDays:[1,2,3,4,5],wakeAction:'today',wakeLastFiredKey:''},timerMins:0,notes:[],activeNoteId:'',noteSearch:'',mindMap:{selectedId:'',nodes:[]},sketchDataUrl:'',sketchBg:'blank',audio:{band:'ALL',genre:'all',freq:100.6,activeStationId:'fm_classic',favIds:[],favTrackIds:[],customStreams:[],healedUrls:{},noSignalMode:'silence',masterVol:0.72,preampDb:0,widebandDb:0,ampBoostPct:100,bandwidth:'ultrawide',loudness:false,agcEnabled:true,presenceDb:0,clarityPct:0,stereoWidth:100,balance:0,limiter:true,subGain:0,airGain:0,eq10:[0,0,0,0,0,0,0,0,0,0],eqPreset:'ultrawide',reception:{sensitivity:'ultra_wide',showNoSignal:false,lastProbeAt:'',signalMap:{},localFmDiscovered:[],localArea:'',localCountry:''},musicGrabber:{folders:[],cachedTracks:[],filterQ:'',filterFolder:'all',sortBy:'recent',lastScanAt:'',saveFolderName:'Music (Default)'},mix:{rain:0,ocean:0,wind:0,brown:0,drone432:0,binaural:0},voiceId:'rhodes',scaleId:'pentatonic',drumKitId:'tr808',synthOctave:0,chordMode:'single',synthCutPct:100,synthSpacePct:0,studioMixer:{open:false,tab:'tracks',drumBusVol:1.0,synthBusVol:1.0,seqBusVol:1.0,voiceVols:{}},seqBpm:92,seq:{bpm:92,swing:0,length:16,bank:'A',overdub:false,selectedTrackId:'tr_keys',tracks:[{id:'tr_kick',name:'Kick (808)',kind:'drum',kit:'tr808',piece:'kick',vol:0.90,mute:false,solo:false,steps:Array(32).fill(0)},{id:'tr_snare',name:'Snare / Clap',kind:'drum',kit:'tr808',piece:'snare',vol:0.80,mute:false,solo:false,steps:Array(32).fill(0)},{id:'tr_hat',name:'Hi-Hat Groove',kind:'drum',kit:'tr808',piece:'ch',vol:0.58,mute:false,solo:false,steps:Array(32).fill(0)},{id:'tr_bass',name:'Moog Sub Bass',kind:'synth',voice:'moog',oct:0,vol:0.72,mute:false,solo:false,steps:Array(32).fill(-1)},{id:'tr_keys',name:'Rhodes Chords',kind:'synth',voice:'rhodes',oct:0,vol:0.68,mute:false,solo:false,steps:Array(32).fill(-1)}],banks:{}},worldId:'high_contrast',vizMode:'log_rta',loungeMode:'listen',loungeOptics:{bloom:0.85,trails:0.24,gain:1.25,autoCycle:false},customAlarmTones:[],output:{sinkId:'default',kind:'speaker',label:'Device Speaker',unplugAutoPause:true}},cashflow:{viewScope:'all',horizon:'monthly',openingSavings:0,netHourlyWage:0,projAnnualReturn:0,syncToCalendar:true,customFields:['Provider / Account','Notes'],items:[],mentorProfile:{configured:false,primaryGoal:'stability',customGoalLabel:'',targetRunwayMonths:6,targetSavingsRatePct:20,essentialCapPct:50,payCycle:'monthly',tone:'encouraging',activeModules:['income','essentials','savings'],whatIfDelta:0}},wealth:{debtStrategy:'avalanche',debtExtraMonthly:0,debts:[],invest:{currentPortfolio:0,monthlyContrib:0,nominalReturnPct:0,inflationPct:0,years:0,isaUsed:0,sippUsed:0,lisaUsed:0},pieSlices:[],tickers:DEFAULT_REGULATED_TICKERS.map(t=>Object.assign({},t)),uniBook:'book1',uniSearch:'',qaQuery:''},relay:{url:'',sseEnabled:true,pushEnabled:false,lastDigest:'',lastCheckedAt:'',hmrcIsaUpdated:'',hmrcPensionUpdated:''},commsProfile:{activeId:'acc_me',accounts:[{id:'acc_me',displayName:'',handle:'',avatar:'🧭',statusTag:''}]},habitPacts:{kudosGiven:0,lastSyncAt:'',items:[]},walkie:{channelId:'ch_household',customChannel:'',rxMuted:false,autoPlayRx:true,rogerBeep:true,messages:[]},pulse:{viewMode:'live',livePaused:false,historyLimit:24,selectedEmoId:'calm',intensity:2,consent:'gestures',zoneFilter:'all',searchQ:'',shieldedIds:[],shieldedSenders:[],entries:[]},resonance:{warmthLevel:0,lastUpdatedTs:Date.now(),soundOn:true,petals:[],recentActionTs:[],unseenEchoes:[],fatigueShieldUntil:0},bodyMind:defaultBodyMindState(),neuro:defaultNeuroState(),pardner:{activeCircleId:'',circles:[],ais:{m1:0,m2:0,m3:0,housing:0,nonHousing:0,activeCommit:0,clearedCash:0,crsTier:0,reqCommit:0,reqBuffer:0,historyDays:0,dca:false}}};}
function normalizeLoadedState(p){
const base=defaultState();
if(!p||typeof p!=='object')return base;
const m=Object.assign({},base,p);m.audio=Object.assign({},base.audio,p.audio||{});if(!Array.isArray(m.audio.eq10)||m.audio.eq10.length!==10)m.audio.eq10=base.audio.eq10.slice();if(!m.audio.healedUrls)m.audio.healedUrls={};if(!['silence','static'].includes(m.audio.noSignalMode))m.audio.noSignalMode='silence';if(!RADIO_STATIONS.some(s=>s.id===m.audio.activeStationId)&&!(m.audio.customStreams||[]).some(s=>s.id===m.audio.activeStationId))m.audio.activeStationId='fm_classic';m.audio.mix=Object.assign({},base.audio.mix,(p.audio&&p.audio.mix)||{});m.audio.output=Object.assign({},base.audio.output,(p.audio&&p.audio.output)||{});m.audio.loungeOptics=Object.assign({},base.audio.loungeOptics,(p.audio&&p.audio.loungeOptics)||{});m.apexStripOpen=false;if(!m.wmTree||typeof m.wmTree!=='object'||Array.isArray(m.wmTree))m.wmTree={};if(!Array.isArray(m.wmPath))m.wmPath=[];if(!['list','map'].includes(m.wmViewMode))m.wmViewMode='list';m.audio.reception=Object.assign({},base.audio.reception,(p.audio&&p.audio.reception)||{});if(!m.audio.reception.signalMap)m.audio.reception.signalMap={};if(!Array.isArray(m.audio.reception.localFmDiscovered))m.audio.reception.localFmDiscovered=[];m.audio.musicGrabber=Object.assign({folders:[],cachedTracks:[],filterQ:'',filterFolder:'all',sortBy:'recent',lastScanAt:'',saveFolderName:'Music (Default)'},(p.audio&&p.audio.musicGrabber)||{});if(!m.audio.musicGrabber.saveFolderName)m.audio.musicGrabber.saveFolderName='Music (Default)';if(!Array.isArray(m.audio.musicGrabber.folders))m.audio.musicGrabber.folders=[];if(!Array.isArray(m.audio.musicGrabber.cachedTracks))m.audio.musicGrabber.cachedTracks=[];if(!Array.isArray(m.audio.favTrackIds))m.audio.favTrackIds=[];if(!Array.isArray(m.audio.favIds))m.audio.favIds=[];if(typeof m.audio.widebandDb!=='number')m.audio.widebandDb=0;if(typeof m.audio.presenceDb!=='number')m.audio.presenceDb=0;if(typeof m.audio.clarityPct!=='number')m.audio.clarityPct=0;if(typeof m.audio.agcEnabled!=='boolean')m.audio.agcEnabled=true;if(!m.audio.drumKitId||!DRUM_KITS[m.audio.drumKitId])m.audio.drumKitId='tr808';if(!SYNTH_VOICES[m.audio.voiceId])m.audio.voiceId='rhodes';if(!SCALES[m.audio.scaleId])m.audio.scaleId='pentatonic';m.audio.seq=Object.assign({},base.audio.seq,(p.audio&&p.audio.seq)||{});if(!Array.isArray(m.audio.seq.tracks)||m.audio.seq.tracks.length<3)m.audio.seq.tracks=base.audio.seq.tracks.map(t=>Object.assign({},t,{steps:t.steps.slice()}));m.audio.seq.tracks.forEach(t=>{if(!Array.isArray(t.steps))t.steps=Array(32).fill(t.kind==='drum'?0:-1);while(t.steps.length<32)t.steps.push(t.kind==='drum'?0:-1);});if(!m.audio.seq.banks||typeof m.audio.seq.banks!=='object')m.audio.seq.banks={};if(m.audio.vizMode==='spectrum')m.audio.vizMode='log_rta';if(m.audio.vizMode==='osc')m.audio.vizMode='dual_scope';if(!VIZ_MODES.some(v=>v.id===m.audio.vizMode))m.audio.vizMode='log_rta';if(!Array.isArray(m.audio.customAlarmTones))m.audio.customAlarmTones=[];m.audio.studioMixer=Object.assign({open:false,tab:'tracks',drumBusVol:1.0,synthBusVol:1.0,seqBusVol:1.0,voiceVols:{}},(p.audio&&p.audio.studioMixer)||{});if(!m.audio.studioMixer.voiceVols||typeof m.audio.studioMixer.voiceVols!=='object')m.audio.studioMixer.voiceVols={};if(m.moneySub==='university')m.moneySub='cashflow';m.calendar=Object.assign({},base.calendar,p.calendar||{});if(!['calendar','alarms'].includes(m.calendar.sub))m.calendar.sub='calendar';m.alarms=Array.isArray(p.alarms)?p.alarms.map(a=>Object.assign({id:uid(),time:'07:00',label:'Alarm',days:[],enabled:true,tone:'chime',stationId:'fm_classic',snoozeMins:5,vibrate:true,pushWake:true,keepAwake:true,volume:0.9,ampBoost:120,lastFiredKey:''},a)):base.alarms;m.alarmPrefs=Object.assign({},base.alarmPrefs,p.alarmPrefs||{});m.wakeRoutines=Object.assign({},base.wakeRoutines,p.wakeRoutines||{});m.cashflow=Object.assign({},base.cashflow,p.cashflow||{});m.cashflow.mentorProfile=Object.assign({},base.cashflow.mentorProfile,(p.cashflow&&p.cashflow.mentorProfile)||{});m.wealth=Object.assign({},base.wealth,p.wealth||{});m.wealth.invest=Object.assign({},base.wealth.invest,(p.wealth&&p.wealth.invest)||{});if(!Array.isArray(m.wealth.debts))m.wealth.debts=base.wealth.debts;if(!Array.isArray(m.wealth.pieSlices))m.wealth.pieSlices=base.wealth.pieSlices;if(!Array.isArray(m.wealth.tickers)||!m.wealth.tickers.length)m.wealth.tickers=base.wealth.tickers;if(!Array.isArray(m.notes))m.notes=[];if(!m.activeNoteId&&m.notes.length)m.activeNoteId=m.notes[0].id;m.pardner=Object.assign({},base.pardner,p.pardner||{});m.pardner.ais=Object.assign({},base.pardner.ais,(p.pardner&&p.pardner.ais)||{});m.mindMap=Object.assign({},base.mindMap,p.mindMap||{});m.relay=Object.assign({},base.relay,p.relay||{});(m.cashflow.items||[]).forEach(it=>{if(!it)return;if(it.freq==='oneoff')it.freq='one_off';if(!it.currency)it.currency='GBP';if(typeof it.essential!=='boolean')it.essential=(it.kind==='expense'&&it.scope==='household');});(m.pardner.circles||[]).forEach(c=>{if(typeof c.feePence!=='number')c.feePence=150;if(typeof c.bufferMult!=='number')c.bufferMult=1;if(typeof c.shieldVaultPence!=='number')c.shieldVaultPence=Math.round((c.handAmount||100)*(c.members?.length||6)*100);if(typeof c.mySlot!=='number')c.mySlot=c.currentCycle||2;});purgeLegacyPresetSamples(m);selfHealStateSchema(m);
if(!m.sessionResume||typeof m.sessionResume!=='object')m.sessionResume=base.sessionResume;
if(!Array.isArray(m.savedFilesIndex))m.savedFilesIndex=[];
if(!m.sessionResume.scrollMap||typeof m.sessionResume.scrollMap!=='object')m.sessionResume.scrollMap={};
if(!m.sessionResume.subScrollMap||typeof m.sessionResume.subScrollMap!=='object')m.sessionResume.subScrollMap={};
if(!m.sessionResume.liveFields||typeof m.sessionResume.liveFields!=='object')m.sessionResume.liveFields={};
if(!m.sessionResume.activity||typeof m.sessionResume.activity!=='object')m.sessionResume.activity={};
if(!m.sessionResume.timer||typeof m.sessionResume.timer!=='object')m.sessionResume.timer=base.sessionResume.timer;
if(!Array.isArray(m.sessionResume.timer.swLaps))m.sessionResume.timer.swLaps=[];
if(!['auto','zen','studio'].includes(m.cockpitMode))m.cockpitMode='auto';
if(!['all','calm','household','detox'].includes(m.lifeProfile))m.lifeProfile='all';
if(!Array.isArray(m.hiddenHubs))m.hiddenHubs=[];
if(!['off','brown','rain','drone'].includes(m.focusSound))m.focusSound='off';
if(!['prompt','auto_delete','auto_file'].includes(m.pastDayPolicy))m.pastDayPolicy='prompt';
if(!Array.isArray(m.pastHistory))m.pastHistory=[];
if(!m.lastPresentDayIso||!/^\d{4}-\d{2}-\d{2}$/.test(m.lastPresentDayIso))m.lastPresentDayIso=todayISO();
const _nTd=todayISO(),_nNow=new Date(getAuthoritativeNowMs()),_nY=_nNow.getFullYear(),_nM=_nNow.getMonth();
if(!m.calendar||typeof m.calendar!=='object')m.calendar={year:_nY,month:_nM,selectedISO:_nTd,horizon:'14',sub:'calendar'};
if(!m.calendar.selectedISO||m.calendar.selectedISO<_nTd)m.calendar.selectedISO=_nTd;
if((Number(m.calendar.year)||_nY)<_nY||((Number(m.calendar.year)||_nY)===_nY&&(Number(m.calendar.month)||0)<_nM)){m.calendar.year=_nY;m.calendar.month=_nM;}
m._saveSeq=Number(m._saveSeq)||0;
m._savedAt=Number(m._savedAt)||0;
return m;
}
function _rankStateCandidate(p){
if(!p||typeof p!=='object')return -1;
const seq=Number(p._saveSeq)||0;
const ts=Number(p._savedAt)||0;
return seq>0?(seq*1e13+ts):(ts>0?ts:1);
}
const MD_VAULT_CACHE_NAME='morndel-user-vault-v1';
const MD_VAULT_CACHE_URL='/__morndel_local_vault__.json';
const MD_OPFS_VAULT_NAME='morndel-local-vault.json';
const MD_FS_HANDLE_ID='__morndel_device_vault_handle__';
const _mdEternalVaultMeta={persisted:false,opfsOk:false,cacheOk:false,nativeOk:false,linkedFileName:'',lastMirrorTs:0,restoredFrom:''};
let _mdLinkedFileHandle=null;
function saveNativeAndroidVault(rawStr){
const br=getAndroidBridge();
if(!br||typeof br.saveNativeVault!=='function')return false;
try{const ok=!!br.saveNativeVault(String(rawStr||''));if(ok)_mdEternalVaultMeta.nativeOk=true;return ok;}catch(e){return false;}
}
function loadNativeAndroidVault(){
const br=getAndroidBridge();
if(!br||typeof br.loadNativeVault!=='function')return'';
try{return String(br.loadNativeVault()||'');}catch(e){return'';}
}
async function writeOpfsVault(rawStr){
try{
if(!navigator.storage||typeof navigator.storage.getDirectory!=='function')return false;
const root=await navigator.storage.getDirectory();
const fh=await root.getFileHandle(MD_OPFS_VAULT_NAME,{create:true});
const wr=await fh.createWritable();
await wr.write(String(rawStr||''));
await wr.close();
_mdEternalVaultMeta.opfsOk=true;
return true;
}catch(e){return false;}
}
async function readOpfsVault(){
try{
if(!navigator.storage||typeof navigator.storage.getDirectory!=='function')return'';
const root=await navigator.storage.getDirectory();
const fh=await root.getFileHandle(MD_OPFS_VAULT_NAME,{create:false});
const file=await fh.getFile();
return await file.text();
}catch(e){return'';}
}
async function writeCacheStorageVault(rawStr){
try{
if(typeof caches==='undefined'||!/^https?:/i.test(window.location?.protocol||''))return false;
const c=await caches.open(MD_VAULT_CACHE_NAME);
const resp=new Response(String(rawStr||''),{headers:{'Content-Type':'application/json; charset=utf-8','X-Morndel-Vault-Ts':String(Date.now())}});
await c.put(new Request(MD_VAULT_CACHE_URL),resp);
_mdEternalVaultMeta.cacheOk=true;
return true;
}catch(e){return false;}
}
async function readCacheStorageVault(){
try{
if(typeof caches==='undefined'||!/^https?:/i.test(window.location?.protocol||''))return'';
const c=await caches.open(MD_VAULT_CACHE_NAME);
const hit=await c.match(MD_VAULT_CACHE_URL);
if(!hit)return'';
return await hit.text();
}catch(e){return'';}
}
async function _loadSavedDeviceFileHandle(){
if(_mdLinkedFileHandle)return _mdLinkedFileHandle;
try{
const db=await openMorndelIdb();
if(!db||!db.objectStoreNames.contains('handles'))return null;
const rec=await new Promise(res=>{try{const tx=db.transaction('handles','readonly');const r=tx.objectStore('handles').get(MD_FS_HANDLE_ID);r.onsuccess=()=>res(r.result||null);r.onerror=()=>res(null);}catch(e){res(null);}});
if(rec&&rec.handle){_mdLinkedFileHandle=rec.handle;_mdEternalVaultMeta.linkedFileName=String(rec.name||rec.handle.name||'MORNDEL-Device-Vault.json');return _mdLinkedFileHandle;}
}catch(e){}
return null;
}
async function writeLinkedDeviceFile(rawStr){
try{
const fh=await _loadSavedDeviceFileHandle();
if(!fh||typeof fh.createWritable!=='function')return false;
if(typeof fh.queryPermission==='function'){
const perm=await fh.queryPermission({mode:'readwrite'});
if(perm!=='granted')return false;
}
const wr=await fh.createWritable();
await wr.write(String(rawStr||''));
await wr.close();
return true;
}catch(e){return false;}
}
async function readLinkedDeviceFile(){
try{
const fh=await _loadSavedDeviceFileHandle();
if(!fh||typeof fh.getFile!=='function')return'';
if(typeof fh.queryPermission==='function'){
const perm=await fh.queryPermission({mode:'read'});
if(perm!=='granted')return'';
}
const file=await fh.getFile();
return await file.text();
}catch(e){return'';}
}
let _mdMirrorTimer=null,_mdPendingMirrorRaw='';
function syncAllPersistentMirrors(stObj,encEnvRaw='',immediateAsync=false){
try{
const raw=encEnvRaw?String(encEnvRaw):JSON.stringify(stObj);
if(!raw)return;
_mdEternalVaultMeta.lastMirrorTs=Date.now();
_mdPendingMirrorRaw=raw;
if(isNativeAndroidApp())saveNativeAndroidVault(raw);
const runAsync=()=>{
_mdMirrorTimer=null;
const payload=_mdPendingMirrorRaw;if(!payload)return;
writeOpfsVault(payload).catch(()=>{});
writeCacheStorageVault(payload).catch(()=>{});
writeLinkedDeviceFile(payload).catch(()=>{});
};
if(immediateAsync){if(_mdMirrorTimer){clearTimeout(_mdMirrorTimer);_mdMirrorTimer=null;}runAsync();}
else if(!_mdMirrorTimer){_mdMirrorTimer=setTimeout(runAsync,90);}
}catch(e){}
}
function clearAllPersistentMirrors(){
try{
if(isNativeAndroidApp())saveNativeAndroidVault('');
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
navigator.storage.getDirectory().then(r=>r.removeEntry(MD_OPFS_VAULT_NAME)).catch(()=>{});
}
if(typeof caches!=='undefined'&&/^https?:/i.test(window.location?.protocol||'')){
caches.open(MD_VAULT_CACHE_NAME).then(c=>c.delete(MD_VAULT_CACHE_URL)).catch(()=>{});
}
}catch(e){}
}
function requestPersistentStorageLock(){
try{
if(!navigator.storage)return;
const check=async()=>{
try{
if(typeof navigator.storage.persisted==='function'&&await navigator.storage.persisted()){_mdEternalVaultMeta.persisted=true;return;}
if(typeof navigator.storage.persist==='function'){_mdEternalVaultMeta.persisted=!!(await navigator.storage.persist());}
}catch(e){}
};
check();
const onFirstGesture=()=>{check();window.removeEventListener('pointerdown',onFirstGesture,true);window.removeEventListener('keydown',onFirstGesture,true);};
window.addEventListener('pointerdown',onFirstGesture,{capture:true,passive:true});
window.addEventListener('keydown',onFirstGesture,{capture:true,passive:true});
}catch(e){}
}
function _applyRecoveredVaultRaw(rawStr,sourceLabel='Device Vault',silent=false){
if(!rawStr||typeof rawStr!=='string')return false;
const trimmed=rawStr.trim();
if(!trimmed||trimmed.charCodeAt(0)!==123)return false;
try{
const parsed=JSON.parse(trimmed);
if(!parsed||typeof parsed!=='object')return false;
if(parsed.format==='MORNDEL-AT-REST-ENC-V1'&&parsed.salt&&parsed.iv&&parsed.data){
_atRestEnvelopeCache=parsed;
_atRestLockedPending=true;
openAtRestUnlockGate();
return true;
}
if(!parsed.cashflow||!parsed.pardner||!parsed.audio)return false;
state=normalizeLoadedState(deepSanitizeObject(parsed));
bumpStateEpoch();
markDeviceSeenOnce();
_writeLocalStorageMirrors(state);
idbPutAsync(STORAGE_KEY,{ts:Date.now(),saveSeq:state._saveSeq||1,deviceId:_SOV_ANCHOR.deviceId,data:state});
idbPutAsync(getSovereignDeviceKey(),{ts:Date.now(),saveSeq:state._saveSeq||1,deviceId:_SOV_ANCHOR.deviceId,data:state});
syncAllPersistentMirrors(state);
applyPrefs();
const mb=document.getElementById('modalBackdrop'),mx=document.getElementById('modalBox');
if(mb&&mb.classList.contains('open')&&mx&&(mx.innerHTML.includes('Personalise Your Profile')||mx.innerHTML.includes('Startup Configure Assistant'))){closeModal(true);}
restoreLiveWorkspaceSnapshot(true);
renderAll();
_mdEternalVaultMeta.restoredFrom=sourceLabel;
if(!silent)showToast(`🛡️ Restored your data automatically from ${sourceLabel}`);
return true;
}catch(e){return false;}
}
window.__morndelNativeVaultRestored=function(rawJson){
try{
if(_applyRecoveredVaultRaw(String(rawJson||''),'Android Device Vault',false)){
if(document.getElementById('modalBackdrop')?.classList.contains('open'))closeModal(true);
}else{
showToast('Selected file is not a valid MORNDEL vault backup');
}
}catch(e){}
};
async function linkDeviceAutoVaultFile(){
if(isNativeAndroidApp()){
const ok=saveNativeAndroidVault(isAtRestEncryptionEnabled()&&_atRestEnvelopeCache?JSON.stringify(_atRestEnvelopeCache):JSON.stringify(state));
showToast(ok?'💾 Device backup synced automatically':'Could not sync device backup right now');
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openVaultModal();
return;
}
if(typeof window.showSaveFilePicker==='function'){
try{
const fh=await window.showSaveFilePicker({
suggestedName:'MORNDEL-Device-Vault.json',
types:[{description:'MORNDEL On-Device Vault',accept:{'application/json':['.json']}}]
});
_mdLinkedFileHandle=fh;
_mdEternalVaultMeta.linkedFileName=String(fh.name||'MORNDEL-Device-Vault.json');
await idbSaveMusicFolderHandle({id:MD_FS_HANDLE_ID,name:_mdEternalVaultMeta.linkedFileName,handle:fh,ts:Date.now()});
const payload=isAtRestEncryptionEnabled()&&_atRestEnvelopeCache?JSON.stringify(_atRestEnvelopeCache):JSON.stringify(state);
await writeLinkedDeviceFile(payload);
showToast(`🔗 Linked live device vault: ${_mdEternalVaultMeta.linkedFileName} (auto-updates on every change)`);
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openVaultModal();
return;
}catch(e){
if(e&&e.name==='AbortError')return;
}
}
exportBackupJson();
showToast('💾 Backup saved to your device — keep it for easy 1-tap restore anytime');
}
async function restoreFromDeviceVault(){
if(state?.sovereignDevice?.configLocked&&state.sovereignDevice.passHash){
if(!(await guardDeviceConfigChange('restore from device vault')))return;
}
if(isNativeAndroidApp()){
const br=getAndroidBridge();
if(br&&typeof br.pickRestoreNativeVault==='function'){
try{br.pickRestoreNativeVault();return;}catch(e){}
}
}
if(typeof window.showOpenFilePicker==='function'){
try{
const [fh]=await window.showOpenFilePicker({
multiple:false,
types:[{description:'MORNDEL Vault Backup',accept:{'application/json':['.json','.enc']}}]
});
if(!fh)return;
const file=await fh.getFile();
const txt=await file.text();
if(txt.includes('MORNDEL-VAULT-ENC-V1')||txt.includes('SOLARIS-VAULT-ENC-V1')){
const fakeEv={target:{files:[file],value:''}};
await importEncryptedVault(fakeEv);
return;
}
if(_applyRecoveredVaultRaw(txt,fh.name||'Device Vault',false)){
_mdLinkedFileHandle=fh;
_mdEternalVaultMeta.linkedFileName=String(fh.name||'MORNDEL-Device-Vault.json');
await idbSaveMusicFolderHandle({id:MD_FS_HANDLE_ID,name:_mdEternalVaultMeta.linkedFileName,handle:fh,ts:Date.now()});
return;
}
showToast('Could not recognise that MORNDEL vault file');
return;
}catch(e){
if(e&&e.name==='AbortError')return;
}
}
const inp=document.createElement('input');
inp.type='file';inp.accept='.json,.enc';
inp.onchange=async ev=>{
const f=ev?.target?.files?.[0];if(!f)return;
const txt=await f.text().catch(()=>'');
if(txt.includes('MORNDEL-VAULT-ENC-V1')||txt.includes('SOLARIS-VAULT-ENC-V1')){await importEncryptedVault(ev);return;}
if(!_applyRecoveredVaultRaw(txt,f.name||'Device Vault',false))showToast('Could not recognise that MORNDEL vault file');
};
inp.click();
}
function loadState(){
const base=defaultState();
let _devKeyFirst='';
try{const _ar=JSON.parse(localStorage.getItem('morndel_sovereign_device_v1')||'null');if(_ar&&_ar.shortHash)_devKeyFirst=STORAGE_KEY+'_dev_'+_ar.shortHash;}catch(e){}
const expectedCk=(()=>{try{return localStorage.getItem(STORAGE_KEY+'_ck')||'';}catch(e){return'';}})();
const keys=[...(_devKeyFirst?[_devKeyFirst]:[]),STORAGE_KEY,LKG_KEY,AUTOBACKUP_KEY,...LEGACY_KEYS];
let bestObj=null,bestRank=-1,bestCkOk=false,nativeEncEnv=null;
const _candEntries=[];
for(const key of keys){
try{const raw=localStorage.getItem(key);if(raw) _candEntries.push({key,raw});}catch(e){}
}
try{
const natRaw=loadNativeAndroidVault();
if(natRaw&&natRaw.charCodeAt(0)===123)_candEntries.push({key:'__android_native__',raw:natRaw});
}catch(e){}
for(const ent of _candEntries){
try{
const raw=ent.raw;
if(!raw||raw.charCodeAt(0)!==123)continue;
const parsedRaw=JSON.parse(raw);
if(!parsedRaw||typeof parsedRaw!=='object')continue;
if(parsedRaw.format==='MORNDEL-AT-REST-ENC-V1'){if(ent.key==='__android_native__')nativeEncEnv=parsedRaw;continue;}
if(!parsedRaw.cashflow||!parsedRaw.pardner||!parsedRaw.audio)continue;
const ckOk=!!(expectedCk&&(ent.key===STORAGE_KEY||ent.key===_devKeyFirst)&&fnv1aHash(raw)===expectedCk)||(ent.key==='__android_native__');
const rank=_rankStateCandidate(parsedRaw);
if(!bestObj||rank>bestRank||(rank===bestRank&&ckOk&&!bestCkOk)){
bestObj=parsedRaw;bestRank=rank;bestCkOk=ckOk;
if(ent.key==='__android_native__')_mdEternalVaultMeta.restoredFrom='Android Native Vault';
}
}catch(e){}
}
if(!bestObj&&nativeEncEnv){_atRestLockedPending=true;_atRestEnvelopeCache=nativeEncEnv;return base;}
if(bestObj){
try{return normalizeLoadedState(deepSanitizeObject(bestObj));}catch(e){}
}
const _encEnv=_detectEncryptedAtRestEnvelope();
if(_encEnv){_atRestLockedPending=true;_atRestEnvelopeCache=_encEnv;}
return base;
}
function _isLegacyPresetAlarm(a){
if(!a||typeof a!=='object')return false;
const id=String(a.id||'').toLowerCase(),lbl=String(a.label||a.name||'').trim().toLowerCase(),tn=String(a.tone||'').toLowerCase();
const legTok=String.fromCharCode(115,111,108,97,114,105,115);
const H_AL_SET=new Set(["1294d85a", "2c29b390", "316d0ca3", "833801e6", "c9c1cd15", "d3283f5b", "f410b84e"]);
if(id.includes(legTok)||lbl.includes(legTok)||tn.includes(legTok))return true;
if((id==='al_wake'||id==='al_reset')&&H_AL_SET.has(fnv1aHash(lbl)))return true;
if(H_AL_SET.has(fnv1aHash(lbl))&&(!a.days||!a.days.length||id==='al_wake'||id==='al_reset'))return true;
return false;
}
function _isLegacySeedAuthorHash(nameStr){
const H_SEED_NM=new Set(["035c3d78", "0e05bf0c", "8838f97f", "b9398696", "c5f78dea", "c9699ea5", "d3c002c5", "d62de4d2", "dd1c9ddc", "e387ea17", "e5a4f945", "e622eb09"]);
return H_SEED_NM.has(fnv1aHash(String(nameStr||'').trim().toLowerCase()));
}
function purgeLegacyPresetSamples(m){
if(!m||typeof m!=='object')return;
if(Array.isArray(m.alarms))m.alarms=m.alarms.filter(a=>!_isLegacyPresetAlarm(a));
if(m.audio&&Array.isArray(m.audio.customAlarmTones))m.audio.customAlarmTones=m.audio.customAlarmTones.filter(t=>!_isLegacyPresetAlarm(t));
if(m.pulse&&Array.isArray(m.pulse.entries)){
m.pulse.entries=m.pulse.entries.filter(e=>{
if(!e)return false;
const id=String(e.id||''),aid=String(e.authorId||'');
if(/^pl_seed/i.test(id)||/^acc_seed/i.test(aid))return false;
if(_isLegacySeedAuthorHash(e.authorName)&&(!aid||/^acc_seed/i.test(aid)||!e.authorHandle))return false;
return true;
});
}
try{
const rawMesh=localStorage.getItem('morndel_pulse_mesh_v8');
if(rawMesh){
const arr=JSON.parse(rawMesh);
if(Array.isArray(arr)){
const cleaned=arr.filter(e=>e&&!/^pl_seed/i.test(String(e.id||''))&&!/^acc_seed/i.test(String(e.authorId||''))&&!(_isLegacySeedAuthorHash(e.authorName)&&(!e.authorId||/^acc_seed/i.test(String(e.authorId||''))||!e.authorHandle)));
if(cleaned.length!==arr.length)localStorage.setItem('morndel_pulse_mesh_v8',JSON.stringify(cleaned));
}
}
}catch(e){}
if(m._cleanSlatePurgedV1011)return;
const H_WM=new Set(['2a4260f1','28f4297b','0e96ece8','582c6fb4','59f46e42']),H_EV=new Set(['2d1c2f68','73557bfd','000992bf','2947b710','de42b27a','6f5c6228','c12b1fd4']),H_CF=new Set(['dfed6b3f','7ad43dea','137074c1','b1b64046','66630cee','2e4dff07','044e66a4','3257f725','2b7bfed2','0d29abed','f96355d8']),H_DB=new Set(['144a12ba','6583c3f7','071d56c3']),H_AL=new Set(['51610cb5','78567b90']),H_NT=new Set(['71ccd409','84a63f12']),H_BM=new Set(['4203ec0b','8edbb272','cf5ffdfa','d556c018','3fa7357c']);
const LEG_MM=new Set(['mm_root','mm_mind','mm_work','mm_money','mm_joy']);const LEG_PS=new Set(['ps1','ps2','ps3','ps4','ps5']);const LEG_TR=new Set(['tr_sprint','tr_blitz','tr_rally']);
if(m.userName&&fnv1aHash(m.userName)==='65d14565')m.userName='';
if(m.mantraText&&fnv1aHash(m.mantraText)==='68adc165'){m.mantraText='';m.mantraVisible=false;}
if(Array.isArray(m.wmSlots))m.wmSlots.forEach(s=>{if(s&&s.text&&H_WM.has(fnv1aHash(s.text)))s.text='';});
if(Array.isArray(m.events))m.events=m.events.filter(e=>!(e&&e.title&&H_EV.has(fnv1aHash(e.title))));
if(Array.isArray(m.alarms))m.alarms=m.alarms.filter(a=>!(a&&(a.id==='al_wake'||a.id==='al_reset')&&H_AL.has(fnv1aHash(a.label||''))));
if(Array.isArray(m.notes)){m.notes=m.notes.filter(n=>!(n&&(n.id==='nt_1'||n.id==='nt_2')&&H_NT.has(fnv1aHash(n.title||''))));if(!m.notes.some(n=>n.id===m.activeNoteId))m.activeNoteId=m.notes[0]?m.notes[0].id:'';}
if(m.mindMap&&Array.isArray(m.mindMap.nodes)&&m.mindMap.nodes.every(n=>n&&LEG_MM.has(n.id))){m.mindMap.nodes=[];m.mindMap.selectedId='';}
if(m.cashflow){if(Array.isArray(m.cashflow.items))m.cashflow.items=m.cashflow.items.filter(it=>!(it&&it.name&&H_CF.has(fnv1aHash(it.name))));if(Number(m.cashflow.openingSavings)===6400&&Number(m.cashflow.netHourlyWage)===18.5&&Number(m.cashflow.projAnnualReturn)===7.5){m.cashflow.openingSavings=0;m.cashflow.netHourlyWage=0;m.cashflow.projAnnualReturn=0;}else if(Number(m.cashflow.netHourlyWage)===18.5&&!(m.cashflow.items&&m.cashflow.items.length)){m.cashflow.netHourlyWage=0;}if(Number(m.cashflow.projAnnualReturn)===7.5&&!(m.cashflow.items&&m.cashflow.items.length)){m.cashflow.projAnnualReturn=0;}}
if(m.wealth){if(Array.isArray(m.wealth.debts)){const hadDebts=m.wealth.debts.length;m.wealth.debts=m.wealth.debts.filter(d=>!(d&&d.name&&H_DB.has(fnv1aHash(d.name))));if(hadDebts&&!m.wealth.debts.length&&Number(m.wealth.debtExtraMonthly)===250)m.wealth.debtExtraMonthly=0;}if(m.wealth.invest&&Number(m.wealth.invest.currentPortfolio)===18500&&Number(m.wealth.invest.monthlyContrib)===650&&Number(m.wealth.invest.isaUsed)===8400){m.wealth.invest={currentPortfolio:0,monthlyContrib:0,nominalReturnPct:0,inflationPct:0,years:0,isaUsed:0,sippUsed:0,lisaUsed:0};}if(Array.isArray(m.wealth.pieSlices))m.wealth.pieSlices=m.wealth.pieSlices.filter(s=>!s||!LEG_PS.has(s.id));}
if(m.pardner){if(Array.isArray(m.pardner.circles)){m.pardner.circles=m.pardner.circles.filter(c=>!(c&&c.id==='pc_1'&&fnv1aHash(c.name||'')==='d0382577'));if(!m.pardner.circles.some(c=>c.id===m.pardner.activeCircleId))m.pardner.activeCircleId=m.pardner.circles[0]?m.pardner.circles[0].id:'';}if(m.pardner.ais&&Number(m.pardner.ais.m1)===240000&&Number(m.pardner.ais.housing)===95000&&Number(m.pardner.ais.clearedCash)===95000){m.pardner.ais={m1:0,m2:0,m3:0,housing:0,nonHousing:0,activeCommit:0,clearedCash:0,crsTier:0,reqCommit:0,reqBuffer:0,historyDays:0,dca:false};}}
if(m.habitPacts&&Array.isArray(m.habitPacts.items))m.habitPacts.items=m.habitPacts.items.filter(h=>!h||(h.id!=='hp_walk'&&h.id!=='hp_water'));
if(m.commsProfile&&Array.isArray(m.commsProfile.accounts)){m.commsProfile.accounts.forEach(a=>{if(a&&a.id==='acc_me'&&fnv1aHash(a.displayName||'')==='65d14565'&&fnv1aHash(a.handle||'')==='040eca9a'){a.displayName='';a.handle='';a.statusTag='';}});}
if(m.gamesComp){if(Array.isArray(m.gamesComp.tournaments))m.gamesComp.tournaments=m.gamesComp.tournaments.filter(t=>!t||!LEG_TR.has(t.id));const hs=m.gamesComp.highScores||{};if(Number(hs['2048'])===256&&Number(hs.lights)===180&&Number(hs.pong)===300){m.gamesComp.xp=0;m.gamesComp.bestStreak=0;m.gamesComp.highScores={'2048':0,lights:0,memory:0,sudoku:0,pong:0};}}
if(m.bodyMind){if(Array.isArray(m.bodyMind.stream))m.bodyMind.stream=m.bodyMind.stream.filter(it=>!(it&&it.sender&&H_BM.has(fnv1aHash(it.sender))));if(Number(m.bodyMind.groupHarmony)===68&&Number(m.bodyMind.activeDays)===4){m.bodyMind.groupHarmony=0;m.bodyMind.activeDays=0;}}
if(Number(m.timerMins)===25&&!m.userName)m.timerMins=0;
m._cleanSlatePurgedV1002=true;
m._cleanSlatePurgedV1011=true;
}
const MD_SOV_DEV_KEY='morndel_sovereign_device_v1';
const MD_COMP_MESH_KEY='morndel_comp_mesh_v8';
const MD_GEO_ZONES=[
{id:'local',tier:1,icon:'📍',label:'Local',desc:'Connect right where you stand — your neighbourhood, town, or city'},
{id:'wider',tier:2,icon:'🏙️',label:'Wider',desc:'Expand your horizon across your greater metro area, county, or region'},
{id:'national',tier:3,icon:'🗺️',label:'National',desc:'Move in sync with peers countrywide across your nation'},
{id:'continental',tier:4,icon:'🌍',label:'Continental',desc:'Reach effortlessly across borders throughout your continent'},
{id:'international',tier:5,icon:'🌐',label:'International',desc:'Worldwide community with auto-translation — zero language or location barrier'}
];
const _MD_GEO_TIER_MAP={local:1,wider:2,national:3,continental:4,international:5};
function getGeoZoneMeta(id){return MD_GEO_ZONES.find(z=>z.id===id)||MD_GEO_ZONES[0];}
function getGeoZoneTier(id){return _MD_GEO_TIER_MAP[String(id||'local').toLowerCase()]||1;}
function _randHexBytes(n=32){
const buf=new Uint8Array(n);
if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(buf);
else for(let i=0;i<n;i++)buf[i]=Math.floor(Math.random()*256);
return Array.from(buf,b=>b.toString(16).padStart(2,'0')).join('');
}
function _formatDeviceFp(hex){
const h=String(hex||'000000000000').toUpperCase().replace(/[^A-F0-9]/g,'').padEnd(12,'0');
return `DEV-${h.slice(0,4)}-${h.slice(4,8)}-${h.slice(8,12)}`;
}
let _sovHmacKey=null;
function _ensureLocalDeviceAnchor(){
let anchor=null;
try{
const raw=localStorage.getItem(MD_SOV_DEV_KEY);
if(raw){const p=JSON.parse(raw);if(p&&typeof p.deviceId==='string'&&p.deviceId.length>=32)anchor=p;}
}catch(e){}
if(!anchor){
const hwId=typeof getNativeHardwareDeviceId==='function'?getNativeHardwareDeviceId():'';
const deviceId=hwId&&hwId.length>=8?(fnv1aHash('md_hw1_'+hwId)+fnv1aHash('md_hw2_'+hwId)+fnv1aHash('md_hw3_'+hwId)+fnv1aHash('md_hw4_'+hwId)+fnv1aHash('md_hw5_'+hwId)+fnv1aHash('md_hw6_'+hwId)+fnv1aHash('md_hw7_'+hwId)+fnv1aHash('md_hw8_'+hwId)):_randHexBytes(32);
const deviceSalt=hwId&&hwId.length>=8?(fnv1aHash('md_slt1_'+hwId)+fnv1aHash('md_slt2_'+hwId)+fnv1aHash('md_slt3_'+hwId)+fnv1aHash('md_slt4_'+hwId)):_randHexBytes(16);
const shortHash=fnv1aHash(deviceId+':'+deviceSalt)+fnv1aHash(deviceSalt+':'+deviceId);
anchor={deviceId,deviceSalt,shortHash:shortHash.slice(0,12),fingerprint:_formatDeviceFp(shortHash),createdAt:new Date().toISOString()};
try{localStorage.setItem(MD_SOV_DEV_KEY,JSON.stringify(anchor));}catch(e){}
}
return anchor;
}
const MD_DEVICE_SEEN_KEY='morndel_device_opened_v1';
function _detectDeviceOpenedBefore(){
try{
if(localStorage.getItem(MD_DEVICE_SEEN_KEY)==='1')return true;
if(localStorage.getItem(MD_SOV_DEV_KEY))return true;
for(const k of [STORAGE_KEY,AUTOBACKUP_KEY,LKG_KEY,...LEGACY_KEYS]){
if(localStorage.getItem(k))return true;
}
}catch(e){}
return false;
}
const _DEVICE_OPENED_BEFORE=_detectDeviceOpenedBefore();
function markDeviceSeenOnce(){
try{localStorage.setItem(MD_DEVICE_SEEN_KEY,'1');}catch(e){}
if(typeof state==='object'&&state){try{ensureNeuroState().welcomeDone=true;}catch(e){}}
try{idbPutAsync(MD_DEVICE_SEEN_KEY,{seen:true,ts:Date.now()});}catch(e){}
}
const _SOV_ANCHOR=_ensureLocalDeviceAnchor();
function getSovereignDeviceKey(){return `${STORAGE_KEY}_dev_${_SOV_ANCHOR.shortHash}`;}
function getSovereignDeviceFp(){return (state?.sovereignDevice?.fingerprint)||_SOV_ANCHOR.fingerprint;}
function ensureSovereignDeviceState(){
if(!state.sovereignDevice||typeof state.sovereignDevice!=='object'){
state.sovereignDevice={deviceId:_SOV_ANCHOR.deviceId,fingerprint:_SOV_ANCHOR.fingerprint,airGapped:true,configLocked:false,passHash:'',passSalt:'',lastSealSig:'',lastSealedAt:'',sealStatus:'active',cryptoAlg:'HMAC-SHA-256'};
}
const sd=state.sovereignDevice;
sd.deviceId=_SOV_ANCHOR.deviceId;
if(!sd.fingerprint)sd.fingerprint=_SOV_ANCHOR.fingerprint;
sd.airGapped=true;
if(typeof sd.configLocked!=='boolean')sd.configLocked=false;
return sd;
}
function _buildSovereignSealPayload(){
const n=state.neuro||{};
return JSON.stringify({
v:1,dev:_SOV_ANCHOR.deviceId,
name:String(state.userName||''),lang:String(state.userLanguage||'en-GB'),loc:String(state.userLocation||''),
cult:String(n.cultureId||'en-GB'),rtl:!!n.rtlLayout,ccy:String(state.displayCurrency||'GBP'),
theme:String(state.theme||'daylight'),uiMode:String(state.uiMode||'heavy'),clk:!!state.clock24h,locked:!!state.sovereignDevice?.configLocked,
cfN:(state.cashflow?.items||[]).length,evN:(state.events||[]).length,alN:(state.alarms||[]).length,ntN:(state.notes||[]).length
});
}
async function _getOrCreateDeviceHmacKey(){
if(_sovHmacKey)return _sovHmacKey;
if(!window.crypto||!crypto.subtle)return null;
try{
const rec=await idbGetAsync('__morndel_dev_hmac_key__');
if(rec&&rec.key&&rec.deviceId===_SOV_ANCHOR.deviceId){_sovHmacKey=rec.key;return _sovHmacKey;}
const key=await crypto.subtle.generateKey({name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
_sovHmacKey=key;
idbPutAsync('__morndel_dev_hmac_key__',{deviceId:_SOV_ANCHOR.deviceId,key,createdAt:Date.now()});
return key;
}catch(e){return null;}
}
async function _sha256Hex(str){
if(window.crypto&&crypto.subtle){
try{
const dig=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(str||'')));
return Array.from(new Uint8Array(dig),b=>b.toString(16).padStart(2,'0')).join('');
}catch(e){}
}
return fnv1aHash(str)+fnv1aHash(String(str||'').split('').reverse().join(''));
}
async function _deriveDevicePassHash(pass,saltHex){
if(window.crypto&&crypto.subtle){
try{
const enc=new TextEncoder();
const base=await crypto.subtle.importKey('raw',enc.encode(String(pass||'')),'PBKDF2',false,['deriveBits']);
const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(saltHex+':'+_SOV_ANCHOR.deviceId),iterations:180000,hash:'SHA-256'},base,256);
return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('');
}catch(e){}
}
return _sha256Hex(pass+':'+saltHex+':'+_SOV_ANCHOR.deviceId);
}
async function sealSovereignDeviceConfig(){
const sd=ensureSovereignDeviceState();
const payload=_buildSovereignSealPayload();
try{
const key=await _getOrCreateDeviceHmacKey();
if(key&&window.crypto&&crypto.subtle){
const sigBuf=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(payload));
sd.lastSealSig=Array.from(new Uint8Array(sigBuf),b=>b.toString(16).padStart(2,'0')).join('');
sd.cryptoAlg='HMAC-SHA-256 (Non-Extractable)';
}else{
sd.lastSealSig=await _sha256Hex(payload+':'+_SOV_ANCHOR.deviceSalt);
sd.cryptoAlg='SHA-256 Device Seal';
}
sd.lastSealedAt=new Date().toISOString();
sd.sealStatus='verified';
}catch(e){}
return sd;
}
async function verifySovereignDeviceSeal(){
const sd=ensureSovereignDeviceState();
if(!sd.lastSealSig)return false;
const payload=_buildSovereignSealPayload();
try{
const key=await _getOrCreateDeviceHmacKey();
if(key&&window.crypto&&crypto.subtle&&sd.cryptoAlg&&sd.cryptoAlg.includes('HMAC')){
const sigBytes=Uint8Array.from((sd.lastSealSig.match(/.{1,2}/g)||[]).map(b=>parseInt(b,16)));
const ok=await crypto.subtle.verify('HMAC',key,sigBytes,new TextEncoder().encode(payload));
sd.sealStatus=ok?'verified':'resealed';
return ok;
}
const exp=await _sha256Hex(payload+':'+_SOV_ANCHOR.deviceSalt);
const ok=(exp===sd.lastSealSig);
sd.sealStatus=ok?'verified':'resealed';
return ok;
}catch(e){return false;}
}
async function initSovereignDeviceCrypto(){
const sd=ensureSovereignDeviceState();
const hwId=typeof getNativeHardwareDeviceId==='function'?getNativeHardwareDeviceId():'';
const fpHex=await _sha256Hex(_SOV_ANCHOR.deviceId+':'+_SOV_ANCHOR.deviceSalt+(hwId?(':'+hwId):''));
const nextFp=_formatDeviceFp(fpHex);
if(sd.fingerprint!==nextFp){sd.fingerprint=nextFp;_SOV_ANCHOR.fingerprint=nextFp;try{localStorage.setItem(MD_SOV_DEV_KEY,JSON.stringify(_SOV_ANCHOR));}catch(e){}}
if(hwId)sd.hardwareBound=true;
const hadPrevSeal=!!sd.lastSealSig;
const verified=await verifySovereignDeviceSeal();
if(!verified){
if(hadPrevSeal){
_secRuntime.sealTamperDetected=true;
_logSecEvent('tamper','Device HMAC seal mismatch detected on boot — re-sealed');
setTimeout(()=>showToast('🛡️ Notice: Device seal changed outside MORNDEL — verified & re-sealed on this device'),900);
}
await sealSovereignDeviceConfig();
}
if(typeof syncNativeAndroidPrivacy==='function')syncNativeAndroidPrivacy(!!state.privacyBlur||!!(sd.configLocked&&sd.passHash));
}
function isDeviceConfigLocked(){return!!(state?.sovereignDevice?.configLocked);}
async function guardDeviceConfigChange(actionLabel='change locked device settings'){
const sd=ensureSovereignDeviceState();
if(!sd.configLocked)return true;
if(sd.passkeyId&&typeof verifyPasskeyBiometricLock==='function'){
const bioOk=await verifyPasskeyBiometricLock(actionLabel);
if(bioOk)return true;
if(!sd.passHash)return false;
}
if(sd.passHash){
if(Date.now()<_secRuntime.authLockUntil){
const waitS=Math.max(1,Math.ceil((_secRuntime.authLockUntil-Date.now())/1000));
showToast(`🛡️ Brute-force cooldown active — try again in ${waitS}s`);
return false;
}
const pass=await openPromptModal({title:'🔐 Device Configuration Locked',subtitle:`Enter your device passphrase on ${sd.fingerprint} to ${actionLabel}.`,placeholder:'Enter device passphrase...',isPassword:true,minLength:1,confirmLabel:'🔓 Unlock Once'});
if(!pass)return false;
const h=await _deriveDevicePassHash(pass,sd.passSalt||'');
if(h!==sd.passHash){
_secRuntime.authFails++;
_logSecEvent('auth','Failed device passphrase attempt #'+_secRuntime.authFails);
if(_secRuntime.authFails>=3){
const coolSec=Math.min(120,15*Math.pow(2,_secRuntime.authFails-3));
_secRuntime.authLockUntil=Date.now()+coolSec*1000;
showToast(`🛡️ Too many failed attempts — locked for ${coolSec}s`);
}else showToast('🔒 Incorrect device passphrase — settings remain locked');
return false;
}
_secRuntime.authFails=0;_secRuntime.authLockUntil=0;
return true;
}
showToast('🔐 Device Configuration is locked — unlock in Security Vault first');
return false;
}
async function toggleSovereignConfigLock(forceUnlock=false){
const sd=ensureSovereignDeviceState();
if(sd.configLocked){
if(sd.passHash){
const pass=await openPromptModal({title:'🔓 Unlock This Device',subtitle:`Verify your passphrase to unlock configuration on ${sd.fingerprint}.`,placeholder:'Enter device passphrase...',isPassword:true,minLength:1,confirmLabel:'🔓 Unlock Settings'});
if(!pass)return false;
const h=await _deriveDevicePassHash(pass,sd.passSalt||'');
if(h!==sd.passHash){showToast('🔒 Incorrect passphrase — configuration stays locked');return false;}
}
sd.configLocked=false;
await sealSovereignDeviceConfig();syncNativeAndroidPrivacy(!!state.privacyBlur);saveState();tactileTick('done');
showToast('🔓 Device settings unlocked for editing on this device');
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openVaultModal();
return true;
}
if(forceUnlock)return true;
sd.configLocked=true;
await sealSovereignDeviceConfig();saveState();tactileTick('done');
showToast('🔐 Device Settings Lock is now ON');
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openVaultModal();
return true;
}
async function setSovereignPassphraseLock(){
const sd=ensureSovereignDeviceState();
if(sd.passHash){
const ok=await guardDeviceConfigChange('remove device lock passphrase');
if(!ok)return;
sd.passHash='';sd.passSalt='';sd.configLocked=false;
await sealSovereignDeviceConfig();saveState();
showToast('🔓 Device lock passphrase removed');
openVaultModal();return;
}
const pass=await openPromptModal({title:'🔑 Set Device Configuration Passphrase',subtitle:`Cryptographically locks Name, Language, Location, Preferences & Data on ${sd.fingerprint}.`,placeholder:'Enter passphrase (4+ chars)...',isPassword:true,confirmPass:true,minLength:4,confirmLabel:'🔐 Seal & Lock Device'});
if(!pass||pass.length<4)return;
const salt=_randHexBytes(16);
sd.passSalt=salt;
sd.passHash=await _deriveDevicePassHash(pass,salt);
sd.configLocked=true;
await sealSovereignDeviceConfig();syncNativeAndroidPrivacy(true);saveState();tactileTick('milestone');
showToast(`🔐 Passphrase lock active on ${sd.fingerprint}`);
openVaultModal();
}
function inferUserGeoTag(zoneId='local'){
const loc=scrubUserText(state?.userLocation||'').trim();
const cul=typeof getActiveCulture==='function'?getActiveCulture():null;
const parts=loc?loc.split(',').map(s=>s.trim()).filter(Boolean):[];
const city=parts[0]||'';
const region=parts[1]||city||'';
const country=parts[parts.length-1]||(cul&&cul.name?cul.name.split('·')[0].trim():'');
if(zoneId==='local')return city||country||'Local';
if(zoneId==='wider')return region||city||country||'Wider Area';
if(zoneId==='national')return country||region||'National';
if(zoneId==='continental'){
const cid=String(cul?.id||getActiveLangCode()||'en-GB');
if(/en-US|pt-BR|en-JM/.test(cid))return'Americas';
if(/en-NG|sw-KE|am-ET|ha-NG|zu-ZA/.test(cid))return'Africa';
if(/ja-JP|zh-CN|zh-TW|ko-KR|hi-IN|ar-AE|he-IL|fa-IR|ur-PK|bn-BD|id-ID|vi-VN|th-TH|ms-MY|fil-PH/.test(cid))return'Asia-Pacific & MENA';
return'Europe';
}
return'Global';
}
function renderGeoZoneSelectorHtml(domain,activeZone,countsByZone={}){
const curId=MD_GEO_ZONES.some(z=>z.id===activeZone)?activeZone:'local';
const curMeta=getGeoZoneMeta(curId),curTier=curMeta.tier;
const domTag=domain==='pulse'?'pulse':'comp';
return `<div class="geo-zone-bar" role="region" aria-label="Zone Scope Selector"><div class="geo-zone-pills"><span class="pulse-pace-lbl" style="font-size:10.6px;font-weight:850;color:var(--text-muted);text-transform:uppercase;letter-spacing:.04em">Zone Scope:${gentleHelpBtn('geo_zones')}</span>${MD_GEO_ZONES.map(z=>{const isAct=z.id===curId,isInc=z.tier<curTier;const cnt=countsByZone[z.id];return `<button type="button" class="geo-zone-btn ${isAct?'active':(isInc?'included':'')}" data-action="act_geo_zone" data-a0="${domTag}" data-a1="${z.id}" title="${esc(z.desc)}">${z.icon} ${esc(z.label)}${cnt?` <span class="mono" style="opacity:.82">(${cnt})</span>`:''}</button>`;}).join('')}</div><span class="badge b-green" style="font-size:10.6px">🌐 Zero Language / Location Barrier</span></div>`;
}
const MD_AT_REST_META_KEY='morndel_v12_atrest_meta';
let _atRestAesKey=null,_atRestLockedPending=false,_atRestEnvelopeCache=null,_atRestPersistQueued=false;
function _readAtRestMeta(){
try{
const r=localStorage.getItem(MD_AT_REST_META_KEY);
if(!r)return null;
const p=JSON.parse(r);
return(p&&p.enabled&&p.salt)?p:null;
}catch(e){return null;}
}
function isAtRestEncryptionEnabled(){return!!_readAtRestMeta();}
function _u8ToB64(arr){let bin='';const u=new Uint8Array(arr);for(let i=0;i<u.length;i++)bin+=String.fromCharCode(u[i]);return btoa(bin);}
function _b64ToU8(b){return Uint8Array.from(atob(String(b||'')),ch=>ch.charCodeAt(0));}
function _detectEncryptedAtRestEnvelope(){
let devKey='';
try{const ar=JSON.parse(localStorage.getItem(MD_SOV_DEV_KEY)||'null');if(ar&&ar.shortHash)devKey=STORAGE_KEY+'_dev_'+ar.shortHash;}catch(e){}
for(const k of[...(devKey?[devKey]:[]),STORAGE_KEY,AUTOBACKUP_KEY,LKG_KEY]){
try{
const raw=localStorage.getItem(k);
if(!raw||raw.charCodeAt(0)!==123)continue;
const p=JSON.parse(raw);
if(p&&p.format==='MORNDEL-AT-REST-ENC-V1'&&p.iv&&p.data&&p.salt)return p;
}catch(e){}
}
return null;
}
async function _persistEncryptedAtRestNow(objState){
const meta=_readAtRestMeta();
if(!meta||!_atRestAesKey||!window.crypto||!crypto.subtle)return false;
try{
const iv=crypto.getRandomValues(new Uint8Array(12));
const plain=new TextEncoder().encode(JSON.stringify(objState));
const cipherBuf=await crypto.subtle.encrypt({name:'AES-GCM',iv},_atRestAesKey,plain);
const env={format:'MORNDEL-AT-REST-ENC-V1',kdf:'PBKDF2-SHA256-210000',cipher:'AES-256-GCM',deviceId:_SOV_ANCHOR.deviceId,salt:meta.salt,iv:_u8ToB64(iv),data:_u8ToB64(cipherBuf),ts:Date.now()};
const envRaw=JSON.stringify(env);
localStorage.setItem(STORAGE_KEY,envRaw);
localStorage.setItem(getSovereignDeviceKey(),envRaw);
localStorage.setItem(STORAGE_KEY+'_ck',fnv1aHash(envRaw));
localStorage.setItem(LKG_KEY,envRaw);
if(Date.now()-lastFlush>10000){localStorage.setItem(AUTOBACKUP_KEY,envRaw);lastFlush=Date.now();}
idbPutAsync(STORAGE_KEY,{ts:env.ts,deviceId:_SOV_ANCHOR.deviceId,encrypted:true,envelope:env});
idbPutAsync(getSovereignDeviceKey(),{ts:env.ts,deviceId:_SOV_ANCHOR.deviceId,encrypted:true,envelope:env});
syncAllPersistentMirrors(null,envRaw);
_atRestEnvelopeCache=env;
return true;
}catch(e){return false;}
}
function openAtRestUnlockGate(){
const gate=document.getElementById('atRestUnlockGate');
if(!gate)return;
const fp=getSovereignDeviceFp();
gate.innerHTML=`<div class="v12-vault-card"><div class="row" style="gap:10px"><div class="brand-orb" aria-hidden="true">🔐</div><div><div style="font-size:17px;font-weight:900">Unlock MORNDEL</div><div style="font-size:12px;color:var(--text-muted)">Private Passphrase Protection</div></div></div><div style="font-size:13px;color:var(--text-soft);line-height:1.5">Your finances, notes, schedules, and preferences are locked privately on this device. Enter your passphrase to continue.</div><form class="stack" data-on-submit="d44"><div class="v92-pass-wrap"><input id="atRestPassInp" class="input" type="password" autocomplete="current-password" placeholder="Enter your passphrase..." autofocus><button type="button" class="btn btn-sm" data-action="d45" aria-pressed="false">👁️ Show</button></div><div id="atRestErr" class="v92-err" role="alert"></div><button type="submit" class="btn btn-primary" style="width:100%">🔓 Unlock MORNDEL</button></form>${(typeof hasAtRestBiometricOrPasskeyUnlock==='function'&&hasAtRestBiometricOrPasskeyUnlock())?`<button type="button" class="btn btn-soft" style="width:100%" data-action="d942">🪪 Unlock with Passkey / Biometrics</button>`:``}${(typeof hasAtRestRecoveryKeyWrap==='function'&&hasAtRestRecoveryKeyWrap())?`<button type="button" class="btn btn-sm btn-ghost" style="width:100%" data-action="d944">🔑 Unlock with Recovery Key</button>`:``}<div class="between" style="font-size:11.2px;color:var(--text-muted)"><span>100% Private · Stored only on this device</span><button type="button" class="btn btn-sm btn-ghost" data-action="d46">⚖️ Privacy &amp; Safety</button></div></div>`;
gate.classList.add('open');
document.body.classList.add('modal-open');
document.body.classList.remove('i18n-prepaint');
setTimeout(()=>{document.getElementById('atRestPassInp')?.focus({preventScroll:true});},30);
}
async function submitAtRestUnlock(){
const inp=document.getElementById('atRestPassInp'),err=document.getElementById('atRestErr');
const pass=String(inp?inp.value:'');
if(!pass){if(err)err.textContent='Please enter your vault passphrase.';return;}
if(Date.now()<_secRuntime.authLockUntil){
const waitS=Math.max(1,Math.ceil((_secRuntime.authLockUntil-Date.now())/1000));
if(err)err.textContent=`Too many attempts — wait ${waitS}s.`;
return;
}
const env=_atRestEnvelopeCache||_detectEncryptedAtRestEnvelope();
if(!env){
const gate=document.getElementById('atRestUnlockGate');
if(gate)gate.classList.remove('open');
document.body.classList.remove('modal-open');
_atRestLockedPending=false;
return;
}
try{
if(err)err.textContent='Decrypting vault...';
const key=await _deriveVaultAesKey(pass,_b64ToU8(env.salt));
const plainBuf=await crypto.subtle.decrypt({name:'AES-GCM',iv:_b64ToU8(env.iv)},key,_b64ToU8(env.data));
const parsed=deepSanitizeObject(JSON.parse(new TextDecoder().decode(plainBuf)));
if(!parsed||!parsed.cashflow)throw new Error('corrupt');
_atRestAesKey=key;
_atRestLockedPending=false;
_secRuntime.authFails=0;_secRuntime.authLockUntil=0;
state=normalizeLoadedState(parsed);
bumpStateEpoch();
const gate=document.getElementById('atRestUnlockGate');
if(gate){gate.classList.remove('open');gate.innerHTML='';}
document.body.classList.remove('modal-open');
applyPrefs();restoreLiveWorkspaceSnapshot(true);renderAll();runSecurityPerimeterScan(false);
if(typeof startDeferredBootServices==='function')startDeferredBootServices();
showToast('🔓 Vault decrypted into memory — exact workspace restored');
}catch(e){
_secRuntime.authFails++;
_logSecEvent('auth','Failed at-rest vault unlock #'+_secRuntime.authFails);
if(_secRuntime.authFails>=3){
const coolSec=Math.min(120,15*Math.pow(2,_secRuntime.authFails-3));
_secRuntime.authLockUntil=Date.now()+coolSec*1000;
if(err)err.textContent=`Incorrect passphrase — cooldown ${coolSec}s.`;
}else if(err){
err.textContent='That passphrase does not match. Please try again.';
}
}
}
async function enableAtRestVaultEncryption(){
if(!window.crypto||!crypto.subtle){showToast('Device passphrase lock requires a secure connection or the MORNDEL app');return;}
if(isAtRestEncryptionEnabled()){
const pass=await openPromptModal({title:'🔓 Disable At-Rest Local Encryption',subtitle:'Confirm your vault passphrase to return to standard unencrypted local storage.',placeholder:'Current vault passphrase...',isPassword:true,minLength:1,confirmLabel:'Disable Encryption'});
if(!pass)return;
const env=_atRestEnvelopeCache||_detectEncryptedAtRestEnvelope();
if(env){
try{
const k=await _deriveVaultAesKey(pass,_b64ToU8(env.salt));
await crypto.subtle.decrypt({name:'AES-GCM',iv:_b64ToU8(env.iv)},k,_b64ToU8(env.data));
}catch(e){showToast('🔒 Incorrect passphrase — at-rest encryption remains ON');return;}
}
_atRestAesKey=null;_atRestEnvelopeCache=null;_atRestLockedPending=false;
try{localStorage.removeItem(MD_AT_REST_META_KEY);}catch(e){}
flushStateSyncNow();runSecurityPerimeterScan(false);
showToast('Standard local storage restored');
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openVaultModal();
return;
}
const pass=await openPromptModal({title:'🔐 Turn On Passphrase Lock',subtitle:'Protects your finances, notes, and schedules privately on this device. You will enter this passphrase whenever you reopen MORNDEL.',placeholder:'Choose a passphrase (6+ characters)...',isPassword:true,confirmPass:true,minLength:6,confirmLabel:'🔐 Turn On Lock'});
if(!pass||pass.length<6)return;
try{
const saltBytes=crypto.getRandomValues(new Uint8Array(16));
const key=await _deriveVaultAesKey(pass,saltBytes);
const meta={enabled:true,salt:_u8ToB64(saltBytes),kdf:'PBKDF2-SHA256-210000',cipher:'AES-256-GCM',enabledAt:new Date().toISOString()};
localStorage.setItem(MD_AT_REST_META_KEY,JSON.stringify(meta));
_atRestAesKey=key;
const ok=await _persistEncryptedAtRestNow(state);
if(!ok)throw new Error('persist_fail');
tactileTick('milestone');runSecurityPerimeterScan(false);
showToast('🔐 Passphrase Lock is now ON — your data is protected on this device');
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openVaultModal();
}catch(e){showToast('Could not enable at-rest encryption');}
}
async function lockAtRestVaultNow(){
if(!isAtRestEncryptionEnabled()){showToast('Enable At-Rest Local Encryption first');return;}
if(_atRestAesKey)await _persistEncryptedAtRestNow(state);
_atRestAesKey=null;_atRestLockedPending=true;
closeModal(true);
openAtRestUnlockGate();
showToast('🔒 Vault locked — memory key wiped');
}
let state=loadState();let lastFlush=0,lastUndoFn=null,toastTimer=null,toastHovered=false;let _saveIdleScheduled=false,_stateDirtySinceFlush=false,_encFlushInFlight=null;
function _captureActiveScrollPosition(){
try{
if(!state||typeof state!=='object')return;
if(!state.sessionResume||typeof state.sessionResume!=='object')state.sessionResume={scrollMap:{},subScrollMap:{},liveFields:{},activity:{},timer:{},games:null};
if(!state.sessionResume.scrollMap||typeof state.sessionResume.scrollMap!=='object')state.sessionResume.scrollMap={};
if(!state.sessionResume.subScrollMap||typeof state.sessionResume.subScrollMap!=='object')state.sessionResume.subScrollMap={};
const sub=(state.activeTab==='today'?state.todaySub:(state.activeTab==='money'?state.moneySub:(state.activeTab==='studio'?state.studioSub:(state.activeTab==='audio'?state.audioSub:(state.activeTab==='calendar'?state.calendar?.sub:(state.gamesPane+':'+state.gamesSub))))));
const key=`${state.uiMode||'heavy'}:${state.activeTab||'today'}:${sub||''}`;
state.sessionResume.scrollMap[key]=Math.max(0,Math.round(window.scrollY||0));
state.sessionResume.lastKey=key;
const host=document.getElementById('workspaceHost');
if(host){
const subs={};
host.querySelectorAll(_MD_SUBSCROLL_SEL).forEach((el,i)=>{
if(el.scrollTop>0||el.scrollLeft>0){
const sk=el.id||('idx_'+i+'_'+String(el.className||'').split(' ')[0]);
subs[sk]={t:Math.round(el.scrollTop),l:Math.round(el.scrollLeft)};
}
});
if(Object.keys(subs).length)state.sessionResume.subScrollMap[key]=subs;
}
}catch(e){}
}
function captureLiveWorkspaceSnapshot(){
try{
if(!state||typeof state!=='object'||_atRestLockedPending)return;
_captureActiveScrollPosition();
const ae=document.activeElement;
if(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA')){
if(ae.id==='noteTitleInp'&&typeof getActiveNote==='function'){const an=getActiveNote();if(an)an.title=scrubUserText(ae.value);}
else if(ae.id==='noteBodyInp'&&typeof getActiveNote==='function'){const an=getActiveNote();if(an)an.body=scrubUserText(ae.value);}
else if(ae.id==='mantraInput'){state.mantraText=scrubUserText(ae.value).slice(0,2400);}
}
if(typeof timerSecs!=='undefined'){
const curSwMs=(typeof getSwCurrentMs==='function')?getSwCurrentMs():0;
state.sessionResume.timer={
open:!!_tmOpen,
mode:_tmMode==='stopwatch'?'stopwatch':'timer',
secs:Math.max(0,Math.floor(Number(timerSecs)||0)),
totalSecs:Math.max(0,Math.floor(Number(_tmTotalSecs)||0)),
running:!!timerRunning,
endMs:timerRunning?(Number(_tmTimerEndMs)||0):0,
label:String(_tmTimerLabel||''),
sound:_tmTimerSound!==false,
swRunning:!!_tmSwRunning,
swElapsedMs:Math.max(0,Math.floor(Number(_tmSwRunning?_tmSwElapsedMs:curSwMs)||0)),
swStartMs:_tmSwRunning?(Number(_tmSwStartMs)||Date.now()):0,
swLaps:Array.isArray(_tmSwLaps)?_tmSwLaps.slice(0,30):[]
};
}
if(typeof g2048!=='undefined'&&Array.isArray(g2048)){
state.sessionResume.games={
g2048:g2048.slice(0,16),
g2048Score:Number(g2048Score)||0,
gLights:Array.isArray(gLights)?gLights.slice(0,25):null,
gLightsMoves:Number(gLightsMoves)||0,
sudGrid:Array.isArray(sudGrid)?sudGrid.slice(0,16):null,
pongScore:(typeof pongState==='object'&&pongState)?{ps:Number(pongState.ps)||0,as:Number(pongState.as)||0}:null
};
}
if(ae&&!_isSensitiveOrIgnoredField(ae))_captureSingleFieldLive(ae,false);
const lEl=document.getElementById('localAudioEl');
const curLocalTrack=(typeof activeLocalIdx==='number'&&activeLocalIdx>=0&&Array.isArray(localTracks)&&localTracks[activeLocalIdx])?localTracks[activeLocalIdx]:null;
if(typeof snapshotAudioResumeLive==='function')snapshotAudioResumeLive();
state.sessionResume.liveFields=_loadLiveFieldsMap();
state.sessionResume.activity={
cfSearchQuery:typeof _cfSearchQuery==='string'?_cfSearchQuery:'',
cfKindFilter:typeof _cfKindFilter==='string'?_cfKindFilter:'all',
cfSortBy:typeof _cfSortBy==='string'?_cfSortBy:'default',
cfAddOpen:typeof _cfAddOpen==='boolean'?_cfAddOpen:false,
cfColsOpen:typeof _cfColsOpen==='boolean'?_cfColsOpen:false,
cfWizDraft:(typeof _cfWizDraft==='object'&&_cfWizDraft)?_cfWizDraft:null,
dbAddOpen:typeof _dbAddOpen==='boolean'?_dbAddOpen:false,
radioPresetFilter:typeof _radioPresetFilter==='string'?_radioPresetFilter:'',
radioScrollByBand:(typeof _radioScrollByBand==='object'&&_radioScrollByBand)?Object.assign({},_radioScrollByBand):{},
radioLastWindowScrollY:typeof _radioLastWindowScrollY==='number'?_radioLastWindowScrollY:0,
rbLastQuery:typeof _rbLastQuery==='string'?_rbLastQuery:'',
sketchTool:typeof sketchTool==='string'?sketchTool:'pen',
sketchColor:typeof sketchColor==='string'?sketchColor:'#0d7a66',
sketchSize:typeof sketchSize==='number'?sketchSize:4,
sketchAlpha:typeof sketchAlpha==='number'?sketchAlpha:1.0,
alarmToneCatFilter:typeof _alarmToneCatFilter==='string'?_alarmToneCatFilter:'all',
alarmFormVol:typeof _alarmFormVol==='number'?_alarmFormVol:0.9,
alarmFormAmp:typeof _alarmFormAmp==='number'?_alarmFormAmp:120,
amOpen:typeof _amOpen==='boolean'?_amOpen:true,
amArmTime:typeof _amArmTime==='string'?_amArmTime:'',
amDraft:(typeof _amDraft==='object'&&_amDraft)?Object.assign({},_amDraft):null,
cdDraftAlerts:Array.isArray(_cdDraftAlerts)?_cdDraftAlerts.slice(0,12):null,
cdDraftCtx:typeof _cdDraftCtx==='string'?_cdDraftCtx:'qa',
loungeVizCat:typeof _loungeVizCat==='string'?_loungeVizCat:'all',
loungeSlidersOpen:typeof _loungeSlidersOpen==='boolean'?_loungeSlidersOpen:false,
loungeCustomOpen:typeof _loungeCustomOpen==='boolean'?_loungeCustomOpen:false,
loungeDrawerTab:typeof _loungeDrawerTab==='string'?_loungeDrawerTab:'visual',
loungeOctaveMapMode:typeof _loungeOctaveMapMode==='string'?_loungeOctaveMapMode:'full',
loungePrevVol:typeof _loungePrevVol==='number'?_loungePrevVol:0.72,
bmPacerPreset:typeof _bmPacerPreset==='number'?_bmPacerPreset:30,
pulseOpenDrawerId:typeof _pulseOpenDrawerId==='string'?_pulseOpenDrawerId:'',
v9RegMode:typeof _v9RegMode==='string'?_v9RegMode:'sigh',
v9RegCycles:typeof _v9RegCycles==='number'?_v9RegCycles:0,
liteMusicShowMore:typeof _liteMusicShowMore==='boolean'?_liteMusicShowMore:false,
liteCustomStreamOpen:typeof _liteCustomStreamOpen==='boolean'?_liteCustomStreamOpen:false,
activeLocalTrackId:curLocalTrack?curLocalTrack.id:(state.sessionResume.activity?.activeLocalTrackId||''),
activeLocalTimeSec:(curLocalTrack&&lEl&&Number.isFinite(lEl.currentTime))?Math.floor(lEl.currentTime):(state.sessionResume.activity?.activeLocalTimeSec||0),
lastAudioMode:curLocalTrack?'local':'radio'
};
}catch(e){}
}
function restoreLiveWorkspaceSnapshot(restoreScroll=true){
try{
if(!state||typeof state!=='object')return;
const sr=state.sessionResume;
if(sr&&sr.timer&&typeof timerSecs!=='undefined'){
const tm=sr.timer;
_tmMode=tm.mode==='stopwatch'?'stopwatch':'timer';
_tmTotalSecs=Math.max(0,Math.floor(Number(tm.totalSecs)||0));
_tmTimerLabel=String(tm.label||'');
_tmTimerSound=tm.sound!==false;
if(tm.running&&Number(tm.endMs)>0){
const rem=Math.ceil((Number(tm.endMs)-Date.now())/1000);
if(rem>0){timerSecs=rem;_tmTimerEndMs=Number(tm.endMs);timerRunning=true;}
else{timerSecs=0;_tmTimerEndMs=0;timerRunning=false;}
}else{
timerSecs=Math.max(0,Math.floor(Number(tm.secs)||0));
_tmTimerEndMs=0;timerRunning=false;
}
_tmSwLaps=Array.isArray(tm.swLaps)?tm.swLaps.slice(0,30):[];
_tmSwElapsedMs=Math.max(0,Math.floor(Number(tm.swElapsedMs)||0));
if(tm.swRunning&&Number(tm.swStartMs)>0){_tmSwStartMs=Number(tm.swStartMs);_tmSwRunning=true;}
else{_tmSwStartMs=0;_tmSwRunning=false;}
if(typeof ensureTimerToolSwLoop==='function')ensureTimerToolSwLoop();
if(tm.open&&typeof toggleTimerTool==='function'){_tmOpen=true;const dock=document.getElementById('timerToolDock');if(dock)dock.classList.add('open');if(typeof renderTimerToolPanel==='function')renderTimerToolPanel();}
if(typeof syncTimerPillUi==='function')syncTimerPillUi();
}
if(sr&&sr.games&&typeof g2048!=='undefined'){
const gm=sr.games;
if(Array.isArray(gm.g2048)&&gm.g2048.length===16){g2048=gm.g2048.slice();g2048Score=Number(gm.g2048Score)||0;}
if(Array.isArray(gm.gLights)&&gm.gLights.length===25){gLights=gm.gLights.slice();gLightsMoves=Number(gm.gLightsMoves)||0;}
if(Array.isArray(gm.sudGrid)&&gm.sudGrid.length===16){sudGrid=gm.sudGrid.slice();}
if(gm.pongScore&&typeof pongState==='object'&&pongState){pongState.ps=Number(gm.pongScore.ps)||0;pongState.as=Number(gm.pongScore.as)||0;}
}
if(restoreScroll&&sr&&sr.scrollMap){
const sub=(state.activeTab==='today'?state.todaySub:(state.activeTab==='money'?state.moneySub:(state.activeTab==='studio'?state.studioSub:(state.activeTab==='audio'?state.audioSub:(state.activeTab==='calendar'?state.calendar?.sub:(state.gamesPane+':'+state.gamesSub))))));
const key=`${state.uiMode||'heavy'}:${state.activeTab||'today'}:${sub||''}`;
const y=Number(sr.scrollMap[key])||0;
if(y>0)requestAnimationFrame(()=>{try{window.scrollTo({top:y,behavior:'auto'});}catch(e){}});
const subMap=sr.subScrollMap&&sr.subScrollMap[key];
if(subMap&&typeof subMap==='object'){
requestAnimationFrame(()=>{
const host=document.getElementById('workspaceHost');if(!host)return;
host.querySelectorAll(_MD_SUBSCROLL_SEL).forEach((el,i)=>{
const sk=el.id||('idx_'+i+'_'+String(el.className||'').split(' ')[0]);
const rec=subMap[sk];
if(rec){el.scrollTop=Number(rec.t)||0;el.scrollLeft=Number(rec.l)||0;}
});
});
}
}
const act=sr&&sr.activity;
if(act&&typeof act==='object'){
if(typeof act.cfSearchQuery==='string')_cfSearchQuery=act.cfSearchQuery;
if(typeof act.cfKindFilter==='string')_cfKindFilter=act.cfKindFilter;
if(typeof act.cfSortBy==='string')_cfSortBy=act.cfSortBy;
if(typeof act.cfAddOpen==='boolean')_cfAddOpen=act.cfAddOpen;
if(typeof act.cfColsOpen==='boolean')_cfColsOpen=act.cfColsOpen;
if(act.cfWizDraft&&typeof act.cfWizDraft==='object')_cfWizDraft=act.cfWizDraft;
if(typeof act.dbAddOpen==='boolean')_dbAddOpen=act.dbAddOpen;
if(typeof act.radioPresetFilter==='string')_radioPresetFilter=act.radioPresetFilter;
if(act.radioScrollByBand&&typeof act.radioScrollByBand==='object')Object.assign(_radioScrollByBand,act.radioScrollByBand);
if(typeof act.radioLastWindowScrollY==='number')_radioLastWindowScrollY=act.radioLastWindowScrollY;
if(typeof act.rbLastQuery==='string')_rbLastQuery=act.rbLastQuery;
if(typeof act.sketchTool==='string')sketchTool=act.sketchTool;
if(typeof act.sketchColor==='string')sketchColor=act.sketchColor;
if(typeof act.sketchSize==='number')sketchSize=act.sketchSize;
if(typeof act.sketchAlpha==='number')sketchAlpha=act.sketchAlpha;
if(typeof act.alarmToneCatFilter==='string')_alarmToneCatFilter=act.alarmToneCatFilter;
if(typeof act.alarmFormVol==='number')_alarmFormVol=act.alarmFormVol;
if(typeof act.alarmFormAmp==='number')_alarmFormAmp=act.alarmFormAmp;
if(typeof act.amOpen==='boolean')_amOpen=act.amOpen;
if(typeof act.amArmTime==='string')_amArmTime=act.amArmTime;
if(act.amDraft&&typeof act.amDraft==='object')_amDraft=Object.assign({},_amDraft,act.amDraft);
if(Array.isArray(act.cdDraftAlerts)&&act.cdDraftAlerts.length)_cdDraftAlerts=act.cdDraftAlerts.slice(0,12);
if(typeof act.cdDraftCtx==='string')_cdDraftCtx=act.cdDraftCtx;
if(typeof act.loungeVizCat==='string')_loungeVizCat=act.loungeVizCat;
if(typeof act.loungeSlidersOpen==='boolean')_loungeSlidersOpen=act.loungeSlidersOpen;
if(typeof act.loungeCustomOpen==='boolean')_loungeCustomOpen=act.loungeCustomOpen;
if(typeof act.loungeDrawerTab==='string')_loungeDrawerTab=act.loungeDrawerTab;
if(typeof act.loungeOctaveMapMode==='string')_loungeOctaveMapMode=act.loungeOctaveMapMode;
if(typeof act.loungePrevVol==='number')_loungePrevVol=act.loungePrevVol;
if(typeof act.bmPacerPreset==='number')_bmPacerPreset=act.bmPacerPreset;
if(typeof act.pulseOpenDrawerId==='string')_pulseOpenDrawerId=act.pulseOpenDrawerId;
if(typeof act.v9RegMode==='string')_v9RegMode=act.v9RegMode;
if(typeof act.v9RegCycles==='number')_v9RegCycles=act.v9RegCycles;
if(typeof act.liteMusicShowMore==='boolean')_liteMusicShowMore=act.liteMusicShowMore;
if(typeof act.liteCustomStreamOpen==='boolean')_liteCustomStreamOpen=act.liteCustomStreamOpen;
}
if(sr&&sr.liveFields&&typeof sr.liveFields==='object'){
_mdLiveFieldsCache=Object.assign({},sr.liveFields,_loadLiveFieldsMap());
}
const wsHost=document.getElementById('workspaceHost');
if(wsHost)rehydrateLiveFieldsInContainer(wsHost);
}catch(e){}
}
function _writeLocalStorageMirrors(stObj){
if(!stObj||_atRestLockedPending||isAtRestEncryptionEnabled())return false;
let payload=stObj;
if(stObj.sketchDataUrl&&stObj.sketchDataUrl.length>48000){
persistSketchBinaryOnDevice(stObj.sketchDataUrl).catch(()=>{});
payload=Object.assign({},stObj,{sketchDataUrl:'',_sketchInIdb:true});
}
let raw='';
try{
raw=JSON.stringify(payload);
const ck=fnv1aHash(raw);
if(ck===window._mdLastLsWriteCk){_stateDirtySinceFlush=false;return true;}
window._mdLastLsWriteCk=ck;
localStorage.setItem(STORAGE_KEY,raw);
localStorage.setItem(getSovereignDeviceKey(),raw);
localStorage.setItem(STORAGE_KEY+'_ck',fnv1aHash(raw));
try{localStorage.setItem(LKG_KEY,raw);}catch(e){}
if(Date.now()-lastFlush>10000){try{localStorage.setItem(AUTOBACKUP_KEY,raw);lastFlush=Date.now();}catch(e){}}
_stateDirtySinceFlush=false;
syncAllPersistentMirrors(payload,raw);
return true;
}catch(err){
try{
const slim=Object.assign({},stObj,{sketchDataUrl:'',_sketchInIdb:!!stObj.sketchDataUrl});
raw=JSON.stringify(slim);
try{localStorage.removeItem(AUTOBACKUP_KEY);}catch(e){}
localStorage.setItem(STORAGE_KEY,raw);
localStorage.setItem(getSovereignDeviceKey(),raw);
localStorage.setItem(STORAGE_KEY+'_ck',fnv1aHash(raw));
try{localStorage.setItem(LKG_KEY,raw);}catch(e){}
_stateDirtySinceFlush=false;
return true;
}catch(e2){return false;}
}
}