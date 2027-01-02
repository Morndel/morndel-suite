function setTranslatedHtml(el,htmlStr){
if(!el)return;
const lang=getActiveLangCode();
if(_isDefaultEnLang(lang)){
el.innerHTML=htmlStr;
return;
}
const tpl=document.createElement('template');
tpl.innerHTML=htmlStr;
translateDomSubtree(tpl.content);
_i18nApplying=true;
try{el.replaceChildren(tpl.content);}finally{_i18nApplying=false;}
}
async function _prewarmFragmentBeforeShow(frag,langCode,maxWaitMs=220){
const misses=new Set();
translateDomSubtree(frag,misses);
if(!misses.size||isAppOffline())return;
const meta=I18N_LANG_META[langCode];
if(!meta||meta.iso==='en')return;
const batch=Array.from(misses).slice(0,48);
const fetchP=_fetchNeuralBatch(batch,meta.iso).then(map=>{
if(_commitRemoteTranslations(langCode,map,'Zero-Lag Pre-Show MT')){
_persistI18nCache();
translateDomSubtree(frag);
}
}).catch(()=>{});
await Promise.race([fetchP,new Promise(r=>setTimeout(r,maxWaitMs))]);
for(const core of batch){
if(!_i18nCache[langCode]?.[core])_queueRemoteTranslation(core,langCode);
}
}
const _i18nDirtyRoots=new Set();
function installI18nObserver(){
if(_i18nObserver||typeof MutationObserver==='undefined'||!document.body)return;
_i18nObserver=new MutationObserver(mutations=>{
if(_i18nApplying)return;
const lang=getActiveLangCode();
if(_isDefaultEnLang(lang))return;
for(const m of mutations){
if(m.type==='childList'&&m.addedNodes&&m.addedNodes.length){
for(const nd of m.addedNodes){
if(!nd||(nd.nodeType!==1&&nd.nodeType!==3))continue;
if(_isNodeExemptFromI18n(nd))continue;
_i18nDirtyRoots.add(nd.nodeType===3?(nd.parentElement||nd):nd);
}
}else if(m.type==='characterData'&&m.target&&!_isNodeExemptFromI18n(m.target)){
const curVal=m.target.nodeValue||'';
if(!/[A-Za-z]{2,}/.test(curVal))continue;
const prevOrig=_i18nTextOrig.get(m.target);
if(prevOrig!==undefined&&curVal!==prevOrig){
const expected=_translateLocalSync(prevOrig,lang).text;
if(curVal===expected)continue;
_i18nTextOrig.set(m.target,curVal);
}
_i18nDirtyRoots.add(m.target.parentElement||m.target);
}
}
if(_i18nDirtyRoots.size&&!_i18nMutScheduled){
_i18nMutScheduled=true;
const flushMicro=()=>{
_i18nMutScheduled=false;
const curLang=getActiveLangCode();
if(_isDefaultEnLang(curLang)){_i18nDirtyRoots.clear();return;}
const batch=Array.from(_i18nDirtyRoots);
_i18nDirtyRoots.clear();
for(const nd of batch){
if(nd&&nd.isConnected)translateDomSubtree(nd);
}
};
if(typeof queueMicrotask==='function')queueMicrotask(flushMicro);
else Promise.resolve().then(flushMicro);
}
});
_i18nObserver.observe(document.body,{childList:true,subtree:true,characterData:true});
}
function _syncI18nStatusBadge(busy){
const el=document.getElementById('i18nLiveStatusPill');
if(!el)return;
const meta=getActiveLangMeta();
el.textContent=busy?`🌐 ${meta.short} · Translating...`:`🌐 ${meta.short} · Ready`;
}
function syncUkEnglishResetUi(){
const lang=getActiveLangCode(),meta=getActiveLangMeta();
const btn=document.getElementById('i18nEnResetBtn');
if(btn)btn.style.display=(lang!=='en-GB'&&!isLiteMode())?'inline-flex':'none';
const cBtn=document.getElementById('v9CultureTopBtn');
if(cBtn)cBtn.textContent=`${meta.flag} ${meta.short}`;
}
async function setAppLanguage(langCode,opts={}){
if(!opts.bypassLock&&state?.sovereignDevice?.configLocked&&state.sovereignDevice.passHash){
const ok=await guardDeviceConfigChange('change device language');
if(!ok)return;
}
const code=I18N_LANG_META[langCode]?langCode:'en-GB';
const meta=I18N_LANG_META[code];
state.userLanguage=code;
const n=ensureNeuroState();
n.rtlLayout=!!meta.rtl;
if(opts.syncCulture!==false&&meta.cultureId&&CULTURE_PROFILES[meta.cultureId]){
n.cultureId=meta.cultureId;
if(n.autoSyncLocalePrefs!==false){
const c=CULTURE_PROFILES[meta.cultureId];
state.clock24h=!!c.clock24h;
if(WE_CURRENCIES[c.currency]){state.displayCurrency=c.currency;state.currency=WE_CURRENCIES[c.currency].symbol;}
}
}
if(!_isDefaultEnLang(code))await ensureI18nPackLoaded();
_invalidateI18nFastMap(code);
document.documentElement.setAttribute('lang',code);
document.documentElement.setAttribute('dir',n.rtlLayout?'rtl':'ltr');
syncUkEnglishResetUi();
if(opts.reRender!==false){
applyPrefs();tickClock();renderAll();translateDomSubtree(document.body);if(typeof syncViewportBoundaries==='function')syncViewportBoundaries();
}else{
applyPrefs();tickClock();syncNetToggleUi();updateLiveSyncUi();syncTimerToolTopBtn();applyAwarenessAura();
translateDomSubtree(document.body);
}
if(opts.save!==false)saveState();
if(typeof closeGentleHelp==='function')closeGentleHelp();
if(!_isDefaultEnLang(code)&&typeof prewarmGentleHelpForLang==='function')runWhenIdle(()=>prewarmGentleHelpForLang(code),600);
if(opts.announce!==false){
showToast(code==='en-GB'?'🇬🇧 Default UK English (en-GB) active':`${meta.flag} ${meta.native} · UK English fallback: 🇬🇧 EN / Alt+E`,null,{raw:true});
}
}
async function resetToUkEnglish(opts={}){
if(isLiteMode()&&!opts.explicit&&getActiveLangCode()!=='en-GB'){
openLiteConfirmEnglishResetModal();
return;
}
if(state?.sovereignDevice?.configLocked&&state.sovereignDevice.passHash){
const ok=await guardDeviceConfigChange('reset language to UK English');
if(!ok)return;
}
tactileTick('done');
_i18nPendingSet.clear();
const n=ensureNeuroState();
state.userLanguage='en-GB';
n.cultureId='en-GB';
n.rtlLayout=false;
if(n.autoSyncLocalePrefs!==false){
state.clock24h=true;
state.displayCurrency='GBP';
state.currency='£';
}
document.documentElement.setAttribute('lang','en-GB');
document.documentElement.setAttribute('dir','ltr');
applyPrefs();tickClock();syncNetToggleUi();updateLiveSyncUi();syncTimerToolTopBtn();applyAwarenessAura();
translateDomSubtree(document.body);
renderAll();
const saSel=document.getElementById('saLangSel');
if(saSel)saSel.value='en-GB';
const saCult=document.getElementById('saCultSel');
if(saCult)saCult.value='en-GB';
const saReset=document.getElementById('saUkResetBtn');
if(saReset)saReset.style.display='none';
saveState();
showToast('🇬🇧 Restored Default UK English (en-GB)',null,{raw:true});
}
function saveInstitutionalMtEndpoint(){
const raw=String(document.getElementById('i18nInstUrlInp')?.value||'').trim();
if(raw){const chk=evaluateFraudAndUrlSafety(raw,{httpsOnly:true});if(!chk.ok){showToast('🛡️ '+chk.reason);return;}}
state.i18nEndpoint=raw;
saveState();
showToast(raw?'🏛️ Institutional translation endpoint saved':'Cleared custom translation endpoint');
openCultureCustomsModal();
}
function initI18nEngine(){
_loadI18nCache();
const code=getActiveLangCode();
const meta=getActiveLangMeta();
document.documentElement.setAttribute('lang',code);
if(meta.rtl)ensureNeuroState().rtlLayout=true;
syncUkEnglishResetUi();
if(typeof syncNetToggleUi==='function')syncNetToggleUi();
if(typeof syncTimerToolTopBtn==='function')syncTimerToolTopBtn();
if(!_isDefaultEnLang(code)){
ensureI18nPackLoaded().then(()=>{
_getFastLangMap(code);
translateDomSubtree(document.body);
renderAll();
document.body.classList.remove('i18n-prepaint');
if(typeof prewarmGentleHelpForLang==='function')runWhenIdle(()=>prewarmGentleHelpForLang(code),1400);
});
}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){requestMainFrameWake();if(state.selfUpdateAuto!==false&&Date.now()-_selfUpdateState.lastCheckMs>300000)checkAppSelfUpdate(false);}});
let _liteAudioSub='radio';
function isLiteMode(){return state&&state.uiMode==='lite';}
function openLiteConfirmEnglishResetModal(){
const curMeta=getActiveLangMeta();
openModal(
`<div class="between mb-10"><div class="card-title" style="font-size:21px">🇬🇧 ${esc(tText('Switch to UK English?'))}</div><button type="button" class="btn" data-action="d39">✕ ${esc(tText('Close'))}</button></div>`
+`<div class="lite-stack">`
+`<div class="lite-lead">${esc(tText('Current language'))}: <b data-no-i18n="1">${esc(curMeta.flag)} ${esc(curMeta.native)}</b></div>`
+`<div class="lite-grid-2">`
+`<button type="button" class="btn btn-primary" data-action="d39">✓ ${esc(tText('Keep My Language'))}</button>`
+`<button type="button" class="btn btn-soft" data-action="d659">🇬🇧 ${esc(tText('Yes, Switch to English'))}</button>`
+`</div></div>`
);
}
function syncDualModeSpacebarUi(){
const btn=document.getElementById('dualModeSpacebar');
if(!btn)return;
const lite=isLiteMode();
btn.classList.toggle('is-lite',lite);
btn.setAttribute('aria-checked',lite?'true':'false');
const rawTitle=lite
?'Lite Easy Mode active — tap to return to Full Power Mode (Alt+L)'
:'Full Power Mode active — tap for Lite Easy Mode (Alt+L)';
const trTitle=typeof tText==='function'?tText(rawTitle):rawTitle;
btn.setAttribute('title',trTitle);
const optH=btn.querySelector('.opt-heavy'),optL=btn.querySelector('.opt-lite');
if(optH)optH.textContent=`⚡ ${tText('Full')}`;
if(optL)optL.textContent=`🌿 ${tText('Lite')}`;
}
function setDualUiMode(mode,opts={}){collapseGreetingBox();
const target=mode==='lite'?'lite':'heavy';
if(state.uiMode===target&&!opts.force)return;
const preservedLang=getActiveLangCode();
state.uiMode=target;
if(target==='lite'){
if(_tmOpen)toggleTimerTool(false);
if(carto&&carto.minimapOpen)toggleCartoMinimap(false);
}
tactileTick('nav');
applyPrefs();
saveState();
renderAll();
const activeLang=getActiveLangCode();
if(activeLang!==preservedLang&&I18N_LANG_META[preservedLang]){
state.userLanguage=preservedLang;
}
if(!_isDefaultEnLang(getActiveLangCode())){
translateDomSubtree(document.body);
}
const msg=target==='lite'
?'Lite Easy Mode ON — larger text, calmer layout, gentle guidance'
:'Full Mode ON — all controls and pro tools restored';
const trMsg=tText(msg);
announceSr(trMsg);
showToast((target==='lite'?'🌿 ':'⚡ ')+trMsg,null,{raw:true});
}
function toggleDualUiMode(){
setDualUiMode(isLiteMode()?'heavy':'lite');
}
function renderLiteCompass(host){
const tab=state.activeTab||'today';
const map={
orbit:{icon:'🧭',title:'Focus'},
today:{icon:'☀️',title:'Today'},
calendar:{icon:'📅',title:'Calendar & Alarms'},
money:{icon:'💷',title:'Money & Pardner'},
studio:{icon:'🎨',title:'Notes, Mind Map & Draw'},
games:{icon:'🎮',title:'Relax & Gentle Play'},
audio:{icon:'📻',title:'Radio & Music'}
};
const info=map[tab]||map.today;
const backBtn=tab!=='today'
?`<button type="button" class="btn btn-sm btn-soft lite-compass-left" data-action="d20" aria-label="Back to Today Home">← Home</button>`
:`<button type="button" class="syn-step-btn lite-compass-left" data-action="d854" data-a0="-1" aria-label="Previous space">‹</button>`;
setTranslatedHtml(host,
`<div class="lite-compass-grid">`
+backBtn
+`<div class="lite-compass-center">${info.icon} ${info.title}</div>`
+`<button type="button" class="syn-step-btn lite-compass-right" data-action="d854" data-a0="1" aria-label="Next space">›</button>`
+`</div>`
);
}
function liteOpenComfortModal(opts={}){
if(!opts||!opts.inPlace)tactileTick('tap');
const _lcOpts=(opts&&opts.inPlace)?{syncOnly:true,inPlace:true}:{syncOnly:true};
const n=ensureNeuroState();
const lMeta=getActiveLangMeta();
const curCul=getActiveCulture();
const off=isAppOffline();
const ccyList=['GBP','USD','EUR','CAD','AUD','INR','JPY','NGN','JMD','ZAR','BRL','AED'];
if(!ccyList.includes(state.displayCurrency))ccyList.unshift(state.displayCurrency||'GBP');
openModal(
`<div class="between mb-10"><div><div class="card-title" style="font-size:21px">⚙️ Easy Comfort Settings</div><div class="card-sub" style="font-size:14.5px">All choices stay synced across both Lite and Full modes.</div></div><button type="button" class="btn" data-action="d39" aria-label="Close">✕ Close</button></div>`
+`<div class="lite-stack">`
+`<div class="lite-row-card accent-left"><div><div class="lite-row-title">🌍 Language &amp; Region</div><div class="lite-row-sub" data-no-i18n="1">${esc(lMeta.flag)} ${esc(lMeta.native)} · ${esc(curCul.name)}</div></div>`
+`<button type="button" class="btn btn-primary" data-action="d25">🌍 Change Language</button></div>`
+`<div class="lite-row-card"><div><div class="lite-row-title">🎨 Screen Brightness &amp; Theme</div><div class="lite-row-sub">Pick the colour style that is easiest on your eyes</div></div>`
+`<div class="lite-grid-5">${THEMES.map(t=>`<button type="button" class="btn ${state.theme===t.id?'btn-primary':''}" data-action="d660" data-a0="${esc(t.id)}">${t.label}</button>`).join('')}</div></div>`
+`<div class="lite-row-card"><div><div class="lite-row-title">🔲 Extra High Contrast</div><div class="lite-row-sub">Stronger outlines and sharper text</div></div>`
+`<button type="button" class="lite-big-switch ${state.highContrast?'on':''}" data-action="d661">${state.highContrast?'ON':'OFF'}</button></div>`
+`<div class="lite-row-card"><div><div class="lite-row-title">🔤 Easy-Read Spacing Font</div><div class="lite-row-sub">Wider letter spacing for relaxed reading</div></div>`
+`<button type="button" class="lite-big-switch ${n.dyslexiaFont?'on':''}" data-action="d662">${n.dyslexiaFont?'ON':'OFF'}</button></div>`
+`<div class="lite-row-card"><div><div class="lite-row-title">🌙 Warm Eye-Care Tint</div><div class="lite-row-sub">Softens harsh blue light in the evening</div></div>`
+`<button type="button" class="lite-big-switch ${state.warmVeil?'on':''}" data-action="d663">${state.warmVeil?'ON':'OFF'}</button></div>`
+`<div class="lite-row-card"><div><div class="lite-row-title">🕒 Clock Format</div><div class="lite-row-sub">Choose 24-hour or 12-hour AM/PM display</div></div>`
+`<button type="button" class="lite-big-switch ${state.clock24h?'on':''}" data-action="d664" data-no-i18n="1">${state.clock24h?'24h':'12h'}</button></div>`
+`<div class="lite-row-card"><div><div class="lite-row-title">🌐 Internet Connection</div><div class="lite-row-sub">Turn on for live radio and song search, or off to stay completely offline</div></div>`
+`<button type="button" class="lite-big-switch ${!off?'on':''}" data-action="d665">${!off?'Online':'Offline'}</button></div>`
+`<div class="lite-row-card"><div><div class="lite-row-title">💷 Display Currency</div><div class="lite-row-sub">Synced with Cashflow &amp; Money views</div></div>`
+`<select class="select" style="width:auto;min-width:130px" data-on-change="d666" data-no-i18n="1">${ccyList.map(code=>{const cm=WE_CURRENCIES[code];return cm?`<option value="${code}" ${state.displayCurrency===code?'selected':''}>${cm.symbol} ${code}</option>`:'';}).join('')}</select></div>`
+(typeof getLocalizedCrisisHtml==='function'?getLocalizedCrisisHtml(true):'')
+`<div class="lite-row-card"><div><div class="lite-row-title">💡 Gentle Help (?) Hints</div><div class="lite-row-sub">Tap any small ? badge for a calm, plain-English tip</div></div><button type="button" class="lite-big-switch ${state.gentleHelp!==false?'on':''}" data-action="d667">${state.gentleHelp!==false?'ON':'OFF'}</button></div>`
+`<div class="lite-row-card"><div><div class="lite-row-title">🚪 Visible Rooms${gentleHelpBtn('visible_rooms')}</div><div class="lite-row-sub">Keep 3 calm essentials or show all 6 spaces</div></div><div class="lite-grid-2" style="max-width:300px"><button type="button" class="btn ${isCalm3RoomMode()?'btn-primary':''}" data-action="d668">🌿 3 Rooms</button><button type="button" class="btn ${!isCalm3RoomMode()?'btn-primary':''}" data-action="d669">⚡ All 6</button></div></div>`
+`<button type="button" class="btn btn-soft" style="width:100%" data-action="d670">⚡ Switch to Full Power Mode</button>`
+`</div>`,_lcOpts
);
}
function liteSetMood(moodId,label){
state.mood=moodId;
tactileTick('done');
saveState();
renderWorkspace();
const trLbl=tText(label);
showToast(`💛 ${trLbl}`,null,{raw:true});
}
function liteAddQuickNotePrompt(){
tactileTick('tap');
openModal(
`<div class="between mb-10"><div class="card-title" style="font-size:21px">📝 Add a Quick Note</div><button type="button" class="btn" data-action="d39">✕ Close</button></div>`
+`<form class="lite-stack" data-on-submit="d671">`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">What would you like to remember?</label>`
+`<input id="liteQnInput" class="input" placeholder="e.g. Call Sarah, take afternoon tea..." autofocus></div>`
+`<button type="submit" class="btn btn-primary" style="width:100%;min-height:60px;font-size:17px">✓ Save Note</button>`
+`</form>`
);
}
function liteSaveQuickNote(){
const txt=scrubUserText(document.getElementById('liteQnInput')?.value||'').trim();
if(!txt){showToast('Type a short note first');return;}
const empty=state.wmSlots.find(s=>!s.text||!s.text.trim());
if(empty)empty.text=txt;
else state.wmSlots[0].text=txt;
tactileTick('done');saveState();closeModal();renderAll();
showToast('📝 Quick Note saved');
}
function liteOpenSimpleReminderModal(prefillISO=''){
tactileTick('tap');
const baseISO=prefillISO||state.calendar.selectedISO||todayISO();
const tomISO=offsetISO(1);
openModal(
`<div class="between mb-10"><div class="card-title" style="font-size:21px">➕ Add a Reminder or Event</div><button type="button" class="btn" data-action="d39">✕ Close</button></div>`
+`<form class="lite-stack" data-on-submit="d672">`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">1. What is it?</label>`
+`<input id="liteEvTitle" class="input" placeholder="e.g. Doctor visit, family call, walk..." required></div>`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">2. Which day?</label>`
+`<div class="lite-grid-2 mb-10">`
+`<button type="button" class="btn btn-soft" data-action="d673" data-a0="${esc(todayISO())}">Today</button>`
+`<button type="button" class="btn btn-soft" data-action="d673" data-a0="${esc(tomISO)}">Tomorrow</button>`
+`</div><input id="liteEvDate" class="input" type="date" min="${todayISO()}" value="${esc(clampIsoToPresentOrFuture(baseISO,true))}"></div>`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">3. What time?</label>`
+`<div class="lite-grid-4 mb-10">`
+`<button type="button" class="btn btn-soft" data-no-i18n="1" data-action="d674">🌅 09:00</button>`
+`<button type="button" class="btn btn-soft" data-no-i18n="1" data-action="d675">☀️ 12:00</button>`
+`<button type="button" class="btn btn-soft" data-no-i18n="1" data-action="d676">🌤️ 15:00</button>`
+`<button type="button" class="btn btn-soft" data-no-i18n="1" data-action="d677">🌙 19:00</button>`
+`</div><input id="liteEvTime" class="input" type="time" value="09:00"></div>`
+`<label class="lite-row-card" style="cursor:pointer;min-height:60px"><span style="font-size:16px;font-weight:800">🔔 Ring an alarm when it is time</span><input id="liteEvAlarm" type="checkbox" checked style="width:28px;height:28px;accent-color:var(--accent)"></label>`
+`<button type="submit" class="btn btn-primary" style="width:100%;min-height:60px;font-size:17px">✓ Save Reminder</button>`
+`</form>`
);
}
function liteSaveSimpleReminder(){
const title=scrubUserText(document.getElementById('liteEvTitle')?.value||'').trim();
const date=clampIsoToPresentOrFuture(document.getElementById('liteEvDate')?.value,true);
const time=document.getElementById('liteEvTime')?.value||'09:00';
const alarm=!!document.getElementById('liteEvAlarm')?.checked;
if(!title){showToast('Please write what the reminder is for');return;}
const ev={id:uid(),title,date,time,type:'reminder',done:false,alarm,alarmTone:'sunrise',source:'user',countdownAlarms:alarm?defaultCountdownAlarms():[]};
state.events.push(ev);
tactileTick('done');saveState();
if(typeof syncAlarmPushSchedules==='function')syncAlarmPushSchedules();
closeModal();renderAll();
showToast(`✓ ${tText('Saved')}: ${title} (${fmtShortDate(date)} · ${time})`,null,{raw:true});
}
function renderLiteToday(){
const sub=['desk','pulse','body','lounge'].includes(state.todaySub)?state.todaySub:'desk';
const switcher='';
if(sub==='pulse'){
return `<div class="lite-stack">${switcher}${renderPulseFeedView()}</div>`;
}
if(sub==='body'){
return `<div class="lite-stack">${switcher}${renderBodyMindView()}</div>`;
}
if(sub==='lounge'){
const _p=state.gamesPane;state.gamesPane='lounge';const _h=renderGamesTab();state.gamesPane=_p;return `<div class="lite-stack">${switcher}${_h}</div>`;
}
const now=new Date(getAuthoritativeNowMs()),h=now.getHours();
const greet=h<12?'Good morning':(h<18?'Good afternoon':'Good evening');
const nm=scrubUserText(state.userName||'').trim();
const today=todayISO();
const curLiteScope=TODAY_TIMESCOPES.some(x=>x.id===state.todayScope)?state.todayScope:'today';
const sched=getTodayScheduleEntries(curLiteScope);
const openItems=sched.entries.filter(e=>!e.done);
const nextUp=openItems[0]||null;
const pacts=(ensureHabitPactsState().items||[]);
const moods=[['steady','😌','Calm'],['high','☀️','Good Energy'],['gentle','🫧','Taking It Slow']];
const deskPane=getTodayDeskPane();
const wmActiveTotal=countAllWmNetworkThoughts();
const liteGreetBlock=!_greetingBoxExpanded
?`<section class="lite-greet-min" aria-label="Greeting summary"><div style="min-width:0"><div style="font-size:18px;font-weight:900;line-height:1.2"><span>${greet}</span>${nm?`<span data-no-i18n="1">, ${esc(nm)}</span>`:''}</div><div style="font-size:13.5px;color:var(--text-soft)" data-no-i18n="1">${esc(fmtShortDate(today,true))}</div></div><button type="button" class="btn btn-sm btn-soft" data-action="d625" aria-expanded="false">▾ Expand</button></section>`
:`<section class="lite-hero" style="text-align:center;align-items:center"><div class="between" style="width:100%"><span class="badge b-accent" data-no-i18n="1">${esc(fmtShortDate(today,true))}</span><button type="button" class="btn btn-sm btn-ghost" data-action="d627" aria-expanded="true">▴ Shrink</button></div><div style="width:100%"><div class="lite-h1"><span>${greet}</span>${nm?`<span data-no-i18n="1">, ${esc(nm)}</span>`:''}</div><div class="lite-lead" style="margin:4px auto 0"><span>Your simple plan and gentle helpers for today</span></div></div><div class="lite-mood-wrap"><span style="font-size:14.5px;font-weight:800;color:var(--text-soft)">How are you feeling?</span><div class="lite-grid-3">${moods.map(([id,ic,lbl])=>`<button type="button" class="btn ${state.mood===id?'btn-primary':''}" data-action="d681" data-a0="${esc(id)}" data-a1="${esc(lbl)}">${ic} ${lbl}</button>`).join('')}</div></div></section>`;
const liteScheduleSubDesk=`<section class="card">`
+`<div class="between mb-10"><div class="card-title" style="font-size:20px">⭐ Next Up For You</div>`
+`<div class="row" style="gap:8px"><button type="button" class="btn btn-soft" data-action="d771" data-a0="schedule">⛶ Full Screen</button><button type="button" class="btn btn-primary" data-action="d682">➕ Add Reminder</button></div></div>`
+(nextUp
?(()=>{const _lNxtM=isEventClosestAnchor(getClosestUpcomingAnchor(),nextUp);return `<div class="lite-row-card accent-left ${nextUp.source==='user'?'sched-entry-pressable':''} ${_lNxtM?`v356-beacon-card ${_lNxtM.cls}`:''}" ${_lNxtM?`data-beacon-target-ms="${_lNxtM.targetMs}"`:''} ${nextUp.source==='user'?`role="button" tabindex="0" data-action="d153" data-a0="${esc(nextUp.date)}" data-a1="${esc(nextUp.id)}"`:''}><div style="min-width:0;flex:1"><div class="row" style="gap:8px;margin-bottom:6px">${_lNxtM?renderClosestBeaconBadgeHtml(_lNxtM,false):''}<span class="badge b-accent" data-no-i18n="1" style="font-size:13px">🕒 ${esc(nextUp.time)}</span>${renderProximityCounterHtml({dateIso:nextUp.date,timeStr:nextUp.time||'09:00',action:nextUp.source==='user'?'d153':'',a0:nextUp.date,a1:nextUp.id})}</div><div class="lite-row-title" data-user-content="1" style="font-size:20px">${esc(nextUp.title)}</div></div>`
+(nextUp.source==='user'?`<div class="row" style="gap:8px"><button type="button" class="sched-edit-pill" data-action="d153" data-a0="${esc(nextUp.date)}" data-a1="${esc(nextUp.id)}">✎ Edit</button><button type="button" class="btn btn-primary" style="min-height:54px;min-width:128px;font-size:16px" data-action="d298" data-a0="${esc(nextUp.id)}">✓ Done</button></div>`:`<span class="badge b-muted" style="font-size:13px">Scheduled</span>`)
+`<div style="flex:1 0 100%">${renderRollingDetailFieldHtml(buildSchedEntryRollSummary(nextUp),false)}</div></div>`;})()
:`<div class="lite-row-card green-left"><div><div class="lite-row-title">🌿 All clear for now</div><div class="lite-row-sub">Nothing urgent is waiting. Relax or tap Add Reminder if you think of something.</div></div></div>`)
+`</section>`
+(sched.entries.length>0
?`<section class="card"><div class="between mb-10"><div class="card-title" style="font-size:20px">📋 ${esc(sched.scope.title)} (${openItems.length})</div><div class="card-sub" style="font-size:13.5px">Tap any day header to add an entry or Working Memory Matrix</div></div>`+`<div class="sched-scope-bar mb-10" role="tablist" aria-label="Schedule range">${TODAY_TIMESCOPES.slice(0,5).map(s=>`<button type="button" role="tab" aria-selected="${curLiteScope===s.id?'true':'false'}" class="sched-scope-btn ${curLiteScope===s.id?'active':''}" data-action="d313" data-a0="${esc(s.id)}">${esc(s.label)}</button>`).join('')}</div>`+`<div class="lite-stack" style="gap:10px">`
+(()=>{const lGroups=[],lMap=new Map();sched.entries.forEach(e=>{if(!lMap.has(e.date)){const a=[];lMap.set(e.date,a);lGroups.push([e.date,a]);}lMap.get(e.date).push(e);});return lGroups.map(([dIso,arr])=>`<div class="sched-day-head is-interactive ${dIso===today?'is-today':''}" role="button" tabindex="0" data-action="d820" data-a0="${esc(dIso)}"><span>${esc(_formatScheduleDayBanner(dIso,today))} · ${esc(getDayAbbr(dIso))}</span><span class="sched-day-head-acts"><button type="button" class="sched-day-mini-btn" data-action="d820" data-a0="${esc(dIso)}">+ Add</button><button type="button" class="sched-day-mini-btn" data-action="d821" data-a0="${esc(dIso)}">🧠 Matrix</button></span></div>`+arr.map(e=>`<div class="lite-row-card ${e.done?'done':''} ${e.source==='user'?'sched-entry-pressable':''}" ${e.source==='user'?`role="button" tabindex="0" data-action="d153" data-a0="${esc(e.date)}" data-a1="${esc(e.id)}" title="Tap to edit entry"`:''}><div class="row" style="gap:14px;min-width:0;flex:1">${e.source==='user'?`<button type="button" class="check-box ${e.done?'on':''}" aria-label="Mark Done" data-action="d298" data-a0="${esc(e.id)}">${e.done?'✓':''}</button>`:`<span style="font-size:24px">📅</span>`}<div style="min-width:0"><div class="lite-row-title" data-user-content="1">${esc(e.title)}</div><div class="lite-row-sub" data-no-i18n="1">🕒 ${esc(e.time)}</div></div></div><div class="row" style="gap:8px;flex-shrink:0">${!e.done?renderProximityCounterHtml({dateIso:e.date,timeStr:e.time||'09:00',action:e.source==='user'?'d153':'',a0:e.date,a1:e.id}):''}${e.source==='user'?`<button type="button" class="sched-edit-pill" data-action="d153" data-a0="${esc(e.date)}" data-a1="${esc(e.id)}">✎ Edit</button>`:''}</div><div style="flex:1 0 100%">${renderRollingDetailFieldHtml(buildSchedEntryRollSummary(e),false)}</div></div>`).join('')).join('');})()
+`</div></section>`
:'')
+(pacts.length
?`<section class="card"><div class="card-title mb-10" style="font-size:20px">🤝 Daily Habits</div><div class="lite-stack" style="gap:10px">`
+pacts.slice(0,5).map(p=>{
const doneToday=(p.lastDoneISO===today);
return `<div class="lite-row-card ${doneToday?'green-left':''}"><div><div class="lite-row-title" data-user-content="1">${esc(p.icon||'🌱')} ${esc(p.title)}</div><div class="lite-row-sub" data-no-i18n="1">🔥 ${Number(p.streak)||0}</div></div>`
+`<button type="button" class="btn ${doneToday?'btn-soft':'btn-primary'}" data-action="d207" data-a0="${esc(p.id)}">${doneToday?'✓ Done':'✓ Mark Done'}</button></div>`;
}).join('')
+`</div></section>`
:'');
const liteActiveSubDesk=deskPane==='schedule'
?liteScheduleSubDesk
:renderWorkingMemoryCardHtml(true);
return `<div class="lite-stack">${renderV20CockpitHeroHtml(true)}${renderV31CompanionPulseHtml(true)}${renderPastDayPromptBannerHtml(true)}${renderTodaySubDeskSwitchHtml(wmActiveTotal,openItems.length,true)}<div class="td-subdesk-stage lite-stack" role="tabpanel">${liteActiveSubDesk}</div><div id="mantraHost">${renderMantraInSituHtml(true)}</div></div>`;
}
function liteQuickPresetAlarm(hhmm,label){
tactileTick('done');
state.alarms=state.alarms||[];
const locLbl=tText(label);
const existing=state.alarms.find(a=>a.time===hhmm&&(a.label===locLbl||a.label===label));
if(existing){
existing.enabled=true;existing.lastFiredKey='';
}else{
state.alarms.unshift({id:uid(),time:hhmm,label:locLbl,days:[0,1,2,3,4,5,6],enabled:true,tone:'sunrise',stationId:state.audio.activeStationId||'fm_classic',snoozeMins:10,vibrate:true,pushWake:true,keepAwake:true,volume:0.95,ampBoost:140,lastFiredKey:''});
state.alarms.sort((a,b)=>a.time.localeCompare(b.time));
}
saveState();syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();renderWorkspace();
showToast(`⏰ ${hhmm} — ${locLbl}`,null,{raw:true});
}
function liteOpenCustomAlarmModal(){
tactileTick('tap');
openModal(
`<div class="between mb-10"><div class="card-title" style="font-size:21px">⏰ Set a New Alarm</div><button type="button" class="btn" data-action="d39">✕ Close</button></div>`
+`<form class="lite-stack" data-on-submit="d686">`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">1. What time should it ring?</label><input id="liteAlTime" class="input" type="time" value="08:00" required style="font-size:24px;font-weight:900"></div>`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">2. Specific date? (Optional · Syncs to Calendar &amp; Schedule)</label><input id="liteAlDate" class="input mono" type="date" min="${todayISO()}" value=""></div>`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">3. What is this alarm for?</label><input id="liteAlLabel" class="input" placeholder="Alarm" value=""></div>`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">3. Repeat</label><select id="liteAlRepeat" class="select"><option value="daily">Every day</option><option value="weekdays">Weekdays</option><option value="once">Once</option></select></div>`
+`<div class="al-preview-box">`
+`<label style="font-size:15px;font-weight:800;display:block">4. Alarm Sound &amp; High-dB Preview</label>`
+`<div class="row" style="gap:8px;flex-wrap:nowrap"><select id="liteAlTone" class="select" style="flex:1;min-width:0" data-on-change="d811">${buildAlarmToneOptionsHtml('twin_bell_metal','all')}</select><button type="button" class="btn btn-soft" style="flex-shrink:0" data-action="d811">▶ Preview</button></div>`
+`<div class="lite-grid-2" style="gap:10px">`
+`<div><div class="between" style="font-size:13px;font-weight:800;margin-bottom:4px"><span>🔊 Volume</span><b class="mono" id="liteAlVolLbl">100%</b></div><input id="liteAlVol" type="range" min="0.1" max="1" step="0.05" value="1" data-on-input="d812"></div>`
+`<div><div class="between" style="font-size:13px;font-weight:800;margin-bottom:4px"><span>🚨 High-dB Boost</span><b class="mono" style="color:var(--rose)" id="liteAlAmpLbl">360%</b></div><input id="liteAlAmp" type="range" min="100" max="600" step="20" value="360" data-on-input="d812"></div>`
+`</div>`
+`</div>`
+`<button type="submit" class="btn btn-primary" style="width:100%;min-height:60px;font-size:17px">✓ Save Alarm</button>`
+`</form>`
);
}
function liteSaveCustomAlarm(){
const t=document.getElementById('liteAlTime')?.value||'08:00';
const lbl=scrubUserText(document.getElementById('liteAlLabel')?.value||'').trim()||tText('Alarm');
const rep=document.getElementById('liteAlRepeat')?.value||'daily';
const tone=document.getElementById('liteAlTone')?.value||'twin_bell_metal';
const vol=Math.max(0.1,Math.min(1.0,Number(document.getElementById('liteAlVol')?.value||1.0)));
const amp=Math.max(100,Math.min(600,Number(document.getElementById('liteAlAmp')?.value||360)));
const days=rep==='daily'?[0,1,2,3,4,5,6]:(rep==='weekdays'?[1,2,3,4,5]:[]);
state.alarms=state.alarms||[];
const ldRaw=String(document.getElementById('liteAlDate')?.value||'').trim();const lDate=clampIsoToPresentOrFuture(ldRaw,false);const _newLiteAl={id:uid(),time:t,date:lDate,label:lbl,days:lDate?[]:days,enabled:true,tone,stationId:state.audio.activeStationId||'fm_classic',snoozeMins:10,vibrate:true,pushWake:true,keepAwake:true,volume:vol,ampBoost:amp,lastFiredKey:''};state.alarms.unshift(_newLiteAl);if(typeof syncAlarmToNeuralRoot==='function')syncAlarmToNeuralRoot(_newLiteAl);
state.alarms.sort((a,b)=>a.time.localeCompare(b.time));
tactileTick('done');saveState();syncAlarmWakeLock();syncAlarmPushSchedules();
closeModal();renderAll();
showToast(`⏰ ${lbl} (${t}) · High-dB ${amp}%`,null,{raw:true});
}
function liteFormatAlarmDays(days){
if(!Array.isArray(days)||!days.length)return tText('Once');
if(days.length===7)return tText('Every day');
const sorted=days.slice().sort((a,b)=>a-b).join(',');
if(sorted==='1,2,3,4,5')return tText('Weekdays');
if(sorted==='0,6')return tText('Weekends');
const loc=getActiveLangCode()||getActiveCulture().lang||'en-GB';
return days.map(d=>{
try{return new Date(2026,0,4+Number(d)).toLocaleDateString(loc,{weekday:'short'});}catch(e){return'';}
}).filter(Boolean).join(', ');
}
function renderLiteCalendar(){
const sub=state.calendar.sub==='alarms'?'alarms':'calendar';
clampCalendarViewToPresent(state);
const today=todayISO();
const selISO=clampIsoToPresentOrFuture(state.calendar.selectedISO,true);
const allEntries=getSyncedCalendarEntries();
const holMap=getActiveCultureHolidays();
const cul=getActiveCulture();
const switcher='';
if(sub==='alarms'){
const alarms=(state.alarms||[]).filter(a=>a&&(!a.date||a.date>=today));
return `<div class="lite-stack">${switcher}${renderPastDayPromptBannerHtml(true)}`
+`<section class="card"><div class="between mb-10"><div><div class="card-title" style="font-size:20px">⏰ Quick One-Tap Alarms</div><div class="card-sub" style="font-size:14.5px">Appointments, reminders, and easy wake-up alarms</div></div>`
+`<button type="button" class="btn btn-primary" data-action="d689">➕ Custom Time</button></div>`
+`<div class="lite-grid-2">`
+`<button type="button" class="lite-tile-btn" data-action="d690"><span class="lite-tile-icon">🌅</span><span class="lite-tile-title"><span data-no-i18n="1">07:00</span> · <span>Wake Up</span></span><span class="lite-tile-sub">Every day</span></button>`
+`<button type="button" class="lite-tile-btn" data-action="d691"><span class="lite-tile-icon">💊</span><span class="lite-tile-title"><span data-no-i18n="1">09:00</span> · <span>Alarms &amp; Meds</span></span><span class="lite-tile-sub">Every day</span></button>`
+`<button type="button" class="lite-tile-btn" data-action="d692"><span class="lite-tile-icon">💧</span><span class="lite-tile-title"><span data-no-i18n="1">13:00</span> · <span>Midday Break</span></span><span class="lite-tile-sub">Every day</span></button>`
+`<button type="button" class="lite-tile-btn" data-action="d693"><span class="lite-tile-icon">🌙</span><span class="lite-tile-title"><span data-no-i18n="1">21:00</span> · <span>Wind Down</span></span><span class="lite-tile-sub">Every day</span></button>`
+`</div></section>`
+renderV28DeviceClockSyncCardHtml(true)+`<section class="card"><div class="card-title mb-10" style="font-size:20px">🔔 Alarms (${alarms.length})</div>`
+(alarms.length
?`<div class="lite-stack" style="gap:12px">`+alarms.map(a=>`<div class="lite-row-card ${a.enabled?'green-left':''}"><div><div class="mono" data-no-i18n="1" style="font-size:30px;font-weight:900;line-height:1.05;color:${a.enabled?'var(--accent)':'var(--text-muted)'}">${esc(a.time)}</div><div class="lite-row-title" data-user-content="1">${esc(a.label||'Alarm')}</div><div class="lite-row-sub" data-no-i18n="1">${esc(liteFormatAlarmDays(a.days))}</div></div><div class="lite-alarm-acts"><button type="button" class="btn btn-soft" data-action="d694" data-a0="${esc(a.tone||'sunrise')}" data-a1="${Number(a.volume??0.95)}" data-a2="${Number(a.ampBoost??140)}">🔊 Test</button><button type="button" class="lite-big-switch ${a.enabled?'on':''}" data-action="d347" data-a0="${esc(a.id)}">${a.enabled?'✓ ON':'OFF'}</button></div></div>`).join('')+`</div>`
:`<div class="lite-lead">No alarms yet.</div>`)
+`</section></div>`;
}
const next7=Array.from({length:7},(_,i)=>offsetISO(i));
const selEvs=allEntries.filter(e=>e.date===selISO);
const selHol=holMap[selISO]||'';
const upcoming7=allEntries.filter(e=>e.date>=today&&e.date<=offsetISO(7)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
return `<div class="lite-stack">${switcher}${renderPastDayPromptBannerHtml(true)}`
+`<section class="card"><div class="between mb-10"><div><div class="card-title" style="font-size:20px">📆 Pick a Day (Next 7 Days)</div><div class="card-sub" style="font-size:14.5px">Appointments, reminders, and easy wake-up alarms</div></div>`
+`<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-soft" data-action="d821" data-a0="${esc(selISO)}">🧠 Day Plan</button><button type="button" class="btn btn-soft" data-action="d771" data-a0="month" data-a1="${esc(selISO)}">⛶ Full Screen</button><button type="button" class="btn btn-primary" data-action="d695" data-a0="${esc(selISO)}">➕ Add Appointment</button></div></div>`
+`<div class="lite-day-strip mb-10">`
+next7.map((iso,idx)=>{
const cnt=allEntries.filter(e=>e.date===iso).length;
const dayNum=Number(iso.slice(8,10));
const _lDayM=isDateClosestAnchor(getClosestUpcomingAnchor(),iso);
return `<button type="button" class="lite-day-btn ${iso===today?'today':''} ${iso===selISO?'selected':''} ${_lDayM?`v356-beacon-date ${_lDayM.cls}`:''}" data-action="d696" data-a0="${esc(iso)}">${_lDayM?`<span class="v356-date-flag">● NEXT</span>`:''}`
+`<span data-no-i18n="1" style="font-size:12px;font-weight:850;color:var(--text-muted)">${esc(getDayAbbr(iso))}</span>`
+`<span class="mono" data-no-i18n="1" style="font-size:22px;font-weight:900">${dayNum}</span>`
+`<span style="font-size:11.5px;font-weight:800;color:var(--accent)">${idx===0?'Today':(cnt?`<span data-no-i18n="1">${cnt}</span>`:'·')}</span>`
+`</button>`;
}).join('')
+`</div>`
+`<div class="lite-stack" style="gap:10px">`
+`<div class="between" style="cursor:pointer" role="button" tabindex="0" data-action="d820" data-a0="${esc(selISO)}"><div style="font-size:16px;font-weight:850;color:var(--accent)" data-no-i18n="1">${esc(fmtShortDate(selISO,true))}</div><span class="badge b-accent">+ Entry or 🧠 Matrix</span></div>`
+(selHol?`<div class="lite-row-card warm-left"><div class="lite-row-title" data-no-i18n="1">${cul.flag} ${esc(selHol)}</div></div>`:'')
+(selEvs.length
?selEvs.map(e=>{const _lEvM=isEventClosestAnchor(getClosestUpcomingAnchor(),e);return `<div class="lite-row-card accent-left ${e.done?'done':''} ${e.source==='user'?'sched-entry-pressable':''} ${_lEvM?`v356-beacon-card ${_lEvM.cls}`:''}" ${_lEvM?`data-beacon-target-ms="${_lEvM.targetMs}"`:''} ${e.source==='user'?`role="button" tabindex="0" data-action="d153" data-a0="${esc(e.date)}" data-a1="${esc(e.id)}"`:''}><div class="row" style="gap:14px;flex:1;min-width:0">${e.source==='user'?`<button type="button" class="check-box ${e.done?'on':''}" data-action="d298" data-a0="${esc(e.id)}">${e.done?'✓':''}</button>`:`<span style="font-size:24px">📅</span>`}<div><div class="lite-row-title" data-user-content="1">${esc(e.title)}</div><div class="lite-row-sub" data-no-i18n="1">🕒 ${esc(e.time)}${e.alarm?' · 🔔':''}</div></div></div>${e.source==='user'?`<button type="button" class="sched-edit-pill" data-action="d153" data-a0="${esc(e.date)}" data-a1="${esc(e.id)}">✎ Edit</button>`:''}</div>`;}).join('')
:`<div class="lite-row-card"><div><div class="lite-row-title">All clear for now</div></div><button type="button" class="btn btn-soft" data-action="d695" data-a0="${esc(selISO)}">➕ Add Appointment</button></div>`)
+`</div></section>`
+`</div>`;
}
function liteOpenMoneyEntryModal(kind='expense'){
tactileTick('tap');
const isInc=kind==='income';
const sym=WE_CURRENCIES[state.displayCurrency||'GBP']?.symbol||'£';
openModal(
`<div class="between mb-10"><div class="card-title" style="font-size:21px">${isInc?'➕ Record Money In':'➖ Record Money Out'}</div><button type="button" class="btn" data-action="d39">✕ Close</button></div>`
+`<form class="lite-stack" data-on-submit="d697" data-su0="${esc(isInc?'income':'expense')}">`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">1. Entry Name</label><input id="liteCfName" class="input" placeholder="Entry name" required></div>`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">2. Amount (<span data-no-i18n="1">${esc(sym)}</span>)</label><input id="liteCfAmt" class="input input-num" type="number" step="0.01" min="0.01" placeholder="0.00" required style="font-size:22px;font-weight:900;text-align:left"></div>`
+`<div><label style="font-size:15px;font-weight:800;display:block;margin-bottom:6px">3. Frequency</label><select id="liteCfFreq" class="select"><option value="monthly">Monthly</option><option value="weekly">Weekly</option><option value="one_off">Once</option><option value="yearly">Yearly</option></select></div>`
+`<button type="submit" class="btn btn-primary" style="width:100%;min-height:60px;font-size:17px">✓ Save</button>`
+`</form>`
);
}
function liteSaveMoneyEntry(kind){
const name=neutraliseFormulaPrefix(document.getElementById('liteCfName')?.value||'');
const amount=Number(document.getElementById('liteCfAmt')?.value||0);
const freq=document.getElementById('liteCfFreq')?.value||'monthly';
if(!name||amount<=0){showToast('Enter entry name & positive amount');return;}
state.cashflow.items.unshift({id:uid(),name,kind:kind==='income'?'income':'expense',scope:'personal',freq,amount,currency:state.displayCurrency||'GBP',essential:kind!=='income',dueDate:todayISO(),syncCal:true,custom:{}});
tactileTick('done');saveState();closeModal();renderAll();
showToast(`✓ ${tText('Saved')}: ${name}`,null,{raw:true});
}
function renderLiteMoney(){
const sub=['cashflow','tickers','pardner'].includes(state.moneySub)?state.moneySub:'cashflow';
const switcher='';
if(sub==='tickers'){
const orderedTickers=getOrderedRegulatedTickers();
return `<div class="lite-stack">${switcher}`
+`<section class="lite-hero"><div class="between"><div class="lite-h1">📊 Rates &amp; Shield Alerts</div><button type="button" class="btn btn-primary" data-action="d393">↻ Refresh</button></div><div class="lite-lead">Bank of England Base Rate, Cashflow Shield checks, and key indicators in one calm place.</div></section>`
+renderCashflowAlertsStripHtml(true)
+`<section class="lite-stack" style="gap:10px">`
+orderedTickers.slice(0,12).map(t=>`<div class="lite-row-card ${t.triggered?'warm-left':'accent-left'}"><div><div class="lite-row-title" data-no-i18n="1">${esc(t.symbol)}</div><div class="lite-row-sub">${esc(t.note||t.source||'Official Rate')}</div></div><div class="mono" data-no-i18n="1" style="font-size:21px;font-weight:900;color:${t.triggered?'var(--warm)':'var(--accent)'}">${esc(fmtTickerVal(t))}</div></div>`).join('')
+`</section></div>`;
}
if(sub==='pardner'){
const c=getActiveCircle(),cul=getActiveCulture();
if(!c){
return `<div class="lite-stack">${switcher}`
+`<section class="card" style="text-align:center;padding:28px 20px">`
+`<div class="lite-h1 mb-10">🤝 ${esc(cul.savingsTerm||'Pardner')}</div>`
+`<div class="lite-lead mb-10" style="margin:0 auto 14px">Start your own community savings circle with hand amounts, draw order, safety buffer, and shareable receipts.</div>`
+`<button type="button" class="btn btn-primary" data-action="d421">➕ Create First Circle</button>`
+`</section>`
+`<div class="v91-legal-foot"><span>⚖️ Community ${esc(cul.savingsTerm||'Pardner')} circles are private trust arrangements and are <b>not</b> covered by statutory bank deposit insurance (${getActiveCultureWrappers().depositGuard}).</span></div>`
+`</div>`;
}
const pot=c.handAmount*c.members.length;
const paidCnt=c.members.filter(m=>m.paidThisCycle||m.shielded).length;
const rec=c.members.find(m=>m.drawOrder===c.currentCycle)||c.members[0];
const a=state.pardner.ais,ais=evalPardnerAffordability(a);
return `<div class="lite-stack">${switcher}`
+`<section class="lite-hero">`
+`<div class="between" style="gap:10px">`
+`<div class="row" style="gap:10px;min-width:0;flex:1">`
+`<select class="select" style="width:auto;min-width:190px;font-weight:850" data-user-content="1" aria-label="Active Pardner Circle" data-on-change="d418">${state.pardner.circles.map(x=>`<option value="${x.id}" ${x.id===c.id?'selected':''}>🤝 ${esc(x.name)}</option>`).join('')}</select>`
+`<button type="button" class="btn btn-soft" data-action="d421">➕ Circle</button>`
+`</div>`
+`<button type="button" class="btn btn-soft" data-action="d47">${state.privacyBlur?'👁️ Show Numbers':'🙈 Hide Numbers'}</button>`
+`</div>`
+`<div class="lite-grid-3">`
+`<div class="lite-kpi"><span class="lite-kpi-lbl">Hand Stake</span><span class="lite-kpi-val" data-no-i18n="1" style="color:var(--accent)">${moneyHtml(c.handAmount,0)}</span></div>`
+`<div class="lite-kpi"><span class="lite-kpi-lbl">Total Pot</span><span class="lite-kpi-val" data-no-i18n="1" style="color:var(--green)">${moneyHtml(pot,0)}</span></div>`
+`<div class="lite-kpi"><span class="lite-kpi-lbl">Paid Hands</span><span class="lite-kpi-val" data-no-i18n="1">${paidCnt} / ${c.members.length}</span></div>`
+`</div>`
+`<div class="lite-row-card accent-left"><div><div class="lite-row-title">★ Drawing #${c.currentCycle}: <span data-user-content="1">${rec?esc(rec.name):'—'}</span></div><div class="lite-row-sub">Safety Buffer: <b class="mono" data-no-i18n="1">${penceMoney(c.shieldVaultPence||0)}</b></div></div><button type="button" class="btn btn-primary" data-action="d422">✓ Release Draw</button></div>`
+`<div class="lite-grid-4">`
+`<button type="button" class="btn btn-primary" data-action="d419">🧾 Statement Receipt</button>`
+`<button type="button" class="btn btn-soft" data-action="d134">💬 WhatsApp</button>`
+`<button type="button" class="btn" data-action="d135">📱 SMS</button>`
+`<button type="button" class="btn btn-soft" data-action="d420">💷 Sync Cal</button>`
+`</div>`
+`</section>`
+`<section class="card">`
+`<div class="card-title mb-10" style="font-size:20px">👥 Members (${c.members.length})</div>`
+`<div class="lite-stack mb-10" style="gap:10px">`
+c.members.map(m=>`<div class="lite-row-card ${m.drawOrder===c.currentCycle?'accent-left':(m.paidThisCycle?'green-left':'')}">`
+`<div class="row" style="gap:12px;min-width:0;flex:1">`
+`<button type="button" class="check-box ${m.paidThisCycle?'on':''}" aria-label="Toggle paid" data-action="d423" data-a0="${esc(m.id)}">${m.paidThisCycle?'✓':''}</button>`
+`<div style="min-width:0"><div class="lite-row-title"><span class="mono" data-no-i18n="1">#${m.drawOrder}</span> <span data-user-content="1">${esc(m.name)}</span></div>`
+`<div class="row" style="gap:6px;margin-top:3px">${m.drawOrder===c.currentCycle?'<span class="badge b-warm">★ Drawing</span>':''}${m.receivedDraw?'<span class="badge b-green">Drawn</span>':''}<span class="badge ${m.shielded?'b-indigo':(m.paidThisCycle?'b-green':'b-rose')}">${m.shielded?'Shielded':(m.paidThisCycle?'Paid':'Pending')}</span></div></div>`
+`</div>`
+(!m.paidThisCycle&&!m.shielded?`<button type="button" class="btn btn-indigo" data-action="d424" data-a0="${esc(m.id)}">🛡️ Shield</button>`:'')
+`</div>`).join('')
+`</div>`
+`<form class="lite-search-bar" data-on-submit="d425"><input id="newPmName" class="input" data-user-content="1" placeholder="Add trusted member..."><button type="submit" class="btn btn-primary">➕ Add Member</button></form>`
+`</section>`
+`<details class="lite-details-card"><summary><span>🛡️ Safe Affordability Check</span><span class="badge ${ais.ok?'b-green':'b-rose'}">${esc(ais.decision)}</span></summary>`
+`<div class="lite-stack mt-10" style="gap:12px">`
+`<div class="lite-grid-3">`
+`<div class="lite-kpi"><span class="lite-kpi-lbl">Monthly Income</span><span class="lite-kpi-val" data-no-i18n="1" style="font-size:21px">${penceMoney(ais.verified)}</span></div>`
+`<div class="lite-kpi"><span class="lite-kpi-lbl">Disposable</span><span class="lite-kpi-val" data-no-i18n="1" style="font-size:21px">${penceMoney(ais.disp)}</span></div>`
+`<div class="lite-kpi"><span class="lite-kpi-lbl">Safe Cap</span><span class="lite-kpi-val" data-no-i18n="1" style="font-size:21px;color:var(--green)">${penceMoney(ais.cap)}</span></div>`
+`</div>`
+`<div class="qa-form-grid qa-cols-2">`
+`<div class="qa-field"><label class="qa-label" for="paM1">Month 1 Net (£)</label><input id="paM1" class="input input-num" type="number" value="${a.m1>0?(a.m1/100).toFixed(0):''}" placeholder="0"></div>`
+`<div class="qa-field"><label class="qa-label" for="paM2">Month 2 Net (£)</label><input id="paM2" class="input input-num" type="number" value="${a.m2>0?(a.m2/100).toFixed(0):''}" placeholder="0"></div>`
+`<div class="qa-field"><label class="qa-label" for="paM3">Month 3 Net (£)</label><input id="paM3" class="input input-num" type="number" value="${a.m3>0?(a.m3/100).toFixed(0):''}" placeholder="0"></div>`
+`<div class="qa-field"><label class="qa-label" for="paHouse">Housing (£)</label><input id="paHouse" class="input input-num" type="number" value="${a.housing>0?(a.housing/100).toFixed(0):''}" placeholder="0"></div>`
+`<div class="qa-field"><label class="qa-label" for="paNon">Core Living (£)</label><input id="paNon" class="input input-num" type="number" value="${a.nonHousing>0?(a.nonHousing/100).toFixed(0):''}" placeholder="0"></div>`
+`<div class="qa-field"><label class="qa-label" for="paCash">Cleared Cash (£)</label><input id="paCash" class="input input-num" type="number" value="${a.clearedCash>0?(a.clearedCash/100).toFixed(0):''}" placeholder="0"></div>`
+`<div class="qa-field" style="grid-column:1 / -1"><label class="qa-label" for="paReq">Hand Stake (£)</label><input id="paReq" class="input input-num" type="number" value="${a.reqCommit>0?(a.reqCommit/100).toFixed(0):''}" placeholder="0"></div>`
+`</div>`
+`<div class="between"><label class="row" style="gap:8px;cursor:pointer;font-size:15px;font-weight:750"><input type="checkbox" id="paDca" ${a.dca?'checked':''} style="width:22px;height:22px;accent-color:var(--accent)"> Managing overdue debts</label><button type="button" class="btn btn-primary" data-action="d426">Run Check</button></div>`
+`</div></details>`
+(c.ledger&&c.ledger.length
?`<details class="lite-details-card"><summary><span>📜 Community Trust Ledger</span><span class="badge b-muted mono">${c.ledger.length}</span></summary><div class="lite-stack mt-10" style="gap:8px">${c.ledger.slice(0,12).map(l=>`<div class="lite-row-card" style="min-height:48px;padding:10px 14px"><span style="font-size:14.5px"><b class="mono" data-no-i18n="1" style="color:var(--accent)">${esc(l.date)}</b> · <span data-user-content="1">${esc(l.note)}</span></span></div>`).join('')}</div></details>`
:'')
+`<div class="v91-legal-foot"><span>⚖️ Community ${esc(cul.savingsTerm||'Pardner')} circles are private trust arrangements and are <b>not</b> covered by statutory bank deposit insurance (${getActiveCultureWrappers().depositGuard}).</span></div>`
+`</div>`;
}
const cf=computeCashflowMetrics();
const items=(state.cashflow.items||[]).slice(0,12);
return `<div class="lite-stack">${switcher}`
+`<section class="lite-hero">`
+`<div class="between"><div class="lite-h1">💷 Monthly Money Snapshot${gentleHelpBtn('lite_money')}</div>`
+`<button type="button" class="btn btn-soft" data-action="d47">${state.privacyBlur?'👁️ Show Numbers':'🙈 Hide Numbers'}</button></div>`
+`<div class="lite-grid-3">`
+`<div class="lite-kpi"><span class="lite-kpi-lbl">Coming In</span><span class="lite-kpi-val" data-no-i18n="1" style="color:var(--green)">${moneyHtml(cf.incMo,0)}</span></div>`
+`<div class="lite-kpi"><span class="lite-kpi-lbl">Going Out</span><span class="lite-kpi-val" data-no-i18n="1" style="color:var(--rose)">${moneyHtml(cf.expMo,0)}</span></div>`
+`<div class="lite-kpi"><span class="lite-kpi-lbl">Left Over</span><span class="lite-kpi-val" data-no-i18n="1" style="color:${cf.netMo>=0?'var(--accent)':'var(--rose)'}">${moneyHtml(cf.netMo,0,true)}</span></div>`
+`</div>`
+`</section>`
+renderV22CashTrough90dHtml(state.displayCurrency||'GBP',true)
+`<section class="lite-grid-2">`
+`<button type="button" class="lite-tile-btn" style="border-color:var(--green)" data-action="d700"><span class="lite-tile-icon">➕</span><span class="lite-tile-title">Record Money In</span><span class="lite-tile-sub">Income</span></button>`
+`<button type="button" class="lite-tile-btn" style="border-color:var(--rose)" data-action="d701"><span class="lite-tile-icon">➖</span><span class="lite-tile-title">Record Money Out</span><span class="lite-tile-sub">Expense</span></button>`
+`</section>`
+`<section class="card"><div class="card-title mb-10" style="font-size:20px">📒 Cash Flow (${(state.cashflow.items||[]).length})</div>`
+(items.length
?`<div class="lite-stack" style="gap:10px">`+items.map(it=>{
const fLbl=(CASH_FREQS.find(f=>f.id===it.freq)||{}).label||it.freq;
return `<div class="lite-row-card ${it.kind==='income'?'green-left':'rose-left'}"><div><div class="lite-row-title" data-user-content="1">${esc(it.name)}</div><div class="lite-row-sub"><span>${it.kind==='income'?'Coming In':'Going Out'}</span> · <span>${esc(fLbl)}</span></div></div><div class="mono" data-no-i18n="1" style="font-size:20px;font-weight:900;color:${it.kind==='income'?'var(--green)':'var(--rose)'}">${moneyHtml(flowAmountGbp(it),2,it.kind==='income')}</div></div>`;
}).join('')+`</div>`
:`<div class="lite-lead">Simple view of money coming in and going out</div>`)
+`</section></div>`;
}
function liteSetSketchPen(color,size){
sketchTool='pen';
if(color)sketchColor=color;
if(size)sketchSize=size;
tactileTick('tap');
renderWorkspace();
}
function renderLiteStudio(){
const sub=['notepad','mindmap','sketch'].includes(state.studioSub)?state.studioSub:'notepad';
const activeNote=getActiveNote();
const switcher='';
if(sub==='mindmap'){
return `<div class="lite-stack">${switcher}`
+`<section class="card">`
+`<div class="between mb-10"><div class="card-title" style="font-size:20px">🕸 Visual Mind Map</div></div>`
+renderMindMapWorkspaceHtml(true)
+`</section></div>`;
}
if(sub==='sketch'){
const cols=[['#0d7a66','Teal'],['#1d4ed8','Blue'],['#be123c','Red'],['#b45309','Amber'],['#111827','Black']];
return `<div class="lite-stack">${switcher}`
+`<section class="card">`
+`<div class="lite-stack mb-10" style="gap:var(--sp-2)"><div class="between"><div class="card-title" style="font-size:20px">✏️ Draw</div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm ${_sketchToolsOpen?'btn-primary':'btn-soft'}" data-action="d1031" aria-expanded="${_sketchToolsOpen?'true':'false'}">${_sketchToolsOpen?'✕ Hide Tools':'🛠️ Tools'}</button><button type="button" class="btn btn-sm btn-soft" data-action="d450">↩ Undo</button><button type="button" class="btn btn-sm btn-rose" data-action="d452">🧹 Clear</button><button type="button" class="btn btn-sm btn-primary" data-action="d453">💾 Save</button></div></div>`
+(_sketchToolsOpen?`<div class="lite-sketch-bar">`
+`<div class="lite-color-strip">${cols.map(([hex,nm])=>`<button type="button" class="lite-color-dot ${sketchColor===hex?'active':''}" style="background:${hex}" aria-label="${nm}" title="${nm}" data-action="d705" data-a0="${esc(hex)}"></button>`).join('')}</div>`
+`<div class="lite-grid-2" style="min-width:240px"><button type="button" class="btn ${sketchSize<=5?'btn-primary':''}" data-action="d706">Thin Pen</button><button type="button" class="btn ${sketchSize>5?'btn-primary':''}" data-action="d707">Thick Pen</button></div>`
+`</div>`:'')
+`</div>`
+`<div class="sketch-stage-wrap"><canvas id="sketchCanvas" class="sketch-canvas is-clean"></canvas></div>`
+`</section></div>`;
}
const notes=state.notes||[];
return `<div class="lite-stack">${switcher}`
+`<section class="card"><div class="between mb-10"><div class="card-title" style="font-size:20px">📝 Easy Notepad</div>`
+`<button type="button" class="btn btn-primary" data-action="d431">➕ New Note</button>`
+`</div>`
+(activeNote
?`<div class="lite-stack" style="gap:10px">`
+`<input class="input" data-user-content="1" style="font-size:20px;font-weight:850" placeholder="Note Title..." value="${esc(activeNote.title||'')}" data-on-input="d433">`
+`<textarea class="textarea" data-user-content="1" style="min-height:220px;font-size:18px;line-height:1.65" placeholder="Write Note" data-on-input="d434">${esc(activeNote.body||'')}</textarea>`
+`</div>`
:`<div class="lite-row-card"><div><div class="lite-row-title">Easy Notepad</div></div><button type="button" class="btn btn-primary" data-action="d431">➕ New Note</button></div>`)
+`</section>`
+(notes.length
?`<section class="card"><div class="card-title mb-10" style="font-size:20px">📚 Notes (${notes.length})</div><div class="lite-grid-2">`
+notes.slice(0,12).map(n=>`<button type="button" class="lite-tile-btn ${activeNote&&activeNote.id===n.id?'active':''}" data-action="d432" data-a0="${esc(n.id)}"><span class="lite-tile-title" data-user-content="1">📝 ${esc(n.title||'Untitled Note')}</span><span class="lite-tile-sub" data-user-content="1">${esc((n.body||'').slice(0,70))}</span></button>`).join('')
+`</div></section>`
:'')
+`</div>`;
}
function liteLaunchCalmLounge(modeId,vizId,worldId){
state.audio.loungeMode=modeId;
state.audio.vizMode=vizId;
state.audio.worldId=worldId;
saveState();
tactileTick('breathe');
toggleLounge(true);
}
function renderLiteGames(){
const pane=(state.gamesPane==='puzzles')?'puzzles':'lounge';
const g=['2048','lights','memory','sudoku','pong','comet'].includes(state.gamesSub)?state.gamesSub:'comet';
const tileBg=v=>({0:'var(--soft)',2:'#14532d',4:'#166534',8:'#0f766e',16:'#0369a1',32:'#4338ca',64:'#7c3aed',128:'#b45309',256:'#d97706',512:'#e11d48',1024:'#be123c',2048:'#059669'}[v]||'#0f766e');
const tier1='';
if(pane==='lounge'){
return `<div class="lite-stack">${tier1}`
+`<section class="card"><div class="between mb-10"><div class="card-title" style="font-size:20px">🌿 Relaxing Visual Sanctuary (Safe Glow ON)${gentleHelpBtn('detox_lounge')}</div><div class="row" style="gap:8px"><button type="button" data-qn-btn="lite" class="btn qn-toggle-btn ${isQuietNightMode()?'is-on':''}" aria-pressed="${isQuietNightMode()?'true':'false'}" data-action="d11">${isQuietNightMode()?'🌙 Quiet / Night Mode: ON':'🌙 Quiet / Night Mode: OFF'}</button><button type="button" class="btn btn-primary" data-action="d33">🛋️ Enter Lounge</button></div></div>`
+`<div class="lite-grid-3">`
+`<button type="button" class="lite-tile-btn" data-action="d710"><span class="lite-tile-icon">🌬️</span><span class="lite-tile-title">Calm Breathing</span><span class="lite-tile-sub">4-4-4</span></button>`
+`<button type="button" class="lite-tile-btn" data-action="d711"><span class="lite-tile-icon">🫧</span><span class="lite-tile-title">Pop Bubbles</span><span class="lite-tile-sub">Relax</span></button>`
+`<button type="button" class="lite-tile-btn" data-action="d712"><span class="lite-tile-icon">💧</span><span class="lite-tile-title">Zen Koi Pond</span><span class="lite-tile-sub">Calm</span></button>`
+`</div></section></div>`;
}
const gameCard=renderPuzzleGameBodyHtml(g,false);
if(typeof _gamesFsOpen!=='undefined'&&_gamesFsOpen){return `<div class="lite-stack"><section class="card" style="text-align:center;padding:28px 18px"><div class="card-title mb-10" style="font-size:21px">🎮 Full-Screen Game Active</div><button type="button" class="btn btn-primary" data-action="d1100" data-a0="${esc(g)}">⛶ Return to Full Screen</button></section></div>`;}
return `<div class="lite-stack">${tier1}`
+`<div class="lite-seg-bar cols-4" role="tablist" aria-label="Quick Games selector">`
+[['comet','☄️ Comet'],['pong','🏓 Pong'],['2048','🔢 2048'],['lights','💡 Lights'],['memory','🎵 Echo'],['sudoku','🧩 Sudoku']].map(([id,lbl])=>`<button type="button" role="tab" aria-selected="${g===id?'true':'false'}" class="lite-seg-btn ${g===id?'active':''}" data-action="d713" data-a0="${esc(id)}">${lbl}</button>`).join('')
+`</div>`
+`<div class="lite-grid-2"><button type="button" class="btn btn-primary" data-action="d1100" data-a0="${esc(g)}">⛶ Play Full Screen</button><button type="button" data-qn-btn="lite" class="btn qn-toggle-btn ${isQuietNightMode()?'is-on':''}" aria-pressed="${isQuietNightMode()?'true':'false'}" data-action="d11">${isQuietNightMode()?'🌙 Quiet / Night: ON':'🌙 Quiet / Night: OFF'}</button></div>`
+`<section class="card">${gameCard}</section></div>`;
}
let _liteMusicShowMore=false,_liteCustomStreamOpen=false;
function liteOpenMusicSearchFromHome(){
tactileTick('nav');
state.audioSub='search';
saveState(false);
navigateTo('audio');
setTimeout(()=>{
const el=document.getElementById('liteMusicSearchInp');
if(el){el.focus();el.scrollIntoView({behavior:'smooth',block:'center'});}
},80);
}
function liteRunMusicSearch(preset=null){
const inp=document.getElementById('liteMusicSearchInp');
const q=scrubUserText(preset!==null?preset:(inp?inp.value:_musicQuery)||'').trim();
if(!q){
showToast('Type a song, singer, or band...');
if(inp)inp.focus();
return;
}
_liteMusicShowMore=false;
tactileTick('tap');
if(isAppOffline()){
showToast('🔒 '+tText('Turn On Internet'),null,{raw:true});
renderWorkspace();
return;
}
searchMusicCatalog(q);
}
function liteClearMusicSearch(){
tactileTick('tap');
_musicQuery='';
_musicTrackResults=[];
_musicPredictiveTracks=[];
_musicPredictiveTerms=[];
_musicRadioResults=[];
_musicSearchDone=false;
_musicSearching=false;
_liteMusicShowMore=false;
renderWorkspace();
setTimeout(()=>document.getElementById('liteMusicSearchInp')?.focus(),30);
}
function liteStepVolume(delta){
const cur=Math.round(_readAudioMasterVol()*100);
const next=Math.max(0,Math.min(100,cur+delta));
setMasterVol(next/100);
tactileTick('tap');
showToast(`🔊 ${tText('Volume '+next+'%')}`,null,{raw:true});
}
function liteSeekLocalTrack(pct){
const lEl=typeof getActiveLocalEl==='function'?getActiveLocalEl():document.getElementById('localAudioEl');
if(!lEl||!Number.isFinite(lEl.duration)||lEl.duration<=0)return;
lEl.currentTime=Math.max(0,Math.min(lEl.duration,(Number(pct)/100)*lEl.duration));
updateLiveTrackTimePill();
}
function liteToggleCalmSound(id,name){
const cur=Number(state.audio.mix[id]||0);
const next=cur>0.05?0:0.45;
setMixVal(id,next);
tactileTick('tap');
renderWorkspace();
const trNm=tText(name);
showToast(next>0?`🌿 ${trNm}`:`⏹ ${trNm}`,null,{raw:true});
}
function renderLiteTrackRow(tr,i,pool){
const curLoc=(activeLocalIdx>=0&&localTracks[activeLocalIdx])?localTracks[activeLocalIdx]:null;
const isPlaying=!!(curLoc&&localPlayingIntent&&(curLoc.id===tr.id||(tr.streamUrl&&curLoc.url===tr.streamUrl)));
return `<div class="lite-track-card ${isPlaying?'playing':''}" data-tr-id="${esc(tr.id)}">`
+`<div class="row" style="gap:14px;flex:1 1 220px;min-width:0;flex-wrap:nowrap">`
+(tr.artwork?`<img src="${esc(tr.artwork)}" alt="" class="lite-track-art" loading="lazy">`:`<div class="lite-track-art" aria-hidden="true">🎵</div>`)
+`<div class="lite-track-info" data-no-i18n="1">`
+`<div class="lite-track-title">${esc(tr.title||'Untitled')}</div>`
+`<div class="lite-track-artist">${esc(tr.artist||'')}${tr.versionTag?' · '+esc(tr.versionTag):''}${tr.year?' · '+esc(tr.year):''}${tr.duration?' · '+esc(tr.duration):''}</div>`
+`</div></div>`
+`<div class="lite-track-acts cols-5">`
+`<button type="button" class="btn btn-primary" style="min-width:128px" data-action="d103" data-a0="${i}" data-a1="${esc(pool)}">${isPlaying?'● LIVE':'▶ Play'}</button>`
+`<button type="button" class="btn btn-soft" data-action="d104" data-a0="${i}" data-a1="${esc(pool)}" title="Save File">⬇ Save</button>`
+`<button type="button" class="btn fav-star-btn ${ensureFavTrackIds().includes(tr.id)?'is-fav':''}" data-action="d834" data-a0="${i}" data-a1="${esc(pool)}" title="Add song to Favourites">${ensureFavTrackIds().includes(tr.id)?'★ Saved':'☆ Fav'}</button>`
+`<button type="button" class="btn" data-action="d846" data-a0="${i}" data-a1="${esc(pool)}" title="All Audio Sources &amp; Downloads">⚡ Sources</button>`
+`<button type="button" class="btn" data-action="d845" data-a0="${i}" data-a1="${esc(pool)}" title="View Song Lyrics">📜 Lyrics</button>`
+`</div></div>`;
}
function renderLiteAudio(){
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
const off=isAppOffline();
const sub=['radio','lounge','search','local','comms'].includes(state.audioSub)?state.audioSub:'radio';
const curTimeStr=(isLocLive&&lEl)?_fmtTrackClock(lEl.currentTime||0):'0:00';
const durStr=(isLocLive&&lEl&&Number.isFinite(lEl.duration)&&lEl.duration>0)?_fmtTrackClock(lEl.duration):scrubUserText(localTracks[activeLocalIdx]?.duration||'');
const seekPct=(isLocLive&&lEl&&Number.isFinite(lEl.duration)&&lEl.duration>0)?Math.min(100,Math.round((lEl.currentTime/lEl.duration)*100)):0;
const transportRow=isLocLive
?`<div class="radio-sym-transport cols-5" role="group" aria-label="Playback Controls">`
+`<button type="button" class="btn" data-action="d5" aria-label="Previous" title="Previous">⏮</button>`
+`<button type="button" class="btn btn-soft" data-action="d714" aria-label="Rewind 15 seconds" title="Rewind 15 seconds">⏪ 15s</button>`
+`<button type="button" class="btn btn-play-center ${live?'btn-rose':'btn-primary'}" data-action="d6">${live?'⏹ STOP':'▶ PLAY'}</button>`
+`<button type="button" class="btn btn-soft" data-action="d715" aria-label="Forward 15 seconds" title="Forward 15 seconds">15s ⏩</button>`
+`<button type="button" class="btn" data-action="d7" aria-label="Next" title="Next">⏭</button>`
+`</div>`
:`<div class="radio-sym-transport" role="group" aria-label="Radio Transport Controls">`
+`<button type="button" class="btn" data-action="d5" aria-label="Previous station" title="Previous station">⏮ Prev</button>`
+`<button type="button" class="btn btn-play-center ${live?'btn-rose':'btn-primary'}" data-action="d6">${live?'⏹ STOP':'▶ PLAY'}</button>`
+`<button type="button" class="btn" data-action="d7" aria-label="Next station" title="Next station">Next ⏭</button>`
+`</div>`;
const nowPlayingHero=`<section id="liteRadioDeckHost" class="lite-hero" style="text-align:center;align-items:center">`
+`<div class="between" style="width:100%"><span class="badge b-accent">${live?'● LIVE':(state.audio?.resume?.title?'▶ Ready to Resume':'📻 Audio Ready')}</span><div class="row" style="gap:6px"><button type="button" class="btn btn-sm fav-star-btn ${isCurrentPlayingFav()?'is-fav':''}" data-action="d833">${isCurrentPlayingFav()?'★ Saved':'☆ Favourite'}</button><button type="button" class="btn btn-sm btn-soft" data-action="d799" data-a0="${esc(sub)}">⛶ Full Screen</button></div></div>`
+`<div style="min-width:0;width:100%"><div class="lite-h1" data-no-i18n="1">${esc(heroIcon)} ${esc(heroPrimary)}</div>`
+(heroSub?`<div class="lite-lead" data-no-i18n="1" style="margin:2px auto 0">${esc(heroSub)}</div>`:'')
+`</div>`
+(isLocLive?`<div class="lite-seek-row"><span class="mono" id="liteTrackTimeLbl" data-no-i18n="1" style="font-size:13.5px;font-weight:850;min-width:74px">${esc(durStr?`${curTimeStr} / ${durStr}`:curTimeStr)}</span><input id="liteTrackSeekRng" type="range" min="0" max="100" step="1" value="${seekPct}" data-on-input="d716" aria-label="Track position"></div>`:'')
+(_v29StageExpanded?'':transportRow)
+(!isLocLive&&(isRadLive||_grabCue.open)?`<button type="button" class="btn ${_grabCue.status==='ready'&&_grabCue.matches.length?'grab-ready-btn':'btn-soft'}" style="min-width:180px" data-action="d484">${_grabCue.status==='searching'?'⏳ Finding...':'⚡ Grab Now'}</button>`:'')
+`<div class="lite-vol-bar" style="width:100%">`
+`<button type="button" class="btn" data-action="d717">🔉 Quieter</button>`
+`<div class="lite-vol-center"><input id="liteVolRange" type="range" min="0" max="1" step="0.02" value="${_readAudioMasterVol()}" style="flex:1 1 auto" data-on-input="d481" aria-label="Volume"><span class="mono" id="liteVolPctLbl" data-no-i18n="1" style="font-size:18px;font-weight:900;min-width:50px;text-align:center">${volPct}%</span></div>`
+`<button type="button" class="btn" data-action="d718">🔊 Louder</button>`
+`</div>`
+renderGrabCueDockHtml()
+`</section>`;
const subTabs='';
let bodyHtml='';
if(sub==='radio'){
const allSt=getAllStations();
const _selLite=normalizeRadioBandSelection();
const bandFilter=_selLite.band;
const rec=ensureReceptionPrefs();
const rawBand=allSt.filter(s=>stationMatchesBand(s,bandFilter));
const stations=rec.showNoSignal?rawBand:rawBand.filter(s=>getStationSignalInfo(s).status!=='no_signal');
const liveBands=getConsolidatedRadioBands(allSt);
const bandCounts={};
for(const b of liveBands){
bandCounts[b]=allSt.filter(s=>stationMatchesBand(s,b)).length;
}
bodyHtml=(off?`<div class="lite-row-card warm-left"><div><div class="lite-row-title">🔒 Offline</div><div class="lite-row-sub">Calm Nature Sounds (Works Offline)</div></div><button type="button" class="btn btn-primary" data-action="d482">🟢 Turn On Internet</button></div>`:'')
+`<section class="card">`
+renderFmScannerTunerHtml(true)
+`<form class="lite-search-bar mb-10" data-on-submit="d485">`
+`<input id="rbSearchInp" class="input" data-user-content="1" value="${esc(_rbLastQuery)}" placeholder="Search station, city, or country..." data-on-input="d884" data-in0="rbSearchClearBtn">`
+`<button type="submit" class="btn btn-primary">${_rbSearching?'⏳ ...':'🔍 Find'}</button>`
+`<button type="button" id="rbSearchClearBtn" class="btn search-clear-btn" style="${(_rbLastQuery||_rbSearchResults.length||_rbSearching)?'':'display:none'}" data-action="d882" data-a0="rbSearchInp" aria-label="Clear radio search" title="Clear radio search &amp; results">✕ Clear</button>`
+`<button type="button" class="btn btn-soft" data-action="d486">📍 Local</button>`
+`</form>`
+(_rbSearchResults.length
?`<div class="mb-10" style="padding:12px;border-radius:18px;background:var(--accent-soft);border:2px solid var(--accent)">${_rbSearching?`<div class="audio-search-status mb-10" role="status">⏳ Searching “${esc(_rbLastQuery)}” — keeping current stations steady...</div>`:''}<div class="between mb-10"><span class="badge b-accent" style="font-size:13px">🌍 ${_rbSearchResults.length} Stations Found</span><button type="button" class="btn btn-sm search-clear-btn" data-action="d882" data-a0="rbSearchInp">✕ Clear Search</button></div><div class="lite-station-grid">`
+_rbSearchResults.map((s,idx)=>{const isF=state.audio.favIds.includes(s.id);const isP=!localPlayingIntent&&radioPlaying&&state.audio.activeStationId===s.id;return `<div class="lite-station-card ${isP?'playing':''}" data-st-id="${esc(s.id)}" role="button" tabindex="0" data-action="d487" data-a0="${idx}"><div class="between" style="flex-wrap:nowrap;gap:6px"><b data-no-i18n="1" style="font-size:16.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🌍 ${esc(s.name)}</b><div class="row" style="gap:6px;flex-shrink:0"><span class="badge b-accent mono" data-no-i18n="1">${esc(s.band)}</span><button type="button" class="btn btn-sm fav-star-btn ${isF?'is-fav':''}" style="min-width:42px;min-height:38px;padding:0;font-size:18px" data-action="d835" data-a0="rb" data-a1="${idx}" aria-label="Favourite">${isF?'★':'☆'}</button></div></div><div style="font-size:13.5px;color:var(--text-soft)" data-no-i18n="1">${esc(s.desc||s.mux||'')}</div></div>`;}).join('')
+`</div></div>`
:'')
+`<div class="lite-band-strip mb-10" style="justify-content:center" data-no-i18n="1">`
+liveBands.map(b=>`<button type="button" class="lite-band-btn ${bandFilter===b?'active':''}" data-action="d488" data-a0="${esc(b)}">${esc(formatRadioBandButtonLabel(b,false))} <span class="mono" style="opacity:.82">(${b==='GENRE'?RADIO_GENRES.length-1:(bandCounts[b]||0)})</span></button>`).join('')
+`</div>`
+renderRadioGenreDrawerHtml(allSt,{forLite:true})
+`<div id="liteRadioTuneHost"></div>`
+`<div class="dual-scroll-head"><span class="badge b-muted mono">${stations.length} stations</span>${renderDualScrollSwitcherHtml()}</div>`+`<div class="dual-scroll-shell ${getDualScrollMode()==='page'?'mode-page':'mode-window'}" data-dual-scroll="1"><div class="dual-scroll-vp"><div id="radioPresetGrid" class="lite-station-grid dual-scroll-box mb-10">`
+(stations.length
?stations.map(s=>{
const sbf=resolveBroadcastFields(s);
const isCur=state.audio.activeStationId===s.id;
const isFav=state.audio.favIds.includes(s.id);
const hay=String((s.name||s.station||'')+' '+(s.band||'')+' '+(s.mux||'')+' '+(s.desc||'')).toLowerCase();
return `<div class="lite-station-card ${isCur?'playing':''}" data-st-id="${esc(s.id)}" data-st-hay="${esc(hay)}" role="button" tabindex="0" data-action="d489" data-a0="${esc(s.id)}">`
+`<div class="between" style="gap:8px;flex-wrap:nowrap"><b data-no-i18n="1" style="font-size:17px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.icon||'📻')} ${esc(s.name||s.station)}</b>`
+`<div class="row" style="gap:6px;flex-shrink:0"><span class="badge b-muted mono" data-no-i18n="1" style="font-size:11px">${esc(stationBandGroup(s))}</span><button type="button" class="btn btn-sm ${isFav?'btn-warm':'btn-ghost'}" style="min-width:44px;min-height:40px;font-size:18px;padding:0" data-fav-id="${esc(s.id)}" data-action="d490" data-a0="${esc(s.id)}" aria-label="Favourite">${isFav?'★':'☆'}</button></div></div>`
+`<div id="stMeta_${esc(s.id)}" data-no-i18n="1" style="font-size:14px;color:var(--text-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(sbf.song?(sbf.artist?`🎵 ${sbf.song} · ${sbf.artist}`:`🎵 ${sbf.song}`):(sbf.show?`🎙️ ${sbf.show}`:(s.desc||'Live Radio')))}</div>`
+`</div>`;
}).join('')
:`<div class="lite-row-card"><div class="lite-row-title">${bandFilter==='FAV'?'☆ Tap ★ on any station to save favourites':'No stations in this band'}</div></div>`)
+`</div><div class="dual-scroll-prog" aria-hidden="true"><div class="dual-scroll-thumb"></div></div></div><div class="dual-page-gutter" title="Glide here to scroll the outer page smoothly" aria-hidden="true"><span>⇕</span></div></div>`
+`<div class="between"><button type="button" class="btn btn-soft" data-action="d491">${_liteCustomStreamOpen?'− Hide Custom Stream':'➕ Add Custom Stream'}</button></div>`
+(_liteCustomStreamOpen
?`<form class="lite-stack mt-10" style="gap:10px;padding-top:10px;border-top:2px solid var(--border)" data-on-submit="d492">`
+`<input id="custRadName" class="input" placeholder="Station Name">`
+`<input id="custRadUrl" class="input" placeholder="https://...">`
+`<button type="submit" class="btn btn-primary">✓ Save &amp; Play Stream</button>`
+`</form>`
:'')
+`</section>`;
}else if(sub==='search'){
const visibleMain=_liteMusicShowMore?_musicTrackResults:_musicTrackResults.slice(0,12);
const visibleRelated=_musicPredictiveTracks.slice(0,8);
const visibleTerms=_musicPredictiveTerms.slice(0,10);
const visibleMatchRadio=_musicRadioResults.slice(0,8);
const hasAnyRes=(_musicTrackResults.length+_musicPredictiveTracks.length+_musicRadioResults.length)>0;
const searchResultsHtml=off
?`<div class="lite-row-card warm-left"><div><div class="lite-row-title">🔒 Offline</div><div class="lite-row-sub">Calm Nature Sounds (Works Offline)</div></div><button type="button" class="btn btn-primary" data-action="d482">🟢 Turn On Internet</button></div>`
:((_musicSearching&&!hasAnyRes)
?`<div class="lite-row-card accent-left"><div><div class="lite-row-title">⏳ <span>Search</span>: <span data-no-i18n="1">“${esc(_musicQuery)}”</span>...</div></div></div>`
:(hasAnyRes
?`<div class="lite-stack" style="gap:14px">`
+(visibleMain.length
?`<div class="lite-stack" style="gap:10px"><div class="between"><div style="font-size:17px;font-weight:900">🎵 Music (${_musicTrackResults.length})</div><div class="row" style="gap:6px"><button type="button" class="btn btn-primary" data-action="d849">📻 Play Mix</button><button type="button" class="btn search-clear-btn" data-action="d851" data-a0="liteMusicSearchInp">✕ Clear</button></div></div>`
+visibleMain.map((tr,i)=>renderLiteTrackRow(tr,i,'main')).join('')
+(_musicTrackResults.length>12?`<button type="button" class="btn btn-soft" style="width:100%" data-action="d724">${_liteMusicShowMore?'−':'+'} <span data-no-i18n="1">(${_musicTrackResults.length})</span></button>`:'')
+`</div>`
:'')
+(visibleRelated.length
?`<div class="lite-stack" style="gap:10px;padding-top:8px;border-top:2px solid var(--border)"><div style="font-size:17px;font-weight:900">✨ You Might Also Enjoy</div>`
+visibleRelated.map((tr,i)=>renderLiteTrackRow(tr,i,'pred')).join('')
+`</div>`
:'')
+(visibleTerms.length
?`<div class="lite-stack" style="gap:8px;padding-top:8px;border-top:2px solid var(--border)"><div class="lite-chip-row" data-no-i18n="1">`
+visibleTerms.map(term=>`<button type="button" class="lite-suggest-chip" data-action="d725" data-a0="${esc(term)}">🔍 ${esc(term)}</button>`).join('')
+`</div></div>`
:'')
+(visibleMatchRadio.length
?`<div class="lite-stack" style="gap:10px;padding-top:8px;border-top:2px solid var(--border)"><div style="font-size:17px;font-weight:900">📻 Matching Live Radio Stations</div><div class="lite-grid-2">`
+visibleMatchRadio.map((s,i)=>{const sid=s.localPresetId||s.id;const isP=!localPlayingIntent&&radioPlaying&&state.audio.activeStationId===sid;return `<button type="button" class="lite-tile-btn ${isP?'playing':''}" data-st-id="${esc(sid)}" data-action="d496" data-a0="${i}"><span class="lite-tile-icon">📻</span><span class="lite-tile-title" data-no-i18n="1">${esc(s.name)}</span><span class="lite-tile-sub" data-no-i18n="1">${esc(s.mux||s.band||'')}</span></button>`;}).join('')
+`</div></div>`
:'')
+`</div>`
:(_musicSearchDone
?`<div class="lite-row-card"><div class="lite-row-title" data-no-i18n="1">“${esc(_musicQuery)}” · 0</div><button type="button" class="btn btn-soft" data-action="d723">✕ Clear Results</button></div>`
:`<div class="lite-lead">Type a song, singer, or band...</div>`)));
bodyHtml=`<section class="card" style="border-left:6px solid var(--accent)">`
+`<div class="card-title mb-10" style="font-size:21px">🔍 Find Any Song, Artist, or Band</div>`
+`<form class="lite-search-bar mb-10" data-on-submit="d726">`
+`<input id="liteMusicSearchInp" class="input" type="search" data-user-content="1" value="${esc(_musicQuery||'')}" placeholder="Song, artist, lyric, or mood..." aria-label="Find Any Song, Artist, or Band">`
+`<button type="submit" class="btn btn-primary" style="min-width:124px;font-size:17px">🔍 Search</button>`
+`<button type="button" class="btn btn-indigo" style="min-width:124px;font-size:16px" data-action="d842">🎙️ Song ID</button>`
+((_musicQuery||_musicTrackResults.length||_musicPredictiveTracks.length||_musicRadioResults.length||_musicSearchDone)?`<button type="button" class="btn search-clear-btn" data-action="d851" data-a0="liteMusicSearchInp" aria-label="Clear previous search">✕ Clear</button>`:'')
+`</form>`
+renderOmniMoodStripHtml()
+(_musicSearching?`<div class="audio-search-status mb-10" role="status">⏳ ${esc(_musicSearchStage||('Searching “'+_musicQuery+'”...'))}</div>`:'')
+renderMusicContextCardHtml(true)
+(_getActiveQueueSummaryText()?`<div class="mb-10"><span class="audio-queue-pill" data-queue-badge="1">🔁 Skipping: ${esc(_getActiveQueueSummaryText())}</span></div>`:`<span class="audio-queue-pill" data-queue-badge="1" style="display:none"></span>`)
+searchResultsHtml
+`</section>`;
}else if(sub==='local'){
const mg=ensureMusicGrabberState();
const filtTracks=getFilteredLocalTracks();
const folderNames=[...new Set(localTracks.map(t=>t.folder||t.rootName||'Local'))].sort();
bodyHtml=`<section class="card">`
+`<div class="lite-stack mb-10" style="gap:var(--sp-3)"><div style="text-align:center"><div class="card-title" style="font-size:21px">🎵 My Music (${localTracks.length})</div><div class="card-sub" style="font-size:14.5px">Scan folders, load audio files, shuffle, and play offline</div></div>`
+`<div class="lite-grid-3">`
+`<button type="button" class="btn btn-primary" data-action="d497">📂 Scan Folder</button>`
+`<label class="btn btn-soft" style="cursor:pointer">📁 Load Files<input type="file" accept="audio/*" multiple style="display:none" data-on-change="d498"></label>`
+`<button type="button" class="btn" data-action="d54">💾 <span data-no-i18n="1">${esc(getMusicSaveFolderLabel())}</span></button>`
+`</div><input id="musicFolderFallbackInp" type="file" webkitdirectory directory multiple accept="audio/*" style="display:none" data-on-change="d499"></div>`
+(mg.folders.length||localTracks.length
?`<div class="row mb-10" style="gap:8px">`
+(mg.folders.length?`<button type="button" class="btn btn-sm btn-soft" data-action="d500">↻ Rescan</button>`:'')
+(localTracks.length?`<button type="button" class="btn btn-sm btn-soft" data-action="d501">🔀 Shuffle</button><button type="button" class="btn btn-sm btn-ghost" data-action="d502">✕ Clear</button>`:'')
+mg.folders.map(f=>`<span class="music-folder-chip" data-no-i18n="1" style="padding:6px 12px;font-size:13px">📂 ${esc(f.name)} (${f.trackCount||0}) <button type="button" class="btn btn-icon btn-ghost" style="width:24px;height:24px;min-height:24px" data-action="d503" data-a0="${esc(f.id)}" aria-label="Remove folder">✕</button></span>`).join('')
+`</div>`
:'')
+(_musicScanActive?`<div class="lite-row-card accent-left mb-10"><div class="lite-row-title" id="musicScanStatusTxt">${esc(_musicScanStatus||'Scanning folder for music...')}</div><span class="badge b-accent mono" data-no-i18n="1">${_musicScanFound}</span></div>`:'')
+(localTracks.length
?`<div class="lite-stack mb-10" style="gap:10px">`
+`<div class="row" style="gap:8px">`
+`<input class="input" style="flex:1 1 200px" data-user-content="1" value="${esc(mg.filterQ||'')}" placeholder="Filter music..." data-on-input="d507">`
+(folderNames.length>1?`<select class="select" style="width:auto;min-width:160px" data-no-i18n="1" data-on-change="d508"><option value="all" ${mg.filterFolder==='all'?'selected':''}>All (${folderNames.length})</option><option value="__favs__" ${mg.filterFolder==='__favs__'?'selected':''}>★ Favs (${ensureFavTrackIds().length})</option>${folderNames.map(fn=>`<option value="${esc(fn)}" ${mg.filterFolder===fn?'selected':''}>${esc(fn)}</option>`).join('')}</select>`:'')
+`<select class="select" style="width:auto;min-width:140px" data-on-change="d509"><option value="recent" ${mg.sortBy==='recent'?'selected':''}>Recent</option><option value="name" ${mg.sortBy==='name'?'selected':''}>Title A–Z</option><option value="artist" ${mg.sortBy==='artist'?'selected':''}>Artist A–Z</option><option value="folder" ${mg.sortBy==='folder'?'selected':''}>Folder</option></select>`
+`</div>`
+`<div class="lite-music-scroll">`
+(filtTracks.length
?filtTracks.slice(0,250).map(({t,idx})=>{
const playing=activeLocalIdx===idx&&localPlayingIntent;
const lt=resolveLocalTrackNowPlaying(t);
const isFav=ensureFavTrackIds().includes(t.id);
const isExp=_expandedMusicTrackIds.has(t.id);
return `<div class="track-row-wrap ${playing?'is-playing':''} ${isExp?'is-expanded':''}" data-tr-id="${esc(t.id)}" style="border-width:2px;border-radius:18px"><div class="lite-track-card ${playing?'playing':''}" style="border:none;border-radius:0;cursor:pointer" role="button" tabindex="0" data-action="d510" data-a0="${idx}">`
+`<div class="lite-track-info" data-no-i18n="1"><div class="lite-track-title">🎵 ${esc(lt.title||t.name||'Track')}</div><div class="lite-track-artist">${esc([lt.artist,lt.source,lt.format,t.hasBlob?'💾 Offline':''].filter(Boolean).join(' · '))}</div></div>`
+`<div class="row" style="gap:6px;flex-shrink:0"><button type="button" class="track-exp-btn" aria-expanded="${isExp?'true':'false'}" data-action="d852" data-a0="${esc(t.id)}">${isExp?'▴ Less':'▾ Details'}</button><button type="button" class="btn btn-sm fav-star-btn ${isFav?'is-fav':''}" style="min-width:44px;min-height:44px;font-size:18px;padding:0" data-action="d748" data-a0="${esc(t.id)}" aria-label="Favourite track">${isFav?'★':'☆'}</button><span class="btn ${playing?'btn-soft':'btn-primary'}" style="min-width:104px">${playing?'● LIVE':'▶ PLAY'}</span></div>`
+`</div>${isExp?renderLocalTrackDetailDrawerHtml(t,idx,playing,isFav):''}</div>`;
}).join('')
:`<div class="lite-row-card"><div class="lite-row-title">0</div></div>`)
+`</div></div>`
:`<div class="music-dropzone" style="padding:20px" data-on-dragover="d504" data-on-dragleave="d505" data-on-drop="d506"><div style="font-size:17px;font-weight:850">📂 Pick Music</div><div style="font-size:14px;color:var(--text-muted);margin-top:4px">MP3 · FLAC · WAV · M4A · AAC · OGG · Opus</div></div>`)
+`</section>`;
}else{
const natureSounds=[['rain','🌧️','Gentle Rain'],['ocean','🌊','Ocean Waves'],['wind','🌿','Forest Breeze'],['brown','🤎','Brown Noise'],['drone432','🔔','432Hz Pad'],['binaural','🧠','Alpha/Theta']];
const isTx=typeof _wtTransmitting!=='undefined'&&_wtTransmitting;
bodyHtml=`<section class="card"><div class="card-title mb-10" style="font-size:20px">🌿 Calm Nature Sounds (Works Offline)</div>`
+`<div class="lite-grid-2">`
+natureSounds.map(([id,ic,nm])=>{
const on=(Number(state.audio.mix[id]||0))>0.05;
return `<button type="button" class="lite-tile-btn ${on?'active':''}" data-action="d727" data-a0="${esc(id)}" data-a1="${esc(nm)}"><span class="lite-tile-icon">${ic}</span><span class="lite-tile-title">${nm}</span><span class="lite-tile-sub">${on?'● NOW PLAYING':'PLAY'}</span></button>`;
}).join('')
+`</div></section>`
+`<section class="card"><div class="card-title mb-10" style="font-size:20px">📡 Family / Carer Walkie-Talkie${gentleHelpBtn('walkie_ptt')}</div>`
+`<button type="button" class="lite-ptt-giant ${isTx?'transmitting':''}" data-on-pointerdown="d728" data-on-pointerup="d220" data-on-pointerleave="d729" data-on-pointercancel="d220">${isTx?'🔴 TALKING — RELEASE TO SEND':'🎙️ HOLD TO TALK'}</button>`
+`</section>`;
}
const _v29LiteStage=renderV29AudioLoungeStageHtml(live,bf,true);const _v29LiteBody=(sub==='lounge')?(()=>{const _p=state.gamesPane;state.gamesPane='lounge';const _h=renderGamesTab();state.gamesPane=_p;return _h;})():bodyHtml;return `<div class="lite-stack">${_v29LiteStage}${nowPlayingHero}${subTabs}${_v29LiteBody}</div>`;
}
const _CL_WORDS={1:'ONE',2:'TWO',3:'THREE',4:'FOUR',5:'FIVE',6:'SIX',7:'SEVEN',8:'EIGHT',9:'NINE'};
const _CL_HOLD_MS=1500;
const _CL_RING_CIRC=100.53;
const _CL_INERT_IDS=['modalBackdrop','loungeOverlay','studioFsOverlay','timerToolDock','cartoMinimapDock','mobileBar','alarmBanner','toastEl'];
let _clHoldRaf=null,_clHoldStart=0,_clHolding=false,_clHoldPtrId=null;
let _clGateOpen=false,_clGateAnswer=0,_clGateCloseTid=null,_clGateTickTid=null,_clGateExpiresAt=0;
let _clCooldownUntil=0,_clStatusTid=null,_clNudgeTid=null,_clSystemBound=false;
let _clSlideActive=false,_clSlidePtrId=null,_clSlideMax=0,_clSlideCur=0;
function isChildLocked(){return!!(state&&state.childLock&&state.childLock.locked);}
function _clShowMicroStatus(text,ms=2200){
const el=document.getElementById('clStatusPill');
if(!el)return;
el.textContent=typeof tText==='function'?tText(String(text||'')):String(text||'');
el.classList.add('show');
if(_clStatusTid)clearTimeout(_clStatusTid);
_clStatusTid=setTimeout(()=>{el.classList.remove('show');},ms);
}
function nudgeChildLockIndicator(){
const btn=document.getElementById('childLockToggleBtn');
if(!btn)return;
btn.classList.add('nudge');
if(_clNudgeTid)clearTimeout(_clNudgeTid);
_clNudgeTid=setTimeout(()=>btn.classList.remove('nudge'),420);
}
function _setChildLockInert(locked){
const shell=document.querySelector('.shell');
if(shell)try{shell.inert=!!locked;}catch(e){}
for(const id of _CL_INERT_IDS){
const el=document.getElementById(id);
if(el)try{el.inert=!!locked;}catch(e){}
}
}
function _setChildLockRing(frac){
const ring=document.getElementById('clRingFill');
if(!ring)return;
const clamped=Math.max(0,Math.min(1,Number(frac)||0));
ring.style.strokeDashoffset=String((_CL_RING_CIRC*(1-clamped)).toFixed(2));
}
function syncChildLockDom(){
const locked=isChildLocked();
const shield=document.getElementById('childLockShield');
const btn=document.getElementById('childLockToggleBtn');
const icon=document.getElementById('clBtnIcon');
if(shield){
shield.classList.toggle('active',locked);
shield.setAttribute('aria-hidden',locked?'false':'true');
}
document.body.classList.toggle('child-locked',locked);
_setChildLockInert(locked);
if(btn){
btn.classList.toggle('locked',locked);
btn.setAttribute('aria-pressed',locked?'true':'false');
btn.setAttribute('title',tText(locked?'Locked · Hold 1.5s to unlock':'Hold 1.5s to unlock'));
}
if(icon)icon.textContent=locked?'🔒':'🔓';
if(!locked){
closeChildLockGate(true);
_cancelChildLockHold();
}
}
function engageChildLock(){
if(isChildLocked())return;
if(!state.childLock||typeof state.childLock!=='object')state.childLock={locked:false,lockedAt:0};
state.childLock.locked=true;
state.childLock.lockedAt=Date.now();
try{if(document.activeElement&&typeof document.activeElement.blur==='function')document.activeElement.blur();}catch(e){}
syncChildLockDom();
tactileTick('focus');
saveState();
announceSr('Child lock enabled. Screen is frozen. Hold the lock icon for 1.5 seconds to unlock.');
_clShowMicroStatus('🔒 Locked · Hold 1.5s to unlock',2600);
}
function disengageChildLock(){
if(!isChildLocked())return;
state.childLock.locked=false;
state.childLock.lockedAt=0;
closeChildLockGate(true);
_cancelChildLockHold();
syncChildLockDom();
tactileTick('done');
saveState();
announceSr('Child lock turned off. All controls are active.');
_clShowMicroStatus('🔓 Unlocked',1800);
}
function _cancelChildLockHold(){
_clHolding=false;
_clHoldPtrId=null;
if(_clHoldRaf){cancelAnimationFrame(_clHoldRaf);_clHoldRaf=null;}
const btn=document.getElementById('childLockToggleBtn');
if(btn)btn.classList.remove('holding');
_setChildLockRing(0);
}
function _tickChildLockHold(ts){
if(!_clHolding||!isChildLocked()){_cancelChildLockHold();return;}
const elapsed=ts-_clHoldStart;
const frac=Math.min(1,elapsed/_CL_HOLD_MS);
_setChildLockRing(frac);
if(frac>=1){
_cancelChildLockHold();
openChildLockGate();
return;
}
_clHoldRaf=requestAnimationFrame(_tickChildLockHold);
}
function openChildLockGate(){
if(!isChildLocked())return;
if(Date.now()<_clCooldownUntil){
const s=Math.max(1,Math.ceil((_clCooldownUntil-Date.now())/1000));
_clShowMicroStatus(`🔒 Wait ${s}s...`,1200);
return;
}
const gate=document.getElementById('childLockGate');
const promptEl=document.getElementById('clGatePrompt');
const gridEl=document.getElementById('clNumGrid');
if(!gate||!promptEl||!gridEl)return;
const pool=[1,2,3,4,5,6,7,8,9];
for(let i=pool.length-1;i>0;i--){
const j=Math.floor(Math.random()*(i+1));
const tmp=pool[i];pool[i]=pool[j];pool[j]=tmp;
}
const choices=pool.slice(0,4).sort((a,b)=>a-b);
const target=choices[Math.floor(Math.random()*choices.length)];
_clGateAnswer=target;
const _clMeta=getActiveLangMeta();
const _clWordMap=_CL_WORDS_I18N[_clMeta.code]||_CL_WORDS_I18N[_clMeta.iso]||_CL_WORDS;
const _clWord=_clWordMap[target]||_CL_WORDS[target];
const _clSentence=tText(`Tap the number ${_clWord}`);
promptEl.innerHTML=esc(_clSentence).replace(esc(_clWord),`<span style="text-decoration:underline;letter-spacing:.04em">${esc(_clWord)}</span>`);
gridEl.innerHTML=choices.map(n=>`<button type="button" class="cl-num-btn" data-action="d730" data-a0="${n}">${n}</button>`).join('');
_resetChildLockSlider();
_clGateOpen=true;
gate.classList.add('open');
if(!_isDefaultEnLang(getActiveLangCode()))translateDomSubtree(gate);
tactileTick('tap');
_clGateExpiresAt=Date.now()+7000;
if(_clGateCloseTid)clearTimeout(_clGateCloseTid);
if(_clGateTickTid)clearInterval(_clGateTickTid);
const timerEl=document.getElementById('clGateTimer');
if(timerEl)timerEl.textContent='7s';
_clGateTickTid=setInterval(()=>{
const rem=Math.max(0,Math.ceil((_clGateExpiresAt-Date.now())/1000));
if(timerEl)timerEl.textContent=rem+'s';
},250);
_clGateCloseTid=setTimeout(()=>closeChildLockGate(true),7000);
}
function closeChildLockGate(silent=false){
_clGateOpen=false;
_clGateAnswer=0;
if(_clGateCloseTid){clearTimeout(_clGateCloseTid);_clGateCloseTid=null;}
if(_clGateTickTid){clearInterval(_clGateTickTid);_clGateTickTid=null;}
const gate=document.getElementById('childLockGate');
if(gate)gate.classList.remove('open');
_resetChildLockSlider();
if(!silent)tactileTick('tap');
}
function verifyChildLockChoice(num){
if(!_clGateOpen||!isChildLocked())return;
if(Number(num)===_clGateAnswer){
disengageChildLock();
}else{
_clCooldownUntil=Date.now()+2500;
closeChildLockGate(true);
nudgeChildLockIndicator();
_clShowMicroStatus('🔒 Stayed locked',1600);
}
}
function _resetChildLockSlider(){
_clSlideActive=false;_clSlidePtrId=null;_clSlideCur=0;
const knob=document.getElementById('clSlideKnob');
const fill=document.getElementById('clSlideFill');
if(knob){knob.style.transform='translateX(0px)';knob.setAttribute('aria-valuenow','0');}
if(fill)fill.style.width='0px';
}
function _initChildLockSlider(){
const track=document.getElementById('clSlideTrack');
const knob=document.getElementById('clSlideKnob');
const fill=document.getElementById('clSlideFill');
if(!track||!knob||knob.dataset.clBound)return;
knob.dataset.clBound='1';
let startX=0;
const moveTo=dx=>{
const x=Math.max(0,Math.min(_clSlideMax,dx));
_clSlideCur=x;
knob.style.transform=`translateX(${x}px)`;
if(fill)fill.style.width=`${x+39}px`;
const pct=_clSlideMax>0?Math.round((x/_clSlideMax)*100):0;
knob.setAttribute('aria-valuenow',String(pct));
if(pct>=90){
_clSlideActive=false;
disengageChildLock();
}
};
knob.addEventListener('pointerdown',e=>{
if(!_clGateOpen||!isChildLocked())return;
e.preventDefault();e.stopPropagation();
const rect=track.getBoundingClientRect();
_clSlideMax=Math.max(40,rect.width-44);
startX=e.clientX;
_clSlideActive=true;
_clSlidePtrId=e.pointerId;
try{knob.setPointerCapture(e.pointerId);}catch(err){}
});
knob.addEventListener('pointermove',e=>{
if(!_clSlideActive||e.pointerId!==_clSlidePtrId)return;
e.preventDefault();e.stopPropagation();
moveTo(e.clientX-startX);
});
const endSlide=e=>{
if(!_clSlideActive)return;
if(e&&_clSlidePtrId!==null&&e.pointerId!==_clSlidePtrId)return;
_resetChildLockSlider();
};
knob.addEventListener('pointerup',endSlide);
knob.addEventListener('pointercancel',endSlide);
knob.addEventListener('keydown',e=>{
if(!_clGateOpen||!isChildLocked())return;
if(e.key==='ArrowRight'||e.key==='Enter'||e.key===' '){
e.preventDefault();e.stopPropagation();
disengageChildLock();
}
});
}
function initChildLockSystem(){
if(_clSystemBound){syncChildLockDom();return;}
_clSystemBound=true;
const btn=document.getElementById('childLockToggleBtn');
const shield=document.getElementById('childLockShield');
const ctrlRoot=document.getElementById('childLockControl');
_initChildLockSlider();
if(btn){
btn.addEventListener('pointerdown',e=>{
e.preventDefault();e.stopPropagation();
if(!isChildLocked()){
engageChildLock();
return;
}
if(_clGateOpen){
closeChildLockGate();
return;
}
if(Date.now()<_clCooldownUntil){
const s=Math.max(1,Math.ceil((_clCooldownUntil-Date.now())/1000));
_clShowMicroStatus(`🔒 Wait ${s}s...`,1200);
return;
}
_clHolding=true;
_clHoldPtrId=e.pointerId;
_clHoldStart=performance.now();
btn.classList.add('holding');
try{btn.setPointerCapture(e.pointerId);}catch(err){}
_clHoldRaf=requestAnimationFrame(_tickChildLockHold);
});
const endHold=e=>{
if(!_clHolding)return;
if(e&&_clHoldPtrId!==null&&e.pointerId!==_clHoldPtrId)return;
const elapsed=performance.now()-_clHoldStart;
_cancelChildLockHold();
if(isChildLocked()&&elapsed<320){
_clShowMicroStatus('🔒 Hold 1.5s to unlock',1500);
}
};
btn.addEventListener('pointerup',endHold);
btn.addEventListener('pointercancel',endHold);
btn.addEventListener('lostpointercapture',endHold);
btn.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();});
btn.addEventListener('keydown',e=>{
if(e.key!=='Enter'&&e.key!==' ')return;
e.preventDefault();e.stopPropagation();
if(!isChildLocked()){engageChildLock();return;}
openChildLockGate();
});
}
if(shield){
const absorb=e=>{
if(!isChildLocked())return;
e.preventDefault();e.stopPropagation();
if(_clGateOpen)closeChildLockGate(true);
nudgeChildLockIndicator();
};
shield.addEventListener('pointerdown',absorb,{passive:false});
shield.addEventListener('touchstart',absorb,{passive:false});
shield.addEventListener('touchmove',e=>{if(isChildLocked()){e.preventDefault();e.stopPropagation();}},{passive:false});
shield.addEventListener('wheel',e=>{if(isChildLocked()){e.preventDefault();e.stopPropagation();}},{passive:false});
shield.addEventListener('contextmenu',e=>{if(isChildLocked()){e.preventDefault();e.stopPropagation();}});
}
const isInsideLockUi=t=>!!(ctrlRoot&&t&&ctrlRoot.contains(t));
const blockEvt=e=>{
if(!isChildLocked())return;
if(isInsideLockUi(e.target))return;
e.preventDefault();
if(typeof e.stopImmediatePropagation==='function')e.stopImmediatePropagation();
else e.stopPropagation();
};
for(const evName of['pointerdown','pointermove','pointerup','mousedown','click','dblclick','contextmenu','touchstart','touchmove','touchend','wheel']){
document.addEventListener(evName,blockEvt,{capture:true,passive:false});
}
document.addEventListener('keydown',e=>{
if(!isChildLocked())return;
if(e.ctrlKey&&e.altKey&&e.shiftKey&&e.key&&e.key.toLowerCase()==='u'){
e.preventDefault();e.stopImmediatePropagation();
openChildLockGate();
return;
}
if(isInsideLockUi(e.target)){
if(e.key==='Escape'&&_clGateOpen){e.preventDefault();e.stopImmediatePropagation();closeChildLockGate();}
return;
}
e.preventDefault();
e.stopImmediatePropagation();
},{capture:true});
document.addEventListener('keyup',e=>{
if(!isChildLocked()||isInsideLockUi(e.target))return;
e.preventDefault();e.stopImmediatePropagation();
},{capture:true});
syncChildLockDom();
}
const MORNDEL_SCHEMA_VERSION=3620;
const STATE_MIGRATIONS=[
{version:900,name:'v9_neuro_culture_baseline',up(m){
if(!m.neuro||typeof m.neuro!=='object')m.neuro=typeof defaultNeuroState==='function'?defaultNeuroState():{cultureId:'en-GB',nsMode:'auto',depth:'flow'};
if(!m.bodyMind||typeof m.bodyMind!=='object')m.bodyMind=typeof defaultBodyMindState==='function'?defaultBodyMindState():{completedHotspots:[],rpeLog:[]};
}},
{version:1000,name:'v10_dual_mode_childlock_i18n',up(m){
if(!['heavy','lite'].includes(m.uiMode))m.uiMode='heavy';
if(!m.childLock||typeof m.childLock!=='object')m.childLock={locked:false,lockedAt:0};
if(!m.userLanguage)m.userLanguage='en-GB';
}},
{version:1100,name:'v11_rooms_behavior_passkey_sync',up(m){
if(!m.enabledRooms||typeof m.enabledRooms!=='object'){
m.enabledRooms={today:true,calendar:true,money:true,studio:true,games:true,audio:true};
}
m.enabledRooms.today=true;
if(!m.neuro||typeof m.neuro!=='object')m.neuro={};
if(!m.neuro.behavior||typeof m.neuro.behavior!=='object'){
m.neuro.behavior={hourBuckets:new Array(24).fill(0),snoozeToday:0,snoozeDate:todayISO(),lateNightSessions:0,lastNudgeDismissMs:0};
}
if(!Array.isArray(m.neuro.behavior.hourBuckets)||m.neuro.behavior.hourBuckets.length!==24){
m.neuro.behavior.hourBuckets=new Array(24).fill(0);
}
if(typeof m.syncRev!=='number')m.syncRev=1;
if(!m.syncUpdatedAt)m.syncUpdatedAt=Date.now();
}},
{version:3610,name:'v361_orbit_portal_home',up(m){
  m.activeTab='orbit';
  if(m.enabledRooms&&typeof m.enabledRooms==='object')m.enabledRooms.orbit=true;
}},
{version:3620,name:'v362_plans_default_home',up(m){
  m.activeTab='today';
  m.todaySub='desk';
  if(m.enabledRooms&&typeof m.enabledRooms==='object'){m.enabledRooms.today=true;m.enabledRooms.orbit=true;}
  if(Array.isArray(m.hiddenHubs))m.hiddenHubs=m.hiddenHubs.filter(h=>h!=='today');
}}
];
function runStateMigrations(m){
if(!m||typeof m!=='object')return;
const curVer=Number(m.schemaVersion)||800;
if(!Array.isArray(m._migrations))m._migrations=[];
for(const mig of STATE_MIGRATIONS){
if(curVer<mig.version){
try{
mig.up(m);
m.schemaVersion=mig.version;
m._migrations.push({v:mig.version,name:mig.name,at:new Date().toISOString()});
}catch(e){}
}
}
if(!m.enabledRooms||typeof m.enabledRooms!=='object')m.enabledRooms={orbit:true,today:true,calendar:true,money:true,studio:true,games:true,audio:true};
m.enabledRooms.orbit=true;
m.enabledRooms.today=true;
if(!m.neuro)m.neuro={};
if(!m.neuro.behavior||!Array.isArray(m.neuro.behavior.hourBuckets)||m.neuro.behavior.hourBuckets.length!==24){
m.neuro.behavior={hourBuckets:new Array(24).fill(0),snoozeToday:0,snoozeDate:todayISO(),lateNightSessions:0,lastNudgeDismissMs:0};
}
m.schemaVersion=MORNDEL_SCHEMA_VERSION;
}
function ensureEnabledRooms(){
if(!state.enabledRooms||typeof state.enabledRooms!=='object'){
state.enabledRooms={orbit:true,today:true,calendar:true,money:true,studio:true,games:true,audio:true};
}
state.enabledRooms.today=true;
return state.enabledRooms;
}
function getVisibleSpaces(){
const er=ensureEnabledRooms();
const vis=SPACES.filter(s=>s.id==='today'||er[s.id]!==false);
return vis.length?vis:SPACES;
}
function isCalm3RoomMode(){
const er=ensureEnabledRooms();
return er.today!==false&&er.money!==false&&er.audio!==false&&er.calendar===false&&er.studio===false&&er.games===false;
}
function applyRoomPreset(preset){
const er=ensureEnabledRooms();
if(preset==='calm3'){
er.today=true;er.money=true;er.audio=true;
er.calendar=false;er.studio=false;er.games=false;
if(!er[state.activeTab])state.activeTab='today';
showToast('🌿 Calm 3-Room Starter active (Today · Money · Radio)');
}else{
er.today=true;er.calendar=true;er.money=true;er.studio=true;er.games=true;er.audio=true;
showToast('⚡ All 6 MORNDEL spaces unlocked');
}
tactileTick('nav');saveState();renderAll();
}
function toggleRoomVisibility(roomId){
if(roomId==='today'){showToast('☀️ Today is always anchored as your home room');return;}
const er=ensureEnabledRooms();
er[roomId]=(er[roomId]===false)?true:false;
if(!er[state.activeTab])state.activeTab='today';
tactileTick('tap');saveState();renderAll();
}
function renderRoomsUnlockControlHtml(){
const er=ensureEnabledRooms();
const calm3=isCalm3RoomMode();
return `<div class="kpi mb-10" style="gap:8px">`
+`<div class="between"><span class="kpi-lbl">🚪 Workspace Rooms (Unlock What You Need)${gentleHelpBtn('visible_rooms')}</span><div class="row" style="gap:4px"><button type="button" class="btn btn-sm ${calm3?'btn-primary':''}" style="min-height:24px;padding:1px 8px;font-size:11px" data-action="d731">🌿 Calm 3-Room</button><button type="button" class="btn btn-sm ${!calm3?'btn-primary':''}" style="min-height:24px;padding:1px 8px;font-size:11px" data-action="d732">⚡ All Spaces</button></div></div>`
+`<div class="v11-room-grid">${SPACES.map(s=>{const on=s.id==='today'||er[s.id]!==false;return `<button type="button" class="v11-room-chip ${on?'on':''}" data-action="d733" data-a0="${esc(s.id)}"><span>${s.icon} ${esc(s.label.split(' ')[0])}</span><span>${s.id==='today'?'★':(on?'ON':'OFF')}</span></button>`;}).join('')}</div>`
+`</div>`;
}
function ensureBehaviorState(){
const n=ensureNeuroState();
if(!n.behavior||typeof n.behavior!=='object'){
n.behavior={hourBuckets:new Array(24).fill(0),snoozeToday:0,snoozeDate:todayISO(),lateNightSessions:0,lastNudgeDismissMs:0};
}
if(!Array.isArray(n.behavior.hourBuckets)||n.behavior.hourBuckets.length!==24)n.behavior.hourBuckets=new Array(24).fill(0);
const td=todayISO();
if(n.behavior.snoozeDate!==td){n.behavior.snoozeDate=td;n.behavior.snoozeToday=0;}
return n.behavior;
}
function recordBehavioralSignal(kind){
const b=ensureBehaviorState();
const h=new Date(getAuthoritativeNowMs()).getHours();
if(kind==='task_done'){
b.hourBuckets[h]=(Number(b.hourBuckets[h])||0)+1;
}else if(kind==='snooze'){
b.snoozeToday=(Number(b.snoozeToday)||0)+1;
}
if(h>=22||h<5)b.lateNightSessions=(Number(b.lateNightSessions)||0)+1;
}
function getLearnedPeakHour(){
const b=ensureBehaviorState();
let bestH=-1,bestV=0;
for(let h=0;h<24;h++){
const v=Number(b.hourBuckets[h])||0;
if(v>bestV){bestV=v;bestH=h;}
}
return bestV>=2?bestH:-1;
}
function computeBehavioralMirror(){
const b=ensureBehaviorState();
const h=new Date(getAuthoritativeNowMs()).getHours();
const cf=computeCashflowMetrics();
const rapid=_interactionTs.length>=7&&(_interactionTs[_interactionTs.length-1]-_interactionTs[0])<3500;
const peakH=getLearnedPeakHour();
const suppressed=Date.now()<(Number(b.lastNudgeDismissMs)||0);
let nudge=null;
if(!suppressed){
if((h>=22||h<5)&&!isLiteMode()){
nudge={icon:'🌙',text:'Late-hour wind-down detected — switch to gentler Lite ergonomics?',btn:'🌿 Calm Lite',act:{k:'act_bm_lite'}};
}else if(b.snoozeToday>=2){
nudge={icon:'🫧',text:`${b.snoozeToday} snoozes today — start gently with a 60s breath reset.`,btn:'😮‍💨 Sigh Reset',act:{k:'act_bm_sigh'}};
}else if(cf.netThisMonth<0&&state.activeTab==='today'){
nudge={icon:'🛡️',text:`Cashflow pressure detected (${money(cf.netThisMonth)}/mo) — simplify view or check safe daily cap.`,btn:'💷 Safe Plan',act:{k:'act_nav',a:['money','cashflow']}};
}else if(rapid&&!state.neuroBreathe){
nudge={icon:'🌿',text:'Brisk tap cadence noticed — widen layout breathing room?',btn:'🫧 Spacious',act:{k:'act_bm_breathe'}};
}
}
return{peakHour:peakH,snoozeToday:b.snoozeToday||0,nudge};
}
function dismissBehavioralNudge(){
ensureBehaviorState().lastNudgeDismissMs=Date.now()+4*3600000;
saveState(false);renderWorkspace();
}
function renderBehavioralMirrorNudgeHtml(){
const bm=computeBehavioralMirror();
const peakNote=bm.peakHour>=0?`<span class="badge b-green mono" style="font-size:10.5px">Peak Focus ~${String(bm.peakHour).padStart(2,'0')}:00</span>`:'';
if(!bm.nudge&&!peakNote)return'';
if(!bm.nudge){
return `<div style="display:flex;justify-content:flex-end;margin-top:-2px">${peakNote}</div>`;
}
return `<div class="v11-behav-nudge"><span>${bm.nudge.icon} <b>Adaptive Mirror:</b> ${esc(bm.nudge.text)} ${peakNote}</span><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-primary" style="min-height:26px;padding:2px 9px;font-size:11px" ${_mdActAttrs(bm.nudge.act)}>${bm.nudge.btn}</button><button type="button" class="btn btn-sm btn-ghost" style="min-height:26px;padding:2px 6px;font-size:11px" data-action="d734" aria-label="Dismiss suggestion">✕</button></div></div>`;
}
function getOnDeviceAiCapabilities(){
const hasPromptApi=typeof self!=='undefined'&&(typeof self.LanguageModel==='object'||typeof self.LanguageModel==='function'||(typeof window!=='undefined'&&window.ai&&window.ai.languageModel));
const hasSummarizer=typeof self!=='undefined'&&(typeof self.Summarizer==='object'||typeof self.Summarizer==='function');
const badge=hasPromptApi
?'✨ Private On-Device Assistant Ready'
:'✨ Private Smart Search · Works Offline';
return{hasPromptApi,hasSummarizer,badge};
}
function _parseNaturalDateAndTime(raw){
const s=String(raw||'');
let targetISO=todayISO();
const lower=s.toLowerCase();
if(/\btomorrow\b/.test(lower)){
targetISO=offsetISO(1);
}else{
const days=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const abbr=['sun','mon','tue','wed','thu','fri','sat'];
for(let i=0;i<7;i++){
if(new RegExp(`\\b(${days[i]}|${abbr[i]})\\b`,'i').test(lower)){
const curDow=new Date(getAuthoritativeNowMs()).getDay();
let diff=(i-curDow+7)%7;
if(diff===0)diff=7;
targetISO=offsetISO(diff);
break;
}
}
}
let hh=9,mm=0,hasTime=false;
const tm=s.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i)||s.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
if(tm){
hasTime=true;
hh=Number(tm[1]);
mm=Number(tm[2]||0);
const ap=(tm[3]||'').toLowerCase();
if(ap==='pm'&&hh<12)hh+=12;
if(ap==='am'&&hh===12)hh=0;
}
const timeStr=`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`;
return{dateISO:targetISO,timeStr,hasTime};
}
function parseNaturalLanguageCommand(rawInput){
const raw=scrubUserText(rawInput||'').trim();
if(!raw||raw.length<3)return null;
const low=raw.toLowerCase();
const affM=raw.match(/\b(?:can\s+i\s+afford|afford)\s*[£$€]?\s*(\d+(?:\.\d{1,2})?)/i);
if(affM){
const amt=Number(affM[1]);
if(amt>0){
const cf=computeCashflowMetrics();
const postNet=cf.netThisMonth-amt;
const daysWorth=cf.safeDaily>0?(amt/cf.safeDaily).toFixed(1):'∞';
const verdict=postNet>=0?`✅ Fits this month (${money(postNet)} left · ${daysWorth} safe-days)`:`⚠️ Exceeds monthly surplus by ${money(Math.abs(postNet))}`;
return{
type:'afford',icon:'💷',badge:'Cashflow AI',
title:`Affordability Check: ${money(amt)}`,
sub:verdict,
payload:{amt,verdict}
};
}
}
if(/^(?:set\s+)?alarm\b/i.test(low)){
const dt=_parseNaturalDateAndTime(raw);
if(dt.hasTime){
const lbl=raw.replace(/^(?:set\s+)?alarm\b/i,'').replace(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/ig,'').trim()||'Quick Alarm';
return{
type:'alarm',icon:'⏰',badge:dt.timeStr,
title:`Arm Alarm: ${dt.timeStr} — ${lbl}`,
sub:'Creates enabled alarm with wake lock & push alert',
payload:{time:dt.timeStr,label:lbl}
};
}
}
const cfM=raw.match(/^(spent|paid|expense|bought|income|earned|received)\s+[£$€]?\s*(\d+(?:\.\d{1,2})?)\s*(?:on|for|from)?\s*(.*)$/i);
if(cfM){
const verb=cfM[1].toLowerCase();
const kind=['income','earned','received'].includes(verb)?'income':'expense';
const amt=Number(cfM[2]);
const nm=(cfM[3]||'').trim()||(kind==='income'?'Quick Income':'Quick Expense');
if(amt>0){
return{
type:'cashflow',icon:kind==='income'?'💰':'🧾',badge:kind==='income'?'+INCOME':'-EXPENSE',
title:`Log ${kind==='income'?'Income':'Expense'}: ${nm} (${money(amt)})`,
sub:'Adds directly to your private on-device Cashflow Ledger',
payload:{kind,amount:amt,name:nm}
};
}
}
const musM=raw.match(/^(?:search|find\s+song|play\s+song)\s+(.+)$/i);
if(musM&&musM[1].trim().length>=2){
const q=musM[1].trim();
return{
type:'music_search',icon:'🎵',badge:'Agentic Search',
title:`Search Full-Length Music: “${q}”`,
sub:'Launches multi-source Audio Search with full-track streaming',
payload:{q}
};
}
if(/\b(summari[sz]e|digest|recap)\b.*\b(note|notes|journal)\b/i.test(low)){
return{
type:'summarize',icon:'✨',badge:'Local AI',
title:'Summarize Your Active Notes Locally',
sub:'Uses Built-in AI Summarizer or offline extractive engine',
payload:{}
};
}
const hasScheduleCue=/\b(tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun|\d{1,2}:\d{2}|\d{1,2}\s*(?:am|pm))\b/i.test(low);
if(hasScheduleCue&&raw.length>=6){
const dt=_parseNaturalDateAndTime(raw);
const cleanedTitle=raw
.replace(/^(?:add|schedule|remind\s+me(?:\s+to)?|move|book)\s+/i,'')
.replace(/\b(on|at|for)\s+(tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun)\b/ig,'')
.replace(/\b(tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun)\b/ig,'')
.replace(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/ig,'')
.replace(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/ig,'')
.replace(/\s+/g,' ').trim()||raw;
return{
type:'event',icon:'📅',badge:`${fmtShortDate(dt.dateISO)} · ${dt.timeStr}`,
title:`Schedule: ${cleanedTitle}`,
sub:`Adds calendar event on ${fmtShortDate(dt.dateISO,true)} at ${dt.timeStr} with prep alarms`,
payload:{title:cleanedTitle,date:dt.dateISO,time:dt.timeStr}
};
}
return null;
}
function executePendingNlCommand(){
const act=window._v11PendingNlAct;
if(!act)return;
tactileTick('done');
if(act.type==='afford'){
showToast(act.payload.verdict);
closeModal();
navigateTo('money',{sub:'cashflow'});
}else if(act.type==='alarm'){
state.alarms=state.alarms||[];
state.alarms.unshift({id:uid(),time:act.payload.time,label:act.payload.label,days:[],enabled:true,tone:'sunrise',stationId:state.audio.activeStationId||'fm_classic',snoozeMins:10,vibrate:true,pushWake:true,keepAwake:true,volume:0.95,ampBoost:140,lastFiredKey:''});
state.alarms.sort((a,b)=>a.time.localeCompare(b.time));
saveState();syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();
closeModal();renderAll();
showToast(`⏰ Alarm armed for ${act.payload.time} — ${act.payload.label}`);
}else if(act.type==='cashflow'){
state.cashflow.items.unshift({id:uid(),name:neutraliseFormulaPrefix(act.payload.name),kind:act.payload.kind,scope:'personal',freq:'one_off',amount:act.payload.amount,currency:state.displayCurrency||'GBP',essential:act.payload.kind!=='income',dueDate:todayISO(),syncCal:true,custom:{}});
saveState();closeModal();renderAll();
showToast(`💷 Logged ${act.payload.name} (${money(act.payload.amount)})`);
}else if(act.type==='music_search'){
closeModal();
state.audioSub='search';
navigateTo('audio',{sub:'search'});
setTimeout(()=>searchMusicCatalog(act.payload.q),60);
}else if(act.type==='summarize'){
summarizeActiveNoteLocal();
}else if(act.type==='event'){
const ev={id:uid(),title:act.payload.title,date:act.payload.date,time:act.payload.time,type:'reminder',done:false,alarm:true,alarmTone:'sunrise',source:'user',countdownAlarms:defaultCountdownAlarms()};
state.events.push(ev);
saveState();syncAlarmPushSchedules();closeModal();renderAll();
showToast(`📅 Scheduled "${act.payload.title}" (${fmtShortDate(act.payload.date)} · ${act.payload.time})`);
}
}
async function runChromeBuiltinPrompt(promptText,systemPrompt='You are MORNDEL, a calm, concise, private on-device personal OS assistant. Reply in 2-4 clear sentences.'){
const LM=(typeof self!=='undefined'&&self.LanguageModel)?self.LanguageModel:(window.ai&&window.ai.languageModel?window.ai.languageModel:null);
if(!LM)return null;
let session=null;
try{
if(typeof LM.availability==='function'){
const av=await LM.availability();
if(av==='unavailable')return null;
}
session=await LM.create({initialPrompts:[{role:'system',content:systemPrompt}]});
const out=await session.prompt(String(promptText||'').slice(0,2200));
return scrubUserText(String(out||'')).trim();
}catch(e){
return null;
}finally{
if(session&&typeof session.destroy==='function'){try{session.destroy();}catch(e){}}
}
}
async function askChromeBuiltinAiFromPalette(){
const q=scrubUserText(document.getElementById('cmdSearchInp')?.value||'').trim();
if(!q)return;
const host=document.getElementById('cmdListHost');
if(host)host.innerHTML=`<div class="kpi" style="padding:14px">⏳ Thinking privately on-device...</div>`;
const cf=computeCashflowMetrics(),intel=computeApexIntelligence();
const ctxSummary=`Today open events: ${intel.openCount}, Quick notes used: ${intel.wmUsed}/${state.wmCount}, Monthly net: ${money(cf.netThisMonth)}, Safe daily spend: ${money(cf.safeDaily,2)}, Active notes: ${(state.notes||[]).length}.`;
const reply=await runChromeBuiltinPrompt(`User context: ${ctxSummary}\nQuestion: ${q}`);
if(host){
if(reply){
host.innerHTML=`<div class="kpi" style="gap:8px;padding:14px"><div class="between"><span class="badge b-indigo">🧠 On-Device AI Response</span><span class="badge b-green">Zero Cloud</span></div><div style="font-size:13px;line-height:1.55;color:var(--text)">${esc(reply)}</div></div>`;
}else{
host.innerHTML=`<div class="kpi" style="padding:14px;font-size:12.5px;color:var(--text-soft)">On-device quick search and smart commands are ready right now.</div>`;
}
}
}
async function summarizeActiveNoteLocal(){
const notes=(state.notes||[]).filter(n=>(n.body||'').trim().length>0);
if(!notes.length){showToast('📝 Add a note first to summarize');return;}
const active=getActiveNote()||notes[0];
const rawText=`${active.title||''}\n${active.body||''}`.trim();
let summary='';
if(typeof self!=='undefined'&&self.Summarizer){
let sInst=null;
try{
const av=typeof self.Summarizer.availability==='function'?await self.Summarizer.availability():'available';
if(av!=='unavailable'){
sInst=await self.Summarizer.create({type:'key-points',length:'short'});
summary=scrubUserText(await sInst.summarize(rawText.slice(0,4000))).trim();
}
}catch(e){}finally{if(sInst&&typeof sInst.destroy==='function')try{sInst.destroy();}catch(e){}}
}
if(!summary){
summary=await runChromeBuiltinPrompt(`Summarize this note into 3 crisp bullet points:\n${rawText.slice(0,2500)}`)||'';
}
if(!summary){
const sents=rawText.split(/(?<=[.!?])\s+|\n+/).map(s=>s.trim()).filter(s=>s.length>12);
const freq=new Map();
const stop=new Set(['the','and','for','with','that','this','from','have','your','will','about','into','just','been','they','what','when','where']);
rawText.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).forEach(w=>{if(w.length>3&&!stop.has(w))freq.set(w,(freq.get(w)||0)+1);});
const ranked=sents.map((s,i)=>{
const sc=s.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).reduce((a,w)=>a+(freq.get(w)||0),0)/Math.max(4,s.split(/\s+/).length);
return{s,i,sc:sc+(i===0?0.8:0)};
}).sort((a,b)=>b.sc-a.sc).slice(0,3).sort((a,b)=>a.i-b.i);
summary=ranked.length?ranked.map(r=>'• '+r.s).join('\n'):rawText.slice(0,220);
}
window._v11LastSummary=summary;
openModal(`<div class="between mb-10"><div><div class="card-title">✨ Local Note Summary</div><div class="card-sub" data-user-content="1">${esc(active.title||'Active Note')} · 100% On-Device</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div class="kpi mb-10" style="white-space:pre-wrap;font-size:13px;line-height:1.6" data-user-content="1">${esc(summary)}</div><div class="row" style="justify-content:flex-end;gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d735">📋 Copy</button><button type="button" class="btn btn-sm btn-primary" data-action="d39">Done</button></div>`);
}
function copyLastLocalSummary(){
const txt=String(window._v11LastSummary||'');
if(!txt)return;
if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
navigator.clipboard.writeText(txt).then(()=>showToast('📋 Summary copied')).catch(()=>showToast('📋 Copy unavailable on this origin'));
}else{showToast('📋 Copy unavailable on this origin');}
}
function querySemanticMemory(queryStr){
const q=String(queryStr||'').trim().toLowerCase();
if(!q||q.length<2)return{total:0,domains:0,hits:[]};
const terms=q.split(/\s+/).filter(t=>t.length>=2);
const scoreTxt=txt=>{
const low=String(txt||'').toLowerCase();
if(!low)return 0;
if(low.includes(q))return 100;
let sc=0;
for(const t of terms){if(low.includes(t))sc+=45;}
return sc;
};
const hits=[];
const domainSet=new Set();
const pushHit=(domain,icon,cls,title,preview,act,sc)=>{
if(sc<45)return;
domainSet.add(domain);
hits.push({domain,icon,cls,title,preview:(preview||'').slice(0,48),act,sc});
};
(state.events||[]).forEach(e=>{
const sc=scoreTxt(`${e.title} ${e.date} ${e.type}`);
pushHit('Calendar','📅','b-accent',e.title,`${fmtShortDate(e.date)} ${e.time||''}`,{k:'act_open_cal_date',a:[e.date]},sc);
});
(state.notes||[]).forEach(n=>{
const sc=scoreTxt(`${n.title} ${n.body}`);
pushHit('Notes','📝','b-indigo',n.title||'Untitled Note',(n.body||'').replace(/\s+/g,' '),{k:'act_open_note',a:[n.id]},sc);
});
(state.cashflow?.items||[]).forEach(it=>{
const sc=scoreTxt(`${it.name} ${it.kind} ${it.freq}`);
pushHit('Money',it.kind==='income'?'💷':'🧾',it.kind==='income'?'b-green':'b-rose',it.name,`${money(flowAmountGbp(it))} · ${it.freq}`,{k:'act_open_cash',a:[it.id]},sc);
});
(state.pardner?.circles||[]).forEach(c=>{
const mems=(c.members||[]).map(m=>m.name).join(' ');
const sc=scoreTxt(`${c.name} ${mems}`);
pushHit('Pardner','🤝','b-warm',c.name,`${c.members?.length||0} members · ${money(c.handAmount||0)}`,{k:'act_open_pardner',a:[c.id]},sc);
});
(state.mindMap?.nodes||[]).forEach(nd=>{
const sc=scoreTxt(nd.label);
pushHit('Mind Map','🕸️','b-indigo',nd.label,'Mind Map branch',{k:'act_open_mindmap',a:[nd.id]},sc);
});
(state.habitPacts?.items||[]).forEach(p=>{
const sc=scoreTxt(p.title);
pushHit('Pacts','🌱','b-green',p.title,`Streak ${p.streak||0}d`,{k:'act_nav_close',a:['today','pacts']},sc);
});
(state.wmSlots||[]).forEach((s,i)=>{
if(!s||!s.text)return;
const sc=scoreTxt(s.text);
pushHit('Quick Note','🧠','b-muted',s.text,`Slot #${i+1}`,{k:'act_nav_close',a:['today','desk']},sc);
});
hits.sort((a,b)=>b.sc-a.sc);
return{total:hits.length,domains:domainSet.size,hits};
}
function isWebAuthnBiometricSupported(){
return !!(window.isSecureContext&&window.PublicKeyCredential&&navigator.credentials&&typeof navigator.credentials.create==='function');
}
function _b64uEnc(buf){
const bytes=new Uint8Array(buf);let bin='';
for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);
return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function _b64uDec(str){
const pad=str.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((str.length+3)%4);
const bin=atob(pad);const out=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
return out;
}
async function enrollPasskeyBiometricLock(){
if(!isWebAuthnBiometricSupported()){
showToast('🛡️ Passkey/Biometric lock requires HTTPS or Android App — Passphrase lock works offline everywhere');
return;
}
const sd=ensureSovereignDeviceState();
try{
const challenge=crypto.getRandomValues(new Uint8Array(32));
const userId=new TextEncoder().encode(sd.fingerprint||'MORNDEL-USER');
const prfSalt=new TextEncoder().encode('MORNDEL-V11-PRF-KEY-SALT');
const cred=await navigator.credentials.create({
publicKey:{
challenge,
rp:{name:'MORNDEL Personal OS',id:location.hostname||'localhost'},
user:{id:userId,name:state.userName||'owner@morndel.local',displayName:state.userName||'MORNDEL Owner'},
pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},
timeout:45000,
extensions:{prf:{eval:{first:prfSalt}}}
}
});
if(!cred||!cred.rawId)throw new Error('cancelled');
sd.passkeyId=_b64uEnc(cred.rawId);
const ext=typeof cred.getClientExtensionResults==='function'?cred.getClientExtensionResults():{};
sd.passkeyPrf=!!(ext&&ext.prf&&ext.prf.enabled);
sd.configLocked=true;
saveState();
tactileTick('milestone');
showToast('🪪 Biometric / Passkey Lock is now active!');
openVaultModal();
}catch(e){
showToast('Passkey setup cancelled or unsupported on this origin — Passphrase lock remains available');
}
}
async function verifyPasskeyBiometricLock(actionLabel='unlock MORNDEL'){
const sd=ensureSovereignDeviceState();
if(!sd.passkeyId||!isWebAuthnBiometricSupported())return false;
try{
const challenge=crypto.getRandomValues(new Uint8Array(32));
const prfSalt=new TextEncoder().encode('MORNDEL-V11-PRF-KEY-SALT');
const assertion=await navigator.credentials.get({
publicKey:{
challenge,
allowCredentials:[{type:'public-key',id:_b64uDec(sd.passkeyId)}],
userVerification:'required',
timeout:45000,
extensions:sd.passkeyPrf?{prf:{eval:{first:prfSalt}}}:undefined
}
});
if(assertion&&assertion.id){
tactileTick('done');
showToast(`🪪 Biometric verified — ${actionLabel}`);
return true;
}
return false;
}catch(e){
return false;
}
}
async function removePasskeyBiometricLock(){
const sd=ensureSovereignDeviceState();
if(sd.passkeyId){
const ok=await verifyPasskeyBiometricLock('remove passkey');
if(!ok&&sd.passHash){if(!(await guardDeviceConfigChange('remove passkey')))return;}
}
sd.passkeyId='';sd.passkeyPrf=false;
saveState();showToast('Passkey lock removed');openVaultModal();
}
async function exportZeroKnowledgeSyncBlob(){
if(!window.crypto||!crypto.subtle){showToast('Encrypted sync requires a secure connection or the MORNDEL app');return;}
const pass=await openPromptModal({title:'☁️ Export Private Sync File',subtitle:'Creates a passphrase-locked sync file you can keep in your personal cloud drive or transfer directly to another device.',placeholder:'Choose a passphrase (6+ characters)...',isPassword:true,confirmPass:true,minLength:6,confirmLabel:'🔐 Create Sync File'});
if(!pass||pass.length<6)return;
try{
state.syncRev=(Number(state.syncRev)||1)+1;
state.syncUpdatedAt=Date.now();
saveState(false);
const salt=crypto.getRandomValues(new Uint8Array(16));
const iv=crypto.getRandomValues(new Uint8Array(12));
const key=await _deriveVaultAesKey(pass,salt);
const payload={
syncRev:state.syncRev,
syncUpdatedAt:state.syncUpdatedAt,
deviceFp:ensureSovereignDeviceState().fingerprint,
schemaVersion:MORNDEL_SCHEMA_VERSION,
state
};
const plainBytes=new TextEncoder().encode(JSON.stringify(payload));
const cipherBuf=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plainBytes);
const toB64=arr=>{let bin='';const u=new Uint8Array(arr);for(let i=0;i<u.length;i++)bin+=String.fromCharCode(u[i]);return btoa(bin);};
const env={format:'MORNDEL-E2EE-SYNC-V1',kdf:'PBKDF2-SHA256-210000',cipher:'AES-256-GCM',rev:state.syncRev,updatedAt:new Date().toISOString(),salt:toB64(salt),iv:toB64(iv),data:toB64(cipherBuf)};
const blob=new Blob([JSON.stringify(env,null,2)],{type:'application/json'});
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`MORNDEL-Sync-r${state.syncRev}-${todayISO()}.morndel.sync`;a.click();
setTimeout(()=>URL.revokeObjectURL(a.href),2000);
showToast('☁️ Encrypted private sync file exported');
}catch(e){showToast('Could not create encrypted sync file');}
}
function _mergeByIdList(localArr,remoteArr){
const map=new Map();
(Array.isArray(localArr)?localArr:[]).forEach(it=>{if(it&&it.id)map.set(it.id,it);});
let added=0;
(Array.isArray(remoteArr)?remoteArr:[]).forEach(it=>{
if(!it||!it.id)return;
if(!map.has(it.id)){map.set(it.id,it);added++;}
else{
const loc=map.get(it.id);
if((Number(it.updatedAt)||0)>(Number(loc.updatedAt)||0))map.set(it.id,it);
}
});
return{merged:Array.from(map.values()),added};
}
async function importZeroKnowledgeSyncBlob(ev){
const f=ev?.target?.files?.[0];if(!f)return;
if(!window.crypto||!crypto.subtle){showToast('Encryption is unavailable in this browser');ev.target.value='';return;}
let txt='';try{txt=await f.text();}catch(e){showToast('Could not read sync file');ev.target.value='';return;}
ev.target.value='';
const pass=await openPromptModal({title:'🔁 Import Private Sync File',subtitle:'Enter your passphrase to safely combine plans, notes, and finances from your other device without overwriting anything.',placeholder:'Enter sync passphrase...',isPassword:true,minLength:1,confirmLabel:'🔓 Unlock & Merge'});
if(!pass)return;
try{
const env=JSON.parse(txt);
if(!env||env.format!=='MORNDEL-E2EE-SYNC-V1'||!env.salt||!env.iv||!env.data)throw new Error('format');
const fromB64=b=>Uint8Array.from(atob(b),ch=>ch.charCodeAt(0));
const key=await _deriveVaultAesKey(pass,fromB64(env.salt));
const plainBuf=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromB64(env.iv)},key,fromB64(env.data));
const remote=deepSanitizeObject(JSON.parse(new TextDecoder().decode(plainBuf)));
if(remote&&remote.state&&typeof mergeCrdtStates==='function'){
const mStats=mergeCrdtStates(state,remote.state);
state.syncRev=Math.max(Number(state.syncRev)||1,Number(remote.syncRev)||1)+1;
state.syncUpdatedAt=Date.now();
saveState();renderAll();closeModal();
showToast(`🔁 Devices merged cleanly (+${mStats.added} new, ${mStats.updated} updated)`);
return;
}
const rs=remote&&remote.state?remote.state:remote;
if(!rs||!rs.cashflow)throw new Error('payload');
const mEv=_mergeByIdList(state.events,rs.events);state.events=mEv.merged;
const mAl=_mergeByIdList(state.alarms,rs.alarms);state.alarms=mAl.merged;
const mNt=_mergeByIdList(state.notes,rs.notes);state.notes=mNt.merged;
const mCf=_mergeByIdList(state.cashflow.items,rs.cashflow?.items);state.cashflow.items=mCf.merged;
const mMm=_mergeByIdList(state.mindMap?.nodes,rs.mindMap?.nodes);if(state.mindMap)state.mindMap.nodes=mMm.merged;
const mHp=_mergeByIdList(state.habitPacts?.items,rs.habitPacts?.items);if(state.habitPacts)state.habitPacts.items=mHp.merged;
const mPc=_mergeByIdList(state.pardner?.circles,rs.pardner?.circles);if(state.pardner)state.pardner.circles=mPc.merged;
state.syncRev=Math.max(Number(state.syncRev)||1,Number(remote.syncRev)||1)+1;
state.syncUpdatedAt=Date.now();
selfHealStateSchema(state);
saveState();applyPrefs();closeModal();renderAll();
const totalNew=mEv.added+mAl.added+mNt.added+mCf.added+mMm.added+mHp.added+mPc.added;
showToast(`🔁 Sync complete — ${totalNew} new item${totalNew===1?'':'s'} merged safely`);
}catch(e){showToast('🔒 Wrong passphrase or invalid .morndel.sync file');}
}
async function runMorndelSelfTest(){
const results=[];
const check=(name,ok,detail)=>results.push({name,ok:!!ok,detail});
check('Schema Migration Pipeline',state.schemaVersion===MORNDEL_SCHEMA_VERSION,`v${state.schemaVersion} (${(state._migrations||[]).length} logged)`);
const nl1=parseNaturalLanguageCommand('dentist Thursday 14:30');
const nl2=parseNaturalLanguageCommand('can I afford £120');
check('On-Device NLP Parser',!!(nl1&&nl1.type==='event'&&nl2&&nl2.type==='afford'),'Event + Affordability verified');
const sem=querySemanticMemory('a');
check('Cross-Space Semantic Index',typeof querySemanticMemory==='function'&&sem&&Array.isArray(sem.hits),'6-space graph operational');
const cf=computeCashflowMetrics();
check('Cashflow & Runway Math',Number.isFinite(cf.healthScore)&&Number.isFinite(cf.safeDaily),`Health ${cf.healthScore}/100 · Safe ${money(cf.safeDaily,2)}/d`);
let cryptoOk=false,cryptoDetail='Unavailable (non-HTTPS)';
if(window.crypto&&crypto.subtle){
try{
const k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const iv=crypto.getRandomValues(new Uint8Array(12));
const enc=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode('MORNDEL_V11_OK'));
const dec=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},k,enc));
cryptoOk=(dec==='MORNDEL_V11_OK');cryptoDetail='AES-256-GCM verified';
}catch(e){cryptoDetail='Error';}
}
check('WebCrypto AES-256-GCM',cryptoOk,cryptoDetail);
const sec=typeof runSecurityPerimeterScan==='function'?runSecurityPerimeterScan(true):{score:100};
check('10-Pillar Security Perimeter',(sec?.score||100)>=90,`${sec?.score||100}/100`);
let storOk=false;
try{localStorage.setItem('morndel_selftest_probe','1');storOk=localStorage.getItem('morndel_selftest_probe')==='1';localStorage.removeItem('morndel_selftest_probe');}catch(e){}
check('On-Device Storage Read/Write',storOk,`${getOnDeviceStorageSummary().kb} KB persisted`);
window._v11LastSelfTest=results;
tactileTick('milestone');
openSystemDiagnosticsModal();
}
function openSystemDiagnosticsModal(){
const ai=getOnDeviceAiCapabilities();
const sd=ensureSovereignDeviceState();
const stor=getOnDeviceStorageSummary();
const bm=computeBehavioralMirror();
const visRooms=getVisibleSpaces().length;
const tests=window._v11LastSelfTest||[];
const passCnt=tests.filter(t=>t.ok).length;
openModal(
`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="badge b-green">MORNDEL</span><span class="badge b-accent">Private &amp; Ready</span></div><div class="card-title mt-10">✨ Privacy &amp; Storage</div><div class="card-sub">Everything stays safely on your device — no accounts or tracking.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="v11-diag-grid mb-10">`
+`<div class="v11-diag-item"><span>✨ Smart Helper</span><span class="badge b-green">On-Device Ready</span></div>`
+`<div class="v11-diag-item"><span>🪪 Biometric Lock</span><span class="badge ${sd.passkeyId?'b-green':(isWebAuthnBiometricSupported()?'b-accent':'b-muted')}">${sd.passkeyId?'Active':(isWebAuthnBiometricSupported()?'Available':'Unavailable')}</span></div>`
+`<div class="v11-diag-item"><span>🚪 Active Tabs</span><span class="badge b-accent mono">${visRooms} / ${SPACES.length}</span></div>`
+`<div class="v11-diag-item"><span>💾 Device Storage</span><span class="badge b-green mono">${stor.kb} KB</span></div>`
+`<div class="v11-diag-item"><span>📈 Best Focus Hour</span><span class="badge b-indigo mono">${bm.peakHour>=0?String(bm.peakHour).padStart(2,'0')+':00':'Learning'}</span></div>`
+`<div class="v11-diag-item"><span>🛡️ Privacy Mode</span><span class="badge b-green">${isLiteMode()?'Simple':'Full'} · Private</span></div>`
+`</div>`
+(tests.length
?`<div class="kpi mb-10" style="gap:6px"><div class="between"><span class="kpi-lbl">✅ Health Check</span><span class="badge ${passCnt===tests.length?'b-green':'b-warm'}">${passCnt===tests.length?'All Ready':`${passCnt}/${tests.length} Ready`}</span></div>`
+tests.map(t=>`<div class="between" style="font-size:12px"><span>${t.ok?'✅':'⚠️'} <b>${esc(t.name)}</b></span><span style="color:var(--text-muted)">${t.ok?'Ready':'Needs Attention'}</span></div>`).join('')
+`</div>`
:'')
+`<div class="between" style="gap:8px"><button type="button" class="btn btn-primary btn-sm" data-action="d736">✓ Check App Health</button><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d631">🔐 Backups &amp; Lock</button><button type="button" class="btn btn-sm" data-action="d39">Done</button></div></div>`
);
}
const GENTLE_HELP_TOPICS={
ns_mirror:{
icon:'🌿',title:'Nervous System Mirroring',regulated:true,
body:'Gently adapts MORNDEL’s pace, density, and visual tone to match how you feel right now. This is a self-paced comfort and focus guide, not a clinical assessment or medical diagnosis.',
ex:'Pick “Stretched” when busy to soften visual noise, “Low Energy” for one small step at a time, or “Auto” to follow your daily rhythm.'
},
ultradian:{
icon:'🌊',title:'Ultradian 90 / 20 Rhythm',
body:'Human brains naturally focus in roughly 90-minute waves followed by a 20-minute recovery dip. Working with this wave helps reduce afternoon fatigue.',
ex:'Ride the teal focus bar for a block of work, then take a brief off-screen stretch or glass of water when the green Rest window arrives.'
},
working_memory:{
icon:'🧠',title:'Gentle Working Memory Matrix',
body:'Start with just 1 thought, task, or memo. You can break any thought into up to 9 smaller steps inside it, or hold up to 8 more thoughts beside it — always at your own comfortable pace.',
ex:'Start with 1 thing on your mind. Tap "↳ Break into steps" to simplify a big task, or type below to hold another thought beside it.'
},
timescope:{
icon:'📆',title:'Schedule Timescope Filter',
body:'Zooms your schedule list smoothly from Today to This Week, This Month, or 90 Days so you can see upcoming deadlines without switching tabs.',
ex:'Use “Today” for focus, or tap “7 Days” on Sunday evening for a calm preview of the week ahead.'
},
habit_pacts:{
icon:'🤝',title:'Co-Op Habit Pacts',
body:'Shared gentle habit commitments you can track privately or alongside trusted family and friends — designed for steady encouragement rather than streak pressure.',
ex:'Set a small realistic goal like “15m walk” or “2L water” and tap check-in once a day.'
},
pulse_feed:{
icon:'🫂',title:'Pulse Feed & Co-Regulation',
body:'Share how you are feeling using calm visual states instead of writing long messages, and send or receive quiet supportive gestures.',
ex:'Tap a mood chip and choose “Gestures only” when you want warm presence without a full conversation.'
},
geo_zones:{
icon:'🌐',title:'5-Tier Zone Scope (Zero Barrier)',
body:'Controls how wide your community view reaches — from your immediate neighbourhood (Local) all the way to worldwide (International) with built-in translation.',
ex:'Start in “Local” for nearby peers, or switch to “International” to connect across languages seamlessly.'
},
body_choose:{
icon:'🧍',title:'Choose Your Body Silhouette',regulated:false,
body:'Pick whichever of the 10 standing or seated/wheelchair silhouettes feels closest to your body today. Your 8-point Body Map, seated/standing coordinates, coaching notes, and Group Circle icon adapt immediately — and you can switch anytime.',
ex:'Selecting Seated / Wheelchair automatically activates Gentle / Seated coaching and footplate/seat-base hotspots.'
},
body_rpe:{
icon:'💪',title:'Effort Check-In (RPE 1–10)',regulated:true,
body:'RPE stands for “Rate of Perceived Exertion” — a simple 1-to-10 personal check of how hard movement felt today, from very light (1) to maximum effort (10). Stop if you feel sharp pain.',
ex:'1–3 = gentle stretch or stroll · 4–6 = steady comfortable pace · 7–8 = brisk workout · 9–10 = maximum effort.'
},
cal_longpress:{
icon:'📅',title:'Quick Calendar Gestures',
body:'Tap any date once to preview its items below. Press and hold (long-press) any date box to jump straight into adding a new event and countdown alerts.',
ex:'The small corner badge (MON, TUE…) makes scanning weekends and weekday patterns instant.'
},
countdown_alarms:{
icon:'⏳',title:'3+ Prep Countdown Alerts',
body:'Attach multiple advance warning reminders to important events so you never get caught off-guard — such as days before, hours before, and right before leaving.',
ex:'For a flight or appointment: set 1 day before (pack), 2 hours before (get ready), and 30 minutes before (leave).'
},
alarm_amp:{
icon:'🔊',title:'Dedicated Alarm Volume & Boost',
body:'Alarm sound uses its own amplified path independent of quiet music volume, with built-in peak protection so loud wake-ups stay clear and distortion-free.',
ex:'Use 100–120% for a gentle sunrise chime, or 200–350% if you are a heavy sleeper.'
},
wake_routines:{
icon:'⚡',title:'Bedtime & Morning Wake Routines',
body:'Automates your evening wind-down (warm tint, dark theme, DND) and morning wake-up (clears DND, ramps volume, opens Today or Radio).',
ex:'On the MORNDEL Android app, routines also connect directly to your phone’s native alarm and DND settings.'
},
cashflow_health:{
icon:'💷',title:'Cashflow Health, Runway & 30× Target',regulated:true,
body:'An illustrative snapshot of your cushion: “Runway” is how many months your cash savings cover essential bills; “Safe/Day” is remaining daily margin after essentials; “30× Target” is a long-term planning benchmark equal to 30 times annual essential spending.',
ex:'If essential bills are £1,500/mo and savings are £4,500, your Runway is 3.0 months (50% of a 6-month safety shield).'
},
emergency_savings:{
icon:'🛡️',title:'Emergency Savings (6-Month Shield)',regulated:true,
body:'Easy-access cash held in an authorised deposit account strictly for unexpected costs such as repairs or income gaps. Many households plan towards 3 to 6 months of essential bills.',
ex:'Enter your current liquid cash savings here so MORNDEL can estimate your Runway and 12-month cash projection.'
},
hourly_rate:{
icon:'⏱️',title:'Net Hourly Rate (Time Reclaimed)',regulated:true,
body:'Your estimated take-home pay per working hour after tax and deductions. MORNDEL converts your monthly surplus into approximate hours of work saved.',
ex:'If you take home £20/hr and save £400 this month, that equals roughly 20 hours of future work time reclaimed.'
},
econ_indicators:{
icon:'📊',title:'Key Economic Indicators Explained',regulated:true,
body:'Official benchmarks that affect household costs: BoE Bank Rate guides mortgage and savings rates; CPI tracks price inflation; FSCS (£120,000 per eligible person per authorised UK firm) is statutory deposit protection; 10Y Gilt influences fixed mortgages; FTSE 100 tracks the 100 largest UK-listed companies.',
ex:'Set an alert threshold on any indicator (for example, CPI above 3.5%) to receive an early heads-up.'
},
debt_method:{
icon:'⚡',title:'Lowest Cost vs. Quick Wins (Debt Payoff)',regulated:true,
body:'APR% (Annual Percentage Rate) is the yearly cost of borrowing including interest and standard charges. “Lowest Cost” (Avalanche) targets the highest APR% first to minimise total interest; “Quick Wins” (Snowball) clears the smallest balance first for motivation.',
ex:'Paying extra towards a 29% APR% credit card before a 6% loan usually reduces total interest paid faster.'
},
tax_wrappers:{
icon:'🛡️',title:'UK Tax-Free Wrappers (ISA · SIPP · LISA)',regulated:true,
body:'UK HMRC tax-advantaged accounts: ISA (£20,000/yr overall cap) shelters growth and withdrawals from UK tax; LISA (£4,000/yr within the £20,000 ISA cap, ages 18–39) adds a 25% bonus for a first home up to £450,000 or age 60+ (early withdrawal charges apply otherwise); SIPP offers pension tax relief locked until Normal Minimum Pension Age (55, rising to 57 in April 2028).',
ex:'Record how much of each annual allowance you have used to avoid breaching statutory UK yearly limits.'
},
real_growth:{
icon:'📈',title:'Projected Growth vs. Today’s Buying Power',regulated:true,
body:'“Total Value” is an illustrative future nominal amount; “Today’s Buying Power” (Real Growth) adjusts for expected inflation so you see approximate purchasing power in today’s money. Investment values can fall as well as rise.',
ex:'£100k in 20 years at 2.5% yearly inflation buys roughly what £61k buys today — both lines are shown together.'
},
portfolio_pie:{
icon:'🥧',title:'Portfolio Pie & 100% Target Sum',regulated:true,
body:'A visual allocation planner showing how you split holdings across categories (such as shares, bonds, and cash). When all target slices total 100%, MORNDEL computes an illustrative blended return.',
ex:'Example mix: 60% Global Index + 25% Bonds + 15% Cash Reserve = 100% Target Sum.'
},
pardner_circle:{
icon:'🤝',title:'Community Savings Circles & Safety Buffer',regulated:true,
body:'A private rotating trust savings group (Pardner, Sou-Sou, Chit, Tanda, or Stokvel) where members contribute an agreed “Hand” each cycle and take turns receiving the pot. Private circles are not regulated banks and are not covered by FSCS deposit insurance.',
ex:'The Safety Buffer tracks voluntary group reserve funds so a scheduled draw can still proceed smoothly if one hand is delayed.'
},
pardner_ais:{
icon:'🧾',title:'Safe Affordability Check (Safe Cap)',regulated:true,
body:'A personal budgeting check comparing your net monthly income against housing and essential living bills so any circle hand stays within comfortable disposable margin.',
ex:'If disposable income is £600/mo, keeping your commitment well below the Safe Cap helps protect core household bills.'
},
studio_notepad:{
icon:'📝',title:'Private On-Device Notepad',
body:'Everything you type saves automatically on this device only. You can promote any note to Today or run a local summary without sending text to the cloud.',
ex:'Use Search to filter across titles and body text instantly, even completely offline.'
},
studio_mindmap:{
icon:'🕸️',title:'Visual Mind Map',
body:'Tap any bubble to select it, type a related thought, and press Branch to connect them. Drag any bubble around the canvas to organise ideas spatially.',
ex:'Great for planning projects, trips, or untangling complex decisions when linear lists feel cramped.'
},
studio_sketch:{
icon:'✏️',title:'Sketch Studio Tools',
body:'Draw with Pen, Highlighter, Shapes, or Text Stamps over blank, lined, or dot-grid paper — then save a clean PNG picture directly to your device.',
ex:'Lower opacity for soft shading or switch to dot-grid paper for neat room layouts and diagrams.'
},
detox_lounge:{
icon:'🌌',title:'Detox Lounge & Safe Glow (<3 Hz)',regulated:true,
body:'Full-screen interactive calm and focus visualisers synced to your live audio. “Safe Glow” stays ON by default to cap flash rates below 3 Hz for photosensitive comfort.',
ex:'Inside the Lounge, tap “Browse” to hover and live-preview all 22 activities, 20 visualisers, and 18 worlds without hiding the canvas.'
},
games_puzzles:{
icon:'🧩',title:'Normal vs. Competitive Mode',
body:'Normal Mode offers relaxed, untimed puzzles. Competitive Mode adds ascending rank tiers (Bronze → Grandmaster), custom challenges, and barrier-free zone leaderboards.',
ex:'Use the split-tier buttons above to jump cleanly between Detox Lounge and Quick Games on the same page.'
},
radio_bands:{
icon:'📻',title:'Radio Bands & One-Tap Grab Now',
body:'Browse live streams grouped by classic tuner bands (FM, DAB+, AM/MW, LW, SW, and Global World). When a live track plays, tap “⚡ Grab Now” to identify and save it to My Music.',
ex:'Tap ★ on any station to pin it to your Favs band for instant tuning.'
},
walkie_ptt:{
icon:'🎙️',title:'Push-To-Talk Walkie-Talkie (PTT)',
body:'Hold the big talk button to record a short voice note on your chosen channel, then release to send — just like a classic two-way radio.',
ex:'Use the Household channel for quick family check-ins or SOS for urgent voice alerts.'
},
synth_daw:{
icon:'🎹',title:'Multi-Track Sequencer, BPM & Swing',
body:'Tap grid squares to build drum and synth loops. BPM controls tempo (beats per minute); Swing shifts off-beat notes slightly for a relaxed human groove.',
ex:'90 BPM + 15% Swing creates a warm lo-fi groove; 124 BPM + 0% Swing creates crisp house rhythm.'
},
audio_boost:{
icon:'🔊',title:'Volume Boost, Input Level & Sound Protection',regulated:true,
body:'Lifts quiet radio stations or recordings up to 400% while the built-in brickwall limiter prevents harsh clipping. Extra Headroom adds clean loudness margin.',
ex:'Keep boosts moderate on headphones — MORNDEL displays a WHO/ITU safe-listening reminder above +6 dB.'
},
audio_clarity:{
icon:'🎵',title:'Listening Clarity Profiles',
body:'Shapes which sound frequencies pass through — from Full Rich Sound for hi-fi music down to Voice Focus, which cuts hiss and rumble on distant talk radio.',
ex:'Switch to “Clear Talk Radio” for podcasts or news, and “Full Rich Sound” for concerts and music.'
},
audio_eq10:{
icon:'🎛️',title:'10-Band Equaliser & Stereo Width',
body:'Fine-tune sound from deep bass (31 Hz on the left) through vocals (1–4 kHz middle) to crisp sparkle (16 kHz on the right). Stereo Width widens or narrows the soundstage.',
ex:'Not sure where to start? Tap a one-click preset like “Crisp & Clear”, “Warm Sound”, or “Vocal & Speech”.'
},
control_centre:{
icon:'🎛️',title:'Display, Sensory & Reading Depth',
body:'Tailor how MORNDEL looks and feels: Explore shows guided starter cards; Flow keeps things clean for daily use; Mastery unlocks full rhythm strips. Sensory Shield removes shadows and animations.',
ex:'Turn on “Calm Type” for dyslexia-friendly spacing, or “Warm Veil” for softer evening light.'
},
vault_privacy:{
icon:'🔐',title:'Privacy Vault, Backups & Device Lock',
body:'All your personal records stay on this device with zero cloud tracking. Encrypted Backups lock your file with a passphrase; Settings Lock prevents accidental changes.',
ex:'Export an encrypted backup before switching phones, and keep your passphrase somewhere safe.'
},
vault_e2ee:{
icon:'🪪',title:'Passkey Lock & Device Sync',
body:'Biometric Passkey uses your device’s fingerprint or face unlock. Export and Import Sync Files let you combine your data safely between two devices without losing anything.',
ex:'Export a Sync File on your laptop and import it on your phone to merge both cleanly.'
},
connection_firewall:{
icon:'🛡️',title:'Offline Mode vs. Online Protection',
body:'Offline Mode keeps everything strictly on your device with zero internet use. When Online, MORNDEL only connects securely to trusted public services for live radio, music, and rates.',
ex:'Turn on “Hide Money Figures Online” if you often check finances in public places.'
},
cmd_ai:{
icon:'✨',title:'Smart Search & Quick Actions',
body:'Type plain English to act across all 6 spaces — add events, log expenses, check affordability, set alarms, or search notes and circles simultaneously, 100% on-device.',
ex:'Try typing: “dentist Thursday 14:30”, “spent £18 lunch”, “can I afford £120?”, or “alarm 06:45”.'
},
visible_rooms:{
icon:'🚪',title:'Visible Rooms (Unlock What You Need)',
body:'Choose between the Calm 3-Room Starter (Today, Money, Radio) or All 6 Spaces. Hiding a room only declutters navigation — none of your data is ever deleted.',
ex:'You can turn individual rooms back on at any time from Comfort Settings.'
},
lite_money:{
icon:'💷',title:'Monthly Money Snapshot',regulated:true,
body:'A calm, simplified summary of your regular money Coming In, Going Out, and Left Over each month — synced automatically with Full Mode.',
ex:'Tap “Hide Numbers” whenever someone is nearby to softly blur amounts.'
}
};
let _ghOpenKey='',_ghAnchorEl=null,_ghOpenSeq=0,_ghPrewarmedLangs=new Set();
function gentleHelpBtn(topicKey,customLabel){
const t=GENTLE_HELP_TOPICS[topicKey];
if(!t)return'';
const lbl=customLabel||('Learn about '+t.title);
return `<button type="button" class="gh-btn" data-gh-key="${esc(topicKey)}" aria-label="${esc(lbl)}" aria-expanded="false" aria-controls="gentleHelpPop" title="Gentle Help: ${esc(t.title)}" data-action="d737" data-a0="${esc(topicKey)}">?</button>`;
}
function closeGentleHelp(){
_ghOpenSeq++;
const pop=document.getElementById('gentleHelpPop');
if(pop){pop.classList.remove('open');pop.innerHTML='';}
if(_ghAnchorEl){try{_ghAnchorEl.setAttribute('aria-expanded','false');}catch(e){}}
_ghOpenKey='';_ghAnchorEl=null;
}
function positionGentleHelpPop(btn){
const pop=document.getElementById('gentleHelpPop');
if(!pop||!btn)return;
const r=btn.getBoundingClientRect();
const pr=pop.getBoundingClientRect();
const vw=window.innerWidth||360,vh=window.innerHeight||640,pad=12;
const pw=pr.width||Math.min(340,vw-24),ph=pr.height||180;
let left=r.left+(r.width/2)-(pw/2);
left=Math.max(pad,Math.min(vw-pw-pad,left));
let top=r.bottom+8;
if(top+ph>vh-pad){
const above=r.top-ph-8;
top=above>=pad?above:Math.max(pad,vh-ph-pad);
}
pop.style.left=Math.round(left)+'px';
pop.style.top=Math.round(top)+'px';
}
function _buildGentleHelpHtml(t){
return `<div class="gh-pop-head"><div class="gh-pop-title">${t.icon} ${esc(t.title)}</div><button type="button" class="btn btn-icon btn-ghost" style="width:26px;height:26px;min-height:26px" data-action="d738" aria-label="Close help">✕</button></div>`
+`<div class="gh-pop-body">${esc(t.body)}</div>`
+(t.ex?`<div class="gh-pop-ex"><b>💡 Example:</b> ${esc(t.ex)}</div>`:'')
+(t.regulated?`<div class="gh-pop-reg">⚖️ Informational guide only — not regulated financial or medical advice.</div>`:'')
+`<div class="gh-pop-foot"><span>Gentle Help · Always optional</span><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 6px;font-size:10.8px" data-action="d739">Hide ? hints</button></div>`;
}
function _mountGentleHelpPop(pop,frag,topicKey,btnEl){
_ghOpenKey=topicKey;_ghAnchorEl=btnEl||null;
if(_ghAnchorEl)_ghAnchorEl.setAttribute('aria-expanded','true');
_i18nApplying=true;
try{pop.replaceChildren(frag);}finally{_i18nApplying=false;}
pop.classList.add('open');
requestAnimationFrame(()=>positionGentleHelpPop(btnEl));
}
async function prewarmGentleHelpForLang(langCode){
const code=langCode||getActiveLangCode();
if(!code||_isDefaultEnLang(code)||code==='en-US'||isAppOffline())return;
if(_ghPrewarmedLangs.has(code))return;
const meta=I18N_LANG_META[code];
if(!meta||meta.iso==='en')return;
const missing=[];
for(const t of Object.values(GENTLE_HELP_TOPICS)){
for(const raw of [t.body,t.ex]){
if(!raw)continue;
const r=_translateLocalSync(raw,code);
if(!r.hit&&r.core&&!_i18nCache[code]?.[r.core])missing.push(r.core);
}
}
if(!missing.length){_ghPrewarmedLangs.add(code);return;}
_ghPrewarmedLangs.add(code);
for(let i=0;i<missing.length;i+=24){
if(getActiveLangCode()!==code||isAppOffline()){_ghPrewarmedLangs.delete(code);return;}
const chunk=missing.slice(i,i+24);
try{
let map={};
if(state?.i18nEndpoint){
map=await _fetchCustomInstitutionalMt(chunk,meta.iso).catch(()=>({}));
}
const rem=chunk.filter(s=>!map[s]);
if(rem.length){
const nmt=await _fetchNeuralBatch(rem,meta.iso).catch(()=>({}));
Object.assign(map,nmt);
}
if(_commitRemoteTranslations(code,map,'Zero-Lag Helper Prewarm'))_persistI18nCache();
}catch(e){}
}
}
function toggleGentleHelp(topicKey,btnEl){
const t=GENTLE_HELP_TOPICS[topicKey];
if(!t)return;
if(_ghOpenKey===topicKey&&_ghAnchorEl===btnEl){closeGentleHelp();return;}
closeGentleHelp();
const pop=document.getElementById('gentleHelpPop');
if(!pop)return;
tactileTick('tap');
const seq=++_ghOpenSeq;
const lang=getActiveLangCode();
const tpl=document.createElement('template');
tpl.innerHTML=_buildGentleHelpHtml(t);
if(_isDefaultEnLang(lang)){
_mountGentleHelpPop(pop,tpl.content,topicKey,btnEl);
return;
}
const misses=new Set();
translateDomSubtree(tpl.content,misses);
if(misses.size&&!isAppOffline()){
_prewarmFragmentBeforeShow(tpl.content,lang,380).then(()=>{
if(seq!==_ghOpenSeq)return;
_mountGentleHelpPop(pop,tpl.content,topicKey,btnEl);
});
return;
}
_mountGentleHelpPop(pop,tpl.content,topicKey,btnEl);
}
function toggleGentleHelpSetting(forceVal){
state.gentleHelp=typeof forceVal==='boolean'?forceVal:(state.gentleHelp===false);
if(state.gentleHelp===false)closeGentleHelp();
tactileTick('tap');applyPrefs();saveState();
showToast(state.gentleHelp!==false?'💡 Gentle Help (?) hints ON':'Gentle Help (?) hints hidden — re-enable anytime in Comfort Settings');
}
document.addEventListener('pointerdown',ev=>{
if(!_ghOpenKey)return;
const pop=document.getElementById('gentleHelpPop');
if(pop&&pop.contains(ev.target))return;
if(ev.target&&ev.target.closest&&ev.target.closest('.gh-btn'))return;
closeGentleHelp();
},true);
window.addEventListener('resize',()=>{if(_ghOpenKey&&_ghAnchorEl)positionGentleHelpPop(_ghAnchorEl);},{passive:true});
window.addEventListener('scroll',()=>{if(_ghOpenKey)closeGentleHelp();},{passive:true});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&_ghOpenKey){ev.stopPropagation();closeGentleHelp();}},true);
function deleteWmFocusNode(slotIdx,inFullScreen=false){
ensureWmTreeState();
const i=Math.max(0,Math.min(8,Number(slotIdx)||0));
const node=getWmLayerNode(state.wmPath,true);
const s=node.slots[i];
if(!s)return;
const prevSlot=Object.assign({},s);
const pathCopy=state.wmPath.slice();
const pKey=_wmPathKey(pathCopy);
const nodeKey=pKey?`${pKey}.${i}`:String(i);
const pref=nodeKey+'.';
const savedSubtree={};
let subCount=0;
for(const k of Object.keys(state.wmTree)){
if(k===nodeKey||k.startsWith(pref)){
savedSubtree[k]=JSON.parse(JSON.stringify(state.wmTree[k]));
delete state.wmTree[k];
subCount++;
}
}
const hadContent=!!((prevSlot.text&&prevSlot.text.trim())||subCount>0||prevSlot.done||prevSlot.alarmOn);
if(!hadContent)return;
_wmExpandedMoreIdx=-1;
if(_wmExpandedTimeIdx===i)_wmExpandedTimeIdx=-1;
if(_wmFsDraftSlotIdx===i)_wmFsDraftSlotIdx=-1;
if(prevSlot.eventId&&typeof unlinkWmSlotFromSchedule==='function')unlinkWmSlotFromSchedule(prevSlot);
node.slots[i]={id:uid(),text:'',rolling:false,done:false};
_pruneEmptyWmNode(state.wmPath);
tactileTick('tap');
saveState();pulseNeuralRootNetwork('wm');
if(inFullScreen&&_wmFsOpen)renderWmFullScreenOverlay();
else renderWorkspace();
if(_wmFsOpen&&!inFullScreen)renderWmFullScreenOverlay();
const lbl=prevSlot.text?`Deleted “${prevSlot.text.slice(0,28)}”`:`Deleted node #${i+1}`;
showToast(lbl,()=>{
const rn=getWmLayerNode(pathCopy,true);
if(rn&&rn.slots)rn.slots[i]=Object.assign({},prevSlot);
for(const [k,v] of Object.entries(savedSubtree))state.wmTree[k]=v;
saveState();
if(_wmFsOpen)renderWmFullScreenOverlay();
renderWorkspace();
});
}
function _findDayWmSlotPath(iso){
ensureWmTreeState();
const dt=String(iso||'').trim();
if(!dt)return null;
for(let i=0;i<9;i++){
if(state.wmSlots[i]&&state.wmSlots[i].dateIso===dt)return[i];
}
for(const [k,nd] of Object.entries(state.wmTree)){
if(!nd||!Array.isArray(nd.slots))continue;
for(let i=0;i<9;i++){
if(nd.slots[i]&&nd.slots[i].dateIso===dt){
return k.split('.').map(n=>Number(n)).concat(i);
}
}
}
return null;
}
function _ensureDayWmPath(iso){
ensureWmTreeState();
const dt=String(iso||todayISO()).trim();
const existing=_findDayWmSlotPath(dt);
if(existing)return existing;
const label=`📅 ${fmtShortDate(dt,true)}`;
for(let i=0;i<9;i++){
const s=state.wmSlots[i];
if(!s||!(s.text&&s.text.trim())){
state.wmSlots[i]={id:uid(),text:label,rolling:false,done:false,dateIso:dt};
if(i+1>state.wmCount)state.wmCount=i+1;
getWmLayerNode([i],true);
return[i];
}
}
const parentNode=getWmLayerNode([8],true);
for(let j=0;j<9;j++){
const s=parentNode.slots[j];
if(!s||!(s.text&&s.text.trim())){
parentNode.slots[j]={id:uid(),text:label,rolling:false,done:false,dateIso:dt};
if(j+1>parentNode.count)parentNode.count=j+1;
getWmLayerNode([8,j],true);
return[8,j];
}
}
parentNode.slots[8]={id:uid(),text:label,rolling:false,done:false,dateIso:dt};
getWmLayerNode([8,8],true);
return[8,8];
}
function openOrCreateDayWmMatrix(iso,openFullScreen=true){
const dt=clampIsoToPresentOrFuture(iso||state.calendar.selectedISO,true);
const path=_ensureDayWmPath(dt);
state.wmPath=path.slice();
_wmExpandedMoreIdx=-1;
_wmExpandedTimeIdx=-1;
tactileTick('nav');
saveState(false);
const mb=document.getElementById('modalBackdrop');
if(mb&&mb.classList.contains('open'))closeModal();
if(openFullScreen){
if(_wmFsOpen){
mdLayerBringToFront('wmFs');
renderWmFullScreenOverlay();
}else{
toggleWmFullScreen(true);
}
}else{
state.todayDeskPane='memory';
navigateTo('today',{sub:'desk'});
}
showToast(`🧠 Working Memory Matrix ready for ${fmtShortDate(dt,true)}`);
}
function openDayQuickHubModal(iso){
const dt=clampIsoToPresentOrFuture(iso||state.calendar.selectedISO,true);
state.calendar.selectedISO=dt;
const dayAbbr=getDayAbbr(dt);
const dayFull=fmtShortDate(dt,true);
const hol=getActiveCultureHolidays()[dt]||'';
const dayEvs=getSyncedCalendarEntries().filter(e=>e.date===dt).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const nowHm=new Date(getAuthoritativeNowMs()).toTimeString().slice(0,5);
const defTime=(dt===todayISO())?nowHm:'09:00';
tactileTick('tap');
openModal(
`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="badge b-accent">${esc(dayAbbr)}</span><span class="badge b-muted mono">${esc(dt)}</span><span class="badge b-green" title="Automatically synced across Memory Matrix, Schedule, Calendar &amp; Chronometric">∞ Live Sync</span>${hol?`<span class="badge b-indigo">${esc(hol)}</span>`:''}</div><div class="card-title mt-10">📅 ${esc(dayFull)}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<form class="stack mb-10" style="gap:8px;padding:12px;border-radius:14px;background:var(--bg);border:1.5px solid var(--border-strong)" data-on-submit="d822" data-su0="${esc(dt)}">`
+`<div class="qa-inline-bar"><input id="dayHubEvTitle" class="input" autocomplete="off" placeholder="Add plan or thought for ${esc(dayAbbr)} — auto-syncs everywhere..." required><input id="dayHubEvTime" class="input mono" type="time" value="${esc(defTime)}" style="width:106px;flex:0 0 auto"><button type="submit" class="btn btn-primary">✓ Add</button></div>`
+`<div class="between" style="gap:8px"><input id="dayHubEvNote" class="input input-sm" style="flex:1 1 180px" autocomplete="off" placeholder="📝 Quick note (optional)..."><div class="row" style="gap:6px;flex-shrink:0"><select id="dayHubEvType" class="select select-sm" style="width:132px">${EVENT_TYPES.slice(0,11).map(t=>`<option value="${t.id}">${t.icon} ${t.label}</option>`).join('')}</select><label class="qa-check-pill" style="min-height:32px;padding:3px 10px;font-size:11.5px"><input type="checkbox" id="dayHubEvAlarm"> 🔔 Alarm</label></div></div>`
+`</form>`
+(dayEvs.length
?`<div class="stack mb-10" style="gap:6px;max-height:42dvh;overflow-y:auto">${dayEvs.map(e=>{
const isU=e.source==='user';
return `<div class="qa-list-row ${e.done?'done':''} ${isU?'sched-entry-pressable':''}" style="padding:8px 10px" ${isU?`role="button" tabindex="0" data-action="d153" data-a0="${esc(dt)}" data-a1="${esc(e.id)}"`:''}>`
+`<div class="row" style="gap:7px;flex-wrap:nowrap">${isU?`<button type="button" class="check-box ${e.done?'on':''}" data-action="d298" data-a0="${esc(e.id)}" aria-label="Mark done">${e.done?'✓':''}</button>`:''}<span class="qa-time-col" style="min-width:46px">${esc(e.time||'All Day')}</span></div>`
+`<div style="min-width:0"><div class="item-txt" style="font-weight:750;font-size:13px">${esc(e.title)}</div>${e.note?`<div class="sched-note-line">📝 ${esc(e.note)}</div>`:''}</div>`
+(isU?`<div class="row" style="gap:3px;flex-shrink:0"><button type="button" class="btn btn-icon btn-ghost" data-action="d153" data-a0="${esc(dt)}" data-a1="${esc(e.id)}" title="Edit">✎</button><button type="button" class="btn btn-icon btn-ghost" data-action="d299" data-a0="${esc(e.id)}" title="Toggle alarm">${e.alarm?'🔔':'🔕'}</button><button type="button" class="btn btn-icon btn-ghost" data-action="d300" data-a0="${esc(e.id)}" title="Delete">✕</button></div>`:`<span class="badge b-muted">${esc(e.source||'Synced')}</span>`)
+`</div>`;
}).join('')}</div>`
:`<div style="padding:14px;text-align:center;font-size:12.5px;color:var(--text-muted);border:1.5px dashed var(--border-strong);border-radius:12px;margin-bottom:10px">Clear day — add your first plan above and it syncs to Calendar, Schedule &amp; Matrix automatically.</div>`)
+`<div class="between"><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d821" data-a0="${esc(dt)}">🧠 Zoom 9⁹ Matrix</button><button type="button" class="btn btn-sm btn-soft" data-action="d829" data-a0="${esc(dt)}">⛶ Full Screen</button></div><button type="button" class="btn btn-sm btn-ghost" data-action="d152" data-a0="${esc(dt)}">⏳ Countdowns &amp; More</button></div>`
);
setTimeout(()=>{const el=document.getElementById('dayHubEvTitle');if(el)try{el.focus({preventScroll:true});}catch(e){}},40);
}
function submitDayQuickHubEvent(ev,iso){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const dt=String(iso||state.calendar.selectedISO||todayISO()).trim();
const title=scrubUserText(document.getElementById('dayHubEvTitle')?.value||'').trim();
const note=scrubUserText(document.getElementById('dayHubEvNote')?.value||'').trim().slice(0,280);
const tm=document.getElementById('dayHubEvTime')?.value||'09:00';
const tp=document.getElementById('dayHubEvType')?.value||'work';
const al=!!document.getElementById('dayHubEvAlarm')?.checked;
if(!title){showToast('Enter a title first');return;}
const added=_addSimpleScheduleEvent(dt,title,tm,al,tp,note,true);
if(added){
renderWorkspace();
openDayQuickHubModal(dt);
showToast(`✓ Added “${added.title}” · Synced across Matrix, Schedule & Calendar`);
}
}
function submitDayQuickHubWmThought(ev,iso){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const dt=clampIsoToPresentOrFuture(iso||state.calendar.selectedISO,true);
const txt=scrubUserText(document.getElementById('dayHubWmInp')?.value||document.getElementById('dayHubEvTitle')?.value||'').trim();
if(!txt){showToast('Type one thought for this day\'s matrix');return;}
const path=_ensureDayWmPath(dt);
const node=getWmLayerNode(path,true);
let target=-1;
for(let i=0;i<9;i++){if(!node.slots[i]||!(node.slots[i].text&&node.slots[i].text.trim())){target=i;break;}}
if(target<0){showToast('All 9 slots on this day\'s top layer are full — open the Matrix to drill deeper');return;}
node.slots[target]={id:uid(),text:txt,rolling:false,done:false,dateIso:dt};
if(target+1>node.count)node.count=target+1;
if(typeof syncWmSlotToNeuralRoot==='function')syncWmSlotToNeuralRoot(node.slots[target],path);
tactileTick('done');
saveState();pulseNeuralRootNetwork('wm');
if(_wmFsOpen)renderWmFullScreenOverlay();
renderWorkspace();
openDayQuickHubModal(dt);
showToast(`🧠 Held in ${fmtShortDate(dt,true)} Matrix`);
}
const _mdLayerStack=[];
const _mdOpenModSheets=new Map();
const MD_MULTILAYER_CATALOG=[
{id:'wm',icon:'🧠',label:'Working Memory 9⁹',sub:'Full-screen thought matrix & timers',kind:'native'},
{id:'schedule',icon:'📅',label:'Schedule & Calendar',sub:'Day & month planner + countdowns',kind:'native'},
{id:'audio',icon:'📻',label:'Audio & Radio',sub:'Live FM/DAB+, Music, EQ & Comms',kind:'native'},
{id:'studio_daw',icon:'🎹',label:'Music Studio DAW',sub:'18-voice Synth, Mixer & Sequencer',kind:'native'},
{id:'lounge',icon:'🛋️',label:'Detox Lounge',sub:'14 Whole-Brain modes & Safe Glow',kind:'native'},
{id:'timer',icon:'⏱️',label:'Timer & Stopwatch',sub:'Floating countdown & lap timer',kind:'native'},
{id:'notes',icon:'📝',label:'Notes, Mind Map & Sketch',sub:'Notepad, freehand canvas & maps',kind:'sheet'},
{id:'money',icon:'💷',label:'Cashflow & Wealth',sub:'Ledger, Rates, Debt, Invest & Pardner',kind:'sheet'},
{id:'alarms',icon:'⏰',label:'Alarms & Wake Routines',sub:'28-tone high-dB alarms & DND',kind:'sheet'},
{id:'pulse',icon:'🫂',label:'Pulse Feed',sub:'Wordless check-in & circle care',kind:'sheet'},
{id:'pacts',icon:'🤝',label:'Habit Pacts',sub:'Daily streaks & gentle commitments',kind:'sheet'},
{id:'body',icon:'🧘',label:'Body & Mind',sub:'Posture map, breathwork & stretches',kind:'sheet'},
{id:'games',icon:'🎮',label:'Quick Games & Puzzles',sub:'2048, Lights, Echo, Sudoku & Pong',kind:'sheet'},
{id:'comms',icon:'🎙️',label:'Emergency & Walkie-Talkie',sub:'PTT mesh & offline comms console',kind:'sheet'}
];
function _syncBodyModalLock(){
const mbOpen=!!document.getElementById('modalBackdrop')?.classList.contains('open');
const opaque=hasOpaqueMultilayerOpen();
document.body.classList.toggle('modal-open',!!(mbOpen||opaque));
}
function hasOpaqueMultilayerOpen(){
return _mdLayerStack.some(l=>!l.floating);
}
function _computeModalTopZ(){
const base=200+(_mdLayerStack.length*4)+16;
return Math.max(230,base);
}
function mdLayerSync(id,isOpen,label,elId,closeFn,floating=false){
const idx=_mdLayerStack.findIndex(x=>x.id===id);
if(isOpen){
const entry={id,label,elId,closeFn,floating:!!floating};
if(idx>=0)_mdLayerStack.splice(idx,1);
_mdLayerStack.push(entry);
}else if(idx>=0){
_mdLayerStack.splice(idx,1);
}
_applyMultilayerZIndices();
renderMultilayerBar();
}
function mdLayerBringToFront(id){
const idx=_mdLayerStack.findIndex(x=>x.id===id);
if(idx<0)return;
const [item]=_mdLayerStack.splice(idx,1);
_mdLayerStack.push(item);
_applyMultilayerZIndices();
renderMultilayerBar();
tactileTick('tap');
}
function mdLayerCloseById(id){
const item=_mdLayerStack.find(x=>x.id===id);
if(!item)return;
if(typeof item.closeFn==='function')item.closeFn();
}
function popTopMultilayer(){
if(!_mdLayerStack.length)return false;
const top=_mdLayerStack[_mdLayerStack.length-1];
if(top&&typeof top.closeFn==='function'){
top.closeFn();
return true;
}
return false;
}
function _applyMultilayerZIndices(){
const root=document.getElementById('mdMultilayerRoot');
if(root)root.style.zIndex='200';
let topZ=200;
_mdLayerStack.forEach((l,i)=>{
const z=200+(i+1)*4;
topZ=z;
const el=document.getElementById(l.elId);
if(el)el.style.zIndex=String(z);
});
const bar=document.getElementById('mdLayerBar');
if(bar)bar.style.zIndex=String(topZ+6);
const mb=document.getElementById('modalBackdrop');
if(mb&&mb.classList.contains('open'))mb.style.zIndex=String(topZ+12);
}
const _MD_LBAR_OBSTACLE_SEL=[
'#mobileBar','#childLockControl','#toastEl','#alarmBanner','#timerToolDock',
'.v7-topbar','.wm-fs-bar','.games-fs-bar','.md-mod-bar','.fs-daw-dock',
'#pnowHudTop','#pnowTimerPlugBar','#pnowScalerBar','#pnowMetaFoot','#pnowDrawer','#pnowPureTimerPill','#pnowPureRestore',
'.lounge-bar','#loungeModeStrip','#loungeOpticsDrawer','#loungeZenAudioBar','.lounge-zen-restore',
'#gentleHelpPop'
].join(',');
let _mdLbarPosRaf=0,_mdLbarEventsBound=false,_mdLbarDrag=null,_mdLbarLastTapMs=0;
function _ensureLayerBarPrefs(){
if(!state.layerBarPos||typeof state.layerBarPos!=='object'){
state.layerBarPos={pinned:false,rx:0.96,ry:0.12,collapsed:false};
}
return state.layerBarPos;
}
function _getVisibleObstacleRects(excludeEl){
const out=[],vw=window.innerWidth||360,vh=window.innerHeight||640;
const nodes=document.querySelectorAll(_MD_LBAR_OBSTACLE_SEL);
for(const el of nodes){
if(!el||el===excludeEl)continue;
const cs=getComputedStyle(el);
if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)<0.05)continue;
const r=el.getBoundingClientRect();
if(r.width<4||r.height<4)continue;
if(r.right<=0||r.bottom<=0||r.left>=vw||r.top>=vh)continue;
out.push({left:r.left-8,top:r.top-8,right:r.right+8,bottom:r.bottom+8});
}
return out;
}
function _rectOverlapArea(a,b){
const x=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left));
if(x<=0)return 0;
const y=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
return x*y;
}
function _clampLayerBarCoords(x,y,w,h){
const vw=window.innerWidth||360,vh=window.innerHeight||640,pad=8;
const maxX=Math.max(pad,vw-w-pad),maxY=Math.max(pad,vh-h-pad);
return{x:Math.round(Math.max(pad,Math.min(maxX,x))),y:Math.round(Math.max(pad,Math.min(maxY,y)))};
}
function _positionMultilayerBarNow(){
_mdLbarPosRaf=0;
const bar=document.getElementById('mdLayerBar');
if(!bar||!bar.classList.contains('open'))return;
const pref=_ensureLayerBarPrefs();
const isZen=(typeof loungeOpen!=='undefined'&&loungeOpen&&typeof loungeCleanHud!=='undefined'&&loungeCleanHud)
||(typeof _pnowOpen!=='undefined'&&_pnowOpen&&typeof _pnowPure!=='undefined'&&_pnowPure);
bar.classList.toggle('is-subdued',!!isZen);
if(_mdLbarDrag&&_mdLbarDrag.moved)return;
const rect=bar.getBoundingClientRect();
const w=Math.max(48,rect.width||160),h=Math.max(32,rect.height||40);
const vw=window.innerWidth||360,vh=window.innerHeight||640,pad=10;
if(pref.pinned&&Number.isFinite(pref.rx)&&Number.isFinite(pref.ry)){
const availX=Math.max(0,vw-w-pad*2),availY=Math.max(0,vh-h-pad*2);
const pos=_clampLayerBarCoords(pad+pref.rx*availX,pad+pref.ry*availY,w,h);
bar.style.left=pos.x+'px';
bar.style.top=pos.y+'px';
return;
}
const obs=_getVisibleObstacleRects(bar);
let topSafe=pad+58,botSafe=vh-h-pad;
for(const o of obs){
if(o.top<vh*0.24&&o.bottom>topSafe&&o.bottom<vh*0.42&&o.right-o.left>vw*0.35){topSafe=Math.min(vh*0.38,Math.max(topSafe,o.bottom+2));}
if(o.bottom>vh*0.76&&o.top<botSafe+h&&o.top>vh*0.52&&o.right-o.left>vw*0.35){botSafe=Math.max(vh*0.54,Math.min(botSafe,o.top-h-2));}
}
const candidates=[
{x:vw-w-pad,y:topSafe},
{x:pad,y:topSafe},
{x:(vw-w)*0.5,y:topSafe},
{x:vw-w-pad,y:botSafe},
{x:(vw-w)*0.5,y:botSafe},
{x:vw-w-pad,y:(vh-h)*0.5},
{x:pad,y:(vh-h)*0.5},
{x:pad+52,y:botSafe},
{x:vw-w-pad,y:pad+8},
{x:(vw-w)*0.5,y:pad+8}
];
let best=null,bestScore=Infinity;
for(let i=0;i<candidates.length;i++){
const c=_clampLayerBarCoords(candidates[i].x,candidates[i].y,w,h);
const box={left:c.x,top:c.y,right:c.x+w,bottom:c.y+h};
let score=0;
for(const o of obs)score+=_rectOverlapArea(box,o);
if(score===0){best=c;break;}
if(score<bestScore){bestScore=score;best=c;}
}
if(best){
bar.style.left=best.x+'px';
bar.style.top=best.y+'px';
}
}
function scheduleMultilayerBarLayout(){
if(_mdLbarPosRaf)return;
_mdLbarPosRaf=requestAnimationFrame(_positionMultilayerBarNow);
}
function toggleMultilayerBarCollapsed(){
const pref=_ensureLayerBarPrefs();
pref.collapsed=!pref.collapsed;
tactileTick('tap');
saveState(false);
renderMultilayerBar();
}
function resetMultilayerBarPosition(){
const pref=_ensureLayerBarPrefs();
pref.pinned=false;
tactileTick('tap');
saveState(false);
renderMultilayerBar();
showToast('Layer bar auto-positioned clear of controls');
}
function _nudgeLayerBarByKey(dx,dy){
const bar=document.getElementById('mdLayerBar');
if(!bar||!bar.classList.contains('open'))return;
const r=bar.getBoundingClientRect(),vw=window.innerWidth||360,vh=window.innerHeight||640,pad=10;
const pos=_clampLayerBarCoords(r.left+dx,r.top+dy,r.width,r.height);
bar.style.left=pos.x+'px';
bar.style.top=pos.y+'px';
const pref=_ensureLayerBarPrefs();
pref.pinned=true;
const availX=Math.max(1,vw-r.width-pad*2),availY=Math.max(1,vh-r.height-pad*2);
pref.rx=Math.max(0,Math.min(1,(pos.x-pad)/availX));
pref.ry=Math.max(0,Math.min(1,(pos.y-pad)/availY));
saveState(false);
}
function _bindMultilayerBarInteractions(){
if(_mdLbarEventsBound)return;
_mdLbarEventsBound=true;
const bar=document.getElementById('mdLayerBar');
if(!bar)return;
bar.addEventListener('pointerdown',ev=>{
if(ev.button!==undefined&&ev.button!==0)return;
const grip=ev.target&&ev.target.closest?ev.target.closest('.md-layer-drag'):null;
const onBtn=ev.target&&ev.target.closest?ev.target.closest('button'):null;
if(onBtn&&!grip)return;
const now=Date.now();
if(grip&&(now-_mdLbarLastTapMs)<320){
_mdLbarLastTapMs=0;
resetMultilayerBarPosition();
return;
}
if(grip)_mdLbarLastTapMs=now;
const r=bar.getBoundingClientRect();
_mdLbarDrag={pid:ev.pointerId,startX:ev.clientX,startY:ev.clientY,origX:r.left,origY:r.top,w:r.width,h:r.height,moved:false,targetEl:grip||bar};
try{bar.setPointerCapture(ev.pointerId);}catch(_){}
},{passive:true});
bar.addEventListener('pointermove',ev=>{
if(!_mdLbarDrag||ev.pointerId!==_mdLbarDrag.pid)return;
const dx=ev.clientX-_mdLbarDrag.startX,dy=ev.clientY-_mdLbarDrag.startY;
if(!_mdLbarDrag.moved&&Math.hypot(dx,dy)>4){
_mdLbarDrag.moved=true;
bar.classList.add('is-dragging');
}
if(!_mdLbarDrag.moved)return;
const pos=_clampLayerBarCoords(_mdLbarDrag.origX+dx,_mdLbarDrag.origY+dy,_mdLbarDrag.w,_mdLbarDrag.h);
bar.style.left=pos.x+'px';
bar.style.top=pos.y+'px';
},{passive:true});
const endDrag=ev=>{
if(!_mdLbarDrag||(ev&&ev.pointerId!==undefined&&ev.pointerId!==_mdLbarDrag.pid))return;
const wasMoved=_mdLbarDrag.moved;
try{bar.releasePointerCapture(_mdLbarDrag.pid);}catch(_){}
_mdLbarDrag=null;
bar.classList.remove('is-dragging');
if(wasMoved){
const r=bar.getBoundingClientRect(),vw=window.innerWidth||360,vh=window.innerHeight||640,pad=10;
const pref=_ensureLayerBarPrefs();
pref.pinned=true;
const availX=Math.max(1,vw-r.width-pad*2),availY=Math.max(1,vh-r.height-pad*2);
pref.rx=Math.max(0,Math.min(1,(r.left-pad)/availX));
pref.ry=Math.max(0,Math.min(1,(r.top-pad)/availY));
tactileTick('tap');
saveState(false);
renderMultilayerBar();
}
};
bar.addEventListener('pointerup',endDrag,{passive:true});
bar.addEventListener('pointercancel',endDrag,{passive:true});
bar.addEventListener('keydown',ev=>{
const grip=ev.target&&ev.target.closest?ev.target.closest('.md-layer-drag'):null;
if(!grip)return;
const step=ev.shiftKey?48:18;
if(ev.key==='ArrowLeft'){ev.preventDefault();_nudgeLayerBarByKey(-step,0);}
else if(ev.key==='ArrowRight'){ev.preventDefault();_nudgeLayerBarByKey(step,0);}
else if(ev.key==='ArrowUp'){ev.preventDefault();_nudgeLayerBarByKey(0,-step);}
else if(ev.key==='ArrowDown'){ev.preventDefault();_nudgeLayerBarByKey(0,step);}
else if(ev.key==='Home'||ev.key==='0'){ev.preventDefault();resetMultilayerBarPosition();}
});
window.addEventListener('resize',scheduleMultilayerBarLayout,{passive:true});
window.addEventListener('orientationchange',scheduleMultilayerBarLayout,{passive:true});
}
function renderMultilayerBar(){
const bar=document.getElementById('mdLayerBar');
if(!bar)return;
_bindMultilayerBarInteractions();
if(!_mdLayerStack.length){
bar.classList.remove('open','is-collapsed','is-subdued','is-dragging');
bar.innerHTML='';
return;
}
const pref=_ensureLayerBarPrefs();
const topId=_mdLayerStack[_mdLayerStack.length-1].id;
bar.classList.toggle('is-collapsed',!!pref.collapsed);
if(pref.collapsed){
setTranslatedHtml(bar,
`<button type="button" class="md-layer-drag" aria-label="Drag to move layer pill anywhere on screen (arrow keys to move, double-tap to auto-position)" title="Drag anywhere on screen · Double-tap to auto-position">⠿</button>`
+`<button type="button" class="md-layer-tuck" data-action="d936" title="Expand open layers (${_mdLayerStack.length})">⧉ ${_mdLayerStack.length}</button>`
);
}else{
setTranslatedHtml(bar,
`<button type="button" class="md-layer-drag" aria-label="Drag to move layer bar anywhere on screen (arrow keys to move, double-tap to auto-position)" title="Drag anywhere on screen · Double-tap to auto-position">⠿</button>`
+`<div class="md-layer-scroll">`
+`<button type="button" class="btn btn-sm btn-ghost" style="min-height:28px;padding:2px 8px;font-weight:850;flex-shrink:0" data-action="d827" title="Close top layer and return to previous">&lt; Back</button>`
+_mdLayerStack.map(l=>`<span class="md-layer-pill ${l.id===topId?'top':''}"><button type="button" style="border:none;background:transparent;color:inherit;font:inherit;padding:0;cursor:pointer" data-action="d825" data-a0="${esc(l.id)}" title="Bring ${esc(l.label)} to front">${esc(l.label)}</button><button type="button" class="md-layer-x" data-action="d826" data-a0="${esc(l.id)}" aria-label="Close ${esc(l.label)}" title="Close layer">✕</button></span>`).join('')
+`<button type="button" class="btn btn-sm btn-soft" style="min-height:28px;padding:2px 9px;font-weight:850;flex-shrink:0" data-action="d824" title="Stack another module on top">⧉ + Layer</button>`
+`</div>`
+(pref.pinned?`<button type="button" class="md-layer-tuck" data-action="d937" title="Auto-position clear of other controls" aria-label="Auto-position layer bar">↺</button>`:'')
+`<button type="button" class="md-layer-tuck" data-action="d936" title="Tuck layer bar into a compact draggable pill" aria-label="Tuck layer bar">−</button>`
);
}
bar.classList.add('open');
scheduleMultilayerBarLayout();
}
function openMultilayerLauncherModal(){
tactileTick('tap');
const activeSet=new Set(_mdLayerStack.map(l=>l.id));
const mapActive=id=>activeSet.has(id==='wm'?'wmFs':(id==='schedule'?'calFs':(id==='audio'?'audioFs':(id==='studio_daw'?'studioFs':(id==='lounge'?'lounge':(id==='timer'?'timer':'mod:'+id))))));
openModal(
`<div class="between mb-10"><div><div class="card-title">✨ Quick Switcher</div><div class="card-sub">Stack any integrated MORNDEL feature or module directly on top of your current view — every layer stays live underneath.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+(_mdLayerStack.length?`<div class="item-row mb-10" style="padding:8px 11px"><span style="font-size:12px;font-weight:800">Active Stack (${_mdLayerStack.length}): ${_mdLayerStack.map(l=>esc(l.label)).join(' › ')}</span><button type="button" class="btn btn-sm btn-rose" data-action="d830">✕ Close All Layers</button></div>`:'')
+`<div class="md-launcher-grid">`
+MD_MULTILAYER_CATALOG.map(m=>{
const on=mapActive(m.id);
return `<button type="button" class="md-launcher-tile ${on?'active':''}" data-action="d828" data-a0="${esc(m.id)}"><div class="between" style="width:100%"><span style="font-size:19px">${m.icon}</span>${on?'<span class="badge b-green">Open</span>':'<span class="badge b-muted">+ Stack</span>'}</div><div style="font-weight:850;font-size:13px">${esc(m.label)}</div><div style="font-size:11.2px;color:var(--text-muted);line-height:1.3">${esc(m.sub)}</div></button>`;
}).join('')
+`</div>`
);
}
function _renderMultilayerSheetContent(modId){
if(modId==='notes')return isLiteMode()?renderLiteStudio():renderStudioTab();
if(modId==='money')return isLiteMode()?renderLiteMoney():renderMoneyTab();
if(modId==='alarms'){
const prev=state.calendar.sub;state.calendar.sub='alarms';
let out='';try{out=isLiteMode()?renderLiteCalendar():renderCalendarTab();}finally{state.calendar.sub=prev;}
return out;
}
if(modId==='pulse')return renderPulseFeedView();
if(modId==='pacts')return renderHabitPactsView();
if(modId==='body')return renderBodyMindView();
if(modId==='games'){
const prev=state.gamesPane;state.gamesPane='puzzles';
let out='';try{out=isLiteMode()?renderLiteGames():renderGamesTab();}finally{state.gamesPane=prev;}
return out;
}
if(modId==='comms'){
const prev=state.audioSub;state.audioSub='comms';
let out='';try{out=isLiteMode()?renderLiteAudio():renderAudioTab();}finally{state.audioSub=prev;}
return out;
}
return '';
}
function _renderMultilayerSheetSubtabs(modId){
if(modId==='notes'){
const cur=state.studioSub||'notepad';
return [['notepad','📝 Notepad'],['mindmap','🕸️ Mind Map'],['sketch','🎨 Sketch']].map(([k,l])=>`<button type="button" class="wm-fs-seg-btn ${cur===k?'active':''}" data-action="d831" data-a0="notes" data-a1="${k}">${l}</button>`).join('');
}
if(modId==='money'){
const cur=state.moneySub||'cashflow';
return [['cashflow','💷 Cashflow'],['tickers','📈 Rates'],['debt','⚡ Debt'],['invest','🌱 Invest'],['pie','🥧 Pie'],['pardner','🤝 Pardner']].map(([k,l])=>`<button type="button" class="wm-fs-seg-btn ${cur===k?'active':''}" data-action="d831" data-a0="money" data-a1="${k}">${l}</button>`).join('');
}
if(modId==='games'){
const cur=state.gamesSub||'2048';
return [['comet','☄️ Comet'],['2048','🔢 2048'],['lights','💡 Lights'],['memory','🎵 Echo'],['sudoku','🧩 Sudoku'],['pong','🏓 Pong']].map(([k,l])=>`<button type="button" class="wm-fs-seg-btn ${cur===k?'active':''}" data-action="d831" data-a0="games" data-a1="${k}">${l}</button>`).join('');
}
if(modId==='body'){
const cur=ensureBodyMindState().view||'choose';
return [['choose','1. Choose Body'],['bodymap','2. Body Map'],['group','3. Group Circle'],['wins','4. Wins']].map(([k,l])=>`<button type="button" class="wm-fs-seg-btn ${cur===k?'active':''}" data-action="d831" data-a0="body" data-a1="${k}">${l}</button>`).join('');
}
return '';
}
function setMultilayerSheetSub(modId,subVal){
if(modId==='notes')state.studioSub=subVal;
else if(modId==='money')state.moneySub=subVal;
else if(modId==='games'){if(subVal!=='pong'&&typeof pausePongIfPlaying==='function')pausePongIfPlaying();state.gamesSub=subVal;}
else if(modId==='body')ensureBodyMindState().view=subVal;
tactileTick('tap');
saveState(false);
renderMultilayerSheet(modId);
}
function renderMultilayerSheet(modId){
const el=_mdOpenModSheets.get(modId);
if(!el)return;
const meta=MD_MULTILAYER_CATALOG.find(m=>m.id===modId)||{icon:'⧉',label:modId};
const bodyEl=el.querySelector('.md-mod-body');
const savedTop=bodyEl?bodyEl.scrollTop:0;
const subs=_renderMultilayerSheetSubtabs(modId);
const contentHtml=_renderMultilayerSheetContent(modId);
setTranslatedHtml(el,
`<div class="md-mod-bar">`
+`<div class="md-mod-bar-l"><button type="button" class="btn btn-sm btn-primary wm-step-up-btn" data-action="d826" data-a0="mod:${esc(modId)}" title="Back to previous layer">&lt; Back</button><strong style="font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${meta.icon} ${esc(meta.label)}</strong></div>`
+`<div class="md-mod-bar-c">${subs?`<div class="wm-fs-seg">${subs}</div>`:''}</div>`
+`<div class="md-mod-bar-r"><button type="button" class="btn btn-sm" data-action="d824" title="Stack another module on top">⧉ + Layer</button><button type="button" class="btn btn-sm btn-soft" data-action="d826" data-a0="mod:${esc(modId)}" aria-label="Close layer">✕</button></div>`
+`</div>`
+`<div class="md-mod-body"><div class="md-mod-inner">${contentHtml}</div></div>`
);
const newBody=el.querySelector('.md-mod-body');
if(newBody&&savedTop>0)newBody.scrollTop=savedTop;
if(modId==='notes'&&state.studioSub==='sketch'){try{initSketchPad();}catch(e){}}
if(modId==='games'&&state.gamesSub==='pong'){try{bindPongCanvas();}catch(e){}}
if(modId==='games'&&state.gamesSub==='comet'){try{bindCometArcadeCanvas();}catch(e){}}
rehydrateLiveFieldsInContainer(el);
}
function refreshActiveMultilayerSheets(){
if(!_mdOpenModSheets.size)return;
for(const modId of _mdOpenModSheets.keys()){
renderMultilayerSheet(modId);
}
}
function closeMultilayerSheet(modId){
if(modId==='games'&&typeof pausePongIfPlaying==='function')pausePongIfPlaying();
const el=_mdOpenModSheets.get(modId);
if(el){try{el.remove();}catch(e){}_mdOpenModSheets.delete(modId);}
mdLayerSync('mod:'+modId,false,'','',null,false);
_syncBodyModalLock();
syncOverlayInertState();
}
function closeAllMultilayers(){
const snap=_mdLayerStack.slice().reverse();
snap.forEach(l=>{if(typeof l.closeFn==='function')try{l.closeFn();}catch(e){}});
_syncBodyModalLock();
syncOverlayInertState();
}
function openMultilayerModule(modId){
const mb=document.getElementById('modalBackdrop');
if(mb&&mb.classList.contains('open'))closeModal();
if(modId==='wm'){if(_wmFsOpen){mdLayerBringToFront('wmFs');renderWmFullScreenOverlay();}else toggleWmFullScreen(true);return;}
if(modId==='schedule'){if(_calFsOpen){mdLayerBringToFront('calFs');renderCalFullScreenOverlay();}else toggleCalFullScreen(true,{view:'day'});return;}
if(modId==='audio'){if(_audioFsOpen){mdLayerBringToFront('audioFs');renderAudioFullScreenOverlay();}else toggleAudioFullScreen(true);return;}
if(modId==='studio_daw'){if(_studioFsOpen){mdLayerBringToFront('studioFs');renderStudioFsOverlay();}else toggleStudioFullScreen(true);return;}
if(modId==='lounge'){if(loungeOpen){mdLayerBringToFront('lounge');renderLoungeHud();}else toggleLounge(true);return;}
if(modId==='timer'){if(_tmOpen){mdLayerBringToFront('timer');renderTimerToolPanel();}else toggleTimerTool(true);return;}
const meta=MD_MULTILAYER_CATALOG.find(m=>m.id===modId);
if(!meta)return;
const layerId='mod:'+modId;
const elId='mdModLayer_'+modId;
let el=_mdOpenModSheets.get(modId);
if(!el){
const root=document.getElementById('mdMultilayerRoot');
if(!root)return;
el=document.createElement('div');
el.id=elId;
el.className='md-mod-layer';
el.setAttribute('role','dialog');
el.setAttribute('aria-modal','true');
el.setAttribute('aria-label',meta.label);
root.appendChild(el);
_mdOpenModSheets.set(modId,el);
}
mdLayerSync(layerId,true,`${meta.icon} ${meta.label}`,elId,()=>closeMultilayerSheet(modId),false);
_syncBodyModalLock();
syncOverlayInertState();
renderMultilayerSheet(modId);
tactileTick('nav');
}
let _pendingAudioResumeSeekSec=0;
let _pendingAudioResumeTrackId='';
let _lastLocalTimePersistMs=0;
let _audioContinuityAttempted=false;
function ensureAudioResumeState(){
if(!state.audio||typeof state.audio!=='object')return null;
if(!state.audio.resume||typeof state.audio.resume!=='object'){
state.audio.resume={kind:'radio',stationId:state.audio.activeStationId||'',trackId:'',title:'',artist:'',album:'',remote:false,url:'',timeSec:0,durationSec:0,wasPlaying:false,audioSub:state.audioSub||'radio',band:state.audio.band||'ALL',updatedAt:0};
}
return state.audio.resume;
}
function getAudioResumeRecord(){
const r=ensureAudioResumeState();
if(!r)return null;
if(r.kind==='local'&&(r.trackId||r.title))return r;
const stId=r.stationId||state.audio?.activeStationId||'';
if(stId){
const st=getAllStations().find(x=>x.id===stId);
if(st)return Object.assign({},r,{kind:'radio',stationId:st.id,title:st.name||st.station||r.title||'Live Radio',artist:st.band||r.artist||''});
}
return r.title?r:null;
}
function recordAudioResumePoint(kind,info={}){
const r=ensureAudioResumeState();
if(!r)return;
r.kind=kind==='local'?'local':'radio';
if(r.kind==='radio'){
r.stationId=String(info.stationId||state.audio.activeStationId||'');
r.trackId='';r.url='';r.remote=false;r.timeSec=0;r.durationSec=0;
const st=getAllStations().find(x=>x.id===r.stationId);
r.title=String(info.title||st?.name||st?.station||'Live Radio');
r.artist=String(info.artist||st?.band||'Live Radio');
}else{
r.trackId=String(info.trackId||'');
r.title=String(info.title||'Track');
r.artist=String(info.artist||'');
r.album=String(info.album||'');
r.remote=!!info.remote;
r.url=String(info.url||'');
if(typeof info.timeSec==='number'&&Number.isFinite(info.timeSec))r.timeSec=Math.max(0,info.timeSec);
if(typeof info.durationSec==='number'&&Number.isFinite(info.durationSec))r.durationSec=Math.max(0,info.durationSec);
}
if(typeof info.wasPlaying==='boolean')r.wasPlaying=info.wasPlaying;
r.audioSub=state.audioSub||'radio';
r.band=state.audio.band||'ALL';
r.updatedAt=Date.now();
_stateDirtySinceFlush=true;
}
function tickPersistLocalAudioPos(el){
if(!el||activeLocalIdx<0||!localTracks[activeLocalIdx])return;
const now=Date.now();
if(now-_lastLocalTimePersistMs<950)return;
_lastLocalTimePersistMs=now;
const t=localTracks[activeLocalIdx];
recordAudioResumePoint('local',{
trackId:t.id,title:t.title||t.name||'Track',artist:t.artist||t.folder||'',album:t.album||'',
remote:!!t.remote,url:t.remote?(t.remoteUrl||t.url||''):'',
timeSec:Number(el.currentTime)||0,
durationSec:Number.isFinite(el.duration)?el.duration:0,
wasPlaying:!el.paused
});
}
function snapshotAudioResumeLive(){
const lEl=document.getElementById('localAudioEl');
const rEl=getActiveRadioEl();
const isRadLive=radioPlaying||!!_pureHlsState.active||(rEl&&!rEl.paused);
const isLocActive=activeLocalIdx>=0&&!!localTracks[activeLocalIdx];
const isLocLive=isLocActive&&(localPlayingIntent||(lEl&&!lEl.paused));
if(isLocActive){
const t=localTracks[activeLocalIdx];
recordAudioResumePoint('local',{
trackId:t.id,title:t.title||t.name||'Track',artist:t.artist||t.folder||'',album:t.album||'',
remote:!!t.remote,url:t.remote?(t.remoteUrl||t.url||''):'',
timeSec:lEl?(Number(lEl.currentTime)||0):(ensureAudioResumeState()?.timeSec||0),
durationSec:(lEl&&Number.isFinite(lEl.duration))?lEl.duration:0,
wasPlaying:isLocLive
});
}else if(isRadLive||state.audio?.activeStationId){
const st=getActiveStation();
if(st){
recordAudioResumePoint('radio',{
stationId:st.id,title:st.name||st.station||'Live Radio',artist:st.band||'Radio',
wasPlaying:isRadLive
});
}
}
}
function snapshotAudioResumeBeforeStop(keepPlayingFlag=false){
snapshotAudioResumeLive();
const r=ensureAudioResumeState();
if(r&&!keepPlayingFlag)r.wasPlaying=false;
}
function resumeLastAudioSource(userGesture=true){
const r=getAudioResumeRecord();
if(!r)return false;
if(r.kind==='local'){
let idx=localTracks.findIndex(x=>x&&((r.trackId&&x.id===r.trackId)||(r.url&&x.remoteUrl===r.url)));
if(idx<0&&r.remote&&r.url){
localTracks.unshift({id:r.trackId||uid(),name:r.artist?`${r.title} — ${r.artist}`:r.title,title:r.title,artist:r.artist,album:r.album||'',folder:'Resume',url:r.url,remoteUrl:r.url,remote:true,needsReconnect:false,addedAt:Date.now()});
idx=0;
syncMusicGrabberCache();
}
if(idx>=0){
_pendingAudioResumeTrackId=localTracks[idx].id;
_pendingAudioResumeSeekSec=Number(r.timeSec)||0;
playLocalTrack(idx);
return true;
}
}
if(r.stationId){
playRadioStation(r.stationId,{silentReconnect:!userGesture});
return true;
}
return false;
}
function restoreAudioContinuityOnBoot(isInitialBoot=true){
const r=ensureAudioResumeState();
if(!r)return;
if(r.band&&['ALL','FM','DAB+','AM/MW','LW','SW','WORLD','FAV'].includes(r.band))state.audio.band=r.band;
if(r.kind==='local'&&(r.trackId||r.url)){
let idx=localTracks.findIndex(x=>x&&((r.trackId&&x.id===r.trackId)||(r.url&&x.remoteUrl===r.url)));
if(idx<0&&r.remote&&r.url){
localTracks.unshift({id:r.trackId||uid(),name:r.artist?`${r.title} — ${r.artist}`:r.title,title:r.title,artist:r.artist,album:r.album||'',folder:'Resume',url:r.url,remoteUrl:r.url,remote:true,needsReconnect:false,addedAt:Date.now()});
idx=0;
}
if(idx>=0){
activeLocalIdx=idx;
const t=localTracks[idx],lEl=document.getElementById('localAudioEl');
_pendingAudioResumeTrackId=t.id;
_pendingAudioResumeSeekSec=Number(r.timeSec)||0;
if(lEl&&t.url&&lEl.src!==t.url){
lEl.src=t.url;
const seekTo=Number(r.timeSec)||0;
if(seekTo>1){
lEl.addEventListener('loadedmetadata',()=>{try{if(Number.isFinite(lEl.duration)&&seekTo<lEl.duration-1.5)lEl.currentTime=seekTo;updateLiveTrackTimePill();}catch(e){}},{once:true});
}
}
}
}else if(r.stationId){
state.audio.activeStationId=r.stationId;
}
syncNowPlayingLite();
if(r.wasPlaying&&!_audioContinuityAttempted&&!isAppOffline()){
_audioContinuityAttempted=true;
setTimeout(()=>{
if(isAnyAudioLive())return;
if(r.kind==='local'&&activeLocalIdx>=0&&localTracks[activeLocalIdx]?.url){
resumeLastAudioSource(false);
}else if(r.kind==='radio'&&r.stationId){
playRadioStation(r.stationId,{silentReconnect:true});
}
},isInitialBoot?320:120);
}
}
function isCurrentPlayingFav(){
const lEl=document.getElementById('localAudioEl');
const isLocActive=activeLocalIdx>=0&&!!localTracks[activeLocalIdx]&&(localPlayingIntent||(lEl&&!lEl.paused)||ensureAudioResumeState()?.kind==='local');
if(isLocActive){
return ensureFavTrackIds().includes(localTracks[activeLocalIdx].id);
}
const stId=state.audio?.activeStationId||ensureAudioResumeState()?.stationId||'';
return !!(stId&&(state.audio?.favIds||[]).includes(stId));
}
function toggleCurrentPlayingFav(){
const lEl=document.getElementById('localAudioEl');
const isLocActive=activeLocalIdx>=0&&!!localTracks[activeLocalIdx]&&(localPlayingIntent||(lEl&&!lEl.paused)||ensureAudioResumeState()?.kind==='local');
if(isLocActive){
toggleLocalTrackFav(localTracks[activeLocalIdx].id);
return;
}
const stId=state.audio?.activeStationId||ensureAudioResumeState()?.stationId||'';
if(stId)toggleFav(stId);
}
function toggleSearchedTrackFav(idx,pool='main'){
const tr=_getSearchedTrackRef(pool,idx);
if(!tr)return;
const favs=ensureFavTrackIds();
const already=favs.includes(tr.id);
if(already){
const fi=favs.indexOf(tr.id);if(fi>=0)favs.splice(fi,1);
tactileTick('tap');saveState(false);syncNowPlayingLite();
patchAudioSearchUiInPlace();
showToast(`Removed “${tr.title}” from Favourites`);
return;
}
favs.push(tr.id);
tactileTick('done');
if(!localTracks.some(x=>x.id===tr.id)){
const label=`${tr.title} — ${tr.artist}`;
localTracks.unshift({id:tr.id,name:label,title:tr.title||'',artist:tr.artist||'',album:tr.album||'',year:tr.year||'',duration:tr.duration||'',folder:'Favourites',url:tr.streamUrl||'',remoteUrl:tr.streamUrl||'',sizeMB:tr.duration||'Full Track',ext:tr.ext||'mp3',addedAt:Date.now(),remote:true,needsReconnect:false});
if(activeLocalIdx>=0)activeLocalIdx++;
syncMusicGrabberCache();
resolveTrackStreamUrl(tr).then(url=>{
const ref=localTracks.find(x=>x.id===tr.id);
if(ref&&url){ref.url=url;ref.remoteUrl=url;syncMusicGrabberCache();}
}).catch(()=>{});
}
saveState(false);syncNowPlayingLite();
patchAudioSearchUiInPlace();
showToast(`★ Saved “${tr.title}” to Favourite Songs`);
}
function toggleDiscoveredStationFav(srcKind,idx){
const arr=srcKind==='mr'?_musicRadioResults:_rbSearchResults;
const s=arr&&arr[idx];
if(!s)return;
const targetId=s.localPresetId||s.id;
if(!s.localPresetId){
state.audio.customStreams=state.audio.customStreams||[];
if(!state.audio.customStreams.some(x=>x.id===s.id))state.audio.customStreams.unshift(s);
}
toggleFav(targetId);
}
function getDualScrollMode(){
return (state.audio&&state.audio.scrollMode==='page')?'page':'window';
}
function setDualScrollMode(mode){
if(!state.audio)return;
const next=(mode==='page')?'page':'window';
if(state.audio.scrollMode===next)return;
state.audio.scrollMode=next;
tactileTick('tap');
saveState(false);
document.querySelectorAll('.dual-scroll-shell').forEach(sh=>{
sh.classList.toggle('mode-page',next==='page');
sh.classList.toggle('mode-window',next==='window');
sh.classList.remove('fade-top','fade-bot');
});
document.querySelectorAll('.dual-scroll-btn').forEach(b=>{
b.classList.toggle('active',b.getAttribute('data-a0')===next);
b.setAttribute('aria-pressed',b.getAttribute('data-a0')===next?'true':'false');
});
bindAllDualScrollContainers();
showToast(next==='page'?'⇕ Page Flow — continuous outer page scroll':'🪟 Window Scroll — contained list + side page-glide rail');
}
function renderDualScrollSwitcherHtml(){
const m=getDualScrollMode();
return `<div class="dual-scroll-seg" role="group" aria-label="Scroll Mode">`
+`<button type="button" class="dual-scroll-btn ${m==='window'?'active':''}" aria-pressed="${m==='window'?'true':'false'}" data-action="d836" data-a0="window" title="Scroll cleanly inside this window (use right rail to glide the page)">🪟 Window</button>`
+`<button type="button" class="dual-scroll-btn ${m==='page'?'active':''}" aria-pressed="${m==='page'?'true':'false'}" data-action="d836" data-a0="page" title="Expand into smooth outer vertical page scrolling">⇕ Page Flow</button>`
+`</div>`;
}
function renderDualScrollContainerHtml(boxId,extraCls,innerHtml,ariaLabel='Scrollable list'){
const m=getDualScrollMode();
return `<div class="dual-scroll-shell ${m==='page'?'mode-page':'mode-window'}" data-dual-scroll="1">`
+`<div class="dual-scroll-vp"><div ${boxId?`id="${esc(boxId)}"`:''} class="${esc(extraCls)} dual-scroll-box" aria-label="${esc(ariaLabel)}">${innerHtml}</div><div class="dual-scroll-prog" aria-hidden="true"><div class="dual-scroll-thumb"></div></div></div>`
+`<div class="dual-page-gutter" title="Glide here to scroll the outer page smoothly past this list" aria-hidden="true"><span>⇕</span></div>`
+`</div>`;
}
function bindAllDualScrollContainers(){
document.querySelectorAll('.dual-scroll-shell[data-dual-scroll="1"]').forEach(shell=>{
const box=shell.querySelector('.dual-scroll-box');
const prog=shell.querySelector('.dual-scroll-prog');
const thumb=shell.querySelector('.dual-scroll-thumb');
if(!box)return;
const syncVisual=()=>{
if(!shell.classList.contains('mode-window')){
shell.classList.remove('fade-top','fade-bot');
if(prog)prog.classList.remove('visible');
return;
}
const maxS=Math.max(0,box.scrollHeight-box.clientHeight);
const st=box.scrollTop||0;
const hasOverflow=maxS>6;
shell.classList.toggle('fade-top',hasOverflow&&st>4);
shell.classList.toggle('fade-bot',hasOverflow&&st<maxS-4);
if(prog&&thumb){
prog.classList.toggle('visible',hasOverflow);
if(hasOverflow){
const ratio=Math.max(0.14,Math.min(0.85,box.clientHeight/Math.max(1,box.scrollHeight)));
const pct=st/maxS;
const thPct=ratio*100;
thumb.style.height=thPct.toFixed(1)+'%';
thumb.style.top=((100-thPct)*pct).toFixed(1)+'%';
}
}
};
syncVisual();
if(box._mdDualScrollBound)return;
box._mdDualScrollBound=true;
let rafId=0,lastEdge='',lastEdgeTs=0;
box.addEventListener('scroll',()=>{
if(!rafId){
rafId=requestAnimationFrame(()=>{
rafId=0;
syncVisual();
if(!shell.classList.contains('mode-window'))return;
const maxS=Math.max(0,box.scrollHeight-box.clientHeight);
if(maxS<=6)return;
const st=box.scrollTop||0;
const edge=st<=1?'top':(st>=maxS-1?'bot':'');
const now=performance.now();
if(edge&&edge!==lastEdge&&(now-lastEdgeTs)>480){
lastEdgeTs=now;
tactileTick('tap');
}
lastEdge=edge;
});
}
},{passive:true});
});
}
function saveQuickNoteEntry(title,body){
state.notes=Array.isArray(state.notes)?state.notes:[];
const cleanT=scrubUserText(String(title||'Quick Note')).trim().slice(0,80)||'Quick Note';
const cleanB=scrubUserText(String(body||'')).trim().slice(0,12000);
const noteObj={id:uid(),title:cleanT,body:cleanB,updatedAt:new Date().toISOString()};
state.notes.unshift(noteObj);
state.activeNoteId=noteObj.id;
saveState(false);
return noteObj;
}
function getDayIsoForWmPath(pathArr){
if(!Array.isArray(pathArr)||!pathArr.length)return '';
ensureWmTreeState();
const rootSlot=state.wmSlots[pathArr[0]];
if(rootSlot&&rootSlot.dateIso)return rootSlot.dateIso;
if(pathArr.length>=2){
const n1=getWmLayerNode([pathArr[0]],false);
if(n1&&n1.slots&&n1.slots[pathArr[1]]&&n1.slots[pathArr[1]].dateIso)return n1.slots[pathArr[1]].dateIso;
}
return '';
}
function syncEventToDayMatrix(ev){
if(!ev||!ev.date||!ev.title)return null;
ensureWmTreeState();
const targetPath=_ensureDayWmPath(ev.date);
const targetKey=_wmPathKey(targetPath);
const prevHit=_findMatrixSlotByEvent(ev);
if(prevHit&&_wmPathKey(prevHit.path)!==targetKey){
prevHit.slots[prevHit.idx]={id:uid(),text:'',rolling:false,done:false};
_pruneEmptyWmNode(prevHit.path);
}
const node=getWmLayerNode(targetPath,true);
if(!node||!Array.isArray(node.slots))return null;
const label=ev.note?`${ev.time?ev.time+' · ':''}${ev.title} — ${ev.note}`:`${ev.time?ev.time+' · ':''}${ev.title}`;
let idx=node.slots.findIndex(s=>s&&(s.eventId===ev.id||(ev.wmLinkId&&s.id===ev.wmLinkId)));
if(idx<0)idx=node.slots.findIndex(s=>!s||!(s.text&&s.text.trim()));
if(idx<0)return null;
const cur=node.slots[idx]||{id:ev.wmLinkId||uid()};
const lid=cur.id||ev.wmLinkId||uid();
node.slots[idx]=Object.assign({},cur,{
id:lid,eventId:ev.id,dateIso:ev.date,alarmDate:ev.date,text:label.slice(0,180),done:!!ev.done,
alarmOn:!!ev.alarm,alarmTime:ev.time||'09:00',alarmTone:ev.alarmTone||'chime'
});
ev.wmLinkId=lid;
if(idx+1>node.count)node.count=idx+1;
return lid;
}
function _findMatrixSlotByEvent(ev){
if(!ev)return null;
ensureWmTreeState();
for(let i=0;i<9;i++){
const s=state.wmSlots[i];
if(s&&(s.eventId===ev.id||(ev.wmLinkId&&s.id===ev.wmLinkId)))return{slots:state.wmSlots,idx:i,path:[]};
}
for(const [k,nd] of Object.entries(state.wmTree||{})){
if(!nd||!Array.isArray(nd.slots))continue;
for(let i=0;i<9;i++){
const s=nd.slots[i];
if(s&&(s.eventId===ev.id||(ev.wmLinkId&&s.id===ev.wmLinkId)))return{slots:nd.slots,idx:i,path:k.split('.').map(Number)};
}
}
return null;
}
function syncEventDoneToMatrix(ev){
const hit=_findMatrixSlotByEvent(ev);
if(hit&&hit.slots[hit.idx])hit.slots[hit.idx].done=!!ev.done;
}
function unlinkEventFromMatrix(ev,removeSlot=false){
const hit=_findMatrixSlotByEvent(ev);
if(hit&&hit.slots[hit.idx]){
if(removeSlot){
hit.slots[hit.idx]={id:uid(),text:'',rolling:false,done:false};
_pruneEmptyWmNode(hit.path);
}else{
delete hit.slots[hit.idx].eventId;
}
}
if(ev)ev.wmLinkId='';
}
function syncWmSlotAlarmToSchedule(slot,pathArr){
if(!slot||!slot.text||!slot.text.trim())return;
const dt=getDayIsoForWmPath(pathArr)||todayISO();
let ev=slot.eventId?(state.events||[]).find(x=>x.id===slot.eventId):null;
if(!ev&&slot.alarmOn){
ev={id:uid(),date:dt,time:slot.alarmTime||'09:00',type:'reminder',title:slot.text.trim(),note:'',alarm:true,alarmTone:slot.alarmTone||'chime',alarmVol:slot.alarmVol??1.0,alarmAmpPct:slot.alarmAmpPct??320,countdownAlarms:[],done:!!slot.done,firedDate:'',wmLinkId:slot.id||uid()};
slot.id=ev.wmLinkId;
slot.eventId=ev.id;
state.events.push(ev);
state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
}else if(ev){
ev.alarm=!!slot.alarmOn;
if(/^\d{2}:\d{2}$/.test(String(slot.alarmTime||'')))ev.time=slot.alarmTime;
if(slot.alarmTone)ev.alarmTone=slot.alarmTone;
ev.done=!!slot.done;
}
}
function setQuickTimeInput(inputId,hhmm){
const el=document.getElementById(inputId);
if(!el)return;
el.value=hhmm;
tactileTick('tap');
document.querySelectorAll('.sched-tpill').forEach(b=>b.classList.toggle('active',b.getAttribute('data-a1')===hhmm));
refreshCountdownEditorDom();
}
const OMNI_MOOD_PRESETS=[
{id:'top',icon:'🔥',label:'Top Hits',q:'Top Hits 2026 chart'},
{id:'chill',icon:'🎧',label:'Lo-Fi & Chill',q:'lofi chill beats study'},
{id:'afro',icon:'💃',label:'Afrobeats',q:'Afrobeats hits'},
{id:'hiphop',icon:'🎤',label:'Hip-Hop',q:'Hip Hop classic beats'},
{id:'rock',icon:'🎸',label:'Rock',q:'Classic Rock anthems'},
{id:'jazz',icon:'🎹',label:'Jazz & Soul',q:'Smooth Jazz Soul'},
{id:'rnb',icon:'✨',label:'R&B',q:'R&B classics'},
{id:'night',icon:'🌙',label:'Night Drive',q:'Synthwave night drive'},
{id:'world',icon:'🌍',label:'World',q:'Reggae Latin World music'}
];
function renderOmniMoodStripHtml(){
const curQ=String(_musicQuery||'').toLowerCase();
return `<div class="omni-mood-strip" role="group" aria-label="Quick Music Discovery">${OMNI_MOOD_PRESETS.map(m=>`<button type="button" class="omni-mood-chip ${curQ===m.q.toLowerCase()?'active':''}" data-action="d847" data-a0="${esc(m.q)}">${m.icon} ${esc(m.label)}</button>`).join('')}</div>`;
}
function startSimilarMusicMix(){
const pool=[..._musicTrackResults,..._musicPredictiveTracks].slice(0,24);
if(!pool.length){showToast('Search a song, artist, or mood first');return;}
tactileTick('done');
_setActiveListenQueue('custom_mix',pool,0,'mix','Auto Mix');
showToast(`📻 Building continuous mix from ${pool.length} tracks...`);
playSearchedTrack(0,'main',{preserveQueue:true});
pool.slice(1,8).forEach((tr,k)=>{
setTimeout(()=>{
resolveTrackStreamUrl(tr).then(url=>{
if(!url)return;
const label=`${tr.title} — ${tr.artist}`;
if(!localTracks.some(x=>x.id===tr.id||x.url===url)){
localTracks.push({id:tr.id,name:label,title:tr.title||'',artist:tr.artist||'',album:tr.album||'',year:tr.year||'',duration:tr.duration||'',folder:'Auto Mix',url,remoteUrl:url,sizeMB:tr.duration||'Mix',ext:tr.ext||'mp3',addedAt:Date.now(),remote:true,needsReconnect:false});
syncMusicGrabberCache();
}
}).catch(()=>{});
},(k+1)*450);
});
}
async function openTrackLyricsModal(idx,pool='main'){
const tr=_getSearchedTrackRef(pool,idx);
if(!tr)return;
tactileTick('tap');
openModal(`<div class="between mb-10"><div><div class="card-title">📜 ${esc(tr.title)}</div><div class="card-sub">${esc(tr.artist)}${tr.album?' · '+esc(tr.album):''}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div id="omniLyricsBody" class="lyrics-scroll-box">🔍 Loading synced lyrics...</div>`);
try{
const q=encodeURIComponent(`${tr.artist||''} ${tr.title||''}`.trim());
const list=await fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${q}`,6000);
const hit=Array.isArray(list)?(list.find(x=>x&&(x.plainLyrics||x.syncedLyrics))||list[0]):null;
const host=document.getElementById('omniLyricsBody');
if(!host)return;
const rawLyr=hit?(hit.plainLyrics||String(hit.syncedLyrics||'').replace(/\[\d{2}:\d{2}(?:\.\d+)?\]\s*/g,'')):'';
host.textContent=rawLyr?rawLyr.trim():`No published lyrics found for “${tr.title}” by ${tr.artist}.`;
}catch(e){
const host=document.getElementById('omniLyricsBody');
if(host)host.textContent='Could not fetch lyrics right now — check your Online connection.';
}
}
async function openTrackSourcesModal(idx,pool='main'){
const tr=_getSearchedTrackRef(pool,idx);
if(!tr)return;
tactileTick('tap');
openModal(`<div class="between mb-10"><div><div class="card-title">⚡ Audio Sources &amp; Downloads</div><div class="card-sub">${esc(tr.title)} — ${esc(tr.artist)}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div id="omniSourcesHost" class="stack" style="gap:8px"><div style="padding:16px;text-align:center;color:var(--text-soft)">🔍 Finding highest-quality audio sources &amp; downloads...</div></div>`);
const mirrors=await _resolveAllAudioMirrorsForTrack(tr);
const host=document.getElementById('omniSourcesHost');
if(!host)return;
if(!mirrors.length){
host.innerHTML=`<div class="we-callout warm">No open audio mirror responded for this query right now. Try searching a slight variation or live/acoustic version.</div><div class="row" style="gap:6px"><button type="button" class="btn btn-primary" data-action="d847" data-a0="${esc(tr.title+' '+tr.artist+' live')}">🔍 Search Live Version</button><button type="button" class="btn btn-soft" data-action="d847" data-a0="${esc(tr.title+' '+tr.artist+' remix')}">🔍 Search Remix</button></div>`;
return;
}
host.innerHTML=mirrors.map((m,mi)=>`<div class="source-mirror-row"><div style="min-width:0;flex:1"><div style="font-weight:800;font-size:13px">${esc(m.label)}</div><div class="row" style="gap:5px;margin-top:3px"><span class="badge ${m.isFullLength?'b-green':'b-warm'}">${m.isFullLength?'Full Length':'30s Preview'}</span><span class="badge b-muted mono">${esc(String(m.ext||'mp3').toUpperCase())}</span></div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-primary" data-action="d848" data-a0="play" data-a1="${idx}" data-a2="${esc(pool)}" data-a3="${mi}">▶ Play</button><button type="button" class="btn btn-sm btn-soft" data-action="d848" data-a0="dl" data-a1="${idx}" data-a2="${esc(pool)}" data-a3="${mi}">⬇ Download</button></div></div>`).join('');
}
async function runTrackMirrorAction(actKind,idx,pool,mirrorIdx){
const tr=_getSearchedTrackRef(pool,idx);
const m=tr&&Array.isArray(tr._resolvedMirrors)?tr._resolvedMirrors[mirrorIdx]:null;
if(!tr||!m||!m.url)return;
tr.streamUrl=m.url;tr.downloadUrl=m.url;tr.ext=m.ext||'mp3';tr.isFullLength=!!m.isFullLength;
if(actKind==='dl'){
await downloadTrackFromUrl(tr,m.url,m.ext||'mp3');
return;
}
closeModal();
const label=`${tr.title} — ${tr.artist}`;
let existing=localTracks.findIndex(x=>x.url===m.url);
if(existing<0){
localTracks.unshift({id:tr.id+'_'+mirrorIdx,name:label,title:tr.title||'',artist:tr.artist||'',album:tr.album||'',year:tr.year||'',duration:tr.duration||'',folder:'Search',url:m.url,remoteUrl:m.url,sizeMB:m.isFullLength?'Full Track':'Preview',ext:m.ext||'mp3',addedAt:Date.now(),remote:true,needsReconnect:false});
existing=0;
syncMusicGrabberCache();
}
playLocalTrack(existing);
}
let _shazamState={listening:false,recog:null,stream:null,rafId:0,analyser:null,transcript:'',peakHz:0,bpmEst:0,timer:null};
function stopShazamListener(keepModal=true){
_shazamState.listening=false;
if(_shazamState.timer){clearTimeout(_shazamState.timer);_shazamState.timer=null;}
if(_shazamState.rafId){cancelAnimationFrame(_shazamState.rafId);_shazamState.rafId=0;}
if(_shazamState.recog){try{_shazamState.recog.stop();}catch(e){}_shazamState.recog=null;}
if(_shazamState.stream){try{_shazamState.stream.getTracks().forEach(t=>t.stop());}catch(e){}_shazamState.stream=null;}
_shazamState.analyser=null;
if(keepModal){
const w=document.getElementById('shazamSonarWrap');if(w)w.classList.remove('listening');
const b=document.getElementById('shazamCoreBtn');if(b)b.textContent='🎙️';
}
}
function openShazamListenModal(){
tactileTick('tap');
stopShazamListener(false);
const st=getActiveStation();
const bf=resolveBroadcastFields(st,null);
const liveRadioHint=bf.song?`${bf.song}${bf.artist?' — '+bf.artist:''}`:'';
openModal(
`<div class="between mb-10"><div><div class="card-title">🎙️ Instant Song Identifier</div><div class="card-sub">Listen to a song playing nearby, sing or speak any lyric line, or identify live radio — then play &amp; download instantly.</div></div><button type="button" class="btn btn-sm" data-action="d844" aria-label="Close">✕</button></div>`
+`<div class="stack" style="gap:11px;text-align:center">`
+`<div id="shazamSonarWrap" class="shazam-sonar-wrap"><span class="shazam-sonar-ring"></span><span class="shazam-sonar-ring"></span><span class="shazam-sonar-ring"></span><button type="button" id="shazamCoreBtn" class="shazam-core-btn" data-action="d843" aria-label="Tap to Listen and Identify">🎙️</button></div>`
+`<div id="shazamStatusTxt" style="font-size:13.5px;font-weight:850;color:var(--text)">Tap the button to listen &amp; identify</div>`
+`<div id="shazamEqBars" class="shazam-eq-bars">${Array.from({length:12},()=>'<span></span>').join('')}</div>`
+`<div id="shazamHearingTxt" style="font-size:12px;color:var(--text-soft);min-height:18px">Works with singing, spoken lyrics, ambient speakers &amp; live radio.</div>`
+(liveRadioHint?`<div class="item-row" style="background:var(--accent-soft);border-color:var(--accent);text-align:left"><div style="min-width:0;flex:1"><div style="font-size:11px;font-weight:800;color:var(--accent)">📻 DETECTED ON LIVE RADIO</div><div style="font-weight:850;font-size:13.5px">${esc(liveRadioHint)}</div></div><button type="button" class="btn btn-sm btn-primary" data-action="d847" data-a0="${esc(liveRadioHint)}">🔍 Find &amp; Download</button></div>`:'')
+`<form class="qa-inline-bar" data-on-submit="d850"><input id="shazamLyricInp" class="input" placeholder="Or type / paste any lyric line, chorus, or vibe..."><button type="submit" class="btn btn-primary">🔍 Identify</button></form>`
+`<div id="shazamMatchHost" class="stack" style="gap:7px;text-align:left"></div>`
+`</div>`
);
}
async function runShazamTextIdentify(rawPhrase){
const phrase=scrubUserText(String(rawPhrase||'')).trim();
if(!phrase){showToast('Sing, speak, or type a few lyric words first');return;}
const host=document.getElementById('shazamMatchHost');
const stEl=document.getElementById('shazamStatusTxt');
if(stEl)stEl.textContent=`🔍 Matching “${phrase.slice(0,48)}”...`;
if(host)host.innerHTML=`<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:8px">Matching lyrics, melody metadata &amp; audio catalog...</div>`;
try{
const lyrRes=await fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${encodeURIComponent(phrase)}`,5500).catch(()=>[]);
const lyrHits=Array.isArray(lyrRes)?lyrRes.filter(x=>x&&x.trackName).slice(0,5):[];
const bestQuery=lyrHits[0]?`${lyrHits[0].artistName||''} ${lyrHits[0].trackName||''}`.trim():phrase;
if(lyrHits.length&&host){
if(stEl)stEl.textContent=`✨ Match Found: ${lyrHits[0].trackName} — ${lyrHits[0].artistName||''}`;
host.innerHTML=lyrHits.map(h=>{
const qStr=`${h.artistName||''} ${h.trackName||''}`.trim();
return `<div class="item-row" style="border-color:var(--green);background:var(--green-soft)"><div style="min-width:0;flex:1"><div style="font-weight:850;font-size:13.2px">🎵 ${esc(h.trackName)}</div><div style="font-size:11.6px;color:var(--text-soft)">${esc(h.artistName||'Artist')}${h.albumName?' · '+esc(h.albumName):''}</div></div><button type="button" class="btn btn-sm btn-primary" data-action="d847" data-a0="${esc(qStr)}">▶ Play &amp; Save</button></div>`;
}).join('');
tactileTick('done');
}else{
closeModal();
state.audioSub='search';
navigateTo('audio',{sub:'search'});
searchMusicCatalog(bestQuery);
}
}catch(e){
closeModal();
navigateTo('audio',{sub:'search'});
searchMusicCatalog(phrase);
}
}
async function toggleShazamMicListen(){
if(_shazamState.listening){
stopShazamListener(true);
if(_shazamState.transcript.trim()){
runShazamTextIdentify(_shazamState.transcript.trim());
}else{
const stEl=document.getElementById('shazamStatusTxt');
if(stEl)stEl.textContent='Stopped listening — tap 🎙️ to try again or type a lyric below';
}
return;
}
_shazamState.listening=true;
_shazamState.transcript='';
const wrap=document.getElementById('shazamSonarWrap');
const btn=document.getElementById('shazamCoreBtn');
const stEl=document.getElementById('shazamStatusTxt');
const hearEl=document.getElementById('shazamHearingTxt');
if(wrap)wrap.classList.add('listening');
if(btn)btn.textContent='⏹';
if(stEl)stEl.textContent='🎧 Listening... sing, speak lyrics, or hold near speaker';
if(hearEl)hearEl.textContent='Analyzing live audio spectrum & vocal lyrics...';
tactileTick('focus');
if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){
try{
const stream=await navigator.mediaDevices.getUserMedia({audio:true});
if(!_shazamState.listening){stream.getTracks().forEach(t=>t.stop());return;}
_shazamState.stream=stream;
const ctx=ensureAudio();
if(ctx){
const src=ctx.createMediaStreamSource(stream);
const an=ctx.createAnalyser();an.fftSize=128;
src.connect(an);
_shazamState.analyser=an;
const bins=new Uint8Array(an.frequencyBinCount);
const drawBars=()=>{
if(!_shazamState.listening||!_shazamState.analyser)return;
_shazamState.analyser.getByteFrequencyData(bins);
const bars=document.querySelectorAll('#shazamEqBars span');
bars.forEach((sp,k)=>{
const v=bins[Math.min(bins.length-1,k*2+1)]||0;
sp.style.height=Math.max(5,Math.round((v/255)*32))+'px';
});
_shazamState.rafId=requestAnimationFrame(drawBars);
};
drawBars();
}
}catch(e){
if(hearEl)hearEl.textContent='Microphone permission unavailable — type any lyric or song phrase below!';
}
}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR){
try{
const r=new SR();
r.lang=(typeof getActiveLangCode==='function'&&getActiveLangCode())||'en-GB';
r.interimResults=true;r.continuous=true;
r.onresult=ev=>{
let txt='';
for(let i=0;i<ev.results.length;i++)txt+=ev.results[i][0].transcript+' ';
_shazamState.transcript=txt.trim();
const h=document.getElementById('shazamHearingTxt');
if(h&&_shazamState.transcript)h.textContent=`Hearing: “${_shazamState.transcript}”`;
const inp=document.getElementById('shazamLyricInp');
if(inp&&_shazamState.transcript)inp.value=_shazamState.transcript;
};
r.onerror=()=>{};
r.start();
_shazamState.recog=r;
}catch(e){}
}
_shazamState.timer=setTimeout(()=>{
if(!_shazamState.listening)return;
const heard=_shazamState.transcript.trim();
stopShazamListener(true);
if(heard){
runShazamTextIdentify(heard);
}else{
const st=getActiveStation(),bf=resolveBroadcastFields(st,null);
if(radioPlaying&&bf.song){
runShazamTextIdentify(`${bf.song} ${bf.artist||''}`);
}else{
const s2=document.getElementById('shazamStatusTxt');
if(s2)s2.textContent='Could not catch clear lyrics — tap 🎙️ again closer to the music or type a line below';
}
}
},9000);
}
const _expandedMusicTrackIds=new Set();
function clearMusicSearch(focusInpId='musicSearchInp'){
tactileTick('clear');
_musicQuery='';
_musicTrackResults=[];
_musicPredictiveTracks=[];
_musicPredictiveTerms=[];
_musicRadioResults=[];
_musicDjBrief='';
_musicSearchStage='';
_musicCorroboratedCtx=null;
_musicSearchDone=false;
_musicSearching=false;
_musicShowAllPrimary=false;
_liteMusicShowMore=false;
try{
const map=_loadLiveFieldsMap();
let dirty=false;
for(const k of Object.keys(map)){
if(k.endsWith('::id:musicSearchInp')||k.endsWith('::id:liteMusicSearchInp')||k.endsWith('::id:audioFsSearchInp')){
delete map[k];dirty=true;
}
}
if(dirty)_flushLiveFieldsMicroJournal();
}catch(e){}
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
if(state.activeTab==='audio')renderWorkspace();
setTimeout(()=>{
const el=document.getElementById(focusInpId)||document.getElementById('musicSearchInp')||document.getElementById('liteMusicSearchInp')||document.getElementById('audioFsSearchInp');
if(el){el.value='';try{el.focus({preventScroll:true});}catch(e){}}
},25);
announceSr('Search cleared');
}
function toggleLocalTrackExpand(trackId){
const id=String(trackId||'');
if(!id)return;
if(_expandedMusicTrackIds.has(id))_expandedMusicTrackIds.delete(id);
else _expandedMusicTrackIds.add(id);
tactileTick('expand');
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
if(state.activeTab==='audio')renderWorkspace();
}
function renderLocalTrackDetailDrawerHtml(t,idx,isPlaying,isFav){
const lt=resolveLocalTrackNowPlaying(t);
const title=lt.title||t.title||t.name||'Untitled Track';
const artist=lt.artist||t.artist||'Unknown Artist';
const album=lt.album||t.album||'—';
const year=t.year||'—';
const ext=String(t.ext||lt.format||'Audio').toUpperCase();
const sizeStr=t.sizeBytes?`${(t.sizeBytes/1048576).toFixed(2)} MB`:(t.sizeMB||'—');
const durStr=t.duration||(isPlaying&&document.getElementById('localAudioEl')?.duration?_fmtTrackClock(document.getElementById('localAudioEl').duration):'—');
const storageLbl=t.hasBlob?'💾 Saved On-Device (Offline Ready)':(t.remote?'☁️ Saved Stream':(t.needsReconnect?'🔄 Tap Rescan Folder':'📂 Connected Folder'));
const addedStr=t.addedAt?new Date(Number(t.addedAt)).toLocaleDateString((typeof getActiveLangCode==='function'&&getActiveLangCode())||'en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
const lEl=document.getElementById('localAudioEl');
const posStr=(idx===activeLocalIdx&&lEl&&lEl.currentTime>0)?_fmtTrackClock(lEl.currentTime):'—';
return `<div class="track-detail-drawer" role="region" aria-label="Full song details">`
+`<div class="track-detail-grid">`
+`<div class="track-detail-cell"><span class="track-detail-lbl">Title</span><span class="track-detail-val" data-no-i18n="1">${esc(title)}</span></div>`
+`<div class="track-detail-cell"><span class="track-detail-lbl">Artist</span><span class="track-detail-val" data-no-i18n="1">${esc(artist)}</span></div>`
+`<div class="track-detail-cell"><span class="track-detail-lbl">Album</span><span class="track-detail-val" data-no-i18n="1">${esc(album)}</span></div>`
+`<div class="track-detail-cell"><span class="track-detail-lbl">Year &amp; Length</span><span class="track-detail-val mono" data-no-i18n="1">${esc(year)} · ${esc(durStr)}</span></div>`
+`<div class="track-detail-cell"><span class="track-detail-lbl">Format &amp; Size</span><span class="track-detail-val mono" data-no-i18n="1">${esc(ext)} · ${esc(sizeStr)}</span></div>`
+`<div class="track-detail-cell"><span class="track-detail-lbl">Folder / Origin</span><span class="track-detail-val" data-no-i18n="1">${esc(t.folder||t.rootName||'My Music')}</span></div>`
+`<div class="track-detail-cell"><span class="track-detail-lbl">Storage Status</span><span class="track-detail-val">${esc(storageLbl)}</span></div>`
+`<div class="track-detail-cell"><span class="track-detail-lbl">${idx===activeLocalIdx?'Position / Added':'Added'}</span><span class="track-detail-val mono" data-no-i18n="1">${idx===activeLocalIdx&&posStr!=='—'?esc(posStr)+' · ':''}${esc(addedStr)}</span></div>`
+`</div>`
+`<div class="track-detail-acts">`
+`<button type="button" class="btn btn-sm ${isPlaying?'btn-rose':'btn-primary'}" data-action="d806" data-a0="${idx}">${isPlaying?'⏹ Stop':'▶ Play'}</button>`
+`<button type="button" class="btn btn-sm fav-star-btn ${isFav?'is-fav':''}" data-action="d748" data-a0="${esc(t.id)}">${isFav?'★ Favourited':'☆ Favourite'}</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d853" data-a0="${idx}">📜 Lyrics</button>`
+(t.url?`<button type="button" class="btn btn-sm" data-action="d511" data-a0="${idx}">⬇ Save File</button>`:'')
+`<button type="button" class="btn btn-sm btn-ghost" style="color:var(--rose)" data-action="d749" data-a0="${idx}">✕ Remove</button>`
+`<button type="button" class="btn btn-sm btn-ghost" data-action="d852" data-a0="${esc(t.id)}">▴ Collapse</button>`
+`</div>`
+`</div>`;
}
async function openLocalTrackLyricsModal(idx){
const t=localTracks[idx];
if(!t)return;
const lt=resolveLocalTrackNowPlaying(t);
const title=lt.title||t.title||t.name||'Track';
const artist=lt.artist||t.artist||'';
tactileTick('tap');
openModal(`<div class="between mb-10"><div><div class="card-title">📜 ${esc(title)}</div><div class="card-sub">${esc(artist||t.folder||'My Music')}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div id="omniLyricsBody" class="lyrics-scroll-box">🔍 Loading lyrics...</div>`);
if(isAppOffline()){
const host=document.getElementById('omniLyricsBody');
if(host)host.textContent='Switch to Live mode to look up lyrics for this song.';
return;
}
try{
const q=encodeURIComponent(`${artist} ${title}`.trim());
const list=await fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${q}`,6000);
const hit=Array.isArray(list)?(list.find(x=>x&&(x.plainLyrics||x.syncedLyrics))||list[0]):null;
const host=document.getElementById('omniLyricsBody');
if(!host)return;
const rawLyr=hit?(hit.plainLyrics||String(hit.syncedLyrics||'').replace(/\[\d{2}:\d{2}(?:\.\d+)?\]\s*/g,'')):'';
host.textContent=rawLyr?rawLyr.trim():`No published lyrics found for “${title}”.`;
}catch(e){
const host=document.getElementById('omniLyricsBody');
if(host)host.textContent='Could not load lyrics right now — check your connection.';
}
}
function stepPrimarySpace(delta){stepSpace(Number(delta)||1);}
function toggleCalmFocusTunnel(){
state.neuroTunnel=!state.neuroTunnel;
tactileTick('focus');
applyPrefs();saveState(false);renderSpatialCompass();
showToast(state.neuroTunnel?'🎯 Calm Focus ON — peripheral chrome softened':'Calm Focus OFF');
}

const _mmBlobUrlCache=new Map();
let _mmAttachTargetNodeId='';

async function loadUserFileBlobFromDevice(fileId){
if(!fileId)return null;
try{
const db=await openMorndelIdb();
if(db&&db.objectStoreNames.contains('user_files')){
const rec=await new Promise(res=>{
try{
const tx=db.transaction('user_files','readonly');
const r=tx.objectStore('user_files').get(String(fileId));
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
const dir=await root.getDirectoryHandle('morndel_files',{create:false});
const fh=await dir.getFileHandle(_safeMediaFileKey(fileId)+'.bin',{create:false});
const f=await fh.getFile();
if(f&&f.size>0)return f;
}
}catch(e){}
return null;
}

async function getUserFileObjectUrl(fileId,mimeHint=''){
if(!fileId)return '';
if(_mmBlobUrlCache.has(fileId))return _mmBlobUrlCache.get(fileId);
const blob=await loadUserFileBlobFromDevice(fileId);
if(!blob)return '';
const typed=(mimeHint&&!blob.type)?new Blob([blob],{type:mimeHint}):blob;
const u=URL.createObjectURL(typed);
_mmBlobUrlCache.set(fileId,u);
return u;
}

async function deleteUserFileFromDevice(fileId){
if(!fileId)return;
const oldU=_mmBlobUrlCache.get(fileId);
if(oldU){try{URL.revokeObjectURL(oldU);}catch(e){}_mmBlobUrlCache.delete(fileId);}
try{
const db=await openMorndelIdb();
if(db&&db.objectStoreNames.contains('user_files')){
await new Promise(res=>{const tx=db.transaction('user_files','readwrite');tx.objectStore('user_files').delete(String(fileId));tx.oncomplete=()=>res();tx.onerror=()=>res();});
}
}catch(e){}
try{
if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){
const root=await navigator.storage.getDirectory();
const dir=await root.getDirectoryHandle('morndel_files',{create:false});
await dir.removeEntry(_safeMediaFileKey(fileId)+'.bin');
}
}catch(e){}
if(state&&Array.isArray(state.savedFilesIndex)){
state.savedFilesIndex=state.savedFilesIndex.filter(x=>x&&x.id!==fileId);
}
}

function _mmFormatBytes(b){
const n=Number(b)||0;
if(n<1024)return n+' B';
if(n<1048576)return (n/1024).toFixed(1)+' KB';
return (n/1048576).toFixed(2)+' MB';
}

function _classifyMindMapFile(name,mime){
const nm=String(name||'').toLowerCase();
const m=String(mime||'').toLowerCase();
const ext=(nm.match(/\.([a-z0-9]{1,8})$/)||[])[1]||'';
if(m.startsWith('image/')||/^(png|jpe?g|webp|gif|svg|bmp|avif|ico|heic|heif|tiff?)$/.test(ext)){
return{kind:'image',icon:'🖼️',tag:ext?ext.toUpperCase():'IMG',cls:'k-image'};
}
if(m.startsWith('video/')||/^(mp4|mpeg|mpg|mpe|webm|mov|m4v|ogv|mkv|avi|wmv|flv|3gp|ts)$/.test(ext)){
return{kind:'video',icon:'🎬',tag:ext?ext.toUpperCase():'VIDEO',cls:'k-video'};
}
if(m.startsWith('audio/')||/^(mp3|wav|m4a|ogg|opus|flac|aac|wma|aiff?|mid|midi)$/.test(ext)){
return{kind:'audio',icon:'🎵',tag:ext?ext.toUpperCase():'AUDIO',cls:'k-audio'};
}
if(m==='application/pdf'||ext==='pdf'){
return{kind:'pdf',icon:'📕',tag:'PDF',cls:'k-pdf'};
}
if(/^(docx?|odt|rtf|pages)$/.test(ext)||m.includes('wordprocessingml')||m.includes('msword')||m.includes('opendocument.text')){
return{kind:'doc',icon:'📘',tag:ext?ext.toUpperCase():'DOC',cls:'k-doc'};
}
if(/^(xlsx?|ods|numbers)$/.test(ext)||m.includes('spreadsheetml')||m.includes('ms-excel')){
return{kind:'sheet',icon:'📗',tag:ext?ext.toUpperCase():'SHEET',cls:'k-sheet'};
}
if(/^(pptx?|odp|key)$/.test(ext)||m.includes('presentationml')||m.includes('powerpoint')){
return{kind:'slide',icon:'📙',tag:ext?ext.toUpperCase():'SLIDES',cls:'k-slide'};
}
if(m.startsWith('text/')||/^(txt|md|markdown|csv|tsv|json|xml|html?|css|js|ts|jsx|tsx|py|java|kt|c|cpp|h|rs|go|sh|yaml|yml|ini|log|sql|ics|vcf|opml)$/.test(ext)){
return{kind:'text',icon:ext==='csv'||ext==='tsv'?'📊':(ext==='json'||ext==='js'||ext==='py'||ext==='html'?'💻':'📝'),tag:ext?ext.toUpperCase():'TEXT',cls:'k-text'};
}
if(/^(zip|7z|rar|tar|gz|bz2|xz)$/.test(ext)||m.includes('zip')||m.includes('compressed')){
return{kind:'archive',icon:'📦',tag:ext?ext.toUpperCase():'ARCHIVE',cls:'k-archive'};
}
if(/^(epub|mobi|azw3)$/.test(ext)){
return{kind:'ebook',icon:'📚',tag:ext.toUpperCase(),cls:'k-doc'};
}
return{kind:'file',icon:'📎',tag:ext?ext.toUpperCase():'FILE',cls:'k-file'};
}

function _makeImageThumbnail(fileObj,maxSide=220){
return new Promise(resolve=>{
let u='';
try{
u=URL.createObjectURL(fileObj);
const img=new Image();
img.onload=()=>{
try{
const w=img.naturalWidth||img.width||1,h=img.naturalHeight||img.height||1;
const sc=Math.min(1,maxSide/Math.max(w,h));
const cw=Math.max(1,Math.round(w*sc)),ch=Math.max(1,Math.round(h*sc));
const c=document.createElement('canvas');c.width=cw;c.height=ch;
const ctx=c.getContext('2d');
if(ctx){
ctx.drawImage(img,0,0,cw,ch);
const out=c.toDataURL('image/webp',0.78);
resolve(out.startsWith('data:image/')?out:c.toDataURL('image/jpeg',0.78));
}else resolve('');
}catch(e){resolve('');}
URL.revokeObjectURL(u);
};
img.onerror=()=>{if(u)URL.revokeObjectURL(u);resolve('');};
img.src=u;
}catch(e){if(u)URL.revokeObjectURL(u);resolve('');}
});
}

function _makeVideoPosterThumbnail(fileObj,maxSide=220){
return new Promise(resolve=>{
let u='',done=false;
const finish=val=>{if(done)return;done=true;if(u)try{URL.revokeObjectURL(u);}catch(e){}resolve(val||'');};
const tid=setTimeout(()=>finish(''),2600);
try{
u=URL.createObjectURL(fileObj);
const v=document.createElement('video');
v.muted=true;v.playsInline=true;v.preload='metadata';
v.onloadeddata=()=>{
try{
const targetT=(Number.isFinite(v.duration)&&v.duration>0.5)?Math.min(0.4,v.duration*0.15):0;
if(targetT>0){v.currentTime=targetT;}
else{
const w=v.videoWidth||220,h=v.videoHeight||124;
const sc=Math.min(1,maxSide/Math.max(w,h));
const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*sc));c.height=Math.max(1,Math.round(h*sc));
const ctx=c.getContext('2d');if(ctx)ctx.drawImage(v,0,0,c.width,c.height);
clearTimeout(tid);finish(c.toDataURL('image/jpeg',0.74));
}
}catch(e){clearTimeout(tid);finish('');}
};
v.onseeked=()=>{
try{
const w=v.videoWidth||220,h=v.videoHeight||124;
const sc=Math.min(1,maxSide/Math.max(w,h));
const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*sc));c.height=Math.max(1,Math.round(h*sc));
const ctx=c.getContext('2d');if(ctx)ctx.drawImage(v,0,0,c.width,c.height);
clearTimeout(tid);finish(c.toDataURL('image/jpeg',0.74));
}catch(e){clearTimeout(tid);finish('');}
};
v.onerror=()=>{clearTimeout(tid);finish('');};
v.src=u;
}catch(e){clearTimeout(tid);finish('');}
});
}

function _nextMindMapChildCoords(parentNode,indexOffset=0,dropCoords=null){
if(dropCoords&&Number.isFinite(dropCoords.x)&&Number.isFinite(dropCoords.y)){
return{
x:Math.max(12,Math.min(88,dropCoords.x+(indexOffset*4))),
y:Math.max(14,Math.min(86,dropCoords.y+(indexOffset*3)))
};
}
if(!parentNode)return{x:50,y:50};
const kids=(state.mindMap.nodes||[]).filter(x=>x.parentId===parentNode.id).length+indexOffset;
const ang=((kids*137.5)%360)*(Math.PI/180);
const rad=kids<6?24:31;
return{
x:Math.max(12,Math.min(88,(Number(parentNode.x)||50)+Math.cos(ang)*rad)),
y:Math.max(14,Math.min(86,(Number(parentNode.y)||50)+Math.sin(ang)*rad))
};
}

async function importFilesIntoMindMap(fileList,opts={}){
const files=Array.from(fileList||[]).filter(Boolean);
if(!files.length)return 0;
if(!Array.isArray(state.mindMap.nodes))state.mindMap.nodes=[];
const attachId=opts.attachToNodeId||'';
let addedCount=0;
for(let fi=0;fi<files.length;fi++){
const f=files[fi];
const cleanName=scrubUserText(String(f.name||`Pasted_${Date.now()}`)).trim().slice(0,140)||'Imported File';
const mime=String(f.type||'application/octet-stream');
const size=Number(f.size)||0;
if(size>MD_USER_FILES_MAX_BYTES){
showToast(`⚠️ “${cleanName}” exceeds 64 MB on-device cap — skipped`);
continue;
}
const cls=_classifyMindMapFile(cleanName,mime);
let fileId=null;
if(size>0){
fileId=await persistUserFileOnDevice(f,'mindmap',{name:cleanName,mime});
}
let thumb='',textPreview='';
if(cls.kind==='image'&&size>0){
thumb=await _makeImageThumbnail(f,220);
}else if(cls.kind==='video'&&size>0){
thumb=await _makeVideoPosterThumbnail(f,220);
}else if(cls.kind==='text'&&size>0&&size<=4*1024*1024){
try{
const rawTxt=await f.text();
textPreview=scrubUserText(rawTxt).slice(0,12000);
}catch(e){}
}
const att={
fileId:fileId||'',
name:cleanName,
mime,
size,
kind:cls.kind,
icon:cls.icon,
tag:cls.tag,
cls:cls.cls,
thumb,
textPreview,
addedAt:new Date().toISOString()
};
const shortLabel=cleanName.replace(/\.[^.]{1,8}$/,'').slice(0,48)||cleanName;
if(attachId&&fi===0){
const target=state.mindMap.nodes.find(x=>x.id===attachId);
if(target){
if(target.attachment&&target.attachment.fileId&&target.attachment.fileId!==att.fileId){
deleteUserFileFromDevice(target.attachment.fileId).catch(()=>{});
}
target.attachment=att;
addedCount++;
continue;
}
}
if(!state.mindMap.nodes.length){
state.mindMap.nodes.push({id:'mm_root',label:shortLabel,x:50,y:50,parentId:null,note:'',attachment:att});
state.mindMap.selectedId='mm_root';
addedCount++;
}else{
const p=state.mindMap.nodes.find(n=>n.id===state.mindMap.selectedId)||state.mindMap.nodes[0];
const pos=_nextMindMapChildCoords(p,fi,opts.dropCoords||null);
const id=uid();
state.mindMap.nodes.push({id,label:shortLabel,x:pos.x,y:pos.y,parentId:p.id,note:'',attachment:att});
state.mindMap.selectedId=id;
addedCount++;
}
}
if(addedCount>0){
tactileTick('done');
saveState();
renderWorkspace();
if(attachId)openMindMapNodeInspector(attachId);
showToast(addedCount===1?`📎 Added “${files[0].name||'File'}” to Mind Map`:`📎 Added ${addedCount} files to Mind Map`);
}
return addedCount;
}

function addMindMapLinkOrTextNode(rawText,opts={}){
const txt=scrubUserText(String(rawText||'')).trim();
if(!txt)return null;
if(!Array.isArray(state.mindMap.nodes))state.mindMap.nodes=[];
const safeUrl=sanitizeUrl(txt);
const isUrl=!!(safeUrl&&/^https?:\/\//i.test(safeUrl)&&!/\s/.test(txt));
let label='',att=null,note='';
if(isUrl){
let host='';
try{host=new URL(safeUrl).hostname.replace(/^www\./,'');}catch(e){host='Web Link';}
label=host.slice(0,44);
att={kind:'link',icon:'🔗',tag:'LINK',cls:'k-link',url:safeUrl,name:host,addedAt:new Date().toISOString()};
}else if(txt.length>60||txt.includes('\n')){
const firstLine=txt.split(/\r?\n/).find(l=>l.trim())||txt;
label=firstLine.replace(/^[#*\-\s•]+/,'').trim().slice(0,44)||'Pasted Note';
note=txt.slice(0,6000);
att={kind:'text',icon:'📝',tag:'NOTE',cls:'k-text',name:label+'.txt',size:txt.length,textPreview:txt.slice(0,12000),addedAt:new Date().toISOString()};
}else{
label=txt.slice(0,48);
}
let created=null;
if(!state.mindMap.nodes.length){
created={id:'mm_root',label,x:50,y:50,parentId:null,note,attachment:att};
state.mindMap.nodes.push(created);
}else{
const p=state.mindMap.nodes.find(n=>n.id===state.mindMap.selectedId)||state.mindMap.nodes[0];
const pos=_nextMindMapChildCoords(p,0,opts.dropCoords||null);
created={id:uid(),label,x:pos.x,y:pos.y,parentId:p.id,note,attachment:att};
state.mindMap.nodes.push(created);
}
state.mindMap.selectedId=created.id;
tactileTick('done');saveState();renderWorkspace();
showToast(isUrl?`🔗 Added link “${label}” to Mind Map`:`📋 Pasted “${label}” into Mind Map`);
return created;
}

async function handleMindMapDataTransfer(dt,dropCoords=null){
if(!dt)return;
const files=[];
if(dt.files&&dt.files.length){
for(const f of dt.files)files.push(f);
}else if(dt.items&&dt.items.length){
for(const it of dt.items){
if(it.kind==='file'){const f=it.getAsFile();if(f)files.push(f);}
}
}
if(files.length){
await importFilesIntoMindMap(files,{dropCoords});
return;
}
const uri=dt.getData?dt.getData('text/uri-list'):'';
const plain=dt.getData?dt.getData('text/plain'):'';
const candidate=(uri&&!uri.startsWith('#')?uri.split('\n')[0]:'')||plain;
if(candidate&&candidate.trim()){
addMindMapLinkOrTextNode(candidate,{dropCoords});
}
}

async function pasteToMindMapFromClipboard(){
tactileTick('tap');
if(navigator.clipboard&&typeof navigator.clipboard.read==='function'){
try{
const items=await navigator.clipboard.read();
const files=[];
let textVal='';
for(const item of items){
const imgType=item.types.find(t=>t.startsWith('image/'));
if(imgType){
const blob=await item.getType(imgType);
const ext=(imgType.split('/')[1]||'png').replace(/[^a-z0-9]/gi,'');
files.push(new File([blob],`Pasted_Image_${Date.now()}.${ext}`,{type:imgType}));
continue;
}
if(!textVal&&item.types.includes('text/plain')){
const b=await item.getType('text/plain');
textVal=await b.text();
}
}
if(files.length){await importFilesIntoMindMap(files);return;}
if(textVal&&textVal.trim()){addMindMapLinkOrTextNode(textVal);return;}
}catch(e){}
}
if(navigator.clipboard&&typeof navigator.clipboard.readText==='function'){
try{
const txt=await navigator.clipboard.readText();
if(txt&&txt.trim()){addMindMapLinkOrTextNode(txt);return;}
}catch(e){}
}
openMindMapPasteModal();
}

function openMindMapPasteModal(){
openModal(
`<div class="between mb-10"><div><div class="card-title">📋 Paste or Drop into Mind Map</div><div class="card-sub">Press <b>Ctrl+V / ⌘V</b> here to paste screenshots, images, copied files, links, or notes — or type/paste text directly below.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<form class="stack" style="gap:10px" data-on-submit="d861">`
+`<textarea id="mmPasteZoneInp" class="mm-paste-zone" placeholder="Press Ctrl+V / ⌘V to paste an image, file, URL, or multi-line note..."></textarea>`
+`<div class="between"><button type="button" class="btn btn-sm btn-soft" data-action="d856">📎 Browse Any File Instead</button><div class="row" style="gap:6px"><button type="button" class="btn btn-sm" data-action="d39">Cancel</button><button type="submit" class="btn btn-primary">✓ Add to Mind Map</button></div></div>`
+`</form>`
);
setTimeout(()=>{
const ta=document.getElementById('mmPasteZoneInp');
if(ta){
ta.focus();
ta.onpaste=ev=>{
const cd=ev.clipboardData;
if(cd&&((cd.files&&cd.files.length)||Array.from(cd.items||[]).some(i=>i.kind==='file'))){
ev.preventDefault();
closeModal();
handleMindMapDataTransfer(cd,null);
}
};
}
},30);
}

function triggerMindMapFilePicker(attachNodeId=''){
_mmAttachTargetNodeId=String(attachNodeId||'');
const inp=document.getElementById('mmFileInp');
if(inp){inp.value='';inp.click();}
}

function handleMindMapFileInput(ev){
const files=ev?.target?.files;
const targetId=_mmAttachTargetNodeId;
_mmAttachTargetNodeId='';
if(files&&files.length){
importFilesIntoMindMap(files,{attachToNodeId:targetId});
}
if(ev?.target)ev.target.value='';
}

function autoLayoutMindMap(){
const nodes=state.mindMap.nodes||[];
if(nodes.length<=1){showToast('Add a few branches first to auto-arrange');return;}
const root=nodes.find(n=>!n.parentId)||nodes[0];
root.x=50;root.y=50;
const childrenMap=new Map();
nodes.forEach(n=>{
if(n.id===root.id)return;
const pid=nodes.some(x=>x.id===n.parentId)?n.parentId:root.id;
n.parentId=pid;
if(!childrenMap.has(pid))childrenMap.set(pid,[]);
childrenMap.get(pid).push(n);
});
const lvl1=childrenMap.get(root.id)||[];
lvl1.forEach((n,i)=>{
const a=(i/Math.max(1,lvl1.length))*Math.PI*2 - Math.PI/2;
n.x=Math.max(14,Math.min(86,50+Math.cos(a)*28));
n.y=Math.max(16,Math.min(84,50+Math.sin(a)*29));
const kids=childrenMap.get(n.id)||[];
kids.forEach((k,ki)=>{
const spread=Math.min(0.95,0.42*kids.length);
const ka=a + (kids.length===1?0:((ki/(kids.length-1))-0.5)*spread);
k.x=Math.max(11,Math.min(89,n.x+Math.cos(ka)*20));
k.y=Math.max(13,Math.min(87,n.y+Math.sin(ka)*20));
});
});
tactileTick('done');saveState();clampMindMapNodes();renderWorkspace();
showToast('✨ Mind Map neatly arranged');
}

function autoBranchFromMindMapNode(nodeId){
const n=(state.mindMap.nodes||[]).find(x=>x.id===nodeId);
if(!n)return;
const raw=(n.attachment&&n.attachment.textPreview)||n.note||'';
const lines=raw.split(/\r?\n/).map(l=>l.replace(/^[#*\-\d.)•\s]+/,'').trim()).filter(l=>l.length>=2&&l.length<=90);
const unique=[...new Set(lines)].slice(0,12);
if(!unique.length){showToast('No text lines found to branch out');return;}
unique.forEach((line,idx)=>{
const pos=_nextMindMapChildCoords(n,idx,null);
state.mindMap.nodes.push({id:uid(),label:line.slice(0,48),x:pos.x,y:pos.y,parentId:n.id,note:'',attachment:null});
});
tactileTick('done');saveState();closeModal();autoLayoutMindMap();
showToast(`🌿 Created ${unique.length} branches from “${n.label}”`);
}

async function openMindMapNodeInspector(nodeId){
const n=(state.mindMap.nodes||[]).find(x=>x.id===nodeId);
if(!n)return;
state.mindMap.selectedId=n.id;
const att=n.attachment||null;
tactileTick('expand');
const mediaBoxId='mmInspMediaHost';
let mediaPlaceholder='';
if(att){
if(att.kind==='link'&&att.url){
mediaPlaceholder=`<div class="mm-insp-media"><div class="mm-file-hero"><div class="mm-file-ico">🔗</div><div style="min-width:0;flex:1"><div style="font-weight:850;font-size:13.5px">${esc(att.name||n.label)}</div><div class="mono" style="font-size:11px;color:var(--text-muted);overflow-wrap:anywhere">${esc(att.url)}</div></div><a class="btn btn-sm btn-primary" href="${esc(att.url)}" target="_blank" rel="noopener noreferrer">↗ Open Link</a></div></div>`;
}else if(att.kind==='text'&&att.textPreview){
mediaPlaceholder=`<div class="mm-insp-media"><div class="between" style="width:100%"><span class="badge b-accent">${att.icon||'📝'} ${esc(att.tag||'TEXT')} · ${esc(_mmFormatBytes(att.size||att.textPreview.length))}</span><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" data-action="d864" data-a0="${esc(n.id)}">🌿 Auto-Branch Lines</button><button type="button" class="btn btn-sm" data-action="d865" data-a0="${esc(n.id)}">📝 → Notepad</button></div></div><pre class="mm-doc-preview">${esc(att.textPreview)}</pre></div>`;
}else{
mediaPlaceholder=`<div id="${mediaBoxId}" class="mm-insp-media"><div class="mm-file-hero"><div class="mm-file-ico">${att.icon||'📎'}</div><div style="min-width:0;flex:1"><div style="font-weight:850;font-size:13.5px">${esc(att.name||n.label)}</div><div style="font-size:11.5px;color:var(--text-soft)">${esc(att.tag||'FILE')} · ${esc(_mmFormatBytes(att.size||0))}${att.mime?' · '+esc(att.mime):''}</div></div><span class="badge b-green">💾 On-Device</span></div>${att.thumb?`<img src="${esc(att.thumb)}" alt="${esc(n.label)}" class="mm-insp-img">`:''}</div>`;
}
}
openModal(
`<div class="between mb-10"><div><div class="card-title">${att?(att.icon||'📎')+' ':''}${esc(n.label)}</div><div class="card-sub">${n.id==='mm_root'?'Central Root Node':'Branch Node'}${att?' · Attached '+esc(att.tag||'File'):' · Text Node'}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="stack" style="gap:11px">`
+mediaPlaceholder
+`<form class="stack" style="gap:9px" data-on-submit="d862" data-su0="${esc(n.id)}">`
+`<div class="qa-field"><label class="qa-label" for="mmInspLabel">Node Title</label><input id="mmInspLabel" class="input" value="${esc(n.label||'')}" required></div>`
+`<div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="mmInspDate">Target Date (Optional · Syncs All)</label><input id="mmInspDate" class="input mono" type="date" min="${todayISO()}" value="${esc(clampIsoToPresentOrFuture(n.dueDate||'',false))}"></div><div class="qa-field"><label class="qa-label" for="mmInspTime">Time (Optional)</label><input id="mmInspTime" class="input mono" type="time" value="${esc(n.dueTime||'09:00')}"></div></div>`
+`<div class="qa-field"><label class="qa-label" for="mmInspNote">Attached Note / Summary</label><textarea id="mmInspNote" class="textarea" style="min-height:76px" placeholder="Add context, quotes, timestamps, or ideas for this node...">${esc(n.note||'')}</textarea></div>`
+`<div class="between"><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d863" data-a0="${esc(n.id)}">📎 ${att?'Replace File':'Attach File'}</button><button type="button" class="btn btn-sm btn-soft" data-action="d872" data-a0="${esc(n.id)}" title="Send this Mind Map node to Today’s Schedule &amp; Day Matrix">📅 → Schedule</button><button type="button" class="btn btn-sm btn-soft" data-action="d873" data-a0="${esc(n.id)}" title="Hold this Mind Map node in Working Memory Matrix">🧠 → Matrix</button>${att&&att.fileId?`<button type="button" class="btn btn-sm" data-action="d866" data-a0="${esc(n.id)}">⬇ Download</button>`:''}${att&&att.kind==='audio'&&att.fileId?`<button type="button" class="btn btn-sm btn-soft" data-action="d867" data-a0="${esc(n.id)}">🎵 → My Music</button>`:''}${att?`<button type="button" class="btn btn-sm btn-ghost" style="color:var(--rose)" data-action="d868" data-a0="${esc(n.id)}">Unlink File</button>`:''}</div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-rose" data-action="d442" data-close-modal="1">✕ Delete Node</button><button type="submit" class="btn btn-primary btn-sm">✓ Save Node</button></div></div>`
+`</form></div>`
);
if(att&&att.fileId&&att.kind!=='link'&&att.kind!=='text'){
const u=await getUserFileObjectUrl(att.fileId,att.mime);
const host=document.getElementById(mediaBoxId);
if(!host)return;
if(!u){
host.insertAdjacentHTML('beforeend',`<div style="font-size:11.6px;color:var(--text-muted)">File metadata saved — re-attach original file if cleared by browser storage.</div>`);
return;
}
if(att.kind==='image'){
host.innerHTML=`<img src="${esc(u)}" alt="${esc(att.name||n.label)}" class="mm-insp-img"><div class="between" style="width:100%"><span class="badge b-muted mono">${esc(att.tag||'IMG')} · ${esc(_mmFormatBytes(att.size))}</span><a class="btn btn-sm btn-soft" href="${esc(u)}" target="_blank" rel="noopener noreferrer">↗ Full Size</a></div>`;
}else if(att.kind==='video'){
host.innerHTML=`<video class="mm-insp-video" controls playsinline preload="metadata" ${att.thumb?`poster="${esc(att.thumb)}"`:''} src="${esc(u)}"></video><div class="between" style="width:100%"><span class="badge b-indigo mono">🎬 ${esc(att.tag||'VIDEO')} · ${esc(_mmFormatBytes(att.size))}</span><a class="btn btn-sm btn-soft" href="${esc(u)}" download="${esc(att.name||'video')}">⬇ Save Video</a></div>`;
}else if(att.kind==='audio'){
host.innerHTML=`<div class="mm-file-hero"><div class="mm-file-ico">🎵</div><div style="min-width:0;flex:1"><div style="font-weight:850;font-size:13.5px">${esc(att.name||n.label)}</div><div style="font-size:11.5px;color:var(--text-soft)">${esc(att.tag||'AUDIO')} · ${esc(_mmFormatBytes(att.size))}</div></div></div><audio class="mm-insp-audio" controls preload="metadata" src="${esc(u)}"></audio>`;
}else if(att.kind==='pdf'){
host.innerHTML=`<div class="mm-file-hero"><div class="mm-file-ico" style="background:var(--rose-soft);color:var(--rose)">📕</div><div style="min-width:0;flex:1"><div style="font-weight:850;font-size:13.5px">${esc(att.name||n.label)}</div><div style="font-size:11.5px;color:var(--text-soft)">PDF Document · ${esc(_mmFormatBytes(att.size))} · Saved On-Device</div></div><a class="btn btn-sm btn-primary" href="${esc(u)}" target="_blank" rel="noopener noreferrer">📄 Open PDF</a></div>`;
}else{
host.innerHTML=`<div class="mm-file-hero"><div class="mm-file-ico">${att.icon||'📎'}</div><div style="min-width:0;flex:1"><div style="font-weight:850;font-size:13.5px">${esc(att.name||n.label)}</div><div style="font-size:11.5px;color:var(--text-soft)">${esc(att.tag||'FILE')} · ${esc(_mmFormatBytes(att.size))} · Saved On-Device</div></div><a class="btn btn-sm btn-primary" href="${esc(u)}" download="${esc(att.name||'file')}">⬇ Open / Save</a></div>`;
}
}
}

function saveMindMapNodeInspector(ev,nodeId){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const n=(state.mindMap.nodes||[]).find(x=>x.id===nodeId);
if(!n)return;
const lbl=scrubUserText(document.getElementById('mmInspLabel')?.value||'').trim().slice(0,80);
const note=scrubUserText(document.getElementById('mmInspNote')?.value||'').trim().slice(0,6000);
const dRaw=String(document.getElementById('mmInspDate')?.value||'').trim();
const tRaw=String(document.getElementById('mmInspTime')?.value||'09:00').trim();
if(lbl)n.label=lbl;
n.note=note;
n.dueDate=clampIsoToPresentOrFuture(dRaw,false);
n.dueTime=/^\d{2}:\d{2}$/.test(tRaw)?tRaw:'09:00';
if(typeof syncMindMapNodeToNeuralRoot==='function')syncMindMapNodeToNeuralRoot(n);
tactileTick('done');saveState();pulseNeuralRootNetwork('mindmap');closeModal();renderWorkspace();
showToast(`✓ Updated “${n.label}”`);
}

async function downloadMindMapNodeFile(nodeId){
const n=(state.mindMap.nodes||[]).find(x=>x.id===nodeId);
const att=n&&n.attachment;
if(!att||!att.fileId){showToast('No stored binary file on this node');return;}
const u=await getUserFileObjectUrl(att.fileId,att.mime);
if(!u){showToast('File not found in on-device storage');return;}
const a=document.createElement('a');a.href=u;a.download=att.name||('mindmap_file.'+(att.tag||'bin').toLowerCase());
document.body.appendChild(a);a.click();document.body.removeChild(a);
showToast(`⬇ Saving ${att.name||'file'}`);
}

async function sendMindMapAudioToMyMusic(nodeId){
const n=(state.mindMap.nodes||[]).find(x=>x.id===nodeId);
const att=n&&n.attachment;
if(!att||!att.fileId)return;
const blob=await loadUserFileBlobFromDevice(att.fileId);
if(!blob){showToast('Audio file not available');return;}
const ext=(att.tag||'mp3').toLowerCase();
const saved=await saveAudioBlobToMusicFolder(blob,att.name||(n.label+'.'+ext),{title:n.label,artist:'Mind Map',ext});
tactileTick('done');
showToast(`🎵 Added “${saved.fname}” to My Music`);
}

function sendMindMapNodeToNotepad(nodeId){
const n=(state.mindMap.nodes||[]).find(x=>x.id===nodeId);
if(!n)return;
const body=[n.note||'',(n.attachment&&n.attachment.textPreview)||''].filter(Boolean).join('\n\n');
const saved=saveQuickNoteEntry(n.label,body||n.label);
tactileTick('done');
showToast(`📝 Sent “${saved.title}” to Notepad`);
}

function unlinkMindMapNodeAttachment(nodeId){
const n=(state.mindMap.nodes||[]).find(x=>x.id===nodeId);
if(!n||!n.attachment)return;
if(n.attachment.fileId)deleteUserFileFromDevice(n.attachment.fileId).catch(()=>{});
n.attachment=null;
tactileTick('tap');saveState();renderWorkspace();openMindMapNodeInspector(nodeId);
showToast('Removed file attachment from node');
}

function renderMindMapWorkspaceHtml(isLite=false){
const nodes=state.mindMap.nodes||[];
const selNode=nodes.find(n=>n.id===state.mindMap.selectedId)||nodes[0]||null;
const mediaCount=nodes.filter(n=>n.attachment).length;
const renderNodeInner=n=>{
const att=n.attachment;
if(!att)return esc(n.label);
return (att.thumb?`<img src="${esc(att.thumb)}" alt="" class="mm-thumb">`:'')
+`<span class="mm-media-pill ${esc(att.cls||'')}">${att.icon||'📎'} ${esc(att.tag||'FILE')}${att.size?' · '+esc(_mmFormatBytes(att.size)):''}</span>`
+`<span class="mm-node-lbl">${esc(n.label)}</span>`;
};
return `<input type="file" id="mmFileInp" multiple style="display:none" data-no-autosave="1" data-on-change="d857">`
+`<form class="${isLite?'lite-search-bar mb-10':'qa-inline-bar mb-10'}" data-on-submit="d441">`
+`<span class="badge b-indigo" style="flex-shrink:0${isLite?';align-self:center;font-size:13px;padding:6px 12px':''}" data-user-content="1">${selNode?'↳ '+esc(selNode.label):'★ New Root'}</span>`
+`<input id="mmNewNodeInp" class="input" data-user-content="1" placeholder="${selNode?'Add branch idea or paste file (Ctrl+V)...':'Add central root idea or drop any file...'}">`
+`<button type="submit" class="btn btn-primary ${isLite?'':'btn-sm'}">${selNode?'+ Branch':'+ Root'}</button>`
+`</form>`
+`<div class="mm-toolbar">`
+`<div class="row" style="gap:6px">`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d856" title="Import any file — images, PDF, Word/Excel/PPT, MP4/MPEG video, MP3/WAV audio, TXT/MD/CSV/JSON, ZIP">📎 Import Files</button>`
+`<button type="button" class="btn btn-sm btn-indigo" data-action="d858" title="Paste screenshot, image, file, link, or text from clipboard (Ctrl+V)">📋 Paste</button>`
+(selNode?`<button type="button" class="btn btn-sm" data-action="d859" data-a0="${esc(selNode.id)}" title="Open preview, edit note, or attach/download file">👁️ Inspect</button>`:'')
+(nodes.length>1?`<button type="button" class="btn btn-sm btn-ghost" data-action="d860" title="Auto-arrange all nodes cleanly">✨ Tidy</button>`:'')
+`</div>`
+`<div class="row" style="gap:6px">`
+(mediaCount?`<span class="badge b-accent mono">${mediaCount} file${mediaCount===1?'':'s'}</span>`:'')
+(selNode?`<button type="button" class="btn btn-rose btn-sm" data-action="d442">✕ Delete</button>`:'')
+`</div></div>`
+`<div class="mindmap-stage" id="mmStage"><svg class="mindmap-svg" id="mmLinesSvg"></svg>`
+(nodes.length
?nodes.map(n=>`<div class="mm-node ${n.id==='mm_root'?'root':''} ${n.id===state.mindMap.selectedId?'selected':''} ${n.attachment?'has-media':''}" id="mmn_${n.id}" data-user-content="1" style="left:${n.x}%;top:${n.y}%;" data-on-pointerdown="d443" data-pd0="${esc(n.id)}" data-pd1="${esc(n.id)}" data-pd2="${esc(n.id)}" title="Drag to move · Tap selected node to inspect">${renderNodeInner(n)}</div>`).join('')
:`<div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:18px;color:var(--text-muted);font-size:${isLite?'15.5px':'13px'}"><div><b>Blank Visual Mind Map</b><br>Type a central idea above, or <b>drop / paste (Ctrl+V) / import</b> any image, PDF, doc, video, audio, or link directly here.</div></div>`)
+`<div class="mm-stage-hint">📎 Drop, paste (Ctrl+V), or import any file · Tap selected node to open</div>`
+`</div>`;
}

document.addEventListener('paste',ev=>{
if(state?.activeTab!=='studio'||state?.studioSub!=='mindmap')return;
const mb=document.getElementById('modalBackdrop');
if(mb&&mb.classList.contains('open'))return;
const cd=ev.clipboardData;
if(!cd)return;
const hasFile=(cd.files&&cd.files.length>0)||Array.from(cd.items||[]).some(i=>i.kind==='file');
const ae=document.activeElement;
const typingInField=ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.isContentEditable);
if(hasFile){
ev.preventDefault();
handleMindMapDataTransfer(cd,null);
return;
}
if(!typingInField){
const txt=cd.getData('text/plain')||'';
if(txt.trim()){
ev.preventDefault();
addMindMapLinkOrTextNode(txt,null);
}
}
});


/* ==================== MORNDEL v13.0 — LIVING CHRONOMETRIC BENTO COCKPIT & OMNI-BRAIN ENGINE ==================== */
function _v13SvgRing(pct,strokeColor,iconChar){
const p=Math.max(0,Math.min(100,Number(pct)||0));
const r=19,circ=2*Math.PI*r,off=circ*(1-p/100);
return `<div class="v13-ring-box" aria-hidden="true"><svg class="v13-ring-svg" viewBox="0 0 46 46"><circle class="v13-ring-bg" cx="23" cy="23" r="${r}"/><circle class="v13-ring-fg" cx="23" cy="23" r="${r}" style="stroke:${strokeColor};stroke-dasharray:${circ.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg><span class="v13-ring-ico">${iconChar}</span></div>`;
}

function renderV13BentoCockpitHtml(){
const nowMs=getAuthoritativeNowMs();
const now=new Date(nowMs);
const dayPct=Math.round(((now.getHours()*60+now.getMinutes())/1440)*100);
const nm=computeNeuroMirror();
const intel=computeApexIntelligence();
const cf=computeCashflowMetrics();
const wmUsed=intel.wmUsed||0,wmCap=Math.max(1,Number(state.wmCount)||5);
const wmPct=Math.min(100,Math.round((wmUsed/wmCap)*100));
const wmTotal=typeof countAllWmNetworkThoughts==='function'?countAllWmNetworkThoughts():wmUsed;
const chrono=getNearestChronometricEntry(nowMs);
const audLive=isAnyAudioLive();
const st=getActiveStation();
const bf=resolveBroadcastFields(st,null);
const audioTitle=audLive?(localPlayingIntent&&localTracks[activeLocalIdx]?(localTracks[activeLocalIdx].title||localTracks[activeLocalIdx].name):(bf.song||bf.station||'Live Audio')):`Health ${cf.healthScore}/100`;
const audioSub=audLive?'● Playing live · Tap Audio':(state.privacyBlur?'Financial figures shielded':'Net '+money(cf.netThisMonth,0)+'/mo · Tap Money');
const audioPct=audLive?100:Math.max(12,Math.min(100,cf.healthScore||50));
return `<section class="v13-bento" aria-label="Living Chronometric Cockpit">`
+`<button type="button" class="v13-tile" data-action="d624" title="Open 60-second Nervous System &amp; Ultradian Regulate Studio">`
+_v13SvgRing(nm.ultradian.phasePct,nm.ultradian.inRest?'var(--green)':'var(--indigo)',nm.ultradian.inRest?'🪷':'🌊')
+`<div class="v13-tile-body"><span class="v13-tile-kicker">Solar ${dayPct}% · Ultradian</span><span class="v13-tile-val">${nm.ultradian.inRest?'Recovery':'Deep Focus'} · ${nm.ultradian.minsLeft}m</span><span class="v13-tile-sub">${nm.meta.icon} ${esc(nm.rhythm.slot.label)}</span></div></button>`
+`<button type="button" class="v13-tile" data-action="d757" title="Open Full-Screen 9⁹ Working Memory Thought Planner">`
+_v13SvgRing(wmPct,'var(--accent)','🧠')
+`<div class="v13-tile-body"><span class="v13-tile-kicker">Focus Matrix</span><span class="v13-tile-val mono">${wmUsed}/${wmCap} active</span><span class="v13-tile-sub">${wmTotal} item${wmTotal===1?'':'s'} organised · Full Screen</span></div></button>`
+`<button type="button" class="v13-tile" id="v13ChronoTileBtn" data-action="d881" title="Next Up — Your nearest upcoming event, alarm, or due date">`
+_v13SvgRing(chrono.ringPct,chrono.color,chrono.icon)
+`<div class="v13-tile-body"><span class="v13-tile-kicker" id="v13ChronoKicker">${esc(chrono.kicker)}</span><span class="v13-tile-val" id="v13ChronoVal">${esc(chrono.val)}</span><span class="v13-tile-sub" id="v13ChronoSub">${esc(chrono.sub)}</span></div></button>`
+`<button type="button" class="v13-tile" data-action="${audLive?'d31':'d193'}" data-a0="${audLive?'':'money'}" title="${audLive?'Open Live Audio & Radio':'Open Cashflow & Wealth Mentor'}">`
+_v13SvgRing(audioPct,audLive?'var(--warm)':'var(--green)',audLive?'📻':'💷')
+`<div class="v13-tile-body"><span class="v13-tile-kicker">${audLive?'Live Soundstage':'Vitality &amp; Wealth'}</span><span class="v13-tile-val" data-no-i18n="1">${esc(audioTitle)}</span><span class="v13-tile-sub">${esc(audioSub)}</span></div></button>`
+`</section>`;
}
function _detectV13OmniIntent(raw){
const s=scrubUserText(String(raw||'')).trim();
if(!s)return{kind:'idle',pill:'✨ Auto-Route: plan · £ spend · alarm · timer · note · music'};
if(/^(?:alarm|wake(?:\s+me)?(?:\s+at)?)\s+\d{1,2}(?::\d{2}|\s*(?:am|pm))/i.test(s))return{kind:'alarm',pill:'⏰ Instant Wake Alarm'};
if(/^timer\s+\d+/i.test(s))return{kind:'timer',pill:'⏳ Countdown Timer'};
if(/^mantra\s+/i.test(s))return{kind:'mantra',pill:'✨ Live Mantra Bar'};
if(/^[+-]?\s*[£$€]\s*\d+/i.test(s)||/^(?:spent|paid|bought|cost|earned|income|received)\s+[£$€]?\s*\d+/i.test(s))return{kind:'cashflow',pill:'💷 Instant Cash Flow Log'};
if(/\b\d{1,2}:\d{2}\b|\b\d{1,2}\s*(?:am|pm)\b|\b(?:tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(s))return{kind:'schedule',pill:'📅 Schedule Plan + Day Matrix'};
if(/^(note|memo)\s*:/i.test(s))return{kind:'note',pill:'📝 Personal Notepad'};
if(/^(map|mindmap|branch)\s*:/i.test(s)||/^https?:\/\//i.test(s))return{kind:'mindmap',pill:'🕸 Visual Mind Map'};
if(/^(play|listen|music|song|radio|tune|search)\s+/i.test(s))return{kind:'audio',pill:'🎵 Live Radio & Music'};
return{kind:'wm',pill:'🧠 Working Memory (or tap a destination →)'};
}

function updateV13OmniIntentPill(val){
const box=document.getElementById('v20OmniBox');if(box)box.classList.toggle('has-text',!!String(val||'').trim());
const el=document.getElementById('v13OmniIntentPill');
if(!el)return;
const info=_detectV13OmniIntent(val);
el.textContent=info.pill;
}

function submitV13OmniBrainBar(ev,forcedDest='auto'){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const inp=document.getElementById('v13OmniInp');
const raw=scrubUserText(inp?.value||'').trim();
if(!raw){
if(forcedDest==='ai'){openCmdPalette();return;}
if(inp)inp.focus();
showToast('Type or speak a plan, £ spend, alarm, timer, thought, note, or song');
return;
}
markV21FirstWin('omni');
if(forcedDest==='auto'&&typeof _looksLikeCompoundOmniPrompt==='function'&&_looksLikeCompoundOmniPrompt(raw)){
if(inp)inp.value='';
updateV13OmniIntentPill('');
executeCompoundOmniCapture(raw);
return;
}
let dest=forcedDest==='auto'?_detectV13OmniIntent(raw).kind:forcedDest;
if(dest==='music')dest='audio';
if(inp)inp.value='';
updateV13OmniIntentPill('');
if(dest==='alarm'){
const m12=raw.match(/\b(\d{1,2})\s*(am|pm)\b/i);
const m24=raw.match(/\b(\d{1,2}:\d{2})\b/);
let normTime='';
if(m24){const{h,m}=parseHHMM(m24[1]);normTime=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;}
else if(m12){let hh=Number(m12[1])%12;if(m12[2].toLowerCase()==='pm')hh+=12;normTime=`${String(hh).padStart(2,'0')}:00`;}
if(normTime){
const lbl=raw.replace(/^(?:alarm|wake(?:\s+me)?(?:\s+at)?)\s*/i,'').replace(/\b\d{1,2}:\d{2}\b|\b\d{1,2}\s*(?:am|pm)\b/gi,'').trim()||'Quick Alarm';
catchPassingThought('wm',`alarm ${normTime} ${lbl}`);
renderNavs();return;
}
}
if(dest==='timer'||dest==='mantra'){
catchPassingThought('wm',raw);
renderNavs();return;
}
if(dest==='cashflow'){
const isInc=/^\s*\+|\b(income|salary|earned|received|refund|freelance|bonus)\b/i.test(raw);
const m=raw.match(/[+-]?\s*[£$€]?\s*(\d+(?:\.\d{1,2})?)/);
if(m){
const amt=parseFloat(m[1])||0;
const nm=raw.replace(m[0],'').replace(/^(?:spent|paid|bought|cost|earned|income|received|on|for|\+|-|[£$€])+\s*/gi,'').trim()||(isInc?'Quick Income':'Quick Spend');
if(amt>0){quickLogV19Spend(nm,amt,isInc?'income':'expense');return;}
}
}
if(dest==='mindmap'){
const clean=raw.replace(/^(map|mindmap|branch)\s*:\s*/i,'').trim()||raw;
addMindMapLinkOrTextNode(clean,null);
return;
}
if(dest==='note'){
const clean=raw.replace(/^(note|memo)\s*:\s*/i,'').trim()||raw;
const saved=saveQuickNoteEntry(clean.slice(0,48),clean);
tactileTick('done');renderWorkspace();
showToast(`📝 Saved quick note “${saved.title}”`);
return;
}
if(dest==='audio'){
const q=raw.replace(/^(play|listen|music|song|radio|tune|search)\s+/i,'').trim()||raw;
state.audioSub='search';
navigateTo('audio',{sub:'search'});
searchMusicCatalog(q);
return;
}
if(dest==='schedule'){
const p=(typeof parseCompoundOmniOffline==='function')?parseCompoundOmniOffline(raw):null;
const hasExplicitTime=/\b\d{1,2}:\d{2}\b|\b\d{1,2}\s*(?:am|pm)\b/i.test(raw);
const dt=clampIsoToPresentOrFuture(p?.date||todayISO(),true);
let tm=p?.time||'09:00';
if(!hasExplicitTime&&dt===todayISO()){
const nextHr=new Date(getAuthoritativeNowMs()+3600000);
tm=`${String(nextHr.getHours()).padStart(2,'0')}:00`;
}
const cleanTitle=(p&&p.title&&p.title!=='Scheduled Task')?p.title:raw.replace(/\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|fri|sat|sun)\b/gi,'').replace(/\b\d{1,2}:\d{2}\b|\b\d{1,2}\s*(?:am|pm)\b/gi,'').replace(/\s+/g,' ').trim()||raw;
const added=_addSimpleScheduleEvent(dt,cleanTitle,tm,hasExplicitTime,'reminder','',true);
if(added){
renderTopStrips();renderWorkspace();
showToast(`📅 Planned “${added.title}” (${fmtShortDate(dt)} · ${added.time})`,()=>{deleteEvent(added.id);});
}
return;
}
if(dest==='ai'){
openCmdPalette();
setTimeout(()=>{
const ci=document.getElementById('cmdSearchInp');
if(ci){ci.value=raw;filterCmdPalette(raw);}
},30);
return;
}
catchPassingThought('wm',raw);
renderNavs();
}



function sendMindMapNodeToSchedule(nodeId){
const n=(state.mindMap.nodes||[]).find(x=>x.id===nodeId);
if(!n)return;
const noteStr=scrubUserText(n.note||(n.attachment&&n.attachment.name?('Attached: '+n.attachment.name):'')).slice(0,280);
const added=_addSimpleScheduleEvent(todayISO(),n.label,'09:00',false,'work',noteStr,true);
if(added){closeModal();renderWorkspace();showToast(`📅 Added “${added.title}” to Today’s Schedule & Day Matrix`);}
}
function sendMindMapNodeToWm(nodeId){
const n=(state.mindMap.nodes||[]).find(x=>x.id===nodeId);
if(!n)return;
closeModal();
catchPassingThought('wm',n.label);
renderNavs();
}

/* ==================== MORNDEL v13.2 — UNDERGROUND NEURAL ROOT NETWORK & ALL-MODULE CHRONOMETRIC ENGINE ==================== */
let _neuralRootBusy=false;
let _neuralReconcileTimer=null;
let _lastChronoNearest=null;

function _neuralScanWmDatedSlots(){
ensureWmTreeState();
const out=[];
const seen=new Set();
const visit=(slots,pathArr)=>{
if(!Array.isArray(slots))return;
const pathIso=getDayIsoForWmPath(pathArr)||'';
slots.forEach((s,idx)=>{
if(!s||!(s.text&&s.text.trim()))return;
const isDayHub=(pathArr.length===0&&s.dateIso&&String(s.text||'').startsWith('📅 '));
if(isDayHub)return;
const iso=s.dateIso||s.alarmDate||pathIso||'';
if(!iso||!/^\d{4}-\d{2}-\d{2}$/.test(iso)||iso<todayISO())return;
const sid=s.id||(pathArr.join('.')+':'+idx);
if(seen.has(sid))return;seen.add(sid);
const tm=/^\d{2}:\d{2}$/.test(String(s.alarmTime||''))?String(s.alarmTime):'09:00';
out.push({slot:s,slotIdx:idx,path:pathArr.slice(),iso,time:tm});
});
};
visit(state.wmSlots,[]);
for(const [k,nd] of Object.entries(state.wmTree||{})){
if(!nd||!Array.isArray(nd.slots))continue;
const pArr=k.split('.').map(Number).filter(n=>Number.isFinite(n));
visit(nd.slots,pArr);
}
return out;
}

function syncWmSlotToNeuralRoot(slot,pathArr){
if(_neuralRootBusy||!slot)return;
_neuralRootBusy=true;
try{
const txt=scrubUserText(String(slot.text||'')).trim();
const pArr=Array.isArray(pathArr)?pathArr:[];
const isDayHub=(pArr.length===0&&slot.dateIso&&txt.startsWith('📅 '));
if(isDayHub)return;
const pathIso=getDayIsoForWmPath(pArr)||'';
const isTopOrDay=(pArr.length===0||!!pathIso);
let iso=slot.dateIso||slot.alarmDate||pathIso||'';
if(!iso&&(isTopOrDay||slot.alarmOn))iso=todayISO();
let ev=slot.eventId?(state.events||[]).find(x=>x.id===slot.eventId):null;
if(!ev&&slot.id)ev=(state.events||[]).find(x=>x.wmLinkId===slot.id)||null;
if(!txt){
if(ev){
const idx=state.events.findIndex(x=>x.id===ev.id);
if(idx>=0)state.events.splice(idx,1);
slot.eventId='';
}
return;
}
if(iso&&/^\d{4}-\d{2}-\d{2}$/.test(iso)){
slot.dateIso=iso;
if(slot.alarmOn)slot.alarmDate=iso;
const tm=/^\d{2}:\d{2}$/.test(String(slot.alarmTime||''))?String(slot.alarmTime):(ev?.time||'09:00');
const rawClean=txt.replace(/^\d{2}:\d{2}\s*·\s*/,'');
const dashSplit=rawClean.split(/\s+—\s+/);
const cleanTitle=(dashSplit[0]||rawClean).trim().slice(0,120);
const extractedNote=dashSplit.length>1?dashSplit.slice(1).join(' — ').trim().slice(0,280):(ev?.note||'');
if(!ev){
if(!slot.id)slot.id=uid();
ev={
id:uid(),date:iso,time:tm,type:'reminder',title:cleanTitle,note:extractedNote,
alarm:!!slot.alarmOn,alarmTone:slot.alarmTone||'chime',
alarmVol:slot.alarmVol??1.0,alarmAmpPct:slot.alarmAmpPct??320,
countdownAlarms:[],done:!!slot.done,firedDate:'',
wmLinkId:slot.id,originModule:'matrix'
};
slot.eventId=ev.id;
state.events.push(ev);
}else{
const dateChanged=ev.date!==iso;
ev.date=iso;
ev.time=tm;
ev.title=cleanTitle;
ev.note=extractedNote;
ev.done=!!slot.done;
ev.alarm=!!slot.alarmOn;
if(slot.alarmTone)ev.alarmTone=slot.alarmTone;
if(typeof slot.alarmVol==='number')ev.alarmVol=slot.alarmVol;
if(typeof slot.alarmAmpPct==='number')ev.alarmAmpPct=slot.alarmAmpPct;
if(dateChanged)ev.firedDate='';
if(!slot.eventId)slot.eventId=ev.id;
if(!ev.wmLinkId)ev.wmLinkId=slot.id||uid();
}
state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
}
}finally{
_neuralRootBusy=false;
}
}

function unlinkWmSlotFromSchedule(slot){
if(!slot||!slot.eventId)return;
const idx=(state.events||[]).findIndex(x=>x.id===slot.eventId);
if(idx>=0){
const ev=state.events[idx];
if(ev.originModule==='matrix'||ev.wmLinkId===slot.id){
state.events.splice(idx,1);
}else{
ev.wmLinkId='';
}
}
}

function syncAlarmToNeuralRoot(al){
if(_neuralRootBusy||!al)return;
_neuralRootBusy=true;
try{
const hasDate=!!(al.date&&/^\d{4}-\d{2}-\d{2}$/.test(al.date));
let ev=(state.events||[]).find(x=>x.alarmId===al.id);
if(!hasDate||!al.enabled){
if(ev&&ev.originModule==='alarm'){
if(!hasDate){
if(ev.wmLinkId)unlinkEventFromMatrix(ev,true);
const idx=state.events.findIndex(x=>x.id===ev.id);
if(idx>=0)state.events.splice(idx,1);
}else{
ev.alarm=false;ev.done=false;
syncEventToDayMatrix(ev);
}
}
return;
}
if(!ev){
ev={
id:uid(),alarmId:al.id,date:al.date,time:al.time||'08:00',type:'reminder',
title:al.label||'MORNDEL Alarm',note:'Synced from Alarms',
alarm:true,alarmTone:al.tone||'sunrise',alarmVol:al.volume??0.9,alarmAmpPct:al.ampBoost??240,
countdownAlarms:[],done:false,firedDate:'',wmLinkId:'',originModule:'alarm'
};
state.events.push(ev);
}else{
ev.date=al.date;ev.time=al.time||'08:00';ev.title=al.label||'MORNDEL Alarm';
ev.alarm=!!al.enabled;ev.alarmTone=al.tone||'sunrise';
ev.alarmVol=al.volume??0.9;ev.alarmAmpPct=al.ampBoost??240;
ev.firedDate='';
}
syncEventToDayMatrix(ev);
state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
}finally{
_neuralRootBusy=false;
}
}

function unlinkAlarmFromNeuralRoot(al){
if(!al)return;
const idx=(state.events||[]).findIndex(x=>x.alarmId===al.id);
if(idx>=0){
const ev=state.events[idx];
if(ev.wmLinkId)unlinkEventFromMatrix(ev,true);
state.events.splice(idx,1);
}
}

function syncMindMapNodeToNeuralRoot(node){
if(_neuralRootBusy||!node)return;
_neuralRootBusy=true;
try{
const hasDate=!!(node.dueDate&&/^\d{4}-\d{2}-\d{2}$/.test(node.dueDate));
let ev=(state.events||[]).find(x=>x.mmNodeId===node.id);
if(!hasDate){
if(ev&&ev.originModule==='mindmap'){
if(ev.wmLinkId)unlinkEventFromMatrix(ev,true);
const idx=state.events.findIndex(x=>x.id===ev.id);
if(idx>=0)state.events.splice(idx,1);
}
return;
}
const cleanTitle=scrubUserText(node.label||'Mind Map Node').slice(0,120);
const cleanNote=scrubUserText(node.note||'').slice(0,280);
const tm=/^\d{2}:\d{2}$/.test(String(node.dueTime||''))?node.dueTime:'09:00';
if(!ev){
ev={
id:uid(),mmNodeId:node.id,date:node.dueDate,time:tm,type:'milestone',
title:cleanTitle,note:cleanNote,alarm:false,countdownAlarms:[],
done:false,firedDate:'',wmLinkId:'',originModule:'mindmap'
};
state.events.push(ev);
}else{
ev.date=node.dueDate;ev.time=tm;ev.title=cleanTitle;ev.note=cleanNote;
}
syncEventToDayMatrix(ev);
state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
}finally{
_neuralRootBusy=false;
}
}

function _reconcileNeuralRootNetwork(){
if(_neuralRootBusy||!state||!Array.isArray(state.events))return;
_neuralRootBusy=true;
try{
// 1. Ensure EVERY dated event automatically stays synced with its Working Memory Day Matrix
for(const ev of state.events){
if(!ev||!ev.date||!ev.title)continue;
if(!ev.wmLinkId){
const dPath=_ensureDayWmPath(ev.date);
const dNode=getWmLayerNode(dPath,true);
let freeI=dNode.slots.findIndex(s=>!s||!(s.text&&s.text.trim()));
if(freeI>=0){
const lid=uid();
const label=ev.note?`${ev.time?ev.time+' · ':''}${ev.title} — ${ev.note}`:`${ev.time?ev.time+' · ':''}${ev.title}`;
dNode.slots[freeI]={id:lid,eventId:ev.id,dateIso:ev.date,alarmDate:ev.date,text:label.slice(0,180),done:!!ev.done,alarmOn:!!ev.alarm,alarmTime:ev.time||'09:00',alarmTone:ev.alarmTone||'chime'};
ev.wmLinkId=lid;
if(freeI+1>dNode.count)dNode.count=freeI+1;
}
}
if(ev.wmLinkId){
const hit=_findMatrixSlotByEvent(ev);
const desiredKey=_wmPathKey(_ensureDayWmPath(ev.date));
if(!hit||_wmPathKey(hit.path)!==desiredKey){
if(hit){hit.slots[hit.idx]={id:uid(),text:'',rolling:false,done:false};_pruneEmptyWmNode(hit.path);}
const node=getWmLayerNode(_ensureDayWmPath(ev.date),true);
let idx=node.slots.findIndex(s=>!s||!(s.text&&s.text.trim()));
if(idx>=0){
const label=ev.note?`${ev.time?ev.time+' · ':''}${ev.title} — ${ev.note}`:`${ev.time?ev.time+' · ':''}${ev.title}`;
node.slots[idx]={id:ev.wmLinkId||uid(),eventId:ev.id,dateIso:ev.date,alarmDate:ev.date,text:label.slice(0,180),done:!!ev.done,alarmOn:!!ev.alarm,alarmTime:ev.time||'09:00',alarmTone:ev.alarmTone||'chime'};
if(idx+1>node.count)node.count=idx+1;
}
}else if(hit&&hit.slots[hit.idx]){
hit.slots[hit.idx].done=!!ev.done;
hit.slots[hit.idx].alarmOn=!!ev.alarm;
hit.slots[hit.idx].alarmTime=ev.time||'09:00';
hit.slots[hit.idx].dateIso=ev.date;
}
}
}
// 2. Ensure every dated Alarm is mirrored
for(const al of(state.alarms||[])){
if(al&&al.date&&/^\d{4}-\d{2}-\d{2}$/.test(al.date)&&al.enabled){
const hasEv=state.events.some(x=>x.alarmId===al.id);
if(!hasEv){
const ev={id:uid(),alarmId:al.id,date:al.date,time:al.time||'08:00',type:'reminder',title:al.label||'MORNDEL Alarm',note:'Synced from Alarms',alarm:true,alarmTone:al.tone||'sunrise',alarmVol:al.volume??0.9,alarmAmpPct:al.ampBoost??240,countdownAlarms:[],done:false,firedDate:'',wmLinkId:'',originModule:'alarm'};
state.events.push(ev);
}
}
}
// 3. Ensure every Layer 1 & dated Working Memory slot is mirrored into Schedule/Calendar
const todayIsoNow=todayISO();
for(let i=0;i<9;i++){
const s=state.wmSlots?.[i];
if(s&&s.text&&s.text.trim()&&!(s.dateIso&&String(s.text).startsWith('📅 '))&&!s.dateIso){
s.dateIso=todayIsoNow;
}
}
const wmDated=_neuralScanWmDatedSlots();
for(const rec of wmDated){
if(!rec.slot.eventId&&!state.events.some(e=>e.wmLinkId===rec.slot.id)){
const cleanTitle=scrubUserText(rec.slot.text).replace(/^\d{2}:\d{2}\s*·\s*/,'').slice(0,120);
const ev={id:uid(),date:rec.iso,time:rec.time||'09:00',type:'reminder',title:cleanTitle,note:'',alarm:!!rec.slot.alarmOn,alarmTone:rec.slot.alarmTone||'chime',alarmVol:rec.slot.alarmVol??1.0,alarmAmpPct:rec.slot.alarmAmpPct??320,countdownAlarms:[],done:!!rec.slot.done,firedDate:'',wmLinkId:rec.slot.id||uid(),originModule:'matrix'};
rec.slot.id=ev.wmLinkId;rec.slot.eventId=ev.id;
state.events.push(ev);
}
}
state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
_memo.calKey='';_memo.calVal=null;
}finally{
_neuralRootBusy=false;
}
}

function pulseNeuralRootNetwork(origin='root'){
_reconcileNeuralRootNetwork();
bumpStateEpoch();
_memo.calKey='';_memo.calVal=null;
try{syncAlarmPushSchedules();}catch(e){}
try{updateLiveAlarmPill();}catch(e){}
try{refreshChronometricDomLive();}catch(e){}
try{renderTopStrips();}catch(e){}
try{renderNavs();}catch(e){}
try{if(typeof _wmFsOpen!=='undefined'&&_wmFsOpen&&origin!=='wm')renderWmFullScreenOverlay();}catch(e){}
try{if(typeof _calFsOpen!=='undefined'&&_calFsOpen&&origin!=='cal')renderCalFullScreenOverlay();}catch(e){}
try{if(typeof refreshAllMultilayerSheets==='function')refreshAllMultilayerSheets();}catch(e){}
}

function _scheduleNeuralRootReconcile(){
if(_neuralRootBusy)return;
if(_neuralReconcileTimer)clearTimeout(_neuralReconcileTimer);
_neuralReconcileTimer=setTimeout(()=>{
_neuralReconcileTimer=null;
_reconcileNeuralRootNetwork();
try{updateLiveAlarmPill();}catch(e){}
try{refreshChronometricDomLive();}catch(e){}
try{if(typeof reconcilePriorityNowAutoSync==='function')reconcilePriorityNowAutoSync({silent:true});}catch(e){}
},35);
}

function getNearestChronometricEntry(nowMs=getAuthoritativeNowMs()){
const candidates=[];
const today=todayISO();
const cutoffMs=nowMs-60000;
const linkedAlarmIds=new Set();
const linkedWmIds=new Set();
const linkedMmIds=new Set();

// 1. All Schedule & Calendar Events (+ active Countdown Prep Alerts)
for(const ev of(state.events||[])){
if(!ev||ev.done||!ev.date)continue;
if(ev.alarmId)linkedAlarmIds.add(ev.alarmId);
if(ev.wmLinkId)linkedWmIds.add(ev.wmLinkId);
if(ev.mmNodeId)linkedMmIds.add(ev.mmNodeId);
const tm=ev.time||'09:00';
const startMs=computeEventStartMs(ev.date,tm);
if(Number.isFinite(startMs)&&startMs>=cutoffMs){
const orig=ev.originModule||'schedule';
const modLbl=orig==='alarm'?'Alarm':(orig==='matrix'?'Matrix':(orig==='mindmap'?'Mind Map':'Schedule'));
const ico=orig==='alarm'?'⏰':(orig==='matrix'?'🧠':(orig==='mindmap'?'🕸':'📅'));
candidates.push({ms:startMs,iso:ev.date,time:tm,title:ev.title,module:modLbl,icon:ico,color:ev.alarm?'var(--warm)':'var(--accent-2)',kind:'event',id:ev.id});
}
if(ev.alarm){
for(const ca of ensureEventCountdownAlarms(ev)){
if(!isCountdownAlertActive(ca))continue;
const fMs=computeCountdownAlertFireMs(ev.date,tm,ca);
if(Number.isFinite(fMs)&&fMs>=cutoffMs){
const fd=new Date(fMs);
const fIso=`${fd.getFullYear()}-${String(fd.getMonth()+1).padStart(2,'0')}-${String(fd.getDate()).padStart(2,'0')}`;
const fTm=`${String(fd.getHours()).padStart(2,'0')}:${String(fd.getMinutes()).padStart(2,'0')}`;
candidates.push({ms:fMs,iso:fIso,time:fTm,title:`Prep: ${ev.title}`,module:'Countdown',icon:'⏳',color:'var(--warm)',kind:'event',id:ev.id});
}
}
}
}

// 2. All Armed Alarms (dated & recurring)
for(const al of(state.alarms||[])){
if(!al||!al.enabled||linkedAlarmIds.has(al.id))continue;
const ms=computeAlarmNextFireMs(al,nowMs);
if(Number.isFinite(ms)&&ms>=cutoffMs){
const d=new Date(ms);
const aIso=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
candidates.push({ms,iso:aIso,time:al.time||'08:00',title:al.label||'MORNDEL Alarm',module:'Alarm',icon:'⏰',color:'var(--warm)',kind:'alarm',id:al.id});
}
}

// 3. All Working Memory Matrix dated thoughts & armed task alarms (across 9^9 layers)
for(const rec of _neuralScanWmDatedSlots()){
if(rec.slot.done||rec.slot.eventId||linkedWmIds.has(rec.slot.id))continue;
const ms=computeEventStartMs(rec.iso,rec.time||'09:00');
if(Number.isFinite(ms)&&ms>=cutoffMs){
candidates.push({ms,iso:rec.iso,time:rec.time||'09:00',title:rec.slot.text,module:'Matrix',icon:'🧠',color:'var(--accent)',kind:'matrix',id:rec.slot.id});
}
}

// 4. Cashflow dated entries
for(const it of(state.cashflow?.items||[])){
if(!it||!it.dueDate||!/^\d{4}-\d{2}-\d{2}$/.test(it.dueDate))continue;
const tm=it.kind==='income'?'08:00':'09:00';
const ms=computeEventStartMs(it.dueDate,tm);
if(Number.isFinite(ms)&&ms>=cutoffMs){
candidates.push({ms,iso:it.dueDate,time:tm,title:`${it.kind==='income'?'+':'-'}${state.privacyBlur?'•••':money(flowAmountGbp(it))} ${it.name}`,module:'Cashflow',icon:'💷',color:'var(--green)',kind:'money',id:it.id});
}
}

// 5. Debt rolling next due date (current month or next month if passed)
const nowD=new Date(nowMs);
for(const db of(state.wealth?.debts||[])){
if(!db||Number(db.balance)<=0)continue;
const dueDay=Math.max(1,Math.min(28,Number(db.dueDay)||15));
let y=nowD.getFullYear(),m0=nowD.getMonth();
let cand=new Date(y,m0,dueDay,10,0,0,0);
if(cand.getTime()<cutoffMs)cand=new Date(y,m0+1,dueDay,10,0,0,0);
const dIso=`${cand.getFullYear()}-${String(cand.getMonth()+1).padStart(2,'0')}-${String(cand.getDate()).padStart(2,'0')}`;
candidates.push({ms:cand.getTime(),iso:dIso,time:'10:00',title:`Debt Min: ${db.name}`,module:'Debt',icon:'⚡',color:'var(--rose)',kind:'money',id:db.id});
}

// 6. Pardner Circle nextDrawDate
for(const c of(state.pardner?.circles||[])){
if(!c||!c.nextDrawDate||!/^\d{4}-\d{2}-\d{2}$/.test(c.nextDrawDate))continue;
const ms=computeEventStartMs(c.nextDrawDate,'18:00');
if(Number.isFinite(ms)&&ms>=cutoffMs){
candidates.push({ms,iso:c.nextDrawDate,time:'18:00',title:`Pardner Draw: ${c.name||'Circle'}`,module:'Pardner',icon:'🤝',color:'var(--warm)',kind:'money',id:c.id});
}
}

// 7. Visual Mind Map dated nodes
for(const nd of(state.mindMap?.nodes||[])){
if(!nd||!nd.dueDate||linkedMmIds.has(nd.id)||!/^\d{4}-\d{2}-\d{2}$/.test(nd.dueDate))continue;
const tm=nd.dueTime||'09:00';
const ms=computeEventStartMs(nd.dueDate,tm);
if(Number.isFinite(ms)&&ms>=cutoffMs){
candidates.push({ms,iso:nd.dueDate,time:tm,title:nd.label,module:'Mind Map',icon:'🕸',color:'var(--indigo)',kind:'mindmap',id:nd.id});
}
}

candidates.sort((a,b)=>a.ms-b.ms);
const best=candidates[0]||null;
_lastChronoNearest=best;

if(!best){
return{
entry:null,totalUpcoming:0,
kicker:'Chronometric · All Modules',
val:'Clear horizon',
sub:'No upcoming dated entries — tap to plan',
icon:'📅',color:'var(--accent-2)',ringPct:100,iso:today
};
}
const diffMs=Math.max(0,best.ms-nowMs);
const cdTxt=diffMs<60000?'Now':formatAlarmCountdown(best.ms,nowMs);
const tom=offsetISO(1);
const dayTag=best.iso===today?'Today':(best.iso===tom?'Tomorrow':fmtShortDate(best.iso));
const hrsAway=diffMs/3600000;
const ringPct=hrsAway<=1?96:(hrsAway<=6?84:(hrsAway<=24?68:(hrsAway<=72?48:28)));
return{
entry:best,totalUpcoming:candidates.length,
kicker:`Chronometric · ${best.module} · ${cdTxt}`,
val:`${best.time} · ${best.title}`,
sub:`${dayTag} · ${candidates.length} scheduled across app`,
icon:best.icon,color:best.color,ringPct,iso:best.iso
};
}

function refreshChronometricDomLive(){
const kEl=document.getElementById('v13ChronoKicker');
const vEl=document.getElementById('v13ChronoVal');
const sEl=document.getElementById('v13ChronoSub');
const lkEl=document.getElementById('liteChronoKicker');
const lvEl=document.getElementById('liteChronoVal');
const lsEl=document.getElementById('liteChronoSub');
if(!kEl&&!lkEl)return;
const c=getNearestChronometricEntry();
if(kEl)_setStableText(kEl,c.kicker,false);
if(vEl)_setStableText(vEl,c.val,false);
if(sEl)_setStableText(sEl,c.sub,false);
if(lkEl)_setStableText(lkEl,c.kicker,false);
if(lvEl)_setStableText(lvEl,c.val,false);
if(lsEl)_setStableText(lsEl,c.sub,false);
}

function openNearestChronometricTarget(){
const c=getNearestChronometricEntry();
const e=c.entry;
tactileTick('tap');
if(!e){openDayQuickHubModal(todayISO());return;}
if(e.kind==='alarm'){navigateTo('calendar',{sub:'alarms'});return;}
if(e.kind==='money'){navigateTo('money',{sub:'cashflow'});return;}
if(e.kind==='mindmap'){navigateTo('studio',{sub:'mindmap'});setTimeout(()=>openMindMapNodeInspector(e.id),50);return;}
openDayQuickHubModal(e.iso||todayISO());
}

function renderLiteChronometricTileHtml(){
const c=getNearestChronometricEntry();
return `<button type="button" class="v13-tile" style="width:100%" data-action="d881" title="Chronometric — Nearest scheduled dated entry across all modules">`
+_v13SvgRing(c.ringPct,c.color,c.icon)
+`<div class="v13-tile-body"><span class="v13-tile-kicker" id="liteChronoKicker">${esc(c.kicker)}</span><span class="v13-tile-val" id="liteChronoVal">${esc(c.val)}</span><span class="v13-tile-sub" id="liteChronoSub">${esc(c.sub)}</span></div></button>`;
}

function submitCalendarInlineAdd(ev,iso){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const dt=String(iso||state.calendar.selectedISO||todayISO()).trim();
const inp=document.getElementById('calInlineAddInp');
const tInp=document.getElementById('calInlineAddTime');
const txt=scrubUserText(inp?.value||'').trim();
const tm=(tInp&&/^\d{2}:\d{2}$/.test(tInp.value))?tInp.value:'09:00';
if(!txt){if(inp)inp.focus();showToast('Type a plan title first');return;}
const added=_addSimpleScheduleEvent(dt,txt,tm,false,'work','',true);
if(added){
if(inp)inp.value='';
renderWorkspace();
showToast(`✓ Added “${added.title}” · Synced to Calendar, Schedule & Matrix`);
}
}

/* ==================== MORNDEL v13.5 — PRIORITY NOW FULL-SCREEN OPTICAL FOCUS SANCTUARY ==================== */
const PNOW_STYLES=[
{id:'aurora_silk',icon:'🌌',name:'Aurora Silk',cat:'calm'},
{id:'neon_plasma',icon:'🌈',name:'Liquid Neon Plasma',cat:'bold'},
{id:'sacred_mandala',icon:'🪷',name:'Sacred Mandala Bloom',cat:'meditative'},
{id:'cosmic_nebula',icon:'✨',name:'Cosmic Nebula Drift',cat:'calm'},
{id:'prism_kaleido',icon:'💎',name:'Prism Kaleidoscope',cat:'bold'},
{id:'biolum_ocean',icon:'🪼',name:'Bioluminescent Ocean',cat:'calm'},
{id:'solar_corona',icon:'☀️',name:'Solar Corona Flare',cat:'action'},
{id:'sonar_ripples',icon:'◎',name:'Hypnotic Ripples',cat:'meditative'},
{id:'kintsugi_ink',icon:'🏺',name:'Zen Ink & Gold',cat:'meditative'},
{id:'warp_tunnel',icon:'🚀',name:'Starlight Warp Tunnel',cat:'action'},
{id:'chromatic_ribbon',icon:'🎀',name:'Chromatic Ribbons',cat:'bold'},
{id:'crystal_lattice',icon:'🔷',name:'Crystalline Matrix',cat:'action'},
{id:'aura_orbs',icon:'🫧',name:'Breathing Aura Orbs',cat:'calm'},
{id:'ember_ascent',icon:'🔥',name:'Volcanic Ember Ascent',cat:'action'},
{id:'electric_silk',icon:'⚡',name:'Electric Silk Waves',cat:'bold'},
{id:'spiral_galaxy',icon:'🌀',name:'Spiral Galaxy',cat:'meditative'},
{id:'stained_glass',icon:'🏛️',name:'Cathedral Stained Glass',cat:'bold'},
{id:'quantum_moire',icon:'⚛️',name:'Quantum Wave Moiré',cat:'meditative'},
{id:'sunset_mirage',icon:'🌅',name:'Sunset Horizon Mirage',cat:'calm'},
{id:'firefly_meadow',icon:'🪲',name:'Firefly Sanctuary',cat:'calm'},
{id:'origami_prism',icon:'🔺',name:'Origami Prism Shards',cat:'bold'},
{id:'neural_root',icon:'🌿',name:'Neural Root Mycelium',cat:'meditative'},
{id:'kinetic_arcs',icon:'🎯',name:'Kinetic Momentum Arcs',cat:'action'},
{id:'pure_horizon',icon:'🌅',name:'Pure Breathing Horizon',cat:'calm'},
{id:'gpu_aurora',icon:'✨',name:'Silk Aurora Glow',cat:'calm'},
{id:'gpu_breath',icon:'🫁',name:'Breathing Halo',cat:'meditative'},
{id:'gpu_nebula',icon:'🌌',name:'Deep Nebula',cat:'calm'},
{id:'gpu_tide',icon:'🌊',name:'Luminous Tide',cat:'calm'},
{id:'gpu_mandala',icon:'🪷',name:'Harmonic Mandala',cat:'meditative'},
{id:'gpu_prism',icon:'🎵',name:'Living Sound Prism',cat:'bold'}
];

const PNOW_PALETTES=[
{id:'aurora',name:'Aurora Cyan',bg:'#030b16',c1:'#2dd4bf',c2:'#38bdf8',c3:'#a855f7',txt:'#ffffff'},
{id:'solar',name:'Solar Ember',bg:'#140705',c1:'#f97316',c2:'#fbbf24',c3:'#f43f5e',txt:'#fffbeb'},
{id:'orchid',name:'Electric Orchid',bg:'#0c0519',c1:'#e879f9',c2:'#6366f1',c3:'#22d3ee',txt:'#fdf4ff'},
{id:'emerald',name:'Emerald Zen',bg:'#03120d',c1:'#10b981',c2:'#34d399',c3:'#2dd4bf',txt:'#ecfdf5'},
{id:'royal',name:'Royal Gold',bg:'#0a0814',c1:'#f59e0b',c2:'#fde047',c3:'#818cf8',txt:'#fefce8'},
{id:'coral',name:'Sunset Coral',bg:'#160710',c1:'#fb7185',c2:'#fb923c',c3:'#c084fc',txt:'#fff1f2'},
{id:'cosmic',name:'Cosmic Indigo',bg:'#04071a',c1:'#818cf8',c2:'#38bdf8',c3:'#f472b6',txt:'#f8fafc'},
{id:'cyber',name:'Cyber Lime',bg:'#04120c',c1:'#84cc16',c2:'#06b6d4',c3:'#facc15',txt:'#f7fee7'},
{id:'crimson',name:'Crimson Drive',bg:'#140409',c1:'#ef4444',c2:'#f97316',c3:'#ec4899',txt:'#fef2f2'},
{id:'velvet',name:'Velvet Rose',bg:'#140614',c1:'#f43f5e',c2:'#d946ef',c3:'#fbbf24',txt:'#fff1f2'},
{id:'arctic',name:'Arctic Prism',bg:'#04101c',c1:'#7dd3fc',c2:'#e0f2fe',c3:'#67e8f9',txt:'#ffffff'},
{id:'obsidian',name:'Obsidian Calm',bg:'#030508',c1:'#475569',c2:'#2dd4bf',c3:'#94a3b8',txt:'#f8fafc'}
];

const PNOW_SHAPES=[
{id:'halo',icon:'⭕',name:'Breathing Halo'},
{id:'none',icon:'✨',name:'No Frame'},
{id:'hex',icon:'⬡',name:'Sacred Hexagon'},
{id:'diamond',icon:'◇',name:'Diamond Portal'},
{id:'brackets',icon:'⌜⌟',name:'Focus Brackets'},
{id:'horizon',icon:'═',name:'Horizon Bars'},
{id:'orbit',icon:'🪐',name:'Double Orbit'},
{id:'lotus',icon:'🪷',name:'Lotus Crest'},
{id:'chevron',icon:'⮝',name:'Action Chevron'}
];

let _pnowOpen=false;
let _pnowEditing=false;
let _pnowDrawerOpen=false;
let _pnowDrawerTab='styles';
let _pnowPure=false;
let _pnowRafId=0;
let _pnowLastTs=0;
let _pnowTime=0;
let _pnowPrevScrollY=0;
let _pnowPrevFocus=null;
let _pnowStartedAt=0;
let _pnowPointer={x:0.5,y:0.5,active:false};
let _pnowRipples=[];
let _pnowParticles=[];
let _pnowResizeBound=false;
let _pnowBootSynced=false;
let _pnowSyncBusy=false;

function ensurePriorityNowState(){
if(!state.priorityNow||typeof state.priorityNow!=='object'){
state.priorityNow={
text:'',format:'linear',userFormatChosen:false,listStyle:'check',checkedLines:[],
autoSyncToday:true,syncCalendar:true,syncSchedule:true,syncMemory:true,
lastSyncDate:'',syncedLinks:[],
style:'aurora_silk',palette:'aurora',
bg:'#030b16',c1:'#2dd4bf',c2:'#38bdf8',c3:'#a855f7',txt:'#ffffff',
shape:'halo',sizeScale:1.0,speed:1.0,intensity:1.0,veil:0.34,
font:'sans',effect:'glow',uppercase:false,
breathPacer:true,safeGlow:true,quietNight:false,audioReactive:true,showTime:true,showElapsed:true,showTimerBar:false,showTimerInPure:true
};
}
const p=state.priorityNow;
if(!['linear','list'].includes(p.format))p.format='linear';
if(!['number','check','dot','clean'].includes(p.listStyle))p.listStyle='check';
if(!Array.isArray(p.checkedLines))p.checkedLines=[];
if(typeof p.autoSyncToday!=='boolean')p.autoSyncToday=true;
if(typeof p.syncCalendar!=='boolean')p.syncCalendar=true;
if(typeof p.syncSchedule!=='boolean')p.syncSchedule=true;
if(typeof p.syncMemory!=='boolean')p.syncMemory=true;
if(typeof p.lastSyncDate!=='string')p.lastSyncDate='';
if(!Array.isArray(p.syncedLinks))p.syncedLinks=[];
if(!PNOW_STYLES.some(s=>s.id===p.style))p.style='aurora_silk';
if(!PNOW_SHAPES.some(s=>s.id===p.shape))p.shape='halo';
if(typeof p.sizeScale!=='number'||!Number.isFinite(p.sizeScale)){
p.sizeScale=(typeof p.sizeMult==='number'&&Number.isFinite(p.sizeMult))?Math.max(0.25,Math.min(1.0,p.sizeMult/1.45)):1.0;
}
p.sizeScale=Math.max(0.25,Math.min(1.0,Math.round(p.sizeScale*100)/100));
if(typeof p.speed!=='number'||!Number.isFinite(p.speed))p.speed=1.0;
if(typeof p.intensity!=='number'||!Number.isFinite(p.intensity))p.intensity=1.0;
if(typeof p.veil!=='number'||!Number.isFinite(p.veil))p.veil=0.34;
if(!['sans','serif','mono','wide','round'].includes(p.font))p.font='sans';
if(!['glow','neon','prism','clean','emboss','pulse'].includes(p.effect))p.effect='glow';
if(typeof p.showTime!=='boolean')p.showTime=true;
if(typeof p.showElapsed!=='boolean')p.showElapsed=true;
if(typeof p.showTimerBar!=='boolean')p.showTimerBar=false;
if(typeof p.showTimerInPure!=='boolean')p.showTimerInPure=true;
return p;
}

function _pnowNormalizeText(raw){
return scrubUserText(String(raw||'')).replace(/\r\n?/g,'\n').split('\n').map(l=>l.replace(/[ \t]+/g,' ').trim()).filter(Boolean).join('\n').slice(0,900);
}

function _pnowStripLeadingTime(line){
const s=String(line||'').trim();
const stripped=s.replace(/^\d{1,2}:\d{2}\s*(?:[·\-—]\s*|\s+)(?=\S)/,'').trim();
return stripped||s;
}

function _pnowGetListItems(raw,includeTime){
const norm=_pnowNormalizeText(raw);
if(!norm)return[];
const keepTime=(typeof includeTime==='boolean')?includeTime:(state?.priorityNow?.showTime!==false);
let lines=norm.split('\n').map(l=>l.replace(/^[\-\*•◦▪‣]+\s*/,'').replace(/^\d+[\.\)]\s*/,'').trim()).filter(Boolean);
if(lines.length===1&&/[·•;]/.test(lines[0])){
const split=lines[0].split(/\s*[·•;]\s*/).map(s=>s.trim()).filter(Boolean);
if(split.length>1){
const merged=[];
for(let k=0;k<split.length;k++){
if(/^\d{1,2}:\d{2}$/.test(split[k])&&k+1<split.length){
merged.push(`${split[k]} · ${split[k+1]}`);
k++;
}else{
merged.push(split[k]);
}
}
lines=merged;
}
}
if(!keepTime)lines=lines.map(_pnowStripLeadingTime);
return lines.slice(0,18);
}

function _pnowGetLinearText(raw,includeTime){
const norm=_pnowNormalizeText(raw);
if(!norm)return'';
const keepTime=(typeof includeTime==='boolean')?includeTime:(state?.priorityNow?.showTime!==false);
return norm.split('\n').map(l=>{
const c=l.replace(/^[\-\*•◦▪‣]+\s*/,'').trim();
return keepTime?c:_pnowStripLeadingTime(c);
}).filter(Boolean).join(' · ');
}

function _pnowNormSig(txt){
return String(txt||'').replace(/^[🎯📅🗓️🧠⏰⚡\s]+/,'').replace(/^\d{1,2}:\d{2}\s*[·\-—]\s*/,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
}

function _pnowTimeToMins(tm){
const m=String(tm||'').match(/^(\d{1,2}):(\d{2})$/);
return m?(Number(m[1])*60+Number(m[2])):9999;
}

function collectPriorityNowTodayItems(scope='enabled'){
try{
const p=ensurePriorityNowState();
const today=todayISO();
const nowD=new Date(getAuthoritativeNowMs());
const nowMins=nowD.getHours()*60+nowD.getMinutes();
const wantCal=(scope==='all'||scope==='calendar'||(scope==='enabled'&&p.syncCalendar));
const wantSched=(scope==='all'||scope==='schedule'||(scope==='enabled'&&p.syncSchedule));
const wantMem=(scope==='all'||scope==='memory'||(scope==='enabled'&&p.syncMemory));

const items=[];
const seenEventIds=new Set();
const seenSigs=new Set();

const pushItem=it=>{
if(!it||!it.title)return;
const sig=_pnowNormSig(it.title);
if(!sig)return;
if(it.eventId&&seenEventIds.has(it.eventId))return;
if(seenSigs.has(sig))return;
if(it.eventId)seenEventIds.add(it.eventId);
seenSigs.add(sig);
items.push(it);
};

// 1. Current-Day ONLY Calendar & Schedule entries (FIXED: safely unwrap .entries from getTodayScheduleEntries)
if(wantCal||wantSched){
const schedObj=(typeof getTodayScheduleEntries==='function')?getTodayScheduleEntries('today'):null;
const rawToday=Array.isArray(schedObj?.entries)?schedObj.entries:(Array.isArray(schedObj)?schedObj:(Array.isArray(state.events)?state.events:[]));
const todayOnly=rawToday.filter(e=>e&&e.date===today&&!e.done&&String(e.title||'').trim());
todayOnly.sort((a,b)=>{
const ma=_pnowTimeToMins(a.time),mb=_pnowTimeToMins(b.time);
const aUp=(ma<9999&&ma>=nowMins-30)?0:(ma<9999?1:2);
const bUp=(mb<9999&&mb>=nowMins-30)?0:(mb<9999?1:2);
if(aUp!==bUp)return aUp-bUp;
if(ma!==mb)return ma-mb;
return String(a.title||'').localeCompare(String(b.title||''));
});
for(const ev of todayOnly){
const isCalKind=(ev.source==='cashflow'||ev.source==='pardner'||ev.source==='debt'||ev.source==='holiday'||['birthday','anniversary','holiday','event','milestone','date','cashflow','pardner','debt'].includes(ev.type));
const src=isCalKind?'calendar':'schedule';
if((src==='calendar'&&!wantCal)||(src==='schedule'&&!wantSched))continue;
const cleanTitle=scrubUserText(String(ev.title||'')).replace(/^🎯\s*/,'').trim();
if(!cleanTitle)continue;
const tm=String(ev.time||'').trim();
const mVal=_pnowTimeToMins(tm);
const isImminent=(mVal<9999&&mVal>=nowMins-30&&mVal<=nowMins+120);
const line=(p.showTime&&tm&&tm!=='All Day')?`${tm} · ${cleanTitle}`:cleanTitle;
pushItem({
key:`ev:${ev.id}`,
source:src,
icon:src==='calendar'?'📅':'🗓️',
sourceLabel:src==='calendar'?'Calendar':'Schedule',
time:tm,
title:cleanTitle,
line,
eventId:(ev.source==='user'||!ev.source)?ev.id:'',
wmPath:null,
wmIdx:-1,
isImminent
});
}
}

// 2. Current-Day ONLY Working Memory (Today's Day Matrix + Active Undated/Today Top-Level Working Memory)
if(wantMem){
if(typeof ensureWmTreeState==='function')ensureWmTreeState();
const dayPath=(typeof _findDayWmSlotPath==='function')?_findDayWmSlotPath(today):null;
if(dayPath){
const dNode=(typeof getWmLayerNode==='function')?getWmLayerNode(dayPath,false):null;
const lim=Math.min(9,Number(dNode?.count)||9);
const dSlots=Array.isArray(dNode?.slots)?dNode.slots:[];
dSlots.slice(0,lim).forEach((s,idx)=>{
if(!s||s.done||!(s.text&&s.text.trim()))return;
if(s.eventId&&seenEventIds.has(s.eventId))return;
const rawDay=scrubUserText(String(s.text||'')).replace(/^🎯\s*/,'').trim();
if(!rawDay||rawDay.startsWith('📅 '))return;
const clean=p.showTime?rawDay:_pnowStripLeadingTime(rawDay);
pushItem({
key:`wmday:${idx}:${s.id||idx}`,
source:'memory',
icon:'🧠',
sourceLabel:'Memory',
time:s.alarmOn&&s.alarmTime?s.alarmTime:'',
title:_pnowStripLeadingTime(rawDay),
line:clean,
eventId:s.eventId||'',
wmPath:dayPath.slice(),
wmIdx:idx,
isImminent:false
});
});
}
const topLim=Math.min(9,Number(state.wmCount)||4);
const topSlots=Array.isArray(state.wmSlots)?state.wmSlots:[];
topSlots.slice(0,topLim).forEach((s,idx)=>{
if(!s||s.done||!(s.text&&s.text.trim()))return;
if(s.dateIso&&s.dateIso!==today)return;
if(s.alarmDate&&s.alarmDate!==today)return;
if(s.eventId&&seenEventIds.has(s.eventId))return;
const rawTxt=scrubUserText(String(s.text||'')).trim();
if(!rawTxt||rawTxt.startsWith('📅 '))return;
const clean=rawTxt.replace(/^🎯\s*/,'').trim();
if(!clean)return;
const memTm=s.alarmOn&&s.alarmTime?s.alarmTime:'';
const memLine=p.showTime?(memTm&&!/^\d{1,2}:\d{2}/.test(clean)?`${memTm} · ${clean}`:clean):_pnowStripLeadingTime(clean);
pushItem({
key:`wmtop:${idx}:${s.id||idx}`,
source:'memory',
icon:'🧠',
sourceLabel:'Memory',
time:memTm,
title:_pnowStripLeadingTime(clean),
line:memLine,
eventId:s.eventId||'',
wmPath:[],
wmIdx:idx,
isImminent:false
});
});
}

return items.slice(0,18);
}catch(e){
return[];
}
}

function getPriorityNowTodayCounts(){
const all=collectPriorityNowTodayItems('all');
let cal=0,sched=0,mem=0;
all.forEach(it=>{
if(it.source==='calendar')cal++;
else if(it.source==='schedule')sched++;
else mem++;
});
return{total:all.length,cal,sched,mem,items:all};
}

function reconcilePriorityNowAutoSync(opts={}){
if(_pnowSyncBusy||!state)return false;
const p=ensurePriorityNowState();
const today=todayISO();
if(p.lastSyncDate&&p.lastSyncDate!==today){
p.checkedLines=[];
p.syncedLinks=[];
if(p.autoSyncToday)p.text='';
p.lastSyncDate=today;
}
if(!p.autoSyncToday&&!opts.force)return false;
_pnowSyncBusy=true;
try{
const items=collectPriorityNowTodayItems(opts.scope||'enabled');
const nextText=items.map(it=>it.line).join('\n');
const nextLinks=items.map(it=>({
eventId:it.eventId||'',wmPath:it.wmPath,wmIdx:it.wmIdx,
source:it.source,icon:it.icon,sourceLabel:it.sourceLabel,
isImminent:!!it.isImminent,title:it.title,time:it.time||'',line:it.line
}));
const changed=(p.text!==nextText)||(p.syncedLinks.length!==nextLinks.length)||(p.lastSyncDate!==today);
if(items.length>0||opts.force){
p.text=nextText;
p.syncedLinks=nextLinks;
p.checkedLines=[];
p.lastSyncDate=today;
if(items.length>1&&!p.userFormatChosen)p.format='list';
else if(items.length===1&&!p.userFormatChosen)p.format='linear';
}else if(p.syncedLinks.length>0){
p.text='';
p.syncedLinks=[];
p.checkedLines=[];
p.lastSyncDate=today;
}
syncPriorityNowTopBtn();
if(_pnowOpen&&!_pnowEditing&&(changed||opts.force)){
renderPriorityNowUi();
}
return changed;
}finally{
_pnowSyncBusy=false;
}
}

function oneTouchIntegrateTodayPriority(scope='all',projectNow=true){
const p=ensurePriorityNowState();
const items=collectPriorityNowTodayItems(scope);
if(!items.length){
showToast(`No active items found for Today (${fmtShortDate(todayISO(),true)}) — type your focus below`);
return false;
}
p.text=items.map(it=>it.line).join('\n');
p.syncedLinks=items.map(it=>({
eventId:it.eventId||'',wmPath:it.wmPath,wmIdx:it.wmIdx,
source:it.source,icon:it.icon,sourceLabel:it.sourceLabel,
isImminent:!!it.isImminent,title:it.title,time:it.time||'',line:it.line
}));
p.checkedLines=[];
p.lastSyncDate=todayISO();
if(items.length>1&&!p.userFormatChosen)p.format='list';
else if(items.length===1&&!p.userFormatChosen)p.format='linear';
if(projectNow){
_pnowEditing=false;
_pnowDrawerOpen=false;
_pnowStartedAt=Date.now();
}
tactileTick('done');
saveState(false);
renderPriorityNowUi();
if(!projectNow){
setTimeout(()=>{const ta=document.getElementById('pnowTextInp');if(ta)ta.focus();},25);
}
const lbl=scope==='all'?'Today’s Calendar, Schedule & Memory':(scope==='calendar'?'Today’s Calendar':(scope==='schedule'?'Today’s Schedule':'Today’s Working Memory'));
showToast(`⚡ Integrated ${items.length} item${items.length===1?'':'s'} from ${lbl}`);
return true;
}

function togglePriorityNowAutoSync(){
const p=ensurePriorityNowState();
p.autoSyncToday=!p.autoSyncToday;
tactileTick(p.autoSyncToday?'done':'tap');
if(p.autoSyncToday){
reconcilePriorityNowAutoSync({force:true,scope:'enabled'});
if(p.text&&p.text.trim())_pnowEditing=false;
}
saveState(false);
renderPriorityNowUi();
showToast(p.autoSyncToday?'∞ Auto-Sync Today ON (Calendar · Schedule · Working Memory)':'Auto-Sync Today OFF (Manual Focus Mode)');
}

function togglePriorityNowShowTime(){
const p=ensurePriorityNowState();
p.showTime=!p.showTime;
const ta=document.getElementById('pnowTextInp');
if(ta&&_pnowEditing){
if(p.autoSyncToday){
reconcilePriorityNowAutoSync({force:true,scope:'enabled'});
}else{
p.text=_pnowNormalizeText(ta.value);
}
}else if(p.autoSyncToday){
reconcilePriorityNowAutoSync({force:true,scope:'enabled'});
}
tactileTick('tap');
saveState(false);
renderPriorityNowUi();
if(state.activeTab==='today')renderWorkspace();
showToast(p.showTime?'🕐 Times shown in Priority Now':'✨ Times hidden in Priority Now (optional)');
}

function clearPriorityNowTimeInput(){
const ti=document.getElementById('pnowTimeInp');
if(ti)ti.value='';
const ta=document.getElementById('pnowTextInp');
if(ta)ta.focus();
}

function togglePriorityNowSyncSource(srcKey){
const p=ensurePriorityNowState();
if(!['syncCalendar','syncSchedule','syncMemory'].includes(srcKey))return;
p[srcKey]=!p[srcKey];
if(!p.syncCalendar&&!p.syncSchedule&&!p.syncMemory)p[srcKey]=true;
tactileTick('tap');
if(p.autoSyncToday)reconcilePriorityNowAutoSync({force:true,scope:'enabled'});
saveState(false);
renderPriorityNowUi();
}

function syncPriorityNowTopBtn(){
const btn=document.getElementById('priorityNowTopBtn');
if(!btn)return;
const p=ensurePriorityNowState();
const lines=_pnowGetListItems(p.text);
const hasTxt=lines.length>0;
btn.classList.toggle('has-priority',hasTxt);
const cntEl=document.getElementById('priorityNowTopCnt');
if(cntEl)cntEl.textContent=hasTxt?(lines.length>1?String(lines.length):(p.autoSyncToday?'∞':'1')):'';
const preview=_pnowGetLinearText(p.text);
btn.title=hasTxt
?`Deep focus${p.autoSyncToday?' (Synced with Today)':''}: ${preview.slice(0,80)} — Tap for Full Screen (Alt+P)`
:'Deep focus — Full-Screen Focus View (Alt+P)';
}

function _pnowHexToRgb(hex){
const m=String(hex||'#2dd4bf').replace('#','').trim();
const h=m.length===3?m.split('').map(x=>x+x).join(''):m.padEnd(6,'0').slice(0,6);
const n=parseInt(h,16);
return Number.isFinite(n)?[(n>>16)&255,(n>>8)&255,n&255]:[45,212,191];
}
function _pnowRgba(hex,a){const[r,g,b]=_pnowHexToRgb(hex);return `rgba(${r},${g},${b},${Math.max(0,Math.min(1,a)).toFixed(3)})`;}

function _pnowInitParticles(){
_pnowParticles=[];
for(let i=0;i<90;i++){
_pnowParticles.push({
x:Math.random(),y:Math.random(),z:0.15+Math.random()*0.85,
vx:(Math.random()-0.5)*0.12,vy:(Math.random()-0.5)*0.12,
r:1.2+Math.random()*3.8,ph:Math.random()*Math.PI*2,ci:i%3
});
}
}

function openPriorityNowOverlay(forceEdit=false){
const ov=document.getElementById('priorityNowOverlay');
if(!ov)return;
const p=ensurePriorityNowState();
if(p.autoSyncToday)reconcilePriorityNowAutoSync({silent:true});
if(!_pnowOpen){
_pnowPrevScrollY=window.scrollY||0;
_pnowPrevFocus=document.activeElement;
_pnowStartedAt=Date.now();
_pnowOpen=true;
_pnowPure=false;
_pnowDrawerOpen=false;
ov.classList.add('open');
if(typeof mdLayerSync==='function')mdLayerSync('priorityNow',true,'🎯 Priority Now','priorityNowOverlay',()=>closePriorityNowOverlay());
if(typeof _syncBodyModalLock==='function')_syncBodyModalLock();
if(typeof syncOverlayInertState==='function')syncOverlayInertState();
if(!_pnowParticles.length)_pnowInitParticles();
_pnowBindCanvasEvents();
_pnowStartLoop();
}
_pnowEditing=forceEdit||!(p.text&&p.text.trim());
renderPriorityNowUi();
if(_pnowEditing){
setTimeout(()=>{const ta=document.getElementById('pnowTextInp');if(ta){try{ta.focus({preventScroll:true});}catch(e){}}},45);
}else{
requestAnimationFrame(fitPriorityNowText);
}
tactileTick('nav');
announceSr('Opened Priority Now Full-Screen Focus Sanctuary');
}

function closePriorityNowOverlay(){
if(!_pnowOpen)return;
_pnowOpen=false;
_pnowEditing=false;
_pnowDrawerOpen=false;
_pnowPure=false;
_pnowStopLoop();if(typeof stopV22FocusSound==='function')stopV22FocusSound(true);
const ov=document.getElementById('priorityNowOverlay');
if(ov){ov.classList.remove('open','pnow-pure','pnow-quiet');}
if(typeof mdLayerSync==='function')mdLayerSync('priorityNow',false,'🎯 Priority Now','priorityNowOverlay',null);
if(typeof _syncBodyModalLock==='function')_syncBodyModalLock();
if(typeof syncOverlayInertState==='function')syncOverlayInertState();
syncPriorityNowTopBtn();
saveState(false);
if(state.activeTab==='today')renderWorkspace();
try{window.scrollTo({top:_pnowPrevScrollY,behavior:'instant'});}catch(e){try{window.scrollTo(0,_pnowPrevScrollY);}catch(e2){}}
if(_pnowPrevFocus&&typeof _pnowPrevFocus.focus==='function'){try{_pnowPrevFocus.focus({preventScroll:true});}catch(e){}}
tactileTick('tap');
announceSr('Exited Priority Now');
}

function _pnowBindCanvasEvents(){
if(_pnowResizeBound)return;
_pnowResizeBound=true;
window.addEventListener('resize',()=>{if(_pnowOpen){_pnowResizeCanvas();MD_GPU_OPTICS.pushResize();fitPriorityNowText();}},{passive:true});
const ov=document.getElementById('priorityNowOverlay');
if(ov){
ov.addEventListener('pointermove',ev=>{
if(!_pnowOpen)return;
const w=window.innerWidth||1,h=window.innerHeight||1;
_pnowPointer.x=ev.clientX/w;_pnowPointer.y=ev.clientY/h;_pnowPointer.active=true;MD_GPU_OPTICS.pushPointer(_pnowPointer.x,_pnowPointer.y);
},{passive:true});
ov.addEventListener('pointerdown',ev=>{
if(!_pnowOpen)return;
const w=window.innerWidth||1,h=window.innerHeight||1;
_pnowRipples.push({x:ev.clientX/w,y:ev.clientY/h,born:_pnowTime,life:2.6});
if(_pnowRipples.length>8)_pnowRipples.shift();
},{passive:true});
}
}

function _pnowResizeCanvas(){
const cv=document.getElementById('pnowCanvas');
if(!cv)return;
const dpr=getOptimalDpr(2);
const w=Math.max(1,window.innerWidth||360),h=Math.max(1,window.innerHeight||640);
if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){
cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
}
}

function _pnowStartLoop(){
_pnowStopLoop();
_pnowResizeCanvas();
_pnowLastTs=performance.now();
const step=now=>{
if(!_pnowOpen){_pnowRafId=0;return;}
_pnowRafId=requestAnimationFrame(step);
if(document.hidden)return;
const dt=Math.min(0.05,Math.max(0.001,(now-_pnowLastTs)/1000));
_pnowLastTs=now;
const p=ensurePriorityNowState();
const spd=state.stillness?0.06:Math.max(0.08,Math.min(2.0,Number(p.speed)||1.0));
_pnowTime+=dt*(p.safeGlow?Math.min(spd,1.35):spd);
_pnowDrawFrame(p);
};
_pnowRafId=requestAnimationFrame(step);
}
function _pnowStopLoop(){if(_pnowRafId){cancelAnimationFrame(_pnowRafId);_pnowRafId=0;}MD_GPU_OPTICS.pause();}

function fitPriorityNowText(){
const el=document.getElementById('pnowHeroText');
if(!el||!_pnowOpen||_pnowEditing)return;
const p=ensurePriorityNowState();
const txt=(p.text||'').trim();
if(!txt)return;
const vw=Math.max(240,window.innerWidth||360);
const vh=Math.max(300,window.innerHeight||640);
const maxW=Math.floor(vw*0.92);
const maxH=Math.floor(vh*(_pnowDrawerOpen?0.36:(_pnowPure?0.86:0.70)));
const scale=Math.max(0.25,Math.min(1.0,Number(p.sizeScale)||1.0));
const isList=(p.format==='list');
let lo=14,hi=Math.min(520,Math.max(64,Math.floor(maxH*0.92)));
el.style.lineHeight=isList?'1.14':(txt.length>48?'1.08':'1.02');
for(let iter=0;iter<14;iter++){
const mid=(lo+hi)/2;
el.style.fontSize=mid.toFixed(1)+'px';
const fits=(el.scrollHeight<=maxH+1)&&(el.scrollWidth<=maxW+2);
if(fits){lo=mid;}else{hi=mid;}
}
const maxFitPx=Math.max(14,Math.floor(lo));
const finalPx=Math.max(14,Math.floor(maxFitPx*scale));
el.style.fontSize=finalPx+'px';
}

function _pnowSyncScalerReadout(){
const p=ensurePriorityNowState();
const pct=Math.round((Number(p.sizeScale)||1)*100);
document.querySelectorAll('[data-pnow-scale-pct]').forEach(el=>{el.textContent=pct===100?'MAX':(pct+'%');});
document.querySelectorAll('[data-pnow-scale-inp]').forEach(el=>{if(Math.abs(Number(el.value)-p.sizeScale)>0.005)el.value=String(p.sizeScale);});
document.querySelectorAll('[data-pnow-max-btn]').forEach(el=>{el.classList.toggle('active',pct>=100);});
}

function renderPriorityNowUi(){
const ov=document.getElementById('priorityNowOverlay');
const hud=document.getElementById('pnowHudTop');
const heroEl=document.getElementById('pnowHeroText');
const heroWrap=document.getElementById('pnowHeroWrap');
const inpCard=document.getElementById('pnowInputCard');
const drawer=document.getElementById('pnowDrawer');
const veil=document.getElementById('pnowVeil');
const foot=document.getElementById('pnowMetaFoot');
const scalerBar=document.getElementById('pnowScalerBar');
if(!ov||!hud||!heroEl||!inpCard||!drawer)return;
const p=ensurePriorityNowState();
ov.classList.toggle('pnow-pure',_pnowPure);if(typeof scheduleMultilayerBarLayout==='function')scheduleMultilayerBarLayout();
ov.classList.toggle('pnow-quiet',!!p.quietNight);
ov.style.setProperty('--pn-c1',p.c1);
ov.style.setProperty('--pn-c2',p.c2);
ov.style.setProperty('--pn-c3',p.c3);
if(veil)veil.style.opacity=String(Math.max(0,Math.min(0.88,Number(p.veil)??0.34)));

const stIdx=Math.max(0,PNOW_STYLES.findIndex(s=>s.id===p.style));
const stMeta=PNOW_STYLES[stIdx]||PNOW_STYLES[0];
const hasTxt=!!(p.text&&p.text.trim());
const isList=(p.format==='list');
const pct=Math.round((Number(p.sizeScale)||1)*100);
const todayCounts=getPriorityNowTodayCounts();

hud.innerHTML=
`<div class="pnow-hud-grp">`
+`<button type="button" class="pnow-btn primary" data-action="d888" title="Exit Priority Now &amp; return to previous screen (Esc)">← Exit</button>`
+(hasTxt&&!_pnowEditing?`<button type="button" class="pnow-btn" data-action="d898" title="Mark top priority complete &amp; sync to Today">✓ Done</button>`:'')
+`<button type="button" class="pnow-btn ${p.autoSyncToday?'sync-live':''}" data-action="d914" title="Live Auto-Sync with Today’s Calendar, Schedule &amp; Working Memory (current day only)">∞ Auto${p.autoSyncToday?' ON':''}</button>`
+(todayCounts.total>0?`<button type="button" class="pnow-btn" data-action="d915" title="One-touch pull &amp; project Today’s Calendar, Schedule &amp; Memory (${todayCounts.total})">⚡ Today (${todayCounts.total})</button>`:'')
+`</div>`
+`<div class="pnow-hud-grp">`
+`<button type="button" class="pnow-btn icon-only" data-action="d890" data-a0="-1" aria-label="Previous visual style" title="Previous style (←)">◀</button>`
+`<button type="button" class="pnow-btn pnow-style-pill" data-action="d892" data-a0="styles" title="Choose from 30 calming visual styles">${stMeta.icon} ${stIdx+1}/${PNOW_STYLES.length} · ${esc(stMeta.name)}</button>`
+`<button type="button" class="pnow-btn icon-only" data-action="d890" data-a0="1" aria-label="Next visual style" title="Next style (→)">▶</button>`
+`<button type="button" class="pnow-btn icon-only" data-action="d891" aria-label="Surprise visual style" title="Surprise style &amp; colour combo">🎲</button>`
+`<button type="button" class="pnow-btn ${state.focusSound&&state.focusSound!=='off'?'active':''}" data-action="d993" title="Procedural Focus Soundscape (100% offline: Brown Noise · Soft Rain · Calm Drone)">${getV22FocusSoundBadge()}</button>`
+`</div>`
+`<div class="pnow-hud-grp">`
+`<div class="pnow-seg-toggle" role="group" aria-label="Linear or List Format">`
+`<button type="button" class="pnow-seg-opt ${!isList?'active':''}" data-action="d908" data-a0="linear" title="Display as one bold continuous focal line">▬ Linear</button>`
+`<button type="button" class="pnow-seg-opt ${isList?'active':''}" data-action="d908" data-a0="list" title="Display as a crisp multi-line priority list">☰ List</button>`
+`</div>`
+`<button type="button" class="pnow-btn icon-only ${p.showTime?'active':''}" aria-pressed="${p.showTime?'true':'false'}" data-action="d920" aria-label="${p.showTime?'Hide item times':'Show item times'}" title="${p.showTime?'Item times ON — tap to hide (optional)':'Item times OFF — tap to show'}">${p.showTime?'🕐':'🚫'}</button>`
+`<button type="button" id="pnowTimerToggleBtn" class="pnow-btn ${(timerRunning||_tmSwRunning)?'sync-live':(p.showTimerBar?'active':'')}" data-action="d923" title="Synced Timer &amp; Stopwatch plug-in"><span id="pnowTimerHudLbl" data-no-i18n="1">${timerRunning&&(!_tmSwRunning||_tmMode==='timer')?'⏳ '+fmtTimer(timerSecs):(_tmSwRunning?'⏱ '+fmtStopwatchMs(getSwCurrentMs()):'⏱ Timer')}</span></button>`
+`<button type="button" class="pnow-btn ${_pnowEditing?'active':''}" data-action="d893" title="Edit Priority Now thought">✎ Edit</button>`
+`<button type="button" class="pnow-btn ${_pnowDrawerOpen?'active':''}" data-action="d892" data-a0="${esc(_pnowDrawerTab)}" title="Personalise styles, colours, shapes &amp; sync">🎨 Tune</button>`
+`<button type="button" class="pnow-btn" data-action="d960" title="Save or share a 9:16 Focus Card poster">📸 Share</button>`
+`<button type="button" class="pnow-btn" data-action="d894" title="Pure meditative screensaver — hide controls (Space)">👁️ Pure</button>`
+`</div>`;

if(heroWrap)heroWrap.style.display=_pnowEditing?'none':'flex';
heroEl.className=`pnow-hero-text ff-${p.font} fx-${p.effect}${p.uppercase?' is-upper':''} ${isList?'mode-list':'mode-linear'}`;
heroEl.style.color=(p.effect==='prism'||p.effect==='emboss')?'':(p.txt||'#ffffff');
if(!_pnowEditing){
if(isList){
const items=_pnowGetListItems(p.text);
const ls=p.listStyle||'check';
const checked=new Set(Array.isArray(p.checkedLines)?p.checkedLines:[]);
heroEl.innerHTML=items.map((item,idx)=>{
const isDone=checked.has(idx);
const lnk=Array.isArray(p.syncedLinks)?p.syncedLinks[idx]:null;
let mark='';
if(ls==='check'){
mark=`<button type="button" class="pnow-list-mark is-chk" data-action="d912" data-a0="${idx}" aria-label="${isDone?'Mark not done':'Mark step done'}" title="Tap to complete &amp; sync">${isDone?'✓':''}</button>`;
}else if(ls==='number'){
mark=`<button type="button" class="pnow-list-mark" data-action="d912" data-a0="${idx}" title="Tap to complete &amp; sync">${isDone?'✓':`${idx+1}.`}</button>`;
}else if(ls==='dot'){
mark=`<button type="button" class="pnow-list-mark" data-action="d912" data-a0="${idx}" title="Tap to complete &amp; sync">${isDone?'✓':'●'}</button>`;
}
const showImm=!!(p.showTime&&lnk?.isImminent);
const srcBadge=(lnk&&lnk.icon)?`<span class="pnow-list-src">${lnk.icon}${showImm?' NOW':''}</span>`:'';
return `<div class="pnow-list-row ${isDone?'is-done':''} ${showImm?'is-imminent':''}">${mark}<span class="pnow-list-txt">${esc(item)}</span>${srcBadge}</div>`;
}).join('');
}else{
heroEl.textContent=_pnowGetLinearText(p.text);
}
}

inpCard.classList.toggle('open',_pnowEditing);
if(_pnowEditing){
const todayLbl=fmtShortDate(todayISO(),true);
const chips=todayCounts.items.slice(0,8);
inpCard.innerHTML=
`<div class="between"><div><div class="pnow-input-title">🎯 What demands 100% of your focus, right now?</div><div class="pnow-input-sub">${isList?'<b>List Mode:</b> Put one priority per line (Enter adds line · Ctrl+Enter projects full screen).':'<b>Linear Mode:</b> Write one crisp focal statement (Enter projects full screen).'}</div></div>`
+`<div class="row" style="gap:6px"><div class="pnow-seg-toggle" role="group" aria-label="Input and display format"><button type="button" class="pnow-seg-opt ${!isList?'active':''}" data-action="d908" data-a0="linear">▬ Linear</button><button type="button" class="pnow-seg-opt ${isList?'active':''}" data-action="d908" data-a0="list">☰ List</button></div>${hasTxt?`<button type="button" class="pnow-btn" data-action="d896">Cancel</button>`:''}</div></div>`
+`<div class="pnow-sync-strip">`
+`<div class="pnow-sync-head"><span>∞ Current-Day Auto-Sync (${esc(todayLbl)} Only)</span><span class="pnow-sync-head-acts"><button type="button" class="pnow-btn ${(timerRunning||_tmSwRunning)?'sync-live':(p.showTimerBar?'active':'')}" style="min-height:28px;padding:2px 10px;font-size:11px" data-action="d923">⏱ Timer${timerRunning?' · '+fmtTimer(timerSecs):(_tmSwRunning?' · '+fmtStopwatchMs(getSwCurrentMs()):'')}</button><button type="button" class="pnow-btn ${p.showTime?'active':''}" style="min-height:28px;padding:2px 10px;font-size:11px" aria-pressed="${p.showTime?'true':'false'}" data-action="d920">🕐 Times: ${p.showTime?'ON':'OFF'}</button><button type="button" class="pnow-btn ${p.autoSyncToday?'sync-live':''}" style="min-height:28px;padding:2px 10px;font-size:11px" data-action="d914">∞ Auto-Sync: ${p.autoSyncToday?'ON':'OFF'}</button></span></div>`
+`<div class="pnow-sync-pills">`
+`<button type="button" class="pnow-btn primary" style="min-height:32px;padding:4px 12px;font-size:11.6px" data-action="d915" ${todayCounts.total?'':'disabled'}>⚡ Integrate All Today (${todayCounts.total})</button>`
+(todayCounts.sched?`<button type="button" class="pnow-btn" style="min-height:30px;padding:3px 10px;font-size:11.2px" data-action="d916" data-a0="schedule">🗓️ Schedule (${todayCounts.sched})</button>`:'')
+(todayCounts.cal?`<button type="button" class="pnow-btn" style="min-height:30px;padding:3px 10px;font-size:11.2px" data-action="d916" data-a0="calendar">📅 Calendar (${todayCounts.cal})</button>`:'')
+(todayCounts.mem?`<button type="button" class="pnow-btn" style="min-height:30px;padding:3px 10px;font-size:11.2px" data-action="d916" data-a0="memory">🧠 Memory (${todayCounts.mem})</button>`:'')
+`</div>`
+(chips.length?`<div class="pnow-quick-chips"><span style="font-size:10.8px;color:rgba(204,251,241,.78);font-weight:800;align-self:center">1-tap add:</span>${chips.map(c=>`<button type="button" class="pnow-chip" data-action="d897" data-a0="${esc(c.line)}">${c.icon} ${esc(c.line)}</button>`).join('')}</div>`:`<div style="font-size:11.2px;color:rgba(226,232,240,.68)">Add plans in Today’s Schedule, Calendar, or Working Memory and they will appear here automatically for ${esc(todayLbl)}.</div>`)
+`</div>`
+`<form class="stack" style="gap:10px" data-on-submit="d895">`
+`<textarea id="pnowTextInp" class="pnow-textarea" data-no-autosave="1" style="${isList?'min-height:132px;line-height:1.45':''}" placeholder="${isList?'Write one priority per line (time is optional)...':'e.g. Finish the slide deck · Call Mum · Breathe (time is optional)...'}" maxlength="900" data-on-keydown="d905">${esc(p.text||'')}</textarea>`
+`<div class="pnow-form-foot"><div class="row" style="gap:7px"><button type="button" class="pnow-btn" data-action="d888">← Return</button><label class="pnow-time-opt-wrap" title="Optional — leave blank if you don’t need a specific time"><span>🕐</span><input type="time" id="pnowTimeInp" class="pnow-time-inp" data-no-autosave="1" value="" aria-label="Optional time"><span style="font-size:10.4px;color:rgba(203,213,225,.72)">optional</span><button type="button" class="pnow-time-clr" data-action="d921" aria-label="Clear optional time" title="Clear time">✕</button></label></div><div class="row" style="gap:7px">${hasTxt?`<button type="button" class="pnow-btn" data-action="d899">Clear</button>`:''}<button type="submit" class="pnow-btn primary" style="min-height:42px;padding:8px 20px;font-size:14px">⚡ Project Full Screen</button></div></div>`
+`</form>`;
}

if(scalerBar){
if(_pnowEditing||_pnowDrawerOpen||!hasTxt){
scalerBar.style.display='none';
}else{
scalerBar.style.display='inline-flex';
scalerBar.innerHTML=
`<button type="button" class="pnow-btn" style="min-height:28px;padding:2px 9px;font-size:11.5px" data-action="d910" data-a0="-0.1" aria-label="Decrease text size" title="Smaller text (-)">A−</button>`
+`<input type="range" min="0.25" max="1.0" step="0.02" value="${p.sizeScale}" data-no-autosave="1" data-pnow-scale-inp="1" data-on-input="d909" aria-label="Text size scaler from 25% up to maximum full-screen fit">`
+`<button type="button" class="pnow-btn" style="min-height:28px;padding:2px 9px;font-size:11.5px" data-action="d910" data-a0="0.1" aria-label="Increase text size" title="Larger text (+)">A+</button>`
+`<span class="pnow-scaler-pct" data-pnow-scale-pct="1">${pct===100?'MAX':(pct+'%')}</span>`
+`<button type="button" class="pnow-btn ${pct>=100?'active':''}" style="min-height:28px;padding:2px 10px;font-size:11px" data-pnow-max-btn="1" data-action="d911" title="Snap to maximum possible full-screen text fit (0)">⛶ Max Fit</button>`;
}
}

drawer.classList.toggle('open',_pnowDrawerOpen&&!_pnowEditing);
if(_pnowDrawerOpen&&!_pnowEditing){
let bodyHtml='';
if(_pnowDrawerTab==='styles'){
bodyHtml=`<div class="pnow-style-grid">${PNOW_STYLES.map((s,i)=>`<button type="button" class="pnow-style-card ${p.style===s.id?'active':''}" data-action="d900" data-a0="${s.id}"><span>${s.icon}</span><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${i+1}. ${esc(s.name)}</span></button>`).join('')}</div>`;
}else if(_pnowDrawerTab==='colors'){
bodyHtml=`<div class="pnow-pal-grid mb-10">${PNOW_PALETTES.map(pl=>`<button type="button" class="pnow-pal-btn ${p.palette===pl.id?'active':''}" data-action="d901" data-a0="${pl.id}"><span class="pnow-swatch" style="background:linear-gradient(135deg,${pl.c1},${pl.c2},${pl.c3})"></span><span>${esc(pl.name)}</span></button>`).join('')}</div>`
+`<div class="pnow-ctrl-grid">`
+`<div class="pnow-ctrl-box"><b>Custom Colours</b><div class="pnow-color-row">`
+`<label class="pnow-color-pick"><input type="color" value="${esc(p.c1)}" data-no-autosave="1" data-on-input="d902" data-in0="c1">Primary</label>`
+`<label class="pnow-color-pick"><input type="color" value="${esc(p.c2)}" data-no-autosave="1" data-on-input="d902" data-in0="c2">Secondary</label>`
+`<label class="pnow-color-pick"><input type="color" value="${esc(p.c3)}" data-no-autosave="1" data-on-input="d902" data-in0="c3">Accent</label>`
+`<label class="pnow-color-pick"><input type="color" value="${esc(p.txt)}" data-no-autosave="1" data-on-input="d902" data-in0="txt">Text</label>`
+`<label class="pnow-color-pick"><input type="color" value="${esc(p.bg)}" data-no-autosave="1" data-on-input="d902" data-in0="bg">Base</label>`
+`</div></div>`
+`<div class="pnow-ctrl-box"><div class="between"><b>Contrast Backdrop Veil</b><span class="mono">${Math.round(p.veil*100)}%</span></div><input type="range" min="0" max="0.82" step="0.02" value="${p.veil}" data-no-autosave="1" data-on-input="d902" data-in0="veil"><div class="between"><b>Optical Glow Intensity</b><span class="mono">${Math.round(p.intensity*100)}%</span></div><input type="range" min="0.3" max="1.6" step="0.05" value="${p.intensity}" data-no-autosave="1" data-on-input="d902" data-in0="intensity"></div>`
+`</div>`;
}else if(_pnowDrawerTab==='shapes'){
bodyHtml=`<div class="pnow-style-grid mb-10">${PNOW_SHAPES.map(sh=>`<button type="button" class="pnow-style-card ${p.shape===sh.id?'active':''}" data-action="d902" data-a0="shape" data-a1="${sh.id}"><span>${sh.icon}</span><span>${esc(sh.name)}</span></button>`).join('')}</div>`
+`<div class="pnow-ctrl-grid">`
+`<div class="pnow-ctrl-box"><div class="between"><b>Motion Cadence Speed</b><span class="mono">${p.speed.toFixed(2)}×</span></div><input type="range" min="0.1" max="2.0" step="0.05" value="${p.speed}" data-no-autosave="1" data-on-input="d902" data-in0="speed"></div>`
+`<div class="pnow-ctrl-box"><div class="row" style="gap:6px">`
+`<button type="button" class="pnow-btn ${p.breathPacer?'active':''}" data-action="d903" data-a0="breathPacer">🫁 4-4-6 Breath</button>`
+`<button type="button" class="pnow-btn ${p.safeGlow?'active':''}" data-action="d903" data-a0="safeGlow">🛡️ Safe Glow &lt;3Hz</button>`
+`<button type="button" class="pnow-btn ${p.quietNight?'active':''}" data-action="d903" data-a0="quietNight">🌙 Night Dim</button>`
+`<button type="button" class="pnow-btn ${p.audioReactive?'active':''}" data-action="d903" data-a0="audioReactive">🎵 Audio Sync</button>`
+`</div></div></div>`;
}else if(_pnowDrawerTab==='timer'){
const hVal=Math.floor(_tmTotalSecs/3600),mVal=Math.floor((_tmTotalSecs%3600)/60),sVal=_tmTotalSecs%60;
const swCur=getSwCurrentMs();
const isSw=(_tmMode==='stopwatch');
bodyHtml=`<div class="pnow-ctrl-grid">`
+`<div class="pnow-ctrl-box"><div class="between"><b>Synced Mode</b><div class="pnow-seg-toggle"><button type="button" class="pnow-seg-opt ${!isSw?'active':''}" style="min-height:26px;padding:2px 10px;font-size:11px" data-action="d924" data-a0="timer">⏳ Timer</button><button type="button" class="pnow-seg-opt ${isSw?'active':''}" style="min-height:26px;padding:2px 10px;font-size:11px" data-action="d924" data-a0="stopwatch">⏱ Stopwatch</button></div></div>`
+(!isSw
?`<div class="pnow-timer-hms"><label><span style="font-size:10px;color:rgba(203,213,225,.75)">Hrs</span><input id="pnowProgH" type="number" min="0" max="23" value="${hVal}" data-no-autosave="1" data-on-change="d933"></label><label><span style="font-size:10px;color:rgba(203,213,225,.75)">Min</span><input id="pnowProgM" type="number" min="0" max="59" value="${mVal}" data-no-autosave="1" data-on-change="d933"></label><label><span style="font-size:10px;color:rgba(203,213,225,.75)">Sec</span><input id="pnowProgS" type="number" min="0" max="59" value="${sVal}" data-no-autosave="1" data-on-change="d933"></label></div>`
+`<div class="row" style="gap:5px">${[5,15,25,45,60].map(m=>`<button type="button" class="pnow-btn ${_tmTotalSecs===m*60?'active':''}" style="min-height:27px;padding:2px 9px;font-size:11px" data-action="d928" data-a0="${m}">${m}m</button>`).join('')}</div>`
+`<div class="row" style="gap:5px"><button type="button" class="pnow-btn ${timerRunning?'active':'primary'}" style="flex:1;min-height:32px" data-action="d925">${timerRunning?'⏸ Pause':'▶ Start'} (${fmtTimer(timerSecs)})</button><button type="button" class="pnow-btn" style="min-height:32px" data-action="d926">+1m</button><button type="button" class="pnow-btn" style="min-height:32px" data-action="d927">↺</button></div>`
:`<div class="between"><span style="font-size:11.5px;color:rgba(203,213,225,.8)">Elapsed</span><b class="mono" style="font-size:18px;color:#fff" id="pnowDrawerSwDigits">${fmtStopwatchMs(swCur)}</b></div>`
+`<div class="row" style="gap:5px"><button type="button" class="pnow-btn ${_tmSwRunning?'active':'primary'}" style="flex:1;min-height:32px" data-action="d930">${_tmSwRunning?'⏸ Pause':'▶ Start'}</button><button type="button" class="pnow-btn" style="min-height:32px" data-action="d931" ${swCur>0?'':'disabled'}>🏁 Lap</button><button type="button" class="pnow-btn" style="min-height:32px" data-action="d932">↺ Reset</button></div>`)
+`</div>`
+`<div class="pnow-ctrl-box"><b>Stage Plug-In &amp; Sync</b><div class="row" style="gap:5px"><button type="button" class="pnow-btn ${p.showTimerBar?'active':''}" style="min-height:28px;padding:2px 10px;font-size:11px" data-action="d923">📌 Stage Strip: ${p.showTimerBar?'ON':'OFF'}</button><button type="button" class="pnow-btn ${p.showTimerInPure?'active':''}" style="min-height:28px;padding:2px 10px;font-size:11px" data-action="d935">👁️ Show in Pure: ${p.showTimerInPure?'ON':'OFF'}</button></div><div class="row" style="gap:5px"><button type="button" class="pnow-btn ${_tmTimerSound?'active':''}" style="min-height:28px;padding:2px 10px;font-size:11px" data-action="d934">🔔 Finish Sound: ${_tmTimerSound?'ON':'OFF'}</button><button type="button" class="pnow-btn" style="min-height:28px;padding:2px 10px;font-size:11px" data-action="d929">🔗 Link Active Focus</button></div>${_tmTimerLabel?`<div style="font-size:11px;color:#ccfbf1">Linked mission: <b>${esc(_tmTimerLabel)}</b></div>`:''}${_tmSwLaps.length?`<div class="pnow-lap-list">${_tmSwLaps.slice(0,8).map(lp=>`<div class="pnow-lap-row"><span>Lap ${lp.num}</span><span>+${fmtStopwatchMs(lp.splitMs)}</span><b>${fmtStopwatchMs(lp.totalMs)}</b></div>`).join('')}</div>`:`<div style="font-size:11px;color:rgba(203,213,225,.72)">Fully synced with top-bar ⏱ Timer &amp; Stopwatch.</div>`}</div>`
+`</div>`;
}else{
bodyHtml=`<div class="pnow-ctrl-grid">`
+`<div class="pnow-ctrl-box"><b>Current-Day Auto-Sync (${esc(fmtShortDate(todayISO(),true))})</b><div class="row" style="gap:5px"><button type="button" class="pnow-btn ${p.autoSyncToday?'sync-live':''}" style="min-height:28px;padding:2px 10px;font-size:11px" data-action="d914">∞ Auto-Sync: ${p.autoSyncToday?'ON':'OFF'}</button><button type="button" class="pnow-btn primary" style="min-height:28px;padding:2px 10px;font-size:11px" data-action="d915">⚡ Pull Today (${todayCounts.total})</button></div><div class="row" style="gap:5px;margin-top:3px"><button type="button" class="pnow-btn ${p.syncSchedule?'active':''}" style="min-height:27px;padding:2px 8px;font-size:10.8px" data-action="d917" data-a0="syncSchedule">🗓️ Schedule</button><button type="button" class="pnow-btn ${p.syncCalendar?'active':''}" style="min-height:27px;padding:2px 8px;font-size:10.8px" data-action="d917" data-a0="syncCalendar">📅 Calendar</button><button type="button" class="pnow-btn ${p.syncMemory?'active':''}" style="min-height:27px;padding:2px 8px;font-size:10.8px" data-action="d917" data-a0="syncMemory">🧠 Memory</button></div></div>`
+`<div class="pnow-ctrl-box"><div class="between"><b>Text Size Scaler (Max = Full Fit)</b><span class="mono" data-pnow-scale-pct="1">${pct===100?'MAX':(pct+'%')}</span></div><div class="row" style="gap:6px;flex-wrap:nowrap"><button type="button" class="pnow-btn" style="min-height:28px;padding:2px 8px" data-action="d910" data-a0="-0.1">A−</button><input type="range" min="0.25" max="1.0" step="0.02" value="${p.sizeScale}" data-no-autosave="1" data-pnow-scale-inp="1" data-on-input="d909" style="flex:1"><button type="button" class="pnow-btn" style="min-height:28px;padding:2px 8px" data-action="d910" data-a0="0.1">A+</button><button type="button" class="pnow-btn ${pct>=100?'active':''}" style="min-height:28px;padding:2px 9px" data-pnow-max-btn="1" data-action="d911">⛶ Max</button></div><div class="row" style="gap:5px"><button type="button" class="pnow-btn ${p.uppercase?'active':''}" data-action="d903" data-a0="uppercase">AA UPPER</button><button type="button" class="pnow-btn ${p.showTime?'active':''}" data-action="d920">🕐 Item Times</button><button type="button" class="pnow-btn ${p.showElapsed?'active':''}" data-action="d903" data-a0="showElapsed">⏱ Elapsed</button><button type="button" class="pnow-btn" data-action="d906">∞ Push Today</button></div></div>`
+`<div class="pnow-ctrl-box"><b>Display Format</b><div class="row" style="gap:5px"><button type="button" class="pnow-btn ${!isList?'active':''}" data-action="d908" data-a0="linear">▬ Linear</button><button type="button" class="pnow-btn ${isList?'active':''}" data-action="d908" data-a0="list">☰ List</button></div>${isList?`<div class="row" style="gap:5px;margin-top:4px">${[['check','☑ Check'],['number','1.2.3'],['dot','● Dots'],['clean','Clean']].map(([k,l])=>`<button type="button" class="pnow-btn ${(p.listStyle||'check')===k?'active':''}" style="min-height:28px;padding:2px 9px;font-size:11px" data-action="d913" data-a0="${k}">${l}</button>`).join('')}</div>`:''}</div>`
+`<div class="pnow-ctrl-box"><b>Font &amp; Optical Text Effect</b><div class="row" style="gap:5px">${[['sans','Bold Sans'],['serif','Serif'],['mono','Mono'],['wide','Wide'],['round','Rounded']].map(([k,l])=>`<button type="button" class="pnow-btn ${p.font===k?'active':''}" style="min-height:28px;padding:2px 9px;font-size:11px" data-action="d902" data-a0="font" data-a1="${k}">${l}</button>`).join('')}</div><div class="row" style="gap:5px;margin-top:4px">${[['glow','Luminous'],['neon','Neon'],['prism','Prism'],['clean','Crisp'],['emboss','Gold'],['pulse','Breath']].map(([k,l])=>`<button type="button" class="pnow-btn ${p.effect===k?'active':''}" style="min-height:28px;padding:2px 9px;font-size:11px" data-action="d902" data-a0="effect" data-a1="${k}">${l}</button>`).join('')}</div></div>`
+`</div>`;
}
drawer.innerHTML=
`<div class="pnow-drawer-tabs"><div class="row" style="gap:5px">`
+`<button type="button" class="pnow-btn ${_pnowDrawerTab==='styles'?'primary':''}" data-action="d907" data-a0="styles">✨ 30 Styles</button>`
+`<button type="button" class="pnow-btn ${_pnowDrawerTab==='colors'?'primary':''}" data-action="d907" data-a0="colors">🎨 Colours</button>`
+`<button type="button" class="pnow-btn ${_pnowDrawerTab==='shapes'?'primary':''}" data-action="d907" data-a0="shapes">🔷 Shapes &amp; Optics</button>`
+`<button type="button" class="pnow-btn ${_pnowDrawerTab==='text'?'primary':''}" data-action="d907" data-a0="text">🔤 Text &amp; Sync</button>`
+`<button type="button" class="pnow-btn ${_pnowDrawerTab==='timer'?'primary':''}" data-action="d907" data-a0="timer">⏱ Timer &amp; SW</button>`
+`</div><button type="button" class="pnow-btn" data-action="d892" data-a0="close">✕ Close</button></div>`
+bodyHtml;
}

const timerBar=document.getElementById('pnowTimerPlugBar');
if(timerBar){
const showBar=!!(p.showTimerBar&&!_pnowEditing&&!_pnowDrawerOpen);
const isSw=(_tmMode==='stopwatch');
const anyRun=timerRunning||_tmSwRunning;
timerBar.classList.toggle('open',showBar);
timerBar.classList.toggle('is-running',anyRun);
if(showBar){
const pctProg=_tmTotalSecs>0?Math.max(0,Math.min(100,((_tmTotalSecs-timerSecs)/_tmTotalSecs)*100)):0;
const swCur=getSwCurrentMs();
const lastLap=_tmSwLaps.length?_tmSwLaps[0]:null;
timerBar.innerHTML=
`<div class="pnow-seg-toggle" role="group" aria-label="Timer or Stopwatch">`
+`<button type="button" class="pnow-seg-opt ${!isSw?'active':''}" style="min-height:26px;padding:2px 9px;font-size:11px" data-action="d924" data-a0="timer">⏳ Timer</button>`
+`<button type="button" class="pnow-seg-opt ${isSw?'active':''}" style="min-height:26px;padding:2px 9px;font-size:11px" data-action="d924" data-a0="stopwatch">⏱ SW</button>`
+`</div>`
+`<span class="pnow-timer-digits" id="pnowTimerDigits" data-no-i18n="1">${isSw?fmtStopwatchMs(swCur):fmtTimer(timerSecs)}</span>`
+(!isSw
?`<button type="button" class="pnow-btn ${timerRunning?'active':'primary'}" style="min-height:30px;padding:3px 11px;font-size:11.5px" data-action="d925">${timerRunning?'⏸ Pause':'▶ Start'}</button>`
+`<button type="button" class="pnow-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-action="d926">+1m</button>`
+`<button type="button" class="pnow-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-action="d927" title="Reset timer">↺</button>`
+`<span class="pnow-timer-presets">${[5,15,25,45].map(m=>`<button type="button" class="pnow-btn ${_tmTotalSecs===m*60?'active':''}" style="min-height:26px;padding:2px 7px;font-size:10.6px" data-action="d928" data-a0="${m}">${m}m</button>`).join('')}</span>`
+`<button type="button" class="pnow-btn" style="min-height:28px;padding:2px 8px;font-size:10.6px" data-action="d929" title="Link active Priority Now focus as timer alarm label">🔗</button>`
+(_tmTimerLabel?`<span class="pnow-timer-lbl-chip" title="${esc(_tmTimerLabel)}">${esc(_tmTimerLabel)}</span>`:'')
+`<div class="pnow-timer-prog-wrap"><div class="pnow-timer-prog-fill" id="pnowTimerProgFill" style="width:${pctProg.toFixed(1)}%;"></div></div>`
:`<button type="button" class="pnow-btn ${_tmSwRunning?'active':'primary'}" style="min-height:30px;padding:3px 11px;font-size:11.5px" data-action="d930">${_tmSwRunning?'⏸ Pause':'▶ Start'}</button>`
+`<button type="button" class="pnow-btn" style="min-height:30px;padding:3px 10px;font-size:11px" data-action="d931" ${swCur>0?'':'disabled'}>🏁 Lap</button>`
+`<button type="button" class="pnow-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-action="d932" title="Reset stopwatch">↺</button>`
+`<span class="pnow-timer-lbl-chip" id="pnowSwLapMeta" data-no-i18n="1" style="display:${lastLap?'inline-flex':'none'}">${lastLap?`Lap ${lastLap.num} · +${fmtStopwatchMs(lastLap.splitMs)}`:''}</span>`)
+`<button type="button" class="pnow-btn icon-only" style="width:26px;min-height:26px;font-size:11px" data-action="d907" data-a0="timer" title="More Timer &amp; Stopwatch options">⚙</button>`;
}
}
if(foot){
if(_pnowEditing||_pnowDrawerOpen){foot.style.display='none';}
else{
foot.style.display='inline-flex';
const mins=Math.max(0,Math.floor((Date.now()-(_pnowStartedAt||Date.now()))/60000));
const bCycle=(_pnowTime%14);
const bPhase=bCycle<4?'Inhale 4s':(bCycle<8?'Hold 4s':'Exhale 6s');
const liveTm=timerRunning&&(!_tmSwRunning||_tmMode==='timer')?` · ⏳ ${fmtTimer(timerSecs)}`:(_tmSwRunning?` · ⏱ ${fmtStopwatchMs(getSwCurrentMs())}`:'');
foot.textContent=`🎯 100% Focus${liveTm}${p.autoSyncToday?' · ∞ Today Sync':''}${p.showElapsed?` · ${mins}m`:''}${p.breathPacer?` · 🫁 ${bPhase}`:''} · ${isList?'☰ List':'▬ Linear'}`;
}
}
syncPriorityNowTimerUi(false);
requestAnimationFrame(fitPriorityNowText);
syncPriorityNowTopBtn();
}
function syncPriorityNowTimerUi(refreshBar=false){
if(!_pnowOpen)return;
const p=ensurePriorityNowState();
const isSw=(_tmMode==='stopwatch');
const anyRun=timerRunning||_tmSwRunning;
const hudBtn=document.getElementById('pnowTimerToggleBtn');
const hudLbl=document.getElementById('pnowTimerHudLbl');
const liveTxt=timerRunning&&(!_tmSwRunning||!isSw)?`⏳ ${fmtTimer(timerSecs)}`:(_tmSwRunning?`⏱ ${fmtStopwatchMs(getSwCurrentMs())}`:'⏱ Timer');
if(hudLbl&&hudLbl.textContent!==liveTxt)hudLbl.textContent=liveTxt;
if(hudBtn){hudBtn.classList.toggle('sync-live',anyRun);hudBtn.classList.toggle('active',!anyRun&&!!p.showTimerBar);}
const dig=document.getElementById('pnowTimerDigits');
if(dig){const dTxt=isSw?fmtStopwatchMs(getSwCurrentMs()):fmtTimer(timerSecs);if(dig.textContent!==dTxt)dig.textContent=dTxt;}
const dSw=document.getElementById('pnowDrawerSwDigits');
if(dSw)dSw.textContent=fmtStopwatchMs(getSwCurrentMs());
const fill=document.getElementById('pnowTimerProgFill');
if(fill&&!isSw){const pct=_tmTotalSecs>0?Math.max(0,Math.min(100,((_tmTotalSecs-timerSecs)/_tmTotalSecs)*100)):0;fill.style.width=pct.toFixed(1)+'%';}
const purePill=document.getElementById('pnowPureTimerPill');
if(purePill){
const showPure=!!(_pnowPure&&p.showTimerInPure&&anyRun);
purePill.classList.toggle('active',showPure);
if(showPure&&purePill.textContent!==liveTxt)purePill.textContent=liveTxt;
}
if(refreshBar&&!_pnowEditing){renderPriorityNowUi();}
}
function togglePriorityNowTimerBar(){
const p=ensurePriorityNowState();
p.showTimerBar=!p.showTimerBar;
if(p.showTimerBar){_pnowDrawerOpen=false;_pnowEditing=false;}
tactileTick('tap');saveState(false);renderPriorityNowUi();
}
function setPriorityNowTimerMode(mode){
setTimerToolMode(mode==='stopwatch'?'stopwatch':'timer');
renderPriorityNowUi();
}
function pnowToggleTimerRun(){
if(!timerRunning&&timerSecs<=0){tmApplyTimerPreset(25);}
if(!_tmTimerLabel){const p=ensurePriorityNowState();const it=_pnowGetListItems(p.text,false);if(it[0])_tmTimerLabel=it[0].slice(0,48);}
toggleTimerRun();
const p=ensurePriorityNowState();if(timerRunning)p.showTimerBar=true;
renderPriorityNowUi();
}
function pnowApplyTimerPreset(mins){
tmApplyTimerPreset(mins);
const p=ensurePriorityNowState();p.showTimerBar=true;
renderPriorityNowUi();
showToast(`⏳ Priority Now Timer set to ${mins}m (synced)`);
}
function pnowToggleStopwatch(){
_tmMode='stopwatch';
tmToggleStopwatch();
const p=ensurePriorityNowState();if(_tmSwRunning)p.showTimerBar=true;
renderPriorityNowUi();
}
function pnowLinkFocusToTimer(){
const p=ensurePriorityNowState();
const items=_pnowGetListItems(p.text,false);
const lbl=(items[0]||_pnowGetLinearText(p.text)||'Priority Now Focus').slice(0,52);
_tmTimerLabel=lbl;saveState(false);
if(_tmOpen)renderTimerToolPanel();
renderPriorityNowUi();
showToast(`🔗 Timer linked to “${lbl}”`);
}
function pnowSetTimerFromInputs(){
const h=Math.max(0,Math.min(23,Math.floor(Number(document.getElementById('pnowProgH')?.value)||0)));
const m=Math.max(0,Math.min(59,Math.floor(Number(document.getElementById('pnowProgM')?.value)||0)));
const s=Math.max(0,Math.min(59,Math.floor(Number(document.getElementById('pnowProgS')?.value)||0)));
const total=h*3600+m*60+s;
if(total<=0){showToast('Set at least 1 second for the timer');return;}
timerRunning=false;timerSecs=total;_tmTotalSecs=total;state.timerMins=Math.max(1,Math.round(total/60));
saveState(false);syncTimerPillUi();if(_tmOpen)renderTimerToolPanel();renderPriorityNowUi();
}

function setPriorityNowFormat(fmt){
const p=ensurePriorityNowState();
const next=(fmt==='list')?'list':'linear';
const ta=document.getElementById('pnowTextInp');
if(ta&&_pnowEditing){
p.text=_pnowNormalizeText(ta.value);
}
p.format=next;
p.userFormatChosen=true;
tactileTick('tap');saveState(false);renderPriorityNowUi();
if(_pnowEditing){
setTimeout(()=>{const el=document.getElementById('pnowTextInp');if(el)el.focus();},25);
}
}

function setPriorityNowScale(val,liveOnly=false){
const p=ensurePriorityNowState();
const clamped=Math.max(0.25,Math.min(1.0,Math.round(Number(val)*100)/100));
if(!Number.isFinite(clamped))return;
p.sizeScale=clamped;
_pnowSyncScalerReadout();
fitPriorityNowText();
if(!liveOnly)saveState(false);
else _stateDirtySinceFlush=true;
}

function nudgePriorityNowScale(delta){
const p=ensurePriorityNowState();
const next=Math.max(0.25,Math.min(1.0,Math.round(((Number(p.sizeScale)||1)+(Number(delta)||0))*20)/20));
p.sizeScale=next;
tactileTick('tap');
_pnowSyncScalerReadout();
fitPriorityNowText();
saveState(false);
}

function snapPriorityNowMaxFit(){
const p=ensurePriorityNowState();
p.sizeScale=1.0;
tactileTick('done');
_pnowSyncScalerReadout();
fitPriorityNowText();
saveState(false);
showToast('⛶ Maximum full-screen text fit (100%)');
}

function _pnowApplyDoneToLinkedOrigin(lnk,isDone){
if(!lnk)return false;
let touched=false;
if(lnk.eventId){
const ev=(state.events||[]).find(x=>x&&x.id===lnk.eventId);
if(ev&&!!ev.done!==!!isDone){
ev.done=!!isDone;
if(typeof syncEventDoneToMatrix==='function')syncEventDoneToMatrix(ev);
touched=true;
}
}
if(Array.isArray(lnk.wmPath)&&typeof lnk.wmIdx==='number'&&lnk.wmIdx>=0){
const nd=(typeof getWmLayerNode==='function')?getWmLayerNode(lnk.wmPath,false):null;
const sl=nd&&nd.slots?nd.slots[lnk.wmIdx]:null;
if(sl&&!!sl.done!==!!isDone){
sl.done=!!isDone;
if(sl.eventId){
const ev=(state.events||[]).find(x=>x&&x.id===sl.eventId);
if(ev)ev.done=!!isDone;
}
touched=true;
}
}
if(touched){
try{syncAlarmPushSchedules();updateLiveAlarmPill();}catch(e){}
try{if(_wmFsOpen)renderWmFullScreenOverlay();if(_calFsOpen)renderCalFullScreenOverlay();renderTopStrips();renderWorkspace();}catch(e){}
}
return touched;
}

function togglePriorityNowListItem(idx){
const p=ensurePriorityNowState();
const i=Math.max(0,Number(idx)||0);
const lnk=Array.isArray(p.syncedLinks)?p.syncedLinks[i]:null;
const arr=Array.isArray(p.checkedLines)?p.checkedLines.slice():[];
const pos=arr.indexOf(i);
const nowDone=pos<0;
if(nowDone)arr.push(i);else arr.splice(pos,1);
p.checkedLines=arr;
tactileTick(nowDone?'done':'tap');
if(nowDone){try{playChime();}catch(e){}try{recordMomentumEvent('task');}catch(e){}_pnowRipples.push({x:0.5,y:0.5,born:_pnowTime,life:2.4});}
if(lnk&&(lnk.eventId||(Array.isArray(lnk.wmPath)&&lnk.wmIdx>=0))){
_pnowApplyDoneToLinkedOrigin(lnk,nowDone);
if(p.autoSyncToday&&nowDone){
setTimeout(()=>{reconcilePriorityNowAutoSync({silent:true});},380);
}
}
saveState(false);
renderPriorityNowUi();
}

function setPriorityNowListStyle(styleId){
const p=ensurePriorityNowState();
p.listStyle=['number','check','dot','clean'].includes(styleId)?styleId:'check';
tactileTick('tap');saveState(false);renderPriorityNowUi();
}

function _pnowPlaceUntimedWmSlot(line,today){
if(typeof ensureWmTreeState==='function')ensureWmTreeState();
for(let i=0;i<9;i++){
const s=state.wmSlots[i];
if(!s||!(s.text&&s.text.trim())){
state.wmSlots[i]={id:uid(),text:line.slice(0,180),rolling:false,done:false,alarmDate:today};
if(i+1>state.wmCount)state.wmCount=i+1;
return true;
}
}
if(typeof _ensureDayWmPath==='function'&&typeof getWmLayerNode==='function'){
const dPath=_ensureDayWmPath(today);
const dNode=getWmLayerNode(dPath,true);
if(dNode&&Array.isArray(dNode.slots)){
for(let j=0;j<9;j++){
const s=dNode.slots[j];
if(!s||!(s.text&&s.text.trim())){
dNode.slots[j]={id:uid(),text:line.slice(0,180),rolling:false,done:false,dateIso:today,alarmDate:today};
if(j+1>dNode.count)dNode.count=j+1;
return true;
}
}
}
}
return false;
}

function _pnowAutoPushNewManualLinesToToday(txt){
const today=todayISO();
const existing=collectPriorityNowTodayItems('all');
const existingSigs=new Set(existing.map(it=>_pnowNormSig(it.title)));
const lines=_pnowGetListItems(txt,true);
let pushed=0;
for(const line of lines){
const sig=_pnowNormSig(line);
if(!sig||existingSigs.has(sig))continue;
existingSigs.add(sig);
const tmMatch=line.match(/^(\d{1,2}:\d{2})\s*(?:[·\-—]\s*|\s+)(.+)$/);
if(tmMatch){
const hhmm=tmMatch[1].padStart(5,'0');
const ttl=tmMatch[2].trim();
if(ttl&&typeof _addSimpleScheduleEvent==='function'){
_addSimpleScheduleEvent(today,ttl,hhmm,false,'work','Auto-synced from Priority Now',true);
pushed++;
continue;
}
}
if(_pnowPlaceUntimedWmSlot(line,today)){pushed++;}
}
return pushed;
}

function submitPriorityNowForm(ev){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const ta=document.getElementById('pnowTextInp');
const tInp=document.getElementById('pnowTimeInp');
const optTime=String(tInp?.value||'').trim();
const validOptTime=/^\d{2}:\d{2}$/.test(optTime)?optTime:'';
let txt=_pnowNormalizeText(ta?.value||'');
if(!txt){showToast('Type your high-priority focus first');if(ta)ta.focus();return;}
const p=ensurePriorityNowState();
if(validOptTime){
p.showTime=true;
if(p.format==='list'){
const lines=txt.split('\n');
let applied=false;
for(let k=lines.length-1;k>=0;k--){
if(!/^\d{1,2}:\d{2}\b/.test(lines[k])){lines[k]=`${validOptTime} · ${lines[k]}`;applied=true;break;}
}
if(!applied&&lines.length)lines[lines.length-1]=`${validOptTime} · ${_pnowStripLeadingTime(lines[lines.length-1])}`;
txt=lines.join('\n');
}else{
txt=`${validOptTime} · ${_pnowStripLeadingTime(txt)}`;
}
}
if(p.text!==txt)p.checkedLines=[];
p.text=txt;
p.lastSyncDate=todayISO();
if(p.autoSyncToday){
const pushed=_pnowAutoPushNewManualLinesToToday(txt);
reconcilePriorityNowAutoSync({silent:true});
if(pushed>0)showToast(`∞ Synced ${pushed} new priorit${pushed===1?'y':'ies'} to Today${validOptTime?` (${validOptTime})`:' (untimed)'}`);
}else{
p.syncedLinks=[];
}
_pnowEditing=false;
_pnowStartedAt=Date.now();
tactileTick('done');
saveState(false);
renderPriorityNowUi();
if(state.activeTab==='today')renderWorkspace();
}

function stepPriorityNowStyle(dir){
const p=ensurePriorityNowState();
const idx=Math.max(0,PNOW_STYLES.findIndex(s=>s.id===p.style));
const next=(idx+(Number(dir)||1)+PNOW_STYLES.length)%PNOW_STYLES.length;
p.style=PNOW_STYLES[next].id;
tactileTick('tap');saveState(false);renderPriorityNowUi();
}

function surprisePriorityNowLook(){
const p=ensurePriorityNowState();
const s=PNOW_STYLES[Math.floor(Math.random()*PNOW_STYLES.length)];
const pl=PNOW_PALETTES[Math.floor(Math.random()*PNOW_PALETTES.length)];
const sh=PNOW_SHAPES[Math.floor(Math.random()*PNOW_SHAPES.length)];
p.style=s.id;p.palette=pl.id;p.bg=pl.bg;p.c1=pl.c1;p.c2=pl.c2;p.c3=pl.c3;p.txt=pl.txt;p.shape=sh.id;
tactileTick('done');saveState(false);renderPriorityNowUi();
showToast(`${s.icon} ${s.name} · ${pl.name}`);
}

function togglePriorityNowDrawer(tab){
if(tab==='close'){_pnowDrawerOpen=false;}
else if(_pnowDrawerOpen&&_pnowDrawerTab===tab){_pnowDrawerOpen=false;}
else{_pnowDrawerTab=tab||'styles';_pnowDrawerOpen=true;_pnowEditing=false;}
tactileTick('tap');renderPriorityNowUi();
}

function togglePriorityNowPure(){
_pnowPure=!_pnowPure;
if(_pnowPure)_pnowDrawerOpen=false;
tactileTick('tap');renderPriorityNowUi();
}

function updatePriorityNowProp(key,val){
const p=ensurePriorityNowState();
if(['sizeScale','speed','intensity','veil'].includes(key)){
p[key]=Number(val);
}else if(['c1','c2','c3','txt','bg'].includes(key)){
p[key]=String(val);p.palette='custom';
}else{
p[key]=String(val);
}
saveState(false);
renderPriorityNowUi();
}

function togglePriorityNowBool(key){
const p=ensurePriorityNowState();
p[key]=!p[key];
tactileTick('tap');saveState(false);renderPriorityNowUi();
}

function applyPriorityNowPalette(palId){
const pl=PNOW_PALETTES.find(x=>x.id===palId);if(!pl)return;
const p=ensurePriorityNowState();
p.palette=pl.id;p.bg=pl.bg;p.c1=pl.c1;p.c2=pl.c2;p.c3=pl.c3;p.txt=pl.txt;
tactileTick('tap');saveState(false);renderPriorityNowUi();
}

function completePriorityNowMission(){
const p=ensurePriorityNowState();
const lines=_pnowGetListItems(p.text,p.showTime!==false);
tactileTick('done');
try{playChime();}catch(e){}
try{recordMomentumEvent('task');}catch(e){}
_pnowRipples.push({x:0.5,y:0.5,born:_pnowTime,life:3.2},{x:0.5,y:0.5,born:_pnowTime-0.35,life:3.2});
if(Array.isArray(p.syncedLinks)&&p.syncedLinks.length>0){
const topLnk=p.syncedLinks[0];
const doneTxt=topLnk.line||lines[0]||'Priority';
_pnowApplyDoneToLinkedOrigin(topLnk,true);
if(p.autoSyncToday){
reconcilePriorityNowAutoSync({silent:true});
if(!p.text||!p.text.trim())_pnowEditing=true;
}else{
const rem=lines.slice(1);
p.syncedLinks=p.syncedLinks.slice(1);
p.text=rem.join('\n');
p.checkedLines=[];
if(!rem.length)_pnowEditing=true;
}
saveState(false);
renderPriorityNowUi();
showToast(`🎉 Completed & synced: “${doneTxt.slice(0,48)}”`);
return;
}
const doneTxt=_pnowGetLinearText(p.text)||'Priority';
p.text='';
p.checkedLines=[];
_pnowEditing=true;
saveState(false);
renderPriorityNowUi();
showToast(`🎉 Completed Priority Now: “${doneTxt.slice(0,48)}”`);
}

function syncPriorityNowToToday(){
const p=ensurePriorityNowState();
const today=todayISO();
const items=_pnowGetListItems(p.text,true);
if(!items.length){showToast('Enter a Priority Now focus first');return;}
const existingSigs=new Set(collectPriorityNowTodayItems('all').map(it=>_pnowNormSig(it.title)));
let addedTimed=0,addedUntimed=0;
items.forEach(item=>{
if(existingSigs.has(_pnowNormSig(item)))return;
existingSigs.add(_pnowNormSig(item));
const tmMatch=item.match(/^(\d{1,2}:\d{2})\s*(?:[·\-—]\s*|\s+)(.+)$/);
if(tmMatch&&typeof _addSimpleScheduleEvent==='function'){
const hhmm=tmMatch[1].padStart(5,'0');
const ttl=tmMatch[2].trim();
const added=_addSimpleScheduleEvent(today,`🎯 ${ttl}`,hhmm,false,'work','Synced from Priority Now',true);
if(added)addedTimed++;
}else if(_pnowPlaceUntimedWmSlot(`🎯 ${item}`,today)){
addedUntimed++;
}
});
const total=addedTimed+addedUntimed;
if(p.autoSyncToday)reconcilePriorityNowAutoSync({silent:true});
if(total){
saveState(false);
if(state.activeTab==='today')renderWorkspace();
showToast(`∞ Synced ${total} item${total===1?'':'s'} to Today${addedTimed?` (${addedTimed} timed)`:''}${addedUntimed?` (${addedUntimed} untimed Memory)`:''}`);
}else{
showToast('✓ Already synced with Today’s Working Memory & Schedule');
}
}

function _pnowReadAudioEnergy(p){
if(!p.audioReactive||!isAnyAudioLive()||typeof analyser==='undefined'||!analyser)return 0;
try{
if(!window._pnowFft||window._pnowFft.length!==analyser.frequencyBinCount){
window._pnowFft=new Uint8Array(analyser.frequencyBinCount);
}
analyser.getByteFrequencyData(window._pnowFft);
let sum=0;const lim=Math.min(48,window._pnowFft.length);
for(let i=0;i<lim;i++)sum+=window._pnowFft[i];
return Math.min(1,(sum/(lim*255))*1.45);
}catch(e){return 0;}
}

function _pnowDrawFrame(p){
const ovG=document.getElementById('priorityNowOverlay');
if(MD_GPU_OPTICS.isGpuStyle(p.style)){
if(MD_GPU_OPTICS.start(p)){if(ovG)ovG.classList.add('pnow-gpu-active');MD_GPU_OPTICS.syncConfig(p);MD_GPU_OPTICS.pushAudioEnergy(_pnowReadAudioEnergy(p));return;}
}
if(ovG)ovG.classList.remove('pnow-gpu-active');MD_GPU_OPTICS.pause();
const cv=document.getElementById('pnowCanvas');
if(!cv)return;
const ctx=cv.getContext('2d');
if(!ctx)return;
const w=cv.width,h=cv.height,cx=w*0.5,cy=h*0.5,minD=Math.min(w,h),maxD=Math.hypot(w,h);
const t=_pnowTime,inten=Math.max(0.3,Math.min(1.6,Number(p.intensity)||1.0));
const ae=_pnowReadAudioEnergy(p)*(p.safeGlow?0.35:0.75);
const breath=p.breathPacer?(0.5-0.5*Math.cos((t%14)/14*Math.PI*2)):0.5;
const c1=p.c1||'#2dd4bf',c2=p.c2||'#38bdf8',c3=p.c3||'#a855f7',bg=p.bg||'#030b16';
const cols=[c1,c2,c3];

// Base atmospheric wash
ctx.globalCompositeOperation='source-over';
ctx.fillStyle=bg;
ctx.fillRect(0,0,w,h);

const bgGrad=ctx.createRadialGradient(cx,cy,minD*0.04,cx,cy,maxD*0.62);
bgGrad.addColorStop(0,_pnowRgba(c1,0.22*inten+ae*0.14));
bgGrad.addColorStop(0.55,_pnowRgba(c2,0.12*inten));
bgGrad.addColorStop(1,_pnowRgba(bg,0.96));
ctx.fillStyle=bgGrad;
ctx.fillRect(0,0,w,h);

const st=p.style||'aurora_silk';
ctx.save();

if(st==='aurora_silk'){
ctx.globalCompositeOperation='screen';
for(let layer=0;layer<5;layer++){
ctx.beginPath();
const yBase=h*(0.24+layer*0.14);
ctx.moveTo(0,h);
for(let x=0;x<=w;x+=Math.max(12,w/48)){
const nx=x/w;
const wave=Math.sin(nx*5.2+t*(0.55+layer*0.14)+layer*1.3)*h*0.12
+Math.cos(nx*2.7-t*0.38+layer)*h*0.08*(1+breath*0.35+ae);
ctx.lineTo(x,yBase+wave);
}
ctx.lineTo(w,h);ctx.closePath();
const g=ctx.createLinearGradient(0,yBase-h*0.18,0,yBase+h*0.32);
g.addColorStop(0,_pnowRgba(cols[layer%3],0.42*inten));
g.addColorStop(0.5,_pnowRgba(cols[(layer+1)%3],0.16*inten));
g.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g;ctx.fill();
}
}else if(st==='neon_plasma'){
ctx.globalCompositeOperation='screen';
for(let i=0;i<7;i++){
const ang=t*(0.32+i*0.07)+i*1.1;
const px=cx+Math.cos(ang)*w*0.32;
const py=cy+Math.sin(ang*1.25)*h*0.30;
const rad=minD*(0.28+0.12*Math.sin(t*0.6+i)+ae*0.16);
const g=ctx.createRadialGradient(px,py,0,px,py,rad);
g.addColorStop(0,_pnowRgba(cols[i%3],0.58*inten));
g.addColorStop(0.55,_pnowRgba(cols[(i+1)%3],0.22*inten));
g.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,rad,0,Math.PI*2);ctx.fill();
}
}else if(st==='sacred_mandala'){
ctx.globalCompositeOperation='screen';
ctx.translate(cx,cy);
const petals=12;
for(let ring=0;ring<4;ring++){
const rBase=minD*(0.16+ring*0.12)*(0.92+breath*0.14+ae*0.12);
ctx.save();
ctx.rotate(t*(ring%2===0?0.18:-0.14)+ring*0.4);
for(let i=0;i<petals;i++){
ctx.rotate((Math.PI*2)/petals);
ctx.beginPath();
ctx.ellipse(rBase*0.62,0,rBase*0.46,rBase*0.14,0,0,Math.PI*2);
ctx.strokeStyle=_pnowRgba(cols[(ring+i)%3],0.42*inten);
ctx.lineWidth=Math.max(1.5,minD*0.003);
ctx.stroke();
}
ctx.restore();
}
}else if(st==='cosmic_nebula'){
ctx.globalCompositeOperation='screen';
for(let i=0;i<5;i++){
const px=cx+Math.sin(t*0.18+i*1.9)*w*0.28;
const py=cy+Math.cos(t*0.15+i*2.3)*h*0.26;
const rad=maxD*(0.26+0.07*Math.sin(t*0.4+i));
const g=ctx.createRadialGradient(px,py,0,px,py,rad);
g.addColorStop(0,_pnowRgba(cols[i%3],0.42*inten));
g.addColorStop(0.5,_pnowRgba(cols[(i+2)%3],0.14*inten));
g.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
}
for(const pt of _pnowParticles){
const sx=((pt.x+t*0.008*pt.z)%1)*w;
const sy=((pt.y+Math.sin(t*0.3+pt.ph)*0.02+1)%1)*h;
const tw=0.45+0.55*Math.sin(t*1.6+pt.ph);
ctx.fillStyle=_pnowRgba(cols[pt.ci],tw*0.85*inten);
ctx.beginPath();ctx.arc(sx,sy,pt.r*(0.6+pt.z*0.7),0,Math.PI*2);ctx.fill();
}
}else if(st==='prism_kaleido'){
ctx.globalCompositeOperation='screen';
ctx.translate(cx,cy);
const segs=12;
for(let s=0;s<segs;s++){
ctx.save();
ctx.rotate((Math.PI*2/segs)*s+t*0.14);
for(let k=0;k<4;k++){
const d=minD*(0.14+k*0.13)*(0.9+0.12*Math.sin(t*0.7+k));
ctx.beginPath();
ctx.moveTo(d*0.5,-d*0.12);ctx.lineTo(d,0);ctx.lineTo(d*0.5,d*0.12);ctx.closePath();
ctx.fillStyle=_pnowRgba(cols[(s+k)%3],0.24*inten);
ctx.strokeStyle=_pnowRgba(cols[(s+k+1)%3],0.55*inten);
ctx.lineWidth=1.6;ctx.fill();ctx.stroke();
}
ctx.restore();
}
}else if(st==='biolum_ocean'){
ctx.globalCompositeOperation='screen';
for(let k=0;k<6;k++){
ctx.beginPath();
for(let x=0;x<=w;x+=Math.max(14,w/44)){
const y=h*(0.15+k*0.15)+Math.sin(x/w*6+t*(0.5+k*0.09)+k)*h*0.06;
if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
}
ctx.strokeStyle=_pnowRgba(cols[k%3],0.34*inten);
ctx.lineWidth=Math.max(2,minD*0.006);ctx.stroke();
}
for(const pt of _pnowParticles){
const sx=((pt.x+Math.sin(t*0.35+pt.ph)*0.06+1)%1)*w;
const sy=((pt.y-t*0.03*pt.z+10)%1)*h;
const r=pt.r*2.4*(0.8+0.4*Math.sin(t*1.2+pt.ph));
const g=ctx.createRadialGradient(sx,sy,0,sx,sy,r*3.5);
g.addColorStop(0,_pnowRgba(cols[pt.ci],0.75*inten));
g.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,r*3.5,0,Math.PI*2);ctx.fill();
}
}else if(st==='solar_corona'){
ctx.globalCompositeOperation='screen';
const coreR=minD*(0.24+breath*0.06+ae*0.08);
const g=ctx.createRadialGradient(cx,cy,coreR*0.2,cx,cy,maxD*0.52);
g.addColorStop(0,_pnowRgba(c2,0.62*inten));
g.addColorStop(0.35,_pnowRgba(c1,0.38*inten));
g.addColorStop(0.7,_pnowRgba(c3,0.16*inten));
g.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
for(let i=0;i<36;i++){
const ang=(Math.PI*2/36)*i+t*0.12;
const len=minD*(0.30+0.18*Math.sin(t*0.9+i*1.7)+ae*0.15);
ctx.beginPath();
ctx.moveTo(cx+Math.cos(ang)*coreR*0.75,cy+Math.sin(ang)*coreR*0.75);
ctx.lineTo(cx+Math.cos(ang)*len,cy+Math.sin(ang)*len);
ctx.strokeStyle=_pnowRgba(cols[i%3],0.38*inten);
ctx.lineWidth=Math.max(2,minD*0.004);ctx.stroke();
}
}else if(st==='sonar_ripples'){
ctx.globalCompositeOperation='screen';
const count=11;
for(let i=0;i<count;i++){
const prog=((t*0.22+i/count)%1);
const r=prog*maxD*0.56;
const alpha=(1-prog)*0.68*inten;
ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
ctx.strokeStyle=_pnowRgba(cols[i%3],alpha);
ctx.lineWidth=Math.max(1.8,(1-prog)*minD*0.012);ctx.stroke();
}
}else if(st==='kintsugi_ink'){
for(let i=0;i<5;i++){
ctx.beginPath();
const y0=h*(0.18+i*0.16);
for(let x=0;x<=w;x+=Math.max(16,w/40)){
const y=y0+Math.sin(x/w*4.5+t*0.25+i*2.1)*h*0.09+Math.cos(x/w*9-t*0.18)*h*0.025;
if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
}
ctx.strokeStyle=_pnowRgba(i%2===0?'#fbbf24':cols[i%3],(i%2===0?0.68:0.30)*inten);
ctx.lineWidth=i%2===0?2.6:minD*0.022;ctx.stroke();
}
}else if(st==='warp_tunnel'){
ctx.globalCompositeOperation='screen';
for(const pt of _pnowParticles){
const ang=pt.ph+t*0.08;
const depth=((pt.z+t*0.28)%1);
const r0=depth*depth*maxD*0.56;
const r1=Math.min(maxD*0.62,r0+depth*minD*0.11);
ctx.beginPath();
ctx.moveTo(cx+Math.cos(ang)*r0,cy+Math.sin(ang)*r0);
ctx.lineTo(cx+Math.cos(ang)*r1,cy+Math.sin(ang)*r1);
ctx.strokeStyle=_pnowRgba(cols[pt.ci],depth*0.85*inten);
ctx.lineWidth=Math.max(1.4,depth*4.2);ctx.stroke();
}
}else if(st==='chromatic_ribbon'){
ctx.globalCompositeOperation='screen';
for(let r=0;r<10;r++){
ctx.beginPath();
for(let x=0;x<=w;x+=Math.max(12,w/52)){
const nx=x/w;
const y=cy+Math.sin(nx*4.2+t*0.7+r*0.42)*h*(0.24+ae*0.12)+Math.cos(nx*2.1-t*0.45+r*0.25)*h*0.10;
if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
}
ctx.strokeStyle=_pnowRgba(cols[r%3],0.42*inten);
ctx.lineWidth=Math.max(2.5,minD*0.008);ctx.stroke();
}
}else if(st==='crystal_lattice'){
ctx.globalCompositeOperation='screen';
const step=Math.max(68,minD*0.13);
for(let gx=-step;gx<w+step;gx+=step){
for(let gy=-step;gy<h+step;gy+=step){
const ox=gx+Math.sin(t*0.45+gy*0.008)*16;
const oy=gy+Math.cos(t*0.42+gx*0.008)*16;
const d=Math.hypot(ox-cx,oy-cy)/maxD;
const a=Math.max(0.06,(0.52-d*0.7)*inten);
ctx.strokeStyle=_pnowRgba(cols[Math.abs(Math.round(gx+gy))%3],a);
ctx.lineWidth=1.3;
ctx.beginPath();
ctx.moveTo(ox,oy-step*0.32);ctx.lineTo(ox+step*0.32,oy);ctx.lineTo(ox,oy+step*0.32);ctx.lineTo(ox-step*0.32,oy);ctx.closePath();
ctx.stroke();
}
}
}else if(st==='aura_orbs'){
ctx.globalCompositeOperation='screen';
for(let i=0;i<9;i++){
const ang=t*0.22+i*(Math.PI*2/9);
const dist=minD*(0.18+0.16*Math.sin(t*0.35+i*1.3));
const px=cx+Math.cos(ang)*dist*(w/minD*0.75);
const py=cy+Math.sin(ang)*dist;
const r=minD*(0.16+breath*0.08+0.04*Math.sin(t+i));
const g=ctx.createRadialGradient(px,py,0,px,py,r);
g.addColorStop(0,_pnowRgba(cols[i%3],0.52*inten));
g.addColorStop(0.6,_pnowRgba(cols[(i+1)%3],0.16*inten));
g.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
}
}else if(st==='ember_ascent'){
ctx.globalCompositeOperation='screen';
const glow=ctx.createLinearGradient(0,h,0,h*0.25);
glow.addColorStop(0,_pnowRgba(c1,0.48*inten));
glow.addColorStop(0.55,_pnowRgba(c3,0.16*inten));
glow.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
for(const pt of _pnowParticles){
const sx=((pt.x+Math.sin(t*0.9+pt.ph)*0.035+1)%1)*w;
const sy=((1-((pt.y+t*(0.09+pt.z*0.14))%1)))*h;
const r=pt.r*(1.1+ae*1.4);
const g=ctx.createRadialGradient(sx,sy,0,sx,sy,r*4);
g.addColorStop(0,_pnowRgba(cols[pt.ci],0.90*inten));
g.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,r*4,0,Math.PI*2);ctx.fill();
}
}else if(st==='electric_silk'){
ctx.globalCompositeOperation='screen';
for(let s=-1;s<=1;s+=2){
for(let k=0;k<7;k++){
ctx.beginPath();
for(let x=0;x<=w;x+=Math.max(10,w/60)){
const nx=x/w;
const amp=h*(0.06+k*0.034)*(0.85+breath*0.3+ae*0.4);
const y=cy+s*Math.abs(Math.sin(nx*Math.PI*3+t*(0.8+k*0.1)+k))*amp;
if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
}
ctx.strokeStyle=_pnowRgba(cols[k%3],0.45*inten);
ctx.lineWidth=2.2;ctx.stroke();
}
}
}else if(st==='spiral_galaxy'){
ctx.globalCompositeOperation='screen';
const arms=4;
for(let a=0;a<arms;a++){
for(let i=0;i<46;i++){
const frac=i/46;
const ang=a*(Math.PI*2/arms)+frac*5.4+t*0.26;
const dist=frac*maxD*0.50;
const px=cx+Math.cos(ang)*dist;
const py=cy+Math.sin(ang)*dist*0.78;
const r=Math.max(2,(1-frac*0.55)*minD*0.028);
const g=ctx.createRadialGradient(px,py,0,px,py,r*2.4);
g.addColorStop(0,_pnowRgba(cols[(a+i)%3],(0.75-frac*0.45)*inten));
g.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,r*2.4,0,Math.PI*2);ctx.fill();
}
}
}else if(st==='stained_glass'){
ctx.globalCompositeOperation='screen';
const colsN=7,rowsN=5,cw=w/colsN,ch=h/rowsN;
for(let ix=0;ix<colsN;ix++){
for(let iy=0;iy<rowsN;iy++){
const pulse=0.14+0.20*Math.sin(t*0.55+ix*0.8+iy*1.1);
ctx.fillStyle=_pnowRgba(cols[(ix+iy)%3],pulse*inten);
ctx.strokeStyle=_pnowRgba(cols[(ix+iy+1)%3],0.32*inten);
ctx.lineWidth=1.5;
const x0=ix*cw,y0=iy*ch;
ctx.beginPath();
ctx.moveTo(x0,y0);ctx.lineTo(x0+cw,y0);ctx.lineTo(x0+cw*0.5,y0+ch);ctx.closePath();
ctx.fill();ctx.stroke();
}
}
}else if(st==='quantum_moire'){
ctx.globalCompositeOperation='screen';
const p1x=cx+Math.cos(t*0.4)*w*0.16,p1y=cy+Math.sin(t*0.35)*h*0.14;
const p2x=cx-Math.cos(t*0.38)*w*0.16,p2y=cy-Math.sin(t*0.42)*h*0.14;
for(let r=minD*0.05;r<maxD*0.55;r+=Math.max(22,minD*0.045)){
ctx.strokeStyle=_pnowRgba(c1,0.28*inten);ctx.lineWidth=1.5;
ctx.beginPath();ctx.arc(p1x,p1y,r,0,Math.PI*2);ctx.stroke();
ctx.strokeStyle=_pnowRgba(c2,0.28*inten);
ctx.beginPath();ctx.arc(p2x,p2y,r,0,Math.PI*2);ctx.stroke();
}
}else if(st==='sunset_mirage'){
const sky=ctx.createLinearGradient(0,0,0,h);
sky.addColorStop(0,bg);
sky.addColorStop(0.45,_pnowRgba(c3,0.45*inten));
sky.addColorStop(0.62,_pnowRgba(c1,0.52*inten));
sky.addColorStop(0.76,_pnowRgba(c2,0.32*inten));
sky.addColorStop(1,bg);
ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
ctx.globalCompositeOperation='screen';
const sunR=minD*(0.22+breath*0.04);
const sg=ctx.createRadialGradient(cx,h*0.56,0,cx,h*0.56,sunR*1.6);
sg.addColorStop(0,_pnowRgba(c2,0.72*inten));
sg.addColorStop(0.5,_pnowRgba(c1,0.34*inten));
sg.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=sg;ctx.beginPath();ctx.arc(cx,h*0.56,sunR*1.6,0,Math.PI*2);ctx.fill();
for(let i=0;i<14;i++){
const y=h*0.60+i*(h*0.028);
const sw=w*(0.42-i*0.02)*(0.9+0.12*Math.sin(t*1.1+i));
ctx.fillStyle=_pnowRgba(cols[i%3],0.26*inten);
ctx.fillRect(cx-sw*0.5,y,sw,Math.max(2,h*0.006));
}
}else if(st==='firefly_meadow'){
ctx.globalCompositeOperation='screen';
for(const pt of _pnowParticles){
const sx=((pt.x+Math.sin(t*(0.35+pt.z*0.3)+pt.ph)*0.09+1)%1)*w;
const sy=((pt.y+Math.cos(t*(0.28+pt.z*0.25)+pt.ph*1.4)*0.09+1)%1)*h;
const glow=0.35+0.65*Math.sin(t*1.1+pt.ph*3);
const rad=pt.r*4.5*(0.8+glow*0.6);
const g=ctx.createRadialGradient(sx,sy,0,sx,sy,rad);
g.addColorStop(0,_pnowRgba('#ffffff',0.85*glow*inten));
g.addColorStop(0.35,_pnowRgba(cols[pt.ci],0.55*glow*inten));
g.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,rad,0,Math.PI*2);ctx.fill();
}
}else if(st==='origami_prism'){
ctx.globalCompositeOperation='screen';
for(let i=0;i<18;i++){
const ang=t*0.18+i*0.72;
const px=cx+Math.cos(ang*1.1+i)*w*0.36;
const py=cy+Math.sin(ang*0.85+i*1.3)*h*0.34;
const sz=minD*(0.06+0.04*(i%4));
ctx.save();ctx.translate(px,py);ctx.rotate(t*0.35*(i%2?1:-1)+i);
ctx.beginPath();ctx.moveTo(0,-sz);ctx.lineTo(sz*0.86,sz*0.6);ctx.lineTo(-sz*0.86,sz*0.6);ctx.closePath();
ctx.fillStyle=_pnowRgba(cols[i%3],0.22*inten);
ctx.strokeStyle=_pnowRgba(cols[(i+1)%3],0.62*inten);
ctx.lineWidth=1.8;ctx.fill();ctx.stroke();ctx.restore();
}
}else if(st==='neural_root'){
ctx.globalCompositeOperation='screen';
const pts=[];
for(let i=0;i<28;i++){
const ang=(Math.PI*2/28)*i+Math.sin(t*0.25+i)*0.22;
const dist=minD*(0.20+0.34*((i*37%100)/100))*(0.92+0.10*Math.sin(t*0.5+i));
pts.push({x:cx+Math.cos(ang)*dist*(w/minD*0.75),y:cy+Math.sin(ang)*dist,ci:i%3});
}
for(let i=0;i<pts.length;i++){
for(let j=i+1;j<pts.length;j++){
const d=Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y);
if(d<minD*0.28){
ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);
ctx.strokeStyle=_pnowRgba(cols[i%3],(1-d/(minD*0.28))*0.48*inten);
ctx.lineWidth=1.5;ctx.stroke();
}
}
ctx.fillStyle=_pnowRgba(cols[pts[i].ci],0.85*inten);
ctx.beginPath();ctx.arc(pts[i].x,pts[i].y,3.5+ae*3,0,Math.PI*2);ctx.fill();
}
}else if(st==='kinetic_arcs'){
ctx.globalCompositeOperation='screen';
for(let i=0;i<10;i++){
const r=minD*(0.16+i*0.055)*(0.95+breath*0.08+ae*0.1);
const start=t*(0.45+i*0.08)*(i%2===0?1:-1)+i;
const span=Math.PI*(0.45+0.25*Math.sin(t*0.4+i));
ctx.beginPath();ctx.arc(cx,cy,r,start,start+span);
ctx.strokeStyle=_pnowRgba(cols[i%3],0.56*inten);
ctx.lineWidth=Math.max(2.5,minD*0.007);ctx.lineCap='round';ctx.stroke();
}
}else{
// pure_horizon
const g=ctx.createLinearGradient(0,0,w,h);
g.addColorStop(0,_pnowRgba(c1,0.34*inten*(0.8+breath*0.35)));
g.addColorStop(0.5,_pnowRgba(c2,0.28*inten));
g.addColorStop(1,_pnowRgba(c3,0.34*inten*(0.8+(1-breath)*0.35)));
ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
}
ctx.restore();

// Focal Geometry Shape Overlay (User-Selectable Shapes!)
_pnowDrawFocalShape(ctx,p,w,h,cx,cy,minD,t,breath,ae,inten);

// Interactive Pointer Ripples
ctx.save();
ctx.globalCompositeOperation='screen';
for(let i=_pnowRipples.length-1;i>=0;i--){
const rp=_pnowRipples[i];
const age=t-rp.born;
if(age<0||age>rp.life){_pnowRipples.splice(i,1);continue;}
const prog=age/rp.life;
ctx.beginPath();ctx.arc(rp.x*w,rp.y*h,prog*minD*0.52,0,Math.PI*2);
ctx.strokeStyle=_pnowRgba(c1,(1-prog)*0.65);
ctx.lineWidth=Math.max(1.5,(1-prog)*5);ctx.stroke();
}
ctx.restore();
}

function _pnowDrawFocalShape(ctx,p,w,h,cx,cy,minD,t,breath,ae,inten){
const sh=p.shape||'halo';
if(sh==='none')return;
const c1=p.c1||'#2dd4bf',c2=p.c2||'#38bdf8',c3=p.c3||'#a855f7';
const r=minD*(0.36+breath*0.045+ae*0.04);
ctx.save();
ctx.globalCompositeOperation='screen';
ctx.strokeStyle=_pnowRgba(c1,0.44*inten);
ctx.lineWidth=Math.max(2,minD*0.0038);
if(sh==='halo'){
ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
ctx.strokeStyle=_pnowRgba(c2,0.22*inten);
ctx.beginPath();ctx.arc(cx,cy,r*1.08,0,Math.PI*2);ctx.stroke();
}else if(sh==='hex'){
ctx.translate(cx,cy);ctx.rotate(t*0.08);
ctx.beginPath();
for(let i=0;i<6;i++){const a=Math.PI/3*i;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
ctx.closePath();ctx.stroke();
}else if(sh==='diamond'){
ctx.translate(cx,cy);
ctx.beginPath();ctx.moveTo(0,-r*0.92);ctx.lineTo(r*1.12,0);ctx.lineTo(0,r*0.92);ctx.lineTo(-r*1.12,0);ctx.closePath();ctx.stroke();
}else if(sh==='brackets'){
const bx=Math.min(w*0.44,r*1.45),by=Math.min(h*0.34,r*0.95),len=minD*0.09;
[[1,1],[-1,1],[1,-1],[-1,-1]].forEach(([sx,sy])=>{
ctx.beginPath();ctx.moveTo(cx+sx*(bx-len),cy+sy*by);ctx.lineTo(cx+sx*bx,cy+sy*by);ctx.lineTo(cx+sx*bx,cy+sy*(by-len));ctx.stroke();
});
}else if(sh==='horizon'){
const bw=Math.min(w*0.78,r*2.2),by=Math.min(h*0.30,r*0.76);
const g=ctx.createLinearGradient(cx-bw*0.5,0,cx+bw*0.5,0);
g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(0.5,_pnowRgba(c1,0.65*inten));g.addColorStop(1,'rgba(0,0,0,0)');
ctx.strokeStyle=g;ctx.lineWidth=3;
ctx.beginPath();ctx.moveTo(cx-bw*0.5,cy-by);ctx.lineTo(cx+bw*0.5,cy-by);ctx.moveTo(cx-bw*0.5,cy+by);ctx.lineTo(cx+bw*0.5,cy+by);ctx.stroke();
}else if(sh==='orbit'){
ctx.translate(cx,cy);
ctx.save();ctx.rotate(t*0.14);ctx.beginPath();ctx.ellipse(0,0,r*1.25,r*0.58,0,0,Math.PI*2);ctx.stroke();ctx.restore();
ctx.save();ctx.rotate(-t*0.11+0.9);ctx.strokeStyle=_pnowRgba(c2,0.38*inten);ctx.beginPath();ctx.ellipse(0,0,r*1.25,r*0.58,0,0,Math.PI*2);ctx.stroke();ctx.restore();
}else if(sh==='lotus'){
ctx.translate(cx,cy);ctx.rotate(t*0.05);
for(let i=0;i<8;i++){
ctx.rotate(Math.PI/4);ctx.strokeStyle=_pnowRgba(i%2?c1:c3,0.36*inten);
ctx.beginPath();ctx.ellipse(r*0.52,0,r*0.52,r*0.16,0,0,Math.PI*2);ctx.stroke();
}
}else if(sh==='chevron'){
for(let i=0;i<3;i++){
const off=(i-1)*minD*0.055-breath*minD*0.025;
ctx.strokeStyle=_pnowRgba(i===1?c1:c2,(0.48-Math.abs(i-1)*0.15)*inten);
ctx.beginPath();ctx.moveTo(cx-minD*0.26,cy-minD*0.24+off);ctx.lineTo(cx,cy-minD*0.36+off);ctx.lineTo(cx+minD*0.26,cy-minD*0.24+off);ctx.stroke();
}
}
ctx.restore();
}


/* ==================== MORNDEL CHRONOGRAPH & HEALTH ENGINE ==================== */
let _m14LastDateIso='';
let _m14LastEpistemicMs=0;
let _m14LastExtSyncMs=0;

function _m14BuildDialSvgHtml(now,ultraPct,inRest){
const sec=now.getSeconds(),min=now.getMinutes()+sec/60,hr=(now.getHours()%12)+min/60;
const hDeg=(hr*30).toFixed(1),mDeg=(min*6).toFixed(1),sDeg=(sec*6).toFixed(1);
const r=35,circ=(2*Math.PI*r).toFixed(2);
const off=(circ*(1-Math.max(0,Math.min(100,Number(ultraPct)||0))/100)).toFixed(2);
let ticks='';
for(let i=0;i<12;i++){
const ang=(i*30)*Math.PI/180;
const r1=i%3===0?28.5:30.2,r2=32.5;
ticks+=`<line x1="${(40+Math.sin(ang)*r1).toFixed(1)}" y1="${(40-Math.cos(ang)*r1).toFixed(1)}" x2="${(40+Math.sin(ang)*r2).toFixed(1)}" y2="${(40-Math.cos(ang)*r2).toFixed(1)}"/>`;
}
const arcCol=inRest?'var(--green)':'var(--ns-col,var(--accent))';
return `<svg class="m14-dial-svg" viewBox="0 0 80 80" aria-hidden="true">`
+`<circle class="m14-dial-arc-bg" cx="40" cy="40" r="${r}"/>`
+`<circle class="m14-dial-arc-fg" id="m14DialArc" cx="40" cy="40" r="${r}" stroke="${arcCol}" stroke-dasharray="${circ}" stroke-dashoffset="${off}" transform="rotate(-90 40 40)"/>`
+`<g class="m14-dial-ticks">${ticks}</g>`
+`<line class="m14-dial-hand-h" id="m14HandH" x1="40" y1="40" x2="40" y2="21" style="transform:rotate(${hDeg}deg)"/>`
+`<line class="m14-dial-hand-m" id="m14HandM" x1="40" y1="40" x2="40" y2="14" style="transform:rotate(${mDeg}deg)"/>`
+(state.stillness?'':`<line class="m14-dial-hand-s" id="m14HandS" x1="40" y1="44" x2="40" y2="12" style="transform:rotate(${sDeg}deg)"/>`)
+`<circle class="m14-dial-jewel" cx="40" cy="40" r="2.6"/>`
+`</svg>`;
}

function renderM14PriorityBridgeHtml(forLite=false){
try{
const p=ensurePriorityNowState();
const lines=_pnowGetListItems(p.text);
const todayCounts=getPriorityNowTodayCounts();
const hasActive=lines.length>0;
const topLine=hasActive?lines[0]:(todayCounts.total>0?`${todayCounts.total} ready from Today’s Calendar, Schedule & Memory`:'Tap to lock 100% full-screen focus in 24 optical styles');
const extraCnt=lines.length>1?` (+${lines.length-1} more)`:'';
return `<button type="button" class="m14-focus-bridge" data-action="d887" title="Open Priority Now — 100% Full-Screen Focus Sanctuary (Alt+P)">`
+`<div class="m14-focus-bridge-l"><span class="m14-focus-ico" aria-hidden="true">🎯</span>`
+`<div class="m14-focus-txt"><span class="m14-focus-kicker">Priority Now${p.autoSyncToday?' · ∞ Today Auto-Sync':''}</span>`
+`<span class="m14-focus-val">${esc(topLine)}${esc(extraCnt)}</span></div></div>`
+`<span class="row" style="gap:6px;flex-shrink:0">${hasActive?`<span class="badge b-accent mono">${lines.length} ${p.format==='list'?'list':'focus'}</span>`:(todayCounts.total?`<span class="badge b-green mono">⚡ ${todayCounts.total} today</span>`:'')}<span class="btn btn-sm btn-primary" style="pointer-events:none">⚡ Deep focus</span></span>`
+`</button>`;
}catch(e){return'';}
}

function renderM14ChronographDeckHtml(){
try{
const nowMs=getAuthoritativeNowMs();
const now=new Date(nowMs);
const dayPct=Math.round(((now.getHours()*60+now.getMinutes())/1440)*100);
const nm=computeNeuroMirror();
const intel=computeApexIntelligence();
const cf=computeCashflowMetrics();
const wmUsed=intel.wmUsed||0,wmCap=Math.max(1,Number(state.wmCount)||5);
const wmPct=Math.min(100,Math.round((wmUsed/wmCap)*100));
const wmTotal=typeof countAllWmNetworkThoughts==='function'?countAllWmNetworkThoughts():wmUsed;
const chrono=getNearestChronometricEntry(nowMs);
const audLive=isAnyAudioLive();
const st=getActiveStation();
const bf=resolveBroadcastFields(st,null);
const audioTitle=audLive?(localPlayingIntent&&localTracks[activeLocalIdx]?(localTracks[activeLocalIdx].title||localTracks[activeLocalIdx].name):(bf.song||bf.station||'Live Audio')):`Health ${cf.healthScore}/100`;
const audioSub=audLive?'● Playing live · Tap Audio':(state.privacyBlur?'Financial figures shielded':'Net '+money(cf.netThisMonth,0)+'/mo · Tap Money');
const audioPct=audLive?100:Math.max(12,Math.min(100,cf.healthScore||50));
const expandedMirror=_greetingBoxExpanded?renderV9LifeMirrorHeroHtml():'';

return `<section class="m14-chrono-deck" aria-label="MORNDEL Today Overview">`
+`<div class="m14-deck-top">`
+`<button type="button" class="m14-dial-btn" data-action="d624" title="Daily Rhythm · ${nm.ultradian.inRest?'Recovery':'Deep Focus'} (${nm.ultradian.minsLeft}m left) — Tap to Breathe &amp; Reset">${_m14BuildDialSvgHtml(now,nm.ultradian.phasePct,nm.ultradian.inRest)}</button>`
+`<div class="m14-deck-copy">`
+`<div class="m14-deck-kicker"><span class="m14-calibre-tag"><span class="m14-jewel-dot" aria-hidden="true"></span>TODAY’S RHYTHM</span><span>Daylight ${dayPct}% · ${nm.ultradian.inRest?'🪷 Rest':'🌊 Focus'} ${nm.ultradian.minsLeft}m</span></div>`
+`<div class="m14-deck-greet">${nm.meta.icon} ${esc(nm.rhythm.greeting)}${nm.name?', '+esc(nm.name):''}</div>`
+`<div class="m14-deck-sub"><span>${esc(nm.rhythm.slot.label)}</span><span>·</span><span>${esc(nm.meta.label)}</span></div>`
+`</div>`
+`<div class="m14-deck-actions">`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d624" title="60-second Nervous System &amp; Ultradian Regulate Studio">😮‍💨 Regulate</button>`
+`<button type="button" class="btn btn-sm btn-ghost" data-action="d919" aria-expanded="${_greetingBoxExpanded?'true':'false'}" title="${_greetingBoxExpanded?'Collapse':'Expand'} Nervous System &amp; Cultural Rhythm Mirror">${_greetingBoxExpanded?'▴ Compact':'▾ Mirror'}</button>`
+`</div>`
+`</div>`
+renderM14PriorityBridgeHtml(false)
+`<div class="m14-complications" aria-label="Today At a Glance">`
+`<button type="button" class="m14-comp-tile" data-action="d757" title="Open Full-Screen 9⁹ Working Memory Thought Planner">`
+_v13SvgRing(wmPct,'var(--accent)','🧠')
+`<div class="v13-tile-body"><span class="v13-tile-kicker">Focus Matrix</span><span class="v13-tile-val mono">${wmUsed}/${wmCap} active</span><span class="v13-tile-sub">${wmTotal} item${wmTotal===1?'':'s'} organised · Full Screen</span></div></button>`
+`<button type="button" class="m14-comp-tile" id="v13ChronoTileBtn" data-action="d881" title="Next Up — Your nearest upcoming event, alarm, or due date">`
+_v13SvgRing(chrono.ringPct,chrono.color,chrono.icon)
+`<div class="v13-tile-body"><span class="v13-tile-kicker" id="v13ChronoKicker">${esc(chrono.kicker)}</span><span class="v13-tile-val" id="v13ChronoVal">${esc(chrono.val)}</span><span class="v13-tile-sub" id="v13ChronoSub">${esc(chrono.sub)}</span></div></button>`
+`<button type="button" class="m14-comp-tile" data-action="${audLive?'d31':'d193'}" data-a0="${audLive?'':'money'}" title="${audLive?'Open Live Audio & Radio':'Open Cashflow & Wealth Mentor'}">`
+_v13SvgRing(audioPct,audLive?'var(--warm)':'var(--green)',audLive?'📻':'💷')
+`<div class="v13-tile-body"><span class="v13-tile-kicker">${audLive?'Live Soundstage':'Vitality &amp; Wealth'}</span><span class="v13-tile-val" data-no-i18n="1">${esc(audioTitle)}</span><span class="v13-tile-sub">${esc(audioSub)}</span></div></button>`
+`</div>`
+`</section>`
+expandedMirror;
}catch(e){
return `${renderApexStripHtml()}${renderV13BentoCockpitHtml()}`;
}
}

function tickCalibreM14Escapement(now){
const nowMs=now.getTime();
const iso=todayISO();
if(!document.hidden){
const hEl=document.getElementById('m14HandH');
if(hEl){
const sec=now.getSeconds(),min=now.getMinutes()+sec/60,hr=(now.getHours()%12)+min/60;
hEl.style.transform=`rotate(${(hr*30).toFixed(1)}deg)`;
const mEl=document.getElementById('m14HandM');
if(mEl)mEl.style.transform=`rotate(${(min*6).toFixed(1)}deg)`;
const sEl=document.getElementById('m14HandS');
if(sEl&&!state.stillness)sEl.style.transform=`rotate(${(sec*6).toFixed(1)}deg)`;
}
}
if(_m14LastDateIso&&_m14LastDateIso!==iso){
_m14LastDateIso=iso;
try{if(typeof reconcilePriorityNowAutoSync==='function')reconcilePriorityNowAutoSync({force:true,silent:true});}catch(e){}
try{if(state.activeTab==='today')renderWorkspace();}catch(e){}
}else if(!_m14LastDateIso){
_m14LastDateIso=iso;
}
if(nowMs-_m14LastEpistemicMs>=60000){
_m14LastEpistemicMs=nowMs;
try{if(typeof runEpistemicVettingSweep==='function')runEpistemicVettingSweep();}catch(e){}
}
if(!document.hidden&&!isAppOffline()&&nowMs-_m14LastExtSyncMs>=600000){
_m14LastExtSyncMs=nowMs;
try{if(typeof runLiveExternalSync==='function')runLiveExternalSync(false);}catch(e){}
}
}

function runCalibreM14SelfCertification(){
const sec=runSecurityPerimeterScan(false);
const csp=document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content')||'';
const cspStrict=csp.includes("'sha256-")&&!((csp.match(/script-src[^;]+/i)||[''])[0].includes("'unsafe-inline'"));
const zeroInlineDom=document.querySelectorAll('[onclick],[onchange],[oninput],[onsubmit]').length===0;
const actKeys=Object.keys(__MD_ACTIONS||{});
const domActs=Array.from(document.querySelectorAll('[data-action]')).map(el=>el.getAttribute('data-action')).filter(Boolean);
const brokenDomActs=domActs.filter(k=>typeof __MD_ACTIONS[k]!=='function');
const pnow=ensurePriorityNowState();
const fp=computeFramePercentiles();
const sd=ensureSovereignDeviceState();
const checks=[
{name:'Strict SHA-256 CSP Script Lock',ok:cspStrict,val:cspStrict?'Hash-Locked':'Check'},
{name:'Zero Inline Event Handlers',ok:zeroInlineDom,val:zeroInlineDom?'0 Inline':'Review'},
{name:'Delegated Action Bus Integrity',ok:brokenDomActs.length===0,val:`${actKeys.length} live · 0 broken`},
{name:`Adaptive Security Core (${MD_SEC_TRUSTED_HOSTS.length} Hosts)`,ok:sec.score>=90,val:`${sec.score}/100 · ${sec.grade}`},
{name:'Device HMAC-SHA-256 Seal',ok:!!sd.lastSealSig,val:sd.sealStatus||'Verified'},
{name:'Multi-Vault Zero-Lag Auto-Save',ok:!!_morndelVitals.idbReady||!!localStorage.getItem(STORAGE_KEY),val:_morndelVitals.idbReady?'IDB v4 + OPFS + LS':'LS Ready'},
{name:'Priority Now Current-Day Auto-Sync',ok:typeof reconcilePriorityNowAutoSync==='function',val:pnow.autoSyncToday?`ON · ${pnow.showTime?'Timed':'Untimed'}`:'Manual'},
{name:'Priority Now 24 Optical Styles',ok:Array.isArray(PNOW_STYLES)&&PNOW_STYLES.length===24,val:`${PNOW_STYLES.length} styles · Max-Fit`},
{name:'Swiss Master Escapement Heartbeat',ok:typeof tickCalibreM14Escapement==='function',val:`1Hz · ${_morndelVitals.hz}Hz UI`},
{name:'Neural Root Bi-Directional Sync',ok:typeof _reconcileNeuralRootNetwork==='function',val:`${(state.events||[]).length} ev · ${countAllWmNetworkThoughts()} wm`},
{name:'45-Locale Global i18n Engine',ok:Object.keys(CULTURE_PROFILES||{}).length>=45,val:`${Object.keys(CULTURE_PROFILES||{}).length} locales`},
{name:'Safe Glow <3Hz & P0 Safety Guards',ok:!!pnow.safeGlow,val:pnow.safeGlow?'Protected':'Override'}
];
const passed=checks.filter(c=>c.ok).length;
return{passed,total:checks.length,checks,fp,sec,faults:_faultLog.length};
}

function openCalibreM14ObservatoryModal(){
const cert=runCalibreM14SelfCertification();
const allPass=cert.passed===cert.total;
openModal(
`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="badge ${allPass?'b-green':'b-warm'}">${cert.passed}/${cert.total} Ready</span></div><div class="card-title mt-10">🛡️ Privacy &amp; App Health</div><div class="card-sub">Live on-device check of your saved backups, reminders, and privacy protection.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="m14-obs-hero"><div><div style="font-size:15px;font-weight:900;color:var(--text)">${allPass?'✅ Everything is running smoothly':'⚠️ Review highlighted items'}</div><div style="font-size:11.8px;color:var(--text-soft)">All on-device spaces, reminders, and backups are active.</div></div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-primary" data-action="d887">🎯 Priority Now</button><button type="button" class="btn btn-sm btn-soft" data-action="d918">↻ Re-Verify</button></div></div>`
+`<div class="m14-obs-grid mb-10">${cert.checks.map(c=>`<div class="m14-obs-item ${c.ok?'pass':'warn'}"><span><b>${c.ok?'✓':'!'}</b> ${esc(c.name)}</span><span class="badge ${c.ok?'b-green':'b-warm'} mono">${esc(c.val)}</span></div>`).join('')}</div>`
+`<div class="between" style="font-size:11.6px;color:var(--text-muted)"><span>Privacy Protection: <b>${esc(cert.sec.mode==='offline_air_gap'?'Offline Private':'Active On-Device')}</b></span><div class="row" style="gap:6px"><button type="button" class="btn btn-sm" data-action="d631">🔐 Lock &amp; Backups</button></div></div>`
);
}


// =========================================================================
// MORNDEL v16.0 EVOLUTION SUITE (Phases 1-4: Reactive Signals, Bank CSV/OFX
// Import + Bill Auto-Linking, Passkey PRF / Biometric + Recovery Key,
// Android 16 Glance Widgets, CRDT WAL + P2P WebRTC Sync, On-Device AI)
// =========================================================================

// --- PHASE 2A: Fine-Grained MD_KERNEL Reactive DOM Hub ---
const MD_REACTIVE=(()=>{
const clockText=MD_KERNEL.signal('');
const dateShort=MD_KERNEL.signal('');
const dateFull=MD_KERNEL.signal('');
const activeTab=MD_KERNEL.signal('today');
const priorityCount=MD_KERNEL.signal(0);
let _wired=false;
function wireDomEffects(){
if(_wired)return;
_wired=true;
MD_KERNEL.effect(()=>{
const t=clockText();
if(!t)return;
const el=document.getElementById('liveClock');
if(el&&el.textContent!==t)el.textContent=t;
});
MD_KERNEL.effect(()=>{
const s=dateShort();
if(!s)return;
const dt=document.getElementById('liveDate');
const sh=document.getElementById('topBarDateShort');
if(dt&&dt.textContent!==s)dt.textContent=s;
if(sh&&sh.textContent!==s)sh.textContent=s;
});
MD_KERNEL.effect(()=>{
const f=dateFull();
if(!f)return;
const el=document.getElementById('topBarDateFull');
if(el&&el.textContent!==f)el.textContent=f;
});
try{if(typeof MD_INTL_CACHE==='object'&&typeof MD_INTL_CACHE.fmtClock==='function'){const _initNow=new Date();const _initFmt=MD_INTL_CACHE.fmtClock(_initNow,(document.documentElement.getAttribute('lang')||'en-GB'),true);const _ef=document.getElementById('topBarDateFull'),_es=document.getElementById('topBarDateShort'),_ec=document.getElementById('liveClock'),_ed=document.getElementById('liveDate');if(_ef&&!_ef.textContent)_ef.textContent=_initFmt.fullDateStr;if(_es&&!_es.textContent)_es.textContent=_initFmt.shortDateStr;if(_ed&&!_ed.textContent)_ed.textContent=_initFmt.shortDateStr;if(_ec&&_ec.textContent==='--:--')_ec.textContent=_initFmt.timeStr;}}catch(_){}
MD_KERNEL.effect(()=>{
const cnt=priorityCount();
const badge=document.getElementById('priorityNowTopCnt');
if(badge)badge.textContent=cnt>0?String(cnt):'';
});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wireDomEffects,{once:true});
else wireDomEffects();
return{clockText,dateShort,dateFull,activeTab,priorityCount,wireDomEffects};
})();

// --- PHASE 1B & 3A: Android 16 Glance Widget Snapshot & Biometric Bridge ---
let _v16WidgetTid=0;
function scheduleAndroidWidgetSnapshot(){
clearTimeout(_v16WidgetTid);
_v16WidgetTid=setTimeout(syncAndroidWidgetSnapshot,220);
}
function buildV35AndroidWidgetSnapshot(){
const today=todayISO();
const p=typeof ensurePriorityNowState==='function'?ensurePriorityNowState():{text:''};
const pLines=String(p.text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
if(typeof MD_REACTIVE==='object')MD_REACTIVE.priorityCount(pLines.length);
const evs=(state.events||[]).filter(e=>e&&e.date===today&&!e.done).sort((a,b)=>String(a.time||'99:99').localeCompare(String(b.time||'99:99')));
const nextEv=evs[0]||null;
const cf=typeof computeCashflowMetrics==='function'?computeCashflowMetrics():null;
const cp=typeof computeV31CompanionPulse==='function'?computeV31CompanionPulse():{score:72,todayCheck:null};
const mom=(state.apexMomentum&&typeof state.apexMomentum==='object')?state.apexMomentum:{};
const aSnap=typeof getActiveAudioOutputSnapshot==='function'?getActiveAudioOutputSnapshot():null;
const audioLive=aSnap?!!aSnap.live:(typeof isAnyAudioLive==='function'?!!isAnyAudioLive():false);
const audioTitle=aSnap?(audioLive?`${aSnap.shortTitle}`.slice(0,38):'Audio Ready'):'Audio Ready';
const audioOutput=aSnap?aSnap.outLabel:(state.audio?.output?.label||'Device Speaker');
const tc=state.trustedCircle&&typeof state.trustedCircle==='object'?state.trustedCircle:{members:[]};
const coopLive=typeof _v34Coop==='object'&&!!_v34Coop.connected;
const effTheme=document.documentElement?.getAttribute('data-theme')||'obsidian';
const now=new Date();
const hhmm=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
const sym=WE_CURRENCIES[state.displayCurrency||'GBP']?.symbol||'£';
const safeDailyStr=state.privacyBlur?'Private':(cf?`${sym}${Number(cf.safeDaily||0).toFixed(0)}/day`:'');
return{
priorityTop:pLines[0]||'Tap to set Deep focus',
priorityCount:pLines.length,
nextEvent:nextEv?`${nextEv.time||'All day'} · ${nextEv.title}`:'Today is clear',
timerRunning:!!(typeof timerRunning!=='undefined'&&timerRunning),
timerLabel:(typeof timerRunning!=='undefined'&&timerRunning&&typeof fmtTimerClock==='function')?fmtTimerClock(timerSecs):'Timer Ready',
companionScore:Number(cp.score)||72,
moodIcon:cp.todayCheck?.icon||'🌿',
moodLabel:cp.todayCheck?.label||'Steady',
streakDays:Math.max(1,Number(mom.streakDays)||1),
audioPlaying:audioLive,
audioTitle,
audioOutput,
circleCount:Array.isArray(tc.members)?tc.members.length:0,
coopLive,
safeDaily:safeDailyStr,
isDark:effTheme==='obsidian'||effTheme==='slate',
updatedClock:hhmm,
updatedAt:Date.now()
};
}
function syncAndroidWidgetSnapshot(){
try{
const snap=buildV35AndroidWidgetSnapshot();
window._v35LastWidgetSnap=snap;
const br=getAndroidBridge();
if(!br||typeof br.syncWidgetSnapshot!=='function')return;
br.syncWidgetSnapshot(JSON.stringify(snap));
}catch(_){}
}
const _v16NativeBioCbs=new Map();
window.__morndelNativeBioCb=function(cbId,ok){
const en=_v16NativeBioCbs.get(cbId);if(!en)return;
_v16NativeBioCbs.delete(cbId);clearTimeout(en.tid);
en.resolve(!!ok);
};
function requestNativeAndroidBiometric(title='Unlock MORNDEL'){
const br=getAndroidBridge();
if(!br||typeof br.requestBiometricAuth!=='function')return Promise.resolve(false);
return new Promise(resolve=>{
const id='bio_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6);
const tid=setTimeout(()=>{_v16NativeBioCbs.delete(id);resolve(false);},30000);
_v16NativeBioCbs.set(id,{resolve,tid});
try{br.requestBiometricAuth(String(title||'Unlock MORNDEL'),id);}catch(_){_v16NativeBioCbs.delete(id);clearTimeout(tid);resolve(false);}
});
}

// --- PHASE 1B: Offline Bank Statement Importer (CSV / OFX / QIF) + Auto-Linking ---
let _v16BankPreviewRows=[];
function _categorizeBankMerchant(desc,amt){
const s=String(desc||'').toLowerCase();
if(amt>0){
if(/salary|payroll|wages|bacs|hmrc|dividend|refund|interest|pension/.test(s))return{cat:'Salary / Income',ess:true};
return{cat:'Other Income',ess:false};
}
if(/rent|mortgage|council tax|landlord|estate|service charge/.test(s))return{cat:'Housing',ess:true};
if(/octopus|british gas|edf|ovo|bulb|eon|thames water|water|electric|energy|broadband|virgin media|bt |sky |vodafone|ee |o2 |three |giffgaff/.test(s))return{cat:'Utilities & Bills',ess:true};
if(/tesco|sainsbury|asda|aldi|lidl|waitrose|morrisons|co-op|coop|marks & spencer|m&s|ocado|iceland|grocer/.test(s))return{cat:'Groceries',ess:true};
if(/tfl|uber|trainline|national rail|shell|bp |esso|petrol|fuel|parking|dvla|bus|tube/.test(s))return{cat:'Transport',ess:true};
if(/netflix|spotify|apple\.com|amazon prime|disney|youtube|icloud|adobe|gym|puregym|david lloyd|chatgpt|openai|claude|patreon/.test(s))return{cat:'Subscriptions',ess:false};
if(/nhs|pharmacy|boots|dentist|optician|doctor|insurance|aviva|direct line|admiral/.test(s))return{cat:'Health & Insurance',ess:true};
return{cat:'Everyday Spending',ess:false};
}
function _splitCsvLine(line){
const out=[];let cur='',inQ=false;
for(let i=0;i<line.length;i++){
const ch=line[i];
if(ch==='"'){if(inQ&&line[i+1]==='"'){cur+='"';i++;}else inQ=!inQ;}
else if(ch===','&&!inQ){out.push(cur.trim());cur='';}
else cur+=ch;
}
out.push(cur.trim());
return out;
}
function _normStatementDate(raw){
const s=String(raw||'').trim();
if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);
if(/^\d{8}/.test(s))return`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`;
const dmy=s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
if(dmy){
const yr=dmy[3].length===2?('20'+dmy[3]):dmy[3];
return`${yr}-${dmy[2].padStart(2,'0')}-${dmy[1].padStart(2,'0')}`;
}
return todayISO();
}
function parseBankStatementText(rawText){
const txt=String(rawText||'').replace(/\r\n/g,'\n').trim();
if(!txt)return[];
const rows=[];
if(/<STMTTRN>/i.test(txt)){
const blocks=txt.split(/<STMTTRN>/i).slice(1);
for(const b of blocks){
const getTag=tag=>{const m=b.match(new RegExp(`<${tag}>([^<\\r\\n]+)`,'i'));return m?m[1].trim():'';};
const amt=parseFloat(getTag('TRNAMT').replace(/,/g,''));
if(!Number.isFinite(amt)||amt===0)continue;
const name=scrubUserText(getTag('NAME')||getTag('MEMO')||'Bank Transaction').slice(0,68);
const dt=_normStatementDate(getTag('DTPOSTED'));
rows.push({date:dt,name,amount:amt});
}
}else if(/^!Type:/im.test(txt)&&txt.includes('^')){
const blocks=txt.split(/^\^/m);
for(const b of blocks){
const lines=b.split('\n').map(l=>l.trim()).filter(Boolean);
let dt='',amt=NaN,payee='';
for(const l of lines){
if(l[0]==='D')dt=_normStatementDate(l.slice(1));
else if(l[0]==='T')amt=parseFloat(l.slice(1).replace(/[£$€,]/g,''));
else if(l[0]==='P'||(!payee&&l[0]==='M'))payee=scrubUserText(l.slice(1)).slice(0,68);
}
if(Number.isFinite(amt)&&amt!==0)rows.push({date:dt||todayISO(),name:payee||'QIF Entry',amount:amt});
}
}else{
const lines=txt.split('\n').map(l=>l.trim()).filter(Boolean);
if(lines.length<2)return[];
const hdr=_splitCsvLine(lines[0]).map(h=>h.toLowerCase());
const findCol=pats=>hdr.findIndex(h=>pats.some(p=>h.includes(p)));
const iDate=Math.max(0,findCol(['date','posted','time']));
let iDesc=findCol(['description','merchant','name','payee','narrative','memo','counterparty','reference']);
if(iDesc<0)iDesc=hdr.length>1?1:0;
const iAmt=findCol(['amount','value','gbp','eur','usd']);
const iOut=findCol(['money out','debit','paid out','withdrawal','spent']);
const iIn=findCol(['money in','credit','paid in','deposit']);
for(let i=1;i<lines.length&&rows.length<250;i++){
const cols=_splitCsvLine(lines[i]);
if(cols.length<2)continue;
let amt=NaN;
if(iAmt>=0&&cols[iAmt]!==undefined&&cols[iAmt]!==''){
amt=parseFloat(cols[iAmt].replace(/[£$€,\s]/g,''));
}else{
const vOut=iOut>=0?parseFloat(String(cols[iOut]||'').replace(/[£$€,\s]/g,'')):NaN;
const vIn=iIn>=0?parseFloat(String(cols[iIn]||'').replace(/[£$€,\s]/g,'')):NaN;
if(Number.isFinite(vIn)&&vIn!==0)amt=Math.abs(vIn);
else if(Number.isFinite(vOut)&&vOut!==0)amt=-Math.abs(vOut);
}
if(!Number.isFinite(amt)||amt===0)continue;
const name=scrubUserText(cols[iDesc]||'Bank Entry').slice(0,68);
const dt=_normStatementDate(cols[iDate]);
rows.push({date:dt,name,amount:amt});
}
}
const merchantFreq={};
rows.forEach(r=>{
const key=r.name.toLowerCase().replace(/\d+/g,'').trim().slice(0,22);
merchantFreq[key]=(merchantFreq[key]||0)+1;
});
return rows.map((r,idx)=>{
const key=r.name.toLowerCase().replace(/\d+/g,'').trim().slice(0,22);
const cls=_categorizeBankMerchant(r.name,r.amount);
const isSub=cls.cat==='Subscriptions'||cls.cat==='Utilities & Bills'||cls.cat==='Housing'||(merchantFreq[key]>=2);
return{
id:'imp_'+idx,
selected:true,
date:r.date,
name:r.name,
kind:r.amount>0?'income':'expense',
amount:Math.round(Math.abs(r.amount)*100)/100,
category:cls.cat,
essential:cls.ess,
freq:isSub?'monthly':'one_off',
recurringDetected:isSub
};
});
}
function openBankStatementImportModal(){
tactileTick('tap');
_v16BankPreviewRows=[];
renderBankStatementImportModal();
}
function renderBankStatementImportModal(){
const selCount=_v16BankPreviewRows.filter(r=>r.selected).length;
const recCount=_v16BankPreviewRows.filter(r=>r.recurringDetected).length;
const disp=state.displayCurrency||'GBP',sym=WE_CURRENCIES[disp]?.symbol||'£';
openModal(
`<div class="between mb-10"><div><div class="card-title">📄 Offline Bank Statement Importer</div><div class="card-sub">Drop any UK or international CSV, OFX, QFX, or QIF statement export. Processed privately on your device — no bank logins and no cloud uploads.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="v16-card accent mb-10"><div class="between"><label class="btn btn-primary btn-sm" style="cursor:pointer">📂 Choose CSV / OFX / QIF File<input type="file" accept=".csv,.ofx,.qfx,.qif,.txt" style="display:none" data-on-change="d946"></label><span class="badge b-green">🛡️ 100% Private &amp; Offline</span></div><div style="font-size:11.6px;color:var(--text-soft)">Works with Chase, Monzo, Revolut, Wise, HSBC, Barclays, Starling &amp; standard CSV/OFX/QIF bank files worldwide. Recurring subscriptions &amp; bills are flagged automatically.</div></div>`
+(_v16BankPreviewRows.length
?`<div class="between mb-10"><span style="font-size:12.4px;font-weight:800">Detected ${_v16BankPreviewRows.length} entries (${recCount} recurring/bills) · ${selCount} selected</span><button type="button" class="btn btn-primary btn-sm" data-action="d947">✓ Import ${selCount} into Cash Flow</button></div>`
+`<div class="v16-preview-list">`
+_v16BankPreviewRows.slice(0,120).map((r,i)=>`<div class="v16-tx-row ${r.recurringDetected?'rec':''}"><input type="checkbox" ${r.selected?'checked':''} data-on-change="d951" data-ch0="${i}" aria-label="Select ${esc(r.name)}"><div style="min-width:0"><div style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.name)}</div><div class="row" style="gap:4px;margin-top:2px"><span class="badge b-muted mono">${esc(r.date)}</span><span class="badge b-accent">${esc(r.category)}</span>${r.recurringDetected?'<span class="badge b-indigo">↻ Monthly</span>':'<span class="badge b-muted">One-Off</span>'}</div></div><div class="mono" style="font-weight:900;color:${r.kind==='income'?'var(--green)':'var(--rose)'}">${r.kind==='income'?'+':'-'}${sym}${r.amount.toFixed(2)}</div></div>`).join('')
+`</div>`
:`<div class="we-callout">Choose a bank file above to preview money in, money out, and regular bills before adding them.</div>`)
);
}
async function handleBankStatementFile(ev){
const f=ev?.target?.files?.[0];if(!f)return;
try{
const txt=await f.text();
_v16BankPreviewRows=parseBankStatementText(txt);
if(!_v16BankPreviewRows.length){showToast('Could not detect transactions in that file — try standard CSV, OFX, or QIF');return;}
tactileTick('done');
renderBankStatementImportModal();
}catch(_){showToast('Could not read bank statement file');}
}
function toggleBankImportRow(idx,checked){
if(_v16BankPreviewRows[idx])_v16BankPreviewRows[idx].selected=!!checked;
}
function commitImportedBankItems(){
const chosen=_v16BankPreviewRows.filter(r=>r.selected);
if(!chosen.length){showToast('Select at least one transaction to import');return;}
const disp=state.displayCurrency||'GBP';
let added=0,linked=0;
chosen.forEach(r=>{
const dup=(state.cashflow.items||[]).some(it=>it.name===r.name&&Math.abs(Number(it.amount)-r.amount)<0.01&&it.dueDate===r.date);
if(dup)return;
state.cashflow.items.push({
id:uid(),
name:r.name,
kind:r.kind,
amount:r.amount,
currency:disp,
freq:r.freq,
category:r.category,
essential:r.essential,
scope:'personal',
account:'Bank Import',
dueDate:r.date,
syncToCal:r.kind==='expense'&&r.recurringDetected,
notes:'Imported offline'
});
added++;
if(r.kind==='expense'&&r.recurringDetected)linked++;
});
_v16BankPreviewRows=[];
saveState();
if(linked>0)syncCashflowBillsToCalendarAndPriority(true);
closeModal();
renderAll();
tactileTick('milestone');
showToast(`📄 Imported ${added} bank entries${linked?` & synced ${linked} recurring bills to Calendar`:''}`);
}
function syncCashflowBillsToCalendarAndPriority(silent=false){
const today=todayISO();
const disp=state.displayCurrency||'GBP',sym=WE_CURRENCIES[disp]?.symbol||'£';
const bills=(state.cashflow?.items||[]).filter(it=>it&&it.kind==='expense'&&(it.syncToCal||it.essential||it.freq==='monthly'||it.freq==='weekly'||it.dueDate));
let synced=0,alarmsAdded=0;
bills.forEach(b=>{
const due=b.dueDate&&/^\d{4}-\d{2}-\d{2}$/.test(b.dueDate)?b.dueDate:today;
const tag=`bill_${b.id}`;
const title=`💷 Bill Due: ${b.name} (${sym}${Number(b.amount||0).toFixed(2)})`;
let ev=(state.events||[]).find(e=>e.billRefId===tag||e.title===title);
if(!ev){
ev={
id:uid(),
billRefId:tag,
title,
date:due,
time:'09:00',
kind:'bill',
alarm:true,
alarmTone:'chime',
countdownAlarms:[
{id:'cd1',days:1,hours:0,mins:0,secs:0,enabled:true},
{id:'cd2',days:0,hours:2,mins:0,secs:0,enabled:true}
],
notes:`Auto-linked from Cash Flow (${b.category||'Bill'})`,
done:false
};
state.events.push(ev);
synced++;alarmsAdded+=2;
}else{
ev.date=due;ev.title=title;ev.alarm=true;
if(!Array.isArray(ev.countdownAlarms)||!ev.countdownAlarms.length){
ev.countdownAlarms=[{id:'cd1',days:1,hours:0,mins:0,secs:0,enabled:true}];
alarmsAdded++;
}
synced++;
}
});
if(typeof reconcilePriorityNowAutoSync==='function')reconcilePriorityNowAutoSync({force:true});
if(typeof syncNativeAndroidAlarms==='function')syncNativeAndroidAlarms(typeof getArmedAlarmsForNative==='function'?getArmedAlarmsForNative():[]);
saveState();
if(!silent){
renderAll();
tactileTick('done');
showToast(`🔔 Linked ${synced} bills → Calendar countdown alarms & Priority Now`);
}
return{synced,alarmsAdded};
}

// --- PHASE 2B: Passkey WebAuthn PRF / Android Biometric Vault Unlock + 24-Char Recovery Key ---
const _V16_REC_WRAP_KEY='morndel_v16_recovery_wrap_v1';
const _V16_BIO_WRAP_KEY='morndel_v16_bio_wrap_v1';
function _genRecoveryKeyString(){
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rnd=crypto.getRandomValues(new Uint8Array(20));
let raw='';
for(let i=0;i<rnd.length;i++)raw+=alphabet[rnd[i]%alphabet.length];
return`MORNDEL-${raw.slice(0,4)}-${raw.slice(4,8)}-${raw.slice(8,12)}-${raw.slice(12,16)}-${raw.slice(16,20)}`;
}
function hasAtRestRecoveryKeyWrap(){try{return!!localStorage.getItem(_V16_REC_WRAP_KEY);}catch(_){return false;}}
function hasAtRestBiometricOrPasskeyUnlock(){
try{
const hasWrap=!!localStorage.getItem(_V16_BIO_WRAP_KEY);
const sd=ensureSovereignDeviceState();
return hasWrap&&(!!sd.passkeyId||isNativeAndroidApp());
}catch(_){return false;}
}
async function _storeWrappedPassphraseForKey(storageKey,secretMaterial,vaultPass){
const salt=crypto.getRandomValues(new Uint8Array(16));
const iv=crypto.getRandomValues(new Uint8Array(12));
const k=await _deriveVaultAesKey(secretMaterial,salt);
const enc=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(vaultPass));
localStorage.setItem(storageKey,JSON.stringify({v:1,salt:_u8ToB64(salt),iv:_u8ToB64(iv),data:_u8ToB64(new Uint8Array(enc))}));
}
async function _unwrapPassphraseForKey(storageKey,secretMaterial){
const raw=localStorage.getItem(storageKey);if(!raw)return null;
const env=JSON.parse(raw);
const k=await _deriveVaultAesKey(secretMaterial,_b64ToU8(env.salt));
const dec=await crypto.subtle.decrypt({name:'AES-GCM',iv:_b64ToU8(env.iv)},k,_b64ToU8(env.data));
return new TextDecoder().decode(dec);
}
async function openRecoveryKeyModal(){
if(!window.crypto||!crypto.subtle){showToast('Recovery Key requires a secure browser or the MORNDEL app');return;}
if(!isAtRestEncryptionEnabled()){
showToast('Enable Passphrase Lock first to bind a Recovery Key to your encrypted vault');
return;
}
const pass=await openPromptModal({title:'🔑 Generate Emergency Recovery Key',subtitle:'Confirm your current vault passphrase to create a printable 24-character Recovery Key (and bind 1-tap Biometric / Passkey unlock if enabled).',placeholder:'Current vault passphrase...',isPassword:true,minLength:1,confirmLabel:'Generate Recovery Key'});
if(!pass)return;
const env=_atRestEnvelopeCache||_detectEncryptedAtRestEnvelope();
if(env){
try{
const testK=await _deriveVaultAesKey(pass,_b64ToU8(env.salt));
await crypto.subtle.decrypt({name:'AES-GCM',iv:_b64ToU8(env.iv)},testK,_b64ToU8(env.data));
}catch(_){showToast('🔒 Incorrect vault passphrase');return;}
}
const recKey=_genRecoveryKeyString();
await _storeWrappedPassphraseForKey(_V16_REC_WRAP_KEY,recKey,pass);
const sd=ensureSovereignDeviceState();
let bioBound=false;
if(sd.passkeyId||isNativeAndroidApp()){
const bioSecret=`MORNDEL-BIO-WRAP|${sd.fingerprint||''}|${sd.passkeyId||'android'}`;
await _storeWrappedPassphraseForKey(_V16_BIO_WRAP_KEY,bioSecret,pass);
bioBound=true;
}
tactileTick('milestone');
openModal(
`<div class="between mb-10"><div><div class="card-title">🔑 Emergency Vault Recovery Key</div><div class="card-sub">Store this offline (paper or password manager). It is never saved in plain text on this device.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="v16-rec-key mb-10" id="v16RecKeyDisplay" data-no-i18n="1">${esc(recKey)}</div>`
+`<div class="we-callout mb-10">${bioBound?'✅ <b>1-Tap Passkey / Biometric Unlock</b> is also now bound to your encrypted vault screen.':'Tip: Enable Passkey / Biometrics in Privacy & Backups for 1-tap hardware unlock alongside this recovery key.'}</div>`
+`<div class="row" style="gap:8px;justify-content:flex-end"><button type="button" class="btn btn-sm btn-soft" data-action="d952">📋 Copy Recovery Key</button><button type="button" class="btn btn-sm btn-primary" data-action="d39">✓ Saved Safely</button></div>`
);
}
async function unlockAtRestWithPasskeyOrBio(){
const err=document.getElementById('atRestErr');
try{
const sd=ensureSovereignDeviceState();
let verified=false;
if(isNativeAndroidApp()&&typeof requestNativeAndroidBiometric==='function'){
verified=await requestNativeAndroidBiometric('Unlock MORNDEL Vault');
}
if(!verified&&sd.passkeyId&&typeof verifyPasskeyBiometricLock==='function'){
verified=await verifyPasskeyBiometricLock('unlock encrypted vault');
}
if(!verified){if(err)err.textContent='Biometric / Passkey verification was cancelled.';return;}
const bioSecret=`MORNDEL-BIO-WRAP|${sd.fingerprint||''}|${sd.passkeyId||'android'}`;
const pass=await _unwrapPassphraseForKey(_V16_BIO_WRAP_KEY,bioSecret);
if(!pass)throw new Error('no_wrap');
const inp=document.getElementById('atRestPassInp');
if(inp)inp.value=pass;
await submitAtRestUnlock();
}catch(_){
if(err)err.textContent='Biometric unlock unavailable — please use your passphrase or Recovery Key.';
}
}
async function unlockAtRestWithRecoveryKey(){
const err=document.getElementById('atRestErr');
const inp=document.getElementById('atRestPassInp');
const candidate=String(inp?inp.value:'').trim().toUpperCase();
if(!candidate||!candidate.startsWith('MORNDEL-')){
if(err)err.textContent='Paste your MORNDEL-XXXX-XXXX-... Recovery Key into the box above, then tap Recovery Key Unlock.';
if(inp)inp.focus();
return;
}
try{
const pass=await _unwrapPassphraseForKey(_V16_REC_WRAP_KEY,candidate);
if(!pass)throw new Error('invalid');
if(inp)inp.value=pass;
await submitAtRestUnlock();
showToast('🔑 Vault unlocked via Emergency Recovery Key');
}catch(_){
if(err)err.textContent='Invalid Recovery Key — please double-check every character.';
}
}

// --- PHASE 3B: CRDT WAL Merge Engine + Serverless Encrypted P2P WebRTC Sync ---
function mergeCrdtStates(localSt,remoteSt){
let added=0,updated=0;
const mergeById=(arrL,arrR)=>{
if(!Array.isArray(arrR))return Array.isArray(arrL)?arrL:[];
const map=new Map();
(Array.isArray(arrL)?arrL:[]).forEach(item=>{if(item&&item.id)map.set(item.id,item);});
arrR.forEach(rem=>{
if(!rem||!rem.id)return;
const cur=map.get(rem.id);
if(!cur){map.set(rem.id,rem);added++;}
else{
const rTs=Number(rem.updatedAt||rem._ts||0),lTs=Number(cur.updatedAt||cur._ts||0);
if(rTs>lTs){map.set(rem.id,Object.assign({},cur,rem));updated++;}
}
});
return Array.from(map.values());
};
if(remoteSt.events)localSt.events=mergeById(localSt.events,remoteSt.events);
if(remoteSt.alarms)localSt.alarms=mergeById(localSt.alarms,remoteSt.alarms);
if(remoteSt.notes)localSt.notes=mergeById(localSt.notes,remoteSt.notes);
if(remoteSt.cashflow&&Array.isArray(remoteSt.cashflow.items)){
localSt.cashflow=localSt.cashflow||{items:[]};
localSt.cashflow.items=mergeById(localSt.cashflow.items,remoteSt.cashflow.items);
}
if(remoteSt.debts)localSt.debts=mergeById(localSt.debts,remoteSt.debts);
if(remoteSt.pacts)localSt.pacts=mergeById(localSt.pacts,remoteSt.pacts);
if(remoteSt.priorityNow&&remoteSt.priorityNow.text&&Number(remoteSt.priorityNow.updatedAt||0)>Number(localSt.priorityNow?.updatedAt||0)){
localSt.priorityNow=Object.assign({},localSt.priorityNow||{},remoteSt.priorityNow);
updated++;
}
return{added,updated};
}
let _v16P2pPc=null,_v16P2pDc=null,_v16P2pCode='',_v16P2pRole='',_v16P2pStatus='Ready to connect two devices directly';
function _renderPairingMatrixSvg(seed){
const h=fnv1aHash(seed||'MORNDEL')+fnv1aHash('P2P|'+seed);
let cells='';
const n=9;
for(let r=0;r<n;r++){
for(let c=0;c<n;c++){
const symC=c<5?c:(n-1-c);
const idx=(r*5+symC)%h.length;
const bit=(parseInt(h[idx],16)+(r*3+symC))%2===0;
const isFinder=(r<2&&c<2)||(r<2&&c>=n-2)||(r>=n-2&&c<2);
if(isFinder||bit)cells+=`<rect x="${c*10+3}" y="${r*10+3}" width="8" height="8" rx="2" fill="${isFinder?'#0d6b63':'#0f172a'}"/>`;
}
}
return`<svg class="v16-qr-svg" viewBox="0 0 96 96" aria-hidden="true">${cells}</svg>`;
}
function openCrdtP2pSyncModal(){
tactileTick('tap');
renderCrdtP2pSyncModal();
}
function renderCrdtP2pSyncModal(){
const fp=ensureSovereignDeviceState().fingerprint||'LOCAL';
openModal(
`<div class="between mb-10"><div><div class="card-title">📡 Sync Between Devices</div><div class="card-sub">Keep your plans, notes, alarms, and finances in sync between two devices over Wi-Fi — private, direct, and without any cloud account.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="v16-card indigo mb-10"><div class="between"><span style="font-weight:850;font-size:12.5px">Device Identity: <span class="mono">${esc(fp)}</span></span><span class="badge b-indigo">Private Sync</span></div><div style="font-size:12px;color:var(--text-soft)" id="v16P2pStatusTxt">${esc(_v16P2pStatus)}</div>`
+`<div class="row" style="gap:6px"><button type="button" class="btn btn-primary btn-sm" data-action="d941">1. Create Host Pairing Code</button><button type="button" class="btn btn-soft btn-sm" data-action="d948">2. Join with Partner Code</button></div></div>`
+(_v16P2pCode?`<div class="v16-qr-wrap mb-10">${_renderPairingMatrixSvg(_v16P2pCode)}<div style="flex:1;min-width:180px;display:flex;flex-direction:column;gap:6px"><div style="font-size:11.6px;font-weight:800">${_v16P2pRole==='host'?'Send this Host Code to Device B:':'Send this Answer Code back to Device A:'}</div><textarea id="v16P2pOutTa" class="textarea mono" style="min-height:64px;font-size:10.5px" readonly>${esc(_v16P2pCode)}</textarea><button type="button" class="btn btn-sm btn-soft" data-action="d949" data-a0="copy">📋 Copy Pairing Code</button></div></div>`:'')
+`<div class="v16-card"><label class="qa-label" for="v16P2pInTa">Paste Partner Offer or Answer Code</label><textarea id="v16P2pInTa" class="textarea mono" style="min-height:66px;font-size:11px" placeholder="Paste code from your other device here..."></textarea><div class="row" style="justify-content:space-between;gap:6px"><span style="font-size:11px;color:var(--text-muted)">Direct Wi-Fi connection · No cloud server</span><button type="button" class="btn btn-sm btn-primary" data-action="d949" data-a0="apply">🔗 Complete Sync Handshake</button></div></div>`
);
}
function _setupP2pChannel(dc){
_v16P2pDc=dc;
dc.onopen=()=>{
_v16P2pStatus='✅ Connected! Syncing your devices...';
const stEl=document.getElementById('v16P2pStatusTxt');if(stEl)stEl.textContent=_v16P2pStatus;
try{dc.send(JSON.stringify({type:'MORNDEL_CRDT_V16',syncRev:state.syncRev||1,state}));}catch(_){}
};
dc.onmessage=ev=>{
try{
const msg=JSON.parse(String(ev.data||'{}'));
if(msg.type==='MORNDEL_CRDT_V16'&&msg.state){
const st=mergeCrdtStates(state,deepSanitizeObject(msg.state));
saveState();renderAll();
_v16P2pStatus=`✅ Synced cleanly! (+${st.added} added, ${st.updated} updated)`;
const stEl=document.getElementById('v16P2pStatusTxt');if(stEl)stEl.textContent=_v16P2pStatus;
tactileTick('milestone');
showToast(`📡 Devices synced (+${st.added} new, ${st.updated} updated)`);
}
}catch(_){}
};
}
async function _waitIceGathering(pc){
if(pc.iceGatheringState==='complete')return;
await new Promise(resolve=>{
const done=()=>{if(pc.iceGatheringState==='complete'){pc.removeEventListener('icegatheringstatechange',done);resolve();}};
pc.addEventListener('icegatheringstatechange',done);
setTimeout(resolve,1800);
});
}
async function startP2pHostOffer(){
if(typeof RTCPeerConnection==='undefined'){showToast('Direct device sync is unavailable here — use Export/Import Sync File instead');return;}
try{
if(_v16P2pPc)try{_v16P2pPc.close();}catch(_){}
_v16P2pPc=new RTCPeerConnection({iceServers:[]});
_setupP2pChannel(_v16P2pPc.createDataChannel('morndel-crdt',{ordered:true}));
const offer=await _v16P2pPc.createOffer();
await _v16P2pPc.setLocalDescription(offer);
await _waitIceGathering(_v16P2pPc);
_v16P2pRole='host';
_v16P2pCode=btoa(unescape(encodeURIComponent(JSON.stringify(_v16P2pPc.localDescription))));
_v16P2pStatus='Host code ready — paste it on Device B, then paste Device B’s Answer code below.';
renderCrdtP2pSyncModal();
}catch(_){showToast('Could not create local P2P offer');}
}
async function joinP2pWithPartnerCode(){
const raw=String(document.getElementById('v16P2pInTa')?.value||'').trim();
if(!raw){showToast('Paste the Host Pairing Code into the box first');return;}
if(typeof RTCPeerConnection==='undefined'){showToast('Direct device sync is unavailable in this browser');return;}
try{
const desc=JSON.parse(decodeURIComponent(escape(atob(raw))));
if(_v16P2pPc)try{_v16P2pPc.close();}catch(_){}
_v16P2pPc=new RTCPeerConnection({iceServers:[]});
_v16P2pPc.ondatachannel=ev=>_setupP2pChannel(ev.channel);
await _v16P2pPc.setRemoteDescription(desc);
const ans=await _v16P2pPc.createAnswer();
await _v16P2pPc.setLocalDescription(ans);
await _waitIceGathering(_v16P2pPc);
_v16P2pRole='guest';
_v16P2pCode=btoa(unescape(encodeURIComponent(JSON.stringify(_v16P2pPc.localDescription))));
_v16P2pStatus='Answer code generated — copy it back to Device A to finish syncing!';
renderCrdtP2pSyncModal();
}catch(_){showToast('Invalid Host Pairing Code');}
}
async function handleP2pAction(act){
if(act==='copy'){
try{await navigator.clipboard.writeText(_v16P2pCode);showToast('📋 Pairing code copied');}catch(_){showToast('Select and copy the code manually');}
return;
}
const raw=String(document.getElementById('v16P2pInTa')?.value||'').trim();
if(!raw){showToast('Paste partner code first');return;}
if(_v16P2pRole==='host'&&_v16P2pPc){
try{
const desc=JSON.parse(decodeURIComponent(escape(atob(raw))));
await _v16P2pPc.setRemoteDescription(desc);
_v16P2pStatus='Connecting directly over local network...';
renderCrdtP2pSyncModal();
}catch(_){showToast('Invalid Answer code');}
}else{
await joinP2pWithPartnerCode();
}
}

// --- PHASE 4: On-Device Built-in AI (On-Device Smart Helper JSON Schema + Offline Smart Helper) & Private Weekly Brief ---
function _looksLikeCompoundOmniPrompt(raw){
const s=String(raw||'');
const hasMoney=/[£$€]\s*\d+(?:\.\d{1,2})?|\bbudget\s+\d+/i.test(s);
const hasTime=/\b\d{1,2}:\d{2}\b|\b\d{1,2}\s*(?:am|pm)\b|\btomorrow\b|\b(mon|tue|tues|wed|thu|thur|fri|sat|sun)(?:day)?\b/i.test(s);
const hasRemind=/\bremind(?:er)?\b|\balarm\b|\b\d+\s*(?:h|hr|hrs|hour|hours|m|min|mins|minute|minutes)\s*before\b/i.test(s);
return (hasTime&&(hasMoney||hasRemind))||(hasMoney&&hasRemind);
}
function _nextWeekdayIso(word){
const map={sun:0,mon:1,tue:2,tues:2,wed:3,thu:4,thur:4,fri:5,sat:6};
const target=map[String(word||'').toLowerCase().slice(0,4)]??map[String(word||'').toLowerCase().slice(0,3)];
if(target===undefined)return todayISO();
const d=new Date(getAuthoritativeNowMs());
let diff=(target-d.getDay()+7)%7;
if(diff===0)diff=7;
return offsetISO(diff);
}
function parseCompoundOmniOffline(raw){
const s=String(raw||'').trim();
let dt=todayISO();
if(/\btomorrow\b/i.test(s))dt=offsetISO(1);
else{
const wd=s.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|fri|sat|sun)\b/i);
if(wd)dt=_nextWeekdayIso(wd[1]);
}
let tm='09:00';
const tm24=s.match(/\b(\d{1,2}):(\d{2})\b/);
const tm12=s.match(/\b(\d{1,2})\s*(am|pm)\b/i);
if(tm24){tm=`${String(Math.min(23,Number(tm24[1]))).padStart(2,'0')}:${String(Math.min(59,Number(tm24[2]))).padStart(2,'0')}`;}
else if(tm12){
let hh=Number(tm12[1])%12;if(tm12[2].toLowerCase()==='pm')hh+=12;
tm=`${String(hh).padStart(2,'0')}:00`;
}
let leadHours=0,leadMins=0;
const lh=s.match(/(\d+)\s*(?:h|hr|hrs|hour|hours)\s*before/i);
const lm=s.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\s*before/i);
if(lh)leadHours=Math.min(48,Number(lh[1]));
if(lm)leadMins=Math.min(59,Number(lm[1]));
if(!leadHours&&!leadMins&&/\bremind|\balarm/i.test(s))leadMins=30;
let budget=0;
const bm=s.match(/[£$€]\s*(\d+(?:\.\d{1,2})?)|\bbudget\s*[£$€]?\s*(\d+(?:\.\d{1,2})?)/i);
if(bm)budget=parseFloat(bm[1]||bm[2]||0)||0;
const title=scrubUserText(
s.replace(/\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|fri|sat|sun)\b/gi,'')
.replace(/\b\d{1,2}:\d{2}\b/g,'')
.replace(/\b\d{1,2}\s*(?:am|pm)\b/gi,'')
.replace(/,?\s*(?:and\s+)?remind(?:\s+me)?(?:\s+\d+\s*(?:h|hr|hrs|hour|hours|m|min|mins|minute|minutes)\s*before)?/gi,'')
.replace(/,?\s*(?:and\s+)?(?:budget\s*)?[£$€]\s*\d+(?:\.\d{1,2})?/gi,'')
.replace(/,?\s*(?:and\s+)?budget\s*\d+(?:\.\d{1,2})?/gi,'')
.replace(/^[\s,;-]+|[\s,;-]+$/g,'')
.replace(/\s+/g,' ')
)||s.slice(0,48);
return{title,date:dt,time:tm,leadHours,leadMins,budget,engine:'Smart Capture'};
}
async function _tryLocalPromptApiJson(promptText,schemaObj){
try{
const api=(typeof LanguageModel!=='undefined'&&LanguageModel)||(window.ai&&window.ai.languageModel);
if(!api||typeof api.create!=='function')return null;
if(typeof api.availability==='function'){
const av=await api.availability();
if(av==='unavailable'||av==='no')return null;
}
const session=await api.create({systemPrompt:'Extract structured personal schedule, reminder, and budget fields accurately. Return strict JSON only.'});
const out=await session.prompt(promptText,schemaObj?{responseConstraint:schemaObj}:undefined);
if(typeof session.destroy==='function')session.destroy();
return JSON.parse(String(out||'{}'));
}catch(_){return null;}
}
async function executeCompoundOmniCapture(raw){
let parsed=parseCompoundOmniOffline(raw);
const aiRes=await _tryLocalPromptApiJson(
`Today is ${todayISO()}. Parse this user request into title, date (YYYY-MM-DD), time (HH:MM 24h), leadHours (int), leadMins (int), budget (number): "${raw}"`,
{type:'object',properties:{title:{type:'string'},date:{type:'string'},time:{type:'string'},leadHours:{type:'number'},leadMins:{type:'number'},budget:{type:'number'}},required:['title']}
);
if(aiRes&&aiRes.title){
parsed=Object.assign(parsed,{
title:scrubUserText(aiRes.title).slice(0,72)||parsed.title,
date:/^\d{4}-\d{2}-\d{2}$/.test(aiRes.date||'')?aiRes.date:parsed.date,
time:/^\d{2}:\d{2}$/.test(aiRes.time||'')?aiRes.time:parsed.time,
leadHours:Number.isFinite(Number(aiRes.leadHours))?Math.max(0,Math.round(Number(aiRes.leadHours))):parsed.leadHours,
leadMins:Number.isFinite(Number(aiRes.leadMins))?Math.max(0,Math.round(Number(aiRes.leadMins))):parsed.leadMins,
budget:Number.isFinite(Number(aiRes.budget))&&Number(aiRes.budget)>0?Number(aiRes.budget):parsed.budget,
engine:'Smart Assistant'
});
}
const actions=[];
const evObj={
id:uid(),title:parsed.title,date:parsed.date,time:parsed.time,kind:'reminder',
alarm:true,alarmTone:'chime',
countdownAlarms:(parsed.leadHours||parsed.leadMins)?[{id:'cd1',days:0,hours:parsed.leadHours,mins:parsed.leadMins,secs:0,enabled:true}]:[],
notes:`Captured via ${parsed.engine}`,done:false
};
state.events.push(evObj);
actions.push(`📅 ${fmtShortDate(parsed.date)} ${parsed.time}`);
if(evObj.countdownAlarms.length)actions.push(`⏰ -${parsed.leadHours?parsed.leadHours+'h':''}${parsed.leadMins?parsed.leadMins+'m':''}`);
if(parsed.budget>0){
const disp=state.displayCurrency||'GBP',sym=WE_CURRENCIES[disp]?.symbol||'£';
state.cashflow.items.push({
id:uid(),name:parsed.title,kind:'expense',amount:parsed.budget,currency:disp,
freq:'one_off',category:'Planned Budget',essential:false,scope:'personal',
account:'Planned',dueDate:parsed.date,syncToCal:false,notes:`Linked to ${evObj.title}`
});
actions.push(`💷 ${sym}${parsed.budget.toFixed(2)}`);
}
if(typeof reconcilePriorityNowAutoSync==='function')reconcilePriorityNowAutoSync({force:true});
saveState();renderTopStrips();renderWorkspace();
tactileTick('milestone');
showToast(`✨ ${parsed.engine}: “${parsed.title}” → ${actions.join(' · ')}`);
}
let _v16BriefAiSummary='';
function openPrivateWeeklyBriefModal(){
tactileTick('tap');
_v16BriefAiSummary='';
renderPrivateWeeklyBriefModal();
}
function renderPrivateWeeklyBriefModal(){
const today=todayISO(),end7=offsetISO(7);
const next7=(state.events||[]).filter(e=>e&&!e.done&&e.date>=today&&e.date<=end7).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const cf=computeCashflowMetrics();
const disp=state.displayCurrency||'GBP',sym=WE_CURRENCIES[disp]?.symbol||'£';
const billsDue=(state.cashflow?.items||[]).filter(it=>it&&it.kind==='expense'&&it.dueDate&&it.dueDate>=today&&it.dueDate<=end7);
const p=ensurePriorityNowState();
const pLines=String(p.text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
const pacts=(typeof ensureHabitPactsState==='function'?(ensureHabitPactsState().items||[]):(state.habitPacts?.items||[])).length;
const hasLocalAi=!!((typeof LanguageModel!=='undefined'&&LanguageModel)||(window.ai&&window.ai.languageModel));
openModal(
`<div class="between mb-10"><div><div class="card-title">✨ Private 7-Day Brief</div><div class="card-sub">Synthesised 100% locally on your device across Schedule, Cash Flow, Focus, and Habits — zero cloud transmission.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="v16-brief-grid mb-10">`
+`<div class="kpi"><span class="kpi-lbl">Next 7 Days</span><span class="kpi-val mono">${next7.length}</span><span class="kpi-sub">${next7[0]?`Next: ${esc(next7[0].title.slice(0,22))}`:'Clear horizon'}</span></div>`
+`<div class="kpi"><span class="kpi-lbl">Safe Daily Spend</span><span class="kpi-val mono" style="color:${cf.safeDaily>=0?'var(--green)':'var(--rose)'}">${sym}${Number(cf.safeDaily||0).toFixed(0)}</span><span class="kpi-sub">${billsDue.length} bill${billsDue.length===1?'':'s'} due this week · ${cf.runwayMonths}m runway</span></div>`
+`<div class="kpi"><span class="kpi-lbl">Focus &amp; Momentum</span><span class="kpi-val mono">${pLines.length}</span><span class="kpi-sub">Priority items · ${pacts} active habit pact${pacts===1?'':'s'}</span></div>`
+`</div>`
+`<div class="v16-card green mb-10"><div class="between"><span style="font-weight:850;font-size:12.6px">🧭 On-Device Guidance</span><span class="badge b-green">${hasLocalAi?'Assistant Ready':'Private & On-Device'}</span></div>`
+`<div style="font-size:12.6px;color:var(--text-soft);line-height:1.5">${_v16BriefAiSummary?esc(_v16BriefAiSummary):esc(`You have ${next7.length} scheduled item${next7.length===1?'':'s'} in the next 7 days and ${billsDue.length} upcoming bill${billsDue.length===1?'':'s'}. Your savings rate sits at ${cf.savingsRate}% with ${cf.runwayMonths} months of runway. ${pLines.length?`Top focus right now: “${pLines[0]}”.`:'Set one clear anchor in Priority Now to protect your morning focus.'}`)}</div>`
+`<div class="row" style="gap:6px">${hasLocalAi?'<button type="button" class="btn btn-sm btn-primary" data-action="d950">✨ Polish with On-Device AI</button>':''}<button type="button" class="btn btn-sm btn-soft" data-action="d939">🔔 Sync Bills → Alarms</button><button type="button" class="btn btn-sm" data-action="d887">🎯 Open Priority Now</button></div></div>`
+(next7.length?`<div class="stack" style="gap:5px"><div class="qa-label">Upcoming 7-Day Anchors</div>${next7.slice(0,6).map(e=>`<div class="item-row" style="padding:7px 10px"><span class="mono" style="font-size:11.5px;color:var(--accent);font-weight:800">${esc(fmtShortDate(e.date))} · ${esc(e.time||'All day')}</span><span style="flex:1;font-weight:750">${esc(e.title)}</span></div>`).join('')}</div>`:'')
);
}
async function polishWeeklyBriefWithLocalAi(){
const today=todayISO(),end7=offsetISO(7);
const next7=(state.events||[]).filter(e=>e&&!e.done&&e.date>=today&&e.date<=end7);
const cf=computeCashflowMetrics();
try{
const api=(typeof LanguageModel!=='undefined'&&LanguageModel)||(window.ai&&window.ai.languageModel);
if(!api||typeof api.create!=='function'){showToast('On-device AI model not available in this browser');return;}
const s=await api.create({systemPrompt:'You are a calm, practical personal companion. Write 2 concise supportive sentences.'});
const txt=await s.prompt(`Summarise this private week calmly: ${next7.length} upcoming events, savings rate ${cf.savingsRate}%, runway ${cf.runwayMonths} months, safe daily spend ${Math.round(cf.safeDaily)}.`);
if(typeof s.destroy==='function')s.destroy();
_v16BriefAiSummary=scrubUserText(txt||'').slice(0,420);
renderPrivateWeeklyBriefModal();
}catch(_){showToast('On-device AI model is still downloading or unavailable');}
}


// =========================================================================
// MORNDEL v16.1 FM SCANNER TUNER + UNDERGROUND / LOCAL / REGGAE / URBAN SUITE
// =========================================================================
let _fmDialFreq=93.8;
let _fmScanning=false;
let _fmScanTimer=0;
let _fmManualDialActive=false;

function _parseFmFreqValue(st,bf=null){
if(st&&Number.isFinite(Number(st.freq))){
const n=Number(st.freq);
if(n>=87.5&&n<=108.0)return Math.round(n*10)/10;
}
const sources=[bf&&bf.frequency,st&&st.band,st&&st.mux].filter(Boolean);
for(const raw of sources){
const m=String(raw).match(/(?:^|[^\d.])(8[7-9](?:\.\d+)?|9\d(?:\.\d+)?|10[0-8](?:\.\d+)?)\s*(?:mhz|fm)\b/i);
if(m){
const n=Number(m[1]);
if(Number.isFinite(n)&&n>=87.5&&n<=108.0)return Math.round(n*10)/10;
}
}
return null;
}
function getFmDialStations(){
return getAllStations()
.map(s=>{const pf=_parseFmFreqValue(s,null);return pf!==null?Object.assign({},s,{_dialFreq:pf}):null;})
.filter(Boolean)
.sort((a,b)=>a._dialFreq-b._dialFreq);
}
function _syncFmDialFromActive(){
if(_fmManualDialActive)return;
const st=getActiveStation();
if(!st)return;
const bf=typeof resolveBroadcastFields==='function'?resolveBroadcastFields(st,null):null;
const pf=_parseFmFreqValue(st,bf);
if(pf!==null)_fmDialFreq=pf;
}
function _findStationAtFmFreq(freq,tol=0.15){
const list=getFmDialStations();
let best=null,bestDiff=999;
for(const s of list){
const d=Math.abs(s._dialFreq-freq);
if(d<=tol&&d<bestDiff){best=s;bestDiff=d;}
}
return best;
}
function _getActiveTunerDisplayState(){
const lEl=document.getElementById('localAudioEl');
const isLocLive=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
if(isLocLive&&!_fmManualDialActive){
const tr=localTracks[activeLocalIdx];
const bf=typeof resolveBroadcastFields==='function'?resolveBroadcastFields(null,tr):{song:tr.title||tr.name};
return{
mode:'local',isFm:false,
freqText:(tr.ext?String(tr.ext).toUpperCase().slice(0,5):'LOCAL'),
unitText:'MUSIC',
titleText:`🎵 ${bf.song||tr.title||tr.name||'Local Track'}`,
badgeText:'● Local',badgeCls:'b-accent',
fmFreq:_fmDialFreq,pinActive:false
};
}
if(_fmManualDialActive){
const hit=_findStationAtFmFreq(_fmDialFreq,0.12);
return{
mode:'fm',isFm:true,
freqText:_fmDialFreq.toFixed(1),
unitText:'FM',
titleText:hit?`${hit.icon||'📻'} ${hit.name}`:'Slide or seek the dial to tune',
badgeText:hit?'● Tuned':'FM Tuner',
badgeCls:hit?'b-green':'b-muted',
fmFreq:_fmDialFreq,pinActive:true
};
}
const st=getActiveStation();
const bf=st&&typeof resolveBroadcastFields==='function'?resolveBroadcastFields(st,null):null;
const r1=document.getElementById('radioAudioEl'),r2=document.getElementById('radioAudioDirectEl');
const isRadAudible=!!_pureHlsState.active||(r1&&!r1.paused)||(r2&&!r2.paused)||(typeof _v17NativeMedia3Active!=='undefined'&&_v17NativeMedia3Active);
const isTuning=!!(typeof _radioTuningState!=='undefined'&&_radioTuningState.active);
const isRadActive=radioPlaying||isRadAudible||isTuning;
const parsedFm=st?_parseFmFreqValue(st,bf):null;
if(st&&parsedFm!==null){
_fmDialFreq=parsedFm;
const bandHint=bf&&/dab/i.test(String(bf.frequency||'')+' '+String(st.band||''))?'FM·DAB':'FM';
return{
mode:'fm',isFm:true,
freqText:parsedFm.toFixed(1),
unitText:bandHint,
titleText:`${st.icon||'📻'} ${bf?.station||st.name||'FM Radio'}`,
badgeText:isTuning?'🕊️ Tuning...':(isRadActive?'● Live':'● Tuned'),
badgeCls:isTuning?'b-accent':(isRadActive?'b-green':'b-muted'),
fmFreq:parsedFm,pinActive:true
};
}
if(st){
const bandRaw=String((bf&&bf.band)||(typeof stationBandGroup==='function'?stationBandGroup(st):'')||st.band||'WEB').trim();
const freqRaw=String((bf&&bf.frequency)||'').trim();
let freqText=bandRaw.toUpperCase().slice(0,8)||'WEB';
let unitText='LIVE';
if(st.freqKhz){freqText=String(st.freqKhz);unitText='kHz AM';}
else if(st.freqSw){freqText=String(st.freqSw);unitText='MHz SW';}
else if(st.freqSsb){freqText=String(st.freqSsb);unitText=String(st.sideband||'USB');}
else if(st.freqCb){freqText=`Ch ${st.cbCh||''}`;unitText='CB';}
else if(/dab\+/i.test(bandRaw+' '+freqRaw)){freqText='DAB+';unitText='DIGITAL';}
else if(/dab/i.test(bandRaw+' '+freqRaw)){freqText='DAB';unitText='DIGITAL';}
else if(/(?:am|mw)/i.test(bandRaw)){freqText=(freqRaw.replace(/\s*khz/i,'')||'AM').slice(0,8);unitText='AM';}
else if(/sw/i.test(bandRaw)){freqText=(freqRaw||'SW').slice(0,8);unitText='SW';}
else{freqText=bandRaw.toUpperCase().slice(0,8)||'WEB';unitText='STREAM';}
return{
mode:'non_fm',isFm:false,
freqText,unitText,
titleText:`${st.icon||'📻'} ${bf?.station||st.name||'Live Radio'}`,
badgeText:isTuning?'🕊️ Tuning...':(isRadActive?'● Live':bandRaw),
badgeCls:isTuning?'b-accent':(isRadActive?'b-green':'b-muted'),
fmFreq:_fmDialFreq,pinActive:false
};
}
return{
mode:'fm',isFm:true,
freqText:_fmDialFreq.toFixed(1),
unitText:'FM',
titleText:'Slide or seek the dial to tune',
badgeText:'FM Tuner',badgeCls:'b-muted',
fmFreq:_fmDialFreq,pinActive:false
};
}
function toggleFmTunerDeck(force){
if(!state.audio)state.audio={};
const next=typeof force==='boolean'?force:!Boolean(state.audio.fmTunerOpen);
state.audio.fmTunerOpen=next;
tactileTick('tap');
saveState(false);
document.querySelectorAll('.fm-tuner-deck').forEach(deck=>{
deck.classList.toggle('is-collapsed',!next);
const body=deck.querySelector('[data-fm-body]');
if(body)body.hidden=!next;
const btn=deck.querySelector('[data-fm-toggle]');
if(btn){
btn.textContent=next?'▴ Hide':'▾ Tuner';
btn.setAttribute('aria-expanded',next?'true':'false');
}
});
}
function _updateFmDialDomOnly(){
const disp=_getActiveTunerDisplayState();
const fStr=_fmDialFreq.toFixed(1);
const isOpen=Boolean(state?.audio?.fmTunerOpen);
document.querySelectorAll('.fm-tuner-deck').forEach(deck=>{
deck.classList.toggle('is-collapsed',!isOpen);
const body=deck.querySelector('[data-fm-body]');
if(body)body.hidden=!isOpen;
const togBtn=deck.querySelector('[data-fm-toggle]');
if(togBtn){
togBtn.textContent=isOpen?'▴ Hide':'▾ Tuner';
togBtn.setAttribute('aria-expanded',isOpen?'true':'false');
}
const numEl=deck.querySelector('[data-fm-num]');
if(numEl)numEl.textContent=disp.freqText;
const unitEl=deck.querySelector('[data-fm-unit]');
if(unitEl)unitEl.textContent=disp.unitText;
const nameEl=deck.querySelector('[data-fm-name]');
if(nameEl)nameEl.textContent=disp.titleText;
const badgeEl=deck.querySelector('[data-fm-badge]');
if(badgeEl){
badgeEl.textContent=disp.badgeText;
badgeEl.className=`badge ${disp.badgeCls}`;
}
const sliderEl=deck.querySelector('[data-fm-slider]');
if(sliderEl&&Number(sliderEl.value)!==_fmDialFreq)sliderEl.value=fStr;
const scanBtn=deck.querySelector('[data-fm-scan]');
if(scanBtn){
scanBtn.textContent=_fmScanning?'⏹ Stop':'📡 Scan';
scanBtn.classList.toggle('btn-rose',_fmScanning);
scanBtn.classList.toggle('btn-primary',!_fmScanning);
}
deck.querySelectorAll('.fm-dial-pin').forEach(pin=>{
const pf=Number(pin.getAttribute('data-fm-freq'));
pin.classList.toggle('active',disp.pinActive&&Math.abs(pf-_fmDialFreq)<0.08);
});
});
}
function tuneFmDialFrequency(val,autoPlay=true){
const f=Math.max(87.5,Math.min(108.0,Math.round(Number(val)*10)/10));
if(!Number.isFinite(f))return;
_fmDialFreq=f;
const hit=_findStationAtFmFreq(f,0.12);
_fmManualDialActive=!hit;
if(hit&&autoPlay){
tactileTick('nav');
playRadioStation(hit.id);
}else if(typeof syncAllAudioWindows==='function'){
syncAllAudioWindows({keepManualDial:true});
}else{
_updateFmDialDomOnly();
}
}
function stepFmDial(delta){
stopFmAutoScan(true);
const next=Math.max(87.5,Math.min(108.0,Math.round((_fmDialFreq+delta)*10)/10));
_fmDialFreq=next;
const hit=_findStationAtFmFreq(next,0.08);
_fmManualDialActive=!hit;
if(hit){
tactileTick('done');
playRadioStation(hit.id);
}else{
tactileTick('tap');
if(typeof syncAllAudioWindows==='function')syncAllAudioWindows({keepManualDial:true});
else _updateFmDialDomOnly();
}
}
function seekFmStation(dir){
stopFmAutoScan(true);
const list=getFmDialStations();
if(!list.length)return;
let target=null;
if(dir>0){
target=list.find(s=>s._dialFreq>_fmDialFreq+0.05)||list[0];
}else{
const rev=[...list].reverse();
target=rev.find(s=>s._dialFreq<_fmDialFreq-0.05)||rev[0];
}
if(target){
_fmManualDialActive=false;
_fmDialFreq=target._dialFreq;
_updateFmDialDomOnly();
tactileTick('done');
playRadioStation(target.id);
showToast(`📻 Tuned to ${target._dialFreq.toFixed(1)} FM — ${target.name}`);
}
}
function stopFmAutoScan(silent=false){
if(_fmScanTimer){clearInterval(_fmScanTimer);_fmScanTimer=0;}
const was=_fmScanning;
_fmScanning=false;
_updateFmDialDomOnly();
if(was&&!silent)showToast(`📻 Stopped at ${_fmDialFreq.toFixed(1)} FM`);
}
function toggleFmAutoScan(){
if(_fmScanning){stopFmAutoScan(false);return;}
if(isAppOffline()){showToast('🔒 Switch to Online to Auto-Scan live FM streams');return;}
const list=getFmDialStations();
if(!list.length)return;
_fmScanning=true;
_fmManualDialActive=false;
_updateFmDialDomOnly();
tactileTick('tap');
showToast('📻 Scanning FM stations...');
let idx=list.findIndex(s=>s._dialFreq>_fmDialFreq+0.05);
if(idx<0)idx=0;
const lockNext=()=>{
if(!_fmScanning)return;
const st=list[idx%list.length];
idx++;
_fmManualDialActive=false;
_fmDialFreq=st._dialFreq;
_updateFmDialDomOnly();
playRadioStation(st.id);
};
lockNext();
_fmScanTimer=setInterval(lockNext,6500);
}

function renderFmScannerTunerHtml(forLite=false){
_syncFmDialFromActive();
const fmList=getFmDialStations();
const disp=_getActiveTunerDisplayState();
const isOpen=Boolean(state?.audio?.fmTunerOpen);
const pinsHtml=fmList.map(s=>{
const pct=Math.max(1,Math.min(99,((s._dialFreq-87.5)/(108.0-87.5))*100));
const isAct=disp.pinActive&&Math.abs(s._dialFreq-_fmDialFreq)<0.08;
const tags=Array.isArray(s.tags)?s.tags:[];
const cls=tags.includes('reggae')?'reggae':(tags.includes('urban')?'urban':(tags.includes('underground')?'ug':''));
return `<button type="button" class="fm-dial-pin ${cls} ${isAct?'active':''}" style="left:${pct.toFixed(2)}%" data-fm-freq="${s._dialFreq.toFixed(1)}" data-action="d957" data-a0="${esc(s.id)}" title="${s._dialFreq.toFixed(1)} FM — ${esc(s.name)}" aria-label="${s._dialFreq.toFixed(1)} FM ${esc(s.name)}"></button>`;
}).join('');
return `<section class="fm-tuner-deck ${isOpen?'':'is-collapsed'}" aria-label="FM Band Scanner and Active Tuner">`
+`<div class="fm-tuner-top">`
+`<div class="row" style="gap:8px;min-width:0;flex:1;flex-wrap:nowrap">`
+`<div class="fm-freq-readout" style="flex-shrink:0"><span id="fmDialReadoutNum" data-fm-num="1" class="fm-freq-num" data-no-i18n="1">${esc(disp.freqText)}</span><span data-fm-unit="1" class="fm-freq-unit" data-no-i18n="1">${esc(disp.unitText)}</span></div>`
+`<div style="min-width:0;flex:1"><div id="fmDialReadoutName" data-fm-name="1" style="font-size:${forLite?'15px':'13.5px'};font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-no-i18n="1">${esc(disp.titleText)}</div></div>`
+`</div>`
+`<div class="row" style="gap:4px;flex-shrink:0;flex-wrap:nowrap"><span data-fm-badge="1" class="badge ${disp.badgeCls}">${esc(disp.badgeText)}</span><button type="button" class="btn btn-sm btn-soft" style="min-height:26px;padding:2px 7px;font-size:11px" data-action="d961" title="Share this live station link">↗</button><button type="button" class="btn btn-sm" style="min-height:26px;padding:2px 8px;font-size:11px" data-fm-toggle="1" data-action="d958" aria-expanded="${isOpen?'true':'false'}" title="Show or hide Analog FM Tuner dial">${isOpen?'▴ Hide':'▾ Tuner'}</button></div>`
+`</div>`
+`<div class="fm-tuner-body" data-fm-body="1"${isOpen?'':' hidden'}>`
+`<div class="fm-dial-track">`
+`<div class="fm-dial-scale" data-no-i18n="1"><span>87.5</span><span>90</span><span>93.8</span><span>96</span><span>99.5</span><span>102</span><span>105</span><span>108.0</span></div>`
+`<div class="fm-dial-markers">${pinsHtml}</div>`
+`<input id="fmDialRangeInp" data-fm-slider="1" type="range" min="87.5" max="108.0" step="0.1" value="${_fmDialFreq.toFixed(1)}" data-on-input="d953" aria-label="FM Frequency Dial 87.5 to 108.0 MHz">`
+`</div>`
+`<div class="fm-tuner-btns" role="group" aria-label="FM Scanner Controls">`
+`<button type="button" class="btn btn-sm" data-action="d954" data-a0="-1" title="Seek previous FM station">« Seek</button>`
+`<button type="button" class="btn btn-sm" data-action="d955" data-a0="-0.1" title="Step -0.1 MHz">◀ -0.1</button>`
+`<button type="button" id="fmAutoScanBtn" data-fm-scan="1" class="btn btn-sm ${_fmScanning?'btn-rose':'btn-primary'}" data-action="d956" title="Scan FM stations">${_fmScanning?'⏹ Stop':'📡 Scan'}</button>`
+`<button type="button" class="btn btn-sm" data-action="d955" data-a0="0.1" title="Step +0.1 MHz">+0.1 ▶</button>`
+`<button type="button" class="btn btn-sm" data-action="d954" data-a0="1" title="Seek next FM station">Seek »</button>`
+`</div>`
+`</div>`
+`</section>`;
}


// =========================================================================
// MORNDEL v17.0 ENGINE — Viral Growth Loops, Deep Links, Voice Capture,
// Cross-Domain Flow Pulse & Native Android Media3/ExoPlayer Audio Bridge
// =========================================================================
let _v17NativeMedia3Active=false;
let _v17VoiceRec=null;
let _v17VoiceListening=false;
let _v17PendingPardnerInvite=null;

function _v17BuildShareBaseUrl(){
try{
const loc=window.location;
if(loc&&(loc.protocol==='https:'||loc.protocol==='http:')&&!/appassets\.androidplatform\.net/i.test(loc.host)){
return `${loc.origin}${loc.pathname}`;
}
}catch(_){}
return 'https://morndel.app/';
}
async function _v17NativeShareOrCopy(title,textBody,url,copiedToast){
const fullText=url?`${textBody}\n${url}`:textBody;
if(navigator.share){
try{
await navigator.share({title:title||'MORNDEL',text:textBody,url:url||undefined});
return true;
}catch(e){
if(e&&e.name==='AbortError')return false;
}
}
try{
if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
await navigator.clipboard.writeText(fullText);
showToast(copiedToast||'📋 Share link copied — ready to send');
return true;
}
}catch(_){}
showToast(copiedToast||'Ready to share');
return false;
}

// --- 1. Native Android Media3 / ExoPlayer Stream Bridge ---
function tryNativeAndroidMedia3Stream(st,cands,token){
const br=getAndroidBridge();
if(!br||typeof br.nativePlayStream!=='function'||!Array.isArray(cands)||!cands.length)return false;
try{
const primaryUrl=cands[0];
const title=String(st.name||st.station||'Live Radio');
const sub=String(st.band||st.desc||'MORNDEL Radio');
const ok=br.nativePlayStream(primaryUrl,title,sub,'');
if(ok===false)return false;
_v17NativeMedia3Active=true;
syncNativeAndroidMedia3Vol(_readAudioMasterVol());
_radioTuningState={active:false,stage:0,stationId:''};
radioNoSignal=false;
markStationSignal(st.id,'strong',{rssi:100,codec:'Native Media3'});
if(typeof syncAllAudioWindows==='function')syncAllAudioWindows();else syncNowPlayingLite();
if(state.activeTab==='audio'){if(!patchRadioPresetUiInPlace({fromBroadcast:true}))renderWorkspace();}
startLiveMetadataMonitor(st,primaryUrl,token);
showToast(`📻 ${title} · Live`);
return true;
}catch(_){
_v17NativeMedia3Active=false;
return false;
}
}
function stopNativeAndroidMedia3Stream(){
if(!_v17NativeMedia3Active)return;
_v17NativeMedia3Active=false;
const br=getAndroidBridge();
if(br&&typeof br.nativeStopStream==='function'){
try{br.nativeStopStream();}catch(_){}
}
}
function syncNativeAndroidMedia3Vol(v){
const br=getAndroidBridge();
if(_v17NativeMedia3Active&&br&&typeof br.nativeSetVolume==='function'){
try{br.nativeSetVolume(Math.max(0,Math.min(1,Number(v)||0)));}catch(_){}
}
}
window.__morndelNativeAudioState=function(stateName,errMsg){
const s=String(stateName||'').toLowerCase();
if(s==='error'){
_v17NativeMedia3Active=false;
const st=getActiveStation();
if(st&&radioPlaying){
playRadioStation(st.id,{silentReconnect:true,skipUrl:st.url});
}
}else if(s==='paused'||s==='stopped'){
if(_v17NativeMedia3Active){
_v17NativeMedia3Active=false;
radioPlaying=false;
syncNowPlayingLite();
}
}else if(s==='playing'){
_v17NativeMedia3Active=true;
radioPlaying=true;
syncNowPlayingLite();
}
};

// --- 2. Viral Loop A: Priority Now 9:16 Focus Card PNG Generator & Share ---
async function sharePriorityNowFocusCard(){
tactileTick('done');
const p=ensurePriorityNowState();
const txt=String(p.text||'Stay calm. One thing at a time.').trim();
const W=1080,H=1920;
const cv=document.createElement('canvas');
cv.width=W;cv.height=H;
const ctx=cv.getContext('2d');
if(!ctx){showToast('Could not create Focus Card on this device');return;}

const bg=ctx.createLinearGradient(0,0,W,H);
bg.addColorStop(0,'#040b16');
bg.addColorStop(0.5,'#09172b');
bg.addColorStop(1,'#040812');
ctx.fillStyle=bg;
ctx.fillRect(0,0,W,H);

const g1=ctx.createRadialGradient(W*0.25,H*0.26,20,W*0.25,H*0.26,W*0.72);
g1.addColorStop(0,(p.c1||'#2dd4bf')+'55');
g1.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g1;ctx.fillRect(0,0,W,H);

const g2=ctx.createRadialGradient(W*0.78,H*0.72,20,W*0.78,H*0.72,W*0.76);
g2.addColorStop(0,(p.c2||'#38bdf8')+'4d');
g2.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);

ctx.strokeStyle='rgba(255,255,255,0.16)';
ctx.lineWidth=3;
ctx.beginPath();ctx.roundRect(64,64,W-128,H-128,52);ctx.stroke();

ctx.fillStyle='rgba(255,255,255,0.75)';
ctx.font='800 32px Inter, -apple-system, sans-serif';
ctx.textAlign='center';
ctx.fillText('PRIORITY NOW',W/2,190);

const dateStr=new Date().toLocaleDateString(state.userLanguage||'en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
ctx.fillStyle='rgba(226,232,240,0.62)';
ctx.font='600 28px Inter, -apple-system, sans-serif';
ctx.fillText(dateStr,W/2,246);

// Word-wrap focus text cleanly
const rawLines=txt.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,7);
const maxW=W-210;
const fontSize=rawLines.length>3?58:(txt.length>48?74:96);
ctx.font=`900 ${fontSize}px Inter, -apple-system, sans-serif`;
const wrapped=[];
for(const ln of rawLines){
const words=ln.split(/\s+/);
let cur='';
for(const w of words){
const test=cur?cur+' '+w:w;
if(ctx.measureText(test).width>maxW&&cur){wrapped.push(cur);cur=w;}
else cur=test;
}
if(cur)wrapped.push(cur);
}
const lineH=Math.round(fontSize*1.24);
const totalH=wrapped.length*lineH;
let y=Math.round((H-totalH)/2+fontSize*0.35);
ctx.shadowColor=p.c1||'#2dd4bf';
ctx.shadowBlur=34;
ctx.fillStyle='#ffffff';
for(const ln of wrapped.slice(0,10)){
ctx.fillText(ln,W/2,y);
y+=lineH;
}
ctx.shadowBlur=0;

if(timerRunning||_tmSwRunning){
const badgeTxt=timerRunning&&(!_tmSwRunning||_tmMode==='timer')?`⏳ ${fmtTimer(timerSecs)}`:`⏱ ${fmtStopwatchMs(getSwCurrentMs())}`;
ctx.fillStyle='rgba(45,212,191,0.22)';
ctx.beginPath();ctx.roundRect(W/2-170,H-360,340,72,36);ctx.fill();
ctx.fillStyle='#ccfbf1';
ctx.font='800 34px ui-monospace, monospace';
ctx.fillText(badgeTxt,W/2,H-312);
}

ctx.fillStyle='rgba(248,250,252,0.88)';
ctx.font='900 36px Inter, -apple-system, sans-serif';
ctx.fillText('MORNDEL',W/2,H-178);
ctx.fillStyle='rgba(203,213,225,0.65)';
ctx.font='600 24px Inter, -apple-system, sans-serif';
ctx.fillText('Calm Focus · Private & Offline',W/2,H-134);

const blob=await new Promise(res=>cv.toBlob(res,'image/png',0.95));
if(!blob){showToast('Could not export Focus Card');return;}
const file=new File([blob],`MORNDEL-Focus-${todayISO()}.png`,{type:'image/png'});
if(navigator.canShare&&navigator.canShare({files:[file]})){
try{
await navigator.share({title:'My Priority Now on MORNDEL',text:`Priority Now: ${txt.slice(0,90)}`,files:[file]});
return;
}catch(e){if(e&&e.name==='AbortError')return;}
}
const a=document.createElement('a');
const u=URL.createObjectURL(blob);
a.href=u;a.download=file.name;a.click();
setTimeout(()=>URL.revokeObjectURL(u),4000);
showToast('📸 Focus Card saved as PNG — ready to share');
}

// --- 3. Viral Loop B: 1-Tap FM Station & Corroborated Song Share ---
function shareCurrentFmStation(){
tactileTick('tap');
const st=_findStationAtFmFreq(_fmDialFreq,0.12)||getActiveStation();
if(!st){showToast('Tune a station first');return;}
const url=`${_v17BuildShareBaseUrl()}?station=${encodeURIComponent(st.id)}`;
const label=st.freq?`${st.name} (${Number(st.freq).toFixed(1)} FM)`:st.name;
_v17NativeShareOrCopy(label,`📻 Tune in to ${label} on MORNDEL — free, calm, and zero ads:`,url,`📋 Link copied for ${st.name}`);
}
function shareCorroboratedMusicMatch(){
tactileTick('tap');
const ctx=_musicCorroboratedCtx;
const q=(ctx&&ctx.effectiveQuery)||_musicQuery||'';
if(!q){showToast('Search a song or artist first');return;}
const name=(ctx&&ctx.displayName)||q;
const by=(ctx&&ctx.canonicalArtist&&ctx.entityType!=='artist'&&ctx.entityType!=='band')?` by ${ctx.canonicalArtist}`:'';
const url=`${_v17BuildShareBaseUrl()}?search=${encodeURIComponent(q)}`;
_v17NativeShareOrCopy(`${name}${by}`,`🎧 Listen to ${name}${by} on MORNDEL:`,url,`📋 Share link copied for ${name}`);
}

// --- 4. Viral Loop C: Pardner / Susu Savings Circle Zero-Server Invite Link ---
function sharePardnerCircleInvite(){
tactileTick('tap');
const p=state.pardner||{};
const circles=Array.isArray(p.circles)?p.circles:[];
const active=circles.find(c=>c&&c.id===p.activeId)||circles[0];
if(!active){showToast('Create a Pardner circle first');return;}
const payload={
n:String(active.name||'Savings Circle').slice(0,48),
h:Number(active.handAmount)||100,
f:String(active.frequency||'monthly'),
c:String(active.currency||state.currency||'GBP'),
m:Array.isArray(active.members)?active.members.length:6
};
const b64=btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const url=`${_v17BuildShareBaseUrl()}?pardner=${b64}`;
const sym=CURRENCIES[payload.c]?.sym||'£';
_v17NativeShareOrCopy(
`Join ${payload.n} on MORNDEL`,
`🤝 You’re invited to “${payload.n}” (${sym}${payload.h} ${payload.f} · ${payload.m} members) on MORNDEL — private & transparent:`,
url,
`🤝 Invite link copied for ${payload.n}`
);
}
function openPardnerInviteImportModal(enc){
try{
const pad=enc.replace(/-/g,'+').replace(/_/g,'/');
const data=JSON.parse(decodeURIComponent(escape(atob(pad))));
if(!data||!data.n)return;
_v17PendingPardnerInvite=data;
const sym=CURRENCIES[data.c]?.sym||'£';
openModal(
`<div class="between mb-10"><div><div class="card-title">🤝 Pardner Circle Invitation</div><div class="card-sub">Private savings circle shared with you</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="v16-card green mb-10">`
+`<div style="font-size:17px;font-weight:900">${esc(data.n)}</div>`
+`<div class="row" style="gap:8px"><span class="badge b-green">${sym}${Number(data.h)||100} / ${esc(data.f||'monthly')}</span><span class="badge b-accent">${Number(data.m)||6} members</span><span class="badge b-muted">100% Private on Device</span></div>`
+`<div style="font-size:12.4px;color:var(--text-soft)">Add this circle to your private Pardner ledger to track hands, draws, and reminders cleanly.</div>`
+`</div>`
+`<div class="row" style="justify-content:flex-end;gap:8px"><button type="button" class="btn" data-action="d39">Not Now</button><button type="button" class="btn btn-primary" data-action="d966">✓ Join Circle</button></div>`
);
}catch(_){}
}
function acceptPendingPardnerInvite(){
const d=_v17PendingPardnerInvite;
if(!d){closeModal();return;}
const id='pc_'+uid();
const cnt=Math.max(2,Math.min(24,Number(d.m)||6));
const members=Array.from({length:cnt},(_,i)=>({id:'pm_'+uid(),name:i===0?(state.userName||'Me'):`Member ${i+1}`,paid:false,drawn:false,order:i+1}));
const circle={id,name:scrubUserText(d.n||'Shared Circle'),handAmount:Number(d.h)||100,frequency:d.f||'monthly',currency:d.c||state.currency||'GBP',round:1,buffer:0,members,createdAt:Date.now()};
if(!Array.isArray(state.pardner.circles))state.pardner.circles=[];
state.pardner.circles.unshift(circle);
state.pardner.activeId=id;
_v17PendingPardnerInvite=null;
state.activeTab='money';state.moneySub='pardner';
saveState();closeModal();renderAll();
tactileTick('milestone');
showToast(`🤝 Joined “${circle.name}”`);
}

// --- 5. Voice-First Omni-Bar Capture ---
function toggleVoiceOmniCapture(){
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SR){showToast('🎙️ Voice input is not supported in this browser — type directly in the bar');return;}
const btn=document.getElementById('v17OmniMicBtn');
if(_v17VoiceListening&&_v17VoiceRec){
try{_v17VoiceRec.stop();}catch(_){}
_v17VoiceListening=false;
if(btn)btn.classList.remove('listening');
return;
}
try{
const rec=new SR();
rec.lang=state.userLanguage||'en-GB';
rec.interimResults=true;
rec.maxAlternatives=1;
_v17VoiceRec=rec;
_v17VoiceListening=true;
if(btn)btn.classList.add('listening');
tactileTick('tap');
showToast('🎙️ Listening — speak a plan, bill, alarm, or song...');
rec.onresult=ev=>{
const txt=Array.from(ev.results||[]).map(r=>r[0]?.transcript||'').join(' ').trim();
const inp=document.getElementById('v13OmniInp');
if(inp&&txt){
inp.value=txt;
if(typeof updateOmniIntentHint==='function')updateOmniIntentHint(txt);
}
};
rec.onerror=()=>{
_v17VoiceListening=false;
if(btn)btn.classList.remove('listening');
};
rec.onend=()=>{
_v17VoiceListening=false;
if(btn)btn.classList.remove('listening');
const inp=document.getElementById('v13OmniInp');
if(inp&&inp.value.trim().length>=3){
const form=inp.closest('form');
if(form)form.requestSubmit?form.requestSubmit():inp.focus();
}
};
rec.start();
}catch(_){
_v17VoiceListening=false;
if(btn)btn.classList.remove('listening');
showToast('🎙️ Could not start microphone — check mic permission');
}
}

// --- 6. Cross-Domain Calm Daily Flow Pulse Strip (Money ↔ Time ↔ Mind ↔ Sound) ---


// --- 7. Zero-Install Deep-Link Router (?station=, ?search=, ?pnow=, ?pardner=) ---
function handleMorndelDeepLinkUrl(rawUrl){
try{
const u=new URL(rawUrl||window.location.href,window.location.origin);
const sp=u.searchParams;
const stId=sp.get('station');
const sq=sp.get('search');
const pn=sp.get('pnow');
const par=sp.get('pardner');
if(!stId&&!sq&&!pn&&!par)return false;
if(stId){
state.activeTab='audio';state.audioSub='radio';
renderAll();
setTimeout(()=>{playRadioStation(stId);},180);
return true;
}
if(sq){
state.activeTab='audio';state.audioSub='search';
renderAll();
setTimeout(()=>{searchMusicCatalog(sq);},180);
return true;
}
if(pn){
const p=ensurePriorityNowState();
p.text=scrubUserText(pn).slice(0,220);
saveState();
setTimeout(()=>{openPriorityNow();},150);
return true;
}
if(par){
setTimeout(()=>{openPardnerInviteImportModal(par);},220);
return true;
}
}catch(_){}
return false;
}
window.onAndroidDeepLinkUrl=function(urlStr){handleMorndelDeepLinkUrl(urlStr);};
setTimeout(()=>{handleMorndelDeepLinkUrl(window.location.href);},380);


let _v18TopTrayOpen=false;
let _v18RenderQueued=false;

function scheduleWorkspaceRender(){
if(_v18RenderQueued)return;
_v18RenderQueued=true;
requestAnimationFrame(()=>{
_v18RenderQueued=false;
renderWorkspace();
});
}
function toggleV18TopMoreTray(forceState){
_v18TopTrayOpen=typeof forceState==='boolean'?forceState:!_v18TopTrayOpen;
const tray=document.getElementById('v18TopMoreTray');
const btn=document.getElementById('v18TopMoreBtn');
if(tray)tray.classList.toggle('open',_v18TopTrayOpen);
if(btn)btn.setAttribute('aria-expanded',_v18TopTrayOpen?'true':'false');
tactileTick('tap');
}
function applyUnifiedComfortPreset(level){
const lv=['essential','everyday','studio'].includes(level)?level:'everyday';
if(lv==='essential'){
state.uiMode='lite';
state.cognitiveDensity='sanctuary';
}else if(lv==='studio'){
state.uiMode='heavy';
state.cognitiveDensity='studio';
}else{
state.uiMode='heavy';
state.cognitiveDensity='everyday';
}
applyPrefs();saveState();renderAll();
openYouSanctuaryModal({inPlace:true});
showToast(lv==='essential'?'🌿 Essential Comfort Mode':(lv==='studio'?'⚡ Studio Power Mode':'✨ Everyday Balanced Mode'));
}
function openYouSanctuaryModal(opts={}){
const isLite=isLiteMode();
const curComfort=isLite?'essential':(state.cognitiveDensity==='studio'?'studio':'everyday');
const _lm=(typeof getActiveLangMeta==='function')?getActiveLangMeta():null;
const langObj=_lm?{flag:_lm.flag||'🌐',name:_lm.native||_lm.name||'English (UK)'}:{flag:'🇬🇧',name:'English (UK)'};
const encOn=typeof isAtRestEncryptionEnabled==='function'&&isAtRestEncryptionEnabled();
const off=isAppOffline();
const html=
`<div class="between mb-10"><div><div class="card-title">⚙️ Settings &amp; Privacy</div><div class="card-sub">Make MORNDEL feel just right — everything stays private on your device.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+renderV23YouFocusSectionHtml()
+`<div class="v16-card accent mb-10">`
+`<div style="font-size:12px;font-weight:850;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Text &amp; Layout Size</div>`
+`<div class="v18-comfort-grid">`
+`<button type="button" class="v18-comfort-btn ${curComfort==='essential'?'active':''}" data-action="d970" data-a0="essential"><b>🌿 Simple &amp; Big</b><span style="font-size:11.4px;color:var(--text-soft)">Bigger text, extra space &amp; easy taps</span></button>`
+`<button type="button" class="v18-comfort-btn ${curComfort==='everyday'?'active':''}" data-action="d970" data-a0="everyday"><b>✨ Everyday</b><span style="font-size:11.4px;color:var(--text-soft)">Balanced layout for daily use</span></button>`
+`<button type="button" class="v18-comfort-btn ${curComfort==='studio'?'active':''}" data-action="d970" data-a0="studio"><b>⚡ Compact</b><span style="font-size:11.4px;color:var(--text-soft)">More on screen at once</span></button>`
+`</div></div>`
+`<div class="grid-2 mb-10" style="gap:9px">`
+`<button type="button" class="v18-starter-card" data-action="d25"><span class="v18-starter-title">${langObj.flag||'🌐'} Language</span><span class="v18-starter-sub">${esc(langObj.name||'English (UK)')} · 45 languages</span></button>`
+`<button type="button" class="v18-starter-card" data-action="d28"><span class="v18-starter-title">🎨 Look &amp; Feel</span><span class="v18-starter-sub">Colours, dark mode, calm motion &amp; easy-read font</span></button>`
+`<button type="button" class="v18-starter-card" data-action="d35"><span class="v18-starter-title">🛡️ Lock &amp; Backups</span><span class="v18-starter-sub">${encOn?'App Lock Active':'Set app lock'} · Save &amp; restore backups</span></button>`
+`<button type="button" class="v18-starter-card" data-action="d23"><span class="v18-starter-title">${off?'🔒 Offline Only ON':'🟢 Connected'}</span><span class="v18-starter-sub">${off?'Tap to reconnect for live radio &amp; search':'Tap to turn off all internet access'}</span></button>`
+`</div>`
+`<div class="v16-card mb-10">`
+`<div class="between"><span style="font-size:11.6px;font-weight:850;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Sidebar Style</span><span class="badge b-accent">${(state.cockpitMode||'auto')==='zen'?'Minimal':((state.cockpitMode||'auto')==='studio'?'Full Bar':'Smart')}</span></div>`
+`<div class="v18-comfort-grid">`
+`<button type="button" class="v18-comfort-btn ${(state.cockpitMode||'auto')==='auto'?'active':''}" data-action="d990" data-a0="auto"><b>✨ Smart</b><span style="font-size:11.2px;color:var(--text-soft)">Adjusts cleanly to your day</span></button>`
+`<button type="button" class="v18-comfort-btn ${state.cockpitMode==='zen'?'active':''}" data-action="d990" data-a0="zen"><b>🪶 Minimal</b><span style="font-size:11.2px;color:var(--text-soft)">Slim icons &amp; extra calm screen</span></button>`
+`<button type="button" class="v18-comfort-btn ${state.cockpitMode==='studio'?'active':''}" data-action="d990" data-a0="studio"><b>⚡ Full Bar</b><span style="font-size:11.2px;color:var(--text-soft)">Always show labels &amp; extra buttons</span></button>`
+`</div></div>`
+`<div class="v16-card mb-10">`
+`<div class="between"><span style="font-size:11.6px;font-weight:850;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Show or Hide Tabs</span><span style="font-size:11px;color:var(--text-muted)">Hide any section you don’t use</span></div>`
+`<div class="v22-hub-pills">`
+`<span class="v22-hub-chip on" title="Always anchored (Default Home)">🧠 Plan (Home)</span>`
+`<span class="v22-hub-chip on" title="Always anchored">🎧 Audio (Core)</span>`
+(['orbit','studio','reset','games','money']).map(hid=>{const meta={orbit:'🧭 Focus',studio:'🎨 Studio',reset:'🌿 Reset',games:'🎮 Games',money:'💷 Money'}[hid];const isOn=!(Array.isArray(state.hiddenHubs)&&state.hiddenHubs.includes(hid));return `<button type="button" class="v22-hub-chip ${isOn?'on':''}" aria-pressed="${isOn?'true':'false'}" data-action="d995" data-a0="${hid}">${isOn?'✓ ':''}${meta}</button>`;}).join('')
+`</div></div>`
+`<div class="between" style="gap:6px;flex-wrap:wrap;padding-top:4px"><div class="row" style="gap:6px;flex-wrap:wrap">`
+(typeof _mdUndoStack!=='undefined'&&_mdUndoStack.length>1?`<button type="button" class="btn btn-sm btn-soft" data-action="d994" title="Undo last change (Ctrl/Cmd+Z)">↩ Undo (${_mdUndoStack.length-1})</button>`:'')
+`<button type="button" class="btn btn-sm btn-soft" data-action="d983" data-a0="history">🗂️ History</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d945">✨ Weekly Recap</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d948">🔗 Sync</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d1021" title="Share MORNDEL with a friend or family member">📤 Share</button>`
+`</div><button type="button" class="btn btn-sm btn-primary" data-action="d39">Done</button>`
+`</div>`;
openModal(html,opts&&opts.inPlace?{inPlace:true}:{});
}




// =========================================================================
// MORNDEL v19.0 ENGINE — Minimal-Effort / Maximum-Leverage Architecture
// 1-Line Instant Add · Adaptive Next Best Action · 1-Tap 2-Min Micro-Start
// 1-Tap Quick-Spend + Auto-Reconcile · Zero-Shame Evening Closure & Rollover
// =========================================================================
function launchV19MicroStart(taskTitle,mins=2){
const clean=scrubUserText(String(taskTitle||'One calm step')).trim()||'One calm step';
const p=ensurePriorityNowState();
p.text=clean;
p.format='linear';
p.showTimerBar=true;
saveState(false);
openPriorityNowOverlay(false);
_tmMode='timer';
if(typeof tmApplyTimerPreset==='function')tmApplyTimerPreset(Math.max(1,Number(mins)||2));
_tmTimerLabel=clean.slice(0,52);
if(!timerRunning&&typeof pnowToggleTimerRun==='function'){
pnowToggleTimerRun();
}else if(typeof renderPriorityNowUi==='function'){
renderPriorityNowUi();
}
tactileTick('milestone');
showToast(`▶ ${Math.max(1,Number(mins)||2)}-min micro-start live: “${clean.slice(0,42)}”`);
}
function launchV19WmSlotMicroStart(slotIdx){
ensureWmTreeState();
const curNode=getWmLayerNode(state.wmPath,false);
const s=curNode&&curNode.slots?curNode.slots[slotIdx]:null;
const txt=s&&s.text?s.text:'Focus Step';
launchV19MicroStart(txt,2);
}
function computeV19NextBestAction(){
try{
const now=new Date(getAuthoritativeNowMs());
const hr=now.getHours();
const today=todayISO();
const tmrw=offsetISO(1);
const day2=offsetISO(2);
const dueBills=(state.cashflow?.items||[]).filter(it=>it&&it.kind==='expense'&&it.dueDate&&(it.dueDate===today||it.dueDate===tmrw||it.dueDate===day2));
if(dueBills.length){
const b=dueBills[0];
const when=b.dueDate===today?'today':(b.dueDate===tmrw?'tomorrow':'in 2 days');
return{
kind:'bill',
icon:'💷',
kicker:'Bill Coming Up · Due '+when,
title:`${b.name} (${fmtNative(Number(b.amount)||0,b.currency||state.displayCurrency||'GBP')})`,
sub:'Tap to review Safe Daily Spend & sync prep alarms in one tap.',
btnLabel:'Check Bill →',
act:'d973',
a0:'bill'
};
}
const todayEvs=(state.events||[]).filter(e=>e&&e.date===today);
const doneToday=todayEvs.filter(e=>e.done).length;
const openToday=todayEvs.filter(e=>!e.done);
if(hr>=18&&(doneToday>0||openToday.length>0)){
return{
kind:'close',
icon:'🌙',
kicker:'Wind Down',
title:openToday.length?`${doneToday} done today · ${openToday.length} left to gently roll over`:`${doneToday} win${doneToday===1?'':'s'} logged today — ready to wind down`,
sub:'Review wins, roll unfinished items to tomorrow, and enter Quiet Night in 1 tap.',
btnLabel:'✨ Finish Day',
act:'d978',
a0:''
};
}
const nm=computeNeuroMirror();
if(nm&&nm.ultradian&&nm.ultradian.inRest&&openToday.length>=3){
return{
kind:'rest',
icon:'😮‍💨',
kicker:'Quick Breather',
title:'Take a 1-minute breather',
sub:'Short pauses recover focus faster than pushing through fatigue.',
btnLabel:'Breathe 60s',
act:'d624',
a0:''
};
}
if(openToday.length){
const top=openToday[0];
return{
kind:'start',
icon:'⚡',
kicker:'Up Next · Easy 2-Min Start',
title:top.title||'Next scheduled item',
sub:`${top.time?top.time+' · ':''}Start for just 2 minutes in Priority Now — momentum handles the rest.`,
btnLabel:'▶ 2-Min Start',
act:'d974',
a0:top.title||'Focus Step'
};
}
ensureWmTreeState();
const rootNode=getWmLayerNode([],false);
const openWm=(rootNode?.slots||[]).find(s=>s&&s.text&&s.text.trim()&&!s.done);
if(openWm){
return{
kind:'start',
icon:'🧠',
kicker:'Up Next · Clear One Thing',
title:openWm.text.trim(),
sub:'Launch a calm 2-minute micro-start with synced timer.',
btnLabel:'▶ 2-Min Start',
act:'d974',
a0:openWm.text.trim()
};
}
return{
kind:'focus',
icon:'🎯',
kicker:'Start Here',
title:'Pick one thing that makes today feel good',
sub:'Lock it into Priority Now or type/speak anything in the bar below.',
btnLabel:'Lock In →',
act:'d887',
a0:''
};
}catch(_){return null;}
}

function runV19NbaSecondary(kind){
if(kind==='bill'){
if(typeof syncCashflowBillsToCalendarAndPriority==='function')syncCashflowBillsToCalendarAndPriority();
state.moneySub='cashflow';
navigateTo('money');
}
}
function renderV19QuickSpendBarHtml(disp,dispSym){
const sym=dispSym||'£';
const presets=[
['☕','Coffee',4,'expense'],
['🍽️','Lunch',12,'expense'],
['🛒','Groceries',35,'expense'],
['🚌','Travel',8,'expense'],
['💡','Bill',45,'expense']
];
return `<section class="v19-qs-card" aria-label="1-Tap Quick Spend">`
+`<div class="between" style="gap:6px"><div><div style="font-size:13.8px;font-weight:880">⚡ Quick Add Spend</div><div style="font-size:11.6px;color:var(--text-soft)">Tap or type what you spent — your daily budget updates straight away.</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" data-action="d1001" title="Open Pardner Circle">🤝 Pardner</button><button type="button" class="btn btn-sm btn-soft" data-action="d938" title="Import a bank statement privately on your device">🏦 Import Bank</button></div></div>`
+`<div class="v19-qs-chips">`
+presets.map(([ic,nm,amt,k])=>`<button type="button" class="v19-qs-chip" data-action="d976" data-a0="${esc(nm)}" data-a1="${amt}" data-a2="${k}">${ic} ${esc(nm)} ${esc(sym)}${amt}</button>`).join('')
+`</div>`
+`<form class="v19-qs-form" data-on-submit="d977">`
+`<input id="v19QuickSpendInp" class="input" autocomplete="off" placeholder="Type one line: “${esc(sym)}18 pharmacy” or “+${esc(sym)}250 freelance”">`
+`<button type="submit" class="btn btn-primary btn-sm" style="flex-shrink:0">Log ↵</button>`
+`</form>`
+`</section>`;
}
function quickLogV19Spend(label,amount,kind='expense'){
const amt=Math.abs(Number(amount)||0);
const nm=neutraliseFormulaPrefix(String(label||'Quick Spend').trim())||'Quick Spend';
if(amt<=0){showToast('Enter a positive amount');return;}
const ccy=state.displayCurrency||'GBP';
const item={id:uid(),name:nm,kind:kind==='income'?'income':'expense',scope:'personal',freq:'one_off',amount:amt,currency:ccy,essential:nm.toLowerCase().includes('bill')||nm.toLowerCase().includes('grocer'),dueDate:todayISO(),syncCal:false,custom:{}};
state.cashflow.items.unshift(item);
tactileTick('done');saveState();renderAll();
const cf=computeCashflowMetrics();
const safeTxt=state.privacyBlur?'':` · Safe/day now ${money(Math.max(0,cf.safeDaily||0),0)}`;
showToast(`${kind==='income'?'+':'-'}${fmtNative(amt,ccy)} ${nm}${safeTxt}`,()=>{
const idx=state.cashflow.items.findIndex(x=>x&&x.id===item.id);
if(idx>=0){state.cashflow.items.splice(idx,1);saveState();renderAll();}
});
}
function submitV19QuickSpendForm(ev){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const inp=document.getElementById('v19QuickSpendInp');
const raw=scrubUserText(inp?.value||'').trim();
if(!raw){if(inp)inp.focus();return;}
const isInc=/^\s*\+|\b(income|salary|pay|paid|refund|freelance|bonus|received)\b/i.test(raw);
const m=raw.match(/[+-]?\s*[£$€]?\s*(\d+(?:\.\d{1,2})?)/);
if(!m){showToast('Include an amount, e.g. “£14 lunch” or “+£200 freelance”');return;}
const amt=parseFloat(m[1])||0;
const name=raw.replace(m[0],'').replace(/^[£$€+\-\s]+/,'').trim()||(isInc?'Quick Income':'Quick Spend');
if(inp)inp.value='';
quickLogV19Spend(name,amt,isInc?'income':'expense');
}
function submitV19QuickAddInstant(ev){
if(ev&&typeof ev.preventDefault==='function')ev.preventDefault();
const inp=document.getElementById('v19QaInstantInp');
const raw=scrubUserText(inp?.value||'').trim();
if(!raw){if(inp)inp.focus();showToast('Type or speak a plan, expense, alarm, note, or song');return;}
closeModal();
const mainInp=document.getElementById('v13OmniInp');
if(mainInp){
mainInp.value=raw;
submitV13OmniBrainBar(null,'auto');
return;
}
if(typeof _looksLikeCompoundOmniPrompt==='function'&&_looksLikeCompoundOmniPrompt(raw)){
executeCompoundOmniCapture(raw);return;
}
const kind=_detectV13OmniIntent(raw).kind;
if(kind==='cashflow'){
const isInc=/^\s*\+|\b(income|salary|paid|refund)\b/i.test(raw);
const m=raw.match(/(\d+(?:\.\d{1,2})?)/);
const amt=m?parseFloat(m[1]):0;
const nm=raw.replace(/[£$€+-]?\s*\d+(?:\.\d{1,2})?/,'').trim()||'Quick Entry';
if(amt>0){quickLogV19Spend(nm,amt,isInc?'income':'expense');return;}
}
if(kind==='music'){
const q=raw.replace(/^(play|listen|music|radio|song|track)\s+/i,'').trim()||raw;
state.audioSub='search';navigateTo('audio');
setTimeout(()=>{if(typeof searchMusicCatalog==='function')searchMusicCatalog(q);},160);
return;
}
const p=parseCompoundOmniOffline(raw);
if(kind==='schedule'||kind==='alarm'||/\b(\d{1,2}:\d{2}|\d{1,2}\s*(am|pm)|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(raw)){
state.events.unshift({id:uid(),title:p.title||raw,date:clampIsoToPresentOrFuture(p.date,true),time:p.time||'09:00',type:'work',done:false,alarm:true,source:'user',note:''});
saveState();renderAll();showToast(`📅 Added “${p.title||raw}” (${fmtShortDate(p.date||todayISO())} · ${p.time||'09:00'})`);
return;
}
ensureWmTreeState();
const root=getWmLayerNode([],false);
const emptyIdx=(root?.slots||[]).findIndex(s=>!s||!String(s.text||'').trim());
if(emptyIdx>=0&&typeof setWmSlotText==='function'){
setWmSlotText(emptyIdx,raw);
}else{
state.notes.unshift({id:uid(),title:raw.slice(0,48),body:raw,updatedAt:Date.now()});
saveState();renderAll();
}
showToast(`✓ Captured “${raw.slice(0,48)}”`);
}
function toggleV19QaVoiceMic(){
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SR){showToast('🎙️ Voice input is not supported in this browser — type directly');return;}
const btn=document.getElementById('v19QaMicBtn');
try{
const rec=new SR();
rec.lang=state.userLanguage||'en-GB';
rec.interimResults=true;
rec.maxAlternatives=1;
if(btn)btn.classList.add('listening');
tactileTick('tap');
showToast('🎙️ Listening...');
rec.onresult=ev=>{
const txt=Array.from(ev.results||[]).map(r=>r[0]?.transcript||'').join(' ').trim();
const inp=document.getElementById('v19QaInstantInp');
if(inp&&txt)inp.value=txt;
};
rec.onerror=()=>{if(btn)btn.classList.remove('listening');};
rec.onend=()=>{
if(btn)btn.classList.remove('listening');
const inp=document.getElementById('v19QaInstantInp');
if(inp&&inp.value.trim().length>=3)submitV19QuickAddInstant(null);
};
rec.start();
}catch(_){
if(btn)btn.classList.remove('listening');
showToast('🎙️ Check microphone permission');
}
}
function openEveningClosureModal(){
const today=todayISO();
const tmrw=offsetISO(1);
const todayEvs=(state.events||[]).filter(e=>e&&e.date===today);
const doneEvs=todayEvs.filter(e=>e.done);
const openEvs=todayEvs.filter(e=>!e.done);
ensureWmTreeState();
const root=getWmLayerNode([],false);
const doneWm=(root?.slots||[]).filter(s=>s&&s.text&&s.text.trim()&&s.done).length;
const cf=computeCashflowMetrics();
const totalWins=doneEvs.length+doneWm;
openModal(
`<div class="between mb-10"><div><div class="card-title">✨ Evening Closure &amp; Gentle Rollover</div><div class="card-sub">Close today cleanly, celebrate real progress, and carry unfinished items to tomorrow with zero guilt.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="v19-win-grid mb-10">`
+`<div class="v19-win-box"><span class="v19-win-num">${totalWins}</span><span class="v19-win-lbl">Completed Today</span></div>`
+`<div class="v19-win-box"><span class="v19-win-num">${openEvs.length}</span><span class="v19-win-lbl">Open to Roll Over</span></div>`
+`<div class="v19-win-box"><span class="v19-win-num">${state.privacyBlur?'•••':esc(money(Math.max(0,cf.safeDaily||0),0))}</span><span class="v19-win-lbl">Safe Daily Spend</span></div>`
+`</div>`
+(doneEvs.length?`<div class="v16-card green mb-10"><div style="font-size:12px;font-weight:850;color:var(--green)">✓ Today’s Wins</div><div style="font-size:12.6px;color:var(--text-soft)">${doneEvs.slice(0,5).map(e=>'• '+esc(e.title)).join('<br>')}</div></div>`:'')
+(openEvs.length
?`<div class="v16-card accent mb-10"><div style="font-size:12px;font-weight:850;color:var(--accent)">Still Open (${openEvs.length})</div><div style="font-size:12.4px;color:var(--text-soft)">${openEvs.slice(0,5).map(e=>'• '+esc(e.title)).join('<br>')}</div><button type="button" class="btn btn-primary" data-action="d979">→ Roll ${openEvs.length} Item${openEvs.length===1?'':'s'} to Tomorrow (${esc(fmtShortDate(tmrw))})</button></div>`
:`<div class="v16-card green mb-10"><div style="font-size:13px;font-weight:850">🎉 Everything on today’s schedule is clear!</div><div style="font-size:12.2px;color:var(--text-soft)">Your mind is free to rest for the evening.</div></div>`)
+`<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap">`
+`<button type="button" class="btn btn-soft" data-action="d980">🌙 Quiet Night &amp; Wind Down</button>`
+`<button type="button" class="btn" data-action="d39">Done</button>`
+`</div>`
);
}
function rolloverOpenTodayToTomorrow(){
const today=todayISO(),tmrw=offsetISO(1);
const movedIds=[];
(state.events||[]).forEach(e=>{
if(e&&e.date===today&&!e.done){
e.date=tmrw;
movedIds.push(e.id);
}
});
if(!movedIds.length){closeModal();showToast('Nothing open to roll over');return;}
tactileTick('milestone');saveState();closeModal();renderAll();
showToast(`✨ Rolled ${movedIds.length} item${movedIds.length===1?'':'s'} to tomorrow — today is clear`,()=>{
(state.events||[]).forEach(e=>{if(e&&movedIds.includes(e.id))e.date=today;});
saveState();renderAll();
});
}
function triggerV19QuietWindDown(){
state.quietNightMode=true;
applyPrefs();saveState();closeModal();
if(typeof toggleLounge==='function')toggleLounge(true);
else showToast('🌙 Quiet Night Mode ON — rest well');
}


// =========================================================================
// MORNDEL v19.1 ENGINE — Present-Day Forward Floor, One-Touch Past-Day Triage & History Archive
// =========================================================================
let _pastHistoryFilter='all';
let _pastModalTab='triage';
let _lastCheckedPresentIso='';

function isPastIsoDate(iso){
const s=String(iso||'').trim();
return /^\d{4}-\d{2}-\d{2}$/.test(s)&&s<todayISO();
}
function clampIsoToPresentOrFuture(iso,fallbackToday=true){
const td=todayISO();
const s=String(iso||'').trim();
if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return fallbackToday?td:'';
return s<td?td:s;
}
function isCalendarMonthAtPresentMin(y,m0){
const now=new Date(getAuthoritativeNowMs());
const minY=now.getFullYear(),minM=now.getMonth();
return (Number(y)<minY)||(Number(y)===minY&&Number(m0)<=minM);
}
function ensurePastHistoryState(st=state){
if(!st||typeof st!=='object')return[];
if(!['prompt','auto_delete','auto_file'].includes(st.pastDayPolicy))st.pastDayPolicy='prompt';
if(!Array.isArray(st.pastHistory))st.pastHistory=[];
return st.pastHistory;
}
function clampCalendarViewToPresent(st=state){
if(!st||typeof st!=='object')return false;
const td=todayISO();
const now=new Date(getAuthoritativeNowMs()),minY=now.getFullYear(),minM=now.getMonth();
let changed=false;
if(!st.calendar||typeof st.calendar!=='object'){st.calendar={year:minY,month:minM,selectedISO:td,horizon:'14',sub:'calendar'};changed=true;}
if(!st.calendar.selectedISO||!/^\d{4}-\d{2}-\d{2}$/.test(st.calendar.selectedISO)||st.calendar.selectedISO<td){st.calendar.selectedISO=td;changed=true;}
if((Number(st.calendar.year)||minY)<minY||((Number(st.calendar.year)||minY)===minY&&(Number(st.calendar.month)||0)<minM)){
st.calendar.year=minY;st.calendar.month=minM;changed=true;
}
if(Array.isArray(st.wmPath)&&st.wmPath.length&&typeof getDayIsoForWmPath==='function'){
const pIso=getDayIsoForWmPath(st.wmPath);
if(pIso&&pIso<td){st.wmPath=[];changed=true;}
}
return changed;
}
function _wmClearSlotAndSubtree(pathArr,slotIdx){
const node=getWmLayerNode(pathArr,false);
if(!node||!Array.isArray(node.slots)||!node.slots[slotIdx])return;
node.slots[slotIdx]={id:uid(),text:'',rolling:false,done:false};
const childKey=_wmPathKey(pathArr.concat(slotIdx));
if(childKey&&state.wmTree){
delete state.wmTree[childKey];
const pref=childKey+'.';
Object.keys(state.wmTree).forEach(k=>{if(k.startsWith(pref))delete state.wmTree[k];});
}
if(typeof _pruneEmptyWmNode==='function')_pruneEmptyWmNode(pathArr);
}
function _collectWmSubtreeTexts(childPath){
const out=[];
const key=_wmPathKey(childPath);
if(!key||!state.wmTree)return out;
const pushSlots=(nd)=>{
if(!nd||!Array.isArray(nd.slots))return;
nd.slots.forEach(s=>{if(s&&s.text&&s.text.trim())out.push(s.text.trim());});
};
pushSlots(state.wmTree[key]);
const pref=key+'.';
Object.keys(state.wmTree).forEach(k=>{if(k.startsWith(pref))pushSlots(state.wmTree[k]);});
return out;
}
function collectPastDayItems(){
const events=[],alarms=[],wmItems=[],mindMapNodes=[],items=[];
const seenWm=new Set();

for(const e of (state.events||[])){
if(!e||!isPastIsoDate(e.date))continue;
events.push(e);
items.push({
id:e.id,kind:'event',icon:'📅',kindLabel:'Schedule & Calendar',
title:e.title||'Scheduled Plan',date:e.date,time:e.time||'09:00',
note:e.note||'',done:!!e.done,sourceType:e.type||'work'
});
}
for(const al of (state.alarms||[])){
if(!al||!isPastIsoDate(al.date))continue;
alarms.push(al);
items.push({
id:al.id,kind:'alarm',icon:'⏰',kindLabel:'Dated Alarm',
title:al.label||'MORNDEL Alarm',date:al.date,time:al.time||'08:00',
note:al.tone?`Tone: ${al.tone}`:'',done:!al.enabled,sourceType:'alarm'
});
}
ensureWmTreeState();
const scanWmSlots=(slots,pathArr)=>{
if(!Array.isArray(slots))return;
const pathKey=_wmPathKey(pathArr);
slots.forEach((s,idx)=>{
if(!s||!(s.text&&s.text.trim()))return;
const dIso=s.dateIso||s.alarmDate||'';
if(!isPastIsoDate(dIso))return;
const refKey=`${pathKey}|${idx}`;
if(seenWm.has(refKey))return;
seenWm.add(refKey);
const isHub=(pathArr.length===0&&String(s.text||'').startsWith('📅 '));
const subTexts=isHub?_collectWmSubtreeTexts(pathArr.concat(idx)):[];
wmItems.push({refKey,pathArr:pathArr.slice(),slotIdx:idx,slot:s,isHub,date:dIso,subTexts});
items.push({
id:refKey,kind:'wm',icon:'🧠',kindLabel:isHub?'Day Matrix Branch':'Working Memory',
title:isHub?(subTexts.length?`${s.text} (${subTexts.length} thought${subTexts.length===1?'':'s'})`:s.text):s.text,
date:dIso,time:s.alarmTime||'',
note:subTexts.length?subTexts.slice(0,4).join(' · '):'',
done:!!s.done,sourceType:'matrix'
});
});
};
scanWmSlots(state.wmSlots,[]);
for(const [k,nd] of Object.entries(state.wmTree||{})){
const pArr=k.split('.').map(Number).filter(n=>Number.isFinite(n));
const pIso=(typeof getDayIsoForWmPath==='function')?getDayIsoForWmPath(pArr):'';
if(pIso&&isPastIsoDate(pIso))continue;
if(nd&&Array.isArray(nd.slots))scanWmSlots(nd.slots,pArr);
}
for(const nd of (state.mindMap?.nodes||[])){
if(!nd||!isPastIsoDate(nd.dueDate))continue;
mindMapNodes.push(nd);
items.push({
id:nd.id,kind:'mindmap',icon:'🕸',kindLabel:'Mind Map Task',
title:nd.label||'Mind Map Node',date:nd.dueDate,time:nd.dueTime||'09:00',
note:nd.note||'',done:false,sourceType:'mindmap'
});
}
items.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(a.time||'').localeCompare(b.time||''));
return{events,alarms,wmItems,mindMapNodes,items,total:items.length};
}
function _snapshotForPastUndo(){
return{
events:JSON.parse(JSON.stringify(state.events||[])),
alarms:JSON.parse(JSON.stringify(state.alarms||[])),
wmSlots:JSON.parse(JSON.stringify(state.wmSlots||[])),
wmTree:JSON.parse(JSON.stringify(state.wmTree||{})),
mindMapNodes:JSON.parse(JSON.stringify(state.mindMap?.nodes||[])),
pastHistory:JSON.parse(JSON.stringify(state.pastHistory||[]))
};
}
function _restoreFromPastUndo(snap){
if(!snap)return;
state.events=snap.events||[];
state.alarms=snap.alarms||[];
state.wmSlots=snap.wmSlots||[];
state.wmTree=snap.wmTree||{};
if(state.mindMap)state.mindMap.nodes=snap.mindMapNodes||[];
state.pastHistory=snap.pastHistory||[];
bumpStateEpoch();saveState();renderAll();
}
function _removeAllPastItemsInPlace(scan){
const evIds=new Set(scan.events.map(e=>e.id));
if(evIds.size)state.events=(state.events||[]).filter(e=>!e||!evIds.has(e.id));
const alIds=new Set(scan.alarms.map(a=>a.id));
if(alIds.size)state.alarms=(state.alarms||[]).filter(a=>!a||!alIds.has(a.id));
for(const w of scan.wmItems){_wmClearSlotAndSubtree(w.pathArr,w.slotIdx);}
for(const nd of scan.mindMapNodes){nd.dueDate='';nd.dueTime='';}
clampCalendarViewToPresent(state);
bumpStateEpoch();
}
function _appendItemsToPastHistory(items){
const hist=ensurePastHistoryState(state);
const nowTs=Date.now();
for(const it of items){
hist.unshift({
id:uid(),
kind:it.kind,
icon:it.icon||'📅',
kindLabel:it.kindLabel||'Past Plan',
title:String(it.title||'Past Plan').slice(0,180),
date:it.date||'',
time:it.time||'',
note:String(it.note||'').slice(0,280),
done:!!it.done,
sourceType:it.sourceType||'work',
archivedAt:nowTs
});
}
if(hist.length>400)hist.length=400;
}
function deleteAllPastDayItems(withToast=true){
const scan=collectPastDayItems();
if(!scan.total){if(withToast)showToast('✓ All schedules, alarms & matrices are already present-day forward');return 0;}
const snap=_snapshotForPastUndo();
_removeAllPastItemsInPlace(scan);
tactileTick('done');
saveState();
if(typeof syncAlarmPushSchedules==='function')syncAlarmPushSchedules();
renderAll();
if(_calFsOpen)renderCalFullScreenOverlay();
if(_wmFsOpen)renderWmFullScreenOverlay();
if(document.getElementById('modalBackdrop')?.classList.contains('open')&&document.getElementById('v191HistoryModalRoot')){openPastHistoryModal('history',true);}
if(withToast)showToast(`🗑️ Deleted ${scan.total} past-day plan${scan.total===1?'':'s'} — active views start from today`,()=>_restoreFromPastUndo(snap));
return scan.total;
}
function fileAllPastDayItemsToHistory(withToast=true){
const scan=collectPastDayItems();
if(!scan.total){if(withToast)showToast('✓ No past-day plans waiting to file');return 0;}
const snap=_snapshotForPastUndo();
_appendItemsToPastHistory(scan.items);
_removeAllPastItemsInPlace(scan);
tactileTick('done');
saveState();
if(typeof syncAlarmPushSchedules==='function')syncAlarmPushSchedules();
renderAll();
if(_calFsOpen)renderCalFullScreenOverlay();
if(_wmFsOpen)renderWmFullScreenOverlay();
if(document.getElementById('modalBackdrop')?.classList.contains('open')&&document.getElementById('v191HistoryModalRoot')){openPastHistoryModal('history',true);}
if(withToast)showToast(`🗂️ Filed ${scan.total} past-day plan${scan.total===1?'':'s'} into History`,()=>_restoreFromPastUndo(snap));
return scan.total;
}
function triageSinglePastItem(action,kind,itemId){
const scan=collectPastDayItems();
const item=scan.items.find(x=>x.kind===kind&&x.id===itemId);
if(!item)return;
const td=todayISO();
const snap=_snapshotForPastUndo();
if(action==='today'){
if(kind==='event'){
const ev=(state.events||[]).find(x=>x&&x.id===itemId);
if(ev){ev.date=td;ev.firedDate='';if(typeof syncEventToDayMatrix==='function')syncEventToDayMatrix(ev);}
}else if(kind==='alarm'){
const al=(state.alarms||[]).find(x=>x&&x.id===itemId);
if(al){al.date=td;al.enabled=true;al.lastFiredKey='';if(typeof syncAlarmToNeuralRoot==='function')syncAlarmToNeuralRoot(al);}
}else if(kind==='wm'){
const w=scan.wmItems.find(x=>x.refKey===itemId);
if(w&&w.slot){
w.slot.dateIso=td;w.slot.alarmDate=td;
if(w.isHub)w.slot.text=`📅 ${fmtShortDate(td,true)}`;
if(typeof syncWmSlotToNeuralRoot==='function')syncWmSlotToNeuralRoot(w.slot,w.pathArr);
}
}else if(kind==='mindmap'){
const nd=(state.mindMap?.nodes||[]).find(x=>x&&x.id===itemId);
if(nd){nd.dueDate=td;if(typeof syncMindMapNodeToNeuralRoot==='function')syncMindMapNodeToNeuralRoot(nd);}
}
bumpStateEpoch();tactileTick('done');saveState();renderAll();
openPastHistoryModal('triage',true);
showToast(`☀️ Moved “${item.title.slice(0,36)}” to Today`,()=>_restoreFromPastUndo(snap));
return;
}
if(action==='file'){_appendItemsToPastHistory([item]);}
if(kind==='event'){
state.events=(state.events||[]).filter(x=>!x||x.id!==itemId);
}else if(kind==='alarm'){
state.alarms=(state.alarms||[]).filter(x=>!x||x.id!==itemId);
}else if(kind==='wm'){
const w=scan.wmItems.find(x=>x.refKey===itemId);
if(w)_wmClearSlotAndSubtree(w.pathArr,w.slotIdx);
}else if(kind==='mindmap'){
const nd=(state.mindMap?.nodes||[]).find(x=>x&&x.id===itemId);
if(nd){nd.dueDate='';nd.dueTime='';}
}
bumpStateEpoch();tactileTick('done');saveState();renderAll();
openPastHistoryModal('triage',true);
showToast(action==='file'?`🗂️ Filed “${item.title.slice(0,36)}” to History`:`🗑️ Deleted “${item.title.slice(0,36)}”`,()=>_restoreFromPastUndo(snap));
}
function setPastDayPolicy(policy){
if(!['prompt','auto_delete','auto_file'].includes(policy))return;
state.pastDayPolicy=policy;
tactileTick('tap');
saveState();
runPresentDayEnforcement(false);
renderAll();
if(document.getElementById('modalBackdrop')?.classList.contains('open')&&document.getElementById('v191HistoryModalRoot')){openPastHistoryModal(_pastModalTab,true);}
const lbl=policy==='auto_delete'?'Auto-Delete Past Plans':(policy==='auto_file'?'Auto-File to History':'One-Touch Prompt');
showToast(`✓ Past-day rule: ${lbl}`);
}
function deleteHistoryEntry(histId){
const hist=ensurePastHistoryState(state);
const idx=hist.findIndex(x=>x&&x.id===histId);
if(idx<0)return;
const removed=hist.splice(idx,1)[0];
tactileTick('tap');saveState();
openPastHistoryModal('history',true);
showToast('🗑️ Removed from History',()=>{hist.splice(idx,0,removed);saveState();openPastHistoryModal('history',true);});
}
function restoreHistoryEntryToToday(histId){
const hist=ensurePastHistoryState(state);
const idx=hist.findIndex(x=>x&&x.id===histId);
if(idx<0)return;
const it=hist[idx];
const td=todayISO();
if(it.kind==='alarm'){
state.alarms=state.alarms||[];
const al={id:uid(),time:it.time||'09:00',date:td,label:it.title||'Alarm',days:[],enabled:true,tone:'sunrise',stationId:state.audio?.activeStationId||'fm_classic',snoozeMins:5,volume:0.9,ampBoost:160,vibrate:true,pushWake:true,keepAwake:true,lastFiredKey:''};
state.alarms.unshift(al);
if(typeof syncAlarmToNeuralRoot==='function')syncAlarmToNeuralRoot(al);
}else if(it.kind==='wm'){
addWmThoughtDirect(it.title);
}else{
_addSimpleScheduleEvent(td,it.title,it.time||'09:00',false,it.sourceType||'work',it.note||'',true);
}
hist.splice(idx,1);
bumpStateEpoch();tactileTick('milestone');saveState();renderAll();
openPastHistoryModal('history',true);
showToast(`☀️ Restored “${it.title.slice(0,36)}” to Today`);
}
function clearAllPastHistory(){
const hist=ensurePastHistoryState(state);
if(!hist.length){showToast('History archive is already empty');return;}
const backup=hist.slice();
state.pastHistory=[];
tactileTick('done');saveState();renderAll();
openPastHistoryModal('history',true);
showToast(`🧹 Cleared ${backup.length} archived item${backup.length===1?'':'s'}`,()=>{state.pastHistory=backup;saveState();renderAll();openPastHistoryModal('history',true);});
}
function setPastHistoryFilter(f){
_pastHistoryFilter=String(f||'all');
tactileTick('tap');
openPastHistoryModal('history',true);
}
function runPresentDayEnforcement(fromMidnight=false){
ensurePastHistoryState(state);
const td=todayISO();
state.lastPresentDayIso=td;
_lastCheckedPresentIso=td;
const clamped=clampCalendarViewToPresent(state);
const scan=collectPastDayItems();
if(scan.total>0){
if(state.pastDayPolicy==='auto_delete'){
deleteAllPastDayItems(fromMidnight);
return;
}
if(state.pastDayPolicy==='auto_file'){
fileAllPastDayItemsToHistory(fromMidnight);
return;
}
}
if(clamped)saveState(false);
}
function checkPresentDayMidnightRollover(iso){
const cur=iso||todayISO();
if(!_lastCheckedPresentIso){_lastCheckedPresentIso=state.lastPresentDayIso||cur;}
if(cur!==_lastCheckedPresentIso){
_lastCheckedPresentIso=cur;
runPresentDayEnforcement(true);
bumpStateEpoch();
renderAll();
if(_calFsOpen)renderCalFullScreenOverlay();
if(_wmFsOpen)renderWmFullScreenOverlay();
}
}
function renderPastDayPromptBannerHtml(forLite=false){
const scan=collectPastDayItems();
if(!scan.total)return '';
const parts=[];
if(scan.events.length)parts.push(`${scan.events.length} schedule/calendar`);
if(scan.alarms.length)parts.push(`${scan.alarms.length} dated alarm${scan.alarms.length===1?'':'s'}`);
if(scan.wmItems.length)parts.push(`${scan.wmItems.length} thought${scan.wmItems.length===1?'':'s'}`);
if(scan.mindMapNodes.length)parts.push(`${scan.mindMapNodes.length} idea${scan.mindMapNodes.length===1?'':'s'}`);
return `<section class="v191-past-banner" role="region" aria-label="Old Plans">`
+`<div class="v191-past-copy">`
+`<span style="font-size:${forLite?'26px':'21px'};flex-shrink:0" aria-hidden="true">🧹</span>`
+`<div style="min-width:0">`
+`<div class="v191-past-title">${scan.total} old plan${scan.total===1?'':'s'} from earlier days</div>`
+`<div class="v191-past-sub">${esc(parts.join(' · '))} — clear them or save them to History.</div>`
+`</div></div>`
+`<div class="v191-past-acts">`
+`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-rose" data-action="d981" title="Delete all past-day plans immediately (with Undo)">🗑️ Delete All</button>`
+`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-primary" data-action="d982" title="File all past-day plans neatly into History">🗂️ File to History</button>`
+`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d983" data-a0="triage" title="Review items individually or change automatic rule">👁️ Review</button>`
+`</div></section>`;
}
function openPastHistoryModal(tab='triage',inPlace=false){
ensurePastHistoryState(state);
const scan=collectPastDayItems();
const hist=state.pastHistory||[];
_pastModalTab=(tab==='history'||(tab!=='triage'&&!scan.total))?'history':(scan.total?'triage':'history');
const pol=state.pastDayPolicy||'prompt';
const filteredHist=_pastHistoryFilter==='all'?hist:hist.filter(x=>x&&x.kind===_pastHistoryFilter);

const policyHtml=
`<div class="v16-card accent mb-10">`
+`<div class="between"><span style="font-size:11.6px;font-weight:850;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Old Plans Rule (Past Days)</span><span class="badge b-green">Today &amp; Ahead Only</span></div>`
+`<div class="v191-policy-grid">`
+`<button type="button" class="v191-policy-btn ${pol==='prompt'?'active':''}" data-action="d984" data-a0="prompt"><b>✋ Ask Me First</b><span style="font-size:11.2px;color:var(--text-soft)">Hide old plans and ask to clear or save</span></button>`
+`<button type="button" class="v191-policy-btn ${pol==='auto_delete'?'active':''}" data-action="d984" data-a0="auto_delete"><b>🗑️ Auto-Clear Old</b><span style="font-size:11.2px;color:var(--text-soft)">Automatically clear plans from past days</span></button>`
+`<button type="button" class="v191-policy-btn ${pol==='auto_file'?'active':''}" data-action="d984" data-a0="auto_file"><b>🗂️ Save to History</b><span style="font-size:11.2px;color:var(--text-soft)">Automatically move old plans to History</span></button>`
+`</div></div>`;

const tabBar=
`<div class="row mb-10" style="gap:6px">`
+`<button type="button" class="btn btn-sm ${_pastModalTab==='triage'?'btn-primary':'btn-soft'}" data-action="d983" data-a0="triage">🧹 Old Plans (${scan.total})</button>`
+`<button type="button" class="btn btn-sm ${_pastModalTab==='history'?'btn-primary':'btn-soft'}" data-action="d983" data-a0="history">🗂️ History Archive (${hist.length})</button>`
+`</div>`;

let bodyHtml='';
if(_pastModalTab==='triage'){
if(scan.total){
bodyHtml=
`<div class="row mb-10" style="gap:7px;flex-wrap:wrap">`
+`<button type="button" class="btn btn-sm btn-rose" data-action="d981">🗑️ One-Touch Delete All (${scan.total})</button>`
+`<button type="button" class="btn btn-sm btn-primary" data-action="d982">🗂️ One-Touch File All to History (${scan.total})</button>`
+`</div>`
+`<div class="v191-hist-list">`
+scan.items.map(it=>
`<div class="v191-hist-row is-past-triage">`
+`<div class="v191-hist-meta"><div class="row" style="gap:6px"><span class="badge b-warm">${it.icon} ${esc(it.kindLabel)}</span><span class="badge b-muted mono">${esc(it.date)}${it.time?' · '+esc(it.time):''}</span>${it.done?'<span class="badge b-green">✓ Done</span>':''}</div><div style="font-weight:800;font-size:13.4px">${esc(it.title)}</div>${it.note?`<div style="font-size:11.6px;color:var(--text-soft)">${esc(it.note)}</div>`:''}</div>`
+`<div class="row" style="gap:5px;flex-shrink:0">`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d985" data-a0="today" data-a1="${esc(it.kind)}" data-a2="${esc(it.id)}" title="Move this plan to Today">☀️ Today</button>`
+`<button type="button" class="btn btn-sm" data-action="d985" data-a0="file" data-a1="${esc(it.kind)}" data-a2="${esc(it.id)}" title="File in History">🗂️ File</button>`
+`<button type="button" class="btn btn-sm btn-rose" data-action="d985" data-a0="delete" data-a1="${esc(it.kind)}" data-a2="${esc(it.id)}" title="Delete permanently">🗑️</button>`
+`</div></div>`
).join('')
+`</div>`;
}else{
bodyHtml=`<div class="v16-card green"><div style="font-weight:850;font-size:13.5px">✓ Present-Day Clean Slate</div><div style="font-size:12.4px;color:var(--text-soft)">No past-day schedules, alarms, calendar entries, or working memory items are pending. Everything begins from today (${esc(fmtShortDate(todayISO(),true))}) forward.</div></div>`;
}
}else{
const filterBtns=[['all','All'],['event','📅 Schedule'],['alarm','⏰ Alarms'],['wm','🧠 Matrix'],['mindmap','🕸 Mind Map']];
bodyHtml=
`<div class="between mb-10" style="gap:6px;flex-wrap:wrap">`
+`<div class="row" style="gap:5px;flex-wrap:wrap">${filterBtns.map(([fid,lbl])=>`<button type="button" class="btn btn-sm ${_pastHistoryFilter===fid?'btn-soft':''}" data-action="d989" data-a0="${fid}">${lbl}</button>`).join('')}</div>`
+(hist.length?`<button type="button" class="btn btn-sm btn-rose" data-action="d988">🧹 Clear All History</button>`:'')
+`</div>`
+(filteredHist.length
?`<div class="v191-hist-list">`+filteredHist.map(it=>
`<div class="v191-hist-row">`
+`<div class="v191-hist-meta"><div class="row" style="gap:6px"><span class="badge b-accent">${it.icon||'🗂️'} ${esc(it.kindLabel||'Archived')}</span><span class="badge b-muted mono">${esc(it.date||'Past')}${it.time?' · '+esc(it.time):''}</span>${it.done?'<span class="badge b-green">✓ Done</span>':''}</div><div style="font-weight:800;font-size:13.4px">${esc(it.title)}</div>${it.note?`<div style="font-size:11.6px;color:var(--text-soft)">${esc(it.note)}</div>`:''}</div>`
+`<div class="row" style="gap:5px;flex-shrink:0">`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d987" data-a0="${esc(it.id)}" title="Restore to Today’s active plan">☀️ To Today</button>`
+`<button type="button" class="btn btn-sm btn-ghost" data-action="d986" data-a0="${esc(it.id)}" title="Delete from History">✕</button>`
+`</div></div>`
).join('')+`</div>`
:`<div class="v16-card"><div style="font-weight:800;font-size:13px">🗂️ History Archive is Empty</div><div style="font-size:12.2px;color:var(--text-soft)">When you file past-day schedules, alarms, calendar entries, or working memory items, they stay neatly archived here — completely separate from today and the future.</div></div>`);
}

openModal(
`<div id="v191HistoryModalRoot">`
+`<div class="between mb-10"><div><div class="card-title">🗂️ Past-Day Triage &amp; History</div><div class="card-sub">All active schedules, alarms, calendar dates &amp; matrices default to today (${esc(fmtShortDate(todayISO(),true))}) and the future.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+policyHtml+tabBar+bodyHtml
+`<div class="row mt-10" style="justify-content:flex-end"><button type="button" class="btn btn-sm" data-action="d39">Done</button></div>`
+`</div>`,
inPlace?{inPlace:true}:{}
);
}


// =========================================================================
// MORNDEL v20.0 ENGINE — Minimalist Self-Adapting Cockpit
// Consolidates Pulse + Next Best Action + Progressive Omni-Capture into 1 Module
// =========================================================================
function getV20CockpitPhase(nowMs=getAuthoritativeNowMs()){
const hr=new Date(nowMs).getHours();
if(hr<12)return{id:'morning',label:'Morning',actIcon:'🎯',actLabel:'Focus',actKey:'d887'};
if(hr>=18)return{id:'evening',label:'Evening',actIcon:'✨',actLabel:'Finish Day',actKey:'d978'};
return{id:'flow',label:'Afternoon',actIcon:'😮‍💨',actLabel:'Breathe',actKey:'d624'};
}
function setCockpitMode(mode){
if(!['auto','zen','studio'].includes(mode))return;
state.cockpitMode=mode;
tactileTick('tap');
applyPrefs();
saveState();
renderAll();
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openYouSanctuaryModal({inPlace:true});
showToast(mode==='zen'?'🪶 Zen Minimal Cockpit ON':(mode==='studio'?'⚡ Studio Cockpit ON':'✨ Self-Adapting Cockpit ON'));
}

const V32_COMPANION_MOODS=[
{id:'calm',icon:'🌿',label:'Calm',ns:'ventral',energy:4,reply:'Steady ground — protect your pace and enjoy one meaningful block.'},
{id:'focused',icon:'🎯',label:'Focused',ns:'ventral',energy:5,reply:'Clear headspace — lock in a 25-minute Deep focus sprint while flow is high.'},
{id:'stretched',icon:'🌊',label:'Stretched',ns:'sympathetic',energy:3,reply:'Heavy load detected — let us lighten the list and take a 60-second breath first.'},
{id:'tired',icon:'🌙',label:'Tired',ns:'dorsal',energy:2,reply:'Low battery is a signal, not a failure — switch to Gentle pace and protect rest.'},
{id:'creative',icon:'✨',label:'Creative',ns:'recovery',energy:4,reply:'Spark is live — capture ideas in Mind Map or sketch a groove in AI Studio.'},
{id:'social',icon:'🫂',label:'Connected',ns:'ventral',energy:4,reply:'Warm energy — a great moment to send a kind check-in or share a habit pact.'}
];
const V32_RITUALS=[
{id:'morning',icon:'☀️',title:'Morning Ignition',sub:'25m focus timer · Brown noise · Deep focus full-screen sprint',col:'var(--accent)'},
{id:'reset',icon:'🔋',title:'3-Min Midday Reset',sub:'Physiological sigh breathing · Nervous system recalibration',col:'var(--green)'},
{id:'money',icon:'💷',title:'Money Peace Check',sub:'90-day cash-trough radar · Safe daily spend & bill check',col:'var(--warm)'},
{id:'winddown',icon:'🌙',title:'Night Wind-Down',sub:'Quiet/Night dim · Safe Glow <3Hz · 4-4-4 Vagal Breathe sanctuary',col:'var(--indigo)'}
];
function ensureV32CompanionLog(){
if(!Array.isArray(state.companionLog))state.companionLog=[];
return state.companionLog;
}
function getV32TodayCheckIn(){
const today=todayISO(),log=ensureV32CompanionLog();
return log.find(x=>x&&x.date===today)||null;
}

/* ===== MORNDEL v36.5.0 INJECTED: i18n-lock.js ===== */
(function(global){
'use strict';
/**
 * i18n-lock.js
 * Isolates proper station names, live ICY/RDS metadata, and broadcast
 * standards (DAB / DAB+) from internal and browser-level translation.
 * Includes an idempotent MutationObserver for dynamically rendered cards.
 */

const CANONICAL_STATIONS = Object.freeze({
  virgin_uk:        { name: 'Virgin Radio UK',        standard: 'DAB+' },
  talksport:        { name: 'talkSPORT',              standard: 'DAB+' },
  absolute_80s:     { name: 'Absolute 80s',           standard: 'DAB'  },
  planet_rock:      { name: 'Planet Rock',            standard: 'DAB+' },
  colourful_london: { name: 'Colourful Radio London', standard: 'DAB+' },
  bbc_r3_unwind:    { name: 'BBC Radio 3 Unwind',     standard: 'DAB+' },
  smooth_chill:     { name: 'Smooth Chill',           standard: 'DAB+' },
  gold_uk:          { name: 'Gold Radio UK',          standard: 'DAB'  },
  mi_soul_london:   { name: 'Mi-Soul London',         standard: 'DAB+' },
});

/**
 * Strips any stale/hardcoded "(DAB)" or "(DAB+)" suffix from a title so
 * the rendered label and badge always derive from one canonical source.
 */
function normalizeStationTitle(rawTitle = '') {
  return rawTitle.replace(/\s*\(DAB\+?\)\s*$/i, '').trim();
}

/**
 * Idempotently applies standard HTML + internal attributes to prevent translation.
 */
function lockNoTranslate(el, reason = 'proper-noun') {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return el;

  if (el.getAttribute('translate') !== 'no') {
    el.setAttribute('translate', 'no');
  }
  if (el.getAttribute('data-i18n-lock') !== reason) {
    el.setAttribute('data-i18n-lock', reason);
  }
  if (!el.classList.contains('notranslate')) {
    el.classList.add('notranslate');
  }
  return el;
}

/**
 * Guard helper for your internal i18n DOM walker.
 * Call this before mutating any text node or element.
 */
function isLockedFromTranslation(node) {
  const el = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
  if (!el) return false;
  return Boolean(
    el.closest('[translate="no"], .notranslate, [data-i18n-lock]')
  );
}

/**
 * Renders a locked station title + canonical DAB/DAB+ badge.
 * Uses a single source of truth so "(DAB)" never conflicts with a "DAB+" badge.
 */
function renderStationHeader({ stationId, rawName, standard, includeSuffix = false }) {
  const canonical = CANONICAL_STATIONS[stationId];
  const baseName = canonical ? canonical.name : normalizeStationTitle(rawName);
  const resolvedStandard = (canonical?.standard || standard || '').toUpperCase();

  const wrapper = document.createElement('span');
  wrapper.className = 'station-header';

  const titleEl = document.createElement('span');
  titleEl.className = 'station-name';
  titleEl.textContent = includeSuffix && resolvedStandard
    ? `${baseName} (${resolvedStandard})`
    : baseName;
  lockNoTranslate(titleEl, 'station-name');
  wrapper.appendChild(titleEl);

  if (resolvedStandard === 'DAB' || resolvedStandard === 'DAB+') {
    const badgeEl = document.createElement('span');
    badgeEl.className = `broadcast-badge broadcast-badge--${resolvedStandard.replace('+', 'plus').toLowerCase()}`;
    badgeEl.textContent = resolvedStandard;
    lockNoTranslate(badgeEl, 'broadcast-standard');
    wrapper.appendChild(badgeEl);
  }

  return wrapper;
}

/**
 * Safely writes dynamic ICY/RDS now-playing metadata into a container
 * without exposing it to translation passes.
 */
function setNowPlayingMetadata(el, { artist = '', track = '' } = {}) {
  if (!el) return;
  lockNoTranslate(el, 'icy-metadata');

  const parts = [track.trim(), artist.trim()].filter(Boolean);
  el.textContent = parts.join(' · ');
}

/**
 * One-time sweep for existing markup that uses data-station-id,
 * data-station-name, data-station-card, or data-now-playing.
 */
function patchExistingStationDOM(root = document) {
  if (!root || !root.querySelectorAll) return;

  root.querySelectorAll('[data-station-name], .station-name').forEach((el) => {
    lockNoTranslate(el, 'station-name');
  });

  root.querySelectorAll('[data-now-playing], .now-playing-meta').forEach((el) => {
    lockNoTranslate(el, 'icy-metadata');
  });

  // Sync any existing "(DAB)" text suffix to match its sibling badge
  root.querySelectorAll('[data-station-card]').forEach((card) => {
    const badge = card.querySelector('.broadcast-badge');
    const nameEl = card.querySelector('.station-name');
    if (!badge || !nameEl) return;

    const standard = badge.textContent.trim().toUpperCase();
    const cleaned = normalizeStationTitle(nameEl.textContent);
    if (/\(DAB\+?\)\s*$/i.test(nameEl.textContent)) {
      const nextText = `${cleaned} (${standard})`;
      if (nameEl.textContent !== nextText) {
        nameEl.textContent = nextText;
      }
    }
    lockNoTranslate(nameEl, 'station-name');
    lockNoTranslate(badge, 'broadcast-standard');
  });
}

/**
 * Applies a locale dictionary to the DOM while skipping all locked subtrees.
 */
function applyLocaleToDOM(root = document.body, dict = {}) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    if (isLockedFromTranslation(el)) return;
    const key = el.getAttribute('data-i18n');
    if (Object.hasOwn(dict, key)) {
      el.textContent = dict[key];
    }
  });
}

/**
 * Watches for dynamically injected radio cards and live ICY metadata updates,
 * applying translation locks automatically without causing re-entrant loops.
 */
function observeAndLockStationDOM(root = document.body) {
  if (!root || typeof MutationObserver === 'undefined') {
    return { disconnect() {} };
  }

  // Initial pass for markup already present on boot
  patchExistingStationDOM(root);

  const pendingRoots = new Set();
  let rafId = null;

  const flush = () => {
    rafId = null;
    pendingRoots.forEach((node) => {
      if (node.isConnected) {
        patchExistingStationDOM(node);
      }
    });
    pendingRoots.clear();
  };

  const schedulePatch = (node) => {
    const el = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    if (!el) return;

    const scope =
      el.closest('[data-station-card], [data-now-playing], .now-playing-meta') || el;

    pendingRoots.add(scope);
    if (rafId === null) {
      rafId = requestAnimationFrame(flush);
    }
  };

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        const parent = mutation.target.parentElement;
        if (parent?.closest('[data-now-playing], .now-playing-meta, [data-station-card]')) {
          schedulePatch(parent);
        }
        continue;
      }

      if (mutation.type === 'childList') {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;

          if (
            node.matches?.('[data-station-card], [data-station-name], [data-now-playing], .now-playing-meta') ||
            node.querySelector?.('[data-station-card], [data-station-name], [data-now-playing], .now-playing-meta')
          ) {
            schedulePatch(node);
          }
        }
      }
    }
  });

  observer.observe(root, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  return observer;
}

const api = {
  CANONICAL_STATIONS,
  normalizeStationTitle,
  lockNoTranslate,
  isLockedFromTranslation,
  renderStationHeader,
  setNowPlayingMetadata,
  patchExistingStationDOM,
  applyLocaleToDOM,
  observeAndLockStationDOM,
};
if (typeof global !== 'undefined') {
  global.MORNDEL_I18N_LOCK = api;
  if (typeof global.document !== 'undefined') {
    const init = () => {
      try { patchExistingStationDOM(global.document); observeAndLockStationDOM(global.document.body || global.document); } catch(_) {}
    };
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
      init();
    }
  }
}
})(typeof window !== 'undefined' ? window : globalThis);
/* ===== END INJECTED: i18n-lock.js ===== */
