function renderWorkspace(){
const host=document.getElementById('workspaceHost');if(!host)return;
_ensureWorkspaceHeightObserver();
const sameTab=_lastRenderedTab===state.activeTab;
if(sameTab&&_wsLastHeight>120){host.style.minHeight=_wsLastHeight+'px';}
let _fId='',_fStart=null,_fEnd=null,_scrollY=window.scrollY||0,_mainScroll=0;
const _mainEl=document.getElementById('workspaceHost')||document.querySelector('.v7-main');
if(_mainEl)_mainScroll=_mainEl.scrollTop||0;
const _subScrolls=[];
if(sameTab){
host.querySelectorAll('.sched-scroll-view,.music-list-scroll,.daw-track-list,.bm-stream,.tm-lap-list,.station-grid,.lite-station-grid,.lite-music-scroll,.track-res-grid,.dual-scroll-box,.daw-synth-grid,#radioPresetGrid').forEach((el,i)=>{
if(el.scrollTop>0||el.scrollLeft>0)_subScrolls.push({id:el.id||'',cls:el.className,idx:i,top:el.scrollTop,left:el.scrollLeft});
});
}
const _ae=document.activeElement;
if(sameTab&&_ae&&host.contains(_ae)&&(_ae.tagName==='INPUT'||_ae.tagName==='TEXTAREA')&&_ae.id){
_fId=_ae.id;
try{_fStart=_ae.selectionStart;_fEnd=_ae.selectionEnd;}catch(e){}
}
let out='';
if(isLiteMode()){
if(state.activeTab==='orbit')out=renderOrbitPortalTab(true);
else if(state.activeTab==='today')out=renderLiteToday();
else if(state.activeTab==='calendar')out=renderLiteCalendar();
else if(state.activeTab==='money')out=renderLiteMoney();
else if(state.activeTab==='studio')out=renderLiteStudio();
else if(state.activeTab==='games')out=renderLiteGames();
else out=renderLiteAudio();
}else{
if(state.activeTab==='orbit')out=renderOrbitPortalTab(false);
else if(state.activeTab==='today')out=renderTodayTab();
else if(state.activeTab==='calendar')out=renderCalendarTab();
else if(state.activeTab==='money')out=renderMoneyTab();
else if(state.activeTab==='studio')out=renderStudioTab();
else if(state.activeTab==='games')out=renderGamesTab();
else out=renderAudioTab();
}
const _wsLang=(typeof getActiveLangCode==='function')?getActiveLangCode():'en-GB';
if(sameTab&&host.childElementCount>0&&out===_wsLastHtml&&_wsLang===_wsLastLang){_mdPerfStats.wsSkipped++;if(host.style.minHeight)host.style.minHeight='';if(state.activeTab==='games'&&state.gamesPane==='puzzles'){if(state.gamesSub==='pong')bindPongCanvas();else if(state.gamesSub==='comet')bindCometArcadeCanvas();else if(state.gamesSub==='2048'&&typeof bind2048SwipeOn==='function')bind2048SwipeOn(document.querySelector('#workspaceHost .board-2048'));if(typeof requestMainFrameWake==='function')requestMainFrameWake();}if(typeof refreshActiveMultilayerSheets==='function')refreshActiveMultilayerSheets();return;}
_wsLastHtml=out;_wsLastLang=_wsLang;_mdPerfStats.wsRendered++;
if(typeof setTranslatedHtml==='function')setTranslatedHtml(host,out);else host.innerHTML=out;
_lastRenderedTab=state.activeTab;
if(state.activeTab==='audio'&&(state.audioSub||'radio')==='radio')_bindRadioPresetScrollGuard();
if(typeof bindAllDualScrollContainers==='function')bindAllDualScrollContainers();
if(typeof refreshActiveMultilayerSheets==='function')refreshActiveMultilayerSheets();
if(sameTab){
if(_mainEl&&_mainScroll>0)_mainEl.scrollTop=_mainScroll;
if(_subScrolls.length){
const nextList=host.querySelectorAll('.sched-scroll-view,.music-list-scroll,.daw-track-list,.bm-stream,.tm-lap-list,.station-grid,.lite-station-grid,.lite-music-scroll,.track-res-grid,.dual-scroll-box,.daw-synth-grid,#radioPresetGrid');
_subScrolls.forEach(s=>{
const target=(s.id?document.getElementById(s.id):null)||nextList[s.idx];
if(target&&(s.id||target.className===s.cls)){
target.scrollTop=s.top;target.scrollLeft=s.left;
requestAnimationFrame(()=>{const t2=(s.id?document.getElementById(s.id):null)||target;if(t2&&Math.abs(t2.scrollTop-s.top)>1){t2.scrollTop=s.top;t2.scrollLeft=s.left;}});
}
});
}
if(_scrollY>0&&Math.abs((window.scrollY||0)-_scrollY)>2){
try{window.scrollTo(0,_scrollY);}catch(e){}
requestAnimationFrame(()=>{if(Math.abs((window.scrollY||0)-_scrollY)>2)try{window.scrollTo(0,_scrollY);}catch(e){}});
}
requestAnimationFrame(()=>{requestAnimationFrame(()=>{if(host.style.minHeight)host.style.minHeight='';});});
if(_fId){
const restored=document.getElementById(_fId);
if(restored){
try{
restored.focus({preventScroll:true});
if(_fStart!==null&&typeof restored.setSelectionRange==='function')restored.setSelectionRange(_fStart,_fEnd??_fStart);
}catch(e){}
}
}
}
rehydrateLiveFieldsInContainer(host);
if(state.activeTab==='studio'){if(state.studioSub==='sketch')initSketchPad();else if(state.studioSub==='mindmap'){drawMindMapLines();bindMindMapDrag();}}
else if(state.activeTab==='games'&&(state.gamesPane==='puzzles')&&state.gamesSub==='pong'){bindPongCanvas();if(typeof requestMainFrameWake==='function')requestMainFrameWake();}
else if(state.activeTab==='games'&&(state.gamesPane==='puzzles')&&state.gamesSub==='comet'){bindCometArcadeCanvas();if(typeof requestMainFrameWake==='function')requestMainFrameWake();}
else if(state.activeTab==='games'&&(state.gamesPane==='puzzles')&&state.gamesSub==='2048'&&typeof bind2048SwipeOn==='function')bind2048SwipeOn(document.querySelector('#workspaceHost .board-2048'));
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen){
patchAudioFsDeckInPlace();
patchAudioSearchUiInPlace();
}
if(typeof _gamesFsOpen!=='undefined'&&_gamesFsOpen&&typeof renderGamesFullScreenOverlay==='function'){
if(state.gamesSub==='comet'&&((typeof getActiveCometCanvas==='function'&&getActiveCometCanvas())||document.getElementById('cometCanvas'))){_syncCometArcadeHudDom(true);}
else if(state.gamesSub==='pong'&&getActivePongCanvas()&&pongState.status!=='over'){syncPongHudDom();}
else{renderGamesFullScreenOverlay();}
}
syncNowPlayingLite();
}
function renderAll(){applyAwarenessAura();renderNavs();renderSpatialCompass();renderTopStrips();renderWorkspace();syncNetToggleUi();updateLiveSyncUi();syncTimerToolTopBtn();syncNowPlayingLite();if(typeof syncDualModeSpacebarUi==='function')syncDualModeSpacebarUi();if(typeof syncChildLockDom==='function')syncChildLockDom();if(typeof syncUkEnglishResetUi==='function')syncUkEnglishResetUi();if(carto.minimapOpen)renderCartoMinimap();syncViewportBoundaries();requestMainFrameWake();setTimeout(updateScrollSpy,35);}
let _modalLocked=false;
let _modalOpenSeq=0;
function syncOverlayInertState(){
const modalOpen=!!document.getElementById('modalBackdrop')?.classList.contains('open');
const fsOpen=!!_studioFsOpen;
const lgOpen=!!loungeOpen;
const wmFsOpen=!!(typeof _wmFsOpen!=='undefined'&&_wmFsOpen);
const calFsOpen=!!(typeof _calFsOpen!=='undefined'&&_calFsOpen);
const audioFsOpen=!!(typeof _audioFsOpen!=='undefined'&&_audioFsOpen);
const gamesFsOpen=!!(typeof _gamesFsOpen!=='undefined'&&_gamesFsOpen);
const pnowOpen=!!(typeof _pnowOpen!=='undefined'&&_pnowOpen);
const modLayerOpen=typeof hasOpaqueMultilayerOpen==='function'&&hasOpaqueMultilayerOpen();
const anyOpaque=modalOpen||fsOpen||lgOpen||wmFsOpen||calFsOpen||audioFsOpen||gamesFsOpen||pnowOpen||modLayerOpen;
if(typeof isChildLocked==='function'&&isChildLocked())return;
const bgNodes=[document.querySelector('.shell'),document.getElementById('mobileBar')];
bgNodes.forEach(n=>{
if(!n)return;
try{n.inert=anyOpaque;}catch(e){}
if(anyOpaque)n.setAttribute('aria-hidden','true');
else n.removeAttribute('aria-hidden');
});
const tmDock=document.getElementById('timerToolDock');
if(tmDock){
const tmInert=modalOpen;
try{tmDock.inert=tmInert;}catch(e){}
if(tmInert)tmDock.setAttribute('aria-hidden','true');
else tmDock.removeAttribute('aria-hidden');
}
const mmDock=document.getElementById('cartoMinimapDock');
if(mmDock){
const mmInert=anyOpaque&&!mmDock.classList.contains('open');
try{mmDock.inert=mmInert;}catch(e){}
if(mmInert)mmDock.setAttribute('aria-hidden','true');
else mmDock.removeAttribute('aria-hidden');
}
}
function _getModalFocusables(box){
if(!box)return[];
return Array.from(box.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')).filter(e=>{
try{return e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';}catch(err){return true;}
});
}
function _finishOpenModal(bd,box,inPlaceCtx=null){
rehydrateLiveFieldsInContainer(box);
if(inPlaceCtx){
box.scrollTop=inPlaceCtx.scrollTop;
if(inPlaceCtx.act){
const sel=`[data-action="${inPlaceCtx.act}"]`+(inPlaceCtx.a0!==null?`[data-a0="${inPlaceCtx.a0}"]`:'');
const match=box.querySelector(sel);
if(match){try{match.focus({preventScroll:true});}catch(e){}}
}
return;
}
if(typeof _computeModalTopZ==='function')bd.style.zIndex=String(_computeModalTopZ());
bd.classList.add('open');
document.body.classList.add('modal-open');
box.setAttribute('tabindex','-1');
syncOverlayInertState();
if(_modalTrapHandler)document.removeEventListener('keydown',_modalTrapHandler,true);
_modalTrapHandler=ev=>{
if(ev.key!=='Tab'||!bd.classList.contains('open'))return;
const els=_getModalFocusables(box);
if(!els.length){ev.preventDefault();try{box.focus({preventScroll:true});}catch(e){}return;}
const first=els[0],last=els[els.length-1],ae=document.activeElement;
if(!box.contains(ae)){ev.preventDefault();(ev.shiftKey?last:first).focus({preventScroll:true});return;}
if(ev.shiftKey&&(ae===first||ae===box)){ev.preventDefault();last.focus({preventScroll:true});}
else if(!ev.shiftKey&&ae===last){ev.preventDefault();first.focus({preventScroll:true});}
};
document.addEventListener('keydown',_modalTrapHandler,true);
requestAnimationFrame(()=>{
if(!bd.classList.contains('open'))return;
const els=_getModalFocusables(box);
const pref=els.find(e=>/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName))||els.find(e=>!e.classList.contains('btn-sm'))||els[0]||box;
try{pref.focus({preventScroll:true});}catch(e){}
});
}
function openModal(html,opts={}){_modalLocked=!!(opts&&opts.locked);const seq=++_modalOpenSeq;const bd=document.getElementById('modalBackdrop'),box=document.getElementById('modalBox');const wasOpen=bd.classList.contains('open');let inPlaceCtx=null;if(wasOpen&&opts&&opts.inPlace){const ae=document.activeElement;inPlaceCtx={scrollTop:box.scrollTop||0,act:(ae&&box.contains(ae))?ae.getAttribute('data-action'):'',a0:(ae&&box.contains(ae))?ae.getAttribute('data-a0'):null};}if(!wasOpen)_lastFocusedEl=document.activeElement;const lang=typeof getActiveLangCode==='function'?getActiveLangCode():'en-GB';if(typeof _isDefaultEnLang==='function'&&!_isDefaultEnLang(lang)){const tpl=document.createElement('template');tpl.innerHTML=html;const misses=new Set();translateDomSubtree(tpl.content,misses);if(misses.size&&!isAppOffline()&&!wasOpen&&!opts.syncOnly){_prewarmFragmentBeforeShow(tpl.content,lang,220).then(()=>{if(seq!==_modalOpenSeq)return;_i18nApplying=true;try{box.replaceChildren(tpl.content);}finally{_i18nApplying=false;}_finishOpenModal(bd,box,null);});return;}_i18nApplying=true;try{box.replaceChildren(tpl.content);}finally{_i18nApplying=false;}}else{box.innerHTML=html;}_finishOpenModal(bd,box,inPlaceCtx);}
function closeModal(force=false){if(_modalLocked&&!force){const err=document.getElementById('saErrBox');if(err){err.textContent='Complete Language, Name, and Location to continue.';err.classList.add('show');}return;}_modalLocked=false;const bd=document.getElementById('modalBackdrop');if(!bd.classList.contains('open')){if(_promptModalResolve)_finishPromptModal(null);return;}bd.classList.remove('open');if(typeof _syncBodyModalLock==='function')_syncBodyModalLock();else if(!_studioFsOpen&&!loungeOpen)document.body.classList.remove('modal-open');if(_modalTrapHandler){document.removeEventListener('keydown',_modalTrapHandler,true);_modalTrapHandler=null;}syncOverlayInertState();if(_promptModalResolve)_finishPromptModal(null);if(_lastFocusedEl&&typeof _lastFocusedEl.focus==='function'){try{_lastFocusedEl.focus({preventScroll:true});}catch(e){}}_lastFocusedEl=null;}
let _promptModalResolve=null,_promptModalCfg=null;
function _finishPromptModal(val){const r=_promptModalResolve;_promptModalResolve=null;_promptModalCfg=null;if(typeof r==='function')r(val);}
function _togglePromptReveal(inputId,btnEl){const inp=document.getElementById(inputId);if(!inp)return;const show=inp.type==='password';inp.type=show?'text':'password';if(btnEl){btnEl.textContent=show?'🙈 Hide':'👁️ Show';btnEl.setAttribute('aria-pressed',show?'true':'false');}inp.focus();}
function _submitPromptModal(){const cfg=_promptModalCfg||{},inp=document.getElementById('v92PromptInp'),inp2=document.getElementById('v92PromptInp2'),err=document.getElementById('v92PromptErr');const val=String(inp?inp.value:'');const minLen=Number(cfg.minLength)||0;if(minLen&&val.trim().length<minLen){if(err)err.textContent=`Please enter at least ${minLen} character${minLen===1?'':'s'}.`;if(inp)inp.focus();return;}if(cfg.confirmPass&&inp2&&val!==String(inp2.value||'')){if(err)err.textContent='Passphrases do not match. Please re-enter.';inp2.focus();return;}const r=_promptModalResolve;_promptModalResolve=null;_promptModalCfg=null;closeModal();if(typeof r==='function')r(val);}
function openPromptModal(opts={}){return new Promise(resolve=>{if(_promptModalResolve)_finishPromptModal(null);_promptModalResolve=resolve;_promptModalCfg=opts;const isPw=!!opts.isPassword,t=esc(opts.title||'Enter Value'),sub=esc(opts.subtitle||''),ph=esc(opts.placeholder||''),btnLbl=esc(opts.confirmLabel||'Continue'),defVal=esc(opts.defaultValue||'');openModal(`<div class="between mb-10"><div><div class="card-title">${t}</div>${sub?`<div class="card-sub">${sub}</div>`:''}</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Cancel">✕</button></div><form class="stack" data-on-submit="d539"><div class="qa-field"><label class="qa-label" for="v92PromptInp">${isPw?'Passphrase':'Text'}</label><div class="v92-pass-wrap"><input id="v92PromptInp" class="input" type="${isPw?'password':'text'}" autocomplete="${isPw?(opts.confirmPass?'new-password':'current-password'):'off'}" placeholder="${ph}" value="${defVal}">${isPw?`<button type="button" class="btn btn-sm" aria-pressed="false" data-action="d540">👁️ Show</button>`:''}</div></div>${isPw&&opts.confirmPass?`<div class="qa-field"><label class="qa-label" for="v92PromptInp2">Confirm Passphrase</label><div class="v92-pass-wrap"><input id="v92PromptInp2" class="input" type="password" autocomplete="new-password" placeholder="Re-enter passphrase to verify..."><button type="button" class="btn btn-sm" aria-pressed="false" data-action="d541">👁️ Show</button></div></div>`:''}<div id="v92PromptErr" class="v92-err" role="alert" aria-live="polite"></div><div class="between"><button type="button" class="btn btn-sm" data-action="d39">Cancel</button><button type="submit" class="btn btn-sm btn-primary">${btnLbl}</button></div></form>`);setTimeout(()=>{const el=document.getElementById('v92PromptInp');if(el)el.focus();},25);});}
function installA11yKeyboardButtons(){if(window._v92A11yKbdBound)return;window._v92A11yKbdBound=true;document.addEventListener('keydown',ev=>{if(ev.key!=='Enter'&&ev.key!==' ')return;const t=ev.target;if(!t||t.nodeType!==1)return;if(t.getAttribute('role')==='button'&&t.hasAttribute('tabindex')&&!['BUTTON','A','INPUT','SELECT','TEXTAREA'].includes(t.tagName)){ev.preventDefault();t.click();}});}
function openMantraEditModal(){openModal(`<div class="between mb-10"><div class="card-title">📝 Edit Daily Mantra</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div class="qa-field mb-10"><label class="qa-label" for="mTa">Mantra / Memo Text</label><textarea id="mTa" class="textarea" maxlength="2400" placeholder="Set one grounding line to steady your pace today...">${esc(state.mantraText)}</textarea></div><div class="qa-action-row"><span></span><button type="button" class="btn btn-primary" data-action="d542">Save Mantra</button></div>`);}
function openCmdPalette(){
const aiInfo=getOnDeviceAiCapabilities();
openModal(`<div class="between mb-10"><div><div class="card-title">🔍 Search &amp; Quick Actions${gentleHelpBtn('cmd_ai')}</div><div class="card-sub">Type naturally (“dentist Thu 2pm”, “spent £18 lunch”, “can I afford £180?”) or find anything instantly</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="v11-ai-banner"><span style="font-size:11.6px;font-weight:750">${aiInfo.badge}</span><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" style="min-height:26px;padding:2px 8px;font-size:11px" data-action="d543">✨ Summarise Notes</button></div></div>`
+`<input id="cmdSearchInp" class="cmd-search-inp" placeholder="Search notes, plans, finances, stations, or type an action..." data-on-input="d545" data-on-keydown="d546">`
+`<div class="stack" id="cmdListHost" style="gap:6px;max-height:54dvh;overflow-y:auto"></div>`);
filterCmdPalette('');
setTimeout(()=>document.getElementById('cmdSearchInp')?.focus(),20);
}
function filterCmdPalette(q){const host=document.getElementById('cmdListHost');if(!host)return;const ql=String(q||'').trim().toLowerCase();const items=[...SPACES.map((s,i)=>({icon:s.icon,title:s.label,badge:String(i+1),cls:'b-muted',keys:s.id+' '+s.label,act:{k:'act_nav_close',a:[s.id,'']}})),{icon:'⏱',title:'Timer & Stopwatch',badge:'Timer',cls:'b-indigo',keys:'timer stopwatch countdown lap clock',act:{k:'act_cmd_timer'}},{icon:'🤝',title:'Co-Op Habit Pacts',badge:'Today',cls:'b-green',keys:'habit pact challenge streak buddy co-op',act:{k:'act_nav_close',a:['today','pacts']}},{icon:'🫂',title:'Human State Pulse & Co-Regulation Feed',badge:'Pulse',cls:'b-indigo',keys:'pulse social feed mood board emoji co-regulation voice whisper',act:{k:'act_nav_close',a:['today','pulse']}},{icon:'🧘',title:'Body & Mind (Posture, Balance, Breath & Group Circle)',badge:'Today',cls:'b-green',keys:'body mind posture balance breath silhouette stretch group circle wins mobility',act:{k:'act_nav_close',a:['today','body']}},{icon:'🧍',title:'Choose Body Silhouette (10 Standing & Seated Frames)',badge:'Body',cls:'b-green',keys:'choose body silhouette wheelchair seated standing frame character avatar posture',act:{k:'d832',a:[]}},{icon:'🎙️',title:'Instant Song Identifier (Listen / Lyrics / Radio ID)',badge:'Audio',cls:'b-indigo',keys:'song id shazam identify listen mic lyrics music radio track find',act:{k:'d874',a:[]}},{icon:'📝',title:'Quick Note Entry & Save',badge:'Notes',cls:'b-accent',keys:'quick note memo jot notepad save write',act:{k:'d875',a:[]}},{icon:'📅',title:'Today Quick Hub (Plan + Working Memory Matrix)',badge:'Schedule',cls:'b-accent',keys:'today quick hub schedule plan day matrix add entry alarm',act:{k:'d876',a:[]}},{icon:'📎',title:'Visual Mind Map — Import Files (Images / PDF / Doc / Video / Audio)',badge:'Mind Map',cls:'b-indigo',keys:'mind map visual import file pdf image doc docx mp4 mpeg video audio drop paste',act:{k:'d877',a:[]}},{icon:'📋',title:'Visual Mind Map — Paste Image, File, Link or Note',badge:'Mind Map',cls:'b-indigo',keys:'mind map paste clipboard screenshot image url link',act:{k:'d878',a:[]}},{icon:'🎯',title:'Toggle Calm Focus Tunnel (Soften Chrome)',badge:'Focus',cls:'b-green',keys:'calm focus tunnel distraction free zen minimal',act:{k:'d879',a:[]}},{icon:'🧹',title:'Clear Previous Music Search',badge:'Audio',cls:'b-muted',keys:'clear music search reset audio results',act:{k:'d880',a:[]}},{icon:'🧠',title:'Nervous System Mirror & Somatic Reset (Physiological Sigh / Bilateral)',badge:'Neuro',cls:'b-green',keys:'nervous system autonomic polyvagal sigh breath regulate calm stress reset bilateral',act:{k:'act_cmd_sigh'}},{icon:'🌍',title:'Culture, Location & Life-Structure Customs',badge:'Locale',cls:'b-accent',keys:'culture location customs language region uk jamaica japan spain sweden uae india france usa',act:{k:'act_cmd_culture'}},{icon:'🚨',title:'Emergency, Family & Community Comms (Walkie-Talkie)',badge:'Comms',cls:'b-rose',keys:'emergency family community comms walkie talkie ptt radio webrtc sos',act:{k:'act_nav_close',a:['audio','comms']}},{icon:'✨',title:'Add a Mantra (Quick Add)',badge:'Mantra',cls:'b-accent',keys:'mantra quote memo scroll bar affirmation',act:{k:'act_cmd_quickadd',a:['mantra']}},{icon:'⏰',title:'Quick Add Alarm',badge:'Alarm',cls:'b-warm',keys:'alarm wake clock add',act:{k:'act_cmd_quickadd',a:['alarm']}},{icon:'🔲',title:'Toggle High Contrast Mode',badge:state.highContrast?'ON':'OFF',cls:state.highContrast?'b-green':'b-muted',keys:'high contrast sharp bold visibility accessibility',act:{k:'act_cmd_contrast'}},{icon:'🔋',title:'Toggle Battery Saver Mode',badge:isEcoPowerActive()?'ECO':'AUTO',cls:isEcoPowerActive()?'b-green':'b-muted',keys:'battery saver power eco performance',act:{k:'act_cmd_power'}},{icon:'🎛️',title:'Display & Comfort Controls',badge:'Control',cls:'b-accent',keys:'control centre theme mode pacing breathe tunnel haptics aura contrast',act:{k:'act_cmd_control'}},{icon:'✨',title:'Daily Insights',badge:'Alt+A',cls:'b-accent',keys:'insights intelligence awareness aura score momentum',act:{k:'act_cmd_apex'}},{icon:'🫧',title:'Toggle Spacious Layout',badge:state.neuroBreathe?'ON':'OFF',cls:state.neuroBreathe?'b-green':'b-muted',keys:'spacious breathe layout spacing calm',act:{k:'act_cmd_breathe'}},{icon:'🎯',title:'Toggle Dim Distractions',badge:state.neuroTunnel?'ON':'OFF',cls:state.neuroTunnel?'b-indigo':'b-muted',keys:'focus dim distractions calm',act:{k:'act_cmd_tunnel'}},{icon:'📊',title:'Live Rates & Alerts',badge:'Live',cls:'b-green',keys:'indicators tickers boe ons cpi fscs isa rates',act:{k:'act_nav_close',a:['money','tickers']}},{icon:'🌌',title:'Detox Lounge and Optics Suite',badge:'Lounge',cls:'b-accent',keys:'detox lounge visuals breathe relax',act:{k:'act_cmd_lounge'}},{icon:'🎹',title:'Pro Synth & Alarm Sound Creator',badge:'Studio',cls:'b-warm',keys:'synth alarm sound creator drums music studio',act:{k:'act_nav_close',a:['audio','synth']}},{icon:'🧾',title:'Pardner Statement Receipt',badge:'Receipt',cls:'b-green',keys:'pardner receipt whatsapp sms print',act:{k:'act_cmd_receipt'}},{icon:'🔄',title:'Refresh Live Data & Check Updates',badge:'Sync',cls:'b-green',keys:'update sync refresh rates holidays',act:{k:'act_cmd_sync'}},{icon:'🔒',title:'Toggle Online / Offline Mode',badge:isAppOffline()?'Offline':'Online',cls:'b-warm',keys:'offline online private',act:{k:'act_cmd_offline'}},{icon:'👁️',title:'Toggle Privacy Blur (Alt+B)',badge:state.privacyBlur?'ON':'OFF',cls:state.privacyBlur?'b-indigo':'b-muted',keys:'privacy blur hide money numbers',act:{k:'act_cmd_blur'}},{icon:'🧭',title:'App Map',badge:'M',cls:'b-muted',keys:'map spaces jump',act:{k:'act_cmd_map'}},{icon:'🧠',title:'Add to Working Memory',badge:'Memory',cls:'b-green',keys:'working memory thought slot note priority',act:{k:'act_cmd_quickadd',a:['wm']}}];(state.notes||[]).slice(0,12).forEach(n=>items.push({icon:'📝',title:'Note: '+n.title,badge:'Note',cls:'b-muted',keys:'note '+n.title+' '+(n.body||'').slice(0,60),act:{k:'act_open_note',a:[n.id]}}));(state.alarms||[]).slice(0,8).forEach(a=>items.push({icon:'⏰',title:`Alarm: ${a.time} — ${a.label}`,badge:a.enabled?'ON':'OFF',cls:a.enabled?'b-green':'b-muted',keys:'alarm '+a.label+' '+a.time,act:{k:'act_nav_close',a:['calendar','alarms']}}));(state.cashflow.items||[]).slice(0,14).forEach(it=>items.push({icon:it.kind==='income'?'💷':'🧾',title:it.name,badge:money(flowAmountGbp(it)),cls:it.kind==='income'?'b-green':'b-rose',keys:'cashflow '+it.name+' '+it.currency,act:{k:'act_open_cash',a:[it.id]}}));(state.wealth.debts||[]).filter(d=>d.balance>0).forEach(d=>items.push({icon:'⚡',title:'Debt: '+d.name,badge:money(d.balance),cls:'b-rose',keys:'debt '+d.name,act:{k:'act_nav_close',a:['money','debt']}}));RADIO_STATIONS.filter(s=>ql||state.audio.favIds.includes(s.id)).slice(0,ql?24:5).forEach(s=>items.push({icon:s.icon||'📻',title:'Tune: '+s.name,badge:s.band||'Radio',cls:'b-accent',keys:'radio tune '+s.name+' '+s.desc,act:{k:'act_tune_close',a:[s.id]}}));let shown;if(ql){shown=items.map(it=>({it,sc:Math.max(_fuzzyMatchScore(ql,it.title),_fuzzyMatchScore(ql,it.keys))})).filter(x=>x.sc>=48).sort((a,b)=>b.sc-a.sc).slice(0,14).map(x=>x.it);}else{shown=items.slice(0,12);}let topHtml='';
if(ql){
const nlAct=parseNaturalLanguageCommand(q);
if(nlAct){
window._v11PendingNlAct=nlAct;
topHtml+=`<button type="button" class="v11-ai-action-card" data-action="d547"><span><div style="font-size:13px;font-weight:850">${nlAct.icon} ${esc(nlAct.title)}</div><div style="font-size:11.4px;color:var(--text-soft)">${esc(nlAct.sub)}</div></span><span class="badge b-accent mono">${esc(nlAct.badge)}</span></button>`;
}
const sem=querySemanticMemory(q);
if(sem.total>0){
topHtml+=`<div class="v11-sem-group"><div class="v11-sem-head"><span>✨ Matching Results</span><span class="mono">${sem.total} linked across ${sem.domains} space${sem.domains===1?'':'s'}</span></div>`
+sem.hits.slice(0,6).map(h=>`<button type="button" class="item-row" style="width:100%" ${_mdActAttrs(h.act)}><span>${h.icon} <b>${esc(h.title)}</b> <span style="font-size:11px;color:var(--text-muted)">${esc(h.preview)}</span></span><span class="badge ${h.cls} mono">${esc(h.domain)}</span></button>`).join('')
+`</div>`;
}
if(getOnDeviceAiCapabilities().hasPromptApi&&q.trim().length>=8){
topHtml+=`<button type="button" class="item-row" style="width:100%;border-color:var(--indigo)" data-action="d548"><span>✨ <b>Ask Private Assistant</b> — <span style="color:var(--text-muted)">Instant private answer on your device</span></span><span class="badge b-indigo">Private</span></button>`;
}
}
const shortcutsHtml=shown.length?shown.map(it=>`<button type="button" class="item-row" style="width:100%" ${_mdActAttrs(it.act)}><span>${it.icon} <b>${esc(it.title)}</b></span><span class="mono badge ${it.cls}">${esc(it.badge)}</span></button>`).join(''):'';
setTranslatedHtml(host,(topHtml||shortcutsHtml)?(topHtml+(shortcutsHtml?(topHtml?`<div class="v11-sem-head" style="margin-top:4px"><span>⚡ Shortcuts</span></div>`:'')+shortcutsHtml:'')):`<div style="padding:12px;text-align:center;color:var(--text-muted)">No match yet — try “dentist Thu 14:00”, “spent £20 food”, or “can I afford £150?”.</div>`);
}
function openVaultModal(){const sd=ensureSovereignDeviceState();openModal(`<div class="between mb-10"><div><div class="card-title">🔐 Privacy &amp; Backups${gentleHelpBtn('vault_privacy')}</div><div class="card-sub">Everything stays private on this device. Save encrypted or standard personal backups anytime.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div class="row mb-10" style="gap:6px"><button type="button" class="btn btn-primary btn-sm" data-action="d549">🔐 Save Encrypted Backup</button><label class="btn btn-sm btn-soft" style="cursor:pointer">🔓 Restore Encrypted<input type="file" accept=".enc,.json" style="display:none" data-on-change="d550"></label><button type="button" class="btn btn-sm" data-action="d551">⬇ Save Backup</button><label class="btn btn-sm" style="cursor:pointer">⬆ Restore Backup<input type="file" accept=".json" style="display:none" data-on-change="d552"></label></div><div class="mb-10"><button type="button" class="item-row" style="width:100%" data-action="d553"><span>☀️ Keep Screen Awake</span><span class="badge ${_liveSyncMeta.wakeLockSentinel?'b-green':'b-muted'}">${_liveSyncMeta.wakeLockSentinel?'ON':'OFF'}</span></button></div><div class="sov-lock-card mb-10"><div class="between"><span style="font-size:12.5px;font-weight:850">💾 Automatic Device Backup</span><span class="badge b-green">${isNativeAndroidApp()?'Auto-Saved to Device':(_mdEternalVaultMeta.linkedFileName?'Linked: '+esc(_mdEternalVaultMeta.linkedFileName):'Active')}</span></div><div style="font-size:11.6px;color:var(--text-soft);line-height:1.45">Your plans, finances, and notes are automatically protected in multiple private backups on this device${_mdEternalVaultMeta.persisted?' · <b>Protected Storage ON</b>':''}. ${isNativeAndroidApp()?'Your records stay safe automatically across updates and restarts.':'Link a backup file on your device so your data stays safe even if browser history is cleared.'}</div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-primary" data-action="d740">${isNativeAndroidApp()?'💾 Sync Android Vault Now':(_mdEternalVaultMeta.linkedFileName?'🔗 Change Auto-Vault File':'🔗 Link Device Auto-Vault File')}</button><button type="button" class="btn btn-sm btn-soft" data-action="d741">📂 Restore from Device Vault</button></div></div><div class="sov-lock-card ${sd.configLocked?'locked':''} mb-10"><div class="between"><span style="font-size:12.5px;font-weight:850">${sd.configLocked?'🔐':'🛡️'} Settings &amp; Profile Lock</span><span class="badge ${sd.configLocked?'b-indigo':'b-green'}">${sd.configLocked?'Locked':'Unlocked'}</span></div><div style="font-size:11.6px;color:var(--text-soft);line-height:1.45">Lock your profile, language, preferences, and personal records on this device so nothing is changed accidentally.</div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm ${sd.configLocked?'btn-primary':'btn-indigo'}" data-action="d554">${sd.configLocked?'🔓 Unlock Settings':'🔐 Lock Settings'}</button><button type="button" class="btn btn-sm btn-soft" data-action="d555">${sd.passHash?'🔑 Remove Passphrase':'🔑 Add Passphrase Lock'}</button><button type="button" class="btn btn-sm" data-action="d556">🌐 Connection &amp; Updates</button></div></div><div class="kpi" style="gap:6px;font-size:12px"><div class="between"><span class="kpi-lbl">🛡️ On-Device Privacy Summary${gentleHelpBtn('vault_e2ee')}</span><span class="badge b-green">100% On-Device</span></div><div style="color:var(--text-soft)">Status: <b>${isAppOffline()?'Offline':'Online'}</b> · Tracking: <b>None</b> · All personal data remains on this device.</div><div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-sm btn-indigo" data-action="d557">${sd.passkeyId?'✅ Passkey Active':'🪪 Biometric / Passkey Lock'}</button>${sd.passkeyId?`<button type="button" class="btn btn-sm" data-action="d558">✕ Remove Passkey</button>`:''}<button type="button" class="btn btn-sm btn-soft" data-action="d559">☁️ Export Sync File</button><label class="btn btn-sm" style="cursor:pointer">🔁 Import Sync File<input type="file" accept=".sync,.enc,.json" style="display:none" data-on-change="d560"></label><button type="button" class="btn btn-sm btn-primary" data-action="d940" title="Sync your plans, notes, and finances directly between two devices over Wi-Fi">📡 Sync Devices</button><button type="button" class="btn btn-sm btn-soft" data-action="d943" title="Create an emergency Recovery Key for your private vault">🔑 Recovery Key</button><button type="button" class="btn btn-sm ${isAtRestEncryptionEnabled()?'btn-primary':'btn-indigo'}" data-action="d561">${isAtRestEncryptionEnabled()?'🔐 Passphrase Lock ON':'🛡️ Lock With Passphrase'}</button>${isAtRestEncryptionEnabled()?`<button type="button" class="btn btn-sm btn-warm" data-action="d562">🔒 Lock Now</button>`:''}<button type="button" class="btn btn-sm btn-soft" data-action="d563">⚖️ Privacy &amp; Safety Info</button></div><div class="row" style="gap:6px;margin-top:4px"><button type="button" class="btn btn-sm btn-soft" data-action="d564">✨ Setup Assistant</button><button type="button" class="btn btn-sm btn-rose" data-action="d565">🧹 Clean Slate Reset</button></div></div>`);}
function exportBackupJson(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`MORNDEL-Backup-${todayISO()}.json`;a.click();showToast('Personal backup saved');}
async function importBackupJson(ev){const f=ev.target.files&&ev.target.files[0];if(!f)return;if(state?.sovereignDevice?.configLocked&&state.sovereignDevice.passHash){if(!(await guardDeviceConfigChange('import a JSON backup'))){ev.target.value='';return;}}const r=new FileReader();r.onload=()=>{try{const p=deepSanitizeObject(JSON.parse(String(r.result||'{}')));if(p.schema&&p.cashflow){state=normalizeLoadedState(p);markDeviceSeenOnce();saveState();flushStateSyncNow();applyPrefs();restoreLiveWorkspaceSnapshot(true);closeModal();renderAll();showToast('Personal backup restored');return;}
if(p.memoBar||p.finance){if(p.memoBar?.text)state.mantraText=scrubUserText(p.memoBar.text).slice(0,2400);if(Array.isArray(p.finance?.bills))p.finance.bills.forEach(b=>state.cashflow.items.push({id:uid(),name:neutraliseFormulaPrefix(b.name||'Bill'),kind:'expense',scope:'household',freq:'monthly',amount:Number(b.amount)||0,currency:'GBP',essential:true,dueDate:todayISO(),syncCal:true,custom:{'Provider / Account':'Imported','Notes':''}}));saveState();closeModal();renderAll();showToast('✨ Imported MORNDEL backup');return;}
throw new Error();}catch(e){showToast('Could not read backup file');}};r.readAsText(f);}
let loungeOpen=false,loungeDrawerOpen=false,loungeCleanHud=false;let lParticles=[],lPhotons=[],lRipples=[],lOrbs=[],lBubbles=[],lRibbons=[],lStars=[],lPopups=[],lShards=[],lKoi=[],lChroma=[],lBeatRings=[],lPrisms=[];let lScore=0,lStreak=0,lPtrDown=false,lPtrX=0,lPtrY=0,lastFrameTs=0,lastAutoCycleTs=0,lastTelemetryTs=0;let _loungeHighClarity=true,_loungeActCat='all',_loungeBrushSym=4;let _lChromaRule={shape:'diamond',colorKey:'cyan'},_lEcho={seq:[],step:0,phase:'idle',litIdx:-1,litUntil:0,round:1,timerIds:[]},_lBilateral={x:0.5,dir:1,lastSide:0,flashL:0,flashR:0},_lWeave={nodes:[],nextNum:1,completedLines:[],flash:0},_lSomatic=[0,0,0,0,0];let _fftBins=new Uint8Array(2048),_fftWave=new Uint8Array(2048);const _log72=new Float32Array(72),_peak72=new Float32Array(72),_log128=new Float32Array(128),_peak128=new Float32Array(128);const _studioPeak64=new Float32Array(64);let _wfCanvas=null,_wfCtx=null;const _loungePreview={mode:null,viz:null,world:null};
let _loungeVizCat='all',_loungeSlidersOpen=false;
function getEffectiveLoungeMode(){return _loungePreview.mode||state.audio.loungeMode||'listen';}
function getEffectiveLoungeViz(){return _loungePreview.viz||state.audio.vizMode||'log_rta';}
function getWorld(){const wid=_loungePreview.world||state.audio.worldId;return WORLDS.find(w=>w.id===wid)||WORLDS[0];}
function syncLoungePreviewBadge(){
const w=getWorld(),v=VIZ_MODES.find(x=>x.id===getEffectiveLoungeViz())||VIZ_MODES[0],m=LOUNGE_AV_GAMES.find(x=>x.id===getEffectiveLoungeMode())||LOUNGE_AV_GAMES[0];
const isPrev=!!(_loungePreview.mode||_loungePreview.viz||_loungePreview.world);
const b=document.getElementById('loungeBadge');
if(b){b.textContent=`${isPrev?'👁️ Preview: ':''}${w.icon} ${w.name} · ${v.icon} ${v.name}`;b.classList.toggle('lounge-preview-live',isPrev);}
const bb=document.getElementById('loungeBrainBadge');if(bb)bb.textContent=`🧠 ${m.region||'Whole Brain'}`;
}
function previewLoungeItem(kind,id){
if(!loungeOpen)return;
if(kind==='viz'&&VIZ_MODES.some(v=>v.id===id)){
if(_loungePreview.viz===id)return;
_loungePreview.viz=id;
if(id==='waterfall')_wfCanvas=null;
}else if(kind==='world'&&WORLDS.some(w=>w.id===id)){
if(_loungePreview.world===id)return;
_loungePreview.world=id;
_lGlowSprite=null;
}else if(kind==='mode'&&LOUNGE_AV_GAMES.some(m=>m.id===id)){
if(_loungePreview.mode===id)return;
_loungePreview.mode=id;
resetModeEntities(id,_loungeW,_loungeH);
}
syncLoungePreviewBadge();
}
function clearLoungePreview(){
const hadMode=!!_loungePreview.mode;
const hadAny=!!(_loungePreview.mode||_loungePreview.viz||_loungePreview.world);
if(!hadAny)return;
_loungePreview.mode=null;_loungePreview.viz=null;_loungePreview.world=null;
_lGlowSprite=null;
if(hadMode)resetModeEntities(state.audio.loungeMode,_loungeW,_loungeH);
syncLoungePreviewBadge();
}
function getLoungeOptics(){if(!state.audio.loungeOptics)state.audio.loungeOptics={bloom:0.85,trails:0.24,gain:1.25,autoCycle:false,clarity:1.2};return state.audio.loungeOptics;}
const CHROMA_PALETTE=[
{key:'cyan',label:'CYAN',hex:'#22d3ee',dark:'#083344'},
{key:'gold',label:'GOLD',hex:'#facc15',dark:'#422006'},
{key:'coral',label:'CORAL',hex:'#fb7185',dark:'#4c0519'},
{key:'emerald',label:'MINT',hex:'#34d399',dark:'#022c22'},
{key:'violet',label:'VIOLET',hex:'#c084fc',dark:'#2e1065'}
];
const CHROMA_SHAPES=[
{key:'circle',sym:'●',label:'CIRCLE'},
{key:'diamond',sym:'◆',label:'DIAMOND'},
{key:'triangle',sym:'▲',label:'TRIANGLE'},
{key:'hex',sym:'⬡',label:'HEX'}
];
const ECHO_NODES_SPEC=[
{label:'C4',freq:261.63,hex:'#22d3ee'},
{label:'D4',freq:293.66,hex:'#34d399'},
{label:'E4',freq:329.63,hex:'#facc15'},
{label:'G4',freq:392.00,hex:'#fb923c'},
{label:'A4',freq:440.00,hex:'#fb7185'},
{label:'C5',freq:523.25,hex:'#c084fc'}
];
const SOMATIC_ZONES=[
{id:'crown',icon:'👑',label:'Crown',sub:'Soften forehead',freq:432,hex:'#c084fc'},
{id:'heart',icon:'💚',label:'Heart',sub:'Open chest',freq:396,hex:'#34d399'},
{id:'breath',icon:'🌬️',label:'Breath',sub:'Drop shoulders',freq:324,hex:'#38bdf8'},
{id:'hands',icon:'🤲',label:'Hands',sub:'Unclench palms',freq:288,hex:'#fbbf24'},
{id:'ground',icon:'🌿',label:'Ground',sub:'Feel feet steady',freq:216,hex:'#2dd4bf'}
];
function spawnLoungePopup(x,y,text,hex='#ffffff'){
lPopups.push({x,y,text:String(text||''),hex,life:1.0,vy:-46});
if(lPopups.length>28)lPopups.shift();
}
function spawnLoungeShards(x,y,hex='#22d3ee',count=10){
for(let i=0;i<count;i++){
const a=(Math.PI*2*i)/count+(Math.random()-0.5)*0.3;
const spd=130+Math.random()*210;
lShards.push({x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,len:10+Math.random()*14,hex,life:1.0});
}
if(lShards.length>140)lShards.splice(0,lShards.length-140);
}
function playLoungeFxTone(kind,freq=440,panVal=0){
if(isQuietNightMode())return;
const ctx=ensureAudio();if(!ctx||!preampNode)return;
const now=ctx.currentTime;
const out=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():null;
if(out){out.pan.value=Math.max(-1,Math.min(1,panVal));out.connect(preampNode);}
const dest=out||preampNode;
const o=ctx.createOscillator(),g=ctx.createGain();
if(kind==='bubble'){
o.type='sine';o.frequency.setValueAtTime(freq*0.75,now);o.frequency.exponentialRampToValueAtTime(freq*1.65,now+0.09);
g.gain.setValueAtTime(0.001,now);g.gain.linearRampToValueAtTime(0.22,now+0.01);g.gain.exponentialRampToValueAtTime(0.0001,now+0.14);
o.connect(g);g.connect(dest);o.start(now);o.stop(now+0.16);
}else if(kind==='orb_gold'){
[1,1.25,1.5,2].forEach((m,i)=>{const oi=ctx.createOscillator(),gi=ctx.createGain();oi.type='triangle';oi.frequency.value=freq*m;gi.gain.setValueAtTime(0.001,now+i*0.04);gi.gain.linearRampToValueAtTime(0.16,now+i*0.04+0.015);gi.gain.exponentialRampToValueAtTime(0.0001,now+i*0.04+0.55);oi.connect(gi);gi.connect(dest);oi.start(now+i*0.04);oi.stop(now+i*0.04+0.58);});
}else if(kind==='wrong'){
o.type='sawtooth';o.frequency.setValueAtTime(160,now);o.frequency.exponentialRampToValueAtTime(110,now+0.18);
g.gain.setValueAtTime(0.001,now);g.gain.linearRampToValueAtTime(0.12,now+0.01);g.gain.exponentialRampToValueAtTime(0.0001,now+0.2);
o.connect(g);g.connect(dest);o.start(now);o.stop(now+0.22);
}else if(kind==='bilateral'){
o.type='sine';o.frequency.value=freq;
g.gain.setValueAtTime(0.001,now);g.gain.linearRampToValueAtTime(0.18,now+0.03);g.gain.exponentialRampToValueAtTime(0.0001,now+0.42);
o.connect(g);g.connect(dest);o.start(now);o.stop(now+0.46);
}else if(kind==='prism'){
[1,1.5,2.25].forEach((m,i)=>{const oi=ctx.createOscillator(),gi=ctx.createGain();oi.type='sine';oi.frequency.value=freq*m;gi.gain.setValueAtTime(0.001,now+i*0.025);gi.gain.linearRampToValueAtTime(0.14,now+i*0.025+0.008);gi.gain.exponentialRampToValueAtTime(0.0001,now+i*0.025+0.36);oi.connect(gi);gi.connect(dest);oi.start(now+i*0.025);oi.stop(now+i*0.025+0.39);});
}else{
o.type='triangle';o.frequency.value=freq;
g.gain.setValueAtTime(0.001,now);g.gain.linearRampToValueAtTime(0.22,now+0.012);g.gain.exponentialRampToValueAtTime(0.0001,now+0.38);
o.connect(g);g.connect(dest);o.start(now);o.stop(now+0.42);
}
}
function clearEchoTimers(){(_lEcho.timerIds||[]).forEach(t=>clearTimeout(t));_lEcho.timerIds=[];}
function startEchoRound(reset=false){
clearEchoTimers();
if(reset){_lEcho.seq=[];_lEcho.round=1;}
_lEcho.seq.push(Math.floor(Math.random()*6));
_lEcho.step=0;_lEcho.phase='show';_lEcho.litIdx=-1;
_lEcho.seq.forEach((nodeIdx,k)=>{
const t1=setTimeout(()=>{
if(!loungeOpen||state.audio.loungeMode!=='memory_echo')return;
_lEcho.litIdx=nodeIdx;_lEcho.litUntil=performance.now()+420;
playLoungeFxTone('echo',ECHO_NODES_SPEC[nodeIdx].freq,0);
},480+k*560);
_lEcho.timerIds.push(t1);
});
const tDone=setTimeout(()=>{
if(!loungeOpen||state.audio.loungeMode!=='memory_echo')return;
_lEcho.litIdx=-1;_lEcho.phase='input';
},480+_lEcho.seq.length*560+180);
_lEcho.timerIds.push(tDone);
}
function spawnConstellationPuzzle(w,h){
const padX=Math.max(76,w*0.14),padTop=118,padBot=155;
const uw=Math.max(120,w-padX*2),uh=Math.max(120,h-padTop-padBot);
const nodes=[];
for(let n=1;n<=6;n++){
let x=padX+Math.random()*uw,y=padTop+Math.random()*uh;
for(let tries=0;tries<14;tries++){
if(nodes.every(p=>Math.hypot(p.x-x,p.y-y)>Math.min(w,h)*0.15))break;
x=padX+Math.random()*uw;y=padTop+Math.random()*uh;
}
nodes.push({num:n,x,y,hit:false,freq:ECHO_NODES_SPEC[(n-1)%6].freq,hex:ECHO_NODES_SPEC[(n-1)%6].hex});
}
_lWeave={nodes,nextNum:1,completedLines:[],flash:0};
}
function rollChromaRule(){
const c=CHROMA_PALETTE[Math.floor(Math.random()*CHROMA_PALETTE.length)];
const s=CHROMA_SHAPES[Math.floor(Math.random()*CHROMA_SHAPES.length)];
_lChromaRule={colorKey:c.key,shape:s.key};
}
function resetModeEntities(mode,w,h){
clearEchoTimers();
lOrbs=[];lBubbles=[];lRibbons=[];lPopups=[];lShards=[];lChroma=[];lBeatRings=[];lPrisms=[];lStreak=0;
if(mode==='ripple'){
lKoi=Array.from({length:6},(_,i)=>({x:w*(0.2+i*0.12),y:h*(0.3+(i%3)*0.2),vx:(Math.random()-0.5)*36,vy:(Math.random()-0.5)*36,ang:Math.random()*Math.PI*2,hex:i%2?'#fb923c':'#fde047',len:22+Math.random()*10}));
}else if(mode==='chroma_stroop'){
rollChromaRule();
}else if(mode==='memory_echo'){
if(loungeOpen)startEchoRound(true);
}else if(mode==='spatial_weave'){
spawnConstellationPuzzle(w||_loungeW,h||_loungeH);
}else if(mode==='somatic_scan'){
_lSomatic=[0,0,0,0,0];
}else if(mode==='bilateral'){
_lBilateral={x:0.5,dir:1,lastSide:0,flashL:0,flashR:0};
}else if(mode==='zen_breakout'){
_initV30Breakout(w||_loungeW,h||_loungeH,1);
}else if(mode==='comet_dodge'){
_lComet={x:(w||_loungeW)*0.5,y:(h||_loungeH)*0.78,gates:[],stars:[],scroll:0,spawnT:0.2};
}else if(mode==='pulse_lanes'){
_lLanes={notes:[],flash:[0,0,0,0],spawnT:0.25,perfects:0};
}else if(mode==='chain_nova'){
_initV30Nova(w||_loungeW,h||_loungeH,1);
}else if(mode==='laser_mirror'){
_initV30Laser(w||_loungeW,h||_loungeH);
}else if(mode==='harmonic_catcher'){
_lCatch={x:(w||_loungeW)*0.5,w:Math.min(144,Math.max(92,(w||_loungeW)*0.17)),items:[],spawnT:0.2};
}else if(mode==='orbit_slingshot'){
_initV30Vault(w||_loungeW,h||_loungeH);
}else if(mode==='grid_pulse'){
_initV30Hex(w||_loungeW,h||_loungeH);
}
}

let _v30LoungeTier='flow',_v30LoungeHubCat='all';
let _lBreak={px:0.5,pw:136,bx:0,by:0,bvx:220,bvy:-240,bricks:[],level:1};
let _lComet={x:0.5,y:0.78,gates:[],stars:[],scroll:0,spawnT:0};
let _lLanes={notes:[],flash:[0,0,0,0],spawnT:0,perfects:0};
let _lNova={orbs:[],waves:[],waveReady:true,chainCount:0,round:1};
let _lLaser={mirrors:[],target:{x:0.84,y:0.5},src:{x:0.12,y:0.5},charge:0,solved:0};
let _lCatch={x:0.5,w:118,items:[],spawnT:0};
let _lVault={rings:[],orb:{ringIdx:0,ang:0,flying:false,x:0,y:0,vx:0,vy:0},cleared:0};
let _lHex={cells:[],activeIdx:-1,timer:0,maxT:1.65,hits:0};
const V30_TIER_CFG={
zen:{id:'zen',icon:'🌿',label:'Zen',spd:0.72,mult:1,hint:'Gentle pace, relaxed timing'},
flow:{id:'flow',icon:'⚡',label:'Flow',spd:1.0,mult:1.5,hint:'Balanced arcade flow'},
hyper:{id:'hyper',icon:'🔥',label:'Hyper',spd:1.34,mult:2,hint:'High-speed arcade challenge'}
};
const V30_ARCADE_RANKS=[
{xp:0,icon:'🌱',name:'Initiate'},
{xp:250,icon:'💠',name:'Resonant'},
{xp:750,icon:'⚡',name:'Kinetic'},
{xp:1600,icon:'🌌',name:'Luminance'},
{xp:3200,icon:'👑',name:'Grandmaster'}
];
function ensureLoungeArcadeState(){
if(!state.loungeArcade||typeof state.loungeArcade!=='object'){
state.loungeArcade={xp:0,best:{},sessions:0,dailyDate:todayISO(),daily:{score:0,combos:0,modes:[]}};
}
const a=state.loungeArcade;
if(!a.best||typeof a.best!=='object')a.best={};
if(a.dailyDate!==todayISO()){a.dailyDate=todayISO();a.daily={score:0,combos:0,modes:[]};}
if(!a.daily||typeof a.daily!=='object')a.daily={score:0,combos:0,modes:[]};
if(!Array.isArray(a.daily.modes))a.daily.modes=[];
return a;
}
function getV30ArcadeRank(xp){
let cur=V30_ARCADE_RANKS[0],nxt=V30_ARCADE_RANKS[1]||null;
for(let i=0;i<V30_ARCADE_RANKS.length;i++){
if(xp>=V30_ARCADE_RANKS[i].xp){cur=V30_ARCADE_RANKS[i];nxt=V30_ARCADE_RANKS[i+1]||null;}
}
const pct=nxt?Math.min(100,Math.round(((xp-cur.xp)/Math.max(1,nxt.xp-cur.xp))*100)):100;
return{cur,nxt,pct};
}
function getV30ComboMult(){
const tMult=(V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow).mult;
const streakBoost=lStreak>=15?3:(lStreak>=8?2:(lStreak>=4?1.5:1));
return Math.round(tMult*streakBoost*10)/10;
}
function awardV30LoungeScore(basePts,modeId){
const mult=getV30ComboMult();
const gained=Math.max(1,Math.round(basePts*mult));
lScore+=gained;
const a=ensureLoungeArcadeState();
const mKey=modeId||state.audio.loungeMode||'orbs';
if((a.best[mKey]||0)<lScore)a.best[mKey]=lScore;
a.xp=(Number(a.xp)||0)+Math.max(1,Math.round(gained*0.25));
a.daily.score=(Number(a.daily.score)||0)+gained;
if(lStreak>(a.daily.combos||0))a.daily.combos=lStreak;
if(!a.daily.modes.includes(mKey))a.daily.modes.push(mKey);
return gained;
}
function setV30LoungeTier(tierId){
if(!V30_TIER_CFG[tierId])return;
_v30LoungeTier=tierId;
tactileTick('tap');
if(loungeOpen)renderLoungeHud();
renderWorkspace();
}
function cycleV30LoungeTier(){
const order=['zen','flow','hyper'];
const next=order[(order.indexOf(_v30LoungeTier)+1)%order.length];
setV30LoungeTier(next);
const tc=V30_TIER_CFG[next];
showToast(`${tc.icon} Arcade Intensity: ${tc.label} (${tc.mult}× Flow)`);
}
function setV30LoungeHubCat(cat){
_v30LoungeHubCat=cat||'all';
tactileTick('tap');
renderWorkspace();
}
function launchV30LoungeActivity(modeId){
const m=LOUNGE_AV_GAMES.find(x=>x.id===modeId);
if(!m)return;
state.audio.loungeMode=m.id;
if(m.viz)state.audio.vizMode=m.viz;
if(m.world)state.audio.worldId=m.world;
const a=ensureLoungeArcadeState();
a.sessions=(Number(a.sessions)||0)+1;
lScore=0;lStreak=0;
ensureAudio();tactileTick('milestone');saveState();
toggleLounge(true);
}
function _initV30Breakout(w,h,lvl=1){
const cols=Math.min(8,Math.max(5,Math.floor((w-48)/92))),rows=Math.min(5,3+(lvl%3));
const padX=Math.max(24,(w-cols*Math.min(104,(w-56)/cols))*0.5);
const bw=(w-padX*2-(cols-1)*8)/cols,bh=22;
const pal=['#00f5c8','#38b6ff','#a78bfa','#e879f9','#ffc53d','#ff4d7d'];
const bricks=[];
for(let r=0;r<rows;r++){
for(let c=0;c<cols;c++){
bricks.push({x:padX+c*(bw+8),y:82+r*(bh+8),w:bw,h:bh,hp:(r===0&&lvl>1)?2:1,hex:pal[(r+c)%pal.length],noteIdx:(c+r)%8});
}
}
const spd=(V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow).spd;
_lBreak={px:w*0.5,pw:Math.min(156,Math.max(96,w*0.18)),bx:w*0.5,by:h-126,bvx:(Math.random()<0.5?-1:1)*210*spd,bvy:-250*spd,bricks,level:lvl};
}
function _initV30Nova(w,h,round=1){
const cnt=Math.min(26,12+round*2);
const pal=['#00f5c8','#38b6ff','#ffc53d','#e879f9','#ff4d7d','#34d399'];
const orbs=Array.from({length:cnt},(_,i)=>({
x:60+Math.random()*Math.max(120,w-120),y:90+Math.random()*Math.max(120,h-200),
vx:(Math.random()-0.5)*95,vy:(Math.random()-0.5)*95,r:13+Math.random()*7,
hex:pal[i%pal.length],noteIdx:i%8,lit:false
}));
_lNova={orbs,waves:[],waveReady:true,chainCount:0,round};
}
function _initV30Laser(w,h){
const gy=h*0.5;
_lLaser={
src:{x:Math.max(44,w*0.11),y:gy},
target:{x:Math.min(w-44,w*0.89),y:gy+(Math.random()-0.5)*Math.min(180,h*0.32)},
mirrors:[
{x:w*0.34,y:gy,ang:(Math.floor(Math.random()*4)*45)+22.5},
{x:w*0.52,y:gy-Math.min(115,h*0.2),ang:(Math.floor(Math.random()*4)*45)},
{x:w*0.52,y:gy+Math.min(115,h*0.2),ang:(Math.floor(Math.random()*4)*45)},
{x:w*0.70,y:gy,ang:(Math.floor(Math.random()*4)*45)+45}
],
charge:0,solved:_lLaser.solved||0
};
}
function _initV30Vault(w,h){
const cx=w*0.5;
const r1={x:cx,y:h*0.72,r:Math.min(72,w*0.15),spd:1.7,hex:'#00f5c8'};
const r2={x:cx+(Math.random()-0.5)*Math.min(180,w*0.3),y:h*0.44,r:Math.min(58,w*0.12),spd:-2.1,hex:'#a78bfa'};
const r3={x:cx+(Math.random()-0.5)*Math.min(180,w*0.3),y:h*0.20,r:Math.min(48,w*0.10),spd:2.4,hex:'#ffc53d'};
_lVault={rings:[r1,r2,r3],orb:{ringIdx:0,ang:-Math.PI*0.5,flying:false,x:r1.x,y:r1.y-r1.r,vx:0,vy:0},cleared:0};
}
function _initV30Hex(w,h){
const cx=w*0.5,cy=h*0.52,rad=Math.min(58,Math.min(w,h)*0.11),dist=rad*2.05;
const offsets=[[0,0],[1,0],[0.5,0.866],[-0.5,0.866],[-1,0],[-0.5,-0.866],[0.5,-0.866]];
const pal=['#00f5c8','#38b6ff','#a78bfa','#e879f9','#ffc53d','#ff4d7d','#34d399'];
_lHex={
cells:offsets.map(([ox,oy],i)=>({x:cx+ox*dist,y:cy+oy*dist,r:rad*0.86,hex:pal[i%pal.length],noteIdx:i})),
activeIdx:Math.floor(Math.random()*7),timer:1.6,maxT:1.6,hits:0
};
}

function toggleLoungeHighClarity(){
_loungeHighClarity=!_loungeHighClarity;
tactileTick('tap');renderLoungeHud();
showToast(_loungeHighClarity?'🔲 High-Clarity Contrast Boost ON':'Standard Ambient Contrast');
}
function getOpticColor(world,frac,alpha=1,lightBoost=0){if(world.rainbow){const hue=((frac*320)+(lastFrameTs*0.025))%360;return `hsla(${hue.toFixed(1)}, 94%, ${Math.min(82,56+lightBoost)}%, ${alpha})`;}
const[r1,g1,b1]=world.rgb,[r2,g2,b2]=world.rgb2||world.rgb;const f=Math.max(0,Math.min(1,frac));const r=Math.min(255,Math.round(r1+(r2-r1)*f+lightBoost*1.4));const g=Math.min(255,Math.round(g1+(g2-g1)*f+lightBoost*1.4));const b=Math.min(255,Math.round(b1+(b2-b1)*f+lightBoost*1.4));return `rgba(${r},${g},${b},${alpha})`;}
function initLoungeEntities(w,h){lParticles=Array.from({length:96},()=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-0.5)*44,vy:(Math.random()-0.5)*44,r:1.4+Math.random()*3.2,phase:Math.random()*Math.PI*2,band:Math.floor(Math.random()*72)}));lStars=Array.from({length:140},()=>({x:(Math.random()-0.5)*2,y:(Math.random()-0.5)*2,z:Math.random(),pz:1,hue:Math.random()}));}
const LOUNGE_OCTAVE_NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B','C'];
const LOUNGE_OCTAVE_SEMITONES=[0,1,2,3,4,5,6,7,8,9,10,11,12];
const _loungePtrs=new Map();
let _loungeW=window.innerWidth||800,_loungeH=window.innerHeight||600,_loungeRect=null,_lGlowSprite=null,_lGlowSpriteKey='';
let _loungeOctaveMapMode='full';
function getLoungeGlowSprite(world){
const key=world.id;
if(_lGlowSprite&&_lGlowSpriteKey===key)return _lGlowSprite;
const sp=document.createElement('canvas');sp.width=48;sp.height=48;
const sc=sp.getContext('2d');
const g=sc.createRadialGradient(24,24,1,24,24,24);
g.addColorStop(0,'rgba(255,255,255,1)');
g.addColorStop(0.35,getOpticColor(world,0.35,0.82,22));
g.addColorStop(0.7,getOpticColor(world,0.75,0.28,10));
g.addColorStop(1,'rgba(0,0,0,0)');
sc.fillStyle=g;sc.fillRect(0,0,48,48);
_lGlowSprite=sp;_lGlowSpriteKey=key;
return sp;
}
function mapLoungeCoordsToPitch(x,y,w,h){
const nw=Math.max(1,w||_loungeW||window.innerWidth),nh=Math.max(1,h||_loungeH||window.innerHeight);
const fx=Math.max(0,Math.min(0.9999,x/nw));
const fy=Math.max(0,Math.min(0.9999,y/nh));
const octBand=fy<0.333?5:(fy<0.666?4:3);
if(_loungeOctaveMapMode==='scale'){
const sc=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const n=sc.notes.length;
const idx=Math.min(n-1,Math.floor(fx*n));
const octMult=Math.pow(2,octBand-4);
const freq=sc.notes[idx]*octMult;
const lbl=sc.labels[idx]||('N'+(idx+1));
return{idx,count:n,freq,label:lbl,octBand,key:`${octBand}_${idx}`,frac:fx};
}
const idx=Math.min(12,Math.floor(fx*13));
const semi=LOUNGE_OCTAVE_SEMITONES[idx];
const midi=(octBand+1)*12+semi;
const freq=440*Math.pow(2,(midi-69)/12);
const nameOct=idx===12?(octBand+1):octBand;
const label=LOUNGE_OCTAVE_NAMES[idx]+nameOct;
return{idx,count:13,freq,label,octBand,key:`${octBand}_${idx}`,frac:fx};
}
function updateLoungeNoteHud(){
const el=document.getElementById('loungeNoteHud');if(!el)return;
if(!_loungePtrs.size){el.classList.remove('active');return;}
const labels=[];
let anyHold=false;
for(const pt of _loungePtrs.values()){
if(pt.noteInfo&&pt.noteInfo.label)labels.push(pt.noteInfo.label);
if(pt.held)anyHold=true;
}
el.textContent=`🎵 ${labels.slice(0,4).join(' + ')}${anyHold?' · HOLD':''}`;
el.classList.add('active');
}
function startLoungeHoldVoice(ptrObj,noteInfo){
if(isQuietNightMode())return null;
const ctx=ensureAudio();if(!ctx||!preampNode)return null;
const voiceKey=state.audio.voiceId||'rhodes';
const v=SYNTH_VOICES[voiceKey]||SYNTH_VOICES.rhodes;
const now=ctx.currentTime;
const freq=Math.max(55,Math.min(3520,Number(noteInfo.freq)||261.63));
const env=ctx.createGain();
env.gain.setValueAtTime(0.0001,now);
env.gain.linearRampToValueAtTime(0.24,now+Math.max(0.012,Math.min(0.06,v.atk||0.015)));
const filt=ctx.createBiquadFilter();
filt.type='lowpass';
filt.Q.value=Math.min(3.5,v.q||1.2);
const cutBase=Math.min(5200,Math.max(900,(v.cut||2600)*((Number(state.audio.synthCutPct)||100)/100)));
filt.frequency.setValueAtTime(cutBase,now);
const o1=ctx.createOscillator(),o2=ctx.createOscillator();
o1.type=v.t1||'triangle';o2.type=v.t2||'sine';
o1.frequency.setValueAtTime(freq,now);
o2.frequency.setValueAtTime(freq*(v.ratio||2.0),now);
o2.detune.setValueAtTime(v.det||4,now);
const g2=ctx.createGain();g2.gain.value=0.32;
o1.connect(filt);o2.connect(g2);g2.connect(filt);
filt.connect(env);env.connect(preampNode);
const delayBus=getStudioDelayBus(ctx);
if(delayBus&&(Number(state.audio.synthSpacePct)||0)>2)env.connect(delayBus);
o1.start(now);o2.start(now);
return{o1,o2,g2,filt,env,ratio:v.ratio||2.0,freq,released:false};
}
function glideLoungeHoldVoice(voice,noteInfo){
if(!voice||voice.released||!actx)return;
const now=actx.currentTime;
const freq=Math.max(55,Math.min(3520,Number(noteInfo.freq)||261.63));
voice.freq=freq;
voice.o1.frequency.setTargetAtTime(freq,now,0.016);
voice.o2.frequency.setTargetAtTime(freq*(voice.ratio||2.0),now,0.016);
voice.env.gain.setTargetAtTime(0.26,now,0.02);
}
function releaseLoungeHoldVoice(voice,fast=false){
if(!voice||voice.released)return;
voice.released=true;
if(!actx){try{voice.o1.stop();voice.o2.stop();}catch(e){}return;}
const now=actx.currentTime;
const rel=fast?0.12:0.42;
try{
voice.env.gain.cancelScheduledValues(now);
voice.env.gain.setValueAtTime(Math.max(0.0005,voice.env.gain.value||0.18),now);
voice.env.gain.exponentialRampToValueAtTime(0.0001,now+rel);
voice.o1.stop(now+rel+0.04);
voice.o2.stop(now+rel+0.04);
setTimeout(()=>{try{voice.o1.disconnect();voice.o2.disconnect();voice.g2.disconnect();voice.filt.disconnect();voice.env.disconnect();}catch(e){}},Math.round((rel+0.1)*1000));
}catch(e){}
}
function releaseAllLoungeVoices(fast=true){
for(const pt of _loungePtrs.values()){
if(pt.holdTimer){clearTimeout(pt.holdTimer);pt.holdTimer=null;}
if(pt.voice)releaseLoungeHoldVoice(pt.voice,fast);
}
_loungePtrs.clear();
lPtrDown=false;
updateLoungeNoteHud();
}
function spawnPhotonBurst(x,y,count=18,energy=1){const world=getWorld();const lim=Math.min(count,28);for(let i=0;i<lim;i++){const ang=(Math.PI*2*i)/lim+(Math.random()-0.5)*0.35;const spd=(85+Math.random()*230)*Math.max(0.7,energy);lPhotons.push({x,y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,life:1.0,decay:0.65+Math.random()*0.65,r:2.2+Math.random()*3.4,frac:Math.random(),rainbow:!!world.rainbow});}
if(lPhotons.length>220)lPhotons.splice(0,lPhotons.length-220);}
function refreshLoungeMetrics(){const cv=document.getElementById('loungeCanvas');_loungeW=window.innerWidth||800;_loungeH=window.innerHeight||600;if(cv){_loungeRect=cv.getBoundingClientRect();const dpr=getOptimalDpr(2);cv.width=Math.round(_loungeW*dpr);cv.height=Math.round(_loungeH*dpr);}}
function _exitLoungeFullscreenIfActive(){try{const fsEl=document.fullscreenElement||document.webkitFullscreenElement;const ov=document.getElementById('loungeOverlay');if(fsEl&&ov&&fsEl===ov){if(document.exitFullscreen)document.exitFullscreen().catch(()=>{});else if(document.webkitExitFullscreen)document.webkitExitFullscreen();}}catch(e){}}
let _loungeJamOpen=false;
let _jamLayout='keys';
let _jamChordMode='single';
let _jamRollRate=0;
let _jamVelMode='dynamic';
let _jamFxOn=true;
let _jamPanel='none';
let _jamPointersWired=false;
let _jamMeterTimer=null;
const _jamPtrState=new Map();
const _jamRollTimers=new Map();
const JAM_DRUM_16=[
{piece:'kick',icon:'🥁',name:'Kick',sub:'Main Punch',key:'1',cls:'is-drum'},
{piece:'snare',icon:'🪘',name:'Snare',sub:'Crisp Crack',key:'2',cls:'is-drum'},
{piece:'ch',icon:'🔔',name:'Closed Hat',sub:'Chokes OH',key:'3',cls:'is-drum'},
{piece:'oh',icon:'✨',name:'Open Hat',sub:'Shimmer',key:'4',cls:'is-drum'},
{piece:'clap',icon:'👏',name:'Clap',sub:'Stereo Snap',key:'5',cls:'is-drum'},
{piece:'rim',icon:'🪵',name:'Rim / Clave',sub:'Wood Knock',key:'6',cls:'is-drum'},
{piece:'tom',icon:'🛢️',name:'Low Tom',sub:'Body Fill',key:'7',cls:'is-drum'},
{piece:'crash',icon:'💥',name:'Crash',sub:'Cymbal Wash',key:'8',cls:'is-drum'},
{piece:'sub808',icon:'🔊',name:'808 Sub Drop',sub:'Deep Glide',key:'9',cls:'is-perc'},
{piece:'ghost',icon:'👻',name:'Ghost Snare',sub:'Pocket Roll',key:'0',cls:'is-perc'},
{piece:'shaker',icon:'🪇',name:'Shaker',sub:'Groove Air',key:'-',cls:'is-perc'},
{piece:'cowbell',icon:'🛎️',name:'808 Cowbell',sub:'Electro Bell',key:'=',cls:'is-perc'},
{piece:'dblkick',icon:'⚡',name:'Double Kick',sub:'2-Hit Bounce',key:'[',cls:'is-perc'},
{piece:'flam',icon:'🔥',name:'Flam Snare',sub:'Big Accent',key:']',cls:'is-perc'},
{piece:'tom_hi',icon:'🎯',name:'Hi Tom',sub:'Melodic Fill',key:';',cls:'is-perc'},
{piece:'hatroll',icon:'🌀',name:'Hat Roll 4×',sub:'Trap Burst',key:"'",cls:'is-perc'}
];
const _JAM_WHITE_OFFSETS=[0,2,4,5,7,9,11];
const _JAM_BLACK_AFTER={0:1,1:3,3:6,4:8,5:10};
const _JAM_KEY_HOTKEYS_W=['Z','X','C','V','B','N','M','Q','W','E','R','T','Y','U'];
const _JAM_KEY_HOTKEYS_B=['S','D','G','H','J','2','3','5','6','7'];
function _jamComputeVelocity(ev,el,isPianoKey=false){
if(_jamVelMode==='full')return 1.0;
if(_jamVelMode==='soft')return 0.44;
let yVel=0.80;
if(el){
const r=el.getBoundingClientRect();
if(r.height>4){
const rawFrac=Math.max(0,Math.min(1,(ev.clientY-r.top)/r.height));
const dyn=isPianoKey?rawFrac:(1-rawFrac);
yVel=0.26+dyn*0.74;
}
}
const p=typeof ev.pressure==='number'?ev.pressure:0;
if(p>0.01&&p<0.99&&Math.abs(p-0.5)>0.03){
return Math.max(0.18,Math.min(1.0,p*0.62+yVel*0.38));
}
const area=(Number(ev.width)||0)*(Number(ev.height)||0);
if(ev.pointerType==='touch'&&area>20){
const areaVel=Math.max(0.32,Math.min(1.0,(Math.sqrt(area)-6)/26));
return Math.max(0.20,Math.min(1.0,yVel*0.68+areaVel*0.32));
}
return Math.max(0.20,Math.min(1.0,yVel));
}
function _jamFlashTouchVerify(label,vel,freqHz){
const pct=Math.max(10,Math.min(100,Math.round((Number(vel)||0)*100)));
const tEl=document.getElementById('jamVelTxt');
const fEl=document.getElementById('jamVelFill');
const led=document.getElementById('jamTouchLed');
if(tEl)tEl.textContent=freqHz?`${label} · ${Math.round(freqHz)}Hz · ${pct}%`:`${label} · ${pct}%`;
if(fEl)fEl.style.width=`${pct}%`;
if(led){
led.classList.add('flash');
clearTimeout(led._ftid);
led._ftid=setTimeout(()=>led.classList.remove('flash'),95);
}
}
function _jamStartMeterLoop(){
if(_jamMeterTimer)return;
_jamMeterTimer=setInterval(()=>{
if(!_loungeJamOpen)return;
const tel=typeof getJamEngineTelemetry==='function'?getJamEngineTelemetry():{sr:'48kHz',latMs:6,running:true,voices:0,vuPct:0};
const txt=document.getElementById('jamTelTxt');
const vu=document.getElementById('jamVuFill');
if(txt)txt.textContent=`${tel.running?'LOCKED':'ARMED'} · ${tel.sr} · ${tel.latMs}ms · V${tel.voices}`;
if(vu)vu.style.width=tel.vuPct+'%';
},75);
}
function _jamStopMeterLoop(){
if(_jamMeterTimer){clearInterval(_jamMeterTimer);_jamMeterTimer=null;}
}
function _jamClearRoll(ptrId){
const tid=_jamRollTimers.get(ptrId);
if(tid){clearInterval(tid);_jamRollTimers.delete(ptrId);}
}
function _jamClearAllActive(){
for(const id of Array.from(_jamRollTimers.keys()))_jamClearRoll(id);
_jamPtrState.clear();
if(typeof panicJamVoices==='function')panicJamVoices();
document.querySelectorAll('#loungeJamDeck .is-hit,#loungeJamDeck .is-sustained').forEach(el=>el.classList.remove('is-hit','is-sustained'));
}
function _jamFirePadEl(padEl,vel){
if(!padEl)return;
const kind=padEl.getAttribute('data-jam-kind');
const val=padEl.getAttribute('data-jam-val');
const lbl=padEl.getAttribute('data-jam-lbl')||val||'Hit';
const pct=Math.max(12,Math.min(100,Math.round(vel*100)));
padEl.style.setProperty('--v354-vel',pct+'%');
padEl.classList.add('is-hit');
clearTimeout(padEl._hitTid);
padEl._hitTid=setTimeout(()=>padEl.classList.remove('is-hit'),140);
if(kind==='drum'){
playStudioJamDrum(val,state.audio.drumKitId,vel);
_jamFlashTouchVerify(lbl,vel,null);
}else if(kind==='synth'){
const noteIdx=Number(val)||0;
playStudioJamSynth(noteIdx,vel,{voiceId:state.audio.voiceId,scaleId:state.audio.scaleId,oct:state.audio.synthOctave||0,chordMode:_jamChordMode,fxOn:_jamFxOn});
_jamFlashTouchVerify(lbl,vel,null);
}
if(navigator.vibrate&&vel>0.52){try{navigator.vibrate(vel>0.85?11:5);}catch(_){}}
}
function _jamPressKeyEl(keyEl,vel,ptrId){
if(!keyEl)return;
const midi=Number(keyEl.getAttribute('data-jam-midi'));
if(!Number.isFinite(midi))return;
keyEl.classList.add('is-hit');
const info=startJamHeldNote(ptrId,midi,vel,{voiceId:state.audio.voiceId,chordMode:_jamChordMode,fxOn:_jamFxOn});
if(info)_jamFlashTouchVerify(info.label,vel,info.freq);
if(navigator.vibrate&&vel>0.55){try{navigator.vibrate(5);}catch(_){}}
}
function _jamReleaseKeyEl(keyEl,ptrId){
releaseJamHeldNote(ptrId,false);
if(keyEl){
keyEl.classList.remove('is-hit');
if(_jamSynthParams.sustain)keyEl.classList.add('is-sustained');
}
}
function _wireLoungeJamPointers(){
const deck=document.getElementById('loungeJamDeck');
if(!deck||_jamPointersWired)return;
_jamPointersWired=true;
deck.addEventListener('pointerdown',ev=>{
if(!_loungeJamOpen)return;
const wheel=ev.target.closest('[data-jam-wheel]');
if(wheel){
ev.preventDefault();
try{wheel.setPointerCapture(ev.pointerId);}catch(_){}
const kind=wheel.getAttribute('data-jam-wheel');
const applyWheel=clientY=>{
const r=wheel.getBoundingClientRect();
const frac=1-Math.max(0,Math.min(1,(clientY-r.top)/Math.max(1,r.height)));
const bar=wheel.querySelector('.v355-wheel-bar');
if(bar)bar.style.top=((1-frac)*84+8)+'%';
if(kind==='pitch'){setJamPitchBend(frac*2-1);_jamFlashTouchVerify(`Pitch ${Math.round((frac*2-1)*200)}¢`,Math.abs(frac*2-1)*0.8+0.2,null);}
else{setJamModWheel(frac);_jamFlashTouchVerify(`Mod ${Math.round(frac*100)}%`,frac,null);}
};
applyWheel(ev.clientY);
_jamPtrState.set(ev.pointerId,{type:'wheel',wheelEl:wheel,kind,applyWheel});
return;
}
const xy=ev.target.closest('#jamXyStage');
if(xy){
ev.preventDefault();
try{xy.setPointerCapture(ev.pointerId);}catch(_){}
const r=xy.getBoundingClientRect();
const nx=Math.max(0,Math.min(1,(ev.clientX-r.left)/Math.max(1,r.width)));
const ny=1-Math.max(0,Math.min(1,(ev.clientY-r.top)/Math.max(1,r.height)));
const info=startJamXyVoice(ev.pointerId,nx,ny,_jamFxOn);
const puck=document.getElementById('jamXyPuck');
if(puck){puck.style.left=(nx*100)+'%';puck.style.top=((1-ny)*100)+'%';puck.classList.add('on');}
if(info)_jamFlashTouchVerify(info.label,info.vel/100,info.freq);
_jamPtrState.set(ev.pointerId,{type:'xy',xyEl:xy});
return;
}
const pKey=ev.target.closest('[data-jam-midi]');
if(pKey){
ev.preventDefault();
const vel=_jamComputeVelocity(ev,pKey,true);
_jamPressKeyEl(pKey,vel,ev.pointerId);
_jamPtrState.set(ev.pointerId,{type:'key',keyEl:pKey});
return;
}
const pad=ev.target.closest('[data-jam-kind]');
if(!pad)return;
ev.preventDefault();
const vel=_jamComputeVelocity(ev,pad,false);
_jamFirePadEl(pad,vel);
_jamPtrState.set(ev.pointerId,{type:'pad',padEl:pad,vel});
if(_jamRollRate>0){
_jamClearRoll(ev.pointerId);
const bpm=Math.max(60,Math.min(180,Number(state.audio?.seqBpm)||120));
const stepMs=Math.max(42,Math.round((60000/bpm)/(Math.max(1,_jamRollRate/4))));
const tid=setInterval(()=>{
const st=_jamPtrState.get(ev.pointerId);
if(!st||!st.padEl||!_loungeJamOpen){_jamClearRoll(ev.pointerId);return;}
_jamFirePadEl(st.padEl,st.vel);
},stepMs);
_jamRollTimers.set(ev.pointerId,tid);
}
},{passive:false});
deck.addEventListener('pointermove',ev=>{
if(!_loungeJamOpen)return;
const st=_jamPtrState.get(ev.pointerId);
if(!st)return;
if(st.type==='wheel'){ev.preventDefault();st.applyWheel(ev.clientY);return;}
if(st.type==='xy'&&st.xyEl){
ev.preventDefault();
const r=st.xyEl.getBoundingClientRect();
const nx=Math.max(0,Math.min(1,(ev.clientX-r.left)/Math.max(1,r.width)));
const ny=1-Math.max(0,Math.min(1,(ev.clientY-r.top)/Math.max(1,r.height)));
const info=moveJamXyVoice(ev.pointerId,nx,ny);
const puck=document.getElementById('jamXyPuck');
if(puck){puck.style.left=(nx*100)+'%';puck.style.top=((1-ny)*100)+'%';}
if(info)_jamFlashTouchVerify(info.label,info.vel/100,info.freq);
return;
}
if(st.type==='key'){
const under=document.elementFromPoint(ev.clientX,ev.clientY);
const nk=under?under.closest('[data-jam-midi]'):null;
if(nk&&nk!==st.keyEl){
_jamReleaseKeyEl(st.keyEl,ev.pointerId);
const vel=_jamComputeVelocity(ev,nk,true);
st.keyEl=nk;
_jamPressKeyEl(nk,vel,ev.pointerId);
}
return;
}
if(st.type==='pad'){
const under=document.elementFromPoint(ev.clientX,ev.clientY);
const pad=under?under.closest('[data-jam-kind]'):null;
if(pad&&pad!==st.padEl&&pad.getAttribute('data-jam-kind')==='synth'){
const vel=_jamComputeVelocity(ev,pad,false);
st.padEl=pad;st.vel=vel;
_jamFirePadEl(pad,vel);
}
}
},{passive:false});
const releasePtr=ev=>{
const st=_jamPtrState.get(ev.pointerId);
if(!st)return;
_jamPtrState.delete(ev.pointerId);
_jamClearRoll(ev.pointerId);
if(st.type==='wheel'&&st.kind==='pitch'){
setJamPitchBend(0);
const bar=st.wheelEl?.querySelector('.v355-wheel-bar');
if(bar)bar.style.top='50%';
}else if(st.type==='key'){
_jamReleaseKeyEl(st.keyEl,ev.pointerId);
}else if(st.type==='xy'){
stopJamXyVoice(ev.pointerId);
if(_jamXyVoices.size===0){const puck=document.getElementById('jamXyPuck');if(puck)puck.classList.remove('on');}
}
};
deck.addEventListener('pointerup',releasePtr);
deck.addEventListener('pointercancel',releasePtr);
window.addEventListener('keydown',ev=>{
if(!_loungeJamOpen||!loungeOpen||ev.repeat)return;
const tag=(document.activeElement?.tagName||'').toUpperCase();
if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
if(ev.code==='Space'){ev.preventDefault();toggleJamSustainPedal();return;}
const k=String(ev.key||'').toUpperCase();
const pk=document.querySelector(`#loungeJamDeck [data-jam-midi][data-jam-key="${k}"]`);
if(pk){ev.preventDefault();_jamPressKeyEl(pk,0.88,'kbd_'+k);return;}
const pad=document.querySelector(`#loungeJamDeck [data-jam-kind][data-jam-key="${k}"]`);
if(pad){ev.preventDefault();_jamFirePadEl(pad,0.88);}
});
window.addEventListener('keyup',ev=>{
if(!_loungeJamOpen||!loungeOpen)return;
const k=String(ev.key||'').toUpperCase();
const pk=document.querySelector(`#loungeJamDeck [data-jam-midi][data-jam-key="${k}"]`);
if(pk)_jamReleaseKeyEl(pk,'kbd_'+k);
});
}
function syncLoungeJamAudioUi(){
const pb=document.getElementById('jamPlayBtn');
const ttl=document.getElementById('jamNowPlayingLbl');
if(!pb&&!ttl)return;
const snap=typeof getActiveAudioOutputSnapshot==='function'?getActiveAudioOutputSnapshot():{live:isAnyAudioLive(),shortTitle:'Audio Ready'};
if(pb){pb.textContent=snap.live?'⏸':'▶';pb.classList.toggle('btn-primary',snap.live);}
if(ttl)ttl.textContent=snap.live?`● ${snap.shortTitle}`:snap.shortTitle;
}
function _buildProKeybedHtml(numOctaves=2){
const baseOct=Math.max(1,Math.min(5,3+(Number(state.audio.synthOctave)||0)));
const totalWhite=numOctaves*7;
const whitePct=100/totalWhite;
let whiteHtml='';
let blackHtml='';
let bIdx=0;
for(let o=0;o<numOctaves;o++){
const octNum=baseOct+o;
const cMidi=(octNum+1)*12;
for(let w=0;w<7;w++){
const wIdx=o*7+w;
const midi=cMidi+_JAM_WHITE_OFFSETS[w];
const noteLbl=_jamMidiLabel(midi);
const kb=_JAM_KEY_HOTKEYS_W[wIdx]||'';
whiteHtml+=`<button type="button" class="v355-key-w" data-jam-midi="${midi}" data-jam-key="${kb}" aria-label="Piano Key ${noteLbl}"><span class="v355-key-note">${noteLbl}</span>${kb?`<span class="v355-key-kb">${kb}</span>`:''}</button>`;
if(_JAM_BLACK_AFTER[w]!==undefined){
const bMidi=cMidi+_JAM_BLACK_AFTER[w];
const bLbl=_jamMidiLabel(bMidi);
const bKb=_JAM_KEY_HOTKEYS_B[bIdx++]||'';
const leftPct=((wIdx+1)*whitePct)-(whitePct*0.33);
const wPct=(whitePct*0.66);
blackHtml+=`<button type="button" class="v355-key-b" style="left:${leftPct.toFixed(3)}%;width:${wPct.toFixed(3)}%" data-jam-midi="${bMidi}" data-jam-key="${bKb}" aria-label="Piano Key ${bLbl}"><span class="v355-key-note">${bLbl}</span>${bKb?`<span class="v355-key-kb">${bKb}</span>`:''}</button>`;
}
}
}
return `<div class="v355-keys-chassis">`
+`<div class="v355-wheels">`
+`<div class="v355-wheel" data-jam-wheel="pitch" role="slider" aria-label="Pitch Bend Wheel"><span class="v355-wheel-lbl">PITCH</span><div class="v355-wheel-bar"></div><span class="v355-wheel-lbl">±2</span></div>`
+`<div class="v355-wheel mod-w" data-jam-wheel="mod" role="slider" aria-label="Modulation Wheel"><span class="v355-wheel-lbl">MOD</span><div class="v355-wheel-bar" style="top:${((1-_jamSynthParams.modWheel)*84+8).toFixed(0)}%"></div><span class="v355-wheel-lbl">FX</span></div>`
+`</div>`
+`<div class="v355-keybed"><div class="v355-white-row">${whiteHtml}</div>${blackHtml}</div>`
+`</div>`;
}
function _buildJamDrawerHtml(){
if(_jamPanel==='mixer'){
const sPct=Math.round(_jamMixer.synthAmp*100);
const dPct=Math.round(_jamMixer.drumAmp*100);
const bPct=Math.round(_jamMixer.backingAmp*100);
const mPct=Math.round(_readAudioMasterVol()*100);
const fxPct=Math.round(_jamMixer.fxSend*100);
const drvPct=Math.round(_jamMixer.synthDrive*100);
return `<div class="v355-drawer-panel" data-no-i18n="1">`
+`<div class="between"><strong style="font-size:11.6px;color:#00f5c8;letter-spacing:.05em">🎚️ STUDIO MIXER · SYNTH AMP / JAM SOUNDS / RADIO &amp; MUSIC</strong><div class="row" style="gap:5px"><button type="button" class="btn btn-sm" data-action="d1090">↺ Flat Mix</button><button type="button" class="btn btn-sm btn-rose" data-action="d1091">🛑 Panic</button><button type="button" class="btn btn-sm" data-action="d1085" data-a0="none">✕</button></div></div>`
+`<div class="v355-mixer-grid">`
+`<div class="v355-ch-strip ${_jamMixer.synthMute?'is-muted':''}"><div class="v355-ch-head"><span>🎹 SYNTH AMP</span><span class="v355-ch-val" id="jamMixSynthLbl">${sPct}%</span></div><input type="range" min="0" max="200" value="${sPct}" data-on-input="d1086" data-in0="synthAmp" aria-label="Synth Amplification"><div class="v355-ch-head" style="font-size:10px;opacity:.85"><span>🔥 Tube Drive</span><span class="v355-ch-val" id="jamMixDriveLbl">${drvPct}%</span></div><input type="range" min="0" max="100" value="${drvPct}" data-on-input="d1086" data-in0="synthDrive" aria-label="Synth Tube Drive"><div class="v355-ch-btns"><button type="button" class="v355-ms-btn ${_jamMixer.synthMute?'m-on':''}" data-action="d1087" data-a0="synthMute">M</button><button type="button" class="v355-ms-btn ${_jamMixer.synthSolo?'s-on':''}" data-action="d1087" data-a0="synthSolo">S</button></div></div>`
+`<div class="v355-ch-strip ch-drum ${_jamMixer.drumMute?'is-muted':''}"><div class="v355-ch-head"><span>🥁 JAM PADS / DRUMS</span><span class="v355-ch-val" id="jamMixDrumLbl">${dPct}%</span></div><input type="range" min="0" max="200" value="${dPct}" data-on-input="d1086" data-in0="drumAmp" aria-label="Drums and Jam Pads Gain"><div class="v355-ch-head" style="font-size:10px;opacity:.85"><span>✨ Space FX Send</span><span class="v355-ch-val" id="jamMixFxLbl">${fxPct}%</span></div><input type="range" min="0" max="100" value="${fxPct}" data-on-input="d1086" data-in0="fxSend" aria-label="Studio Delay Space Send"><div class="v355-ch-btns"><button type="button" class="v355-ms-btn ${_jamMixer.drumMute?'m-on':''}" data-action="d1087" data-a0="drumMute">M</button><button type="button" class="v355-ms-btn ${_jamMixer.drumSolo?'s-on':''}" data-action="d1087" data-a0="drumSolo">S</button></div></div>`
+`<div class="v355-ch-strip ch-back ${_jamMixer.backingMute?'is-muted':''}"><div class="v355-ch-head"><span>📻 RADIO / MUSIC</span><span class="v355-ch-val" id="jamMixBackLbl">${bPct}%</span></div><input type="range" min="0" max="150" value="${bPct}" data-on-input="d1086" data-in0="backingAmp" aria-label="Radio and Music Backing Volume"><div class="v355-ch-btns"><button type="button" class="v355-ms-btn ${_jamMixer.backingMute?'m-on':''}" data-action="d1087" data-a0="backingMute">M</button><button type="button" class="v355-ms-btn ${_jamMixer.backingSolo?'s-on':''}" data-action="d1087" data-a0="backingSolo">S</button><button type="button" class="v355-ms-btn ${_jamMixer.autoDuck?'d-on':''}" data-action="d1087" data-a0="autoDuck" title="Auto-dip Radio/Music by -4.5dB when you play">🦆 Duck ${_jamMixer.autoDuck?'ON':'OFF'}</button></div></div>`
+`<div class="v355-ch-strip ch-mast"><div class="v355-ch-head"><span>🔊 MASTER OUT</span><span class="v355-ch-val" id="jamMixMasterLbl">${mPct}%</span></div><input type="range" min="0" max="100" value="${mPct}" data-on-input="d1086" data-in0="master" aria-label="Master Volume"><div class="v355-ch-head" style="font-size:10px;opacity:.85"><span>💎 Presence Tone</span><span class="v355-ch-val" id="jamMixToneLbl">${_jamMixer.synthToneDb>=0?'+':''}${_jamMixer.synthToneDb.toFixed(1)}dB</span></div><input type="range" min="-6" max="9" step="0.5" value="${_jamMixer.synthToneDb}" data-on-input="d1086" data-in0="synthToneDb" aria-label="Synth Presence Tone"></div>`
+`</div></div>`;
}
if(_jamPanel==='synth'){
return `<div class="v355-drawer-panel" data-no-i18n="1">`
+`<div class="between"><strong style="font-size:11.6px;color:#00f5c8;letter-spacing:.05em">🎛️ Sound Shaper</strong><button type="button" class="btn btn-sm" data-action="d1085" data-a0="none">✕</button></div>`
+`<div class="v355-lab-grid">`
+`<div class="v355-knob-cell"><div class="v355-knob-top"><span>FILTER CUT</span><span id="jamLabCutLbl">${Math.round(_jamSynthParams.cutHz)}Hz</span></div><input type="range" min="280" max="16000" step="20" value="${Math.round(_jamSynthParams.cutHz)}" data-on-input="d1088" data-in0="cutHz"></div>`
+`<div class="v355-knob-cell"><div class="v355-knob-top"><span>RESONANCE Q</span><span id="jamLabQLbl">${_jamSynthParams.resQ.toFixed(1)}</span></div><input type="range" min="0.5" max="13" step="0.1" value="${_jamSynthParams.resQ}" data-on-input="d1088" data-in0="resQ"></div>`
+`<div class="v355-knob-cell"><div class="v355-knob-top"><span>ATTACK</span><span id="jamLabAtkLbl">${Math.round(_jamSynthParams.atkMs)}ms</span></div><input type="range" min="2" max="320" step="1" value="${Math.round(_jamSynthParams.atkMs)}" data-on-input="d1088" data-in0="atkMs"></div>`
+`<div class="v355-knob-cell"><div class="v355-knob-top"><span>RELEASE</span><span id="jamLabRelLbl">${Math.round(_jamSynthParams.relMs)}ms</span></div><input type="range" min="120" max="3000" step="20" value="${Math.round(_jamSynthParams.relMs)}" data-on-input="d1088" data-in0="relMs"></div>`
+`<div class="v355-knob-cell"><div class="v355-knob-top"><span>TUBE DRIVE</span><span id="jamLabDrvLbl">${Math.round(_jamMixer.synthDrive*100)}%</span></div><input type="range" min="0" max="100" value="${Math.round(_jamMixer.synthDrive*100)}" data-on-input="d1086" data-in0="synthDrive"></div>`
+`<div class="v355-knob-cell"><div class="v355-knob-top"><span>SPACE SEND</span><span id="jamLabFxLbl">${Math.round(_jamMixer.fxSend*100)}%</span></div><input type="range" min="0" max="100" value="${Math.round(_jamMixer.fxSend*100)}" data-on-input="d1086" data-in0="fxSend"></div>`
+`</div></div>`;
}
return '';
}
function renderLoungeJamDeck(){
const deck=document.getElementById('loungeJamDeck');
if(!deck)return;
_wireLoungeJamPointers();
if(!_loungeJamOpen){deck.hidden=true;return;}
deck.hidden=false;
const snap=typeof getActiveAudioOutputSnapshot==='function'?getActiveAudioOutputSnapshot():{live:isAnyAudioLive(),shortTitle:'Audio Ready'};
const sc=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const voiceId=state.audio.voiceId||'rhodes';
const kitId=state.audio.drumKitId||'tr808';
const oct=Number(state.audio.synthOctave)||0;
const voiceObj=SYNTH_VOICES[voiceId]||SYNTH_VOICES.rhodes;
const isBassVoice=(voiceObj.cat==='Bass');
const synthCls=isBassVoice?'is-bass':'is-synth';
const synthKeys=['Q','W','E','R','T','Y','U','I','A','S','D','F','G','H','J','K'];
const makeSynthPad=(idx,keyHint)=>{
const len=sc.notes.length;
const wrap=Math.floor(idx/len);
const norm=((idx%len)+len)%len;
const baseLbl=sc.labels[norm]||`N${idx+1}`;
const noteLbl=wrap>0?`${baseLbl}⁺`:baseLbl;
const chordSub=_jamChordMode==='triad'?'Triad':(_jamChordMode==='seventh'?'7th':voiceObj.name);
return `<button type="button" class="v354-jam-pad ${synthCls}" data-jam-kind="synth" data-jam-val="${idx}" data-jam-lbl="${esc(noteLbl)}" data-jam-key="${esc(keyHint)}" aria-label="Play ${esc(noteLbl)}"><div class="v354-jam-pad-glow"></div><div class="v354-jam-pad-top"><span class="v355-pad-num">S${String(idx+1).padStart(2,'0')}</span><span class="v354-jam-pad-key">${esc(keyHint)}</span></div><div class="v354-jam-pad-main"><span class="v354-jam-pad-lbl">${esc(noteLbl)}</span><span class="v354-jam-pad-sub">${esc(chordSub)}</span></div><span class="v354-jam-pad-velhint">▲ hard</span></button>`;
};
const makeDrumPad=(d,pIdx)=>{
return `<button type="button" class="v354-jam-pad ${d.cls||'is-drum'}" data-jam-kind="drum" data-jam-val="${esc(d.piece)}" data-jam-lbl="${esc(d.name)}" data-jam-key="${esc(d.key)}" aria-label="Hit ${esc(d.name)}"><div class="v354-jam-pad-glow"></div><div class="v354-jam-pad-top"><span class="v355-pad-num">P${String((pIdx||0)+1).padStart(2,'0')} · ${d.icon}</span><span class="v354-jam-pad-key">${esc(d.key)}</span></div><div class="v354-jam-pad-main"><span class="v354-jam-pad-lbl">${esc(d.name)}</span><span class="v354-jam-pad-sub">${esc(d.sub)}</span></div><span class="v354-jam-pad-velhint">▲ hard</span></button>`;
};
let stageHtml='';
if(_jamLayout==='keys'){
const quickDrums=JAM_DRUM_16.slice(0,4).map((d,i)=>makeDrumPad(d,i)).join('');
stageHtml=`<div class="v355-keys-workstation">${_buildProKeybedHtml(2)}<div class="v355-keys-drums">${quickDrums}</div></div>`;
}else if(_jamLayout==='split'){
const botDrums=JAM_DRUM_16.slice(0,8).map((d,i)=>makeDrumPad(d,i)).join('');
stageHtml=`<div class="v355-keys-workstation"><div class="v355-split-keys">${_buildProKeybedHtml(1)}</div><div class="v355-split-mpc">${botDrums}</div></div>`;
}else if(_jamLayout==='drums'){
stageHtml=`<div class="v354-jam-grid" id="loungeJamGrid">${JAM_DRUM_16.map((d,i)=>makeDrumPad(d,i)).join('')}</div>`;
}else if(_jamLayout==='synth'){
stageHtml=`<div class="v354-jam-grid" id="loungeJamGrid">${Array.from({length:16},(_,i)=>makeSynthPad(i,synthKeys[i])).join('')}</div>`;
}else{
const xyDrums=JAM_DRUM_16.slice(0,4).map((d,i)=>makeDrumPad(d,i)).join('');
stageHtml=`<div class="v354-jam-xy-wrap"><div id="jamXyStage" class="v354-jam-xy-stage" role="application" aria-label="Expressive XY Synth Ribbon"><div id="jamXyPuck" class="v354-jam-xy-puck"></div><div class="v354-jam-xy-labels"><div class="between"><span>▲ BRIGHT FILTER &amp; HIGH VELOCITY</span><span>${esc(voiceObj.name)} · ${esc(sc.name)}</span></div><div class="between"><span>← LOW PITCH</span><span>SLIDE TO EXPRESS · MULTI-TOUCH</span><span>HIGH PITCH →</span></div></div></div><div class="v354-jam-xy-drums">${xyDrums}</div></div>`;
}
const voiceOpts=Object.entries(SYNTH_VOICES).map(([id,v])=>`<option value="${esc(id)}" ${id===voiceId?'selected':''}>${esc(v.cat)} · ${esc(v.name)}</option>`).join('');
const kitOpts=Object.values(DRUM_KITS).map(k=>`<option value="${esc(k.id)}" ${k.id===kitId?'selected':''}>${k.icon} ${esc(k.name)}</option>`).join('');
const scaleOpts=Object.entries(SCALES).map(([id,s])=>`<option value="${esc(id)}" ${id===state.audio.scaleId?'selected':''}>🎼 ${esc(s.name)}</option>`).join('');
const chordLbl=_jamChordMode==='triad'?'🎹 Triad':(_jamChordMode==='seventh'?'🎹 7th':'🎹 1-Note');
const rollLbl=_jamRollRate?`🌀 Roll 1/${_jamRollRate}`:'🌀 Roll Off';
const velLbl=_jamVelMode==='dynamic'?'⚡ Vel Dyn':(_jamVelMode==='full'?'⚡ Vel 100%':'⚡ Vel Soft');
const tel=typeof getJamEngineTelemetry==='function'?getJamEngineTelemetry():{sr:'48kHz',latMs:6,running:true,voices:0,vuPct:0};
deck.innerHTML=`<div class="v354-jam-top" data-no-i18n="1">`
+`<div class="row" style="gap:6px;min-width:0;flex:1 1 auto">`
+`<strong style="font-size:12.8px;letter-spacing:.04em;color:#00f5c8;white-space:nowrap">🎹 JAM STUDIO PRO</strong>`
+`<span class="v355-tel-pill" title="Live Audio Level"><span id="jamTouchLed" class="v355-led"></span><span id="jamTelTxt">${tel.running?'LIVE SOUND':'READY'}</span><span class="v355-vu-mini"><span id="jamVuFill" class="v355-vu-fill" style="width:${tel.vuPct}%"></span></span></span>`
+`<button type="button" class="btn btn-sm" data-action="d5" title="Previous station or track" aria-label="Previous">⏮</button>`
+`<button type="button" class="btn btn-sm ${snap.live?'btn-primary':''}" id="jamPlayBtn" data-action="d6" title="Play or Pause backing audio" aria-label="Play or Pause">${snap.live?'⏸':'▶'}</button>`
+`<button type="button" class="btn btn-sm" data-action="d7" title="Next station or track" aria-label="Next">⏭</button>`
+`<span class="badge b-muted hide-xs" id="jamNowPlayingLbl" style="max-width:170px">${esc(snap.live?`● ${snap.shortTitle}`:snap.shortTitle)}</span>`
+`<span class="v354-jam-vel-hud"><span id="jamVelTxt">Touch Ready</span><span class="v354-jam-vel-bar"><span id="jamVelFill" class="v354-jam-vel-fill"></span></span></span>`
+`</div>`
+`<div class="row" style="gap:5px">`
+`<button type="button" class="btn btn-sm ${_jamPanel==='mixer'?'btn-primary':'btn-soft'}" data-action="d1085" data-a0="mixer" title="Studio Mixer: Synth Amp, Drums, Radio/Music &amp; Auto-Duck">🎚️ Mixer</button>`
+`<button type="button" class="btn btn-sm ${_jamPanel==='synth'?'btn-primary':''}" data-action="d1085" data-a0="synth" title="Analog Hardware Synth Controls (Filter, Q, Attack, Release, Drive)">🎛️ Synth Lab</button>`
+`<button type="button" class="btn btn-sm" data-action="d1073" title="Return to Detox Lounge visuals">🌌 Visuals</button>`
+`<button type="button" class="btn btn-sm btn-primary" data-action="d16" title="Exit Detox Lounge">← Exit</button>`
+`</div>`
+`</div>`
+`<div class="v354-jam-rack" data-no-i18n="1">`
+`<button type="button" class="btn btn-sm ${_jamLayout==='keys'?'btn-primary':''}" data-action="d1075" data-a0="keys">🎹 Pro Keys</button>`
+`<button type="button" class="btn btn-sm ${_jamLayout==='split'?'btn-primary':''}" data-action="d1075" data-a0="split">🎛️ Keys + MPC</button>`
+`<button type="button" class="btn btn-sm ${_jamLayout==='drums'?'btn-primary':''}" data-action="d1075" data-a0="drums">🥁 16 MPC</button>`
+`<button type="button" class="btn btn-sm ${_jamLayout==='synth'?'btn-primary':''}" data-action="d1075" data-a0="synth">💠 16 Pads</button>`
+`<button type="button" class="btn btn-sm ${_jamLayout==='xy'?'btn-primary':''}" data-action="d1075" data-a0="xy">🌊 XY Ribbon</button>`
+`<select class="v354-jam-sel" aria-label="Synth Instrument" data-on-change="d1076">${voiceOpts}</select>`
+`<select class="v354-jam-sel" aria-label="Drum Kit" data-on-change="d1077">${kitOpts}</select>`
+`<select class="v354-jam-sel" aria-label="Musical Scale" data-on-change="d1078">${scaleOpts}</select>`
+`<button type="button" class="btn btn-sm" data-action="d1079" data-a0="-1" title="Octave Down">Oct ${oct>=0?'+'+oct:oct} −</button>`
+`<button type="button" class="btn btn-sm" data-action="d1079" data-a0="1" title="Octave Up">+</button>`
+`<button type="button" class="btn btn-sm ${_jamSynthParams.sustain?'btn-primary':''}" data-action="d1089" title="Sustain Pedal (Spacebar) — hold played keys">🦶 Sustain ${_jamSynthParams.sustain?'ON':'OFF'}</button>`
+`<button type="button" class="btn btn-sm ${_jamChordMode!=='single'?'btn-soft':''}" data-action="d1080" title="Switch Single Note / Triad / 7th Chord">${chordLbl}</button>`
+`<button type="button" class="btn btn-sm ${_jamRollRate?'btn-soft':''}" data-action="d1081" title="Hold MPC pad for beat-synced Note Repeat / Roll">${rollLbl}</button>`
+`<button type="button" class="btn btn-sm" data-action="d1082" title="Velocity Curve: Dynamic Touch / Fixed 100% / Soft">${velLbl}</button>`
+`<label class="v354-jam-mix" title="Quick Synth Amplification Control"><span>⚡ Amp ${Math.round(_jamMixer.synthAmp*100)}%</span><input type="range" min="0" max="200" value="${Math.round(_jamMixer.synthAmp*100)}" data-on-input="d1084"></label>`
+`</div>`
+_buildJamDrawerHtml()
+`<div class="v354-jam-stage">${stageHtml}</div>`;
}
function toggleJamSustainPedal(){
setJamSustainPedal(!_jamSynthParams.sustain);
if(!_jamSynthParams.sustain)document.querySelectorAll('#loungeJamDeck .is-sustained').forEach(el=>el.classList.remove('is-sustained'));
renderLoungeJamDeck();
}
function toggleJamPanel(panel){
_jamPanel=(_jamPanel===panel||panel==='none')?'none':panel;
renderLoungeJamDeck();
}
function toggleLoungeJamMode(force){
const ov=document.getElementById('loungeOverlay');
const next=typeof force==='boolean'?force:!_loungeJamOpen;
_loungeJamOpen=next;
if(next){
warmJamAudioEngine(true);
loungeCleanHud=false;loungeDrawerOpen=false;
if(ov){ov.classList.remove('clean-hud');ov.classList.add('jam-mode');}
renderLoungeJamDeck();
_jamStartMeterLoop();
tactileTick('done');
showToast('🎹 Jam Studio Pro armed — zero-lag keys, MPC pads & 4-channel mixer ready');
}else{
_jamStopMeterLoop();
_jamClearAllActive();
warmJamAudioEngine(false);
if(ov)ov.classList.remove('jam-mode');
renderLoungeJamDeck();
renderLoungeHud();
tactileTick('tap');
}
const jb=document.getElementById('loungeJamBtn');
if(jb)jb.classList.toggle('btn-primary',_loungeJamOpen);
}
function openLoungeJamModeDirect(){
warmJamAudioEngine(true);
if(!loungeOpen)toggleLounge(true);
toggleLoungeJamMode(true);
}
function setLoungeJamLayout(lay){
_jamClearAllActive();
_jamLayout=['keys','split','drums','synth','xy'].includes(lay)?lay:'keys';
renderLoungeJamDeck();
}
function cycleLoungeJamChord(){
const order=['single','triad','seventh'];
_jamChordMode=order[(order.indexOf(_jamChordMode)+1)%order.length];
renderLoungeJamDeck();
}
function cycleLoungeJamRoll(){
const order=[0,8,16,32];
_jamRollRate=order[(order.indexOf(_jamRollRate)+1)%order.length];
renderLoungeJamDeck();
}
function cycleLoungeJamVelMode(){
const order=['dynamic','full','soft'];
_jamVelMode=order[(order.indexOf(_jamVelMode)+1)%order.length];
renderLoungeJamDeck();
}
function setJamMixerSlider(param,rawVal){
const n=Number(rawVal);if(!Number.isFinite(n))return;
if(param==='master'){setMasterVol(n/100);const el=document.getElementById('jamMixMasterLbl');if(el)el.textContent=Math.round(n)+'%';return;}
if(param==='synthAmp'){_jamMixer.synthAmp=Math.max(0,Math.min(2.0,n/100));const el=document.getElementById('jamMixSynthLbl');if(el)el.textContent=Math.round(n)+'%';}
else if(param==='synthDrive'){_jamMixer.synthDrive=Math.max(0,Math.min(1,n/100));['jamMixDriveLbl','jamLabDrvLbl'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=Math.round(n)+'%';});}
else if(param==='synthToneDb'){_jamMixer.synthToneDb=Math.max(-6,Math.min(9,n));const el=document.getElementById('jamMixToneLbl');if(el)el.textContent=(n>=0?'+':'')+n.toFixed(1)+'dB';}
else if(param==='drumAmp'){_jamMixer.drumAmp=Math.max(0,Math.min(2.0,n/100));const el=document.getElementById('jamMixDrumLbl');if(el)el.textContent=Math.round(n)+'%';}
else if(param==='backingAmp'){_jamMixer.backingAmp=Math.max(0,Math.min(1.5,n/100));const el=document.getElementById('jamMixBackLbl');if(el)el.textContent=Math.round(n)+'%';}
else if(param==='fxSend'){_jamMixer.fxSend=Math.max(0,Math.min(1,n/100));['jamMixFxLbl','jamLabFxLbl'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=Math.round(n)+'%';});}
syncJamMixerBuses();
}
function toggleJamMixerFlag(flag){
if(flag in _jamMixer){_jamMixer[flag]=!_jamMixer[flag];syncJamMixerBuses();renderLoungeJamDeck();}
}
function setJamSynthLabParam(param,rawVal){
const n=Number(rawVal);if(!Number.isFinite(n))return;
_jamSynthParams[param]=n;
const map={cutHz:['jamLabCutLbl',v=>Math.round(v)+'Hz'],resQ:['jamLabQLbl',v=>v.toFixed(1)],atkMs:['jamLabAtkLbl',v=>Math.round(v)+'ms'],relMs:['jamLabRelLbl',v=>Math.round(v)+'ms']};
const m=map[param];
if(m){const el=document.getElementById(m[0]);if(el)el.textContent=m[1](n);}
}
function resetJamMixerFlat(){
Object.assign(_jamMixer,{synthAmp:1.20,synthDrive:0.18,synthToneDb:1.5,synthMute:false,synthSolo:false,drumAmp:1.10,drumMute:false,drumSolo:false,backingAmp:0.85,backingMute:false,backingSolo:false,autoDuck:false,fxSend:0.28});
syncJamMixerBuses();renderLoungeJamDeck();showToast('🎚️ Studio Mixer reset to balanced play-along curve');
}
function toggleLounge(force){const ov=document.getElementById('loungeOverlay');loungeOpen=typeof force==='boolean'?force:!loungeOpen;ov.classList.toggle('open',loungeOpen);if(typeof mdLayerSync==='function')mdLayerSync('lounge',loungeOpen,'🛋️ Lounge','loungeOverlay',()=>toggleLounge(false));if(typeof _syncBodyModalLock==='function')_syncBodyModalLock();if(typeof syncOverlayInertState==='function')syncOverlayInertState();if(loungeOpen){loungeCleanHud=false;ov.classList.remove('clean-hud');_loungePreview.mode=null;_loungePreview.viz=null;_loungePreview.world=null;refreshLoungeMetrics();initLoungeEntities(_loungeW,_loungeH);resetModeEntities(state.audio.loungeMode,_loungeW,_loungeH);lastAutoCycleTs=performance.now();applyAwarenessAura();requestMainFrameWake();renderLoungeHud();syncLoungeZenAudioUi();}else{_exitLoungeFullscreenIfActive();loungeCleanHud=false;ov.classList.remove('clean-hud');_loungePreview.mode=null;_loungePreview.viz=null;_loungePreview.world=null;clearEchoTimers();releaseAllLoungeVoices(true);_loungeJamOpen=false;_jamStopMeterLoop();_jamClearAllActive();warmJamAudioEngine(false);ov.classList.remove('jam-mode');renderLoungeJamDeck();loungeDrawerOpen=false;applyAwarenessAura();}syncNowPlayingLite();}
function stepLoungeWorld(dir=1){_loungePreview.world=null;_lGlowSprite=null;const i=WORLDS.findIndex(w=>w.id===state.audio.worldId);state.audio.worldId=WORLDS[((i<0?0:i)+dir+WORLDS.length)%WORLDS.length].id;tactileTick('tap');saveState();renderLoungeHud();}
function stepLoungeViz(dir=1){_loungePreview.viz=null;const i=VIZ_MODES.findIndex(v=>v.id===state.audio.vizMode);state.audio.vizMode=VIZ_MODES[((i<0?0:i)+dir+VIZ_MODES.length)%VIZ_MODES.length].id;if(state.audio.vizMode==='waterfall')_wfCanvas=null;lastAutoCycleTs=performance.now();tactileTick('tap');saveState();renderLoungeHud();}
function cycleWorld(){stepLoungeWorld(1);}
function cycleViz(){stepLoungeViz(1);}
function stepActiveLoungeTab(dir=1){const tab=_loungeDrawerTab||'visual';if(tab==='visual')stepLoungeViz(dir);else if(tab==='world')stepLoungeWorld(dir);else stepLoungeMode(dir);}
function selectLoungeViz(id){if(!VIZ_MODES.some(v=>v.id===id))return;_loungePreview.viz=null;state.audio.vizMode=id;if(id==='waterfall')_wfCanvas=null;lastAutoCycleTs=performance.now();tactileTick('tap');saveState();renderLoungeHud();}
function selectLoungeWorld(id){if(!WORLDS.some(w=>w.id===id))return;_loungePreview.world=null;_lGlowSprite=null;state.audio.worldId=id;tactileTick('tap');saveState();renderLoungeHud();}
function toggleLoungeDrawer(force){loungeDrawerOpen=typeof force==='boolean'?force:!loungeDrawerOpen;if(!loungeDrawerOpen)clearLoungePreview();renderLoungeHud();}
let _loungePrevVol=0.72;
function syncLoungeZenAudioUi(){
if(typeof syncLoungeJamAudioUi==='function')syncLoungeJamAudioUi();
const pb=document.getElementById('loungeZenPlayBtn'),lbl=document.getElementById('loungeZenTrackLbl'),vb=document.getElementById('loungeZenVolBtn');
const snap=typeof getActiveAudioOutputSnapshot==='function'?getActiveAudioOutputSnapshot():{live:isAnyAudioLive(),shortTitle:'Audio Ready',title:'Audio Ready',outLabel:'Device Speaker',volPct:Math.round(_readAudioMasterVol()*100),tag:'READY',outIcon:'🔊',outShort:'Speaker'};
if(pb){pb.textContent=snap.live?'⏸':'▶';pb.classList.toggle('is-live',snap.live);pb.setAttribute('aria-label',snap.live?'Pause Audio':'Play Audio');}
if(lbl){
lbl.textContent=snap.live?`${snap.shortTitle} · ${snap.outShort}`:snap.shortTitle;
lbl.title=`${snap.title} · ${snap.outLabel} (${snap.volPct}%)`;
}
if(vb){
vb.textContent=snap.volPct<=0?'🔇':(snap.volPct+'%');
}
if(typeof syncAvLoungeAndTodayAudioUi==='function')syncAvLoungeAndTodayAudioUi();
}
function loungeStepVol(delta){
const cur=_readAudioMasterVol();
const next=Math.max(0,Math.min(1,Math.round((cur+delta)*20)/20));
if(next>0)_loungePrevVol=next;
setMasterVol(next);
tactileTick('tap');
syncLoungeZenAudioUi();
}
function loungeToggleMute(){
const cur=_readAudioMasterVol();
if(cur>0.01){_loungePrevVol=cur;setMasterVol(0);}
else{setMasterVol(_loungePrevVol>0.05?_loungePrevVol:0.72);}
tactileTick('tap');
syncLoungeZenAudioUi();
}
document.addEventListener('fullscreenchange',()=>{if(loungeOpen)setTimeout(()=>refreshLoungeMetrics(),60);});
function toggleLoungeCleanHud(force){
loungeCleanHud=typeof force==='boolean'?force:!loungeCleanHud;
const ov=document.getElementById('loungeOverlay');
if(ov)ov.classList.toggle('clean-hud',loungeCleanHud);if(typeof scheduleMultilayerBarLayout==='function')scheduleMultilayerBarLayout();
if(loungeCleanHud){
clearLoungePreview();loungeDrawerOpen=false;
if(ov){
try{
if(ov.requestFullscreen&&!document.fullscreenElement)ov.requestFullscreen().catch(()=>{});
else if(ov.webkitRequestFullscreen&&!document.webkitFullscreenElement)ov.webkitRequestFullscreen();
}catch(e){}
}
}else{
_exitLoungeFullscreenIfActive();
}
syncLoungeZenAudioUi();
setTimeout(()=>{if(loungeOpen)refreshLoungeMetrics();},80);
}
function toggleLoungeAutoCycle(){const opt=getLoungeOptics();opt.autoCycle=!opt.autoCycle;lastAutoCycleTs=performance.now();saveState();renderLoungeHud();showToast(opt.autoCycle?'🎲 Auto-Switch ON — smoothly changing scenes':'Auto-Switch OFF');}
function setLoungeOpticParam(key,val){const opt=getLoungeOptics();opt[key]=Number(val);saveState();const el=document.getElementById('loLbl_'+key);if(el)el.textContent=Math.round(opt[key]*100)+'%';}
let _loungeCustomOpen=false,_loungeDrawerTab='visual';
function launchLoungePreset(qsId){const q=LOUNGE_QUICK_STARTS.find(x=>x.id===qsId);if(q){state.audio.loungeMode=q.mode;state.audio.vizMode=q.viz;state.audio.worldId=q.world;saveState();}tactileTick('nav');toggleLounge(true);}
function setLoungeMode(id){if(!LOUNGE_AV_GAMES.some(m=>m.id===id))return;_loungePreview.mode=null;state.audio.loungeMode=id;resetModeEntities(id,_loungeW,_loungeH);tactileTick('tap');saveState();renderLoungeHud();}
function stepLoungeMode(dir){const i=LOUNGE_AV_GAMES.findIndex(m=>m.id===state.audio.loungeMode);const next=LOUNGE_AV_GAMES[((i<0?0:i)+dir+LOUNGE_AV_GAMES.length)%LOUNGE_AV_GAMES.length];setLoungeMode(next.id);}
function setLoungeDrawerTab(tab){clearLoungePreview();_loungeDrawerTab=tab;tactileTick('tap');renderLoungeHud();}
function renderLoungeHud(){
const w=getWorld(),v=VIZ_MODES.find(x=>x.id===getEffectiveLoungeViz())||VIZ_MODES[0],opt=getLoungeOptics();
const curMode=LOUNGE_AV_GAMES.find(m=>m.id===getEffectiveLoungeMode())||LOUNGE_AV_GAMES[0];
syncLoungePreviewBadge();
const sc=document.getElementById('loungeScore');if(sc){sc.style.display=curMode.scored?'inline-flex':'none';sc.textContent=lStreak>=3?`Flow ${lScore} · 🔥${lStreak}`:`Flow ${lScore}`;}const mp=document.getElementById('loungeMultPill');if(mp){const mVal=getV30ComboMult();mp.style.display=curMode.scored?'inline-flex':'none';mp.textContent=`×${mVal}`;}const tb=document.getElementById('loungeTierBtn');if(tb){const tc=V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow;tb.textContent=`${tc.icon} ${tc.label}`;tb.className='btn btn-sm '+(_v30LoungeTier==='hyper'?'btn-soft':'');}
const clb=document.getElementById('loungeClarityBtn');if(clb){clb.textContent=_loungeHighClarity?'🔲 Clarity ON':'🔲 Clarity';clb.className='btn btn-sm '+(_loungeHighClarity?'btn-soft':'');}
const pb=document.getElementById('loungePlayBtn');if(pb)pb.textContent=isAnyAudioLive()?'⏸ Pause':'▶ Audio';if(typeof syncLoungeZenAudioUi==='function')syncLoungeZenAudioUi();
if(typeof syncQuietNightUi==='function')syncQuietNightUi();const sgb=document.getElementById('loungeSafeGlowBtn');if(sgb){const sgOn=ensureNeuroState().safeGlow!==false||!!ensureNeuroState().sensoryShield||isLiteMode()||isQuietNightMode();sgb.textContent=sgOn?'🛡️ Safe Glow':'⚡ Full Optics';sgb.className='btn btn-sm '+(sgOn?'btn-soft':'');}
const db=document.getElementById('loungeDrawerBtn');if(db){db.classList.toggle('btn-primary',loungeDrawerOpen);db.textContent=loungeDrawerOpen?'✕ Hide Shelf':'🎛️ Browse';}
const ms=document.getElementById('loungeModeStrip');
if(ms){
setTranslatedHtml(ms,`<div class="lounge-dock-side"><button type="button" class="btn btn-icon" data-action="d566" title="Previous mode" aria-label="Previous mode">◀</button><button type="button" class="btn btn-sm hide-xs" data-action="d567" title="Next visual">📊</button></div><div class="lounge-dock-guide" role="button" tabindex="0" aria-label="Browse modes, visuals and worlds" style="cursor:pointer" data-action="d14"><div class="lounge-dock-name">${curMode.icon} ${esc(curMode.name)}</div><div class="lounge-dock-hint">${esc(curMode.hint||'Relax and enjoy the scene')}</div></div><div class="lounge-dock-side"><button type="button" class="btn btn-sm hide-xs" data-action="d568" title="Next colour world">🌍</button><button type="button" class="btn btn-icon" data-action="d569" title="Next mode" aria-label="Next mode">▶</button></div>`);
}
const dr=document.getElementById('loungeOpticsDrawer');
if(dr){
dr.classList.toggle('open',loungeDrawerOpen);
if(loungeDrawerOpen){
const tab=_loungeDrawerTab||'visual';
const vizCatCol={analyser:'#38bdf8',photon:'#facc15',visual:'#c084fc'};
let filterStrip='',filmHtml='';
if(tab==='visual'){
const visList=VIZ_MODES.filter(x=>_loungeVizCat==='all'||x.cat===_loungeVizCat);
filterStrip=`<div class="row" style="gap:4px">${[['all','All (20)'],['analyser','📊 Music (6)'],['photon','✨ Light (7)'],['visual','🌌 Scenes (7)']].map(([k,l])=>`<button type="button" class="btn btn-sm ${_loungeVizCat===k?'btn-soft':''}" style="min-height:24px;padding:1px 7px;font-size:10.5px" data-action="d570" data-a0="${esc(k)}">${l}</button>`).join('')}<span style="font-size:10.5px;opacity:.68;margin-left:auto">Hover or tap to preview live</span></div>`;
filmHtml=`<div class="lounge-filmstrip" role="listbox" aria-label="Live visual effects">${visList.map(x=>`<button type="button" class="lounge-peek-chip ${state.audio.vizMode===x.id?'active':''}" style="border-left:3px solid ${vizCatCol[x.cat]||'#2dd4bf'}" data-on-mouseenter="d571" data-me0="${esc(x.id)}" data-on-focus="d571" data-fo0="${esc(x.id)}" data-action="d572" data-a0="${esc(x.id)}">${x.icon} ${esc(x.name)}</button>`).join('')}</div>`;
}else if(tab==='world'){
filterStrip=`<div class="between" style="gap:6px"><span style="font-size:10.6px;opacity:.72">Hover or tap any palette to preview live on canvas</span><div class="row" style="gap:4px"><button type="button" class="btn btn-sm ${opt.autoCycle?'btn-primary':''}" style="min-height:24px;padding:1px 8px;font-size:10.5px" id="loungeAutoBtn" data-action="d573">${opt.autoCycle?'🎲 Auto ON':'🎲 Auto-Switch'}</button><button type="button" class="btn btn-sm ${_loungeSlidersOpen?'btn-soft':''}" style="min-height:24px;padding:1px 8px;font-size:10.5px" data-action="d574">⚙️ Glow/Trails</button></div></div>`;
filmHtml=`<div class="lounge-filmstrip" role="listbox" aria-label="Live ambient worlds">${WORLDS.map(x=>{const bg=x.rainbow?'conic-gradient(#38bdf8,#f472b6,#facc15,#34d399,#38bdf8)':`linear-gradient(135deg,rgb(${x.rgb.join(',')}),rgb(${(x.rgb2||x.rgb).join(',')}))`;return `<button type="button" class="lounge-peek-chip ${state.audio.worldId===x.id?'active':''}" data-on-mouseenter="d575" data-me0="${esc(x.id)}" data-on-focus="d575" data-fo0="${esc(x.id)}" data-action="d576" data-a0="${esc(x.id)}"><span class="lounge-world-dot" style="background:${bg}"></span>${x.icon} ${esc(x.name)}</button>`;}).join('')}</div>`
+(_loungeSlidersOpen?`<div class="grid-3" style="gap:8px;padding-top:4px;border-top:1px solid rgba(255,255,255,.12)"><div><div class="between" style="font-size:10.5px"><span>✨ Glow</span><span class="mono" id="loLbl_bloom">${Math.round((opt.bloom??0.85)*100)}%</span></div><input type="range" min="0" max="1.5" step="0.05" value="${opt.bloom??0.85}" data-on-input="d577"></div><div><div class="between" style="font-size:10.5px"><span>🌊 Trails</span><span class="mono" id="loLbl_trails">${Math.round((opt.trails??0.24)*100)}%</span></div><input type="range" min="0.05" max="0.85" step="0.05" value="${opt.trails??0.24}" data-on-input="d578"></div><div><div class="between" style="font-size:10.5px"><span>⚡ Sensitivity</span><span class="mono" id="loLbl_gain">${Math.round((opt.gain??1.25)*100)}%</span></div><input type="range" min="0.5" max="2.5" step="0.05" value="${opt.gain??1.25}" data-on-input="d579"></div></div>`:'');
}else{
const filteredActs=LOUNGE_AV_GAMES.filter(m=>_loungeActCat==='all'||m.cat===_loungeActCat);
filterStrip=`<div class="row" style="gap:4px">${[['all',`All (${LOUNGE_AV_GAMES.length})`],['arcade','🕹️ Arcade (8)'],['motor','⚡ Motor'],['focus','🧠 Focus'],['calm','🌊 Calm'],['senses','🎨 Senses']].map(([k,l])=>`<button type="button" class="btn btn-sm ${_loungeActCat===k?'btn-soft':''}" style="min-height:24px;padding:1px 7px;font-size:10.5px" data-action="d580" data-a0="${esc(k)}">${l}</button>`).join('')}<span style="margin-left:auto" class="row"><button type="button" class="btn btn-sm ${_loungeOctaveMapMode==='full'?'btn-soft':''}" style="min-height:24px;padding:1px 7px;font-size:10.4px" data-action="d581">🎹 ${_loungeOctaveMapMode==='full'?'13-Note':'Scale'}</button>${state.audio.loungeMode==='prism_paint'?`<button type="button" class="btn btn-sm btn-soft" style="min-height:24px;padding:1px 7px;font-size:10.4px" data-action="d582">💎 ${_loungeBrushSym}×</button>`:''}</span></div>`;
filmHtml=`<div class="lounge-filmstrip" role="listbox" aria-label="Live play modes">${filteredActs.map(m=>`<button type="button" class="lounge-peek-card ${state.audio.loungeMode===m.id?'active':''}" style="border-left:3px solid ${m.accent||'#2dd4bf'}" data-on-mouseenter="d583" data-me0="${esc(m.id)}" data-on-focus="d583" data-fo0="${esc(m.id)}" data-action="d584" data-a0="${esc(m.id)}"><b style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.icon} ${esc(m.name)}</b><span class="lounge-region-tag" style="max-width:100%;overflow:hidden;text-overflow:ellipsis">🧠 ${esc(m.region||'Whole Brain')}</span><span style="font-size:10px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.feel||'')}</span></button>`).join('')}</div>`;
}
setTranslatedHtml(dr,`<div class="lounge-peek-head"><div class="row" style="gap:4px"><button type="button" class="btn btn-sm ${tab==='visual'?'btn-primary':''}" style="min-height:26px;padding:2px 9px;font-size:11.2px" data-action="d585">📊 Visuals (${VIZ_MODES.length})</button><button type="button" class="btn btn-sm ${tab==='world'?'btn-primary':''}" style="min-height:26px;padding:2px 9px;font-size:11.2px" data-action="d586">🌍 Worlds (${WORLDS.length})</button><button type="button" class="btn btn-sm ${tab==='activity'?'btn-primary':''}" style="min-height:26px;padding:2px 9px;font-size:11.2px" data-action="d587">🧠 Modes (${LOUNGE_AV_GAMES.length})</button></div><div class="row" style="gap:4px"><button type="button" class="btn btn-sm" style="min-height:26px;padding:2px 8px" data-action="d588" title="Previous (←)">◀</button><button type="button" class="btn btn-sm" style="min-height:26px;padding:2px 8px" data-action="d589" title="Next (→)">▶</button><button type="button" class="btn btn-sm" style="min-height:26px;padding:2px 8px" data-action="d590" title="Close shelf">✕</button></div></div>${filterStrip}${filmHtml}`);
const actEl=dr.querySelector('.lounge-filmstrip .active');
if(actEl&&typeof actEl.scrollIntoView==='function'){try{actEl.scrollIntoView({block:'nearest',inline:'center',behavior:'auto'});}catch(e){}}
}
}
}
const lCv=document.getElementById('loungeCanvas');
function _loungeXY(e){const r=_loungeRect;return r?{x:e.clientX-r.left,y:e.clientY-r.top}:{x:e.clientX,y:e.clientY};}
lCv.addEventListener('pointerdown',e=>{
if(!loungeOpen)return;
try{lCv.setPointerCapture(e.pointerId);}catch(err){}
const{x,y}=_loungeXY(e);
lPtrDown=true;lPtrX=x;lPtrY=y;
const mode=state.audio.loungeMode;
const noteInfo=mapLoungeCoordsToPitch(x,y,_loungeW,_loungeH);
const ptrRec={id:e.pointerId,x,y,px:x,py:y,downTs:performance.now(),held:false,noteInfo,voice:null,holdTimer:null};
ptrRec.voice=startLoungeHoldVoice(ptrRec,noteInfo);
ptrRec.holdTimer=setTimeout(()=>{
if(_loungePtrs.has(e.pointerId)){
ptrRec.held=true;
tactileTick('resonance');
lRipples.push({x:ptrRec.x,y:ptrRec.y,r:10,maxR:140,a:0.82});
updateLoungeNoteHud();
}
},180);
_loungePtrs.set(e.pointerId,ptrRec);
updateLoungeNoteHud();
if(mode==='orbs'){
for(let i=lOrbs.length-1;i>=0;i--){
const o=lOrbs[i];
if(Math.hypot(x-o.x,y-o.y)<=o.r+24){
tactileTick(o.gold?'milestone':'done');
const pts=o.gold?25:10;
lStreak++;lScore+=pts;
playLoungeFxTone(o.gold?'orb_gold':'echo',o.freq||440,(o.x/Math.max(1,_loungeW))*1.4-0.7);
spawnPhotonBurst(o.x,o.y,o.gold?26:16,o.gold?1.45:1.15);
spawnLoungeShards(o.x,o.y,o.hex||'#fde047',o.gold?14:8);
lRipples.push({x:o.x,y:o.y,r:o.r*0.5,maxR:o.gold?220:165,a:0.95,hex:o.hex});
spawnLoungePopup(o.x,o.y-o.r,o.gold?`★ +${pts} GOLD`:`+${pts} · ${o.lbl||''}`,o.hex||'#fde047');
lOrbs.splice(i,1);renderLoungeHud();return;
}
}
}else if(mode==='bubbles'){
for(let i=lBubbles.length-1;i>=0;i--){
const b=lBubbles[i];
if(Math.hypot(x-b.x,y-b.y)<=b.r+20){
tactileTick('tap');
lStreak++;let pts=8;
playLoungeFxTone('bubble',b.freq||520,(b.x/Math.max(1,_loungeW))*1.4-0.7);
spawnLoungeShards(b.x,b.y,b.hex||'#67e8f9',7);
lRipples.push({x:b.x,y:b.y,r:b.r*0.7,maxR:140,a:0.9,hex:b.hex||'#67e8f9'});
const bx=b.x,by=b.y;
lBubbles.splice(i,1);
for(let j=lBubbles.length-1;j>=0;j--){
const nb=lBubbles[j],dd=Math.hypot(nb.x-bx,nb.y-by);
if(dd<115){
pts+=6;
spawnLoungeShards(nb.x,nb.y,nb.hex||'#a5f3fc',5);
lRipples.push({x:nb.x,y:nb.y,r:nb.r*0.5,maxR:105,a:0.75,hex:nb.hex});
lBubbles.splice(j,1);
}else if(dd<210){
nb.vx=(nb.vx||0)+((nb.x-bx)/Math.max(1,dd))*65;
}
}
lScore+=pts;
spawnLoungePopup(bx,by-18,pts>8?`🫧 CHAIN +${pts}`:`+${pts}`,'#67e8f9');
renderLoungeHud();return;
}
}
}else if(mode==='chroma_stroop'){
for(let i=lChroma.length-1;i>=0;i--){
const c=lChroma[i];
if(Math.hypot(x-c.x,y-c.y)<=c.r+22){
const match=(c.shape===_lChromaRule.shape&&c.colorKey===_lChromaRule.colorKey);
if(match){
lStreak++;const pts=15+Math.min(35,lStreak*5);lScore+=pts;
tactileTick('milestone');
playLoungeFxTone('orb_gold',523.25+Math.min(240,lStreak*20),0);
spawnLoungeShards(c.x,c.y,c.hex,12);
lRipples.push({x:c.x,y:c.y,r:10,maxR:185,a:0.95,hex:c.hex});
spawnLoungePopup(c.x,c.y-24,`✓ MATCH +${pts}`,c.hex);
lChroma.splice(i,1);
if(lStreak%3===0)rollChromaRule();
}else{
lStreak=0;tactileTick('warn');playLoungeFxTone('wrong',150,0);
lRipples.push({x:c.x,y:c.y,r:10,maxR:120,a:0.85,hex:'#fb7185'});
spawnLoungePopup(c.x,c.y-24,'✕ WRONG RULE','#fb7185');
lChroma.splice(i,1);
}
renderLoungeHud();return;
}
}
}else if(mode==='memory_echo'){
const rad=Math.min(_loungeW,_loungeH)*0.27,cx0=_loungeW*0.5,cy0=_loungeH*0.5;
if(_lEcho.phase==='input'){
for(let idx=0;idx<6;idx++){
const a=(idx/6)*Math.PI*2-Math.PI/2;
const nx=cx0+Math.cos(a)*rad,ny=cy0+Math.sin(a)*rad;
if(Math.hypot(x-nx,y-ny)<=44){
_lEcho.litIdx=idx;_lEcho.litUntil=performance.now()+260;
if(idx===_lEcho.seq[_lEcho.step]){
playLoungeFxTone('echo',ECHO_NODES_SPEC[idx].freq,0);
spawnLoungeShards(nx,ny,ECHO_NODES_SPEC[idx].hex,10);
lRipples.push({x:nx,y:ny,r:12,maxR:140,a:0.9,hex:ECHO_NODES_SPEC[idx].hex});
_lEcho.step++;lScore+=12;
if(_lEcho.step>=_lEcho.seq.length){
lStreak++;_lEcho.round++;lScore+=25;
tactileTick('milestone');
spawnLoungePopup(cx0,cy0-16,`🔷 ROUND ${_lEcho.round}! +25`,'#a78bfa');
_lEcho.phase='wait';
const tid=setTimeout(()=>startEchoRound(false),760);
_lEcho.timerIds.push(tid);
}else{
tactileTick('tap');
}
}else{
lStreak=0;tactileTick('warn');playLoungeFxTone('wrong',140,0);
spawnLoungePopup(cx0,cy0-16,'↺ RETRYING SEQUENCE','#fb7185');
_lEcho.phase='wait';
const tid=setTimeout(()=>startEchoRound(true),820);
_lEcho.timerIds.push(tid);
}
renderLoungeHud();return;
}
}
}
}else if(mode==='spatial_weave'){
for(const nd of _lWeave.nodes){
if(!nd.hit&&Math.hypot(x-nd.x,y-nd.y)<=34){
if(nd.num===_lWeave.nextNum){
nd.hit=true;
if(_lWeave.nextNum>1){
const prev=_lWeave.nodes.find(p=>p.num===_lWeave.nextNum-1);
if(prev)_lWeave.completedLines.push({x1:prev.x,y1:prev.y,x2:nd.x,y2:nd.y,hex:nd.hex});
}
playLoungeFxTone('prism',nd.freq,0);
spawnLoungeShards(nd.x,nd.y,nd.hex,10);
lRipples.push({x:nd.x,y:nd.y,r:10,maxR:140,a:0.9,hex:nd.hex});
_lWeave.nextNum++;lScore+=15;tactileTick('done');
if(_lWeave.nextNum>_lWeave.nodes.length){
lStreak++;lScore+=40;_lWeave.flash=1.0;
playLoungeFxTone('orb_gold',523.25,0);
spawnLoungePopup(_loungeW*0.5,_loungeH*0.5,'🕸️ CONSTELLATION LOCKED +40','#60a5fa');
setTimeout(()=>{if(loungeOpen&&state.audio.loungeMode==='spatial_weave')spawnConstellationPuzzle(_loungeW,_loungeH);},750);
}
renderLoungeHud();return;
}else{
tactileTick('warn');playLoungeFxTone('wrong',170,0);
spawnLoungePopup(nd.x,nd.y-24,`Tap #${_lWeave.nextNum} next`,'#fbbf24');
return;
}
}
}
}else if(mode==='beat_rings'){
for(let i=lBeatRings.length-1;i>=0;i--){
const br=lBeatRings[i];
if(Math.hypot(x-br.x,y-br.y)<=br.targetR+34){
const err=Math.abs(br.curR-br.targetR);
if(err<=14){
lStreak++;lScore+=25;tactileTick('milestone');
playDrumHit('kick','tr909',0.65);playLoungeFxTone('orb_gold',br.freq,0);
spawnLoungeShards(br.x,br.y,'#fde047',14);
lRipples.push({x:br.x,y:br.y,r:br.targetR,maxR:210,a:0.95,hex:'#fde047'});
spawnLoungePopup(br.x,br.y-br.targetR,'★ PERFECT +25','#fde047');
}else if(err<=32){
lStreak++;lScore+=12;tactileTick('done');
playDrumHit('rim','tr808',0.6);playLoungeFxTone('echo',br.freq,0);
lRipples.push({x:br.x,y:br.y,r:br.targetR,maxR:155,a:0.85,hex:'#34d399'});
spawnLoungePopup(br.x,br.y-br.targetR,'GOOD +12','#34d399');
}else{
lStreak=0;tactileTick('tap');playLoungeFxTone('wrong',175,0);
spawnLoungePopup(br.x,br.y-br.targetR,'EARLY','#fb923c');
}
lBeatRings.splice(i,1);renderLoungeHud();return;
}
}
}else if(mode==='bilateral'){
const padX=Math.max(64,_loungeW*0.14),cy0=_loungeH*0.5;
const hitL=Math.hypot(x-padX,y-cy0)<=54,hitR=Math.hypot(x-(_loungeW-padX),y-cy0)<=54;
if(hitL||hitR){
const nearBall=(hitL&&_lBilateral.x<0.22)||(hitR&&_lBilateral.x>0.78);
const pan=hitL?-0.85:0.85;
playLoungeFxTone('bilateral',hitL?329.63:392.0,pan);
lRipples.push({x:hitL?padX:(_loungeW-padX),y:cy0,r:16,maxR:175,a:0.92,hex:'#34d399'});
if(nearBall){
lStreak++;lScore+=15;tactileTick('done');
spawnLoungePopup(hitL?padX:(_loungeW-padX),cy0-44,'↔️ SYNC +15','#34d399');
renderLoungeHud();
}
return;
}
}else if(mode==='photons'){
for(let i=lPrisms.length-1;i>=0;i--){
const pr=lPrisms[i];
if(Math.hypot(x-pr.x,y-pr.y)<=pr.r+24){
lStreak++;lScore+=15;tactileTick('milestone');
playLoungeFxTone('prism',pr.freq||523.25,0);
spawnPhotonBurst(pr.x,pr.y,26,1.4);
spawnLoungeShards(pr.x,pr.y,pr.hex,16);
lRipples.push({x:pr.x,y:pr.y,r:12,maxR:200,a:0.95,hex:pr.hex});
spawnLoungePopup(pr.x,pr.y-22,`⚡ SHATTER +15`,pr.hex);
lPrisms.splice(i,1);renderLoungeHud();return;
}
}
tactileTick('done');spawnPhotonBurst(x,y,22,1.25);spawnLoungeShards(x,y,'#facc15',10);lScore+=5;renderLoungeHud();
}else if(mode==='zen_breakout'){
_lBreak.px=Math.max(_lBreak.pw*0.5+12,Math.min(_loungeW-_lBreak.pw*0.5-12,x));
}else if(mode==='comet_dodge'){
_lComet.x=Math.max(24,Math.min(_loungeW-24,x));
}else if(mode==='harmonic_catcher'){
_lCatch.x=Math.max(_lCatch.w*0.5+12,Math.min(_loungeW-_lCatch.w*0.5-12,x));
}else if(mode==='pulse_lanes'){
const padX=Math.max(24,_loungeW*0.14),lw=(_loungeW-padX*2)/4;
const lane=Math.max(0,Math.min(3,Math.floor((x-padX)/Math.max(1,lw))));
const strikeY=_loungeH-118;
_lLanes.flash[lane]=1.0;
const lanePal=['#00f5c8','#38b6ff','#e879f9','#ffc53d'];
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
let hitIdx=-1,bestDist=999;
for(let i=0;i<_lLanes.notes.length;i++){
const n=_lLanes.notes[i];
if(n.lane!==lane)continue;
const d=Math.abs(n.y-strikeY);
if(d<bestDist&&d<72){bestDist=d;hitIdx=i;}
}
if(hitIdx>=0){
const n=_lLanes.notes[hitIdx];
_lLanes.notes.splice(hitIdx,1);
const isPerf=bestDist<28;
lStreak++;
const pts=awardV30LoungeScore(isPerf?24:14,'pulse_lanes');
tactileTick(isPerf?'milestone':'done');
playLoungeFxTone(isPerf?'orb_gold':'echo',scObj.notes[(lane*2)%scObj.notes.length]||440,(lane-1.5)*0.45);
spawnLoungeShards(padX+(lane+0.5)*lw,strikeY,lanePal[lane],isPerf?14:8);
lRipples.push({x:padX+(lane+0.5)*lw,y:strikeY,r:10,maxR:isPerf?180:120,a:0.92,hex:lanePal[lane]});
spawnLoungePopup(padX+(lane+0.5)*lw,strikeY-28,isPerf?`★ PERFECT +${pts}`:`✓ GREAT +${pts}`,lanePal[lane]);
renderLoungeHud();return;
}else{
lStreak=0;playLoungeFxTone('bubble',196,0);renderLoungeHud();return;
}
}else if(mode==='chain_nova'){
if(_lNova.waveReady){
_lNova.waveReady=false;_lNova.chainCount=0;
_lNova.waves.push({x,y,r:14,maxR:Math.min(130,Math.max(88,_loungeW*0.14)),life:1.4,hex:'#00f5c8'});
tactileTick('milestone');
playLoungeFxTone('prism',329.63,(x/Math.max(1,_loungeW))*1.2-0.6);
spawnPhotonBurst(x,y,18,1.2);
}
return;
}else if(mode==='laser_mirror'){
for(const m of _lLaser.mirrors){
if(Math.hypot(x-m.x,y-m.y)<=46){
m.ang=(m.ang+22.5)%180;
tactileTick('tap');
playLoungeFxTone('echo',392+m.ang*1.5,0);
lRipples.push({x:m.x,y:m.y,r:10,maxR:100,a:0.85,hex:'#22d3ee'});
return;
}
}
}else if(mode==='orbit_slingshot'){
const o=_lVault.orb,rObj=_lVault.rings[o.ringIdx];
if(!o.flying&&rObj){
const nx=Math.cos(o.ang),ny=Math.sin(o.ang);
const spd=540*(V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow).spd;
o.flying=true;o.vx=nx*spd;o.vy=ny*spd;
tactileTick('tap');playLoungeFxTone('echo',440,0);
}
return;
}else if(mode==='grid_pulse'){
for(let i=0;i<_lHex.cells.length;i++){
const c=_lHex.cells[i];
if(Math.hypot(x-c.x,y-c.y)<=c.r+12){
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
if(i===_lHex.activeIdx){
lStreak++;_lHex.hits++;
const spdBonus=Math.round((_lHex.timer/Math.max(0.2,_lHex.maxT))*14);
const pts=awardV30LoungeScore(16+spdBonus,'grid_pulse');
tactileTick('milestone');
playLoungeFxTone('orb_gold',scObj.notes[c.noteIdx%scObj.notes.length]||523,0);
spawnLoungeShards(c.x,c.y,c.hex,12);
lRipples.push({x:c.x,y:c.y,r:12,maxR:160,a:0.9,hex:c.hex});
spawnLoungePopup(c.x,c.y-24,`⚡ +${pts}`,c.hex);
const tierSpd=(V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow).spd;
_lHex.maxT=Math.max(0.62,(1.65-Math.min(0.75,_lHex.hits*0.035))/tierSpd);
_lHex.timer=_lHex.maxT;
let nxt=Math.floor(Math.random()*_lHex.cells.length);
if(nxt===i)nxt=(i+1)%_lHex.cells.length;
_lHex.activeIdx=nxt;
renderLoungeHud();return;
}else{
lStreak=0;spawnLoungePopup(c.x,c.y-20,'MISS','#ff4d7d');renderLoungeHud();return;
}
}
}
}else{
spawnPhotonBurst(x,y,10,0.85);
}
if(mode==='prism_paint'){
lRibbons.push({x,y,life:1.0,frac:noteInfo.frac,cut:true});
}
lRipples.push({x,y,r:8,maxR:155,a:0.85});
},{passive:true});
lCv.addEventListener('pointermove',e=>{
if(!loungeOpen)return;
const pt=_loungePtrs.get(e.pointerId);
const events=(typeof e.getCoalescedEvents==='function')?e.getCoalescedEvents():[e];
const samples=events&&events.length?events:[e];
const mode=state.audio.loungeMode;
for(let k=0;k<samples.length;k++){
const{x,y}=_loungeXY(samples[k]);
lPtrX=x;lPtrY=y;
if(!pt)continue;
pt.px=pt.x;pt.py=pt.y;pt.x=x;pt.y=y;
if(mode==='prism_paint'){
lRibbons.push({x,y,life:1.0,frac:x/Math.max(1,_loungeW),cut:false});
if(lRibbons.length>220)lRibbons.shift();
}
}
if(pt){
const nextInfo=mapLoungeCoordsToPitch(pt.x,pt.y,_loungeW,_loungeH);
if(nextInfo.key!==pt.noteInfo.key){
pt.noteInfo=nextInfo;
glideLoungeHoldVoice(pt.voice,nextInfo);
lRipples.push({x:pt.x,y:pt.y,r:6,maxR:95,a:0.62});
updateLoungeNoteHud();
}
if(mode==='spatial_weave'){
for(const nd of _lWeave.nodes){
if(!nd.hit&&nd.num===_lWeave.nextNum&&Math.hypot(pt.x-nd.x,pt.y-nd.y)<=32){
nd.hit=true;
if(_lWeave.nextNum>1){const prev=_lWeave.nodes.find(p=>p.num===_lWeave.nextNum-1);if(prev)_lWeave.completedLines.push({x1:prev.x,y1:prev.y,x2:nd.x,y2:nd.y,hex:nd.hex});}
playLoungeFxTone('prism',nd.freq,0);spawnLoungeShards(nd.x,nd.y,nd.hex,10);_lWeave.nextNum++;lScore+=15;tactileTick('done');
if(_lWeave.nextNum>_lWeave.nodes.length){lStreak++;lScore+=40;_lWeave.flash=1.0;playLoungeFxTone('orb_gold',523.25,0);spawnLoungePopup(_loungeW*0.5,_loungeH*0.5,'🕸️ CONSTELLATION LOCKED +40','#60a5fa');setTimeout(()=>{if(loungeOpen&&state.audio.loungeMode==='spatial_weave')spawnConstellationPuzzle(_loungeW,_loungeH);},750);}
renderLoungeHud();break;
}
}
}else if(mode==='photons'){
for(let i=lPrisms.length-1;i>=0;i--){
const pr=lPrisms[i];
if(Math.hypot(pt.x-pr.x,pt.y-pr.y)<=pr.r+18){
lStreak++;lScore+=15;tactileTick('done');playLoungeFxTone('prism',pr.freq||523.25,0);spawnLoungeShards(pr.x,pr.y,pr.hex,12);lRipples.push({x:pr.x,y:pr.y,r:10,maxR:175,a:0.9,hex:pr.hex});spawnLoungePopup(pr.x,pr.y-20,'⚡ +15',pr.hex);lPrisms.splice(i,1);renderLoungeHud();break;
}
}
if(Math.random()<0.35)spawnPhotonBurst(pt.x,pt.y,3,0.72);
}else if(mode==='zen_breakout'){_lBreak.px=Math.max(_lBreak.pw*0.5+12,Math.min(_loungeW-_lBreak.pw*0.5-12,pt.x));}else if(mode==='comet_dodge'){_lComet.x=Math.max(24,Math.min(_loungeW-24,pt.x));_lComet.y=Math.max(_loungeH*0.28,Math.min(_loungeH-76,pt.y));}else if(mode==='harmonic_catcher'){_lCatch.x=Math.max(_lCatch.w*0.5+12,Math.min(_loungeW-_lCatch.w*0.5-12,pt.x));}else if(mode==='ripple'&&Math.random()<0.22){lRipples.push({x:pt.x,y:pt.y,r:5,maxR:115,a:0.65,hex:'#22d3ee'});}
}
},{passive:true});
function _endLoungePtr(e){
const pt=_loungePtrs.get(e.pointerId);
if(pt){
if(pt.holdTimer){clearTimeout(pt.holdTimer);pt.holdTimer=null;}
if(pt.voice)releaseLoungeHoldVoice(pt.voice,false);
_loungePtrs.delete(e.pointerId);
}
lPtrDown=_loungePtrs.size>0;
updateLoungeNoteHud();
}
lCv.addEventListener('pointerup',_endLoungePtr,{passive:true});
lCv.addEventListener('pointercancel',_endLoungePtr,{passive:true});
window.addEventListener('blur',()=>{if(loungeOpen)releaseAllLoungeVoices(true);});const _logBandIdxCache=new Map();
let _specSilentFrames=0,_specDirectEnergy=0,_specPrevBeatIdx=-1,_specBeatKick=0,_specSnareHit=0,_specVocalEnv=0.45,_specSeedPhase=0;
function _getLogBandBounds(n,binCount,sr){
const key=`${n}:${binCount}:${sr}`;
let tbl=_logBandIdxCache.get(key);
if(tbl)return tbl;
const nyq=Math.max(16000,(sr||48000)/2),fMin=22,fMax=Math.min(20000,nyq);
const k0=new Uint16Array(n),k1=new Uint16Array(n);
for(let i=0;i<n;i++){
const f0=fMin*Math.pow(fMax/fMin,i/n),f1=fMin*Math.pow(fMax/fMin,(i+1)/n);
const a=Math.max(0,Math.min(binCount-1,Math.floor((f0/nyq)*binCount)));
const b=Math.max(a,Math.min(binCount-1,Math.ceil((f1/nyq)*binCount)));
k0[i]=a;k1[i]=b;
}
tbl={k0,k1};
_logBandIdxCache.set(key,tbl);
return tbl;
}
function _detectDirectStreamProfile(){
const st=getActiveStation();
const lEl=document.getElementById('localAudioEl');
const isLoc=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
if(isLoc)return{kind:'music',bpm:116,seed:(activeLocalIdx+1)*1.37};
const tag=`${st?.name||''} ${st?.cat||''} ${st?.moodTag||''} ${st?.desc||''}`.toLowerCase();
let hash=0;for(let i=0;i<tag.length;i++)hash=((hash<<5)-hash+tag.charCodeAt(i))|0;
const seed=(Math.abs(hash)%1000)/100;
if(/news|talk|lbc|radio 4|world service|5 live|times radio|talksport|speech|lw /i.test(tag))return{kind:'talk',bpm:94,seed};
if(/classic|calm|unwind|chill|drone|ambient|sleep|piano|smooth|mellow|lush|swiss jazz/i.test(tag))return{kind:'calm',bpm:82,seed};
if(/dance|capital|kiss|xtra|rinse|reprezent|1xtra|house|techno|drill|grime|hip-hop|reggae|dancehall|afrobeat|radio 1|club|rock|planet rock|radio x/i.test(tag))return{kind:'groove',bpm:124,seed};
return{kind:'music',bpm:110,seed};
}
function _isDirectAudioActivelySounding(){
const vol=Number(state?.audio?.masterVol??0.72);
if(vol<=0.01)return false;
const r2=document.getElementById('radioAudioDirectEl');
const r1=document.getElementById('radioAudioEl');
const lEl=document.getElementById('localAudioEl');
if(r2&&!r2.paused&&!r2.muted&&r2.readyState>=2)return true;
if(r1&&!r1.paused&&!r1.muted&&r1.readyState>=2)return true;
if(lEl&&!lEl.paused&&!lEl.muted&&lEl.readyState>=2)return true;
return false;
}
function _synthesizeDirectSpectrumFrame(bins,wave,binCount,ts,dt){
const vol=Math.max(0.15,Math.min(1,Number(state?.audio?.masterVol??0.72)));
const rEl=getActiveRadioEl(),lEl=document.getElementById('localAudioEl');
const mediaClock=(activeLocalIdx>=0&&lEl&&!lEl.paused&&Number.isFinite(lEl.currentTime))?lEl.currentTime:((rEl&&!rEl.paused&&Number.isFinite(rEl.currentTime)&&rEl.currentTime>0)?rEl.currentTime:(ts*0.001));
const prof=_detectDirectStreamProfile();
const t=mediaClock+prof.seed;
const beatPeriod=60/prof.bpm;
const beatFloat=t/beatPeriod;
const beatIdx=Math.floor(beatFloat);
const beatFrac=beatFloat-beatIdx;
if(beatIdx!==_specPrevBeatIdx){
_specPrevBeatIdx=beatIdx;
const barPos=beatIdx%4;
const accent=barPos===0?1.0:(barPos===2?0.88:0.72);
const vary=0.82+0.18*Math.sin(beatIdx*1.91+prof.seed);
if(prof.kind==='groove'){
_specBeatKick=Math.min(1,0.92*accent*vary);
_specSnareHit=(barPos===1||barPos===3)?0.85*vary:0.22;
}else if(prof.kind==='music'){
_specBeatKick=Math.min(1,0.74*accent*vary);
_specSnareHit=(barPos===1||barPos===3)?0.68*vary:0.18;
}else if(prof.kind==='calm'){
_specBeatKick=0.32*accent*vary;
_specSnareHit=0.14;
}else{
_specBeatKick=0.22*vary;
_specSnareHit=0.10;
}
}
const decayFast=Math.exp(-dt*9.5),decayMed=Math.exp(-dt*5.5);
_specBeatKick*=decayFast;
_specSnareHit*=decayMed;
const phrase=(0.55+0.45*Math.sin(t*0.63+prof.seed))*(0.62+0.38*Math.sin(t*2.17+prof.seed*1.7));
const targetVoc=prof.kind==='talk'
?Math.max(0.06,phrase*(0.45+0.55*Math.max(0,Math.sin(t*7.8+Math.sin(t*2.3)*1.6))))
:Math.max(0.18,phrase*(0.55+0.45*Math.sin(t*3.1+prof.seed*0.9)));
_specVocalEnv+=(targetVoc-_specVocalEnv)*Math.min(1,dt*14);
const bassLine=0.42+0.36*Math.sin(t*2.4+prof.seed)+0.22*Math.cos(t*4.8);
const hiHat=(prof.kind==='groove'||prof.kind==='music')?Math.pow(Math.max(0,Math.sin(beatFloat*Math.PI*2)),6)*0.72:0.16;
const volScale=0.52+0.48*vol;
const maxBin=Math.min(binCount,1024);
const subW=prof.kind==='talk'?0.22:(prof.kind==='calm'?0.44:(prof.kind==='groove'?1.05:0.84));
const midW=prof.kind==='talk'?0.98:(prof.kind==='calm'?0.68:0.86);
const hiW=prof.kind==='talk'?0.42:(prof.kind==='calm'?0.52:(prof.kind==='groove'?0.86:0.72));
for(let k=0;k<maxBin;k++){
const fFrac=k/maxBin;
let e=0;
if(k<10){
const bell=Math.exp(-Math.pow((k-2.8)/3.4,2));
e=(0.24+_specBeatKick*0.78)*bell*subW;
}else if(k<36){
const harm=0.55+0.45*Math.sin(k*0.35-t*5.4+prof.seed);
e=(0.20+bassLine*0.44+_specBeatKick*0.30)*harm*(0.55+0.45*subW);
}else if(k<220){
const f1=Math.exp(-Math.pow((k-64)/34,2));
const f2=Math.exp(-Math.pow((k-138)/48,2));
const ripple=0.62+0.38*Math.sin(k*0.14+t*9.2+Math.cos(t*3.7));
e=(0.14+_specVocalEnv*(0.54*f1+0.48*f2)+_specSnareHit*0.36*f2)*ripple*midW;
}else{
const roll=Math.pow(Math.max(0.02,1-(fFrac-0.21)/0.85),1.55);
const shimmer=0.50+0.50*Math.sin(k*0.29+t*17.3+prof.seed);
e=(0.08+_specSnareHit*0.34+hiHat*0.44+_specVocalEnv*0.22)*roll*shimmer*hiW;
}
bins[k]=Math.max(0,Math.min(255,Math.round(e*235*volScale)));
}
for(let k=maxBin;k<binCount;k++)bins[k]=0;
_specSeedPhase=(_specSeedPhase+dt*(prof.kind==='talk'?240:180))%(Math.PI*200);
const wLen=Math.min(wave.length,512);
const amp=(0.18+_specBeatKick*0.38+_specVocalEnv*0.30)*volScale;
for(let i=0;i<wLen;i++){
const ph=i*0.14+_specSeedPhase;
const s=Math.sin(ph)*0.55+Math.sin(ph*2.03+1.1)*0.28+Math.sin(ph*3.97+t*11)*0.17;
wave[i]=Math.max(0,Math.min(255,Math.round(128+s*amp*112)));
}
_specDirectEnergy=Math.min(1,amp);
}
function sampleLogBands(bins,binCount,sampleRate,outArr,gainMult,live,ts){
const n=outArr.length;
if(!live){
for(let i=0;i<n;i++){
const f=i/Math.max(1,n-1);
outArr[i]=Math.max(0.04,Math.min(0.65,0.13+0.10*Math.sin(ts*0.0018+i*0.24)+0.06*Math.cos(ts*0.0029-i*0.11)+(1-f)*0.06));
}
return;
}
const{k0,k1}=_getLogBandBounds(n,binCount,sampleRate);
for(let i=0;i<n;i++){
const a=k0[i],b=k1[i];
let maxV=0,sumV=0;
for(let k=a;k<=b;k++){const v=bins[k];if(v>maxV)maxV=v;sumV+=v;}
const avg=sumV/Math.max(1,b-a+1);
const raw=((maxV*0.65+avg*0.35)/255)*gainMult;
outArr[i]=raw<0?0:(raw>1?1:raw);
}
}
function drawLoungeOpticalScene(lctx,w,h,ts,dt,world,live,bands,metrics){const opt=getLoungeOptics(),_sg=(ensureNeuroState().safeGlow!==false)||!!ensureNeuroState().sensoryShield||isLiteMode();const bloom=_sg?Math.min(0.45,opt.bloom??0.45):(opt.bloom??0.85),trails=_sg?Math.max(0.32,opt.trails??0.32):(opt.trails??0.24);const viz=getEffectiveLoungeViz();const _sScale=_sg?0.55:1;const sub=(metrics.sub||0)*_sScale,low=(metrics.low||0)*_sScale,mid=(metrics.mid||0)*_sScale,high=(metrics.high||0)*_sScale,air=(metrics.air||0)*_sScale,rms=(metrics.rms||0)*_sScale,db=metrics.db||-60;const cx=w*0.5,cy=h*0.5;if(viz==='waterfall'){lctx.fillStyle=world.c1;lctx.fillRect(0,0,w,h);}else{const clearAlpha=Math.max(0.14,Math.min(0.95,1-trails*0.78));lctx.save();lctx.globalAlpha=clearAlpha;const gr=lctx.createRadialGradient(cx,h*0.44,30,cx,cy,Math.max(w,h)*0.86);gr.addColorStop(0,world.c2);gr.addColorStop(1,world.c1);lctx.fillStyle=gr;lctx.fillRect(0,0,w,h);lctx.restore();}
if(bloom>0.05&&viz!=='waterfall'){lctx.save();lctx.globalCompositeOperation='lighter';const atmR=Math.min(w,h)*(0.34+sub*0.28);const ag=lctx.createRadialGradient(cx,cy,10,cx,cy,atmR);ag.addColorStop(0,getOpticColor(world,0.25,Math.min(0.35,0.10+sub*0.22*bloom),10));ag.addColorStop(0.55,getOpticColor(world,0.75,Math.min(0.18,0.04+mid*0.12*bloom),0));ag.addColorStop(1,'rgba(0,0,0,0)');lctx.fillStyle=ag;lctx.fillRect(0,0,w,h);lctx.restore();}
if(viz==='log_rta'){const n=72,padX=Math.max(20,w*0.06),tw=w-padX*2,bw=tw/n;const baseY=h*0.72,maxH=Math.min(h*0.44,340);lctx.save();lctx.strokeStyle='rgba(255,255,255,0.07)';lctx.lineWidth=1;for(let g=0;g<=4;g++){const gy=baseY-(g/4)*maxH;lctx.beginPath();lctx.moveTo(padX,gy);lctx.lineTo(w-padX,gy);lctx.stroke();}
lctx.fillStyle='rgba(242,248,246,0.48)';lctx.font='700 10px ui-monospace, monospace';lctx.textAlign='center';const freqTicks=['32Hz','64Hz','125Hz','250Hz','500Hz','1kHz','2kHz','4kHz','8kHz','16kHz'];freqTicks.forEach((lbl,idx)=>{const tx=padX+(idx/(freqTicks.length-1))*tw;lctx.fillText(lbl,tx,baseY+18);});lctx.globalCompositeOperation=bloom>0.2?'lighter':'source-over';for(let i=0;i<n;i++){const v=_log72[i];_peak72[i]=Math.max(v,_peak72[i]-0.36*dt);const bh=Math.max(4,v*maxH),bx=padX+i*bw+1.5,rw=Math.max(2.5,bw-3),frac=i/(n-1);const grad=lctx.createLinearGradient(0,baseY-bh,0,baseY);grad.addColorStop(0,getOpticColor(world,frac,0.96,18));grad.addColorStop(1,getOpticColor(world,frac*0.5,0.42,0));lctx.fillStyle=grad;lctx.beginPath();lctx.roundRect(bx,baseY-bh,rw,bh,3);lctx.fill();const refH=bh*0.26;lctx.fillStyle=getOpticColor(world,frac,0.16,0);lctx.fillRect(bx,baseY+24,rw,refH);lctx.fillStyle='rgba(255,255,255,0.92)';lctx.fillRect(bx,baseY-_peak72[i]*maxH-4,rw,2.4);}
lctx.restore();}else if(viz==='waterfall'){const padX=Math.max(16,w*0.04),padTop=94,padBot=92;const ww=Math.max(120,Math.round(w-padX*2)),wh=Math.max(120,Math.round(h-padTop-padBot));if(!_wfCanvas||_wfCanvas.width!==ww||_wfCanvas.height!==wh){_wfCanvas=document.createElement('canvas');_wfCanvas.width=ww;_wfCanvas.height=wh;_wfCtx=_wfCanvas.getContext('2d');_wfCtx.fillStyle=world.c1;_wfCtx.fillRect(0,0,ww,wh);}
_wfCtx.drawImage(_wfCanvas,0,0,ww,wh-2,0,2,ww,wh-2);const n=128,segW=ww/n;for(let i=0;i<n;i++){const v=_log128[i],frac=i/(n-1);const hue=world.rainbow?(240-v*230):((world.hueShift+frac*110+v*65)%360);const light=Math.min(82,8+v*64);_wfCtx.fillStyle=`hsl(${hue.toFixed(0)}, 92%, ${light.toFixed(0)}%)`;_wfCtx.fillRect(i*segW,0,Math.ceil(segW)+1,2.5);}
lctx.drawImage(_wfCanvas,padX,padTop,ww,wh);lctx.strokeStyle='rgba(255,255,255,0.18)';lctx.lineWidth=1;lctx.strokeRect(padX,padTop,ww,wh);lctx.beginPath();for(let i=0;i<128;i++){const x=padX+(i/127)*ww,y=padTop-_log128[i]*32;if(i===0)lctx.moveTo(x,y);else lctx.lineTo(x,y);}
lctx.strokeStyle=getOpticColor(world,0.3,0.95,20);lctx.lineWidth=2;lctx.stroke();}else if(viz==='radial_rta'){const n=128,baseR=Math.min(w,h)*(0.17+sub*0.04),maxLen=Math.min(w,h)*0.25;lctx.save();lctx.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const v=_log128[i];_peak128[i]=Math.max(v,_peak128[i]-0.42*dt);const a=(i/n)*Math.PI*2-Math.PI/2+ts*0.00018;const len=8+v*maxLen,frac=i/n;const x1=cx+Math.cos(a)*baseR,y1=cy+Math.sin(a)*baseR;const x2=cx+Math.cos(a)*(baseR+len),y2=cy+Math.sin(a)*(baseR+len);lctx.strokeStyle=getOpticColor(world,frac,0.85,14);lctx.lineWidth=Math.max(1.8,(Math.PI*2*baseR)/(n*1.9));lctx.beginPath();lctx.moveTo(x1,y1);lctx.lineTo(x2,y2);lctx.stroke();const px=cx+Math.cos(a)*(baseR+_peak128[i]*maxLen+8);const py=cy+Math.sin(a)*(baseR+_peak128[i]*maxLen+8);lctx.fillStyle='rgba(255,255,255,0.88)';lctx.beginPath();lctx.arc(px,py,1.8,0,Math.PI*2);lctx.fill();}
const cg=lctx.createRadialGradient(cx,cy,4,cx,cy,baseR);cg.addColorStop(0,getOpticColor(world,0.2,0.55+sub*0.35,25));cg.addColorStop(1,'rgba(0,0,0,0)');lctx.fillStyle=cg;lctx.beginPath();lctx.arc(cx,cy,baseR,0,Math.PI*2);lctx.fill();lctx.restore();}else if(viz==='dual_scope'){const scopeW=w*0.88,sx=(w-scopeW)*0.5;let trigger=0;for(let i=1;i<512;i++){if(_fftWave[i-1]<128&&_fftWave[i]>=128){trigger=i;break;}}
lctx.save();lctx.globalCompositeOperation='lighter';const vr=Math.min(w,h)*0.22;lctx.beginPath();for(let i=0;i<240;i++){const a=live?((_fftWave[trigger+i]-128)/128):Math.sin(i*0.08+ts*0.002)*0.4;const b=live?((_fftWave[trigger+i+18]-128)/128):Math.cos(i*0.12-ts*0.0017)*0.4;const px=cx+a*vr,py=cy+b*vr;if(i===0)lctx.moveTo(px,py);else lctx.lineTo(px,py);}
lctx.strokeStyle=getOpticColor(world,0.78,0.42,10);lctx.lineWidth=1.6;lctx.stroke();for(let pass=0;pass<2;pass++){lctx.beginPath();for(let i=0;i<256;i++){const x=sx+(i/255)*scopeW;const v=live?((_fftWave[trigger+i]-128)/128)*(opt.gain??1.25):Math.sin(i*0.09+ts*0.004)*0.22*Math.cos(i*0.02);const y=cy+v*h*0.28;if(i===0)lctx.moveTo(x,y);else lctx.lineTo(x,y);}
lctx.strokeStyle=pass===0?getOpticColor(world,0.2,0.32*bloom,20):getOpticColor(world,0.35,0.96,30);lctx.lineWidth=pass===0?7:2.2;lctx.stroke();}
lctx.restore();}else if(viz==='harmonic_comb'){const n=72,padX=Math.max(24,w*0.05),tw=w-padX*2,baseY=h*0.74,maxH=Math.min(h*0.46,350);lctx.save();lctx.globalCompositeOperation='lighter';lctx.beginPath();lctx.moveTo(padX,baseY);for(let i=0;i<n;i++){const x=padX+(i/(n-1))*tw,y=baseY-_log72[i]*maxH;if(i===0)lctx.lineTo(x,y);else{const px=padX+((i-1)/(n-1))*tw,py=baseY-_log72[i-1]*maxH;lctx.quadraticCurveTo(px,py,(px+x)*0.5,(py+y)*0.5);}}
lctx.lineTo(padX+tw,baseY);lctx.closePath();const fg=lctx.createLinearGradient(0,baseY-maxH,0,baseY);fg.addColorStop(0,getOpticColor(world,0.35,0.55,16));fg.addColorStop(1,getOpticColor(world,0.85,0.04,0));lctx.fillStyle=fg;lctx.fill();lctx.strokeStyle=getOpticColor(world,0.15,0.96,25);lctx.lineWidth=2.6;lctx.stroke();for(let i=0;i<n;i+=2){const x=padX+(i/(n-1))*tw,y=baseY-_log72[i]*maxH;lctx.strokeStyle=getOpticColor(world,i/n,0.42,10);lctx.lineWidth=1.2;lctx.beginPath();lctx.moveTo(x,baseY);lctx.lineTo(x,y);lctx.stroke();if(_log72[i]>0.52){lctx.fillStyle='#fff';lctx.beginPath();lctx.arc(x,y,2.5,0,Math.PI*2);lctx.fill();}}
lctx.restore();}else if(viz==='photon_bloom'){lctx.save();lctx.globalCompositeOperation='lighter';if((live&&(sub>0.36||high>0.32)&&Math.random()<0.65)||Math.random()<0.15){spawnPhotonBurst(cx+Math.cos(ts*0.0012)*w*0.12,cy+Math.sin(ts*0.0015)*h*0.09,live?8:3,0.6+rms*1.4);}
for(let k=0;k<5;k++){const ang=ts*0.0005*(k%2?1:-1)+k*1.25;const ox=cx+Math.cos(ang)*(w*0.14*(0.5+mid));const oy=cy+Math.sin(ang*1.3)*(h*0.14*(0.5+low));const r=(55+_log72[k*12]*170)*(0.65+bloom*0.45);const rg=lctx.createRadialGradient(ox,oy,2,ox,oy,r);rg.addColorStop(0,getOpticColor(world,k/5,0.48,25));rg.addColorStop(0.5,getOpticColor(world,(k+1)/5,0.16,0));rg.addColorStop(1,'rgba(0,0,0,0)');lctx.fillStyle=rg;lctx.beginPath();lctx.arc(ox,oy,r,0,Math.PI*2);lctx.fill();}
for(let i=0;i<24;i++){const a=(i/24)*Math.PI*2+ts*0.00025;const len=Math.min(w,h)*(0.18+_log72[i*3]*0.38);lctx.strokeStyle=getOpticColor(world,i/24,0.28+_log72[i*3]*0.45,18);lctx.lineWidth=1.6+_log72[i*3]*3;lctx.beginPath();lctx.moveTo(cx,cy);lctx.lineTo(cx+Math.cos(a)*len,cy+Math.sin(a)*len);lctx.stroke();}
lctx.restore();}else if(viz==='prism_refract'){const prSize=Math.min(w,h)*0.17;lctx.save();lctx.globalCompositeOperation='lighter';const entryX=cx-prSize*0.46,entryY=cy+prSize*0.05;lctx.strokeStyle=`rgba(255,255,255,${0.45+rms*0.5})`;lctx.lineWidth=4+sub*10;lctx.beginPath();lctx.moveTo(0,cy+h*0.14);lctx.lineTo(entryX,entryY);lctx.stroke();const specHues=[0,28,54,130,195,240,285];const exitX=cx+prSize*0.44,exitY=cy-prSize*0.04;specHues.forEach((hue,idx)=>{const bandVal=_log72[Math.min(71,idx*10+3)];const spread=(idx-3)*(h*0.068+bandVal*26);const grad=lctx.createLinearGradient(exitX,exitY,w,exitY+spread);grad.addColorStop(0,`hsla(${hue}, 96%, 64%, ${0.42+bandVal*0.52})`);grad.addColorStop(1,`hsla(${hue}, 96%, 54%, ${0.12+bandVal*0.38})`);lctx.strokeStyle=grad;lctx.lineWidth=6+bandVal*24;lctx.beginPath();lctx.moveTo(entryX,entryY);lctx.lineTo(exitX,exitY+(idx-3)*4);lctx.lineTo(w,exitY+spread);lctx.stroke();});lctx.beginPath();lctx.moveTo(cx,cy-prSize);lctx.lineTo(cx+prSize*0.92,cy+prSize*0.72);lctx.lineTo(cx-prSize*0.92,cy+prSize*0.72);lctx.closePath();lctx.fillStyle='rgba(255,255,255,0.08)';lctx.fill();lctx.strokeStyle='rgba(255,255,255,0.88)';lctx.lineWidth=2.6;lctx.stroke();lctx.restore();}else if(viz==='laser_grid'){lctx.save();lctx.globalCompositeOperation='lighter';const emitters=7;for(let e=0;e<emitters;e++){const ex=(w/(emitters+1))*(e+1),ey=0;const val=_log72[e*9+4];const sweep=Math.sin(ts*0.0011*(e%2?1:-1)+e*1.1)*(w*0.28);const tx=ex+sweep,ty=h;lctx.strokeStyle=getOpticColor(world,e/(emitters-1),0.26+val*0.65,22);lctx.lineWidth=1.8+val*8*bloom;lctx.beginPath();lctx.moveTo(ex,ey);lctx.lineTo(tx,ty);lctx.stroke();lctx.strokeStyle=`rgba(255,255,255,${0.35+val*0.55})`;lctx.lineWidth=1.1;lctx.beginPath();lctx.moveTo(ex,ey);lctx.lineTo(tx,ty);lctx.stroke();}
const horY=h*0.64;for(let r=0;r<10;r++){const gy=horY+Math.pow(r/9,1.8)*(h-horY);lctx.strokeStyle=getOpticColor(world,r/10,0.14+sub*0.25,0);lctx.lineWidth=1.2;lctx.beginPath();lctx.moveTo(0,gy);lctx.lineTo(w,gy);lctx.stroke();}
lctx.restore();}else if(viz==='interference'){lctx.save();lctx.globalCompositeOperation='lighter';const sep=Math.min(w,h)*(0.16+mid*0.08);const f1x=cx-sep*Math.cos(ts*0.0005),f1y=cy-sep*0.4*Math.sin(ts*0.0007);const f2x=cx+sep*Math.cos(ts*0.0005),f2y=cy+sep*0.4*Math.sin(ts*0.0007);const rings=18;for(let i=0;i<rings;i++){const phase=((ts*0.055+i*28)%(Math.max(w,h)*0.62));const v=_log72[(i*3)%72];lctx.strokeStyle=getOpticColor(world,i/rings,0.16+v*0.42,12);lctx.lineWidth=1.2+v*2.5;lctx.beginPath();lctx.arc(f1x,f1y,phase,0,Math.PI*2);lctx.stroke();lctx.strokeStyle=getOpticColor(world,1-i/rings,0.16+v*0.42,12);lctx.beginPath();lctx.arc(f2x,f2y,phase,0,Math.PI*2);lctx.stroke();}
lctx.restore();}else if(viz==='kaleido'){const folds=12,maxR=Math.min(w,h)*0.42;lctx.save();lctx.translate(cx,cy);lctx.globalCompositeOperation='lighter';for(let f=0;f<folds;f++){lctx.save();lctx.rotate((f/folds)*Math.PI*2+ts*0.00022);if(f%2===1)lctx.scale(1,-1);lctx.beginPath();for(let i=0;i<24;i++){const v=_log72[i*3],r=24+(i/23)*maxR;const a=Math.sin(ts*0.001+i*0.35)*0.28+v*0.42;const px=Math.cos(a)*r,py=Math.sin(a)*r;if(i===0)lctx.moveTo(px,py);else lctx.lineTo(px,py);}
lctx.strokeStyle=getOpticColor(world,f/folds,0.55+mid*0.35,16);lctx.lineWidth=2.2;lctx.stroke();lctx.restore();}
lctx.restore();}else if(viz==='warp_star'){lctx.save();lctx.globalCompositeOperation='lighter';const spd=(0.35+sub*1.65+rms*0.9)*dt;for(const s of lStars){s.pz=s.z;s.z-=spd;if(s.z<=0.02){s.x=(Math.random()-0.5)*2;s.y=(Math.random()-0.5)*2;s.z=1;s.pz=1;}
const x1=cx+(s.x/s.z)*w*0.48,y1=cy+(s.y/s.z)*h*0.48;const x0=cx+(s.x/s.pz)*w*0.48,y0=cy+(s.y/s.pz)*h*0.48;const alpha=Math.min(1,(1-s.z)*1.2);lctx.strokeStyle=getOpticColor(world,s.hue,alpha,22);lctx.lineWidth=Math.max(1,(1-s.z)*3.5);lctx.beginPath();lctx.moveTo(x0,y0);lctx.lineTo(x1,y1);lctx.stroke();}
for(let r=0;r<6;r++){const z=((r/6)+(ts*0.0004))%1;const rad=Math.pow(z,2.1)*Math.max(w,h)*0.65;lctx.strokeStyle=getOpticColor(world,z,(1-z)*(0.28+sub*0.45),14);lctx.lineWidth=1.6+sub*3;lctx.beginPath();lctx.arc(cx,cy,rad,0,Math.PI*2);lctx.stroke();}
lctx.restore();}else if(viz==='aurora'){lctx.save();lctx.globalCompositeOperation='lighter';for(let k=0;k<5;k++){lctx.beginPath();const yb=h*(0.38+k*0.075);lctx.moveTo(0,yb);for(let x=0;x<=w;x+=22){const bi=Math.min(71,Math.floor((x/Math.max(1,w))*72));const y=yb+Math.sin(x*0.0038+ts*0.0007*(k+1)+k*1.9)*(24+sub*72)-_log72[bi]*68;lctx.lineTo(x,y);}
lctx.strokeStyle=getOpticColor(world,k/4,0.34+mid*0.35,16);lctx.lineWidth=2.6+(k===2?1.8:0);lctx.stroke();}
lctx.restore();}else if(viz==='mandala'){const br=Math.min(w,h)*0.12;lctx.save();lctx.globalCompositeOperation='lighter';for(let r=0;r<5;r++){lctx.beginPath();const pts=64;for(let i=0;i<=pts;i++){const a=(i/pts)*Math.PI*2+ts*0.00028*(r%2?-1:1);const amp=_log72[(i+r*9)%72]*(44+r*10);const petal=Math.sin(a*(6+r*2)+ts*0.001)*(10+low*20);const rad=br+r*(Math.min(w,h)*0.055)+amp+petal;const px=cx+Math.cos(a)*rad,py=cy+Math.sin(a)*rad;if(i===0)lctx.moveTo(px,py);else lctx.lineTo(px,py);}
lctx.closePath();lctx.strokeStyle=getOpticColor(world,r/4,0.38+mid*0.4,18);lctx.lineWidth=2.1;lctx.stroke();}
lctx.restore();}else if(viz==='neural_web'){lctx.save();lctx.globalCompositeOperation='lighter';const maxD=Math.min(180,Math.min(w,h)*0.24);const count=Math.min(lParticles.length,64);for(let i=0;i<count;i++){const a=lParticles[i];for(let j=i+1;j<count;j++){const b=lParticles[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<maxD){const v=_log72[a.band];const alpha=(1-d/maxD)*(0.18+v*0.55);lctx.strokeStyle=getOpticColor(world,a.band/72,alpha,15);lctx.lineWidth=0.9+v*1.8;lctx.beginPath();lctx.moveTo(a.x,a.y);lctx.lineTo(b.x,b.y);lctx.stroke();}}}
lctx.restore();}else if(viz==='dna_helix'){lctx.save();lctx.globalCompositeOperation='lighter';const nodes=48,padX=w*0.08,spanW=w-padX*2,ampY=Math.min(h*0.24,175);for(let i=0;i<nodes;i++){const f=i/(nodes-1),x=padX+f*spanW;const phase=f*Math.PI*5+ts*0.002;const v=_log72[Math.min(71,Math.floor(f*72))];const y1=cy+Math.sin(phase)*(ampY*(0.55+v*0.65));const y2=cy-Math.sin(phase)*(ampY*(0.55+v*0.65));lctx.strokeStyle=getOpticColor(world,f,0.28+v*0.5,14);lctx.lineWidth=1.6;lctx.beginPath();lctx.moveTo(x,y1);lctx.lineTo(x,y2);lctx.stroke();const r1=3.5+v*5.5;lctx.fillStyle=getOpticColor(world,f,0.92,24);lctx.beginPath();lctx.arc(x,y1,r1,0,Math.PI*2);lctx.fill();lctx.fillStyle=getOpticColor(world,1-f,0.92,24);lctx.beginPath();lctx.arc(x,y2,r1,0,Math.PI*2);lctx.fill();}
lctx.restore();}else if(viz==='cymatics'){
lctx.save();lctx.globalCompositeOperation='lighter';
const rings=7,maxR=Math.min(w,h)*0.42;
for(let r=1;r<=rings;r++){
const v=_log72[Math.min(71,r*9)];
const rad=(r/rings)*maxR*(0.86+v*0.26);
const lobes=3+r*2;
lctx.beginPath();
for(let i=0;i<=96;i++){
const a=(i/96)*Math.PI*2+ts*0.00025*(r%2?1:-1);
const rr=rad+Math.cos(a*lobes+ts*0.0014)*(8+v*26);
const px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;
if(i===0)lctx.moveTo(px,py);else lctx.lineTo(px,py);
}
lctx.closePath();
lctx.strokeStyle=getOpticColor(world,r/rings,0.42+v*0.48,22);
lctx.lineWidth=1.6+v*2.2;lctx.stroke();
}
lctx.restore();
}else if(viz==='geo_tunnel'){
lctx.save();lctx.globalCompositeOperation='lighter';
const polys=10,sides=6,maxR=Math.max(w,h)*0.62;
for(let k=0;k<polys;k++){
const z=((k/polys)+(ts*0.00028))%1;
const rad=Math.pow(z,1.7)*maxR;
const v=_log72[Math.min(71,k*7)];
const rot=ts*0.00035*(k%2?1:-1)+z*0.8;
lctx.beginPath();
for(let s=0;s<=sides;s++){
const a=rot+(s/sides)*Math.PI*2;
const px=cx+Math.cos(a)*rad,py=cy+Math.sin(a)*rad;
if(s===0)lctx.moveTo(px,py);else lctx.lineTo(px,py);
}
lctx.strokeStyle=getOpticColor(world,z,(1-z)*(0.35+v*0.58),24);
lctx.lineWidth=1.5+v*3.2;lctx.stroke();
}
lctx.restore();
}else if(viz==='matrix_rain'){
lctx.save();lctx.globalCompositeOperation='lighter';
const cols=28,colW=w/cols;
for(let i=0;i<cols;i++){
const v=_log72[Math.min(71,Math.floor((i/cols)*72))];
const spd=0.12+((i*37)%11)*0.018;
const yHead=((ts*spd+i*97)%(h+140))-70;
const len=55+v*145;
const g=lctx.createLinearGradient(0,yHead-len,0,yHead);
g.addColorStop(0,'rgba(0,0,0,0)');
g.addColorStop(0.75,getOpticColor(world,i/cols,0.45+v*0.4,16));
g.addColorStop(1,'rgba(255,255,255,0.92)');
lctx.strokeStyle=g;lctx.lineWidth=2.2+v*2.4;
lctx.beginPath();lctx.moveTo(i*colW+colW*0.5,yHead-len);lctx.lineTo(i*colW+colW*0.5,yHead);lctx.stroke();
}
lctx.restore();
}else if(viz==='solar_eclipse'){
lctx.save();
const discR=Math.min(w,h)*(0.15+sub*0.03);
lctx.globalCompositeOperation='lighter';
for(let i=0;i<48;i++){
const a=(i/48)*Math.PI*2+ts*0.00022;
const v=_log72[(i*3)%72];
const len=discR*(0.28+v*0.95);
lctx.strokeStyle=getOpticColor(world,i/48,0.34+v*0.56,24);
lctx.lineWidth=1.8+v*3.4;
lctx.beginPath();
lctx.moveTo(cx+Math.cos(a)*discR,cy+Math.sin(a)*discR);
lctx.lineTo(cx+Math.cos(a)*(discR+len),cy+Math.sin(a)*(discR+len));
lctx.stroke();
}
lctx.globalCompositeOperation='source-over';
lctx.fillStyle='#020409';
lctx.beginPath();lctx.arc(cx,cy,discR,0,Math.PI*2);lctx.fill();
lctx.strokeStyle='rgba(255,255,255,0.88)';lctx.lineWidth=2.4;
lctx.beginPath();lctx.arc(cx,cy,discR,0,Math.PI*2);lctx.stroke();
lctx.restore();
}else{lctx.save();lctx.globalCompositeOperation='lighter';for(let k=0;k<7;k++){const a=ts*0.00045*(k%2?1:-1)+k*0.9;const ox=cx+Math.cos(a)*(w*0.22*Math.sin(ts*0.0003+k));const oy=cy+Math.sin(a*1.2)*(h*0.18);const rad=Math.min(w,h)*(0.14+_log72[k*10]*0.26);const ng=lctx.createRadialGradient(ox,oy,4,ox,oy,rad);ng.addColorStop(0,getOpticColor(world,k/6,0.42,18));ng.addColorStop(0.6,getOpticColor(world,(k+2)/6,0.14,0));ng.addColorStop(1,'rgba(0,0,0,0)');lctx.fillStyle=ng;lctx.beginPath();lctx.arc(ox,oy,rad,0,Math.PI*2);lctx.fill();}
lctx.restore();}
const modeNow=getEffectiveLoungeMode();
const grav=modeNow==='gravity'&&lPtrDown;
lctx.save();lctx.globalCompositeOperation='lighter';
const partAlphaScale=(_loungeHighClarity&&modeNow!=='listen'&&modeNow!=='gravity')?0.42:1.0;
for(const p of lParticles){
if(grav){
const dx=lPtrX-p.x,dy=lPtrY-p.y,d=Math.max(26,Math.hypot(dx,dy));
p.vx+=((dx/d)*380-(dy/d)*150)*dt;p.vy+=((dy/d)*380+(dx/d)*150)*dt;
p.vx*=0.955;p.vy*=0.955;
if(d<36&&Math.random()<0.08){lScore+=1;spawnLoungeShards(p.x,p.y,'#a5b4fc',3);}
}
const bandE=_log72[p.band]||0;
p.x+=p.vx*dt*(1+mid*0.9);p.y+=(p.vy-10-bandE*28)*dt;
if(p.x<-12)p.x=w+12;if(p.x>w+12)p.x=-12;if(p.y<-12)p.y=h+12;if(p.y>h+12)p.y=-12;
const pr=p.r*(0.85+bandE*1.35);
lctx.fillStyle=getOpticColor(world,p.band/72,(0.22+bandE*0.58)*partAlphaScale,18);
lctx.beginPath();lctx.arc(p.x,p.y,pr,0,Math.PI*2);lctx.fill();
}
lctx.restore();
if(_loungeHighClarity&&modeNow!=='listen'){
lctx.save();
lctx.fillStyle=modeNow==='ripple'?'rgba(2,10,18,0.44)':'rgba(2,5,12,0.38)';
lctx.fillRect(0,0,w,h);
lctx.restore();
}
lctx.save();lctx.globalCompositeOperation='lighter';
const _pSp=getLoungeGlowSprite(world);const _dragP=Math.pow(0.35,dt);
for(let i=lPhotons.length-1;i>=0;i--){
const ph=lPhotons[i];ph.x+=ph.vx*dt;ph.y+=ph.vy*dt;ph.vx*=_dragP;ph.vy*=_dragP;ph.life-=ph.decay*dt;
if(ph.life<=0){lPhotons.splice(i,1);continue;}
const sz=ph.r*5.8;lctx.globalAlpha=Math.max(0,Math.min(1,ph.life));lctx.drawImage(_pSp,ph.x-sz*0.5,ph.y-sz*0.5,sz,sz);
}
lctx.globalAlpha=1;
for(let i=lShards.length-1;i>=0;i--){
const sh=lShards[i];sh.x+=sh.vx*dt;sh.y+=sh.vy*dt;sh.vx*=Math.pow(0.28,dt);sh.vy*=Math.pow(0.28,dt);sh.life-=1.65*dt;
if(sh.life<=0){lShards.splice(i,1);continue;}
const ang=Math.atan2(sh.vy,sh.vx);
lctx.strokeStyle=sh.hex||'#ffffff';lctx.globalAlpha=sh.life;lctx.lineWidth=2.6;lctx.lineCap='round';
lctx.beginPath();lctx.moveTo(sh.x,sh.y);lctx.lineTo(sh.x-Math.cos(ang)*sh.len*sh.life,sh.y-Math.sin(ang)*sh.len*sh.life);lctx.stroke();
}
lctx.globalAlpha=1;
if(lRibbons.length>1){
lctx.lineCap='round';
const sym=modeNow==='prism_paint'?(_loungeBrushSym||4):1;
for(let i=lRibbons.length-1;i>=0;i--){
lRibbons[i].life-=0.38*dt;
if(lRibbons[i].life<=0){lRibbons.splice(i,1);continue;}
if(i>0&&!lRibbons[i].cut){
const a=lRibbons[i-1],b=lRibbons[i];
const drawSeg=(ax,ay,bx,by)=>{
lctx.strokeStyle=getOpticColor(world,b.frac,b.life*0.85,24);
lctx.lineWidth=4+b.life*11;
lctx.beginPath();lctx.moveTo(ax,ay);lctx.lineTo(bx,by);lctx.stroke();
lctx.strokeStyle=`rgba(255,255,255,${(b.life*0.92).toFixed(2)})`;
lctx.lineWidth=1.6+b.life*2.2;
lctx.beginPath();lctx.moveTo(ax,ay);lctx.lineTo(bx,by);lctx.stroke();
};
drawSeg(a.x,a.y,b.x,b.y);
if(sym>=2)drawSeg(w-a.x,a.y,w-b.x,b.y);
if(sym>=4){drawSeg(a.x,h-a.y,b.x,h-b.y);drawSeg(w-a.x,h-a.y,w-b.x,h-b.y);}
}
}
}
for(let i=lRipples.length-1;i>=0;i--){
const rp=lRipples[i];rp.r+=185*dt;rp.a*=Math.pow(0.14,dt);
if(rp.a<0.025||rp.r>rp.maxR){lRipples.splice(i,1);continue;}
lctx.strokeStyle=rp.hex?rp.hex:getOpticColor(world,rp.r/rp.maxR,rp.a,22);
lctx.globalAlpha=rp.a;lctx.lineWidth=2.6;
lctx.beginPath();lctx.arc(rp.x,rp.y,rp.r,0,Math.PI*2);lctx.stroke();
if(rp.r>18){
lctx.lineWidth=1.2;lctx.globalAlpha=rp.a*0.55;
lctx.beginPath();lctx.arc(rp.x,rp.y,rp.r*0.72,0,Math.PI*2);lctx.stroke();
}
}
lctx.globalAlpha=1;
lctx.restore();
if(modeNow==='breath'){
const cyc=(ts*0.001)%12;
const phase=cyc<4?(cyc/4):(cyc<8?1:1-(cyc-8)/4);
const remSec=cyc<4?(4-cyc):(cyc<8?(8-cyc):(12-cyc));
const br=Math.min(w,h)*(0.10+phase*0.17);
lctx.save();
lctx.fillStyle='rgba(3,9,18,0.72)';lctx.beginPath();lctx.arc(cx,cy,br*1.08,0,Math.PI*2);lctx.fill();
const bg=lctx.createRadialGradient(cx,cy,br*0.18,cx,cy,br*1.12);
bg.addColorStop(0,getOpticColor(world,0.25,0.58,24));bg.addColorStop(0.75,getOpticColor(world,0.75,0.22,12));bg.addColorStop(1,'rgba(0,0,0,0)');
lctx.fillStyle=bg;lctx.beginPath();lctx.arc(cx,cy,br*1.12,0,Math.PI*2);lctx.fill();
lctx.strokeStyle='rgba(255,255,255,0.22)';lctx.lineWidth=5;lctx.beginPath();lctx.arc(cx,cy,br,0,Math.PI*2);lctx.stroke();
const arcFrac=(cyc%4)/4;
lctx.strokeStyle='#38bdf8';lctx.lineWidth=5.5;lctx.lineCap='round';
lctx.beginPath();lctx.arc(cx,cy,br,-Math.PI/2,-Math.PI/2+arcFrac*Math.PI*2);lctx.stroke();
lctx.fillStyle='#ffffff';lctx.font='900 18px Inter, sans-serif';lctx.textAlign='center';lctx.textBaseline='middle';
lctx.fillText(cyc<4?'INHALE':(cyc<8?'HOLD':'EXHALE'),cx,cy-10);
lctx.fillStyle='#7dd3fc';lctx.font='800 14px ui-monospace, monospace';
lctx.fillText(remSec.toFixed(1)+'s',cx,cy+14);
lctx.restore();
}else if(modeNow==='orbs'){
if(lOrbs.length<7&&Math.random()<2.1*dt){
const isGold=Math.random()<0.22;
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const ni=Math.floor(Math.random()*scObj.notes.length);
const pal=['#22d3ee','#34d399','#a78bfa','#fb7185','#38bdf8','#f472b6'];
lOrbs.push({x:72+Math.random()*Math.max(100,w-144),y:h+36,vx:(Math.random()-0.5)*56,vy:-(64+Math.random()*66),r:isGold?32:(26+Math.random()*10),gold:isGold,hex:isGold?'#facc15':pal[ni%pal.length],freq:scObj.notes[ni],lbl:isGold?'★2×':(scObj.labels[ni]||'♪'),spin:Math.random()*Math.PI*2});
}
lctx.save();
lctx.textAlign='center';lctx.textBaseline='middle';
for(let i=lOrbs.length-1;i>=0;i--){
const o=lOrbs[i];o.x+=o.vx*dt;o.y+=o.vy*dt;o.spin+=2.4*dt;
if(o.x<o.r+12||o.x>w-o.r-12)o.vx*=-1;
if(o.y<-60){lOrbs.splice(i,1);continue;}
lctx.fillStyle='rgba(2,6,14,0.84)';
lctx.beginPath();lctx.arc(o.x,o.y,o.r+4,0,Math.PI*2);lctx.fill();
const og=lctx.createRadialGradient(o.x-o.r*0.28,o.y-o.r*0.28,2,o.x,o.y,o.r);
og.addColorStop(0,'#ffffff');og.addColorStop(0.45,o.hex);og.addColorStop(1,'#090d1a');
lctx.fillStyle=og;lctx.beginPath();lctx.arc(o.x,o.y,o.r,0,Math.PI*2);lctx.fill();
lctx.strokeStyle=o.gold?'#fef08a':'#ffffff';lctx.lineWidth=o.gold?3.2:2.2;
lctx.beginPath();lctx.arc(o.x,o.y,o.r,0,Math.PI*2);lctx.stroke();
const sx=o.x+Math.cos(o.spin)*(o.r+6),sy=o.y+Math.sin(o.spin)*(o.r+6);
lctx.fillStyle='#ffffff';lctx.beginPath();lctx.arc(sx,sy,2.8,0,Math.PI*2);lctx.fill();
lctx.fillStyle='#020617';lctx.font='900 11px ui-monospace, monospace';
lctx.fillText(o.lbl,o.x,o.y+1);
}
lctx.restore();
}else if(modeNow==='bubbles'){
if(lBubbles.length<12&&Math.random()<2.4*dt){
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const ni=Math.floor(Math.random()*scObj.notes.length);
const hues=['#67e8f9','#a5f3fc','#c4b5fd','#f9a8d4','#86efac'];
lBubbles.push({x:60+Math.random()*Math.max(100,w-120),y:h+40,vx:0,vy:-(36+Math.random()*46),r:24+Math.random()*18,wob:Math.random()*Math.PI*2,hex:hues[ni%hues.length],freq:scObj.notes[ni]*1.5});
}
lctx.save();
for(let i=lBubbles.length-1;i>=0;i--){
const b=lBubbles[i];b.wob+=2.1*dt;
b.x+=(Math.sin(b.wob)*22+(b.vx||0))*dt;b.vx=(b.vx||0)*Math.pow(0.15,dt);b.y+=b.vy*dt;
if(b.y<-60){lBubbles.splice(i,1);continue;}
lctx.strokeStyle='rgba(2,6,14,0.85)';lctx.lineWidth=4.5;
lctx.beginPath();lctx.arc(b.x,b.y,b.r,0,Math.PI*2);lctx.stroke();
lctx.fillStyle='rgba(10,25,42,0.42)';
lctx.beginPath();lctx.arc(b.x,b.y,b.r,0,Math.PI*2);lctx.fill();
lctx.strokeStyle=b.hex;lctx.lineWidth=2.4;
lctx.beginPath();lctx.arc(b.x,b.y,b.r,0,Math.PI*2);lctx.stroke();
lctx.strokeStyle='rgba(255,255,255,0.85)';lctx.lineWidth=1.3;
lctx.beginPath();lctx.arc(b.x,b.y,b.r-3,Math.PI*1.05,Math.PI*1.62);lctx.stroke();
lctx.fillStyle='rgba(255,255,255,0.92)';
lctx.beginPath();lctx.ellipse(b.x-b.r*0.36,b.y-b.r*0.36,b.r*0.20,b.r*0.10,-Math.PI/4,0,Math.PI*2);lctx.fill();
}
lctx.restore();
}else if(modeNow==='chroma_stroop'){
const rCol=CHROMA_PALETTE.find(c=>c.key===_lChromaRule.colorKey)||CHROMA_PALETTE[0];
const rShp=CHROMA_SHAPES.find(s=>s.key===_lChromaRule.shape)||CHROMA_SHAPES[1];
if(lChroma.length<7&&Math.random()<1.9*dt){
const forceMatch=lChroma.filter(x=>x.shape===rShp.key&&x.colorKey===rCol.key).length<2;
const cObj=forceMatch?rCol:CHROMA_PALETTE[Math.floor(Math.random()*CHROMA_PALETTE.length)];
const sObj=forceMatch?rShp:CHROMA_SHAPES[Math.floor(Math.random()*CHROMA_SHAPES.length)];
lChroma.push({x:76+Math.random()*Math.max(100,w-152),y:135+Math.random()*Math.max(100,h-290),vx:(Math.random()-0.5)*76,vy:(Math.random()-0.5)*76,r:30,shape:sObj.key,colorKey:cObj.key,hex:cObj.hex,dark:cObj.dark});
}
lctx.save();
const bw=Math.min(w-32,330),bh=36,bx=(w-bw)*0.5,by=78;
lctx.fillStyle='rgba(2,6,14,0.88)';lctx.beginPath();lctx.roundRect(bx,by,bw,bh,999);lctx.fill();
lctx.strokeStyle=rCol.hex;lctx.lineWidth=2.4;lctx.beginPath();lctx.roundRect(bx,by,bw,bh,999);lctx.stroke();
lctx.fillStyle='#f8fafc';lctx.font='900 13px Inter, sans-serif';lctx.textAlign='center';lctx.textBaseline='middle';
lctx.fillText(`TAP ONLY:  ${rShp.sym}  ${rCol.label} ${rShp.label}`,w*0.5,by+bh*0.5);
const drawPoly=(px,py,rad,shape)=>{
lctx.beginPath();
if(shape==='circle'){lctx.arc(px,py,rad,0,Math.PI*2);}
else if(shape==='diamond'){lctx.moveTo(px,py-rad);lctx.lineTo(px+rad,py);lctx.lineTo(px,py+rad);lctx.lineTo(px-rad,py);lctx.closePath();}
else if(shape==='triangle'){for(let s=0;s<3;s++){const a=-Math.PI/2+(s*Math.PI*2)/3;if(s===0)lctx.moveTo(px+Math.cos(a)*rad,py+Math.sin(a)*rad);else lctx.lineTo(px+Math.cos(a)*rad,py+Math.sin(a)*rad);}lctx.closePath();}
else{for(let s=0;s<6;s++){const a=(s*Math.PI*2)/6;if(s===0)lctx.moveTo(px+Math.cos(a)*rad,py+Math.sin(a)*rad);else lctx.lineTo(px+Math.cos(a)*rad,py+Math.sin(a)*rad);}lctx.closePath();}
};
for(const c of lChroma){
c.x+=c.vx*dt;c.y+=c.vy*dt;
if(c.x<46||c.x>w-46)c.vx*=-1;
if(c.y<132||c.y>h-138)c.vy*=-1;
drawPoly(c.x,c.y,c.r+4,c.shape);lctx.fillStyle='rgba(2,6,14,0.88)';lctx.fill();
drawPoly(c.x,c.y,c.r,c.shape);lctx.fillStyle=c.hex;lctx.fill();
lctx.strokeStyle='#ffffff';lctx.lineWidth=2.6;lctx.stroke();
drawPoly(c.x,c.y,c.r*0.42,c.shape);lctx.fillStyle=c.dark;lctx.fill();
}
lctx.restore();
}else if(modeNow==='memory_echo'){
const rad=Math.min(w,h)*0.27;
lctx.save();
lctx.strokeStyle='rgba(255,255,255,0.18)';lctx.lineWidth=2;lctx.beginPath();
for(let i=0;i<=6;i++){const a=(i/6)*Math.PI*2-Math.PI/2;const px=cx+Math.cos(a)*rad,py=cy+Math.sin(a)*rad;if(i===0)lctx.moveTo(px,py);else lctx.lineTo(px,py);}
lctx.stroke();
lctx.fillStyle='rgba(2,6,14,0.84)';lctx.beginPath();lctx.arc(cx,cy,56,0,Math.PI*2);lctx.fill();
lctx.strokeStyle=_lEcho.phase==='input'?'#34d399':'#a78bfa';lctx.lineWidth=2.6;lctx.stroke();
lctx.fillStyle='#ffffff';lctx.font='900 13px Inter, sans-serif';lctx.textAlign='center';lctx.textBaseline='middle';
lctx.fillText(_lEcho.phase==='show'?'WATCH...':(_lEcho.phase==='input'?'YOUR TURN':'READY'),cx,cy-9);
lctx.fillStyle='#cbd5e1';lctx.font='800 11px ui-monospace, monospace';
lctx.fillText(`ROUND ${_lEcho.round} · ${_lEcho.step}/${_lEcho.seq.length}`,cx,cy+11);
const nowPerf=performance.now();
for(let i=0;i<6;i++){
const a=(i/6)*Math.PI*2-Math.PI/2,nx=cx+Math.cos(a)*rad,ny=cy+Math.sin(a)*rad;
const sp=ECHO_NODES_SPEC[i],lit=(_lEcho.litIdx===i&&nowPerf<_lEcho.litUntil);
lctx.fillStyle='rgba(2,6,14,0.9)';lctx.beginPath();lctx.arc(nx,ny,lit?38:32,0,Math.PI*2);lctx.fill();
lctx.fillStyle=lit?'#ffffff':sp.hex;lctx.globalAlpha=lit?1:0.32;
lctx.beginPath();lctx.arc(nx,ny,lit?34:28,0,Math.PI*2);lctx.fill();lctx.globalAlpha=1;
lctx.strokeStyle=lit?'#ffffff':sp.hex;lctx.lineWidth=lit?4:2.8;
lctx.beginPath();lctx.arc(nx,ny,lit?34:28,0,Math.PI*2);lctx.stroke();
lctx.fillStyle=lit?'#020617':'#f8fafc';lctx.font='900 13px ui-monospace, monospace';
lctx.fillText(sp.label,nx,ny+1);
}
lctx.restore();
}else if(modeNow==='bilateral'){
const padX=Math.max(64,w*0.14),spanW=w-padX*2;
_lBilateral.x+=_lBilateral.dir*0.44*dt;
if(_lBilateral.x>=1){_lBilateral.x=1;_lBilateral.dir=-1;_lBilateral.flashR=1;playLoungeFxTone('bilateral',392.0,0.82);}
if(_lBilateral.x<=0){_lBilateral.x=0;_lBilateral.dir=1;_lBilateral.flashL=1;playLoungeFxTone('bilateral',329.63,-0.82);}
_lBilateral.flashL=Math.max(0,_lBilateral.flashL-2.2*dt);
_lBilateral.flashR=Math.max(0,_lBilateral.flashR-2.2*dt);
const bx=padX+_lBilateral.x*spanW,by=cy;
lctx.save();
lctx.strokeStyle='rgba(2,6,14,0.86)';lctx.lineWidth=16;lctx.lineCap='round';
lctx.beginPath();lctx.moveTo(padX,by);lctx.lineTo(w-padX,by);lctx.stroke();
lctx.strokeStyle='rgba(52,211,153,0.45)';lctx.lineWidth=4;
lctx.beginPath();lctx.moveTo(padX,by);lctx.lineTo(w-padX,by);lctx.stroke();
[[padX,'L',_lBilateral.flashL],[w-padX,'R',_lBilateral.flashR]].forEach(([ex,lbl,fl])=>{
lctx.fillStyle=fl>0.15?'#34d399':'rgba(2,6,14,0.9)';
lctx.beginPath();lctx.arc(ex,by,30+fl*8,0,Math.PI*2);lctx.fill();
lctx.strokeStyle='#34d399';lctx.lineWidth=3;lctx.stroke();
lctx.fillStyle=fl>0.15?'#020617':'#f8fafc';lctx.font='900 14px ui-monospace, monospace';lctx.textAlign='center';lctx.textBaseline='middle';
lctx.fillText(lbl,ex,by+1);
});
lctx.fillStyle='rgba(2,6,14,0.9)';lctx.beginPath();lctx.arc(bx,by,24,0,Math.PI*2);lctx.fill();
lctx.fillStyle='#ffffff';lctx.beginPath();lctx.arc(bx,by,18,0,Math.PI*2);lctx.fill();
lctx.strokeStyle='#2dd4bf';lctx.lineWidth=4;lctx.stroke();
lctx.restore();
}else if(modeNow==='spatial_weave'){
if(!_lWeave.nodes.length)spawnConstellationPuzzle(w,h);
lctx.save();
if(_lWeave.nextNum>1&&_lWeave.nextNum<=_lWeave.nodes.length){
const prev=_lWeave.nodes.find(p=>p.num===_lWeave.nextNum-1),nxt=_lWeave.nodes.find(p=>p.num===_lWeave.nextNum);
if(prev&&nxt){lctx.setLineDash([6,6]);lctx.strokeStyle='rgba(148,163,184,0.45)';lctx.lineWidth=2;lctx.beginPath();lctx.moveTo(prev.x,prev.y);lctx.lineTo(nxt.x,nxt.y);lctx.stroke();lctx.setLineDash([]);}
}
for(const ln of _lWeave.completedLines){
lctx.strokeStyle=ln.hex||'#60a5fa';lctx.lineWidth=5;lctx.lineCap='round';
lctx.beginPath();lctx.moveTo(ln.x1,ln.y1);lctx.lineTo(ln.x2,ln.y2);lctx.stroke();
lctx.strokeStyle='#ffffff';lctx.lineWidth=1.8;
lctx.beginPath();lctx.moveTo(ln.x1,ln.y1);lctx.lineTo(ln.x2,ln.y2);lctx.stroke();
}
lctx.textAlign='center';lctx.textBaseline='middle';
for(const nd of _lWeave.nodes){
const isNext=(nd.num===_lWeave.nextNum);
const rr=isNext?(26+Math.sin(ts*0.007)*3):22;
lctx.fillStyle='rgba(2,6,14,0.92)';lctx.beginPath();lctx.arc(nd.x,nd.y,rr+4,0,Math.PI*2);lctx.fill();
lctx.fillStyle=nd.hit?nd.hex:(isNext?'#ffffff':'rgba(30,41,59,0.92)');
lctx.beginPath();lctx.arc(nd.x,nd.y,rr,0,Math.PI*2);lctx.fill();
lctx.strokeStyle=isNext?'#fde047':nd.hex;lctx.lineWidth=isNext?3.8:2.4;lctx.stroke();
lctx.fillStyle=(nd.hit||isNext)?'#020617':'#f8fafc';lctx.font='900 14px ui-monospace, monospace';
lctx.fillText(String(nd.num),nd.x,nd.y+1);
}
lctx.restore();
}else if(modeNow==='beat_rings'){
if(lBeatRings.length<4&&Math.random()<1.35*dt){
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const ni=Math.floor(Math.random()*scObj.notes.length);
lBeatRings.push({x:96+Math.random()*Math.max(100,w-192),y:135+Math.random()*Math.max(100,h-290),targetR:30,curR:108,spd:52,freq:scObj.notes[ni],hex:['#fb923c','#facc15','#22d3ee','#f472b6'][ni%4]});
}
lctx.save();
for(let i=lBeatRings.length-1;i>=0;i--){
const br=lBeatRings[i];br.curR-=br.spd*dt;
if(br.curR<br.targetR-16){lBeatRings.splice(i,1);continue;}
const sweet=Math.abs(br.curR-br.targetR)<=14;
lctx.fillStyle='rgba(2,6,14,0.88)';lctx.beginPath();lctx.arc(br.x,br.y,br.targetR+3,0,Math.PI*2);lctx.fill();
lctx.strokeStyle=sweet?'#fde047':'#ffffff';lctx.lineWidth=sweet?4.2:2.6;
lctx.beginPath();lctx.arc(br.x,br.y,br.targetR,0,Math.PI*2);lctx.stroke();
lctx.strokeStyle=sweet?'#fde047':br.hex;lctx.lineWidth=3.4;
lctx.beginPath();lctx.arc(br.x,br.y,Math.max(4,br.curR),0,Math.PI*2);lctx.stroke();
lctx.fillStyle=sweet?'#fde047':'#e2e8f0';lctx.font='900 10px ui-monospace, monospace';lctx.textAlign='center';lctx.textBaseline='middle';
lctx.fillText(sweet?'NOW!':'TAP',br.x,br.y+1);
}
lctx.restore();
}else if(modeNow==='ripple'){
if(!lKoi.length)resetModeEntities('ripple',w,h);
lctx.save();
for(const k of lKoi){
if(lRipples.length){
const tgt=lRipples[lRipples.length-1];
const dx=tgt.x-k.x,dy=tgt.y-k.y,d=Math.max(1,Math.hypot(dx,dy));
k.vx+=(dx/d)*46*dt;k.vy+=(dy/d)*46*dt;
}
const sp=Math.hypot(k.vx,k.vy);
if(sp>78){k.vx=(k.vx/sp)*78;k.vy=(k.vy/sp)*78;}
if(sp<22){k.vx+=Math.cos(k.ang)*18*dt;k.vy+=Math.sin(k.ang)*18*dt;}
k.x+=k.vx*dt;k.y+=k.vy*dt;
if(k.x<-30)k.x=w+30;if(k.x>w+30)k.x=-30;if(k.y<-30)k.y=h+30;if(k.y>h+30)k.y=-30;
k.ang=Math.atan2(k.vy,k.vx);
lctx.save();lctx.translate(k.x,k.y);lctx.rotate(k.ang);
const wag=Math.sin(ts*0.008+k.len)*5;
lctx.fillStyle=k.hex;lctx.strokeStyle='#ffffff';lctx.lineWidth=1.4;
lctx.beginPath();lctx.ellipse(0,0,k.len*0.58,k.len*0.24,0,0,Math.PI*2);lctx.fill();lctx.stroke();
lctx.beginPath();lctx.moveTo(-k.len*0.5,0);lctx.lineTo(-k.len*0.95,wag-6);lctx.lineTo(-k.len*0.95,wag+6);lctx.closePath();lctx.fill();
lctx.restore();
}
lctx.restore();
}else if(modeNow==='gravity'&&lPtrDown){
lctx.save();
for(let r=1;r<=3;r++){
lctx.strokeStyle=`rgba(165,180,252,${(0.7-r*0.18).toFixed(2)})`;lctx.lineWidth=2.2;
lctx.beginPath();lctx.arc(lPtrX,lPtrY,r*34+Math.sin(ts*0.006+r)*5,0,Math.PI*2);lctx.stroke();
}
lctx.restore();
}else if(modeNow==='photons'){
if(lPrisms.length<6&&Math.random()<1.8*dt){
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const ni=Math.floor(Math.random()*scObj.notes.length);
const cols=['#facc15','#22d3ee','#f472b6','#34d399','#c084fc'];
lPrisms.push({x:76+Math.random()*Math.max(100,w-152),y:125+Math.random()*Math.max(100,h-275),vx:(Math.random()-0.5)*54,vy:(Math.random()-0.5)*54,r:26,rot:Math.random()*Math.PI,hex:cols[ni%cols.length],freq:scObj.notes[ni]});
}
lctx.save();
for(const pr of lPrisms){
pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.rot+=1.5*dt;
if(pr.x<42||pr.x>w-42)pr.vx*=-1;
if(pr.y<118||pr.y>h-138)pr.vy*=-1;
lctx.save();lctx.translate(pr.x,pr.y);lctx.rotate(pr.rot);
lctx.fillStyle='rgba(2,6,14,0.88)';lctx.beginPath();lctx.moveTo(0,-pr.r-4);lctx.lineTo(pr.r+4,0);lctx.lineTo(0,pr.r+4);lctx.lineTo(-pr.r-4,0);lctx.closePath();lctx.fill();
lctx.fillStyle=pr.hex;lctx.globalAlpha=0.32;lctx.beginPath();lctx.moveTo(0,-pr.r);lctx.lineTo(pr.r,0);lctx.lineTo(0,pr.r);lctx.lineTo(-pr.r,0);lctx.closePath();lctx.fill();lctx.globalAlpha=1;
lctx.strokeStyle='#ffffff';lctx.lineWidth=2.6;lctx.stroke();
lctx.strokeStyle=pr.hex;lctx.lineWidth=1.6;lctx.beginPath();lctx.moveTo(0,-pr.r);lctx.lineTo(0,pr.r);lctx.moveTo(-pr.r,0);lctx.lineTo(pr.r,0);lctx.stroke();
lctx.restore();
}
lctx.restore();
}else if(modeNow==='somatic_scan'){
const padX=Math.max(20,w*0.06),gap=10,zw=(w-padX*2-gap*4)/5,zh=Math.min(270,h*0.44),zy=cy-zh*0.5;
lctx.save();lctx.textAlign='center';lctx.textBaseline='middle';
for(let i=0;i<5;i++){
const z=SOMATIC_ZONES[i],zx=padX+i*(zw+gap);
let activeNow=false;
for(const pt of _loungePtrs.values()){if(pt.x>=zx&&pt.x<=zx+zw&&pt.y>=zy&&pt.y<=zy+zh)activeNow=true;}
_lSomatic[i]=activeNow?Math.min(1,_lSomatic[i]+0.52*dt):Math.max(0,_lSomatic[i]-0.08*dt);
lctx.fillStyle='rgba(2,6,14,0.84)';lctx.beginPath();lctx.roundRect(zx,zy,zw,zh,16);lctx.fill();
const fillH=zh*_lSomatic[i];
if(fillH>2){
lctx.fillStyle=z.hex;lctx.globalAlpha=0.38;
lctx.beginPath();lctx.roundRect(zx+2,zy+zh-fillH+2,zw-4,Math.max(4,fillH-4),14);lctx.fill();lctx.globalAlpha=1;
}
lctx.strokeStyle=activeNow?'#ffffff':z.hex;lctx.lineWidth=activeNow?3.2:2;
lctx.beginPath();lctx.roundRect(zx,zy,zw,zh,16);lctx.stroke();
lctx.fillStyle='#ffffff';lctx.font='900 18px Inter, sans-serif';lctx.fillText(z.icon,zx+zw*0.5,zy+34);
lctx.font='800 12px Inter, sans-serif';lctx.fillText(z.label,zx+zw*0.5,zy+60);
lctx.fillStyle='rgba(226,232,240,0.76)';lctx.font='600 10px Inter, sans-serif';lctx.fillText(z.sub,zx+zw*0.5,zy+80);
lctx.fillStyle=z.hex;lctx.font='900 12px ui-monospace, monospace';lctx.fillText(Math.round(_lSomatic[i]*100)+'%',zx+zw*0.5,zy+zh-22);
}
lctx.restore();
}else if(modeNow==='zen_breakout'){
if(!_lBreak.bricks.length)_initV30Breakout(w,h,(_lBreak.level||1)+1);
const py=h-88,tierSpd=(V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow).spd;
_lBreak.bx+=_lBreak.bvx*dt;_lBreak.by+=_lBreak.bvy*dt;
if(_lBreak.bx<16){_lBreak.bx=16;_lBreak.bvx=Math.abs(_lBreak.bvx);}
if(_lBreak.bx>w-16){_lBreak.bx=w-16;_lBreak.bvx=-Math.abs(_lBreak.bvx);}
if(_lBreak.by<68){_lBreak.by=68;_lBreak.bvy=Math.abs(_lBreak.bvy);}
if(_lBreak.bvy>0&&_lBreak.by>=py-12&&_lBreak.by<=py+14&&Math.abs(_lBreak.bx-_lBreak.px)<=_lBreak.pw*0.56){
const rel=(_lBreak.bx-_lBreak.px)/Math.max(1,_lBreak.pw*0.5);
const spd=Math.min(460*tierSpd,Math.hypot(_lBreak.bvx,_lBreak.bvy)*1.02);
_lBreak.bvx=rel*spd*0.86;_lBreak.bvy=-Math.max(180*tierSpd,Math.sqrt(Math.max(100,spd*spd-_lBreak.bvx*_lBreak.bvx)));
tactileTick('tap');playLoungeFxTone('echo',329.63,rel*0.6);lRipples.push({x:_lBreak.bx,y:py,r:8,maxR:90,a:0.8,hex:'#00f5c8'});
}
if(_lBreak.by>h+20){
lStreak=0;_lBreak.bx=_lBreak.px;_lBreak.by=py-22;_lBreak.bvx=(Math.random()<0.5?-1:1)*200*tierSpd;_lBreak.bvy=-240*tierSpd;
spawnLoungePopup(w*0.5,h*0.6,'↻ NEW BALL','#38b6ff');renderLoungeHud();
}
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
for(let i=_lBreak.bricks.length-1;i>=0;i--){
const b=_lBreak.bricks[i];
if(_lBreak.bx+10>b.x&&_lBreak.bx-10<b.x+b.w&&_lBreak.by+10>b.y&&_lBreak.by-10<b.y+b.h){
_lBreak.bvy*=-1;b.hp--;
if(b.hp<=0){
lStreak++;const pts=awardV30LoungeScore(15,'zen_breakout');
playLoungeFxTone('prism',scObj.notes[b.noteIdx%scObj.notes.length]||440,(b.x/Math.max(1,w))*1.2-0.6);
spawnLoungeShards(b.x+b.w*0.5,b.y+b.h*0.5,b.hex,10);
spawnLoungePopup(b.x+b.w*0.5,b.y,`+${pts}`,b.hex);
_lBreak.bricks.splice(i,1);renderLoungeHud();
}
break;
}
}
lctx.save();
for(const b of _lBreak.bricks){
lctx.fillStyle=b.hex;lctx.globalAlpha=b.hp>1?0.95:0.78;
lctx.beginPath();lctx.roundRect(b.x,b.y,b.w,b.h,7);lctx.fill();
lctx.globalAlpha=1;lctx.strokeStyle='#ffffff';lctx.lineWidth=b.hp>1?2.2:1.2;lctx.stroke();
}
const pGrad=lctx.createLinearGradient(_lBreak.px-_lBreak.pw*0.5,py,_lBreak.px+_lBreak.pw*0.5,py);
pGrad.addColorStop(0,'#00f5c8');pGrad.addColorStop(1,'#38b6ff');
lctx.fillStyle=pGrad;lctx.beginPath();lctx.roundRect(_lBreak.px-_lBreak.pw*0.5,py-7,_lBreak.pw,14,999);lctx.fill();
lctx.strokeStyle='#ffffff';lctx.lineWidth=1.8;lctx.stroke();
lctx.fillStyle='#ffffff';lctx.shadowColor='#00f5c8';lctx.shadowBlur=16;
lctx.beginPath();lctx.arc(_lBreak.bx,_lBreak.by,9.5,0,Math.PI*2);lctx.fill();
lctx.restore();
}else if(modeNow==='comet_dodge'){
const tierSpd=(V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow).spd;
_lComet.spawnT-=dt;
if(_lComet.spawnT<=0){
_lComet.spawnT=Math.max(0.7,1.45/tierSpd);
const gapW=Math.min(185,Math.max(118,w*0.26));
const gx=gapW*0.6+Math.random()*Math.max(60,w-gapW*1.2);
_lComet.gates.push({y:-24,gx,gapW,passed:false,hex:'#38b6ff'});
_lComet.stars.push({x:gx+(Math.random()-0.5)*gapW*0.5,y:-24,r:12,hex:'#ffc53d'});
}
const fallSpd=185*tierSpd;
lctx.save();
for(let i=_lComet.gates.length-1;i>=0;i--){
const g=_lComet.gates[i];g.y+=fallSpd*dt;
lctx.fillStyle='rgba(56,182,255,0.22)';lctx.strokeStyle='#38b6ff';lctx.lineWidth=2.5;
const lw=Math.max(0,g.gx-g.gapW*0.5),rx=g.gx+g.gapW*0.5;
if(lw>2){lctx.beginPath();lctx.roundRect(0,g.y-8,lw,16,8);lctx.fill();lctx.stroke();}
if(rx<w-2){lctx.beginPath();lctx.roundRect(rx,g.y-8,w-rx,16,8);lctx.fill();lctx.stroke();}
if(!g.passed&&Math.abs(g.y-_lComet.y)<18){
if(Math.abs(_lComet.x-g.gx)<=g.gapW*0.52){
g.passed=true;lStreak++;const pts=awardV30LoungeScore(18,'comet_dodge');
playLoungeFxTone('echo',440+Math.min(240,lStreak*18),0);spawnLoungePopup(g.gx,g.y-18,`☄️ GATE +${pts}`,'#00f5c8');renderLoungeHud();
}else{
g.passed=true;lStreak=0;lRipples.push({x:_lComet.x,y:_lComet.y,r:10,maxR:120,a:0.8,hex:'#ff4d7d'});renderLoungeHud();
}
}
if(g.y>h+40)_lComet.gates.splice(i,1);
}
for(let i=_lComet.stars.length-1;i>=0;i--){
const st=_lComet.stars[i];st.y+=fallSpd*dt;
lctx.fillStyle=st.hex;lctx.beginPath();lctx.arc(st.x,st.y,st.r,0,Math.PI*2);lctx.fill();
lctx.strokeStyle='#ffffff';lctx.lineWidth=1.8;lctx.stroke();
if(Math.hypot(st.x-_lComet.x,st.y-_lComet.y)<st.r+22){
lStreak++;const pts=awardV30LoungeScore(25,'comet_dodge');
playLoungeFxTone('orb_gold',659.25,0);spawnLoungeShards(st.x,st.y,'#ffc53d',10);
spawnLoungePopup(st.x,st.y-16,`★ +${pts}`,'#ffc53d');_lComet.stars.splice(i,1);renderLoungeHud();
}else if(st.y>h+30)_lComet.stars.splice(i,1);
}
lctx.fillStyle='#00f5c8';lctx.strokeStyle='#ffffff';lctx.lineWidth=2.4;
lctx.beginPath();lctx.moveTo(_lComet.x,_lComet.y-18);lctx.lineTo(_lComet.x+16,_lComet.y+14);lctx.lineTo(_lComet.x,_lComet.y+6);lctx.lineTo(_lComet.x-16,_lComet.y+14);lctx.closePath();lctx.fill();lctx.stroke();
lctx.restore();
}else if(modeNow==='pulse_lanes'){
const padX=Math.max(24,w*0.14),lw=(w-padX*2)/4,strikeY=h-118;
const lanePal=['#00f5c8','#38b6ff','#e879f9','#ffc53d'];
const tierSpd=(V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow).spd;
_lLanes.spawnT-=dt;
if(_lLanes.spawnT<=0){
_lLanes.spawnT=Math.max(0.32,(0.72-Math.min(0.24,lStreak*0.008))/tierSpd);
_lLanes.notes.push({lane:Math.floor(Math.random()*4),y:68});
}
lctx.save();
for(let l=0;l<4;l++){
const lx=padX+l*lw;
_lLanes.flash[l]=Math.max(0,(_lLanes.flash[l]||0)-dt*3.5);
lctx.fillStyle=`rgba(255,255,255,${0.03+_lLanes.flash[l]*0.16})`;
lctx.fillRect(lx+3,64,lw-6,h-150);
lctx.strokeStyle=lanePal[l];lctx.globalAlpha=0.42+_lLanes.flash[l]*0.55;lctx.lineWidth=2;
lctx.beginPath();lctx.roundRect(lx+8,strikeY-16,lw-16,32,12);lctx.stroke();lctx.globalAlpha=1;
}
lctx.strokeStyle='rgba(255,255,255,0.65)';lctx.lineWidth=2;lctx.beginPath();lctx.moveTo(padX,strikeY);lctx.lineTo(w-padX,strikeY);lctx.stroke();
const noteSpd=260*tierSpd;
for(let i=_lLanes.notes.length-1;i>=0;i--){
const n=_lLanes.notes[i];n.y+=noteSpd*dt;
const nx=padX+(n.lane+0.5)*lw,col=lanePal[n.lane];
lctx.fillStyle=col;lctx.beginPath();lctx.roundRect(nx-lw*0.36,n.y-12,lw*0.72,24,999);lctx.fill();
lctx.strokeStyle='#ffffff';lctx.lineWidth=2;lctx.stroke();
if(n.y>strikeY+64){_lLanes.notes.splice(i,1);lStreak=0;renderLoungeHud();}
}
lctx.restore();
}else if(modeNow==='chain_nova'){
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
lctx.save();
for(const o of _lNova.orbs){
o.x+=o.vx*dt;o.y+=o.vy*dt;
if(o.x<28||o.x>w-28)o.vx*=-1;
if(o.y<78||o.y>h-96)o.vy*=-1;
lctx.fillStyle=o.hex;lctx.beginPath();lctx.arc(o.x,o.y,o.r,0,Math.PI*2);lctx.fill();
lctx.strokeStyle='#ffffff';lctx.lineWidth=2;lctx.stroke();
}
for(let i=_lNova.waves.length-1;i>=0;i--){
const wv=_lNova.waves[i];
wv.r=Math.min(wv.maxR,wv.r+145*dt);wv.life-=dt;
lctx.fillStyle=wv.hex;lctx.globalAlpha=Math.max(0,Math.min(0.32,wv.life*0.26));
lctx.beginPath();lctx.arc(wv.x,wv.y,wv.r,0,Math.PI*2);lctx.fill();
lctx.globalAlpha=Math.max(0,Math.min(0.95,wv.life*0.85));lctx.strokeStyle=wv.hex;lctx.lineWidth=2.6;lctx.stroke();lctx.globalAlpha=1;
for(let j=_lNova.orbs.length-1;j>=0;j--){
const o=_lNova.orbs[j];
if(Math.hypot(o.x-wv.x,o.y-wv.y)<=wv.r+o.r){
_lNova.chainCount++;lStreak++;
const pts=awardV30LoungeScore(12+_lNova.chainCount*4,'chain_nova');
playLoungeFxTone('echo',scObj.notes[o.noteIdx%scObj.notes.length]||440,0);
spawnLoungeShards(o.x,o.y,o.hex,8);
spawnLoungePopup(o.x,o.y-16,`💥 ×${_lNova.chainCount} +${pts}`,o.hex);
_lNova.waves.push({x:o.x,y:o.y,r:10,maxR:wv.maxR*0.92,life:1.15,hex:o.hex});
_lNova.orbs.splice(j,1);renderLoungeHud();
}
}
if(wv.life<=0)_lNova.waves.splice(i,1);
}
if(!_lNova.waveReady&&_lNova.waves.length===0){
_initV30Nova(w,h,(_lNova.round||1)+1);
}
lctx.restore();
}else if(modeNow==='laser_mirror'){
lctx.save();
let rx=_lLaser.src.x,ry=_lLaser.src.y,dx=1,dy=0,hitTarget=false;
const pts=[{x:rx,y:ry}];
for(let bounce=0;bounce<6;bounce++){
let bestT=9999,hitM=null,tHit=false;
const toTx=_lLaser.target.x-rx,toTy=_lLaser.target.y-ry,proj=toTx*dx+toTy*dy;
if(proj>10){
const perp=Math.hypot(toTx-dx*proj,toTy-dy*proj);
if(perp<28&&proj<bestT){bestT=proj;tHit=true;hitM=null;}
}
for(const m of _lLaser.mirrors){
const mx=m.x-rx,my=m.y-ry,p=mx*dx+my*dy;
if(p>14&&p<bestT){
const d=Math.hypot(mx-dx*p,my-dy*p);
if(d<32){bestT=p;hitM=m;tHit=false;}
}
}
if(tHit){
pts.push({x:_lLaser.target.x,y:_lLaser.target.y});hitTarget=true;break;
}else if(hitM){
rx=hitM.x;ry=hitM.y;pts.push({x:rx,y:ry});
const rad=hitM.ang*Math.PI/180,nx=-Math.sin(rad),ny=Math.cos(rad);
const dot=dx*nx+dy*ny;dx=dx-2*dot*nx;dy=dy-2*dot*ny;
const ln=Math.hypot(dx,dy)||1;dx/=ln;dy/=ln;
}else{
pts.push({x:rx+dx*w,y:ry+dy*h});break;
}
}
lctx.strokeStyle=hitTarget?'#00f5c8':'#22d3ee';lctx.lineWidth=hitTarget?4.5:3;lctx.shadowColor='#00f5c8';lctx.shadowBlur=14;
lctx.beginPath();pts.forEach((p,idx)=>idx?lctx.lineTo(p.x,p.y):lctx.moveTo(p.x,p.y));lctx.stroke();lctx.shadowBlur=0;
lctx.fillStyle='#38b6ff';lctx.beginPath();lctx.arc(_lLaser.src.x,_lLaser.src.y,14,0,Math.PI*2);lctx.fill();
lctx.fillStyle=hitTarget?'#00f5c8':'#ffc53d';lctx.beginPath();lctx.arc(_lLaser.target.x,_lLaser.target.y,22,0,Math.PI*2);lctx.fill();
lctx.strokeStyle='#ffffff';lctx.lineWidth=2.5;lctx.stroke();
for(const m of _lLaser.mirrors){
const rad=m.ang*Math.PI/180;
lctx.save();lctx.translate(m.x,m.y);lctx.rotate(rad);
lctx.fillStyle='rgba(255,255,255,0.14)';lctx.beginPath();lctx.arc(0,0,28,0,Math.PI*2);lctx.fill();
lctx.strokeStyle='#ffffff';lctx.lineWidth=5;lctx.beginPath();lctx.moveTo(-24,0);lctx.lineTo(24,0);lctx.stroke();
lctx.strokeStyle='#22d3ee';lctx.lineWidth=2.5;lctx.stroke();
lctx.restore();
}
if(hitTarget){
_lLaser.charge+=dt*1.8;
if(_lLaser.charge>=1){
lStreak++;_lLaser.solved++;const ptsG=awardV30LoungeScore(45,'laser_mirror');
playLoungeFxTone('orb_gold',659.25,0);spawnLoungeShards(_lLaser.target.x,_lLaser.target.y,'#00f5c8',18);
spawnLoungePopup(_lLaser.target.x,_lLaser.target.y-30,`🔆 BEAM LOCKED +${ptsG}`,'#00f5c8');
_initV30Laser(w,h);renderLoungeHud();
}
}else _lLaser.charge=Math.max(0,_lLaser.charge-dt*0.8);
lctx.restore();
}else if(modeNow==='harmonic_catcher'){
const tierSpd=(V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow).spd;
const cyCatch=h-94;
_lCatch.spawnT-=dt;
if(_lCatch.spawnT<=0){
_lCatch.spawnT=Math.max(0.32,0.72/tierSpd);
const bad=Math.random()<0.22;
_lCatch.items.push({x:32+Math.random()*Math.max(60,w-64),y:64,vy:(175+Math.random()*95)*tierSpd,bad,noteIdx:Math.floor(Math.random()*8),hex:bad?'#ff4d7d':(['#00f5c8','#38b6ff','#ffc53d','#e879f9'][Math.floor(Math.random()*4)])});
}
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
lctx.save();
for(let i=_lCatch.items.length-1;i>=0;i--){
const it=_lCatch.items[i];it.y+=it.vy*dt;
lctx.fillStyle=it.hex;
if(it.bad){lctx.beginPath();lctx.roundRect(it.x-11,it.y-11,22,22,4);lctx.fill();}
else{lctx.beginPath();lctx.arc(it.x,it.y,13,0,Math.PI*2);lctx.fill();lctx.strokeStyle='#ffffff';lctx.lineWidth=2;lctx.stroke();}
if(Math.abs(it.y-cyCatch)<22&&Math.abs(it.x-_lCatch.x)<_lCatch.w*0.56){
if(it.bad){lStreak=0;playLoungeFxTone('bubble',140,0);spawnLoungePopup(it.x,cyCatch-24,'STATIC','#ff4d7d');}
else{lStreak++;const pts=awardV30LoungeScore(16,'harmonic_catcher');playLoungeFxTone('echo',scObj.notes[it.noteIdx%scObj.notes.length]||440,0);spawnLoungeShards(it.x,cyCatch,it.hex,8);spawnLoungePopup(it.x,cyCatch-22,`🎼 +${pts}`,it.hex);}
_lCatch.items.splice(i,1);renderLoungeHud();continue;
}
if(it.y>h+24)_lCatch.items.splice(i,1);
}
const cGrad=lctx.createLinearGradient(_lCatch.x-_lCatch.w*0.5,cyCatch,_lCatch.x+_lCatch.w*0.5,cyCatch);
cGrad.addColorStop(0,'#00f5c8');cGrad.addColorStop(1,'#a78bfa');
lctx.fillStyle=cGrad;lctx.beginPath();lctx.roundRect(_lCatch.x-_lCatch.w*0.5,cyCatch-8,_lCatch.w,16,999);lctx.fill();
lctx.strokeStyle='#ffffff';lctx.lineWidth=2;lctx.stroke();
lctx.restore();
}else if(modeNow==='orbit_slingshot'){
const tierSpd=(V30_TIER_CFG[_v30LoungeTier]||V30_TIER_CFG.flow).spd;
const o=_lVault.orb;
if(!o.flying){
const rg=_lVault.rings[o.ringIdx];
if(rg){o.ang+=rg.spd*tierSpd*dt;o.x=rg.x+Math.cos(o.ang)*rg.r;o.y=rg.y+Math.sin(o.ang)*rg.r;}
}else{
o.x+=o.vx*dt;o.y+=o.vy*dt;
const nextIdx=(o.ringIdx+1)%_lVault.rings.length;
const trg=_lVault.rings[nextIdx];
if(trg&&Math.hypot(o.x-trg.x,o.y-trg.y)<=trg.r+14){
o.flying=false;o.ringIdx=nextIdx;o.ang=Math.atan2(o.y-trg.y,o.x-trg.x);
lStreak++;_lVault.cleared++;const pts=awardV30LoungeScore(28,'orbit_slingshot');
playLoungeFxTone('orb_gold',523.25+nextIdx*90,0);spawnLoungeShards(o.x,o.y,trg.hex,14);
spawnLoungePopup(trg.x,trg.y-trg.r-14,`🪐 VAULT +${pts}`,trg.hex);
if(nextIdx===_lVault.rings.length-1)_initV30Vault(w,h);
renderLoungeHud();
}else if(o.x<-30||o.x>w+30||o.y<-30||o.y>h+30){
o.flying=false;lStreak=0;renderLoungeHud();
}
}
lctx.save();
_lVault.rings.forEach((rg,idx)=>{
lctx.strokeStyle=rg.hex;lctx.lineWidth=idx===o.ringIdx?3.5:2.2;lctx.globalAlpha=idx===o.ringIdx?0.95:0.55;
lctx.beginPath();lctx.arc(rg.x,rg.y,rg.r,0,Math.PI*2);lctx.stroke();lctx.globalAlpha=1;
});
lctx.fillStyle='#ffffff';lctx.shadowColor='#00f5c8';lctx.shadowBlur=16;
lctx.beginPath();lctx.arc(o.x,o.y,11,0,Math.PI*2);lctx.fill();
lctx.restore();
}else if(modeNow==='grid_pulse'){
_lHex.timer-=dt;
if(_lHex.timer<=0){
lStreak=0;_lHex.timer=_lHex.maxT;_lHex.activeIdx=Math.floor(Math.random()*_lHex.cells.length);renderLoungeHud();
}
lctx.save();
_lHex.cells.forEach((c,idx)=>{
const isAct=idx===_lHex.activeIdx;
lctx.beginPath();
for(let k=0;k<6;k++){const a=Math.PI/3*k-Math.PI/6,px=c.x+Math.cos(a)*c.r,py=c.y+Math.sin(a)*c.r;k?lctx.lineTo(px,py):lctx.moveTo(px,py);}
lctx.closePath();
lctx.fillStyle=isAct?c.hex:'rgba(10,18,34,0.82)';lctx.globalAlpha=isAct?0.42:0.9;lctx.fill();lctx.globalAlpha=1;
lctx.strokeStyle=isAct?'#ffffff':c.hex;lctx.lineWidth=isAct?3.5:1.8;lctx.stroke();
if(isAct){
const frac=Math.max(0,_lHex.timer/Math.max(0.1,_lHex.maxT));
lctx.strokeStyle=c.hex;lctx.lineWidth=4;lctx.beginPath();lctx.arc(c.x,c.y,c.r*0.58,-Math.PI/2,-Math.PI/2+Math.PI*2*frac);lctx.stroke();
}
});
lctx.restore();
}
if(lPopups.length){
lctx.save();lctx.textAlign='center';lctx.textBaseline='middle';lctx.font='900 13px ui-monospace, monospace';
for(let i=lPopups.length-1;i>=0;i--){
const pp=lPopups[i];pp.y+=pp.vy*dt;pp.life-=1.15*dt;
if(pp.life<=0){lPopups.splice(i,1);continue;}
lctx.globalAlpha=Math.min(1,pp.life*1.4);
lctx.fillStyle='rgba(2,6,14,0.82)';
const tw=Math.max(54,pp.text.length*8+16);
lctx.beginPath();lctx.roundRect(pp.x-tw*0.5,pp.y-12,tw,24,999);lctx.fill();
lctx.fillStyle=pp.hex||'#ffffff';
lctx.fillText(pp.text,pp.x,pp.y+1);
}
lctx.restore();
}
if((!loungeCleanHud&&!loungeDrawerOpen)||_loungePtrs.size>0){
const isFull=_loungeOctaveMapMode==='full';
const scObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const noteCount=isFull?13:scObj.notes.length;
const stripW=Math.min(w-28,680),stripH=28,sx=(w-stripW)*0.5,sy=h-(loungeCleanHud?44:108);
const segW=stripW/noteCount;
lctx.save();
lctx.fillStyle='rgba(4,13,22,0.52)';
lctx.beginPath();lctx.roundRect(sx-4,sy-4,stripW+8,stripH+8,10);lctx.fill();
lctx.font='800 10px ui-monospace, monospace';lctx.textAlign='center';lctx.textBaseline='middle';
const activeIdxSet=new Set();
for(const pt of _loungePtrs.values()){if(pt.noteInfo)activeIdxSet.add(pt.noteInfo.idx);}
for(let i=0;i<noteCount;i++){
const lbl=isFull?LOUNGE_OCTAVE_NAMES[i]+(i===12?'+':''):(scObj.labels[i]||String(i+1));
const isSharp=isFull&&lbl.includes('#');
const isAct=activeIdxSet.has(i);
const kx=sx+i*segW+1.5,kw=Math.max(4,segW-3);
lctx.fillStyle=isAct?getOpticColor(world,i/Math.max(1,noteCount-1),0.92,24):(isSharp?'rgba(255,255,255,0.08)':'rgba(255,255,255,0.16)');
lctx.beginPath();lctx.roundRect(kx,sy,kw,stripH,6);lctx.fill();
lctx.fillStyle=isAct?'#031817':'rgba(242,248,246,0.82)';
lctx.fillText(lbl,kx+kw*0.5,sy+stripH*0.5);
}
lctx.restore();
}
if(_loungePtrs.size>0){
lctx.save();
for(const pt of _loungePtrs.values()){
const frac=pt.noteInfo?pt.noteInfo.frac:0.5;
const pulse=pt.held?(24+Math.sin(ts*0.008)*4):14;
lctx.strokeStyle=getOpticColor(world,frac,pt.held?0.95:0.78,24);
lctx.lineWidth=pt.held?2.6:1.8;
lctx.beginPath();lctx.arc(pt.x,pt.y,pulse,0,Math.PI*2);lctx.stroke();
lctx.fillStyle='rgba(255,255,255,0.95)';
lctx.beginPath();lctx.arc(pt.x,pt.y,3.5,0,Math.PI*2);lctx.fill();
if(pt.noteInfo){
const tag=`${pt.noteInfo.label}${pt.held?' · HOLD':''}`;
lctx.font='800 11px ui-monospace, monospace';
lctx.textAlign='center';
lctx.fillStyle='rgba(4,13,22,0.78)';
const tw=Math.max(46,tag.length*7.2+14);
lctx.beginPath();lctx.roundRect(pt.x-tw*0.5,pt.y-pulse-26,tw,20,999);lctx.fill();
lctx.fillStyle='#f8fafc';
lctx.fillText(tag,pt.x,pt.y-pulse-12);
}
}
lctx.restore();
}}
let _bgCacheKey='';let _rafActive=false,_thermalLowDpr=false;function needsActiveCanvasLoop(){if(document.hidden)return false;if(loungeOpen)return true;if(typeof _gamesFsOpen!=='undefined'&&_gamesFsOpen&&(state.gamesSub==='comet'||state.gamesSub==='pong'))return true;if(typeof _wmFsOpen!=='undefined'&&(_wmFsOpen||_calFsOpen||_audioFsOpen||_studioFsOpen))return false;if(document.getElementById('modalBackdrop')?.classList.contains('open'))return false;if((typeof getActiveCometCanvas==='function'&&!!getActiveCometCanvas())||document.getElementById('cometCanvas'))return true;if(typeof getActivePongCanvas==='function'&&!!getActivePongCanvas())return true;if(typeof hasOpaqueMultilayerOpen==='function'&&hasOpaqueMultilayerOpen())return false;return (state.activeTab==='audio'&&!!document.getElementById('studioSpecCanvas'));}function drawStaticAmbientBg(){if(loungeOpen||_morndelVitals.ecoMode)return;const bg=document.getElementById('bgCanvas');if(!bg)return;const world=getWorld(),[pr,pg,pb]=world.rgb;const bgKey=`${window.innerWidth}x${window.innerHeight}:${pr},${pg},${pb}`;if(_bgCacheKey===bgKey)return;_bgCacheKey=bgKey;if(bg.width!==window.innerWidth||bg.height!==window.innerHeight){bg.width=window.innerWidth;bg.height=window.innerHeight;}const bctx=bg.getContext('2d');bctx.clearRect(0,0,bg.width,bg.height);const gr=bctx.createRadialGradient(bg.width*0.18,bg.height*0.1,20,bg.width*0.5,bg.height*0.5,Math.max(bg.width,bg.height)*0.8);gr.addColorStop(0,`rgba(${pr},${pg},${pb},0.16)`);gr.addColorStop(1,'rgba(0,0,0,0)');bctx.fillStyle=gr;bctx.fillRect(0,0,bg.width,bg.height);}function requestMainFrameWake(){drawStaticAmbientBg();if(!_rafActive&&needsActiveCanvasLoop()){_rafActive=true;lastFrameTs=0;requestAnimationFrame(mainFrame);}}function mainFrame(ts){if(!needsActiveCanvasLoop()){_rafActive=false;drawStaticAmbientBg();return;}if(isEcoPowerActive()&&_lastRenderFrameTs&&(ts-_lastRenderFrameTs)<32){requestAnimationFrame(mainFrame);return;}_lastRenderFrameTs=ts;const frameStart=performance.now();const dt=lastFrameTs?Math.min(0.05,(ts-lastFrameTs)/1000):0.016;lastFrameTs=ts;if(!document.hidden){const world=getWorld(),[pr,pg,pb]=world.rgb,opt=getLoungeOptics();const anyLive=isAnyAudioLive();const binCount=analyser?analyser.frequencyBinCount:1024;if(_fftBins.length<binCount){_fftBins=new Uint8Array(binCount);_fftWave=new Uint8Array(binCount);}
let live=false;
if(anyLive){
let realPeak=0;
if(analyser){
analyser.getByteFrequencyData(_fftBins);analyser.getByteTimeDomainData(_fftWave);
for(let k=0,lim=Math.min(binCount,512);k<lim;k+=2){if(_fftBins[k]>realPeak){realPeak=_fftBins[k];if(realPeak>3)break;}}
}
if(realPeak>2){_specSilentFrames=0;live=true;}
else{
_specSilentFrames++;
if((_activeRadioBus==='direct'||_specSilentFrames>=6)&&_isDirectAudioActivelySounding()){
_synthesizeDirectSpectrumFrame(_fftBins,_fftWave,binCount,ts,dt);
live=true;
}else{live=!!analyser;}
}
}else{_specSilentFrames=0;}
const gainMult=opt.gain??1.25;const sr=actx?(actx.sampleRate||48000):48000;sampleLogBands(_fftBins,binCount,sr,_log72,gainMult,live,ts);if(loungeOpen&&['radial_rta','waterfall','harmonic_comb','prism_refract','kaleido'].includes(getEffectiveLoungeViz()))sampleLogBands(_fftBins,binCount,sr,_log128,gainMult,live,ts);let sub=0,low=0,mid=0,high=0,air=0;for(let i=0;i<12;i++)sub+=_log72[i];sub/=12;for(let i=12;i<26;i++)low+=_log72[i];low/=14;for(let i=26;i<46;i++)mid+=_log72[i];mid/=20;for(let i=46;i<60;i++)high+=_log72[i];high/=14;for(let i=60;i<72;i++)air+=_log72[i];air/=12;let rms=0;if(live){let sq=0;for(let i=0;i<256;i++){const d=(_fftWave[i]-128)/128;sq+=d*d;}
rms=Math.sqrt(sq/256);}else{rms=0.12+0.04*Math.sin(ts*0.002);}
const db=live&&rms>0.0005?Math.max(-60,Math.round(20*Math.log10(rms))):-60;if(!loungeOpen&&!_morndelVitals.ecoMode){const bg=document.getElementById('bgCanvas');const bgKey=`${window.innerWidth}x${window.innerHeight}:${pr},${pg},${pb}`;if(_bgCacheKey!==bgKey){_bgCacheKey=bgKey;if(bg.width!==window.innerWidth||bg.height!==window.innerHeight){bg.width=window.innerWidth;bg.height=window.innerHeight;}
const bctx=bg.getContext('2d');bctx.clearRect(0,0,bg.width,bg.height);const gr=bctx.createRadialGradient(bg.width*0.18,bg.height*0.1,20,bg.width*0.5,bg.height*0.5,Math.max(bg.width,bg.height)*0.8);gr.addColorStop(0,`rgba(${pr},${pg},${pb},0.16)`);gr.addColorStop(1,'rgba(0,0,0,0)');bctx.fillStyle=gr;bctx.fillRect(0,0,bg.width,bg.height);}}
const stCv=document.getElementById('studioSpecCanvas');if(stCv&&state.activeTab==='audio'&&!loungeOpen){const sdpr=getOptimalDpr(2.5),sw=Math.max(240,Math.round(stCv.clientWidth||520)),sh=Math.max(120,Math.round(stCv.clientHeight||164));if(stCv.width!==Math.round(sw*sdpr)||stCv.height!==Math.round(sh*sdpr)){stCv.width=Math.round(sw*sdpr);stCv.height=Math.round(sh*sdpr);}const sctx=stCv.getContext('2d');sctx.setTransform(sdpr,0,0,sdpr,0,0);const bgGrad=sctx.createLinearGradient(0,0,sw,sh);bgGrad.addColorStop(0,world.c1||'#020409');bgGrad.addColorStop(1,world.c2||'#0a1426');sctx.fillStyle=bgGrad;sctx.fillRect(0,0,sw,sh);const tSec=ts*0.001,sViz=state.audio.vizMode||'radial_rta',cx=sw*0.5,cy=sh*0.52,energy=Math.min(1.3,(sub*0.55+mid*0.45+(live?0.18:0.06)));const auraG=sctx.createRadialGradient(cx,cy,6,cx,cy,Math.max(sw,sh)*0.55);auraG.addColorStop(0,`rgba(${pr},${pg},${pb},${(0.22+energy*0.20).toFixed(3)})`);auraG.addColorStop(1,'rgba(0,0,0,0)');sctx.fillStyle=auraG;sctx.fillRect(0,0,sw,sh);if(sViz==='radial_rta'){const baseR=Math.min(sw,sh)*0.22,N=56;sctx.lineWidth=2.4;for(let i=0;i<N;i++){const a=(i/N)*Math.PI*2+tSec*0.24,val=_log72[Math.min(71,Math.floor((i/N)*72))],rOut=baseR+8+val*Math.min(sw,sh)*0.26+(live?0:Math.sin(tSec*1.8+i*0.3)*5);sctx.strokeStyle=getOpticColor(world,i/N,0.92,16);sctx.beginPath();sctx.moveTo(cx+Math.cos(a)*baseR,cy+Math.sin(a)*baseR);sctx.lineTo(cx+Math.cos(a)*rOut,cy+Math.sin(a)*rOut);sctx.stroke();}sctx.beginPath();sctx.arc(cx,cy,baseR*(0.84+energy*0.18),0,Math.PI*2);sctx.strokeStyle=`rgba(${pr},${pg},${pb},0.72)`;sctx.lineWidth=1.8;sctx.stroke();}else if(sViz==='aurora'){for(let band=0;band<3;band++){sctx.beginPath();for(let x=0;x<=sw;x+=12){const frac=x/sw,fv=_log72[Math.min(71,Math.floor(frac*71))],y=cy+(band-1)*20+Math.sin(frac*5.5+tSec*(0.7+band*0.25)+band*1.9)*(16+fv*38);if(x===0)sctx.moveTo(x,y);else sctx.lineTo(x,y);}sctx.strokeStyle=getOpticColor(world,band*0.33+0.1,0.78,14);sctx.lineWidth=3.2-band*0.6;sctx.stroke();}}else if(sViz==='cymatics'){const rings=6;for(let k=1;k<=rings;k++){const rad=(k/rings)*Math.min(sw,sh)*0.44,fv=_log72[k*10]||0;sctx.beginPath();for(let s=0;s<=72;s++){const a=(s/72)*Math.PI*2,mod=Math.sin(a*(k+2)+tSec*(k%2?0.8:-0.7))*(4+fv*14),r=rad+mod;const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;if(s===0)sctx.moveTo(px,py);else sctx.lineTo(px,py);}sctx.closePath();sctx.strokeStyle=getOpticColor(world,k/rings,0.82,12);sctx.lineWidth=1.6;sctx.stroke();}}else if(sViz==='dual_scope'){sctx.beginPath();const pts=96;for(let i=0;i<=pts;i++){const frac=i/pts,x=frac*sw,wVal=live?((_fftWave[Math.floor(frac*Math.min(512,binCount-1))]||128)-128)/128:(Math.sin(frac*10+tSec*2.1)*0.22*Math.sin(frac*Math.PI));const y=cy+wVal*(sh*0.42);if(i===0)sctx.moveTo(x,y);else sctx.lineTo(x,y);}sctx.strokeStyle=getOpticColor(world,0.2,0.95,18);sctx.lineWidth=2.6;sctx.stroke();}else if(sViz==='laser_grid'){sctx.strokeStyle=`rgba(${pr},${pg},${pb},0.22)`;sctx.lineWidth=1;for(let g=-6;g<=6;g++){sctx.beginPath();sctx.moveTo(cx+g*14,cy-8);sctx.lineTo(cx+g*sw*0.14,sh);sctx.stroke();}for(let r=1;r<=5;r++){const y=cy+Math.pow(r/5,1.6)*(sh-cy);sctx.beginPath();sctx.moveTo(0,y);sctx.lineTo(sw,y);sctx.stroke();}for(let i=0;i<24;i++){const val=_log72[i*3]||0,x=(i/23)*sw;sctx.strokeStyle=getOpticColor(world,i/23,0.9,14);sctx.lineWidth=2;sctx.beginPath();sctx.moveTo(x,cy);sctx.lineTo(x,cy-10-val*(sh*0.44));sctx.stroke();}}else{const bars=64,bw=(sw-20)/bars;for(let i=0;i<bars;i++){const val=_log72[Math.min(71,Math.floor((i/bars)*72))];_studioPeak64[i]=Math.max(val,_studioPeak64[i]-0.45*dt);const idleWave=live?0:(0.08+0.07*Math.sin(tSec*2.2+i*0.22));const bh=Math.max(4,(val+idleWave)*(sh-54)),frac=i/(bars-1);sctx.fillStyle=getOpticColor(world,frac,0.90,14);sctx.beginPath();sctx.roundRect(10+i*bw+1,sh-bh-28,Math.max(2.5,bw-2.5),bh,2.5);sctx.fill();sctx.fillStyle='rgba(255,255,255,0.92)';sctx.fillRect(10+i*bw+1,sh-Math.max(val,idleWave)*(sh-54)-31,Math.max(2.5,bw-2.5),2);}}}
const pCv=typeof getActivePongCanvas==='function'?getActivePongCanvas():document.getElementById('pongCanvas');if(pCv&&!loungeOpen){try{drawPongFrame(pCv,ts,dt,true);}catch(_){}}
if(!loungeOpen&&((typeof getActiveCometCanvas==='function'&&getActiveCometCanvas())||document.getElementById('cometCanvas'))&&typeof tickAndDrawCometArcade==='function'){tickAndDrawCometArcade(dt);}
if(loungeOpen){const dpr=getOptimalDpr(2),w=_loungeW||window.innerWidth,h=_loungeH||window.innerHeight;if(lCv.width!==Math.round(w*dpr)||lCv.height!==Math.round(h*dpr)){lCv.width=Math.round(w*dpr);lCv.height=Math.round(h*dpr);}
const lctx=lCv.getContext('2d');lctx.setTransform(dpr,0,0,dpr,0,0);drawLoungeOpticalScene(lctx,w,h,ts,dt,world,live,_log72,{sub,low,mid,high,air,rms,db});if(ts-lastTelemetryTs>65){lastTelemetryTs=ts;const eSub=document.getElementById('lmSub'),eMid=document.getElementById('lmMid'),eAir=document.getElementById('lmAir'),eDb=document.getElementById('lmDb');if(eSub)eSub.style.width=Math.round(Math.min(1,sub*1.15)*100)+'%';if(eMid)eMid.style.width=Math.round(Math.min(1,mid*1.2)*100)+'%';if(eAir)eAir.style.width=Math.round(Math.min(1,(high+air)*0.7)*100)+'%';if(eDb)eDb.textContent=live?`${db} dB`:'IDLE';}
if(opt.autoCycle&&ts-lastAutoCycleTs>20000){lastAutoCycleTs=ts;cycleViz();}}
const elapsed=performance.now()-frameStart;recordFrameRenderTime(elapsed,dt);if(elapsed>14.5)_thermalLowDpr=true;else if(elapsed<6.5&&_morndelVitals.frameIdx===0)_thermalLowDpr=false;}
if(needsActiveCanvasLoop())requestAnimationFrame(mainFrame);else _rafActive=false;}
function setTheme(id){tactileTick('tap');state.theme=id;applyPrefs();saveState();renderNavs();}
function toggleClockFmt(){tactileTick('tap');state.clock24h=!state.clock24h;saveState();tickClock();}
function toggleStillness(){tactileTick('tap');state.stillness=!state.stillness;document.body.classList.toggle('stillness-mode',state.stillness);saveState();renderTopStrips();syncNowPlayingLite();if(state.activeTab==='today'||state.activeTab==='audio'||state.activeTab==='money')renderWorkspace();}
function _setAttrIfDiff(el,k,v){if(el&&el.getAttribute(k)!==v)el.setAttribute(k,v);}
function _toggleClassIfDiff(el,cls,on){if(!el)return;const want=!!on;if(el.classList.contains(cls)!==want)el.classList.toggle(cls,want);}
function _writeDisplayBootCache(effTh,n,nm,langCode,isLite,ecoOn,auraVal){
try{
const snap={theme:state.theme||'auto',effTheme:effTh,cognitiveDensity:['sanctuary','everyday','studio'].includes(state.cognitiveDensity)?state.cognitiveDensity:'everyday',uiMode:isLite?'lite':'heavy',highContrast:!!state.highContrast,warmVeil:!!state.warmVeil,stillness:!!state.stillness,driveMode:!!state.driveMode,neuroBreathe:!!state.neuroBreathe,neuroTunnel:!!state.neuroTunnel,dyslexiaFont:!!n.dyslexiaFont,largeText:!!n.largeText,sensoryShield:!!n.sensoryShield,depth:n.depth||'flow',rtlLayout:!!n.rtlLayout,lang:langCode||'en-GB',gentleHelp:state.gentleHelp!==false,quietNightMode:!!state.quietNightMode,ecoPower:!!ecoOn,aura:auraVal||'calm',ns:nm?.ns||'ventral',space:state.activeTab||'today'};
localStorage.setItem(MD_DISPLAY_BOOT_KEY,JSON.stringify(snap));
}catch(e){}
}
function applyPrefs(){const doc=document.documentElement,body=document.body,effTh=resolveEffectiveTheme(),bg=({daylight:'#f4f7fb',paper:'#faf5eb',slate:'#070d1c',obsidian:'#03060f'})[effTh]||'#f4f7fb';const n=ensureNeuroState(),nm=computeNeuroMirror(),c=getActiveCulture(),langCode=(typeof getActiveLangCode==='function'?getActiveLangCode():'')||c.lang||'en-GB',dens=['sanctuary','everyday','studio'].includes(state.cognitiveDensity)?state.cognitiveDensity:'everyday',ecoOn=isEcoPowerActive(),_isLite=isLiteMode();_setAttrIfDiff(doc,'data-theme',effTh);_setAttrIfDiff(doc,'data-density',dens);_setAttrIfDiff(doc,'data-cockpit',['auto','zen','studio'].includes(state.cockpitMode)?state.cockpitMode:'auto');_setAttrIfDiff(doc,'data-profile',['all','calm','household','detox'].includes(state.lifeProfile)?state.lifeProfile:'all');_setAttrIfDiff(doc,'lang',langCode);_setAttrIfDiff(doc,'dir',n.rtlLayout?'rtl':'ltr');_setAttrIfDiff(doc,'data-ns',nm.ns);_setAttrIfDiff(doc,'data-contrast',state.highContrast?'high':'standard');_setAttrIfDiff(doc,'data-ui-mode',_isLite?'lite':'heavy');_toggleClassIfDiff(doc,'neuro-large-text',!!n.largeText);_setAttrIfDiff(document.getElementById('metaTheme'),'content',bg);_toggleClassIfDiff(body,'stillness-mode',!!state.stillness||!!n.sensoryShield||_isLite);_toggleClassIfDiff(body,'gentle-help-off',state.gentleHelp===false);if(typeof syncQuietNightUi==='function')syncQuietNightUi();_toggleClassIfDiff(body,'warm-veil',!!state.warmVeil||nm.ns==='dorsal');_toggleClassIfDiff(body,'drive-mode',!!state.driveMode);_toggleClassIfDiff(body,'neuro-breathe',!!state.neuroBreathe||!!n.sensoryShield);_toggleClassIfDiff(body,'neuro-tunnel',!!state.neuroTunnel);_toggleClassIfDiff(body,'neuro-dyslexia',!!n.dyslexiaFont);_toggleClassIfDiff(body,'neuro-sensory-shield',!!n.sensoryShield);_toggleClassIfDiff(body,'v91-explore-calm',n.depth==='explore');_toggleClassIfDiff(body,'eco-power',ecoOn);_toggleClassIfDiff(body,'lite-mode',_isLite);if(typeof syncDualModeSpacebarUi==='function')syncDualModeSpacebarUi();if(typeof syncUkEnglishResetUi==='function')syncUkEnglishResetUi();else{const cBtn=document.getElementById('v9CultureTopBtn');if(cBtn)cBtn.textContent=`${c.flag} ${c.id.slice(-2)}`;}syncNativeAndroidTheme(effTh,bg);applyAwarenessAura();_writeDisplayBootCache(effTh,n,nm,langCode,_isLite,ecoOn,doc.getAttribute('data-aura')||'calm');}
function tickClock(){const now=new Date(getAuthoritativeNowMs()),h=now.getHours();if(!document.hidden){const clkEl=document.getElementById('liveClock'),dtEl=document.getElementById('liveDate'),tbFull=document.getElementById('topBarDateFull'),tbShort=document.getElementById('topBarDateShort');const loc=(typeof getActiveLangCode==='function'?getActiveLangCode():'')||getActiveCulture().lang||'en-GB';const _cfFmt=MD_INTL_CACHE.fmtClock(now,loc,!!state.clock24h);const shortDateStr=_cfFmt.shortDateStr,fullDateStr=_cfFmt.fullDateStr,_tStr=_cfFmt.timeStr;if(typeof MD_REACTIVE==='object'){MD_KERNEL.batch(()=>{MD_REACTIVE.clockText(_tStr);MD_REACTIVE.dateShort(shortDateStr);MD_REACTIVE.dateFull(fullDateStr);});}else{_setStableText(clkEl,_tStr,false);_setStableText(dtEl,shortDateStr,false);_setStableText(tbFull,fullDateStr,false);_setStableText(tbShort,shortDateStr,false);}const _tBtn=document.getElementById('topBarDateBtn');if(_tBtn&&fullDateStr){const _al=`${fullDateStr} · ${_tStr} — Open Calendar`;if(_tBtn.getAttribute('aria-label')!==_al){_tBtn.setAttribute('aria-label',_al);_tBtn.setAttribute('title',_al);}}}const iso=todayISO(),nowMs=now.getTime(),hhmm=`${String(h).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;if(typeof checkPresentDayMidnightRollover==='function')checkPresentDayMidnightRollover(iso);for(const e of(state.events||[])){if(!e||!e.alarm||e.done)continue;const cdList=ensureEventCountdownAlarms(e);for(const ca of cdList){if(!isCountdownAlertActive(ca))continue;const fMs=computeCountdownAlertFireMs(e.date,e.time||'09:00',ca);const fKey=`${e.date}_${e.time||'09:00'}_${ca.id}`;if(Number.isFinite(fMs)&&nowMs>=fMs&&nowMs<=fMs+300000&&ca.firedKey!==fKey){ca.firedKey=fKey;saveState();syncAlarmPushSchedules();triggerAlarm(`⏳ Prep Alert: ${e.title}`,`${formatCountdownLead(ca)} before · ${fmtShortDate(e.date,true)} ${e.time||'09:00'}`,{alarmId:`evcd__${e.id}__${ca.id}`,tone:e.alarmTone||'chime',volume:e.alarmVol??1.0,ampBoost:e.alarmAmpPct??320,pushWake:true});}}if(e.date===iso&&(e.time||'09:00')===hhmm&&e.firedDate!==iso){e.firedDate=iso;saveState();triggerAlarm(e.title,`Schedule Event · ${e.time||'09:00'}`,{alarmId:e.id,tone:e.alarmTone||'chime',volume:e.alarmVol??1.0,ampBoost:e.alarmAmpPct??320,pushWake:true});}}
checkAlarmsTick(now);try{if(typeof tickCalibreM14Escapement==='function')tickCalibreM14Escapement(now);}catch(e){}if(typeof refreshChronometricDomLive==='function')refreshChronometricDomLive();if(typeof refreshProximityCountdownsLive==='function')refreshProximityCountdownsLive(nowMs);tickWmTaskAlarmsAndTimer(now);updateLiveSyncUi();tickLivePulseClock();if(state.theme==='auto'&&document.documentElement.getAttribute('data-theme')!==resolveEffectiveTheme())applyPrefs();if(timerRunning){const rem=_tmTimerEndMs?Math.max(0,Math.ceil((_tmTimerEndMs-Date.now())/1000)):Math.max(0,timerSecs-1);timerSecs=rem;if(timerSecs>0){syncTimerPillUi();}else{timerRunning=false;timerSecs=Math.max(0,_tmTotalSecs||(Number(state.timerMins)||0)*60);syncTimerPillUi();if(_tmOpen)renderTimerToolPanel();recordMomentumEvent('focus');applyAwarenessAura();if(_tmTimerSound){triggerAlarm(_tmTimerLabel||'MORNDEL Timer','Countdown finished!');}else{showToast('⏳ '+(_tmTimerLabel||'MORNDEL Timer')+' finished!');}}}else if(_tmSwRunning){syncTimerPillUi();}}
document.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='l'){e.preventDefault();if(typeof toggleDualUiMode==='function')toggleDualUiMode();return;}if(e.altKey&&e.key.toLowerCase()==='p'){e.preventDefault();if(typeof openPriorityNowOverlay==='function')openPriorityNowOverlay();return;}if(typeof _pnowOpen!=='undefined'&&_pnowOpen&&!(e.target&&['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))){if(e.key==='ArrowRight'){e.preventDefault();stepPriorityNowStyle(1);return;}if(e.key==='ArrowLeft'){e.preventDefault();stepPriorityNowStyle(-1);return;}if(e.key===' '){e.preventDefault();togglePriorityNowPure();return;}if(e.key==='+'||e.key==='='){e.preventDefault();nudgePriorityNowScale(0.1);return;}if(e.key==='-'||e.key==='_'){e.preventDefault();nudgePriorityNowScale(-0.1);return;}if(e.key==='0'){e.preventDefault();snapPriorityNowMaxFit();return;}}if(e.altKey&&e.key.toLowerCase()==='e'){e.preventDefault();if(typeof resetToUkEnglish==='function')resetToUkEnglish();return;}if(e.altKey&&e.key.toLowerCase()==='b'){e.preventDefault();togglePrivacyBlur();return;}
if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openCmdPalette();return;}
if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&!(e.target&&['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))){e.preventDefault();if(typeof undoV22LastAction==='function')undoV22LastAction();return;}
if(e.target&&['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){if(e.key==='Escape'){const mb=document.getElementById('modalBackdrop');if(mb&&mb.classList.contains('open')){closeModal();}else if(typeof popTopMultilayer==='function'){popTopMultilayer();}}return;}
if(e.key==='Escape'){const mb=document.getElementById('modalBackdrop');if(typeof _ghOpenKey!=='undefined'&&_ghOpenKey){closeGentleHelp();}else if(mb&&mb.classList.contains('open')){closeModal();}else if(typeof popTopMultilayer==='function'&&popTopMultilayer()){}return;}
if(e.key.toLowerCase()==='m'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();openCartographicAtlas();return;}
if(e.altKey&&e.key.toLowerCase()==='a'){e.preventDefault();openApexIntelligenceModal();return;}
if(e.altKey&&e.key.toLowerCase()==='n'){e.preventDefault();toggleNeuroBreathe();return;}
if(e.altKey&&e.key==='ArrowRight'){e.preventDefault();stepSpace(1);return;}
if(e.altKey&&e.key==='ArrowLeft'){e.preventDefault();stepSpace(-1);return;}
if(e.altKey&&e.key==='['){e.preventDefault();navHistoryStep(-1);return;}
if(e.altKey&&e.key===']'){e.preventDefault();navHistoryStep(1);return;}
if(/^[1-6]$/.test(e.key)&&!e.metaKey&&!e.ctrlKey&&!e.altKey){const s=SPACES[Number(e.key)-1];if(s){navigateTo(s.id);return;}}
if(loungeOpen&&!e.metaKey&&!e.ctrlKey&&!e.altKey){if(e.key==='ArrowLeft'){e.preventDefault();stepActiveLoungeTab(-1);return;}if(e.key==='ArrowRight'){e.preventDefault();stepActiveLoungeTab(1);return;}}
if(((state.activeTab==='games'&&state.gamesPane==='puzzles')||(typeof _gamesFsOpen!=='undefined'&&_gamesFsOpen))&&state.gamesSub==='2048'&&!loungeOpen){const k2=String(e.key||'').toLowerCase();if(e.key==='ArrowLeft'||k2==='a'){e.preventDefault();move2048('left');}if(e.key==='ArrowRight'||k2==='d'){e.preventDefault();move2048('right');}if(e.key==='ArrowUp'||k2==='w'){e.preventDefault();move2048('up');}if(e.key==='ArrowDown'||k2==='s'){e.preventDefault();move2048('down');}}
if(typeof getActivePongCanvas==='function'&&getActivePongCanvas()&&!loungeOpen&&!document.querySelector('input:focus,textarea:focus,select:focus')){const kp=String(e.key||'').toLowerCase();if(kp==='arrowup'||kp==='w'){e.preventDefault();pongState.keys.u=true;}if(kp==='arrowdown'||kp==='s'){e.preventDefault();pongState.keys.d=true;}if(e.key===' '||kp==='p'){e.preventDefault();togglePongPause();}}
if(((typeof getActiveCometCanvas==='function'&&getActiveCometCanvas())||document.getElementById('cometCanvas'))&&!loungeOpen&&!document.querySelector('input:focus,textarea:focus,select:focus')){
const ck=String(e.key||'').toLowerCase();
if(ck==='arrowleft'||ck==='a'){e.preventDefault();_cometArc.keys.l=true;if(_cometArc.status==='ready')startCometArcade();}
if(ck==='arrowright'||ck==='d'){e.preventDefault();_cometArc.keys.r=true;if(_cometArc.status==='ready')startCometArcade();}
if(ck==='arrowup'||ck==='w'){e.preventDefault();_cometArc.keys.u=true;}
if(ck==='arrowdown'||ck==='s'){e.preventDefault();_cometArc.keys.d=true;}
if(e.key===' '||ck==='shift'){e.preventDefault();triggerCometPhaseBoost();}
if(ck==='p'){e.preventDefault();toggleCometArcadePause();}
if(ck==='enter'&&(_cometArc.status==='ready'||_cometArc.status==='gameover')){e.preventDefault();resetCometArcade(true);}
}
const idx='asdfghjk'.indexOf(e.key.toLowerCase());if(idx>=0&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&(state.activeTab==='audio'||loungeOpen||_studioFsOpen))hitSynthPad(idx);});document.addEventListener('pointerdown',e=>{recordInteractionPace();const b=e.target&&e.target.closest?e.target.closest('button'):null;if(b&&!b.classList.contains('synth-pad'))tactileTick('tap');},{passive:true});document.addEventListener('click',e=>{const b=e.target&&e.target.closest?e.target.closest('button'):null;if(b&&b.closest('#workspaceHost')){const l=(b.textContent||'').trim().slice(0,24);if(l)logCartoActivity(l);}});const _toastElRef=document.getElementById('toastEl');if(_toastElRef){_toastElRef.addEventListener('mouseenter',()=>{toastHovered=true;});_toastElRef.addEventListener('mouseleave',()=>{toastHovered=false;setTimeout(()=>{if(!toastHovered)_toastElRef.classList.remove('show');},1100);});}
const APEX_AURA_META={
calm:{id:'calm',icon:'🟢',short:'Calm',label:'Calm Flow',desc:'Everything is balanced with comfortable breathing room today.'},
focus:{id:'focus',icon:'🔵',short:'Focus',label:'Deep Focus',desc:'Focus timer is active with distractions turned down.'},
elevated:{id:'elevated',icon:'🟡',short:'Heads-Up',label:'Heads-Up',desc:'An upcoming event, alarm, or rate update is coming up soon.'},
alert:{id:'alert',icon:'🔴',short:'Attention',label:'Attention Needed',desc:'An alarm is ringing or your budget needs a quick look.'},
recovery:{id:'recovery',icon:'🟣',short:'Gentle',label:'Gentle Pace',desc:'Relaxed layout with softer colours and extra breathing room.'}
};
const _apexCache={ts:0,data:null};
const _selfUpdateState={version:'MORNDEL',statusLabel:'Auto-Updates ON',updateReady:false,lastCheckMs:0,swWaiting:null,regulatedStamp:'23 Dec 2026'};
function selfHealStateSchema(m){
if(!m||typeof m!=='object')return;
if(typeof runStateMigrations==='function')runStateMigrations(m);
if(!['heavy','lite'].includes(m.uiMode))m.uiMode='heavy';if(!m.childLock||typeof m.childLock!=='object')m.childLock={locked:false,lockedAt:0};m.childLock.locked=!!m.childLock.locked;if(typeof m.neuroBreathe!=='boolean')m.neuroBreathe=false;
if(typeof m.neuroTunnel!=='boolean')m.neuroTunnel=false;if(typeof m.highContrast!=='boolean')m.highContrast=false;if(!['auto','performance','eco'].includes(m.powerMode))m.powerMode='auto';
if(!['auto','calm','focus','elevated','alert','recovery'].includes(m.auraMode))m.auraMode='auto';
m.apexStripOpen=false;if(typeof m.gentleHelp!=='boolean')m.gentleHelp=true;
if(typeof m.selfUpdateAuto!=='boolean')m.selfUpdateAuto=true;
if(!m.apexMomentum||typeof m.apexMomentum!=='object')m.apexMomentum={completedToday:0,lastDate:todayISO(),streakDays:0,focusSessions:0};
if(Array.isArray(m.events)){m.events.forEach(ev=>{if(ev&&ev.alarm)ensureEventCountdownAlarms(ev);});}
if(!['desk','pacts','pulse','body'].includes(m.todaySub))m.todaySub='desk';if(!['lounge','puzzles'].includes(m.gamesPane))m.gamesPane='lounge';if(!['2048','lights','memory','sudoku','pong','comet'].includes(m.gamesSub))m.gamesSub='2048';
window.addEventListener('keyup',e=>{const ck=String(e.key||'').toLowerCase();if(typeof _cometArc==='object'&&_cometArc&&_cometArc.keys){if(ck==='arrowleft'||ck==='a')_cometArc.keys.l=false;if(ck==='arrowright'||ck==='d')_cometArc.keys.r=false;if(ck==='arrowup'||ck==='w')_cometArc.keys.u=false;if(ck==='arrowdown'||ck==='s')_cometArc.keys.d=false;}if(typeof pongState==='object'&&pongState&&pongState.keys){if(ck==='arrowup'||ck==='w')pongState.keys.u=false;if(ck==='arrowdown'||ck==='s')pongState.keys.d=false;}});
window.addEventListener('blur',()=>{if(typeof pausePongIfPlaying==='function')pausePongIfPlaying();else if(typeof pongState==='object'&&pongState.keys){pongState.keys.u=false;pongState.keys.d=false;}if(typeof _cometArc==='object'&&_cometArc.keys){_cometArc.keys.l=false;_cometArc.keys.r=false;_cometArc.keys.u=false;_cometArc.keys.d=false;_cometArc.pointerDown=false;}});if(!['today','week','month','quarter','half','year'].includes(m.todayScope))m.todayScope='today';if(!m.bodyMind||typeof m.bodyMind!=='object')m.bodyMind=defaultBodyMindState();if(!m.neuro||typeof m.neuro!=='object')m.neuro=defaultNeuroState();
if(!m.commsProfile||!Array.isArray(m.commsProfile.accounts)||!m.commsProfile.accounts.length)m.commsProfile={activeId:'acc_me',accounts:[{id:'acc_me',displayName:m.userName||'',handle:m.userName?'@'+(String(m.userName).toLowerCase().replace(/[^a-z0-9]/g,'')||'me')+'.local':'',avatar:'🧭',statusTag:''}]};
if(!m.habitPacts||!Array.isArray(m.habitPacts.items))m.habitPacts=defaultState().habitPacts;
if(!m.walkie||typeof m.walkie!=='object')m.walkie=defaultState().walkie;
if(!Array.isArray(m.walkie.messages))m.walkie.messages=[];
if(!m.pulse||typeof m.pulse!=='object')m.pulse=defaultState().pulse;
if(!Array.isArray(m.pulse.entries))m.pulse.entries=[];
if(!Array.isArray(m.pulse.shieldedIds))m.pulse.shieldedIds=[];
if(!Array.isArray(m.pulse.shieldedSenders))m.pulse.shieldedSenders=[];
if(!m.resonance||typeof m.resonance!=='object')m.resonance={warmthLevel:0,lastUpdatedTs:Date.now(),soundOn:true,petals:[],recentActionTs:[],unseenEchoes:[],fatigueShieldUntil:0};
if(!Array.isArray(m.resonance.petals))m.resonance.petals=[];
if(!Array.isArray(m.resonance.recentActionTs))m.resonance.recentActionTs=[];
if(!Array.isArray(m.resonance.unseenEchoes))m.resonance.unseenEchoes=[];
if(m.wealth&&Array.isArray(m.wealth.tickers)){
const fscs=m.wealth.tickers.find(t=>t.id==='tk_fscs');
if(fscs&&Number(fscs.value)===85000){fscs.value=120000;fscs.note='Auto-updated to statutory £120k PRA/FSCS limit';}
const cpi=m.wealth.tickers.find(t=>t.id==='tk_cpi');
if(cpi&&!cpi.nextReleaseISO){cpi.nextReleaseISO='2027-01-20T07:00:00Z';}
const boe=m.wealth.tickers.find(t=>t.id==='tk_boe');
if(boe){boe.feedKind='boe_auto';if(!boe.nextReleaseISO||boe.nextReleaseISO==='2026-12-17T12:00:00Z'){boe.nextReleaseISO='2027-02-04T12:00:00Z';boe.note='Bank of England · Held at 4.00% (17 Dec 2026) · Next 4 Feb 2027';}}
const gilt=m.wealth.tickers.find(t=>t.id==='tk_gilt');
if(gilt){gilt.feedKind='boe_auto';}
}
}
function recordMomentumEvent(kind='task'){
const today=todayISO();
if(!state.apexMomentum)state.apexMomentum={completedToday:0,lastDate:today,streakDays:1,focusSessions:0};
const mo=state.apexMomentum;
if(mo.lastDate!==today){
const prevMs=Date.parse(mo.lastDate||'');
const diffDays=Number.isFinite(prevMs)?Math.round((Date.parse(today)-prevMs)/86400000):0;
mo.streakDays=(diffDays===1)?(mo.streakDays||1)+1:1;
mo.completedToday=0;
mo.lastDate=today;
}
if(kind==='focus'){mo.focusSessions=(mo.focusSessions||0)+1;mo.completedToday=(mo.completedToday||0)+1;tactileTick('milestone');}
else{mo.completedToday=(mo.completedToday||0)+1;if(mo.completedToday%3===0)tactileTick('milestone');}
_apexCache.ts=0;
}
function computeApexIntelligence(force=false){
const now=Date.now();
if(!force&&_apexCache.data&&(now-_apexCache.ts)<1500)return _apexCache.data;
const iso=todayISO(),nowDate=new Date(getAuthoritativeNowMs()),nowMins=nowDate.getHours()*60+nowDate.getMinutes();
const wmUsed=state.wmSlots.slice(0,state.wmCount).filter(s=>(s.text||'').trim()).length;
const wmRatio=state.wmCount>0?wmUsed/state.wmCount:0;
const todayEvs=getSyncedCalendarEntries().filter(e=>e.date===iso);
const openEvs=todayEvs.filter(e=>!e.done);
let soonEv=null,soonMins=Infinity;
for(const ev of openEvs){
if(!ev.time)continue;
const p=parseHHMM(ev.time);
const diff=(p.h*60+p.m)-nowMins;
if(diff>=0&&diff<soonMins){soonMins=diff;soonEv=ev;}
}
const cf=computeCashflowMetrics();
const tickers=getOrderedRegulatedTickers();
const alertTickers=tickers.filter(t=>t.triggered&&!t.muted);
const dueTickers=tickers.filter(t=>getEpistemicFreshness(t).due);
const soonTickers=tickers.filter(t=>getEpistemicFreshness(t).soon);
const nxtAlarm=getNextArmedAlarm();
const nxtAlarmMins=nxtAlarm?Math.round((nxtAlarm.nextMs-getAuthoritativeNowMs())/60000):Infinity;
const rapidPace=_interactionTs.length>=6&&(_interactionTs[_interactionTs.length-1]-_interactionTs[0])<3800;
let autoAura='calm',reason='Everything looks steady and balanced today.';
if(alarmRinging){autoAura='alert';reason='Active alarm ringing right now.';}
else if(cf.netThisMonth<0){autoAura='alert';reason=`Monthly cashflow margin is negative (${money(cf.netThisMonth)}).`;}
else if(dueTickers.length>0){autoAura='alert';reason=`${dueTickers[0].symbol} is ready for a fresh rate check.`;}
else if(loungeOpen||state.mood==='gentle'||state.modePreset==='gentle'){autoAura='recovery';reason='Gentle pace is active for calm, unhurried browsing.';}
else if(timerRunning||state.modePreset==='focus'||state.neuroTunnel){autoAura='focus';reason=timerRunning?`Focus timer active (${fmtTimer(timerSecs)} left).`:'Distractions dimmed so you can focus.';}
else if(soonEv&&soonMins<=45){autoAura='elevated';reason=`"${soonEv.title}" starts in ${soonMins}m (${soonEv.time}).`;}
else if(nxtAlarm&&nxtAlarmMins<=30){autoAura='elevated';reason=`Alarm "${nxtAlarm.alarm.label}" fires in ${nxtAlarmMins}m.`;}
else if(soonTickers.length>0){autoAura='elevated';reason=`${soonTickers[0].symbol} official decision window approaches.`;}
else if(wmRatio>=0.85&&state.wmCount>=4){autoAura='elevated';reason=`Your quick notes list is ${wmUsed}/${state.wmCount} full — move or clear one item.`;}
else if(rapidPace){autoAura='recovery';reason='Moving fast — try Spacious Layout or a short breather anytime.';}
const finalAura=(state.auraMode&&state.auraMode!=='auto'&&APEX_AURA_META[state.auraMode])?state.auraMode:autoAura;
const actions=[];
const cashflowActions=[];
if(dueTickers.length){cashflowActions.push({icon:'📡',title:`Verify ${dueTickers[0].symbol}`,sub:'Official release due — sync now',act:{k:'act_sync_tickers'}});}
else if(soonTickers.length){cashflowActions.push({icon:'🏛️',title:`Watch ${soonTickers[0].symbol}`,sub:soonTickers[0].note.slice(0,48),act:{k:'act_nav',a:['money','tickers']}});}
if(alertTickers.length){cashflowActions.push({icon:'⚡',title:`Rate Alert: ${alertTickers[0].symbol}`,sub:`Currently ${fmtTickerVal(alertTickers[0])}`,act:{k:'act_nav',a:['money','tickers']}});}
if(cf.runwayMonths<3||cf.netThisMonth<0){cashflowActions.push({icon:'💷',title:'Review Cashflow Shield',sub:`Runway ${cf.runwayMonths}m · Safe daily ${money(cf.safeDaily,2)}`,act:{k:'act_focus_cf'}});}
if(soonEv&&soonMins<=90){actions.push({icon:'⏱️',title:`Prep: ${soonEv.title.slice(0,26)}`,sub:`Starts in ${soonMins}m (${soonEv.time})`,act:{k:'act_nav',a:['calendar','']}});}
if(wmRatio>=0.75){actions.push({icon:'🧠',title:'Tidy Quick Notes',sub:`${wmUsed}/${state.wmCount} items active`,act:{k:'act_nav',a:['today','']}});}
const dueSoon72=getSyncedCalendarEntries().filter(e=>(e.source==='cashflow'||e.source==='debt'||e.source==='pardner')&&e.date>=iso&&e.date<=offsetISO(3));
if(dueSoon72.length){cashflowActions.push({icon:'📅',title:`${dueSoon72.length} Bill / Due Date Within 72h`,sub:dueSoon72[0].title.slice(0,44),act:{k:'act_nav',a:['calendar','']}});}
if(!timerRunning&&openEvs.length){actions.push({icon:'⏱',title:'Open Timer & Stopwatch',sub:`${openEvs.length} item(s) remaining today`,act:{k:'act_open_timer'}});}
if(!isAnyAudioLive()){actions.push({icon:'📻',title:'Start Calm Audio Backdrop',sub:'Classic FM / Live Radio',act:{k:'act_play_default_radio'}});}
actions.push({icon:'🌌',title:'Detox Lounge and Optics Suite',sub:'Relaxing visuals, worlds & breathing',act:{k:'act_open_lounge'}});
if(actions.length<3){actions.push({icon:'🧘',title:'Body & Mind Reset',sub:'Gentle posture map & 4-4-4 calm breath',act:{k:'act_nav',a:['today','body']}});}
const topActions=actions.slice(0,3);
const doneCnt=todayEvs.filter(e=>e.done).length;
const doneRatio=todayEvs.length?(doneCnt/todayEvs.length):1;
const coherence=Math.max(15,Math.min(100,Math.round((cf.healthScore*0.42)+(doneRatio*24)+((1-Math.max(0,wmRatio-0.6))*18)+(dueTickers.length?6:16))));
const res={aura:finalAura,autoAura,auraMeta:APEX_AURA_META[finalAura]||APEX_AURA_META.calm,reason,coherence,wmUsed,openCount:openEvs.length,doneCount:doneCnt,alertCount:alertTickers.length,dueCount:dueTickers.length,actions:topActions,cashflowActions,momentum:state.apexMomentum||{completedToday:0,streakDays:1,focusSessions:0}};
_apexCache.ts=now;_apexCache.data=res;
return res;
}
function applyAwarenessAura(){
const intel=computeApexIntelligence(true);
if(document.documentElement.getAttribute('data-aura')!==intel.aura){
document.documentElement.setAttribute('data-aura',intel.aura);
}
const pill=document.getElementById('compassAuraTxt');
if(pill)_setStableText(pill,intel.auraMeta.short,true);
const dot=document.getElementById('auraLightDot');
if(dot){const cls=intel.aura==='alert'?'alert':(intel.aura==='elevated'?'heads-up':(intel.aura==='focus'||intel.aura==='recovery'?'active':'live'));_setStableClass(dot,'sig-light '+cls);}
}
function toggleNeuroBreathe(){
tactileTick('breathe');
state.neuroBreathe=!state.neuroBreathe;
applyPrefs();saveState();renderAll();
showToast(state.neuroBreathe?'🫧 Spacious Layout ON':'Spacious Layout OFF');
}
function toggleNeuroTunnel(){
tactileTick('focus');
state.neuroTunnel=!state.neuroTunnel;
applyPrefs();saveState();renderAll();
showToast(state.neuroTunnel?'🎯 Dim Distractions ON':'Dim Distractions OFF');
}
function setAuraMode(mode){
tactileTick('tap');
state.auraMode=['auto','calm','focus','elevated','alert','recovery'].includes(mode)?mode:'auto';
_apexCache.ts=0;
saveState();applyAwarenessAura();renderAll();
showToast(`🎨 Awareness Aura → ${state.auraMode.toUpperCase()}`);
}
const CULTURE_CRISIS_LINES={
'en-GB':{label:'UK 24/7 Confidential Support',emergency:'999',lines:'NHS Mental Health <b>111 (Option 2)</b> · Samaritans <b>116 123</b> (free) · Shout Text <b>85258</b>'},
'en-US':{label:'US 24/7 Confidential Support',emergency:'911',lines:'Suicide &amp; Crisis Lifeline <b>988</b> (call/text) · Crisis Text Line: text <b>HOME to 741741</b>'},
'en-JM':{label:'Jamaica &amp; Caribbean Support',emergency:'119',lines:'Mental Health &amp; Suicide Prevention Helpline <b>888-NEW-LIFE (888-639-5433)</b> · Global <b>findahelpline.com</b>'},
'en-NG':{label:'Nigeria 24/7 Support',emergency:'112',lines:'MANI Crisis Line <b>0809 111 6264</b> · SURPIN <b>0908 021 7555</b> · Global <b>findahelpline.com</b>'},
'ja-JP':{label:'Japan Confidential Support',emergency:'119',lines:'Yorisoi Hotline <b>0120-279-338</b> (24/7 multilingual) · TELL Lifeline <b>0800-300-8355</b>'},
'es-ES':{label:'Spain 24/7 Confidential Support',emergency:'112',lines:'Línea de Atención <b>024</b> (free 24/7) · Teléfono de la Esperanza <b>717 003 717</b>'},
'sv-SE':{label:'Sweden 24/7 Confidential Support',emergency:'112',lines:'Mind Självmordslinjen <b>90101</b> (24/7) · Healthcare Guidance <b>1177</b>'},
'ar-AE':{label:'UAE Confidential Support',emergency:'999',lines:'National Mental Support Line <b>800 4673 (800-HOPE)</b> · Dubai Health <b>800 342</b>'},
'hi-IN':{label:'India 24/7 Confidential Support',emergency:'112',lines:'Tele-MANAS <b>14416</b> / <b>1-800-891-4416</b> (24/7 free) · Kiran <b>1800-599-0019</b>'},
'fr-FR':{label:'France 24/7 Confidential Support',emergency:'112 / 15',lines:'Numéro National <b>3114</b> (free 24/7) · SOS Amitié <b>09 72 39 40 50</b>'},
'pt-PT':{label:'Portugal 24/7 Confidential Support',emergency:'112',lines:'SNS 24 Aconselhamento Psicológico <b>808 24 24 24</b> (24h) · SOS Voz Amiga <b>213 544 545</b>'},
'pt-BR':{label:'Brasil 24/7 Confidential Support',emergency:'190 / 192',lines:'CVV — Centro de Valorização da Vida <b>188</b> (24h gratuito · <b>cvv.org.br</b>) · SAMU <b>192</b>'},
'el-GR':{label:'Greece &amp; Cyprus 24/7 Support',emergency:'112',lines:'Suicide Prevention Helpline <b>1018</b> (24/7) · Psychosocial Support <b>10306</b> · Cyprus <b>1410</b>'},
'ru-RU':{label:'Russia 24/7 Confidential Support',emergency:'112',lines:'EMERCOM Psychological Help <b>+7 (495) 989-50-50</b> · Child &amp; Youth Trust <b>8-800-2000-122</b>'},
'uk-UA':{label:'Ukraine 24/7 Confidential Support',emergency:'112',lines:'Lifeline Ukraine <b>7333</b> (free 24/7) · National Psychological Support <b>0 800 100 102</b>'},
'de-DE':{label:'Germany &amp; DACH 24/7 Support',emergency:'112',lines:'TelefonSeelsorge <b>0800 111 0 111</b> / <b>0800 111 0 222</b> · Austria <b>142</b> · Switzerland <b>143</b>'},
'it-IT':{label:'Italy 24/7 Confidential Support',emergency:'112',lines:'Telefono Amico <b>02 2327 2327</b> · Samaritans Onlus <b>06 77208977</b>'},
'nl-NL':{label:'Netherlands 24/7 Support',emergency:'112',lines:'113 Zelfmoordpreventie <b>113</b> or <b>0800-0113</b> (free 24/7) · De Luisterlijn <b>088 0767 000</b>'},
'pl-PL':{label:'Poland 24/7 Confidential Support',emergency:'112',lines:'Kryzysowy Telefon Zaufania <b>116 123</b> · Centrum Wsparcia <b>800 70 2222</b>'},
'tr-TR':{label:'Türkiye 24/7 Support',emergency:'112',lines:'Emergency &amp; Health Support <b>112</b> · Social Support Line <b>183</b> · Global <b>findahelpline.com</b>'},
'ro-RO':{label:'Romania Confidential Support',emergency:'112',lines:'Alianța Română de Prevenție a Suicidului <b>0800 801 200</b> · DepreHub <b>0374 456 420</b>'},
'cs-CZ':{label:'Czechia 24/7 Confidential Support',emergency:'112',lines:'Linka první psychické pomoci <b>116 123</b> (free 24/7) · Linka bezpečí <b>116 111</b>'},
'hu-HU':{label:'Hungary 24/7 Confidential Support',emergency:'112',lines:'Lelki Elsősegély <b>116-123</b> (free 24/7) · Kék Vonal <b>116-111</b>'},
'bg-BG':{label:'Bulgaria Confidential Support',emergency:'112',lines:'Bulgarian Red Cross Helpline <b>00359 2491 7223</b> · Child Helpline <b>116 111</b>'},
'hr-HR':{label:'Croatia 24/7 Confidential Support',emergency:'112',lines:'Centar za krizna stanja <b>01 2376 470</b> · Plavi Telefon <b>01 4833 888</b>'},
'da-DK':{label:'Denmark 24/7 Confidential Support',emergency:'112',lines:'Livslinien <b>70 201 201</b> · Psykiatrifonden <b>39 25 25 25</b>'},
'nb-NO':{label:'Norway 24/7 Confidential Support',emergency:'112',lines:'Mental Helse Hjelpetelefonen <b>116 123</b> (free 24/7) · Kirkens SOS <b>22 40 00 40</b>'},
'fi-FI':{label:'Finland 24/7 Confidential Support',emergency:'112',lines:'MIELI Crisis Helpline <b>09 2525 0111</b> (24/7) · Swedish line <b>09 2525 0112</b>'},
'ga-IE':{label:'Ireland 24/7 Confidential Support',emergency:'112',lines:'Samaritans <b>116 123</b> (free 24/7) · Pieta <b>1800 247 247</b> · Text <b>HELLO to 50808</b>'},
'he-IL':{label:'Israel 24/7 Confidential Support',emergency:'100',lines:'ERAN Emotional First Aid <b>1201</b> (24/7) · NATAL <b>1-800-363-363</b>'},
'fa-IR':{label:'Persian / Iran Support',emergency:'115',lines:'Social Emergency <b>123</b> · Mental Health Line <b>1480</b> · Global <b>findahelpline.com</b>'},
'ur-PK':{label:'Pakistan Confidential Support',emergency:'1122',lines:'Umang Mental Health Helpline <b>0311-7786264</b> (24/7) · Rozan <b>0800-22444</b>'},
'zh-CN':{label:'China 24/7 Confidential Support',emergency:'120',lines:'Hope 24-Hour Crisis Line <b>400-161-9995</b> · Beijing Suicide Research <b>010-82951332</b>'},
'zh-TW':{label:'Taiwan 24/7 Confidential Support',emergency:'119',lines:'MOHW Peace of Mind Line <b>1925</b> (free 24/7) · Lifeline <b>1995</b>'},
'ko-KR':{label:'South Korea 24/7 Support',emergency:'119',lines:'Suicide Prevention Hotline <b>109</b> (24/7) · Mental Health Counseling <b>1577-0199</b>'},
'bn-BD':{label:'Bangladesh Confidential Support',emergency:'999',lines:'Kaan Pete Roi <b>09612-119911</b> · National Helpline <b>999</b> · Global <b>findahelpline.com</b>'},
'id-ID':{label:'Indonesia Confidential Support',emergency:'112',lines:'SEJIWA Psychological Support <b>119 ext. 8</b> · Into The Light <b>intothelightid.org</b>'},
'vi-VN':{label:'Vietnam Confidential Support',emergency:'115',lines:'National Helpline <b>111</b> (free 24/7) · Global <b>findahelpline.com</b>'},
'th-TH':{label:'Thailand 24/7 Mental Health Line',emergency:'1669',lines:'Department of Mental Health <b>1323</b> (free 24/7) · Samaritans Thailand <b>02-113-6789</b>'},
'ms-MY':{label:'Malaysia 24/7 Confidential Support',emergency:'999',lines:'Talian HEAL <b>15555</b> · Befrienders KL <b>03-7627 2929</b> (24/7)'},
'fil-PH':{label:'Philippines 24/7 Crisis Support',emergency:'911',lines:'NCMH Crisis Hotline <b>1553</b> (toll-free) / <b>0917-899-8727</b> · Hopeline <b>(02) 8804-4673</b>'},
'sw-KE':{label:'Kenya &amp; East Africa Support',emergency:'999',lines:'Befrienders Kenya <b>+254 722 178 177</b> · Red Cross Psychosocial <b>1199</b>'},
'am-ET':{label:'Ethiopia Support Resources',emergency:'911',lines:'Emergency Medical <b>907</b> · Red Cross Ethiopia · Global <b>findahelpline.com</b>'},
'ha-NG':{label:'Northern Nigeria &amp; Sahel Support',emergency:'112',lines:'MANI Crisis Line <b>0809 111 6264</b> · SURPIN <b>0908 021 7555</b>'},
'zu-ZA':{label:'South Africa 24/7 Crisis Support',emergency:'10111',lines:'SADAG Suicide Crisis Line <b>0800 567 567</b> (free 24/7) · Lifeline <b>0861 322 322</b>'}
};
const CULTURE_HOLIDAYS={
'en-GB':null,
'en-US':{'2026-01-01':'New Year’s Day','2026-01-19':'MLK Jr. Day','2026-05-25':'Memorial Day','2026-06-19':'Juneteenth','2026-07-04':'Independence Day','2026-09-07':'Labor Day','2026-11-26':'Thanksgiving','2026-12-25':'Christmas Day','2027-01-01':'New Year’s Day','2027-01-18':'MLK Jr. Day','2027-05-31':'Memorial Day','2027-07-04':'Independence Day','2027-11-25':'Thanksgiving','2027-12-25':'Christmas Day'},
'en-JM':{'2026-01-01':'New Year’s Day','2026-04-03':'Good Friday','2026-05-23':'Labour Day','2026-08-01':'Emancipation Day','2026-08-06':'Independence Day','2026-10-19':'National Heroes Day','2026-12-25':'Christmas Day','2026-12-26':'Boxing Day','2027-01-01':'New Year’s Day','2027-08-01':'Emancipation Day','2027-08-06':'Independence Day','2027-12-25':'Christmas Day'},
'en-NG':{'2026-01-01':'New Year’s Day','2026-05-01':'Workers’ Day','2026-06-12':'Democracy Day','2026-10-01':'Independence Day','2026-12-25':'Christmas Day','2026-12-26':'Boxing Day','2027-01-01':'New Year’s Day','2027-06-12':'Democracy Day','2027-10-01':'Independence Day','2027-12-25':'Christmas Day'},
'ja-JP':{'2026-01-01':'Shōgatsu (New Year)','2026-02-11':'National Foundation Day','2026-03-20':'Vernal Equinox','2026-04-29':'Shōwa Day','2026-05-03':'Constitution Day','2026-05-05':'Children’s Day','2026-09-23':'Autumnal Equinox','2026-11-03':'Culture Day','2026-11-23':'Labour Thanksgiving','2027-01-01':'Shōgatsu (New Year)','2027-05-05':'Children’s Day'},
'es-ES':{'2026-01-01':'Año Nuevo','2026-01-06':'Epifanía (Reyes)','2026-05-01':'Día del Trabajo','2026-08-15':'Asunción','2026-10-12':'Fiesta Nacional','2026-12-06':'Día de la Constitución','2026-12-25':'Navidad','2027-01-01':'Año Nuevo','2027-01-06':'Reyes','2027-12-25':'Navidad'},
'sv-SE':{'2026-01-01':'Nyårsdagen','2026-01-06':'Trettondedag jul','2026-05-01':'Första maj','2026-06-06':'Sveriges nationaldag','2026-06-19':'Midsommarafton','2026-12-24':'Julafton','2026-12-25':'Juldagen','2027-01-01':'Nyårsdagen','2027-06-06':'Nationaldagen','2027-12-24':'Julafton'},
'ar-AE':{'2026-01-01':'New Year’s Day','2026-12-02':'UAE National Day','2026-12-03':'UAE National Day Holiday','2027-01-01':'New Year’s Day','2027-12-02':'UAE National Day'},
'hi-IN':{'2026-01-26':'Republic Day','2026-08-15':'Independence Day','2026-10-02':'Gandhi Jayanti','2026-11-08':'Diwali','2026-12-25':'Christmas Day','2027-01-26':'Republic Day','2027-08-15':'Independence Day','2027-10-02':'Gandhi Jayanti'},
'fr-FR':{'2026-01-01':'Jour de l’An','2026-05-01':'Fête du Travail','2026-05-08':'Victoire 1945','2026-07-14':'Fête Nationale','2026-08-15':'Assomption','2026-11-01':'Toussaint','2026-11-11':'Armistice','2026-12-25':'Noël','2027-01-01':'Jour de l’An','2027-07-14':'Fête Nationale','2027-12-25':'Noël'},
'pt-PT':{'2026-01-01':'Dia de Ano Novo','2026-04-03':'Sexta-feira Santa','2026-04-05':'Páscoa','2026-04-25':'Dia da Liberdade','2026-05-01':'Dia do Trabalhador','2026-06-04':'Corpo de Deus','2026-06-10':'Dia de Portugal','2026-08-15':'Assunção de Nossa Senhora','2026-10-05':'Implantação da República','2026-11-01':'Dia de Todos os Santos','2026-12-01':'Restauração da Independência','2026-12-08':'Imaculada Conceição','2026-12-25':'Natal','2027-01-01':'Dia de Ano Novo','2027-04-25':'Dia da Liberdade','2027-06-10':'Dia de Portugal','2027-12-25':'Natal'},
'pt-BR':{'2026-01-01':'Confraternização Universal','2026-04-03':'Sexta-feira Santa','2026-04-21':'Tiradentes','2026-05-01':'Dia do Trabalho','2026-09-07':'Independência do Brasil','2026-10-12':'Nossa Senhora Aparecida','2026-11-02':'Finados','2026-11-15':'Proclamação da República','2026-11-20':'Dia da Consciência Negra','2026-12-25':'Natal','2027-01-01':'Confraternização Universal','2027-04-21':'Tiradentes','2027-09-07':'Independência do Brasil','2027-11-20':'Dia da Consciência Negra','2027-12-25':'Natal'},
'el-GR':{'2026-01-01':'Πρωτοχρονιά (New Year)','2026-01-06':'Θεοφάνια (Epiphany)','2026-02-23':'Καθαρά Δευτέρα (Clean Monday)','2026-03-25':'25η Μαρτίου (Independence Day)','2026-04-12':'Πάσχα (Orthodox Easter)','2026-04-13':'Δευτέρα του Πάσχα','2026-05-01':'Πρωτομαγιά (Labour Day)','2026-06-01':'Αγίου Πνεύματος','2026-08-15':'Δεκαπενταύγουστος (Dormition)','2026-10-28':'Επέτειος του Όχι (Ohi Day)','2026-12-25':'Χριστούγεννα','2026-12-26':'Σύναξη Θεοτόκου','2027-01-01':'Πρωτοχρονιά','2027-03-25':'25η Μαρτίου','2027-05-02':'Πάσχα (Orthodox Easter)','2027-08-15':'Δεκαπενταύγουστος','2027-10-28':'Επέτειος του Όχι','2027-12-25':'Χριστούγεννα'},
'ru-RU':{'2026-01-01':'Новый год','2026-01-07':'Рождество','2026-02-23':'День защитника Отечества','2026-03-08':'Международный женский день','2026-05-01':'Праздник Весны и Труда','2026-05-09':'День Победы','2026-06-12':'День России','2026-11-04':'День народного единства','2027-01-01':'Новый год','2027-05-09':'День Победы','2027-06-12':'День России'},
'uk-UA':{'2026-01-01':'Новий рік','2026-03-08':'Міжнародний жіночий день','2026-04-12':'Великдень','2026-05-08':'День памʼяті та перемоги','2026-06-28':'День Конституції','2026-07-15':'День Української Державності','2026-08-24':'День Незалежності України','2026-10-01':'День захисників України','2026-12-25':'Різдво Христове','2027-01-01':'Новий рік','2027-08-24':'День Незалежності України'},
'de-DE':{'2026-01-01':'Neujahr','2026-04-03':'Karfreitag','2026-04-06':'Ostermontag','2026-05-01':'Tag der Arbeit','2026-05-14':'Christi Himmelfahrt','2026-05-25':'Pfingstmontag','2026-10-03':'Tag der Deutschen Einheit','2026-12-25':'1. Weihnachtstag','2026-12-26':'2. Weihnachtstag','2027-01-01':'Neujahr','2027-10-03':'Tag der Deutschen Einheit'},
'it-IT':{'2026-01-01':'Capodanno','2026-01-06':'Epifania','2026-04-06':'Lunedì dell’Angelo','2026-04-25':'Festa della Liberazione','2026-05-01':'Festa dei Lavoratori','2026-06-02':'Festa della Repubblica','2026-08-15':'Ferragosto','2026-11-01':'Ognissanti','2026-12-08':'Immacolata Concezione','2026-12-25':'Natale','2026-12-26':'Santo Stefano'},
'nl-NL':{'2026-01-01':'Nieuwjaarsdag','2026-04-06':'Tweede Paasdag','2026-04-27':'Koningsdag','2026-05-05':'Bevrijdingsdag','2026-05-14':'Hemelvaartsdag','2026-05-25':'Tweede Pinksterdag','2026-12-25':'Eerste Kerstdag','2026-12-26':'Tweede Kerstdag'},
'pl-PL':{'2026-01-01':'Nowy Rok','2026-01-06':'Trzech Króli','2026-04-06':'Poniedziałek Wielkanocny','2026-05-01':'Święto Pracy','2026-05-03':'Święto Konstytucji 3 Maja','2026-06-04':'Boże Ciało','2026-08-15':'Wniebowzięcie NMP','2026-11-01':'Wszystkich Świętych','2026-11-11':'Święto Niepodległości','2026-12-25':'Boże Narodzenie'},
'tr-TR':{'2026-01-01':'Yılbaşı','2026-04-23':'Ulusal Egemenlik ve Çocuk Bayramı','2026-05-01':'Emek ve Dayanışma Günü','2026-05-19':'Atatürk’ü Anma, Gençlik ve Spor Bayramı','2026-07-15':'Demokrasi ve Millî Birlik Günü','2026-08-30':'Zafer Bayramı','2026-10-29':'Cumhuriyet Bayramı'},
'ro-RO':{'2026-01-01':'Anul Nou','2026-01-24':'Ziua Unirii Principatelor','2026-04-12':'Paștele','2026-05-01':'Ziua Muncii','2026-06-01':'Ziua Copilului','2026-08-15':'Adormirea Maicii Domnului','2026-11-30':'Sfântul Andrei','2026-12-01':'Ziua Națională a României','2026-12-25':'Crăciunul'},
'cs-CZ':{'2026-01-01':'Nový rok','2026-04-03':'Velký pátek','2026-04-06':'Velikonoční pondělí','2026-05-01':'Svátek práce','2026-05-08':'Den vítězství','2026-07-05':'Cyril a Metoděj','2026-09-28':'Den české státnosti','2026-10-28':'Vznik ČSR','2026-11-17':'Den boje za svobodu','2026-12-24':'Štědrý den','2026-12-25':'1. svátek vánoční'},
'hu-HU':{'2026-01-01':'Újév','2026-03-15':'Nemzeti ünnep (1848)','2026-04-06':'Húsvéthétfő','2026-05-01':'A munka ünnepe','2026-05-25':'Pünkösdhétfő','2026-08-20':'Államalapítás ünnepe','2026-10-23':'Nemzeti ünnep (1956)','2026-11-01':'Mindenszentek','2026-12-25':'Karácsony'},
'bg-BG':{'2026-01-01':'Нова година','2026-03-03':'Ден на Освобождението','2026-04-12':'Великден','2026-05-01':'Ден на труда','2026-05-06':'Гергьовден','2026-05-24':'Ден на българската просвета','2026-09-06':'Ден на Съединението','2026-09-22':'Ден на Независимостта','2026-12-25':'Коледа'},
'hr-HR':{'2026-01-01':'Nova godina','2026-01-06':'Bogojavljenje','2026-04-06':'Uskrsni ponedjeljak','2026-05-01':'Praznik rada','2026-05-30':'Dan državnosti','2026-06-22':'Dan antifašističke borbe','2026-08-05':'Dan pobjede','2026-08-15':'Velika Gospa','2026-11-18':'Dan sjećanja','2026-12-25':'Božić'},
'da-DK':{'2026-01-01':'Nytårsdag','2026-04-02':'Skærtorsdag','2026-04-03':'Langfredag','2026-04-06':'Anden påskedag','2026-05-14':'Kristi himmelfartsdag','2026-05-25':'Anden pinsedag','2026-06-05':'Grundlovsdag','2026-12-25':'Juledag','2026-12-26':'Anden juledag'},
'nb-NO':{'2026-01-01':'Første nyttårsdag','2026-04-02':'Skjærtorsdag','2026-04-03':'Langfredag','2026-04-06':'Andre påskedag','2026-05-01':'Arbeidernes dag','2026-05-14':'Kristi himmelfartsdag','2026-05-17':'Grunnlovsdagen','2026-05-25':'Andre pinsedag','2026-12-25':'Første juledag'},
'fi-FI':{'2026-01-01':'Uudenvuodenpäivä','2026-01-06':'Loppiainen','2026-04-03':'Pitkäperjantai','2026-04-06':'Toinen pääsiäispäivä','2026-05-01':'Vappu','2026-05-14':'Helatorstai','2026-06-20':'Juhannuspäivä','2026-12-06':'Itsenäisyyspäivä','2026-12-25':'Joulupäivä'},
'ga-IE':{'2026-01-01':'Lá Caille','2026-02-02':'Lá Fhéile Bríde (St Brigid’s Day)','2026-03-17':'Lá Fhéile Pádraig (St Patrick’s Day)','2026-04-06':'Luan Cásca','2026-05-04':'Lá Saoire Bealtaine','2026-06-01':'Lá Saoire Meithimh','2026-08-03':'Lá Saoire Lúnasa','2026-10-26':'Lá Saoire Samhna','2026-12-25':'Lá Nollag','2026-12-26':'Lá Fhéile Stiofáin'},
'he-IL':{'2026-04-02':'פסח (Passover)','2026-04-22':'יום העצמאות (Independence Day)','2026-05-22':'שבועות (Shavuot)','2026-09-12':'ראש השנה (Rosh Hashanah)','2026-09-21':'יום כיפור (Yom Kippur)','2026-09-26':'סוכות (Sukkot)','2027-04-22':'פסח (Passover)','2027-10-02':'ראש השנה (Rosh Hashanah)'},
'fa-IR':{'2026-03-21':'نوروز (Nowruz)','2026-03-22':'عید نوروز','2026-04-02':'سیزده‌بدر (Nature Day)','2027-03-21':'نوروز (Nowruz)','2027-04-02':'سیزده‌بدر (Nature Day)'},
'ur-PK':{'2026-02-05':'Kashmir Solidarity Day','2026-03-23':'Pakistan Day','2026-05-01':'Labour Day','2026-08-14':'Independence Day (یوم آزادی)','2026-11-09':'Iqbal Day','2026-12-25':'Quaid-e-Azam Day','2027-03-23':'Pakistan Day','2027-08-14':'Independence Day'},
'zh-CN':{'2026-01-01':'元旦 (New Year)','2026-02-17':'春节 (Spring Festival)','2026-04-05':'清明节 (Qingming)','2026-05-01':'劳动节 (Labour Day)','2026-06-19':'端午节 (Dragon Boat)','2026-09-25':'中秋节 (Mid-Autumn)','2026-10-01':'国庆节 (National Day)','2027-02-06':'春节 (Spring Festival)'},
'zh-TW':{'2026-01-01':'元旦','2026-02-17':'農曆春節','2026-02-28':'和平紀念日','2026-04-04':'兒童節','2026-04-05':'清明節','2026-06-19':'端午節','2026-09-25':'中秋節','2026-10-10':'國慶日','2027-02-06':'農曆春節'},
'ko-KR':{'2026-01-01':'신정 (New Year)','2026-02-17':'설날 (Seollal)','2026-03-01':'삼일절 (March 1st)','2026-05-05':'어린이날 (Children’s Day)','2026-06-06':'현충일 (Memorial Day)','2026-08-15':'광복절 (Liberation Day)','2026-09-25':'추석 (Chuseok)','2026-10-03':'개천절','2026-10-09':'한글날 (Hangul Day)','2026-12-25':'성탄절'},
'bn-BD':{'2026-02-21':'শহীদ দিবস (Language Movement Day)','2026-03-26':'স্বাধীনতা দিবস (Independence Day)','2026-04-14':'পহেলা বৈশাখ (Bengali New Year)','2026-05-01':'মে দিবস (May Day)','2026-12-16':'বিজয় দিবস (Victory Day)','2027-02-21':'শহীদ দিবস','2027-04-14':'পহেলা বৈশাখ'},
'id-ID':{'2026-01-01':'Tahun Baru','2026-03-19':'Hari Suci Nyepi','2026-05-01':'Hari Buruh','2026-06-01':'Hari Lahir Pancasila','2026-08-17':'Hari Kemerdekaan RI','2026-12-25':'Hari Raya Natal','2027-08-17':'Hari Kemerdekaan RI'},
'vi-VN':{'2026-01-01':'Tết Dương lịch','2026-02-17':'Tết Nguyên Đán','2026-04-26':'Giỗ Tổ Hùng Vương','2026-04-30':'Ngày Giải phóng miền Nam','2026-05-01':'Ngày Quốc tế Lao động','2026-09-02':'Ngày Quốc khánh','2027-02-06':'Tết Nguyên Đán'},
'th-TH':{'2026-01-01':'วันขึ้นปีใหม่','2026-04-06':'วันจักรี','2026-04-13':'วันสงกรานต์ (Songkran)','2026-04-14':'วันสงกรานต์','2026-04-15':'วันสงกรานต์','2026-05-01':'วันแรงงาน','2026-07-28':'วันเฉลิมพระชนมพรรษา','2026-08-12':'วันแม่แห่งชาติ','2026-12-05':'วันพ่อแห่งชาติ','2026-12-10':'วันรัฐธรรมนูญ'},
'ms-MY':{'2026-01-01':'Tahun Baru','2026-02-17':'Tahun Baru Cina','2026-05-01':'Hari Pekerja','2026-08-31':'Hari Kebangsaan (Merdeka)','2026-09-16':'Hari Malaysia','2026-12-25':'Hari Krismas','2027-08-31':'Hari Kebangsaan'},
'fil-PH':{'2026-01-01':'New Year’s Day','2026-04-02':'Maundy Thursday','2026-04-03':'Good Friday','2026-04-09':'Araw ng Kagitingan','2026-05-01':'Labor Day','2026-06-12':'Araw ng Kalayaan (Independence Day)','2026-08-31':'National Heroes Day','2026-11-30':'Bonifacio Day','2026-12-25':'Christmas Day','2026-12-30':'Rizal Day'},
'sw-KE':{'2026-01-01':'New Year’s Day','2026-05-01':'Labour Day','2026-06-01':'Madaraka Day','2026-10-10':'Mazingira Day','2026-10-20':'Mashujaa Day','2026-12-12':'Jamhuri Day','2026-12-25':'Christmas Day','2026-12-26':'Boxing Day'},
'am-ET':{'2026-01-07':'ገና (Ethiopian Christmas)','2026-01-19':'ጥምቀት (Timkat)','2026-03-02':'የአድዋ ድል (Adwa Victory Day)','2026-05-01':'Labour Day','2026-05-05':'Patriots’ Victory Day','2026-09-11':'እንቁጣጣሽ (Enkutatash New Year)','2026-09-27':'መስቀል (Meskel)'},
'ha-NG':{'2026-01-01':'New Year’s Day','2026-05-01':'Workers’ Day','2026-06-12':'Democracy Day','2026-10-01':'Independence Day','2026-12-25':'Christmas Day','2026-12-26':'Boxing Day'},
'zu-ZA':{'2026-01-01':'New Year’s Day','2026-03-21':'Human Rights Day','2026-04-27':'Freedom Day','2026-05-01':'Workers’ Day','2026-06-16':'Youth Day','2026-08-09':'National Women’s Day','2026-09-24':'Heritage Day','2026-12-16':'Day of Reconciliation','2026-12-25':'Christmas Day','2026-12-26':'Day of Goodwill'}
};
const CULTURE_WRAPPERS={
'en-GB':{w1:'Overall / Cash ISA (£20,000 cap)',w2:'Pension / SIPP (£60,000 allowance)',w3:'Lifetime ISA (£4,000 bonus cap)',depositGuard:'UK FSCS (£120,000 per banking group)'},
'en-US':{w1:'Roth / Traditional IRA (Annual Cap)',w2:'401(k) / Workplace Retirement',w3:'HSA / Goal Savings Reserve',depositGuard:'US FDIC ($250,000 per insured bank)'},
'ja-JP':{w1:'NISA Tax-Free Growth Pot',w2:'iDeCo Retirement Plan',w3:'Household Goal Reserve',depositGuard:'Japan DICJ Deposit Protection'},
'fr-FR':{w1:'Livret A / PEA Savings',w2:'PER Retirement Plan',w3:'Assurance-Vie / Goal Reserve',depositGuard:'FGDR (€100,000 EU deposit guarantee)'},
'sv-SE':{w1:'ISK Investment Savings Account',w2:'Tjänstepension / Retirement',w3:'Buffertsparande Reserve',depositGuard:'Riksgälden Deposit Guarantee'},
'es-ES':{w1:'Fondos / Tax-Deferred Savings',w2:'Plan de Pensiones',w3:'Reserva Familiar / Goal Pot',depositGuard:'FGD (€100,000 EU deposit guarantee)'},
'hi-IN':{w1:'PPF / ELSS Tax-Saver Pot',w2:'NPS Retirement Tier',w3:'Emergency &amp; Goal Reserve',depositGuard:'DICGC Bank Deposit Cover'},
'ar-AE':{w1:'Tax-Free Savings &amp; Index Pot',w2:'End-of-Service / Retirement Pot',w3:'Family Goal Reserve',depositGuard:'Regulated Bank Custody'},
'en-JM':{w1:'Tax-Advantaged / Unit Trust Pot',w2:'Approved Retirement Scheme',w3:'Home &amp; Family Goal Pot',depositGuard:'JDIC Deposit Insurance'},
'en-NG':{w1:'Treasury / Mutual Fund Pot',w2:'RSA Pension Contribution',w3:'Target Savings Reserve',depositGuard:'NDIC Deposit Insurance'},
'pt-PT':{w1:'Certificados de Aforro / Poupança',w2:'PPR (Plano Poupança Reforma)',w3:'Fundo de Emergência &amp; Objetivos',depositGuard:'FGD (€100.000 garantia bancária UE)'},
'pt-BR':{w1:'Tesouro Direto / Renda Fixa (CDI)',w2:'Previdência Privada (PGBL / VGBL)',w3:'Reserva de Emergência &amp; Metas',depositGuard:'FGC (R$ 250.000 por instituição)'},
'el-GR':{w1:'Tax-Aware Savings &amp; UCITS ETF Pot',w2:'TEKA / Occupational Pension Pot',w3:'Family Reserve / Goal Pot',depositGuard:'TEKE (€100,000 EU deposit guarantee)'},
'ru-RU':{w1:'IIS Individual Investment Account',w2:'Long-Term Savings Program (PDS)',w3:'Liquid Reserve Pot',depositGuard:'DIA (₽1.4M statutory bank cover)'},
'uk-UA':{w1:'Military / Domestic Sovereign Bonds (OVDP)',w2:'Private Pension Reserve',w3:'Family Emergency Buffer',depositGuard:'DGF (Deposit Guarantee Fund)'},
'de-DE':{w1:'ETF-Sparplan / Tagesgeld (Sparerpauschbetrag)',w2:'bAV / Riester / Rürup Altersvorsorge',w3:'Notgroschen Reserve',depositGuard:'EdB (€100,000 EU deposit guarantee)'},
'it-IT':{w1:'PIR / BTP Valore Savings Pot',w2:'Fondo Pensione Complementare',w3:'Fondo di Emergenza',depositGuard:'FITD (€100,000 EU deposit guarantee)'},
'nl-NL':{w1:'Spaar- &amp; Beleggingsrekening (Box 3)',w2:'Pensioenbeleggen (Jaarruimte)',w3:'Noodbuffer Reserve',depositGuard:'DNB (€100,000 EU deposit guarantee)'},
'pl-PL':{w1:'IKE / IKZE Tax-Advantaged Account',w2:'PPK / Workplace Pension Pot',w3:'Poduszka Finansowa Reserve',depositGuard:'BFG (€100,000 EU deposit guarantee)'},
'tr-TR':{w1:'Term Deposit / Gold &amp; Fund Pot',w2:'BES Private Pension (30% State Match)',w3:'Acil Durum Fonu',depositGuard:'TMSF Deposit Insurance'},
'ro-RO':{w1:'Fidelis / Tezaur Tax-Free Bonds',w2:'Pilon II &amp; III Pension Pot',w3:'Fond de Urgență',depositGuard:'FGDB (€100,000 EU deposit guarantee)'},
'cs-CZ':{w1:'DIP Long-Term Investment Product',w2:'DPS Supplementary Pension',w3:'Finanční Rezerva',depositGuard:'GSFT (€100,000 EU deposit guarantee)'},
'hu-HU':{w1:'TBSZ Long-Term Tax-Free Account',w2:'NYESZ / Önkéntes Nyugdíjpénztár',w3:'Vésztartalék Buffer',depositGuard:'OBA (€100,000 EU deposit guarantee)'},
'bg-BG':{w1:'Savings &amp; EU ETF Account',w2:'Voluntary Pension Fund',w3:'Emergency Reserve Pot',depositGuard:'BDIF (€100,000 EU deposit guarantee)'},
'hr-HR':{w1:'Treasury Bills &amp; ETF Savings',w2:'III. Stup Voluntary Pension',w3:'Krizni Fond Buffer',depositGuard:'HAOD (€100,000 EU deposit guarantee)'},
'da-DK':{w1:'Aktiesparekonto (ASK)',w2:'Aldersopsparing / Ratepension',w3:'Nødopsparing Reserve',depositGuard:'Garantiformuen (€100,000 cover)'},
'nb-NO':{w1:'Aksjesparekonto (ASK)',w2:'IPS / Tjenestepensjon',w3:'Bufferkonto Reserve',depositGuard:'Bankenes sikringsfond (2M NOK)'},
'fi-FI':{w1:'Osakesäästötili (OST)',w2:'Työeläke &amp; Vapaaehtoinen Säästö',w3:'Puskurirahasto Reserve',depositGuard:'RVV (€100,000 EU deposit guarantee)'},
'ga-IE':{w1:'State Savings &amp; Deposit Pot',w2:'PRSA / Occupational Pension',w3:'Rainy Day Reserve',depositGuard:'DGS (€100,000 EU deposit guarantee)'},
'he-IL':{w1:'Keren Hishtalmut / Kupat Gemel LeHashkaa',w2:'Pension Fund (Keren Pensia)',w3:'Emergency Reserve Pot',depositGuard:'Regulated Bank Custody'},
'fa-IR':{w1:'Liquid Savings &amp; Fixed-Income Pot',w2:'Long-Term Retirement Reserve',w3:'Household Safety Buffer',depositGuard:'Central Bank Regulated Deposit'},
'ur-PK':{w1:'National Savings / Shariah Mutual Pot',w2:'Voluntary Pension Scheme (VPS)',w3:'Emergency Family Reserve',depositGuard:'DPC Regulated Bank Cover'},
'zh-CN':{w1:'Liquid Treasury &amp; Index Fund Pot',w2:'Personal Pension Account (个人养老金)',w3:'Household Emergency Reserve',depositGuard:'Deposit Insurance (¥500,000 cover)'},
'zh-TW':{w1:'ETF Regular Savings (定期定額)',w2:'Labor Pension Voluntary 6%',w3:'Emergency Living Buffer',depositGuard:'CDIC (NT$3M deposit cover)'},
'ko-KR':{w1:'ISA Tax-Advantaged Account',w2:'IRP / Pension Savings (연금저축)',w3:'Emergency Reserve Pot',depositGuard:'KDIC (₩50M deposit cover)'},
'bn-BD':{w1:'Sanchayapatra / DPS Savings Pot',w2:'Universal Pension Scheme',w3:'Family Safety Reserve',depositGuard:'Bangladesh Bank Deposit Cover'},
'id-ID':{w1:'SBN Retail Bonds &amp; Money Market Pot',w2:'DPLK / BPJS JHT Retirement',w3:'Dana Darurat Buffer',depositGuard:'LPS Deposit Insurance (Rp 2B)'},
'vi-VN':{w1:'Term Savings &amp; Index Fund Pot',w2:'Voluntary Social / Retirement Pot',w3:'Quỹ Dự Phòng Buffer',depositGuard:'DIV Deposit Insurance'},
'th-TH':{w1:'SSF / Thai ESG Tax-Advantaged Pot',w2:'RMF / Provident Fund',w3:'Emergency Reserve Pot',depositGuard:'DPA (฿1M deposit protection)'},
'ms-MY':{w1:'ASB / Tabung Haji / Shariah Unit Trust',w2:'KWSP / EPF &amp; PRS Retirement',w3:'Tabung Kecemasan Buffer',depositGuard:'PIDM (RM250,000 protection)'},
'fil-PH':{w1:'Pag-IBIG MP2 Tax-Free Savings',w2:'PERA / SSS Retirement Pot',w3:'Emergency Family Buffer',depositGuard:'PDIC (₱500,000 deposit cover)'},
'sw-KE':{w1:'SACCO / Money Market Fund Pot',w2:'NSSF / Personal Pension Plan',w3:'Chama &amp; Emergency Buffer',depositGuard:'KDIC Deposit Protection'},
'am-ET':{w1:'Cooperative &amp; Fixed Savings Pot',w2:'Long-Term Retirement Reserve',w3:'Equb &amp; Family Safety Buffer',depositGuard:'NBE Regulated Bank Cover'},
'ha-NG':{w1:'Treasury Bills / Shariah Sukuk Pot',w2:'RSA / Micro-Pension Plan',w3:'Adashi &amp; Emergency Buffer',depositGuard:'NDIC Regulated Bank Cover'},
'zu-ZA':{w1:'TFSA Tax-Free Savings (R36k/yr)',w2:'Retirement Annuity (RA)',w3:'Stokvel &amp; Emergency Buffer',depositGuard:'CODI (R100,000 deposit cover)'}
};
let _horologicalTickTimer=null,_mmDragCache={hw:48,hh:22},_modalTrapHandler=null;
function getActiveCultureHolidays(){
const cid=getActiveCulture().id||'en-GB';
if(cid==='en-GB')return UK_HOLIDAYS;
return CULTURE_HOLIDAYS[cid]||{};
}
function getLocalizedCrisisInfo(){
const c=getActiveCulture();
return CULTURE_CRISIS_LINES[c.id]||CULTURE_CRISIS_LINES['en-GB'];
}
function getLocalizedCrisisHtml(compact=false){
const cr=getLocalizedCrisisInfo(),c=getActiveCulture();
return compact
? `${c.flag} <b>${cr.label}:</b> Emergency <b>${cr.emergency}</b> · ${cr.lines}`
: `<b>🚨 ${c.flag} ${cr.label}:</b> Immediate danger <b>${cr.emergency}</b> · ${cr.lines}`;
}
function getActiveCultureWrappers(){
return CULTURE_WRAPPERS[getActiveCulture().id]||CULTURE_WRAPPERS['en-GB'];
}
function resolveEffectiveTheme(){
const raw=state.theme||'obsidian';
if(raw!=='auto')return raw;
const h=new Date(getAuthoritativeNowMs()).getHours();
if(h>=6&&h<13)return'daylight';
if(h>=13&&h<18)return'paper';
if(h>=18&&h<22)return'slate';
return'obsidian';
}
function toggleNeuroEasyRead(){
const n=ensureNeuroState();n.easyRead=!n.easyRead;
tactileTick('tap');saveState();renderAll();
showToast(n.easyRead?'💬 Easy Read Plain Language ON':'Standard Labels restored');
}
function toggleCultureRtl(){
const n=ensureNeuroState();n.rtlLayout=!n.rtlLayout;
tactileTick('tap');applyPrefs();saveState();renderAll();
showToast(n.rtlLayout?'↔ Right-to-Left (RTL) layout ON':'Left-to-Right (LTR) layout restored');
}
function toggleLoungeSafeGlow(){
const n=ensureNeuroState();n.safeGlow=(n.safeGlow===false)?true:false;
tactileTick('tap');saveState();
if(loungeOpen)renderLoungeHud();
showToast(n.safeGlow!==false?'🛡️ Safe Glow ON — gentle <3Hz visual comfort active':'Full Optical Intensity ON (ensure visual comfort)');
}
function isQuietNightMode(){return!!(state&&state.quietNightMode);}
function isQuietNightActiveHere(){return isQuietNightMode()&&(!!loungeOpen||state.activeTab==='games');}
function syncQuietNightUi(){
const on=isQuietNightMode();
document.body.classList.toggle('quiet-night-mode',on);
const ov=document.getElementById('loungeOverlay');
if(ov)ov.classList.toggle('quiet-night',on);
const lb=document.getElementById('loungeQuietNightBtn');
if(lb){
lb.classList.toggle('is-on',on);
lb.setAttribute('aria-pressed',on?'true':'false');
lb.textContent=on?'🌙 Quiet Night ON':'🌙 Quiet Night';
}
const zb=document.getElementById('loungeZenQuietBtn');
if(zb){
zb.classList.toggle('is-live',on);
zb.setAttribute('aria-pressed',on?'true':'false');
zb.title=on?'Quiet / Night Mode ON — tap to restore sound & brightness':'Quiet / Night Mode OFF — tap for silent, dim night play';
}
document.querySelectorAll('[data-qn-btn]').forEach(btn=>{
btn.classList.toggle('is-on',on);
btn.setAttribute('aria-pressed',on?'true':'false');
const isLiteBtn=btn.getAttribute('data-qn-btn')==='lite';
btn.textContent=isLiteBtn?(on?'🌙 Quiet / Night Mode: ON':'🌙 Quiet / Night Mode: OFF'):(on?'🌙 Quiet / Night ON':'🌙 Quiet / Night');
});
}
function toggleQuietNightMode(forceVal){
const next=typeof forceVal==='boolean'?forceVal:!isQuietNightMode();
state.quietNightMode=next;
if(next){
if(typeof releaseAllLoungeVoices==='function')releaseAllLoungeVoices(true);
if(typeof clearEchoTimers==='function'&&loungeOpen&&state.audio.loungeMode==='memory_echo'){ }
}else{
tactileTick('tap');
}
saveState();
syncQuietNightUi();
if(loungeOpen)renderLoungeHud();
else if(state.activeTab==='games')renderWorkspace();
showToast(next?'🌙 Quiet / Night Mode ON — silent & dimmed for calm night play':'🔊 Quiet / Night Mode OFF — normal sound & brightness');
}
function getFriendlyNsSciLabel(nsId,sciFallback){
if(!ensureNeuroState().easyRead)return sciFallback;
return({ventral:'Calm &amp; Safe',sympathetic:'High Gear / Busy',dorsal:'Low Battery / Rest Mode',recovery:'Recharging'})[nsId]||sciFallback;
}
function breakWmSlotIntoTinyStep(idx){
const node=getWmLayerNode(state.wmPath,true),slot=node.slots[idx];
if(!slot||!slot.text)return;
const cur=slot.text.trim();
if(cur.startsWith('2-min start:')){showToast('Already broken down to a 2-minute micro-start!');return;}
const prev=cur;
slot.text=`2-min start: open & do just the first tiny piece of "${cur.slice(0,62)}"`;
tactileTick('breathe');saveState();renderWorkspace();
showToast('🪜 Turned into a low-friction 2-minute first step',()=>{const rn=getWmLayerNode(state.wmPath,true);rn.slots[idx].text=prev;saveState();renderWorkspace();});
}
function getTotalAudioGainDb(){
const a=state.audio||{};
const boostDb=20*Math.log10(Math.max(0.25,(Number(a.ampBoostPct)||100)/100));
return Math.round(((Number(a.preampDb)||0)+(Number(a.widebandDb)||0)+boostDb)*10)/10;
}
function logBodyMindRpe(rpeVal){
const b=ensureBodyMindState();
if(!Array.isArray(b.rpeLog))b.rpeLog=[];
const note=scrubUserText(document.getElementById('bmRpeNoteInp')?.value||'').trim()||'Mobility / Conditioning Session';
b.rpeLog.unshift({id:uid(),date:todayISO(),rpe:Math.max(1,Math.min(10,Number(rpeVal)||5)),note});
b.rpeLog=b.rpeLog.slice(0,24);
tactileTick('done');saveState();renderWorkspace();
showToast(`💪 Logged RPE ${rpeVal}/10 — balanced effort tracked privately`);
}
function scheduleHorologicalTick(){
if(_horologicalTickTimer){clearTimeout(_horologicalTickTimer);_horologicalTickTimer=null;}
const run=()=>{
try{tickClock();}catch(e){}
const msIntoSec=getAuthoritativeNowMs()%1000;
const delay=Math.max(120,1005-msIntoSec);
_horologicalTickTimer=setTimeout(run,delay);
};
const firstDelay=Math.max(120,1005-(getAuthoritativeNowMs()%1000));
_horologicalTickTimer=setTimeout(run,firstDelay);
}
function startCleanPersonalSlate(){
const snap=JSON.parse(JSON.stringify(state));
const keepTheme=state.theme,keepCulture=ensureNeuroState().cultureId,keepDepth=ensureNeuroState().depth;
clearAllPersistentMirrors();
idbClearAllMediaBlobs().catch(()=>{});
_mdLiveFieldsCache={};try{localStorage.removeItem(_getLiveFieldsStorageKey());}catch(e){}
openMorndelIdb().then(db=>{if(db&&db.objectStoreNames.contains('user_files')){const tx=db.transaction('user_files','readwrite');tx.objectStore('user_files').clear();}}).catch(()=>{});
localTracks=[];activeLocalIdx=-1;localPlayingIntent=false;
state=defaultState();
state.theme=keepTheme;
state.neuro.cultureId=keepCulture;
state.neuro.depth=keepDepth;
state.neuro.welcomeDone=true;
markDeviceSeenOnce();
saveState();flushStateSyncNow();applyPrefs();closeModal(true);renderAll();
openStartupAssistantModal(1,false);
showToast('✨ Clean Personal Slate ready — zero preset data',()=>{state=snap;saveState();applyPrefs();closeModal(true);renderAll();});
}
const STARTUP_LANGUAGES=[
{code:'en-GB',label:'English (United Kingdom)',cultureId:'en-GB',unOfficial:true},
{code:'en-US',label:'English (United States)',cultureId:'en-US'},
{code:'el-GR',label:'Ελληνικά (Greek · Greece & Cyprus)',cultureId:'el-GR'},
{code:'es-ES',label:'Español (Spanish)',cultureId:'es-ES',unOfficial:true},
{code:'fr-FR',label:'Français (French)',cultureId:'fr-FR',unOfficial:true},
{code:'ar-AE',label:'العربية (Arabic · RTL)',cultureId:'ar-AE',unOfficial:true},
{code:'zh-CN',label:'中文 简体 (Chinese Simplified)',cultureId:'zh-CN',unOfficial:true},
{code:'ru-RU',label:'Русский (Russian)',cultureId:'ru-RU',unOfficial:true},
{code:'de-DE',label:'Deutsch (German)',cultureId:'de-DE'},
{code:'pt-PT',label:'Português (Portugal)',cultureId:'pt-PT'},
{code:'pt-BR',label:'Português (Brasil)',cultureId:'pt-BR'},
{code:'it-IT',label:'Italiano (Italian)',cultureId:'it-IT'},
{code:'nl-NL',label:'Nederlands (Dutch)',cultureId:'nl-NL'},
{code:'pl-PL',label:'Polski (Polish)',cultureId:'pl-PL'},
{code:'uk-UA',label:'Українська (Ukrainian)',cultureId:'uk-UA'},
{code:'ro-RO',label:'Română (Romanian)',cultureId:'ro-RO'},
{code:'cs-CZ',label:'Čeština (Czech)',cultureId:'cs-CZ'},
{code:'hu-HU',label:'Magyar (Hungarian)',cultureId:'hu-HU'},
{code:'bg-BG',label:'Български (Bulgarian)',cultureId:'bg-BG'},
{code:'hr-HR',label:'Hrvatski (Croatian)',cultureId:'hr-HR'},
{code:'sv-SE',label:'Svenska (Swedish)',cultureId:'sv-SE'},
{code:'da-DK',label:'Dansk (Danish)',cultureId:'da-DK'},
{code:'nb-NO',label:'Norsk Bokmål (Norwegian)',cultureId:'nb-NO'},
{code:'fi-FI',label:'Suomi (Finnish)',cultureId:'fi-FI'},
{code:'ga-IE',label:'Gaeilge (Irish)',cultureId:'ga-IE'},
{code:'tr-TR',label:'Türkçe (Turkish)',cultureId:'tr-TR'},
{code:'he-IL',label:'עברית (Hebrew · RTL)',cultureId:'he-IL'},
{code:'fa-IR',label:'فارسی (Persian / Farsi · RTL)',cultureId:'fa-IR'},
{code:'ur-PK',label:'اردو (Urdu · RTL)',cultureId:'ur-PK'},
{code:'hi-IN',label:'हिन्दी (Hindi · India)',cultureId:'hi-IN'},
{code:'bn-BD',label:'বাংলা (Bengali · Bangladesh)',cultureId:'bn-BD'},
{code:'ja-JP',label:'日本語 (Japanese)',cultureId:'ja-JP'},
{code:'zh-TW',label:'中文 繁體 (Chinese Traditional)',cultureId:'zh-TW'},
{code:'ko-KR',label:'한국어 (Korean)',cultureId:'ko-KR'},
{code:'id-ID',label:'Bahasa Indonesia (Indonesian)',cultureId:'id-ID'},
{code:'vi-VN',label:'Tiếng Việt (Vietnamese)',cultureId:'vi-VN'},
{code:'th-TH',label:'ไทย (Thai)',cultureId:'th-TH'},
{code:'ms-MY',label:'Bahasa Melayu (Malay)',cultureId:'ms-MY'},
{code:'fil-PH',label:'Filipino (Tagalog · Philippines)',cultureId:'fil-PH'},
{code:'sw-KE',label:'Kiswahili (Swahili · East Africa)',cultureId:'sw-KE'},
{code:'am-ET',label:'አማርኛ (Amharic · Ethiopia)',cultureId:'am-ET'},
{code:'ha-NG',label:'Hausa (West Africa)',cultureId:'ha-NG'},
{code:'zu-ZA',label:'isiZulu (South Africa)',cultureId:'zu-ZA'},
{code:'en-JM',label:'English (Jamaica & Caribbean)',cultureId:'en-JM'},
{code:'en-NG',label:'English (Nigeria & West Africa)',cultureId:'en-NG'}
];
let _saStep=1;
function isStartupProfileComplete(){
const lang=String(state.userLanguage||'').trim();
const name=String(state.userName||'').trim();
const loc=String(state.userLocation||'').trim();
return !!(lang&&name&&loc);
}
function _saStepperHtml(step){
const items=[[1,'1. Profile (Optional)'],[2,'2. Cashflow (Optional)'],[3,'3. Preferences (Optional)']];
return `<div class="sa-stepper" role="navigation" aria-label="Setup steps">${items.map(([n,lbl])=>`<span class="sa-step-pill ${step===n?'active':(step>n?'done':'')}">${step>n?'✓ ':''}${lbl}</span>`).join('')}</div>`;
}
function openStartupAssistantModal(step=1,locked=false){
_saStep=(step===2||step===3)?step:1;
const n=ensureNeuroState(),disp=state.displayCurrency||'GBP',dispSym=(WE_CURRENCIES[disp]?.symbol||'£').trim();
if(_saStep===1){
const curLang=String(state.userLanguage||'');
const curName=String(state.userName||'');
const curLoc=String(state.userLocation||'');
const curCult=String(n.cultureId||'en-GB');
openModal(
`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="badge b-green">✨ Quick Setup</span><span class="badge b-muted">Optional · Skip Anytime</span><button type="button" id="saUkResetBtn" class="i18n-en-reset" data-no-i18n="1" style="min-height:24px;padding:1px 8px;font-size:10.8px;${(curLang&&curLang!=='en-GB')?'':'display:none;'}" data-action="d26" title="Reset to Default UK English (en-GB)">🇬🇧 UK English</button></div><div class="card-title mt-10">Personalise Your Profile (Optional)</div><div class="card-sub">Everything is optional and saved only on this device. Enter what you like, or skip straight into MORNDEL — we will not ask again on this device.</div></div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d741" title="Restore existing data from your device vault file">📂 Restore Vault</button><button type="button" class="btn btn-sm btn-ghost" data-action="d594">Skip All →</button><button type="button" class="btn btn-sm" data-action="d591" aria-label="Close setup assistant">✕</button></div></div>`
+_saStepperHtml(1)
+`<form class="stack" style="gap:11px" data-on-submit="d592">`
+`<div id="saErrBox" class="sa-err-box" role="alert"></div>`
+`<div class="qa-field"><label class="qa-label" for="saLangSel">Language (Optional)</label><select id="saLangSel" class="select" data-on-change="d593"><option value="" ${!curLang?'selected':''}>Keep default (English UK) or choose...</option>${STARTUP_LANGUAGES.map(l=>`<option value="${esc(l.code)}" data-no-i18n="1" ${curLang===l.code?'selected':''}>${esc(l.label)}</option>`).join('')}</select></div>`
+`<div class="qa-form-grid qa-cols-2">`
+`<div class="qa-field"><label class="qa-label" for="saNameInp">Name (Optional)</label><input id="saNameInp" class="input" value="${esc(curName)}" placeholder="Leave blank to skip" autocomplete="name"></div>`
+`<div class="qa-field"><label class="qa-label" for="saLocInp">Location (Optional)</label><input id="saLocInp" class="input" value="${esc(curLoc)}" placeholder="City, town, or country (optional)" autocomplete="address-level2"></div>`
+`</div>`
+`<div class="sa-opt-card"><div class="qa-field"><label class="qa-label" for="saCultSel">Calendar Holidays &amp; Regional Rhythm (Optional)</label><select id="saCultSel" class="select">${Object.values(CULTURE_PROFILES).map(cp=>`<option value="${esc(cp.id)}" ${curCult===cp.id?'selected':''}>${cp.flag} ${esc(cp.name)} (${esc(cp.currency)})</option>`).join('')}</select></div><span style="font-size:11.4px;color:var(--text-muted)">Sets local public holidays, currency symbol, week start, and local helpline routing.</span></div>`
+`<div class="between" style="gap:8px;margin-top:4px"><button type="button" class="btn btn-sm" data-action="d594">Skip All →</button><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d608">Skip Profile →</button><button type="submit" class="btn btn-primary btn-sm">Save &amp; Continue →</button></div></div>`
+`</form>`,
{locked:false}
);
return;
}
if(_saStep===2){
const openVal=state.cashflow.openingSavings>0?Math.round(convertCurrency(state.cashflow.openingSavings,'GBP',disp)):'';
const wageVal=state.cashflow.netHourlyWage>0?convertCurrency(state.cashflow.netHourlyWage,'GBP',disp).toFixed(2):'';
openModal(
`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="badge b-accent">Step 2 of 3</span><span class="badge b-muted">Optional · Skip Anytime</span></div><div class="card-title mt-10">Cashflow Configuration (Optional)</div><div class="card-sub">Start with the numbers that matter to you — or skip to keep a clean slate until you’re ready. Everything stays private on your device.</div></div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-ghost" data-action="d594">Skip All →</button><button type="button" class="btn btn-sm" data-action="d591" aria-label="Close setup assistant">✕</button></div></div>`
+_saStepperHtml(2)
+`<form class="stack" style="gap:11px" data-on-submit="d595">`
+`<div class="qa-form-grid qa-cols-3">`
+`<div class="qa-field"><label class="qa-label" for="saCcySel">Display Currency</label><select id="saCcySel" class="select" data-on-change="d596">${Object.values(WE_CURRENCIES).map(cc=>`<option value="${esc(cc.code)}" ${disp===cc.code?'selected':''}>${esc(cc.code)} (${esc(cc.symbol.trim())})</option>`).join('')}</select></div>`
+`<div class="qa-field"><label class="qa-label" for="saOpenSav">Opening Savings (${esc(dispSym)})</label><input id="saOpenSav" class="input input-num" type="number" min="0" step="1" value="${openVal}" placeholder="0"></div>`
+`<div class="qa-field"><label class="qa-label" for="saWage">Hourly Rate (${esc(dispSym)}/hr)</label><input id="saWage" class="input input-num" type="number" min="0" step="0.01" value="${wageVal}" placeholder="0.00"></div>`
+`</div>`
+`<div class="qa-form-grid qa-cols-2">`
+`<div class="qa-field"><label class="qa-label" for="saMonInc">Monthly Income (${esc(dispSym)}, optional)</label><input id="saMonInc" class="input input-num" type="number" min="0" step="0.01" placeholder="0.00"></div>`
+`<div class="qa-field"><label class="qa-label" for="saMonExp">Main Monthly Expense (${esc(dispSym)}, optional)</label><input id="saMonExp" class="input input-num" type="number" min="0" step="0.01" placeholder="0.00"></div>`
+`</div>`
+`<div class="between" style="gap:8px;margin-top:4px"><button type="button" class="btn btn-sm" data-action="d597">← Back</button><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d598">Skip Cashflow →</button><button type="submit" class="btn btn-primary btn-sm">Save &amp; Continue →</button></div></div>`
+`</form>`,
{locked:false}
);
return;
}
openModal(
`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="badge b-indigo">Step 3 of 3</span><span class="badge b-muted">Optional · Skip Anytime</span></div><div class="card-title mt-10">Workspace &amp; Comfort Preferences (Optional)</div><div class="card-sub">Shape MORNDEL to fit your eyes, pace, and rhythm — or skip straight in and adjust anytime from Control Centre.</div></div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-ghost" data-action="d594">Skip &amp; Start →</button><button type="button" class="btn btn-sm" data-action="d591" aria-label="Close setup assistant">✕</button></div></div>`
+_saStepperHtml(3)
+`<form class="stack" style="gap:10px" data-on-submit="d599">`
+`<div class="sa-opt-card"><span class="qa-label">Theme &amp; Clock</span><div class="row" style="gap:5px">${THEMES.map(t=>`<button type="button" class="btn btn-sm ${state.theme===t.id?'btn-primary':''}" style="flex:1" data-action="d600" data-a0="${esc(t.id)}">${esc(t.label)}</button>`).join('')}</div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm ${state.clock24h?'btn-primary':''}" style="flex:1" data-action="d601">24-Hour Clock</button><button type="button" class="btn btn-sm ${!state.clock24h?'btn-primary':''}" style="flex:1" data-action="d602">12-Hour Clock</button></div></div>`
+`<div class="sa-opt-card"><span class="qa-label">Experience Depth &amp; Accessibility</span><div class="row" style="gap:5px">${[['explore','🌱 Explore'],['flow','🌊 Flow'],['mastery','🧭 Mastery']].map(([k,l])=>`<button type="button" class="btn btn-sm ${n.depth===k?'btn-primary':''}" style="flex:1" data-action="d603" data-a0="${esc(k)}">${l}</button>`).join('')}</div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm ${n.easyRead?'btn-primary':''}" style="flex:1" data-action="d604">💬 Easy Read</button><button type="button" class="btn btn-sm ${n.sensoryShield?'btn-primary':''}" style="flex:1" data-action="d605">🛡️ Sensory Shield</button><button type="button" class="btn btn-sm ${n.largeText?'btn-primary':''}" style="flex:1" data-action="d606">Aa+ Text</button><button type="button" class="btn btn-sm ${n.rtlLayout?'btn-primary':''}" style="flex:1" data-action="d607">⇄ RTL</button></div></div>`
+`<div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="saMantraInp">Daily Mantra (Optional)</label><input id="saMantraInp" class="input" value="${esc(state.mantraText||'')}" placeholder="Leave blank to skip"></div><div class="qa-field"><label class="qa-label" for="saWakeInp">First Wake Alarm (Optional)</label><input id="saWakeInp" class="input mono" type="time"></div></div>`
+`<div class="between" style="gap:8px;margin-top:4px"><button type="button" class="btn btn-sm" data-action="d608">← Back</button><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d609">Skip Preferences</button><button type="submit" class="btn btn-primary btn-sm">Finish &amp; Launch MORNDEL ✨</button></div></div>`
+`</form>`,
{locked:false}
);
}
function onStartupLangChange(code){
const hit=STARTUP_LANGUAGES.find(l=>l.code===code);
const sel=document.getElementById('saCultSel');
if(hit&&sel&&CULTURE_PROFILES[hit.cultureId])sel.value=hit.cultureId;
if(code&&typeof setAppLanguage==='function'){
setAppLanguage(code,{syncCulture:false,reRender:false,save:false,announce:false,bypassLock:true});
const rb=document.getElementById('saUkResetBtn');
if(rb)rb.style.display=(code!=='en-GB')?'inline-flex':'none';
}
}
function saveStartupEssentials(){
const lang=String(document.getElementById('saLangSel')?.value||'').trim();
const name=scrubUserText(document.getElementById('saNameInp')?.value||'').trim();
const loc=scrubUserText(document.getElementById('saLocInp')?.value||'').trim();
const cultId=String(document.getElementById('saCultSel')?.value||'').trim();
if(lang)state.userLanguage=lang;
state.userName=name;
state.userLocation=loc;
if(loc&&state.audio&&state.audio.reception&&!state.audio.reception.localArea)state.audio.reception.localArea=loc;
if(name){
const cp=typeof ensureCommsProfile==='function'?ensureCommsProfile():null;
if(cp&&cp.accounts&&cp.accounts[0]){
cp.accounts[0].displayName=name;
if(!cp.accounts[0].handle)cp.accounts[0].handle='@'+(name.toLowerCase().replace(/[^a-z0-9]/g,'')||'me')+'.local';
}
}
const n=ensureNeuroState();
const mapped=lang?((STARTUP_LANGUAGES.find(l=>l.code===lang)||{}).cultureId):'';
const targetCult=(cultId&&CULTURE_PROFILES[cultId])?cultId:(mapped&&CULTURE_PROFILES[mapped]?mapped:n.cultureId);
if(targetCult&&CULTURE_PROFILES[targetCult]){
n.cultureId=targetCult;
const cObj=CULTURE_PROFILES[targetCult];
state.clock24h=!!cObj.clock24h;
if(WE_CURRENCIES[cObj.currency]){state.displayCurrency=cObj.currency;state.currency=WE_CURRENCIES[cObj.currency].symbol;}
}
if(lang&&typeof I18N_LANG_META!=='undefined'&&I18N_LANG_META[lang])n.rtlLayout=!!I18N_LANG_META[lang].rtl;
if(lang)document.documentElement.lang=lang;
document.documentElement.dir=n.rtlLayout?'rtl':'ltr';
markDeviceSeenOnce();
ensureSovereignDeviceState();
sealSovereignDeviceConfig().catch(()=>{});
tactileTick('done');
saveState();flushStateSyncNow();applyPrefs();tickClock();renderAll();
openStartupAssistantModal(2,false);
}
function saveStartupCashflow(skip){
if(!skip){
const disp=state.displayCurrency||'GBP';
const openRaw=Number(document.getElementById('saOpenSav')?.value||0);
const wageRaw=Number(document.getElementById('saWage')?.value||0);
const incRaw=Number(document.getElementById('saMonInc')?.value||0);
const expRaw=Number(document.getElementById('saMonExp')?.value||0);
if(openRaw>0)state.cashflow.openingSavings=convertCurrency(openRaw,disp,'GBP');
if(wageRaw>0)state.cashflow.netHourlyWage=convertCurrency(wageRaw,disp,'GBP');
if(incRaw>0)state.cashflow.items.push({id:uid(),name:'Monthly Income',kind:'income',scope:'personal',freq:'monthly',amount:incRaw,currency:disp,essential:false,dueDate:'',syncCal:true,custom:{'Provider / Account':'','Notes':''}});
if(expRaw>0)state.cashflow.items.push({id:uid(),name:'Main Monthly Expense',kind:'expense',scope:'household',freq:'monthly',amount:expRaw,currency:disp,essential:true,dueDate:'',syncCal:true,custom:{'Provider / Account':'','Notes':''}});
markDeviceSeenOnce();
saveState();flushStateSyncNow();renderAll();
}
openStartupAssistantModal(3,false);
}
function saveStartupPreferences(skip){
if(!skip){
const mTxt=scrubUserText(document.getElementById('saMantraInp')?.value||'').trim().slice(0,2400);
if(mTxt){state.mantraText=mTxt;state.mantraVisible=true;}
const wakeT=String(document.getElementById('saWakeInp')?.value||'').trim();
if(wakeT){
const{h,m}=parseHHMM(wakeT);
const cleanT=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
state.alarms=state.alarms||[];
state.alarms.unshift({id:uid(),time:cleanT,label:'Wake Alarm',days:[1,2,3,4,5],enabled:true,tone:'sunrise',stationId:state.audio.activeStationId||'fm_classic',snoozeMins:5,vibrate:true,pushWake:true,keepAwake:true,lastFiredKey:''});
state.alarms.sort((a,b)=>a.time.localeCompare(b.time));
syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();
}
}
markDeviceSeenOnce();
tactileTick('done');saveState();flushStateSyncNow();applyPrefs();closeModal(true);renderAll();
showToast(state.userName?`✨ Welcome, ${state.userName} — MORNDEL is ready`:'✨ MORNDEL is ready');
maybePromptIosHomeScreenPermanence();
}
function skipOptionalStartupSteps(){
markDeviceSeenOnce();
saveState();flushStateSyncNow();applyPrefs();closeModal(true);renderAll();
showToast(state.userName?`✨ Welcome, ${state.userName} — MORNDEL is ready`:'✨ MORNDEL is ready');
maybePromptIosHomeScreenPermanence();
}
function maybePromptIosHomeScreenPermanence(){
try{
if(state.iosA2hsNoticeSeen||isNativeAndroidApp())return;
const ua=navigator.userAgent||'';
const isIos=/iPad|iPhone|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&(navigator.maxTouchPoints||0)>1);
const isStandalone=!!window.navigator.standalone||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);
if(!isIos||isStandalone)return;
state.iosA2hsNoticeSeen=true;saveState(false);flushStateSyncNow();
setTimeout(()=>{showToast('📱 iPhone/iPad tip: Tap Share → Add to Home Screen so Safari keeps your local MORNDEL data permanently.');},2200);
}catch(e){}
}
function openWelcomeMirrorModal(){openStartupAssistantModal(1,false);}
function getOnDeviceStorageSummary(){
let kb=0;
try{kb=Math.round(((localStorage.getItem(STORAGE_KEY)||'').length*2)/1024);}catch(e){}
return{kb,idb:_morndelVitals.idbReady?'IndexedDB v2 Active':'Local Storage',offline:isAppOffline()?'Offline (Zero Network)':'Online (Official Rates/Radio Only)'};
}
const CULTURE_PROFILES={
'en-GB':{
id:'en-GB',flag:'🇬🇧',name:'United Kingdom',region:'London · Greenwich',lang:'en-GB',
currency:'GBP',clock24h:true,weekStart:1,weekendDays:[6,0],
savingsTerm:'Pardner & Savings Club',
greetings:{morning:'Good morning',afternoon:'Good afternoon',evening:'Good evening',night:'Quiet evening'},
customNote:'Mon–Fri workweek · Tea & reset pauses · UK Bank Holidays & FSCS/ISA context.',
rhythm:[
{start:6,end:9,icon:'☕',label:'Morning Brew & Clarity',cue:'Ease in with daylight, hydration, and 1–3 clear priorities.'},
{start:9,end:12.5,icon:'🎯',label:'Core Morning Focus',cue:'High executive clarity — protect your most meaningful block.'},
{start:12.5,end:14,icon:'🥗',label:'Proper Lunch Pause',cue:'Step away from screens; let digestion and focus reset.'},
{start:14,end:17.5,icon:'🫖',label:'Afternoon Flow & Tea',cue:'Steady pace, lighter decisions, and a brief 15:30 tea reset.'},
{start:17.5,end:21,icon:'🚶',label:'Evening Decompression',cue:'Transition cleanly out of work mode — walk, cook, or connect.'},
{start:21,end:24,icon:'🌙',label:'Night Quiet',cue:'Dim light, gentle screen veil, and slow nervous-system wind-down.'}
]
},
'en-JM':{
id:'en-JM',flag:'🇯🇲',name:'Jamaica & Caribbean',region:'Kingston · Diaspora',lang:'en-JM',
currency:'JMD',clock24h:false,weekStart:0,weekendDays:[6,0],
savingsTerm:'Pardner Hand Circle',
greetings:{morning:'Blessings & good morning',afternoon:'Good afternoon',evening:'Blessed evening',night:'Peaceful night'},
customNote:'Daylight-led cadence · Pardner Hand heritage · Family, elders & Sunday dinner grounding.',
rhythm:[
{start:5.5,end:9,icon:'🌅',label:'Early Sun-Up Clarity',cue:'Cool morning air, gratitude, and calm grounding before the heat.'},
{start:9,end:12.5,icon:'⚡',label:'Morning Purpose Block',cue:'Move steadily through key work and community commitments.'},
{start:12.5,end:14.5,icon:'🥥',label:'Midday Shade & Nourish',cue:'Hydrate, eat well, and keep your pace unhurried.'},
{start:14.5,end:18,icon:'🤝',label:'Afternoon Flow & Circle',cue:'Check in on family, Pardner hand dates, and practical tasks.'},
{start:18,end:21,icon:'🎶',label:'Cool Evening Breeze',cue:'Music, warmth, storytelling, and restorative togetherness.'},
{start:21,end:24,icon:'🌙',label:'Rest & Peace',cue:'Unhurried breath, gentle stillness, and deep rest.'}
]
},
'en-NG':{
id:'en-NG',flag:'🇳🇬',name:'Nigeria & West Africa',region:'Lagos · Abuja',lang:'en-NG',
currency:'NGN',clock24h:true,weekStart:1,weekendDays:[6,0],
savingsTerm:'Esusu / Ajo Circle',
greetings:{morning:'Good morning',afternoon:'Good afternoon',evening:'Good evening',night:'Peaceful night'},
customNote:'Early-rise momentum · Esusu/Ajo cooperative savings · Strong family & community ties.',
rhythm:[
{start:5.5,end:9,icon:'☀️',label:'Early Momentum',cue:'Beat the rush with calm structure and clear top-3 focus.'},
{start:9,end:13,icon:'🚀',label:'Peak Drive Window',cue:'Channel energy cleanly without letting urgency spike stress.'},
{start:13,end:14.5,icon:'🍲',label:'Midday Refuel & Reset',cue:'Pause, hydrate, and release shoulder/jaw tension.'},
{start:14.5,end:18,icon:'📊',label:'Afternoon Consolidation',cue:'Close loops, review Esusu/cashflow, and prep tomorrow.'},
{start:18,end:21.5,icon:'🏡',label:'Family & Community',cue:'Connect with household, friends, and warm conversation.'},
{start:21.5,end:24,icon:'🌙',label:'Restorative Quiet',cue:'Switch off notifications and settle your nervous system.'}
]
},
'ja-JP':{
id:'ja-JP',flag:'🇯🇵',name:'Japan',region:'Tokyo · Kyoto',lang:'ja-JP',
currency:'JPY',clock24h:true,weekStart:1,weekendDays:[6,0],
savingsTerm:'Tanomoshiko / Savings Pot',
greetings:{morning:'Ohayō · Good morning',afternoon:'Konnichiwa · Good afternoon',evening:'Otsukaresama · Good evening',night:'Quiet night'},
customNote:'Kaizen small steps · Inemuri 15m micro-rest · Seasonal calm & quiet precision.',
rhythm:[
{start:6,end:9,icon:'🍵',label:'Asakatsu Morning Calm',cue:'Quiet tea, fresh air, and one intentional Kaizen step.'},
{start:9,end:12,icon:'🎋',label:'Deep Craft Block',cue:'Single-tasking with calm posture and zero hurry.'},
{start:12,end:13.5,icon:'🍱',label:'Mindful Lunch & Inemuri',cue:'Nourish calmly, then take a 10–15 min restorative micro-rest.'},
{start:13.5,end:17.5,icon:'📐',label:'Afternoon Precision',cue:'Refine details and close open loops with clean order.'},
{start:17.5,end:21,icon:'🛁',label:'Shinrin-yoku & Unwind',cue:'Warm bath, gentle walk, and gratitude for today’s effort.'},
{start:21,end:24,icon:'🌙',label:'Stillness',cue:'Soft warm light and quiet breath before sleep.'}
]
},
'es-ES':{
id:'es-ES',flag:'🇪🇸',name:'Spain & Mediterranean',region:'Madrid · Barcelona',lang:'es-ES',
currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],
savingsTerm:'Caja Común Circle',
greetings:{morning:'Buenos días',afternoon:'Buenas tardes',evening:'Buenas tardes',night:'Buenas noches'},
customNote:'Protected midday Almuerzo & Sobremesa · Paseo social walk · Warm family rhythm.',
rhythm:[
{start:7,end:9.5,icon:'☕',label:'Morning Light & Café',cue:'Warm start, sunlight on eyes, and relaxed planning.'},
{start:9.5,end:13.5,icon:'🎯',label:'Primary Morning Block',cue:'Focused work during crisp morning energy.'},
{start:13.5,end:16,icon:'🫒',label:'Almuerzo & Sobremesa',cue:'Unhurried lunch, warm conversation, and brief midday rest.'},
{start:16,end:19.5,icon:'✨',label:'Late Afternoon Flow',cue:'Renewed energy for creative and collaborative work.'},
{start:19.5,end:22,icon:'🚶',label:'Paseo & Social Supper',cue:'Evening stroll, connection, and unhurried dining.'},
{start:22,end:24,icon:'🌙',label:'Night Calm',cue:'Soften lights and unwind smoothly.'}
]
},
'sv-SE':{
id:'sv-SE',flag:'🇸🇪',name:'Nordic & Sweden',region:'Stockholm · Gothenburg',lang:'sv-SE',
currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],
savingsTerm:'Sparklubb Circle',
greetings:{morning:'God morgon',afternoon:'God eftermiddag',evening:'God kväll',night:'Lugn kväll'},
customNote:'Lagom sufficiency (not too much, not too little) · Fika mindful pauses · Daylight care.',
rhythm:[
{start:6.5,end:10,icon:'🌤️',label:'Morning Daylight Block',cue:'Capture natural light and start at a steady Lagom pace.'},
{start:10,end:10.5,icon:'🥐',label:'Morning Fika Pause',cue:'Step back for coffee, breath, and unhurried presence.'},
{start:10.5,end:14.5,icon:'🎯',label:'Midday Focus & Lunch',cue:'Clear progress without over-stretching your bandwidth.'},
{start:14.5,end:15.5,icon:'☕',label:'Afternoon Fika Reset',cue:'Gentle social or solitary pause to restore clarity.'},
{start:15.5,end:18,icon:'⚖️',label:'Lagom Wrap-Up',cue:'Finish cleanly on time — protect evening autonomy.'},
{start:18,end:24,icon:'🕯️',label:'Mys Cozy Evening',cue:'Warm light, nature calm, and cozy nervous-system restoration.'}
]
},
'ar-AE':{
id:'ar-AE',flag:'🇦🇪',name:'Gulf & Middle East',region:'Dubai · Abu Dhabi',lang:'en-AE',
currency:'AED',clock24h:false,weekStart:0,weekendDays:[5,6],
savingsTerm:'Jamiya (جمعية) Circle',
greetings:{morning:'Sabah al-Khair',afternoon:'Ahlan · Good afternoon',evening:'Masa al-Khair',night:'Peaceful night'},
customNote:'Sun–Thu workweek · Fri–Sat weekend · Jamiya community savings · Evening Majlis hospitality.',
rhythm:[
{start:5.5,end:9,icon:'🌅',label:'Dawn Quiet & Clarity',cue:'Serene early hours for reflection, calm breath, and intention.'},
{start:9,end:13,icon:'🏛️',label:'Morning Focus Block',cue:'Structured productivity during the cool morning window.'},
{start:13,end:15.5,icon:'🌴',label:'Midday Shelter & Rest',cue:'Step out of peak heat; hydrate and let focus recharge.'},
{start:15.5,end:18.5,icon:'✨',label:'Afternoon Completion',cue:'Wrap practical tasks and community coordination.'},
{start:18.5,end:22,icon:'🫖',label:'Evening Majlis & Family',cue:'Warm hospitality, family gathering, and calm connection.'},
{start:22,end:24,icon:'🌙',label:'Night Stillness',cue:'Gentle breath and unhurried rest.'}
]
},
'hi-IN':{
id:'hi-IN',flag:'🇮🇳',name:'India',region:'Bengaluru · Mumbai',lang:'en-IN',
currency:'INR',clock24h:false,weekStart:1,weekendDays:[6,0],
savingsTerm:'Chit Fund / Family Circle',
greetings:{morning:'Namaste · Suprabhat',afternoon:'Namaste · Good afternoon',evening:'Shubh Sandhya',night:'Shubh Ratri'},
customNote:'Dinacharya daily rhythm · Dawn breathwork · Warm lunch & afternoon chai pause.',
rhythm:[
{start:5.5,end:8.5,icon:'🪷',label:'Dinacharya Dawn Breath',cue:'Gentle stretching, pranayama/slow breath, and morning clarity.'},
{start:8.5,end:13,icon:'🎯',label:'Morning Focus & Craft',cue:'Deep work while mind is fresh and grounded.'},
{start:13,end:14.5,icon:'🍛',label:'Warm Midday Meal',cue:'Nourish unhurriedly and take a brief digestive stroll.'},
{start:14.5,end:17.5,icon:'☕',label:'Afternoon Flow & Chai',cue:'Collaborative work punctuated by a mindful chai reset.'},
{start:17.5,end:21,icon:'🪔',label:'Family & Evening Calm',cue:'Warm connection, gentle movement, and gratitude.'},
{start:21,end:24,icon:'🌙',label:'Night Rest',cue:'Reduce screen glare and transition gently toward sleep.'}
]
},
'fr-FR':{
id:'fr-FR',flag:'🇫🇷',name:'France',region:'Paris · Lyon',lang:'fr-FR',
currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],
savingsTerm:'Tontine Solidaire',
greetings:{morning:'Bonjour',afternoon:'Bon après-midi',evening:'Bonsoir',night:'Bonne soirée'},
customNote:'Protected Déjeuner pause · Art de vivre evening boundary · 24h precision.',
rhythm:[
{start:7,end:9.5,icon:'🥐',label:'Morning Café & Intention',cue:'Ease in calmly with clear priorities.'},
{start:9.5,end:12.5,icon:'🎯',label:'Morning Deep Work',cue:'Structured focus with clean boundaries.'},
{start:12.5,end:14,icon:'🍽️',label:'Protected Déjeuner',cue:'Real lunch away from the desk — savour the pause.'},
{start:14,end:18,icon:'🎨',label:'Afternoon Craft',cue:'Creative flow and thoughtful follow-through.'},
{start:18,end:21.5,icon:'🌆',label:'Art de Vivre Evening',cue:'Culture, dinner, walk, and unhurried enjoyment.'},
{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Soften pace and rest deeply.'}
]
},
'en-US':{
id:'en-US',flag:'🇺🇸',name:'United States',region:'New York · San Francisco',lang:'en-US',
currency:'USD',clock24h:false,weekStart:0,weekendDays:[6,0],
savingsTerm:'Sou-Sou / Lending Circle',
greetings:{morning:'Good morning',afternoon:'Good afternoon',evening:'Good evening',night:'Wind-down time'},
customNote:'Sun–Sat calendar · 12-hour clock · High-autonomy focus sprints & intentional unplug.',
rhythm:[
{start:6,end:9,icon:'☀️',label:'Morning Launch',cue:'Hydrate, move briefly, and lock your top 3 outcomes.'},
{start:9,end:12,icon:'⚡',label:'Deep Work Sprint',cue:'Protect peak focus blocks with minimal context switching.'},
{start:12,end:13.5,icon:'🚶',label:'Midday Reset Walk',cue:'Sunlight + movement to clear afternoon fog.'},
{start:13.5,end:17.5,icon:'🎯',label:'Afternoon Execution',cue:'Meetings, decisions, and clean shutdown ritual.'},
{start:17.5,end:21,icon:'🏡',label:'Intentional Unplug',cue:'Present time with family, movement, and recharge.'},
{start:21,end:24,icon:'🌙',label:'Sleep Sanctuary',cue:'Warm light, lower input, and calm breathing.'}
]
},
'pt-PT':{
id:'pt-PT',flag:'🇵🇹',name:'Portugal',region:'Lisboa · Porto',lang:'pt-PT',
currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],
savingsTerm:'Clube de Poupança & Aforro',
greetings:{morning:'Bom dia',afternoon:'Boa tarde',evening:'Boa noite',night:'Noite serena'},
customNote:'Ritmo atlântico · Pequeno-almoço, pausa para café, feriados portugueses & contexto FGD/PPR.',
rhythm:[
{start:6,end:9.5,icon:'☕',label:'Pequeno-Almoço & Clareza',cue:'Luz natural, café tranquilo e 1 a 3 prioridades claras.'},
{start:9.5,end:13,icon:'🎯',label:'Bloco de Foco da Manhã',cue:'Energia mental alta — protege o trabalho mais importante.'},
{start:13,end:14.5,icon:'🥗',label:'Almoço Sem Pressa',cue:'Afasta-te do ecrã para recuperar atenção e digestão.'},
{start:14.5,end:18,icon:'🌊',label:'Fluxo da Tarde & Café',cue:'Ritmo constante, decisões leves e uma breve pausa a meio da tarde.'},
{start:18,end:21,icon:'🚶',label:'Fim de Tarde & Convívio',cue:'Transição serena para fora do trabalho — caminhar, cozinhar ou conviver.'},
{start:21,end:24,icon:'🌙',label:'Serão Calmo',cue:'Luz suave, menos estímulos e descanso progressivo.'}
]
},
'pt-BR':{
id:'pt-BR',flag:'🇧🇷',name:'Brasil',region:'São Paulo · Rio',lang:'pt-BR',
currency:'BRL',clock24h:true,weekStart:0,weekendDays:[6,0],
savingsTerm:'Consórcio & Roda de Poupança',
greetings:{morning:'Bom dia',afternoon:'Boa tarde',evening:'Boa noite',night:'Noite tranquila'},
customNote:'Cadência solar · Calendário brasileiro (Dom–Sáb), moeda BRL (R$) & contexto FGC/Tesouro.',
rhythm:[
{start:5.5,end:9,icon:'☀️',label:'Café da Manhã & Foco',cue:'Hidratação, luz natural e definição das 3 metas do dia.'},
{start:9,end:12.5,icon:'🎯',label:'Manhã Produtiva',cue:'Concentre energia nas tarefas principais sem dispersão.'},
{start:12.5,end:14,icon:'🍽️',label:'Almoço & Pausa Real',cue:'Desconecte da tela para restaurar a clareza mental.'},
{start:14,end:18,icon:'⚡',label:'Fluxo da Tarde',cue:'Execução constante, reuniões objetivas e breve café de pausa.'},
{start:18,end:21,icon:'🏡',label:'Fim de Tarde & Família',cue:'Desacelere com movimento leve, família ou lazer.'},
{start:21,end:24,icon:'🌙',label:'Descanso Noturno',cue:'Luz quente, menos notificações e respiração calma.'}
]
},
'el-GR':{id:'el-GR',flag:'🇬🇷',name:'Greece & Cyprus',region:'Athens · Thessaloniki · Nicosia',lang:'el-GR',currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Κύκλος Αποταμίευσης',greetings:{morning:'Καλημέρα',afternoon:'Καλό μεσημέρι',evening:'Καλησπέρα',night:'Καλό βράδυ'},customNote:'Mon–Fri · Mediterranean midday pause · Greek public holidays & EUR/TEKE context.',rhythm:[{start:6,end:9,icon:'☕',label:'Morning Espresso & Breeze',cue:'Start with cool morning air, hydration, and clear intentions.'},{start:9,end:13,icon:'🎯',label:'Deep Morning Block',cue:'Make the most of crisp morning energy before midday warmth.'},{start:13,end:15,icon:'🫒',label:'Midday Meal & Pause',cue:'Unrushed lunch and a restorative midday decompression.'},{start:15,end:18.5,icon:'🌇',label:'Late Afternoon Flow',cue:'Steady second wave for creative work and conversations.'},{start:18.5,end:21.5,icon:'🌊',label:'Evening Volta & Table',cue:'Warm social evening, fresh air, and shared meals.'},{start:21.5,end:24,icon:'🌙',label:'Mediterranean Quiet',cue:'Gentle wind-down into peaceful night rest.'}]},
'ru-RU':{id:'ru-RU',flag:'🇷🇺',name:'Russia',region:'Moscow · St Petersburg',lang:'ru-RU',currency:'RUB',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Касса взаимопомощи',greetings:{morning:'Доброе утро',afternoon:'Добрый день',evening:'Добрый вечер',night:'Спокойного вечера'},customNote:'Mon–Fri · 24h clock · Russian public holidays & RUB context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'uk-UA':{id:'uk-UA',flag:'🇺🇦',name:'Ukraine',region:'Kyiv · Lviv · Odesa',lang:'uk-UA',currency:'UAH',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Спільна скарбничка',greetings:{morning:'Доброго ранку',afternoon:'Доброго дня',evening:'Доброго вечора',night:'Тихого вечора'},customNote:'Mon–Fri · 24h clock · Ukrainian holidays & UAH context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'de-DE':{id:'de-DE',flag:'🇩🇪',name:'Germany & DACH',region:'Berlin · Munich · Vienna · Zurich',lang:'de-DE',currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Spargruppe',greetings:{morning:'Guten Morgen',afternoon:'Guten Tag',evening:'Guten Abend',night:'Ruhiger Abend'},customNote:'Mon–Fri · Structured focus & Feierabend · German holidays & EUR context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'it-IT':{id:'it-IT',flag:'🇮🇹',name:'Italy',region:'Rome · Milan · Naples',lang:'it-IT',currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Gruppo di risparmio',greetings:{morning:'Buongiorno',afternoon:'Buon pomeriggio',evening:'Buonasera',night:'Serata tranquilla'},customNote:'Mon–Fri · Midday pranzo pause & evening passeggiata · Italian holidays.',rhythm:[{start:6,end:9,icon:'☕',label:'Morning Espresso & Breeze',cue:'Start with cool morning air, hydration, and clear intentions.'},{start:9,end:13,icon:'🎯',label:'Deep Morning Block',cue:'Make the most of crisp morning energy before midday warmth.'},{start:13,end:15,icon:'🫒',label:'Midday Meal & Pause',cue:'Unrushed lunch and a restorative midday decompression.'},{start:15,end:18.5,icon:'🌇',label:'Late Afternoon Flow',cue:'Steady second wave for creative work and conversations.'},{start:18.5,end:21.5,icon:'🌊',label:'Evening Volta & Table',cue:'Warm social evening, fresh air, and shared meals.'},{start:21.5,end:24,icon:'🌙',label:'Mediterranean Quiet',cue:'Gentle wind-down into peaceful night rest.'}]},
'nl-NL':{id:'nl-NL',flag:'🇳🇱',name:'Netherlands',region:'Amsterdam · Rotterdam · Utrecht',lang:'nl-NL',currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Spaarkring',greetings:{morning:'Goedemorgen',afternoon:'Goedemiddag',evening:'Goedenavond',night:'Rustige avond'},customNote:'Mon–Fri · Balanced work-life rhythm · Dutch holidays & EUR context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'pl-PL':{id:'pl-PL',flag:'🇵🇱',name:'Poland',region:'Warsaw · Kraków · Gdańsk',lang:'pl-PL',currency:'PLN',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Koło oszczędności',greetings:{morning:'Dzień dobry',afternoon:'Dzień dobry',evening:'Dobry wieczór',night:'Spokojny wieczór'},customNote:'Mon–Fri · 24h clock · Polish national holidays & PLN context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'tr-TR':{id:'tr-TR',flag:'🇹🇷',name:'Türkiye',region:'Istanbul · Ankara · İzmir',lang:'tr-TR',currency:'TRY',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Tasarruf Çemberi',greetings:{morning:'Günaydın',afternoon:'İyi günler',evening:'İyi akşamlar',night:'Sakin akşam'},customNote:'Mon–Fri · Çay pauses & warm hospitality · Turkish holidays & TRY context.',rhythm:[{start:6,end:9,icon:'☕',label:'Morning Espresso & Breeze',cue:'Start with cool morning air, hydration, and clear intentions.'},{start:9,end:13,icon:'🎯',label:'Deep Morning Block',cue:'Make the most of crisp morning energy before midday warmth.'},{start:13,end:15,icon:'🫒',label:'Midday Meal & Pause',cue:'Unrushed lunch and a restorative midday decompression.'},{start:15,end:18.5,icon:'🌇',label:'Late Afternoon Flow',cue:'Steady second wave for creative work and conversations.'},{start:18.5,end:21.5,icon:'🌊',label:'Evening Volta & Table',cue:'Warm social evening, fresh air, and shared meals.'},{start:21.5,end:24,icon:'🌙',label:'Mediterranean Quiet',cue:'Gentle wind-down into peaceful night rest.'}]},
'ro-RO':{id:'ro-RO',flag:'🇷🇴',name:'Romania',region:'Bucharest · Cluj-Napoca',lang:'ro-RO',currency:'RON',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Cerc de economii',greetings:{morning:'Bună dimineața',afternoon:'Bună ziua',evening:'Bună seara',night:'Seară liniștită'},customNote:'Mon–Fri · 24h clock · Romanian public holidays & RON context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'cs-CZ':{id:'cs-CZ',flag:'🇨🇿',name:'Czechia',region:'Prague · Brno',lang:'cs-CZ',currency:'CZK',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Spořicí kruh',greetings:{morning:'Dobré ráno',afternoon:'Dobré odpoledne',evening:'Dobrý večer',night:'Klidný večer'},customNote:'Mon–Fri · 24h clock · Czech public holidays & CZK context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'hu-HU':{id:'hu-HU',flag:'🇭🇺',name:'Hungary',region:'Budapest · Debrecen',lang:'hu-HU',currency:'HUF',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Megtakarítási kör',greetings:{morning:'Jó reggelt',afternoon:'Jó napot',evening:'Jó estét',night:'Csendes este'},customNote:'Mon–Fri · 24h clock · Hungarian holidays & HUF context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'bg-BG':{id:'bg-BG',flag:'🇧🇬',name:'Bulgaria',region:'Sofia · Plovdiv · Varna',lang:'bg-BG',currency:'BGN',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Спестовен кръг',greetings:{morning:'Добро утро',afternoon:'Добър ден',evening:'Добър вечер',night:'Тиха вечер'},customNote:'Mon–Fri · 24h clock · Bulgarian holidays & BGN context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'hr-HR':{id:'hr-HR',flag:'🇭🇷',name:'Croatia',region:'Zagreb · Split · Dubrovnik',lang:'hr-HR',currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Krug štednje',greetings:{morning:'Dobro jutro',afternoon:'Dobar dan',evening:'Dobra večer',night:'Mirna večer'},customNote:'Mon–Fri · Adriatic coffee rhythm · Croatian holidays & EUR context.',rhythm:[{start:6,end:9,icon:'☕',label:'Morning Espresso & Breeze',cue:'Start with cool morning air, hydration, and clear intentions.'},{start:9,end:13,icon:'🎯',label:'Deep Morning Block',cue:'Make the most of crisp morning energy before midday warmth.'},{start:13,end:15,icon:'🫒',label:'Midday Meal & Pause',cue:'Unrushed lunch and a restorative midday decompression.'},{start:15,end:18.5,icon:'🌇',label:'Late Afternoon Flow',cue:'Steady second wave for creative work and conversations.'},{start:18.5,end:21.5,icon:'🌊',label:'Evening Volta & Table',cue:'Warm social evening, fresh air, and shared meals.'},{start:21.5,end:24,icon:'🌙',label:'Mediterranean Quiet',cue:'Gentle wind-down into peaceful night rest.'}]},
'da-DK':{id:'da-DK',flag:'🇩🇰',name:'Denmark',region:'Copenhagen · Aarhus',lang:'da-DK',currency:'DKK',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Sparekreds',greetings:{morning:'Godmorgen',afternoon:'God eftermiddag',evening:'Godaften',night:'Rolig aften'},customNote:'Mon–Fri · Hygge & balanced afternoons · Danish holidays & DKK context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'nb-NO':{id:'nb-NO',flag:'🇳🇴',name:'Norway',region:'Oslo · Bergen · Trondheim',lang:'nb-NO',currency:'NOK',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Sparekrets',greetings:{morning:'God morgen',afternoon:'God ettermiddag',evening:'God kveld',night:'Rolig kveld'},customNote:'Mon–Fri · Friluftsliv outdoor balance · Norwegian holidays & NOK context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'fi-FI':{id:'fi-FI',flag:'🇫🇮',name:'Finland',region:'Helsinki · Tampere · Turku',lang:'fi-FI',currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Säästöpiiri',greetings:{morning:'Hyvää huomenta',afternoon:'Hyvää iltapäivää',evening:'Hyvää iltaa',night:'Rauhallista iltaa'},customNote:'Mon–Fri · Quiet focus & nature reset · Finnish holidays & EUR context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'ga-IE':{id:'ga-IE',flag:'🇮🇪',name:'Ireland',region:'Dublin · Galway · Cork',lang:'ga-IE',currency:'EUR',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Ciorcal Coigiltis',greetings:{morning:'Maidin mhaith',afternoon:'Tráthnóna maith',evening:'Oíche mhaith',night:'Tráthnóna ciúin'},customNote:'Mon–Fri · Irish Bank Holidays, tea pauses & EUR/DGS context.',rhythm:[{start:6,end:9,icon:'☀️',label:'Morning Light & Coffee',cue:'Hydrate, welcome morning daylight, and set 1–3 calm priorities.'},{start:9,end:13,icon:'🎯',label:'Core Morning Focus',cue:'Protect your clearest executive hours for deep work.'},{start:13,end:15,icon:'🥗',label:'Midday Lunch Pause',cue:'Step away from screens for nourishment and mental reset.'},{start:15,end:18.5,icon:'⚡',label:'Afternoon Momentum',cue:'Wrap up collaborative tasks and lighter administrative items.'},{start:18.5,end:21.5,icon:'🚶',label:'Evening Unwind',cue:'Transition cleanly out of work — walk, cook, or connect.'},{start:21.5,end:24,icon:'🌙',label:'Quiet Night',cue:'Dim lighting and slow down for deep restorative sleep.'}]},
'he-IL':{id:'he-IL',flag:'🇮🇱',name:'Israel',region:'Tel Aviv · Jerusalem · Haifa',lang:'he-IL',currency:'ILS',clock24h:true,weekStart:0,weekendDays:[5,6],savingsTerm:'מעגל חיסכון',greetings:{morning:'בוקר טוב',afternoon:'צהריים טובים',evening:'ערב טוב',night:'ערב שקט'},customNote:'Sun–Thu workweek · Fri–Sat Shabbat rest · Israeli holidays & ILS context.',rhythm:[{start:6,end:9,icon:'🌅',label:'Dawn Clarity & Hydration',cue:'Quiet, cool morning start with calm intention.'},{start:9,end:13,icon:'🎯',label:'Peak Morning Focus',cue:'High-focus block during the freshest hours of the day.'},{start:13,end:15,icon:'🍵',label:'Midday Shade & Rest',cue:'Step back from heat and screens to recharge.'},{start:15,end:18.5,icon:'💼',label:'Afternoon Continuation',cue:'Steady wrap-up and clear planning for tomorrow.'},{start:18.5,end:21.5,icon:'✨',label:'Evening Gathering',cue:'Warm hospitality, family time, and lively evening air.'},{start:21.5,end:24,icon:'🌙',label:'Night Stillness',cue:'Dim glow and unhurried rest.'}]},
'fa-IR':{id:'fa-IR',flag:'🇮🇷',name:'Iran & Persian',region:'Tehran · Isfahan · Shiraz',lang:'fa-IR',currency:'IRR',clock24h:true,weekStart:6,weekendDays:[4,5],savingsTerm:'صندوق پس‌انداز',greetings:{morning:'صبح بخیر',afternoon:'ظهر بخیر',evening:'عصر بخیر',night:'شب آرام'},customNote:'Sat–Wed workweek · Thu–Fri weekend · Nowruz & Persian calendar rhythm.',rhythm:[{start:6,end:9,icon:'🌅',label:'Dawn Clarity & Hydration',cue:'Quiet, cool morning start with calm intention.'},{start:9,end:13,icon:'🎯',label:'Peak Morning Focus',cue:'High-focus block during the freshest hours of the day.'},{start:13,end:15,icon:'🍵',label:'Midday Shade & Rest',cue:'Step back from heat and screens to recharge.'},{start:15,end:18.5,icon:'💼',label:'Afternoon Continuation',cue:'Steady wrap-up and clear planning for tomorrow.'},{start:18.5,end:21.5,icon:'✨',label:'Evening Gathering',cue:'Warm hospitality, family time, and lively evening air.'},{start:21.5,end:24,icon:'🌙',label:'Night Stillness',cue:'Dim glow and unhurried rest.'}]},
'ur-PK':{id:'ur-PK',flag:'🇵🇰',name:'Pakistan',region:'Islamabad · Karachi · Lahore',lang:'ur-PK',currency:'PKR',clock24h:false,weekStart:1,weekendDays:[6,0],savingsTerm:'بچت کمیٹی (Committee)',greetings:{morning:'صبح بخیر',afternoon:'سہ پہر بخیر',evening:'شام بخیر',night:'پرسکون شام'},customNote:'Mon–Fri · Community committee savings · Pakistan holidays & PKR context.',rhythm:[{start:6,end:9,icon:'🌅',label:'Dawn Clarity & Hydration',cue:'Quiet, cool morning start with calm intention.'},{start:9,end:13,icon:'🎯',label:'Peak Morning Focus',cue:'High-focus block during the freshest hours of the day.'},{start:13,end:15,icon:'🍵',label:'Midday Shade & Rest',cue:'Step back from heat and screens to recharge.'},{start:15,end:18.5,icon:'💼',label:'Afternoon Continuation',cue:'Steady wrap-up and clear planning for tomorrow.'},{start:18.5,end:21.5,icon:'✨',label:'Evening Gathering',cue:'Warm hospitality, family time, and lively evening air.'},{start:21.5,end:24,icon:'🌙',label:'Night Stillness',cue:'Dim glow and unhurried rest.'}]},
'zh-CN':{id:'zh-CN',flag:'🇨🇳',name:'China',region:'Beijing · Shanghai · Shenzhen',lang:'zh-CN',currency:'CNY',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'互助储蓄',greetings:{morning:'早上好',afternoon:'下午好',evening:'晚上好',night:'宁静的夜晚'},customNote:'Mon–Fri · Midday rest & evening rhythm · Chinese holidays & CNY context.',rhythm:[{start:6,end:9,icon:'🍵',label:'Morning Tea & Alignment',cue:'Begin gently with hydration and calm focus.'},{start:9,end:13,icon:'🎯',label:'Morning Deep Work',cue:'Protect peak clarity for meaningful work.'},{start:13,end:15,icon:'🥢',label:'Balanced Midday Meal',cue:'Nourishing lunch and a brief screen-free breather.'},{start:15,end:18.5,icon:'⚙️',label:'Afternoon Rhythm',cue:'Steady collaborative flow and task completion.'},{start:18.5,end:21.5,icon:'🏮',label:'Evening Wind-Down',cue:'Step away cleanly for dinner, movement, or family.'},{start:21.5,end:24,icon:'🌙',label:'Night Restoration',cue:'Soft light and calm breathing before rest.'}]},
'zh-TW':{id:'zh-TW',flag:'🇹🇼',name:'Taiwan',region:'Taipei · Taichung · Kaohsiung',lang:'zh-TW',currency:'TWD',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'互助儲蓄',greetings:{morning:'早安',afternoon:'午安',evening:'晚安',night:'寧靜的夜晚'},customNote:'Mon–Fri · Balanced workday & night-market evening · Taiwan holidays & TWD.',rhythm:[{start:6,end:9,icon:'🍵',label:'Morning Tea & Alignment',cue:'Begin gently with hydration and calm focus.'},{start:9,end:13,icon:'🎯',label:'Morning Deep Work',cue:'Protect peak clarity for meaningful work.'},{start:13,end:15,icon:'🥢',label:'Balanced Midday Meal',cue:'Nourishing lunch and a brief screen-free breather.'},{start:15,end:18.5,icon:'⚙️',label:'Afternoon Rhythm',cue:'Steady collaborative flow and task completion.'},{start:18.5,end:21.5,icon:'🏮',label:'Evening Wind-Down',cue:'Step away cleanly for dinner, movement, or family.'},{start:21.5,end:24,icon:'🌙',label:'Night Restoration',cue:'Soft light and calm breathing before rest.'}]},
'ko-KR':{id:'ko-KR',flag:'🇰🇷',name:'South Korea',region:'Seoul · Busan · Incheon',lang:'ko-KR',currency:'KRW',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'계모임 / 공동 저축',greetings:{morning:'좋은 아침입니다',afternoon:'안녕하세요',evening:'좋은 저녁입니다',night:'고요한 저녁'},customNote:'Mon–Fri · Structured focus & cafe breaks · Korean holidays & KRW context.',rhythm:[{start:6,end:9,icon:'🍵',label:'Morning Tea & Alignment',cue:'Begin gently with hydration and calm focus.'},{start:9,end:13,icon:'🎯',label:'Morning Deep Work',cue:'Protect peak clarity for meaningful work.'},{start:13,end:15,icon:'🥢',label:'Balanced Midday Meal',cue:'Nourishing lunch and a brief screen-free breather.'},{start:15,end:18.5,icon:'⚙️',label:'Afternoon Rhythm',cue:'Steady collaborative flow and task completion.'},{start:18.5,end:21.5,icon:'🏮',label:'Evening Wind-Down',cue:'Step away cleanly for dinner, movement, or family.'},{start:21.5,end:24,icon:'🌙',label:'Night Restoration',cue:'Soft light and calm breathing before rest.'}]},
'bn-BD':{id:'bn-BD',flag:'🇧🇩',name:'Bangladesh',region:'Dhaka · Chattogram',lang:'bn-BD',currency:'BDT',clock24h:false,weekStart:0,weekendDays:[5,6],savingsTerm:'সমিতি ও সঞ্চয়',greetings:{morning:'শুভ সকাল',afternoon:'শুভ অপরাহ্ণ',evening:'শুভ সন্ধ্যা',night:'শান্ত সন্ধ্যা'},customNote:'Sun–Thu workweek · Fri–Sat weekend · Bengali New Year & BDT context.',rhythm:[{start:6,end:9,icon:'🍵',label:'Morning Tea & Alignment',cue:'Begin gently with hydration and calm focus.'},{start:9,end:13,icon:'🎯',label:'Morning Deep Work',cue:'Protect peak clarity for meaningful work.'},{start:13,end:15,icon:'🥢',label:'Balanced Midday Meal',cue:'Nourishing lunch and a brief screen-free breather.'},{start:15,end:18.5,icon:'⚙️',label:'Afternoon Rhythm',cue:'Steady collaborative flow and task completion.'},{start:18.5,end:21.5,icon:'🏮',label:'Evening Wind-Down',cue:'Step away cleanly for dinner, movement, or family.'},{start:21.5,end:24,icon:'🌙',label:'Night Restoration',cue:'Soft light and calm breathing before rest.'}]},
'id-ID':{id:'id-ID',flag:'🇮🇩',name:'Indonesia',region:'Jakarta · Surabaya · Bali',lang:'id-ID',currency:'IDR',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Arisan & Tabungan',greetings:{morning:'Selamat pagi',afternoon:'Selamat siang',evening:'Selamat malam',night:'Malam tenang'},customNote:'Mon–Fri · Arisan community savings · Indonesian holidays & IDR context.',rhythm:[{start:6,end:9,icon:'🍵',label:'Morning Tea & Alignment',cue:'Begin gently with hydration and calm focus.'},{start:9,end:13,icon:'🎯',label:'Morning Deep Work',cue:'Protect peak clarity for meaningful work.'},{start:13,end:15,icon:'🥢',label:'Balanced Midday Meal',cue:'Nourishing lunch and a brief screen-free breather.'},{start:15,end:18.5,icon:'⚙️',label:'Afternoon Rhythm',cue:'Steady collaborative flow and task completion.'},{start:18.5,end:21.5,icon:'🏮',label:'Evening Wind-Down',cue:'Step away cleanly for dinner, movement, or family.'},{start:21.5,end:24,icon:'🌙',label:'Night Restoration',cue:'Soft light and calm breathing before rest.'}]},
'vi-VN':{id:'vi-VN',flag:'🇻🇳',name:'Vietnam',region:'Hanoi · Ho Chi Minh City',lang:'vi-VN',currency:'VND',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Nhóm tiết kiệm',greetings:{morning:'Chào buổi sáng',afternoon:'Chào buổi chiều',evening:'Chào buổi tối',night:'Buổi tối yên bình'},customNote:'Mon–Fri · Morning coffee & midday rest · Tết & Vietnamese holidays.',rhythm:[{start:6,end:9,icon:'🍵',label:'Morning Tea & Alignment',cue:'Begin gently with hydration and calm focus.'},{start:9,end:13,icon:'🎯',label:'Morning Deep Work',cue:'Protect peak clarity for meaningful work.'},{start:13,end:15,icon:'🥢',label:'Balanced Midday Meal',cue:'Nourishing lunch and a brief screen-free breather.'},{start:15,end:18.5,icon:'⚙️',label:'Afternoon Rhythm',cue:'Steady collaborative flow and task completion.'},{start:18.5,end:21.5,icon:'🏮',label:'Evening Wind-Down',cue:'Step away cleanly for dinner, movement, or family.'},{start:21.5,end:24,icon:'🌙',label:'Night Restoration',cue:'Soft light and calm breathing before rest.'}]},
'th-TH':{id:'th-TH',flag:'🇹🇭',name:'Thailand',region:'Bangkok · Chiang Mai · Phuket',lang:'th-TH',currency:'THB',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'วงออมทรัพย์',greetings:{morning:'สวัสดีตอนเช้า',afternoon:'สวัสดีตอนบ่าย',evening:'สวัสดีตอนเย็น',night:'ค่ำคืนอันสงบ'},customNote:'Mon–Fri · Sabai calm rhythm · Songkran & Thai holidays & THB context.',rhythm:[{start:6,end:9,icon:'🍵',label:'Morning Tea & Alignment',cue:'Begin gently with hydration and calm focus.'},{start:9,end:13,icon:'🎯',label:'Morning Deep Work',cue:'Protect peak clarity for meaningful work.'},{start:13,end:15,icon:'🥢',label:'Balanced Midday Meal',cue:'Nourishing lunch and a brief screen-free breather.'},{start:15,end:18.5,icon:'⚙️',label:'Afternoon Rhythm',cue:'Steady collaborative flow and task completion.'},{start:18.5,end:21.5,icon:'🏮',label:'Evening Wind-Down',cue:'Step away cleanly for dinner, movement, or family.'},{start:21.5,end:24,icon:'🌙',label:'Night Restoration',cue:'Soft light and calm breathing before rest.'}]},
'ms-MY':{id:'ms-MY',flag:'🇲🇾',name:'Malaysia',region:'Kuala Lumpur · Penang · Johor',lang:'ms-MY',currency:'MYR',clock24h:false,weekStart:1,weekendDays:[6,0],savingsTerm:'Kutu & Simpanan',greetings:{morning:'Selamat pagi',afternoon:'Selamat petang',evening:'Selamat malam',night:'Malam tenang'},customNote:'Mon–Fri · Kutu community savings · Malaysian holidays & MYR context.',rhythm:[{start:6,end:9,icon:'🍵',label:'Morning Tea & Alignment',cue:'Begin gently with hydration and calm focus.'},{start:9,end:13,icon:'🎯',label:'Morning Deep Work',cue:'Protect peak clarity for meaningful work.'},{start:13,end:15,icon:'🥢',label:'Balanced Midday Meal',cue:'Nourishing lunch and a brief screen-free breather.'},{start:15,end:18.5,icon:'⚙️',label:'Afternoon Rhythm',cue:'Steady collaborative flow and task completion.'},{start:18.5,end:21.5,icon:'🏮',label:'Evening Wind-Down',cue:'Step away cleanly for dinner, movement, or family.'},{start:21.5,end:24,icon:'🌙',label:'Night Restoration',cue:'Soft light and calm breathing before rest.'}]},
'fil-PH':{id:'fil-PH',flag:'🇵🇭',name:'Philippines',region:'Manila · Cebu · Davao',lang:'fil-PH',currency:'PHP',clock24h:false,weekStart:0,weekendDays:[6,0],savingsTerm:'Paluwagan',greetings:{morning:'Magandang umaga',afternoon:'Magandang hapon',evening:'Magandang gabi',night:'Tahimik na gabi'},customNote:'Mon–Fri · Paluwagan community savings · Philippine holidays & PHP context.',rhythm:[{start:6,end:9,icon:'🍵',label:'Morning Tea & Alignment',cue:'Begin gently with hydration and calm focus.'},{start:9,end:13,icon:'🎯',label:'Morning Deep Work',cue:'Protect peak clarity for meaningful work.'},{start:13,end:15,icon:'🥢',label:'Balanced Midday Meal',cue:'Nourishing lunch and a brief screen-free breather.'},{start:15,end:18.5,icon:'⚙️',label:'Afternoon Rhythm',cue:'Steady collaborative flow and task completion.'},{start:18.5,end:21.5,icon:'🏮',label:'Evening Wind-Down',cue:'Step away cleanly for dinner, movement, or family.'},{start:21.5,end:24,icon:'🌙',label:'Night Restoration',cue:'Soft light and calm breathing before rest.'}]},
'sw-KE':{id:'sw-KE',flag:'🇰🇪',name:'Kenya & East Africa',region:'Nairobi · Mombasa · Dar es Salaam',lang:'sw-KE',currency:'KES',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Chama cha Akiba',greetings:{morning:'Habari za asubuhi',afternoon:'Habari za mchana',evening:'Habari za jioni',night:'Jioni tulivu'},customNote:'Mon–Fri · Chama cooperative savings · East African holidays & KES context.',rhythm:[{start:6,end:9,icon:'🌅',label:'Sunrise Energy & Gratitude',cue:'Fresh morning start with water and clear priorities.'},{start:9,end:13,icon:'🎯',label:'Morning Drive',cue:'Channel peak morning clarity into your top goals.'},{start:13,end:15,icon:'🍲',label:'Midday Recharge',cue:'Pause for a nourishing meal and mental reset.'},{start:15,end:18.5,icon:'🤝',label:'Afternoon Community & Flow',cue:'Collaboration, follow-through, and steady progress.'},{start:18.5,end:21.5,icon:'🌇',label:'Evening Connection',cue:'Unwind with family, music, or neighbourhood walk.'},{start:21.5,end:24,icon:'🌙',label:'Peaceful Night',cue:'Rest deeply and restore nervous-system balance.'}]},
'am-ET':{id:'am-ET',flag:'🇪🇹',name:'Ethiopia',region:'Addis Ababa · Dire Dawa',lang:'am-ET',currency:'ETB',clock24h:false,weekStart:1,weekendDays:[6,0],savingsTerm:'ዕቁብ (Equb)',greetings:{morning:'እንደምን አደሩ',afternoon:'እንደምን ዋሉ',evening:'እንደምን አመሹ',night:'ሰላማዊ ምሽት'},customNote:'Mon–Fri · Equb savings & coffee ceremony pauses · Ethiopian holidays & ETB.',rhythm:[{start:6,end:9,icon:'🌅',label:'Sunrise Energy & Gratitude',cue:'Fresh morning start with water and clear priorities.'},{start:9,end:13,icon:'🎯',label:'Morning Drive',cue:'Channel peak morning clarity into your top goals.'},{start:13,end:15,icon:'🍲',label:'Midday Recharge',cue:'Pause for a nourishing meal and mental reset.'},{start:15,end:18.5,icon:'🤝',label:'Afternoon Community & Flow',cue:'Collaboration, follow-through, and steady progress.'},{start:18.5,end:21.5,icon:'🌇',label:'Evening Connection',cue:'Unwind with family, music, or neighbourhood walk.'},{start:21.5,end:24,icon:'🌙',label:'Peaceful Night',cue:'Rest deeply and restore nervous-system balance.'}]},
'ha-NG':{id:'ha-NG',flag:'🇳🇬',name:'Hausa / Sahel',region:'Kano · Abuja · Kaduna',lang:'ha-NG',currency:'NGN',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Adashi',greetings:{morning:'Ina kwana',afternoon:'Barka da rana',evening:'Barka da yamma',night:'Dare mai natsuwa'},customNote:'Mon–Fri · Adashi community savings · West African rhythm & NGN context.',rhythm:[{start:6,end:9,icon:'🌅',label:'Sunrise Energy & Gratitude',cue:'Fresh morning start with water and clear priorities.'},{start:9,end:13,icon:'🎯',label:'Morning Drive',cue:'Channel peak morning clarity into your top goals.'},{start:13,end:15,icon:'🍲',label:'Midday Recharge',cue:'Pause for a nourishing meal and mental reset.'},{start:15,end:18.5,icon:'🤝',label:'Afternoon Community & Flow',cue:'Collaboration, follow-through, and steady progress.'},{start:18.5,end:21.5,icon:'🌇',label:'Evening Connection',cue:'Unwind with family, music, or neighbourhood walk.'},{start:21.5,end:24,icon:'🌙',label:'Peaceful Night',cue:'Rest deeply and restore nervous-system balance.'}]},
'zu-ZA':{id:'zu-ZA',flag:'🇿🇦',name:'South Africa',region:'Johannesburg · Durban · Cape Town',lang:'zu-ZA',currency:'ZAR',clock24h:true,weekStart:1,weekendDays:[6,0],savingsTerm:'Stokvel Nokonga',greetings:{morning:'Sawubona ekuseni',afternoon:'Sawubona ntambama',evening:'Sawubona kusihlwa',night:'Kusihlwa okuzolile'},customNote:'Mon–Fri · Stokvel cooperative savings · South African holidays & ZAR context.',rhythm:[{start:6,end:9,icon:'🌅',label:'Sunrise Energy & Gratitude',cue:'Fresh morning start with water and clear priorities.'},{start:9,end:13,icon:'🎯',label:'Morning Drive',cue:'Channel peak morning clarity into your top goals.'},{start:13,end:15,icon:'🍲',label:'Midday Recharge',cue:'Pause for a nourishing meal and mental reset.'},{start:15,end:18.5,icon:'🤝',label:'Afternoon Community & Flow',cue:'Collaboration, follow-through, and steady progress.'},{start:18.5,end:21.5,icon:'🌇',label:'Evening Connection',cue:'Unwind with family, music, or neighbourhood walk.'},{start:21.5,end:24,icon:'🌙',label:'Peaceful Night',cue:'Rest deeply and restore nervous-system balance.'}]}
};
const NS_STATES={
ventral:{id:'ventral',icon:'🌿',label:'Calm & Connected',short:'Calm Flow',sci:'Ventral Vagal · Regulated',desc:'Clear executive bandwidth, grounded poise, and quiet confidence.',guidance:'Prime window to move your highest-value goal forward — open Working Memory or Sketch Studio while clarity is high.'},
sympathetic:{id:'sympathetic',icon:'⚡',label:'Mobilised / Stretched',short:'High Drive',sci:'Sympathetic · High Activation',desc:'High energy and rapid momentum — channel your drive without letting friction steal your focus.',guidance:'Keep Working Memory lean (2–3 slots) and tap Regulate for a 60-second Physiological Sigh to stay effortlessly sharp.'},
dorsal:{id:'dorsal',icon:'🫧',label:'Gentle Conservation',short:'Low Energy',sci:'Dorsal / Energy Saving',desc:'Quiet reserves — honouring stillness today protects tomorrow’s strength.',guidance:'MORNDEL automatically softens pace around you: smaller wins, warmer optics, Sensory Shield ready, and zero guilt.'},
recovery:{id:'recovery',icon:'🪷',label:'Restorative Integration',short:'Restoring',sci:'Parasympathetic · Recharge',desc:'Integrating effort into lasting strength and renewed clarity.',guidance:'Let your shoulders drop, honour your 20m Rest Window, or spend 2 restorative minutes in Body & Mind or Detox Lounge.'}
};
let _v9RegTimer=null,_v9RegMode='sigh',_v9RegRunning=false,_v9RegCycles=0;
function detectBrowserCultureId(){
try{
const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';
if(/Jamaica/i.test(tz))return'en-JM';
if(/Lagos|Africa\/Accra/i.test(tz))return'en-NG';
if(/Tokyo/i.test(tz))return'ja-JP';
if(/Madrid/i.test(tz))return'es-ES';
if(/Stockholm|Oslo|Copenhagen|Helsinki/i.test(tz))return'sv-SE';
if(/Dubai|Riyadh|Qatar|Muscat|Kuwait/i.test(tz))return'ar-AE';
if(/Kolkata|Calcutta/i.test(tz))return'hi-IN';
if(/Paris/i.test(tz))return'fr-FR';
if(/Athens|Nicosia/i.test(tz))return'el-GR';
if(/Moscow|Yekaterinburg|Novosibirsk|Vladivostok/i.test(tz))return'ru-RU';
if(/Kyiv|Kiev/i.test(tz))return'uk-UA';
if(/Berlin|Vienna|Zurich/i.test(tz))return'de-DE';
if(/Rome/i.test(tz))return'it-IT';
if(/Amsterdam|Brussels/i.test(tz))return'nl-NL';
if(/Warsaw/i.test(tz))return'pl-PL';
if(/Istanbul/i.test(tz))return'tr-TR';
if(/Bucharest/i.test(tz))return'ro-RO';
if(/Prague/i.test(tz))return'cs-CZ';
if(/Budapest/i.test(tz))return'hu-HU';
if(/Sofia/i.test(tz))return'bg-BG';
if(/Zagreb/i.test(tz))return'hr-HR';
if(/Copenhagen/i.test(tz))return'da-DK';
if(/Oslo/i.test(tz))return'nb-NO';
if(/Helsinki/i.test(tz))return'fi-FI';
if(/Dublin/i.test(tz))return'ga-IE';
if(/Jerusalem|Tel_Aviv/i.test(tz))return'he-IL';
if(/Tehran/i.test(tz))return'fa-IR';
if(/Karachi/i.test(tz))return'ur-PK';
if(/Shanghai|Chongqing|Urumqi/i.test(tz))return'zh-CN';
if(/Taipei/i.test(tz))return'zh-TW';
if(/Seoul/i.test(tz))return'ko-KR';
if(/Dhaka/i.test(tz))return'bn-BD';
if(/Jakarta|Makassar|Jayapura/i.test(tz))return'id-ID';
if(/Ho_Chi_Minh|Saigon/i.test(tz))return'vi-VN';
if(/Bangkok/i.test(tz))return'th-TH';
if(/Kuala_Lumpur/i.test(tz))return'ms-MY';
if(/Manila/i.test(tz))return'fil-PH';
if(/Nairobi|Dar_es_Salaam|Kampala/i.test(tz))return'sw-KE';
if(/Addis_Ababa/i.test(tz))return'am-ET';
if(/Johannesburg/i.test(tz))return'zu-ZA';
if(/Lisbon|Azores|Madeira/i.test(tz))return'pt-PT';
if(/Sao_Paulo|Fortaleza|Recife|Manaus|Bahia|Belem|Curitiba|Cuiaba|Porto_Velho|Maceio|Araguaina|Boa_Vista|Campo_Grande|Rio_Branco|Santarem|Noronha/i.test(tz))return'pt-BR';
if(/America\//i.test(tz))return'en-US';
const lang=(navigator.language||'en-GB').toLowerCase();
for(const k of Object.keys(CULTURE_PROFILES)){
if(lang===k.toLowerCase()||lang.startsWith(k.slice(0,2).toLowerCase()+'-')){
if(k==='en-US'&&lang==='en-gb')continue;
return k;
}
}
}catch(e){}
return'en-GB';
}
function defaultNeuroState(){
return{
cultureId:detectBrowserCultureId(),
autoSyncLocalePrefs:true,
nsMode:'auto',
depth:'flow',
dyslexiaFont:false,
sensoryShield:false,
largeText:false,
mirrorTone:'warm',
ultradianStartMs:Date.now(),
sighsDoneToday:0,
lastSighDate:todayISO(),
easyRead:false,
rtlLayout:false,
safeGlow:true,
welcomeDone:false
};
}
function ensureNeuroState(){
if(!state.neuro||typeof state.neuro!=='object')state.neuro=defaultNeuroState();
const n=state.neuro;
if(!CULTURE_PROFILES[n.cultureId])n.cultureId='en-GB';
if(!['auto','ventral','sympathetic','dorsal','recovery'].includes(n.nsMode))n.nsMode='auto';
if(!['explore','flow','mastery'].includes(n.depth))n.depth='flow';
if(typeof n.ultradianStartMs!=='number'||!Number.isFinite(n.ultradianStartMs))n.ultradianStartMs=Date.now();
const td=todayISO();
if(n.lastSighDate!==td){n.lastSighDate=td;n.sighsDoneToday=0;}
return n;
}
function getActiveCulture(){
const n=ensureNeuroState();
return CULTURE_PROFILES[n.cultureId]||CULTURE_PROFILES['en-GB'];
}
function getCurrentCultureRhythm(nowDate){
const c=getActiveCulture(),d=nowDate||new Date(getAuthoritativeNowMs());
const h=d.getHours()+d.getMinutes()/60;
let idx=c.rhythm.findIndex(r=>h>=r.start&&h<r.end);
if(idx<0)idx=c.rhythm.length-1;
const gKey=h>=5&&h<12?'morning':(h>=12&&h<17?'afternoon':(h>=17&&h<21?'evening':'night'));
return{culture:c,slot:c.rhythm[idx],slotIdx:idx,greeting:c.greetings[gKey]||'Hello'};
}
function computeNeuroMirror(){
const n=ensureNeuroState(),nowMs=getAuthoritativeNowMs(),nowDate=new Date(nowMs),h=nowDate.getHours();
const wmUsed=state.wmSlots.slice(0,state.wmCount).filter(s=>(s.text||'').trim()).length;
const wmRatio=state.wmCount>0?wmUsed/state.wmCount:0;
const rapidPace=_interactionTs.length>=6&&(_interactionTs[_interactionTs.length-1]-_interactionTs[0])<4000;
const iso=todayISO(),openToday=getSyncedCalendarEntries().filter(e=>e.date===iso&&!e.done).length;
const cogLoad=Math.max(8,Math.min(100,Math.round(wmRatio*36+Math.min(34,openToday*9)+(rapidPace?18:0)+(h>=22||h<6?14:0)+(alarmRinging?16:0))));
const elapsedMin=Math.max(0,((Date.now()-n.ultradianStartMs)/60000)%110);
const inRest=elapsedMin>=90;
const phasePct=inRest?Math.round(((elapsedMin-90)/20)*100):Math.round((elapsedMin/90)*100);
const minsLeft=inRest?Math.max(1,Math.ceil(110-elapsedMin)):Math.max(1,Math.ceil(90-elapsedMin));
let autoNs='ventral';
if(loungeOpen||inRest||(state.bodyMind&&state.bodyMind.completedHotspots?.length>=3&&state.todaySub==='body'))autoNs='recovery';
else if(alarmRinging||rapidPace||cogLoad>=68||timerRunning)autoNs='sympathetic';
else if(state.mood==='gentle'||state.modePreset==='gentle'||h>=22||h<6)autoNs='dorsal';
const activeNs=n.nsMode==='auto'?autoNs:n.nsMode;
const meta=NS_STATES[activeNs]||NS_STATES.ventral;
const rhythm=getCurrentCultureRhythm(nowDate);
const name=scrubUserText((typeof getActiveCommsAccount==='function'?getActiveCommsAccount().displayName:state.userName)||'');
let mirrorNote=meta.guidance;
if(activeNs==='sympathetic'&&cogLoad>=65)mirrorNote=`Your pace and task load (${cogLoad}%) feel brisk right now — take one 60s Physiological Sigh or narrow to your top 2 slots.`;
else if(activeNs==='dorsal')mirrorNote=`${rhythm.slot.label}: keeping things soft, spacious, and unhurried. Even one gentle micro-step is enough.`;
else if(activeNs==='recovery')mirrorNote=`Ultradian restoration window (${minsLeft}m) — step back briefly so your next focus wave feels effortless.`;
else mirrorNote=`${rhythm.slot.cue}`;
return{ns:activeNs,autoNs,meta,cogLoad,ultradian:{inRest,phasePct,minsLeft,elapsedMin:Math.round(elapsedMin)},rhythm,name,mirrorNote,depth:n.depth};
}
async function setCultureProfile(cultureId,syncPrefs=true){
if(!CULTURE_PROFILES[cultureId])return;
if(state?.sovereignDevice?.configLocked&&state.sovereignDevice.passHash){if(!(await guardDeviceConfigChange('change regional culture profile')))return;}
const n=ensureNeuroState();
n.cultureId=cultureId;
const c=CULTURE_PROFILES[cultureId];
if(syncPrefs&&n.autoSyncLocalePrefs!==false){
state.clock24h=!!c.clock24h;
if(WE_CURRENCIES[c.currency]){state.displayCurrency=c.currency;state.currency=WE_CURRENCIES[c.currency].symbol;}
}
tactileTick('nav');saveState();applyPrefs();tickClock();renderAll();
showToast(`${c.flag} Adapted to ${c.name} (${c.region}) — ${c.savingsTerm}, week & rhythm synced`);
}
function setNeuroStateMode(nsMode){
const n=ensureNeuroState();
n.nsMode=['auto','ventral','sympathetic','dorsal','recovery'].includes(nsMode)?nsMode:'auto';
if(nsMode==='dorsal'){state.mood='gentle';state.warmVeil=true;}
else if(nsMode==='ventral'){state.mood='steady';}
tactileTick(nsMode==='dorsal'||nsMode==='recovery'?'breathe':'tap');
saveState();applyPrefs();renderAll();
const lbl=nsMode==='auto'?'Auto Nervous-System Mirroring':NS_STATES[nsMode].label;
showToast(`🧠 Mirroring: ${lbl}`);
}
function setExperienceDepth(depth){
const n=ensureNeuroState();
n.depth=['explore','flow','mastery'].includes(depth)?depth:'flow';
tactileTick('tap');saveState();renderAll();
const lbl={explore:'Explore (Guided Clarity)',flow:'Flow (Everyday Utility)',mastery:'Mastery (Full Intelligence)'}[n.depth];
showToast(`✨ Interface Depth: ${lbl}`);
}
function toggleNeuroDyslexia(){
const n=ensureNeuroState();n.dyslexiaFont=!n.dyslexiaFont;
tactileTick('tap');applyPrefs();saveState();
showToast(n.dyslexiaFont?'📖 Calm Readable Typography ON':'Standard Typography restored');
}
function toggleNeuroSensoryShield(){
const n=ensureNeuroState();n.sensoryShield=!n.sensoryShield;
if(n.sensoryShield){state.stillness=true;state.neuroBreathe=true;}
tactileTick('breathe');applyPrefs();saveState();renderAll();
showToast(n.sensoryShield?'🛡️ Sensory Shield ON — calm motion, softer chrome':'Sensory Shield OFF');
}
function toggleNeuroLargeText(){
const n=ensureNeuroState();n.largeText=!n.largeText;
tactileTick('tap');applyPrefs();saveState();
showToast(n.largeText?'Aa+ Larger Readable Text ON':'Standard Text Size restored');
}
function resetUltradianWave(toRest=false){
const n=ensureNeuroState();
n.ultradianStartMs=toRest?(Date.now()-90*60000):Date.now();
tactileTick(toRest?'breathe':'focus');saveState();renderAll();
showToast(toRest?'🪷 Started 20-minute Ultradian Restoration pause':'🌊 Started fresh 90-minute Ultradian Focus wave');
}
function stopV9Regulator(){
_v9RegRunning=false;
if(_v9RegTimer){clearTimeout(_v9RegTimer);_v9RegTimer=null;}
}
function _playV9SomaticTone(freq,dur=0.45,pan=0){
if(!state.uiFoley)return;
const ctx=ensureAudio();if(!ctx)return;
try{
const now=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();
o.type='sine';o.frequency.value=freq;
g.gain.setValueAtTime(0.0001,now);g.gain.linearRampToValueAtTime(0.045,now+0.06);g.gain.exponentialRampToValueAtTime(0.0001,now+dur);
if(typeof ctx.createStereoPanner==='function'){
const p=ctx.createStereoPanner();p.pan.value=Math.max(-0.85,Math.min(0.85,pan));
o.connect(g);g.connect(p);p.connect(masterLimiter||ctx.destination);
}else{o.connect(g);g.connect(masterLimiter||ctx.destination);}
o.start(now);o.stop(now+dur+0.04);
}catch(e){}
}
function startV9Regulator(mode='sigh'){
stopV9Regulator();
_v9RegMode=mode;_v9RegRunning=true;_v9RegCycles=0;
const patterns={
sigh:[{cls:'inhale',ms:2200,lbl:'Inhale through nose (1st breath)',freq:396},{cls:'topup',ms:1100,lbl:'Short top-up sip of air',freq:440},{cls:'exhale',ms:5500,lbl:'Long, soft sigh out through mouth',freq:324}],
calm478:[{cls:'inhale',ms:4000,lbl:'Quiet nose inhale (4s)',freq:360},{cls:'hold',ms:5000,lbl:'Soft effortless pause (5s)',freq:432},{cls:'exhale',ms:7000,lbl:'Slow soothing exhale (7s)',freq:288}],
box:[{cls:'inhale',ms:4000,lbl:'Steady inhale (4s)',freq:396},{cls:'hold',ms:4000,lbl:'Balanced hold (4s)',freq:432},{cls:'exhale',ms:4000,lbl:'Smooth exhale (4s)',freq:324},{cls:'exhale',ms:4000,lbl:'Calm empty rest (4s)',freq:288}],
bilateral:[{cls:'inhale',ms:1300,lbl:'Left side — steady & grounded',freq:360,pan:-0.75,pos:10},{cls:'exhale',ms:1300,lbl:'Right side — calm & present',freq:396,pan:0.75,pos:82}]
};
const seq=patterns[mode]||patterns.sigh;
let step=0;
const runStep=()=>{
if(!_v9RegRunning)return;
const cur=seq[step%seq.length];
const orb=document.getElementById('v9RegOrb'),lbl=document.getElementById('v9RegPhase'),cnt=document.getElementById('v9RegCycles'),dot=document.getElementById('v9BilatDot');
if(!orb&&!dot){stopV9Regulator();return;}
if(orb){orb.className='v9-reg-orb '+cur.cls;}
if(dot&&typeof cur.pos==='number'){dot.style.left=cur.pos+'%';}
if(lbl)lbl.textContent=cur.lbl;
_playV9SomaticTone(cur.freq,0.42,cur.pan||0);
if(step>0&&step%seq.length===0){
_v9RegCycles++;
const n=ensureNeuroState();n.sighsDoneToday=(Number(n.sighsDoneToday)||0)+1;saveState(false);
if(cnt)cnt.textContent=`${_v9RegCycles} cycle${_v9RegCycles===1?'':'s'} completed`;
tactileTick('breathe');
}
step++;
_v9RegTimer=setTimeout(runStep,cur.ms);
};
runStep();
}
function openNeuroRegulatorModal(defaultMode='sigh'){
stopV9Regulator();
_v9RegMode=defaultMode;
const nm=computeNeuroMirror();
openModal(`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="badge b-green">${nm.meta.icon} ${esc(nm.meta.label)}</span><span class="badge b-muted mono">${esc(nm.meta.sci)}</span></div><div class="card-title mt-10">🧠 Nervous System Mirror &amp; Somatic Reset</div><div class="card-sub">Evidence-based autonomic regulation — zero rush, private on-device. If breath holds feel tight, dizzy, or during pregnancy/asthma, use the zero-hold Physiological Sigh.</div></div><button type="button" class="btn btn-sm" data-action="d610" aria-label="Close somatic reset">✕</button></div>`
+`<div class="row mb-10" style="gap:6px">${[['sigh','😮‍💨 Physiological Sigh'],['calm478','🌙 4-5-7 Down-Regulate'],['box','🎯 4-4-4 Focus Box'],['bilateral','⚖️ Bilateral Grounding']].map(([id,lbl])=>`<button type="button" class="btn btn-sm ${_v9RegMode===id?'btn-primary':''}" data-action="d611" data-a0="${esc(id)}">${lbl}</button>`).join('')}</div>`
+`<div class="kpi mb-10" style="text-align:center;gap:12px;padding:18px 16px">${_v9RegMode==='bilateral'?`<div class="v9-bilat-track"><div id="v9BilatDot" class="v9-bilat-dot" style="left:45%"></div></div>`:`<div class="v9-reg-orb-wrap"><div id="v9RegOrb" class="v9-reg-orb"></div></div>`}<div id="v9RegPhase" style="font-size:15px;font-weight:850;color:var(--text)">Ready — press Start when comfortable</div><div id="v9RegCycles" class="mono" style="font-size:11.5px;color:var(--text-muted)">Today’s resets: ${ensureNeuroState().sighsDoneToday||0}</div><div class="row" style="justify-content:center;gap:8px"><button type="button" class="btn btn-primary" data-action="d612" data-a0="${esc(_v9RegMode)}">▶ Start Guided Reset</button><button type="button" class="btn" data-action="d613">⏸ Pause</button></div></div>`
+`<div class="kpi mb-10" style="gap:7px"><span class="kpi-lbl">Tell MORNDEL How Your Nervous System Feels Right Now</span><div class="v9-ns-pills">${[['auto','✨ Auto'],['ventral','🌿 Calm'],['sympathetic','⚡ Stretched'],['dorsal','🫧 Low Energy']].map(([id,lbl])=>`<button type="button" class="v9-ns-btn ${(ensureNeuroState().nsMode||'auto')===id?'active':''}" data-action="d614" data-a0="${esc(id)}" data-a1="${esc(_v9RegMode)}">${lbl}</button>`).join('')}</div></div>`
+`<div class="between" style="font-size:12px;color:var(--text-muted)"><span>Mental Load: <b class="mono">${nm.cogLoad}%</b> · Energy Rhythm: <b class="mono">${nm.ultradian.inRest?'Rest':'Focus'} (${nm.ultradian.minsLeft}m)</b></span><button type="button" class="btn btn-sm btn-soft" data-action="d615">🧘 Open Body &amp; Mind →</button></div>`);
}
function filterCultureLangGrid(q){
const host=document.getElementById('i18nLangGridHost');if(!host)return;
const term=String(q||'').trim().toLowerCase();
host.querySelectorAll('.i18n-lang-btn').forEach(btn=>{
const hay=btn.getAttribute('data-lang-hay')||'';
btn.style.display=(!term||hay.includes(term))?'':'none';
});
}
function openCultureCustomsModal(){
const n=ensureNeuroState(),cur=getActiveCulture(),rhythm=getCurrentCultureRhythm();
const activeLang=typeof getActiveLangCode==='function'?getActiveLangCode():'en-GB';
const lMeta=typeof getActiveLangMeta==='function'?getActiveLangMeta():{flag:'🇬🇧',native:'English (United Kingdom)',short:'EN-GB'};
openModal(`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="badge b-green" data-no-i18n="1">${lMeta.flag} ${esc(lMeta.native)}</span><span class="badge b-accent">${cur.flag} ${esc(cur.name)}</span><span class="badge b-muted">${cur.weekStart===0?'Sun–Sat':'Mon–Sun'} · ${cur.clock24h?'24h':'12h'}</span></div><div class="card-title mt-10">🌍 Culture, Location &amp; Language</div><div class="card-sub">Read and plan in your own language — 45 world languages with local holidays and one-tap UK English reset.</div></div><div class="row" style="gap:6px"><button type="button" class="i18n-en-reset" data-no-i18n="1" data-action="d616" title="Reset to Default UK English (en-GB) [Alt+E]">🇬🇧 UK English</button><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div></div>`
+`<div class="kpi mb-10" style="gap:8px"><div class="between"><span class="qa-label">🌐 Interface Language</span><span id="i18nLiveStatusPill" class="badge b-indigo" data-no-i18n="1">${esc(lMeta.flag)} ${esc(lMeta.short)}</span></div>`
+`<div class="row" style="gap:6px"><input id="i18nLangFilterInp" class="input input-sm" placeholder="Search 45 languages (English, Español, Français, العربية, 日本語...)" data-on-input="d617"></div>`
+`<div class="i18n-lang-scroll"><div class="i18n-lang-grid" id="i18nLangGridHost">${STARTUP_LANGUAGES.map(l=>{const act=l.code===activeLang;const lm=(typeof I18N_LANG_META!=='undefined'&&I18N_LANG_META[l.code])||{flag:'🌐',short:l.code};const hay=esc((l.label+' '+l.code+' '+lm.short+' '+(lm.native||'')).toLowerCase());return `<button type="button" class="i18n-lang-btn ${act?'active':''}" data-no-i18n="1" data-lang-hay="${hay}" data-action="d618" data-a0="${esc(l.code)}"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis">${lm.flag} ${esc(l.label)}</span><span class="badge ${act?'b-green':'b-muted'} mono" style="font-size:9.5px">${esc(lm.short)}</span></button>`;}).join('')}</div></div></div>`
+`<div class="between mb-10" style="padding:9px 12px;border-radius:11px;background:var(--bg);border:1px solid var(--border);font-size:12px"><span><b>Active Rhythm Now:</b> ${rhythm.slot.icon} ${esc(rhythm.slot.label)} — ${esc(rhythm.slot.cue)}</span><label class="row" style="gap:5px;cursor:pointer;flex-shrink:0"><input type="checkbox" ${n.autoSyncLocalePrefs!==false?'checked':''} data-on-change="d619"> Sync clock &amp; currency</label></div>`
+`<div class="v9-culture-scroll mb-10"><div class="v9-culture-grid">${Object.values(CULTURE_PROFILES).map(c=>{const act=c.id===cur.id;return `<button type="button" class="v9-culture-card ${act?'active':''}" data-action="d620" data-a0="${esc(c.id)}"><div class="between"><b style="font-size:13px">${c.flag} ${esc(c.name)}</b><span class="badge ${act?'b-green':'b-muted'} mono" style="font-size:10px">${c.currency}</span></div><div style="font-size:11px;color:var(--accent-2);font-weight:750">${esc(c.region)} · ${esc(c.savingsTerm)}</div><div style="font-size:11px;color:var(--text-muted);line-height:1.35">${esc(c.customNote)}</div></button>`;}).join('')}</div></div>`
+`<div class="between"><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d621">📍 Auto-Detect</button><button type="button" class="btn btn-sm ${n.rtlLayout?'btn-primary':''}" data-action="d622">↔ Right-to-Left Layout</button></div><button type="button" class="btn btn-sm btn-primary" data-action="d39">Done</button></div>`);
}
function renderV9LifeMirrorHeroHtml(){
const intel=computeApexIntelligence(),nm=computeNeuroMirror(),n=ensureNeuroState(),c=nm.rhythm.culture;
const depthTabs=[['explore','Explore'],['flow','Flow'],['mastery','Mastery']].map(([k,l])=>`<button type="button" class="v9-depth-btn ${n.depth===k?'active':''}" data-action="d623" data-a0="${esc(k)}">${l}</button>`).join('');
if(!_greetingBoxExpanded){
return `<div class="syn-util-bar" style="border-left:3.5px solid var(--ns-col,var(--aura))"><div class="row" style="gap:7px"><span>${nm.meta.icon} <b>${esc(nm.rhythm.greeting)}${nm.name?', '+esc(nm.name):''}</b></span></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" data-action="d624">😮‍💨 Regulate</button><button type="button" class="btn btn-sm btn-ghost" data-action="d625" aria-expanded="false">▾ Expand</button></div></div>`;
}
const exploreBlock=n.depth==='explore'?`<div class="v9-explore-grid"><button type="button" class="v9-explore-card" data-action="d624"><b style="font-size:12.8px">😮‍💨 1. Calm Your System (60s)</b><span style="font-size:11.4px;color:var(--text-muted)">Physiological Sigh or Bilateral Grounding reset.</span></button><button type="button" class="v9-explore-card" data-action="d626"><b style="font-size:12.8px">🧘 2. Body &amp; Mind Map</b><span style="font-size:11.4px;color:var(--text-muted)">10 inclusive silhouettes — seated or standing release.</span></button><button type="button" class="v9-explore-card" data-action="d25"><b style="font-size:12.8px">🌍 3. Culture &amp; Language</b><span style="font-size:11.4px;color:var(--text-muted)">${c.flag} ${esc(c.name)} · 45 locales &amp; local rhythm.</span></button></div>`:'';
const rhythmBlock=n.depth==='mastery'?`<div class="v9-rhythm-strip">${c.rhythm.map((r,i)=>`<div class="v9-rhythm-slot ${i===nm.rhythm.slotIdx?'now':''}"><span class="v9-rhythm-time">${String(Math.floor(r.start)).padStart(2,'0')}:${r.start%1?'30':'00'}</span><b style="font-size:11.4px;color:var(--text)">${r.icon} ${esc(r.label)}</b><span style="font-size:10.4px;color:var(--text-muted);line-height:1.28">${esc(r.cue)}</span></div>`).join('')}</div>`:`<div style="font-size:11.8px;color:var(--text-soft);padding:6px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--border)">${nm.rhythm.slot.icon} <b>${esc(nm.rhythm.slot.label)}</b> — ${esc(nm.rhythm.slot.cue)}</div>`;
return `<section class="syn-nucleus" aria-label="Syntropic Life Mirror Nucleus">`
+`<div class="syn-nucleus-row"><div style="min-width:0;flex:1"><div class="v9-greet">${esc(nm.rhythm.greeting)}${nm.name?', '+esc(nm.name):''}</div><div class="v9-mirror-line">${esc(nm.mirrorNote)}</div></div><div class="row" style="gap:6px;align-items:center"><div class="v9-depth-seg" role="group" aria-label="Experience depth">${depthTabs}</div><button type="button" class="btn btn-sm btn-soft" data-action="d624">😮‍💨 Regulate</button><button type="button" class="btn btn-sm btn-ghost" data-action="d627" aria-expanded="true" title="Shrink greeting">▴ Shrink</button></div></div>`
+`<div class="syn-membrane-grid"><div class="syn-cell"><div class="between"><span class="qa-label">${getFriendlyNsSciLabel(nm.ns,esc(nm.meta.sci))}${gentleHelpBtn('ns_mirror')}</span><span class="mono" style="font-size:11px;font-weight:800;color:var(--text-soft)">Load ${nm.cogLoad}%</span></div><div class="v9-ns-pills">${[['auto','✨ Auto'],['ventral','🌿 Calm'],['sympathetic','⚡ Stretched'],['dorsal','🫧 Low Energy']].map(([id,lbl])=>`<button type="button" class="v9-ns-btn ${(n.nsMode||'auto')===id?'active':''}" data-action="d628" data-a0="${esc(id)}">${lbl}</button>`).join('')}</div></div>`
+`<div class="syn-cell"><div class="between"><span class="qa-label">Ultradian Rhythm (90m / 20m)${gentleHelpBtn('ultradian')}</span><span class="badge ${nm.ultradian.inRest?'b-green':'b-indigo'} mono">${nm.ultradian.inRest?'Rest':'Focus'} · ${nm.ultradian.minsLeft}m</span></div><div class="v9-wave-bar"><div class="v9-wave-fill" style="width:${nm.ultradian.phasePct}%"></div></div><div class="between" style="font-size:11.2px;color:var(--text-muted)"><span>${nm.ultradian.inRest?'20m off-screen recovery pause':'Ride natural focus before fatigue'}</span><div class="row" style="gap:4px"><button type="button" class="btn btn-sm" style="min-height:24px;padding:1px 7px;font-size:10.6px" data-action="d629">🌊 90m</button><button type="button" class="btn btn-sm btn-soft" style="min-height:24px;padding:1px 7px;font-size:10.6px" data-action="d630">🪷 20m</button></div></div></div></div>`
+exploreBlock+rhythmBlock
+(typeof renderBehavioralMirrorNudgeHtml==='function'?renderBehavioralMirrorNudgeHtml():'')
+`<div class="apex-action-grid">${intel.actions.map(a=>`<button type="button" class="apex-action-chip" ${_mdActAttrs(a.act)}><span style="min-width:0"><div style="font-weight:800">${a.icon} ${esc(a.title)}</div><div style="font-size:11px;color:var(--text-muted);font-weight:600">${esc(a.sub)}</div></span><span style="color:var(--aura);font-weight:850;flex-shrink:0">→</span></button>`).join('')}</div></section>`;
}
function renderApexStripHtml(){return renderV9LifeMirrorHeroHtml();}
function setCognitiveDensity(mode){
state.cognitiveDensity=['sanctuary','everyday','studio'].includes(mode)?mode:'everyday';
tactileTick('tap');applyPrefs();saveState();renderWorkspace();
const lbl={sanctuary:'🌿 Sanctuary (Maximum Breathing Space)',everyday:'⚖️ Everyday (Balanced)',studio:'🎛️ Compact View'}[state.cognitiveDensity];
showToast('Layout Spacing: '+lbl);
}
let _studioMidiAccess=null,_studioMidiInputs=[],_studioMidiActive=false,_activeSynthVoices=0;
const MAX_SYNTH_VOICES=24;
function _handleStudioMidiMsg(ev){
const d=ev?.data;if(!d||d.length<2)return;
const cmd=d[0]&0xF0,note=d[1],vel=d.length>2?d[2]:100;
if(cmd===0x90&&vel>0){
const sc=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const rel=note-60;
const oct=Math.floor(rel/12),deg=((rel%12)+12)%12;
const idx=Math.round((deg/12)*sc.notes.length)%sc.notes.length;
const vNorm=Math.max(0.08,Math.min(1,vel/127));
playSynthNote(idx,0.30*vNorm*getStudioMixer().synthBusVol,{oct:(state.audio.synthOctave||0)+oct,chordMode:state.audio.chordMode||'single',ignoreQuiet:true});
document.querySelectorAll(`[data-spad="${idx}"]`).forEach(el=>{el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),120);});
}
}
async function connectStudioMidi(){
if(!navigator.requestMIDIAccess){showToast('🎹 Plug in a USB or Bluetooth music keyboard in a supported browser to play live');return;}
try{
if(!_studioMidiAccess)_studioMidiAccess=await navigator.requestMIDIAccess({sysex:false});
const bindInputs=()=>{
_studioMidiInputs=[];
for(const inp of _studioMidiAccess.inputs.values()){
inp.onmidimessage=_handleStudioMidiMsg;
_studioMidiInputs.push(inp.name||'MIDI Controller');
}
_studioMidiActive=_studioMidiInputs.length>0;
document.querySelectorAll('[data-midi-pill]').forEach(el=>{
el.classList.toggle('live',_studioMidiActive);
el.textContent=_studioMidiActive?`🎹 MIDI (${_studioMidiInputs.length})`:'🎹 MIDI Ready';
});
};
bindInputs();
_studioMidiAccess.onstatechange=bindInputs;
tactileTick('done');
showToast(_studioMidiActive?`🎹 Keyboard Connected: ${_studioMidiInputs.join(', ')}`:'🎹 Ready — plug in any USB or Bluetooth music keyboard');
}catch(e){showToast('🎹 MIDI access denied or unavailable on this browser');}
}
function openLegalComplianceModal(){
const encOn=isAtRestEncryptionEnabled();
openModal(`<div class="between mb-10"><div><div class="row" style="gap:5px"><span class="badge b-green">100% Private &amp; Offline-First</span><span class="badge b-accent">Privacy · Safety · Accessibility</span></div><div class="card-title mt-10">⚖️ Privacy, Safety &amp; Accessibility</div><div class="card-sub">Clear, plain-English information about how MORNDEL protects you and your data.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div class="stack">`
+`<div class="v12-legal-sec"><h4>1. Your Privacy (UK &amp; EU Data Protection)</h4><div>MORNDEL is built to work offline-first directly on your device. Your personal finances, schedules, alarms, notes, sketches, and check-ins stay exclusively on this device (<b>${encOn?'Protected with your Passphrase Lock':'Stored privately on this device — optional Passphrase Lock available in Privacy &amp; Backups'}</b>). There are no accounts, no ads, and no tracking. You can export or permanently erase everything at any time via <b>Clean Slate Reset</b>.</div></div>`
+`<div class="v12-legal-sec"><h4>2. Optional Online Features</h4><div>When you switch from <b>Offline Mode</b> to <b>Online</b>, MORNDEL only connects over secure encrypted links to official public services you choose to use (central bank rates, currency exchange, live radio streams, and music lookup), without sending personal accounts or tracking cookies.</div></div>`
+`<div class="v12-legal-sec"><h4>3. Financial, Wellbeing &amp; Listening Safety</h4><div><b>Financial Guidance (FCA / Non-FSCS):</b> Cashflow, Debt, Investment, and Pardner tools are personal planning calculators only — not regulated financial, tax, or credit advice. Rotating savings circles are private group arrangements and are not covered by FSCS deposit protection.<br><b>Wellbeing &amp; Sound (WHO / ITU):</b> Breathing exercises, Detox Lounge, and Body &amp; Mind guides are everyday wellbeing aids, not medical advice. Detox Lounge starts in <b>Safe Glow (&lt;3 Hz)</b> for visual comfort, Driving Mode automatically pauses ambient drones, and safe-listening alerts help protect your hearing at high headphone volumes.</div></div>`
+`<div class="v12-legal-sec"><h4>4. Accessibility &amp; Comfort (WCAG 2.2 AA &amp; EAA)</h4><div>MORNDEL includes full keyboard navigation, screen-reader announcements, <b>Quiet / Night Mode</b>, <b>Lite Easy Mode</b> with extra-large touch targets, <b>High Contrast</b>, <b>Calm Type</b> reading spacing, <b>Reduced Motion</b>, <b>45 languages</b> (including right-to-left scripts), and <b>Gentle Help (?)</b> plain-language guides.</div></div>`
+`<div class="v12-legal-sec"><h4>5. Device Sync Note</h4><div>Habit Pacts, Pulse Feed, Walkie-Talkie, and shared circles stay private on your device and can be shared safely between devices using encrypted Sync Files in Privacy &amp; Backups.</div></div>`
+`<div class="between" style="padding-top:4px"><span class="badge b-green">🛡️ Private &amp; Protected</span><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d631">🔐 Privacy &amp; Backups</button><button type="button" class="btn btn-sm btn-primary" data-action="d39">Done</button></div></div></div>`);
}
function openControlCentreModal(opts={}){
const intel=computeApexIntelligence(true),n=ensureNeuroState();
const _ccOpts=(opts&&opts.inPlace)?{syncOnly:true,inPlace:true}:{syncOnly:true};
openModal(`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="aura-pill"><span class="sig-light ${intel.aura==='alert'?'alert':(intel.aura==='elevated'?'heads-up':(intel.aura==='focus'?'active':'live'))}"></span>${esc(intel.auraMeta.label)}</span><span class="badge b-accent mono">Day Progress ${intel.coherence}%</span></div><div class="card-title mt-10">🎨 Look, Colours &amp; Comfort${gentleHelpBtn('control_centre')}</div><div class="card-sub">${esc(intel.reason)}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="grid-2 mb-10" style="gap:10px">`
+`<div class="kpi" style="gap:7px"><span class="kpi-lbl">Theme</span><div class="row" style="gap:5px">${THEMES.map(t=>`<button type="button" class="btn btn-sm ${state.theme===t.id?'btn-primary':''}" style="flex:1" data-action="d632" data-a0="${esc(t.id)}">${t.label}</button>`).join('')}</div></div>`
+`<div class="kpi" style="gap:7px"><span class="kpi-lbl">Daily Mode</span><div class="row" style="gap:5px">${MODE_PRESETS.map(p=>`<button type="button" class="btn btn-sm ${state.modePreset===p.id?'btn-primary':''}" style="flex:1" data-action="d633" data-a0="${esc(p.id)}">${p.icon} ${p.label}</button>`).join('')}</div></div>`
+`</div>`
+`<div class="kpi mb-10" style="gap:7px"><div class="between"><span class="kpi-lbl">✨ Layout Spacing &amp; Comfort</span><span class="badge b-accent">${esc((state.cognitiveDensity||'everyday').toUpperCase())}</span></div><div class="row" style="gap:5px">${[['sanctuary','🌿 Sanctuary (Calm)'],['everyday','⚖️ Everyday'],['studio','🎛️ Compact']].map(([k,l])=>`<button type="button" class="btn btn-sm ${(state.cognitiveDensity||'everyday')===k?'btn-primary':''}" style="flex:1" data-action="d634" data-a0="${esc(k)}">${l}</button>`).join('')}</div></div>`
+`<div class="kpi mb-10" style="gap:7px"><div class="between"><span class="kpi-lbl">Energy &amp; Accent Colour</span><span style="font-size:11px;color:var(--text-muted)">${(state.auraMode||'auto').toUpperCase()}</span></div><div class="row" style="gap:5px">${[['high','✨ High'],['steady','🌿 Steady'],['gentle','🫧 Gentle']].map(([k,l])=>`<button type="button" class="btn btn-sm ${state.mood===k?'btn-soft':''}" data-action="d635" data-a0="${esc(k)}">${l}</button>`).join('')}<span style="opacity:.25">|</span>${['auto','calm','focus','elevated','alert','recovery'].map(m=>`<button type="button" class="btn btn-sm ${(state.auraMode||'auto')===m?'btn-primary':''}" data-action="d636" data-a0="${esc(m)}">${m==='auto'?'Auto':APEX_AURA_META[m].short}</button>`).join('')}</div></div>`
+`<div class="kpi mb-10" style="gap:7px"><div class="between"><span class="kpi-lbl">🧠 Sensory Accessibility &amp; Reading Depth</span><button type="button" class="btn btn-sm btn-soft" style="min-height:24px;padding:1px 8px;font-size:11px" data-action="d637">😮‍💨 Sigh Reset</button></div><div class="row" style="gap:5px">${[['explore','Explore'],['flow','Flow'],['mastery','Mastery']].map(([k,l])=>`<button type="button" class="btn btn-sm ${n.depth===k?'btn-primary':''}" style="flex:1" data-action="d638" data-a0="${esc(k)}">${l}</button>`).join('')}</div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm ${n.sensoryShield?'btn-primary':''}" style="flex:1;font-size:11px" data-action="d639">🛡️ Sensory Shield</button><button type="button" class="btn btn-sm ${n.dyslexiaFont?'btn-primary':''}" style="flex:1;font-size:11px" data-action="d640">📖 Calm Type</button><button type="button" class="btn btn-sm ${n.largeText?'btn-primary':''}" style="flex:1;font-size:11px" data-action="d641">Aa+</button><button type="button" class="btn btn-sm ${n.easyRead?'btn-primary':''}" style="flex:1;font-size:11px" data-action="d642">💬 Easy Read</button></div></div>`
+`<div class="grid-2 mb-10" style="gap:7px">`
+`<button type="button" class="item-row" data-action="d643"><span>🫧 Spacious Layout</span><span class="badge ${state.neuroBreathe?'b-green':'b-muted'}">${state.neuroBreathe?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d644"><span>🎯 Dim Distractions</span><span class="badge ${state.neuroTunnel?'b-indigo':'b-muted'}">${state.neuroTunnel?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d645"><span>📳 Touch Vibration</span><span class="badge ${state.haptics?'b-green':'b-muted'}">${state.haptics?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d646"><span>🔊 Gentle Tap Sounds</span><span class="badge ${state.uiFoley?'b-green':'b-muted'}">${state.uiFoley?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d647"><span>🌅 Warm Screen Tint</span><span class="badge ${state.warmVeil?'b-warm':'b-muted'}">${state.warmVeil?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d648"><span>🧊 Reduce Motion</span><span class="badge ${state.stillness?'b-indigo':'b-muted'}">${state.stillness?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d649"><span>🔲 High Contrast Sharpness</span><span class="badge ${state.highContrast?'b-green':'b-muted'}">${state.highContrast?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d650"><span>💡 Gentle Help (?) Hints</span><span class="badge ${state.gentleHelp!==false?'b-green':'b-muted'}">${state.gentleHelp!==false?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d651"><span>🔋 Power &amp; Display Mode</span><span class="badge ${state.powerMode==='eco'?'b-green':(state.powerMode==='performance'?'b-indigo':'b-accent')}">${state.powerMode==='eco'?'Battery Saver':(state.powerMode==='performance'?'Max Sharpness':'Auto')}</span></button>`
+`</div>`
+renderRoomsUnlockControlHtml()
+`<div class="row" style="justify-content:flex-end;gap:6px"><button type="button" class="btn btn-sm" data-action="d652">✨ Daily Insights</button><button type="button" class="btn btn-sm btn-soft" data-action="d631">🔐 Privacy &amp; Backups</button></div>`,_ccOpts);
}
function openLiveStatusModal(){
const stSec=ensureSecurityState();
const off=isAppOffline(),due=_liveSyncMeta.dueReleasesCount||0;
openModal(`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="sig-light ${off?'idle':(due?'alert':'live')}"></span><span class="badge ${off?'b-muted':'b-green'}">${off?'🔒 Offline':'🟢 Online'}</span></div><div class="card-title mt-10">🌐 Connection &amp; Live Updates${gentleHelpBtn('connection_firewall')}</div><div class="card-sub">${off?'Working completely offline on this device.':'Connected for live radio, song search, currency rates, and automatic updates.'}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="grid-2 mb-10" style="gap:7px">`
+`<button type="button" class="item-row" data-action="d653"><span>🔒 Offline Mode</span><span class="badge ${state.offlineMode?'b-green':'b-accent'}">${state.offlineMode?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d654"><span>👁️ Hide Money Figures Online</span><span class="badge ${stSec.autoBlurOnline?'b-green':'b-muted'}">${stSec.autoBlurOnline?'ON':'OFF'}</span></button>`
+`<button type="button" class="item-row" data-action="d655"><span>↻ Refresh Live Rates</span><span class="badge b-accent">${esc(_liveSyncMeta.boeDate)}</span></button>`
+`<button type="button" class="item-row" data-action="d656"><span>🔄 Check for Updates</span><span class="badge b-green">${_selfUpdateState.updateReady?'Ready':'Up to Date'}</span></button>`
+`</div>`
+`${_selfUpdateState.updateReady?`<button type="button" class="btn btn-primary mb-10" style="width:100%" data-action="d657">⚡ Apply Update Now</button>`:''}`
+`<div class="between" style="font-size:11.8px;color:var(--text-soft)"><span>${due?`Rates to review: <b>${due}</b>`:'Everything is synced and protected automatically.'}</span><span class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" data-action="d631">🔐 Privacy &amp; Backups</button></span></div>`);
}
function openApexIntelligenceModal(){
const intel=computeApexIntelligence(true);
openModal(`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="aura-pill"><span class="aura-dot"></span>${intel.auraMeta.icon} ${esc(intel.auraMeta.label)}</span><span class="badge b-accent mono">Day Score ${intel.coherence}/100</span></div><div class="card-title mt-10">✨ Daily Insights</div><div class="card-sub">${esc(intel.reason)}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="kpi mb-10" style="gap:8px"><div class="between"><span style="font-size:12px;font-weight:800">🎨 Accent Colour</span><span class="badge b-muted">${(state.auraMode||'auto').toUpperCase()}</span></div><div class="row" style="gap:5px">${['auto','calm','focus','elevated','alert','recovery'].map(m=>`<button type="button" class="btn btn-sm ${(state.auraMode||'auto')===m?'btn-primary':''}" data-action="d658" data-a0="${esc(m)}">${m==='auto'?'✨ Auto':(APEX_AURA_META[m].icon+' '+APEX_AURA_META[m].short)}</button>`).join('')}</div><div style="font-size:11.6px;color:var(--text-soft)">${esc(intel.auraMeta.desc)}</div></div>`
+`<div class="kpi mb-10" style="gap:6px"><span style="font-size:12px;font-weight:800">📈 Daily Momentum</span><div class="row" style="gap:5px"><span class="badge b-indigo mono">Completed today: ${intel.momentum.completedToday||0}</span><span class="badge b-accent mono">Focus sessions: ${intel.momentum.focusSessions||0}</span><span class="badge b-green mono">Streak: ${intel.momentum.streakDays||1}d</span></div></div>`
+`<div class="stack" style="gap:6px">${intel.actions.map(a=>`<button type="button" class="apex-action-chip" ${_mdActAttrs(a.act,true)}><span><b>${a.icon} ${esc(a.title)}</b> — <span style="color:var(--text-muted);font-weight:600">${esc(a.sub)}</span></span><span style="color:var(--aura);font-weight:850">→</span></button>`).join('')}</div>`);
}
let _autoUpdateTimer=null;
function isUserActivelyEditing(){
const tag=(document.activeElement?.tagName||'').toUpperCase();
return tag==='INPUT'||tag==='TEXTAREA'||_studioRecording||alarmRinging;
}
function scheduleAutoApplyUpdate(){
if(!_selfUpdateState.updateReady||state.selfUpdateAuto===false)return;
if(_autoUpdateTimer)return;
const attempt=()=>{
_autoUpdateTimer=null;
if(!_selfUpdateState.updateReady)return;
if(isUserActivelyEditing()){_autoUpdateTimer=setTimeout(attempt,15000);return;}
applyPendingSelfUpdate();
};
_autoUpdateTimer=setTimeout(attempt,2500);
}
function initSelfUpdateEngine(){
if(!window.isSecureContext||!('serviceWorker'in navigator))return;
try{
navigator.serviceWorker.register(new URL('sw.js',document.baseURI).href,{scope:new URL('./',document.baseURI).href,updateViaCache:'none'}).then(reg=>{
if(!reg)return;
const watchInstalling=sw=>{
if(!sw)return;
sw.addEventListener('statechange',()=>{
if(sw.state==='installed'&&navigator.serviceWorker.controller){
_selfUpdateState.updateReady=true;
_selfUpdateState.swWaiting=sw;
_selfUpdateState.statusLabel='Updating...';
scheduleAutoApplyUpdate();
}
});
};
if(reg.waiting){
_selfUpdateState.updateReady=true;
_selfUpdateState.swWaiting=reg.waiting;
_selfUpdateState.statusLabel='Updating...';
scheduleAutoApplyUpdate();
}
reg.addEventListener('updatefound',()=>watchInstalling(reg.installing));
}).catch(()=>{});
navigator.serviceWorker.addEventListener('controllerchange',()=>{
if(_selfUpdateState.updateReady){flushStateSyncNow();window.location.reload();}
});
}catch(e){}
}
async function checkAppSelfUpdate(manual=false){
_selfUpdateState.lastCheckMs=Date.now();
if(window.isSecureContext&&'serviceWorker'in navigator&&!isAppOffline()){
try{
const reg=await navigator.serviceWorker.getRegistration();
if(reg){
await reg.update();
if(reg.waiting){
_selfUpdateState.updateReady=true;
_selfUpdateState.swWaiting=reg.waiting;
_selfUpdateState.statusLabel='Updating...';
scheduleAutoApplyUpdate();
}
}
}catch(e){}
}
if(!_selfUpdateState.updateReady)_selfUpdateState.statusLabel='Auto-Updates ON';
if(manual){
await runLiveExternalSync(false);
showToast(_selfUpdateState.updateReady?'⚡ Applying update automatically...':'✅ Everything is automatically up to date');
if(document.getElementById('modalBox')?.innerHTML.includes('Focus &amp; Awareness'))openApexIntelligenceModal();
}
}
function applyPendingSelfUpdate(){
flushStateSyncNow();
if(_selfUpdateState.swWaiting){try{_selfUpdateState.swWaiting.postMessage({type:'SKIP_WAITING'});return;}catch(e){}}
window.location.reload();
}
const I18N_CACHE_KEY='morndel_i18n_cache_v1';
const I18N_LANG_ORDER=["es", "fr", "de", "pt", "it", "nl", "pl", "sv", "tr", "ar", "hi", "ja", "zh", "ko", "el", "ru", "uk", "ro", "cs", "hu", "bg", "hr", "da", "nb", "fi", "ga", "he", "fa", "ur", "zh-TW", "bn", "id", "vi", "th", "ms", "fil", "sw", "am", "ha", "zu"];
const I18N_LANG_META={
'en-GB':{code:'en-GB',iso:'en',short:'EN-GB',flag:'🇬🇧',native:'English (United Kingdom)',rtl:false,cultureId:'en-GB',unOfficial:true},
'en-US':{code:'en-US',iso:'en',short:'EN-US',flag:'🇺🇸',native:'English (United States)',rtl:false,cultureId:'en-US'},
'en-JM':{code:'en-JM',iso:'en',short:'EN-JM',flag:'🇯🇲',native:'English (Jamaica & Caribbean)',rtl:false,cultureId:'en-JM'},
'en-NG':{code:'en-NG',iso:'en',short:'EN-NG',flag:'🇳🇬',native:'English (Nigeria & West Africa)',rtl:false,cultureId:'en-NG'},
'es-ES':{code:'es-ES',iso:'es',short:'ES',flag:'🇪🇸',native:'Español',rtl:false,cultureId:'es-ES',unOfficial:true},
'fr-FR':{code:'fr-FR',iso:'fr',short:'FR',flag:'🇫🇷',native:'Français',rtl:false,cultureId:'fr-FR',unOfficial:true},
'de-DE':{code:'de-DE',iso:'de',short:'DE',flag:'🇩🇪',native:'Deutsch',rtl:false,cultureId:'de-DE'},
'pt-PT':{code:'pt-PT',iso:'pt-PT',short:'PT',flag:'🇵🇹',native:'Português (Portugal)',rtl:false,cultureId:'pt-PT'},
'pt-BR':{code:'pt-BR',iso:'pt-BR',short:'PT-BR',flag:'🇧🇷',native:'Português (Brasil)',rtl:false,cultureId:'pt-BR'},
'it-IT':{code:'it-IT',iso:'it',short:'IT',flag:'🇮🇹',native:'Italiano',rtl:false,cultureId:'it-IT'},
'nl-NL':{code:'nl-NL',iso:'nl',short:'NL',flag:'🇳🇱',native:'Nederlands',rtl:false,cultureId:'nl-NL'},
'pl-PL':{code:'pl-PL',iso:'pl',short:'PL',flag:'🇵🇱',native:'Polski',rtl:false,cultureId:'pl-PL'},
'sv-SE':{code:'sv-SE',iso:'sv',short:'SV',flag:'🇸🇪',native:'Svenska',rtl:false,cultureId:'sv-SE'},
'tr-TR':{code:'tr-TR',iso:'tr',short:'TR',flag:'🇹🇷',native:'Türkçe',rtl:false,cultureId:'tr-TR'},
'ar-AE':{code:'ar-AE',iso:'ar',short:'AR',flag:'🇦🇪',native:'العربية',rtl:true,cultureId:'ar-AE',unOfficial:true},
'hi-IN':{code:'hi-IN',iso:'hi',short:'HI',flag:'🇮🇳',native:'हिन्दी',rtl:false,cultureId:'hi-IN'},
'ja-JP':{code:'ja-JP',iso:'ja',short:'JA',flag:'🇯🇵',native:'日本語',rtl:false,cultureId:'ja-JP'},
'zh-CN':{code:'zh-CN',iso:'zh-CN',short:'ZH',flag:'🇨🇳',native:'中文 (简体)',rtl:false,cultureId:'zh-CN',unOfficial:true},
'ko-KR':{code:'ko-KR',iso:'ko',short:'KO',flag:'🇰🇷',native:'한국어',rtl:false,cultureId:'ko-KR'},
'el-GR':{code:'el-GR',iso:'el',short:'EL',flag:'🇬🇷',native:'Ελληνικά',rtl:false,cultureId:'el-GR'},
'ru-RU':{code:'ru-RU',iso:'ru',short:'RU',flag:'🇷🇺',native:'Русский',rtl:false,cultureId:'ru-RU',unOfficial:true},
'uk-UA':{code:'uk-UA',iso:'uk',short:'UK',flag:'🇺🇦',native:'Українська',rtl:false,cultureId:'uk-UA'},
'ro-RO':{code:'ro-RO',iso:'ro',short:'RO',flag:'🇷🇴',native:'Română',rtl:false,cultureId:'ro-RO'},
'cs-CZ':{code:'cs-CZ',iso:'cs',short:'CS',flag:'🇨🇿',native:'Čeština',rtl:false,cultureId:'cs-CZ'},
'hu-HU':{code:'hu-HU',iso:'hu',short:'HU',flag:'🇭🇺',native:'Magyar',rtl:false,cultureId:'hu-HU'},
'bg-BG':{code:'bg-BG',iso:'bg',short:'BG',flag:'🇧🇬',native:'Български',rtl:false,cultureId:'bg-BG'},
'hr-HR':{code:'hr-HR',iso:'hr',short:'HR',flag:'🇭🇷',native:'Hrvatski',rtl:false,cultureId:'hr-HR'},
'da-DK':{code:'da-DK',iso:'da',short:'DA',flag:'🇩🇰',native:'Dansk',rtl:false,cultureId:'da-DK'},
'nb-NO':{code:'nb-NO',iso:'nb',short:'NB',flag:'🇳🇴',native:'Norsk Bokmål',rtl:false,cultureId:'nb-NO'},
'fi-FI':{code:'fi-FI',iso:'fi',short:'FI',flag:'🇫🇮',native:'Suomi',rtl:false,cultureId:'fi-FI'},
'ga-IE':{code:'ga-IE',iso:'ga',short:'GA',flag:'🇮🇪',native:'Gaeilge',rtl:false,cultureId:'ga-IE'},
'he-IL':{code:'he-IL',iso:'he',short:'HE',flag:'🇮🇱',native:'עברית',rtl:true,cultureId:'he-IL'},
'fa-IR':{code:'fa-IR',iso:'fa',short:'FA',flag:'🇮🇷',native:'فارسی',rtl:true,cultureId:'fa-IR'},
'ur-PK':{code:'ur-PK',iso:'ur',short:'UR',flag:'🇵🇰',native:'اردو',rtl:true,cultureId:'ur-PK'},
'zh-TW':{code:'zh-TW',iso:'zh-TW',short:'ZH-TW',flag:'🇹🇼',native:'中文 (繁體)',rtl:false,cultureId:'zh-TW'},
'bn-BD':{code:'bn-BD',iso:'bn',short:'BN',flag:'🇧🇩',native:'বাংলা',rtl:false,cultureId:'bn-BD'},
'id-ID':{code:'id-ID',iso:'id',short:'ID',flag:'🇮🇩',native:'Bahasa Indonesia',rtl:false,cultureId:'id-ID'},
'vi-VN':{code:'vi-VN',iso:'vi',short:'VI',flag:'🇻🇳',native:'Tiếng Việt',rtl:false,cultureId:'vi-VN'},
'th-TH':{code:'th-TH',iso:'th',short:'TH',flag:'🇹🇭',native:'ไทย',rtl:false,cultureId:'th-TH'},
'ms-MY':{code:'ms-MY',iso:'ms',short:'MS',flag:'🇲🇾',native:'Bahasa Melayu',rtl:false,cultureId:'ms-MY'},
'fil-PH':{code:'fil-PH',iso:'fil',short:'FIL',flag:'🇵🇭',native:'Filipino',rtl:false,cultureId:'fil-PH'},
'sw-KE':{code:'sw-KE',iso:'sw',short:'SW',flag:'🇰🇪',native:'Kiswahili',rtl:false,cultureId:'sw-KE'},
'am-ET':{code:'am-ET',iso:'am',short:'AM',flag:'🇪🇹',native:'አማርኛ',rtl:false,cultureId:'am-ET'},
'ha-NG':{code:'ha-NG',iso:'ha',short:'HA',flag:'🇳🇬',native:'Hausa',rtl:false,cultureId:'ha-NG'},
'zu-ZA':{code:'zu-ZA',iso:'zu',short:'ZU',flag:'🇿🇦',native:'isiZulu',rtl:false,cultureId:'zu-ZA'}
};
const I18N_US_SPELLING=[
[/\bcolour\b/g,'color'],[/\bColour\b/g,'Color'],[/\bcolours\b/g,'colors'],[/\bColours\b/g,'Colors'],
[/\bfavourite\b/g,'favorite'],[/\bFavourite\b/g,'Favorite'],[/\bfavourites\b/g,'favorites'],[/\bFavourites\b/g,'Favorites'],
[/\bcentre\b/g,'center'],[/\bCentre\b/g,'Center'],[/\borganise\b/g,'organize'],[/\bOrganise\b/g,'Organize'],
[/\bcustomise\b/g,'customize'],[/\bCustomise\b/g,'Customize'],[/\bpersonalise\b/g,'personalize'],[/\bPersonalise\b/g,'Personalize'],
[/\bpersonalised\b/g,'personalized'],[/\bPersonalised\b/g,'Personalized'],[/\bprogramme\b/g,'program'],[/\bProgramme\b/g,'Program'],
[/\bbehaviour\b/g,'behavior'],[/\bBehaviour\b/g,'Behavior'],[/\boptimise\b/g,'optimize'],[/\bOptimise\b/g,'Optimize'],
[/\bsynchronise\b/g,'synchronize'],[/\bSynchronise\b/g,'Synchronize'],[/\bmobilised\b/g,'mobilized'],[/\bMobilised\b/g,'Mobilized'],[/\benergised\b/g,'energized'],[/\bEnergised\b/g,'Energized'],
[/\bequaliser\b/g,'equalizer'],[/\bEqualiser\b/g,'Equalizer'],[/\bvisualiser\b/g,'visualizer'],[/\bVisualiser\b/g,'Visualizer'],[/\bvisualisers\b/g,'visualizers'],[/\bVisualisers\b/g,'Visualizers'],[/\bauthorised\b/g,'authorized'],[/\bAuthorised\b/g,'Authorized'],[/\bprioritise\b/g,'prioritize'],[/\bminimise\b/g,'minimize'],[/\bmaximise\b/g,'maximize'],[/\bstabilise\b/g,'stabilize']
];
const _I18N_PACK_B64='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';let I18N_LEXICON={},I18N_LITE_LEXICON={},I18N_HELP_LEXICON={},_i18nPackLoaded=false,_i18nPackPromise=null;function ensureI18nPackLoaded(){if(_i18nPackLoaded)return Promise.resolve(true);if(_i18nPackPromise)return _i18nPackPromise;if(typeof DecompressionStream!=='function')return Promise.resolve(false);_i18nPackPromise=(async()=>{try{const bin=atob(_I18N_PACK_B64),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const txt=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();const p=JSON.parse(txt);I18N_LEXICON=p.lex||{};I18N_LITE_LEXICON=p.lite||{};I18N_HELP_LEXICON=p.help||{};_i18nLexNorm.clear();Object.keys(I18N_LEXICON).forEach(k=>{_i18nLexNorm.set(k.toLowerCase(),k);});Object.keys(I18N_LITE_LEXICON).forEach(k=>{if(!_i18nLexNorm.has(k.toLowerCase()))_i18nLexNorm.set(k.toLowerCase(),k);});_i18nFastMaps.clear();_i18nMemoMaps.clear();_i18nPackLoaded=true;return true;}catch(e){return false;}})();return _i18nPackPromise;}
const _CL_WORDS_I18N={"en":{"1":"ONE","2":"TWO","3":"THREE","4":"FOUR","5":"FIVE","6":"SIX","7":"SEVEN","8":"EIGHT","9":"NINE"},"es":{"1":"UNO","2":"DOS","3":"TRES","4":"CUATRO","5":"CINCO","6":"SEIS","7":"SIETE","8":"OCHO","9":"NUEVE"},"fr":{"1":"UN","2":"DEUX","3":"TROIS","4":"QUATRE","5":"CINQ","6":"SIX","7":"SEPT","8":"HUIT","9":"NEUF"},"de":{"1":"EINS","2":"ZWEI","3":"DREI","4":"VIER","5":"FÜNF","6":"SECHS","7":"SIEBEN","8":"ACHT","9":"NEUN"},"pt":{"1":"UM","2":"DOIS","3":"TRÊS","4":"QUATRO","5":"CINCO","6":"SEIS","7":"SETE","8":"OITO","9":"NOVE"},"it":{"1":"UNO","2":"DUE","3":"TRE","4":"QUATTRO","5":"CINQUE","6":"SEI","7":"SETTE","8":"OTTO","9":"NOVE"},"nl":{"1":"EEN","2":"TWEE","3":"DRIE","4":"VIER","5":"VIJF","6":"ZES","7":"ZEVEN","8":"ACHT","9":"NEGEN"},"pl":{"1":"JEDEN","2":"DWA","3":"TRZY","4":"CZTERY","5":"PIĘĆ","6":"SZEŚĆ","7":"SIEDEM","8":"OSIEM","9":"DZIEWIĘĆ"},"sv":{"1":"ETT","2":"TVÅ","3":"TRE","4":"FYRA","5":"FEM","6":"SEX","7":"SJU","8":"ÅTTA","9":"NIO"},"tr":{"1":"BİR","2":"İKİ","3":"ÜÇ","4":"DÖRT","5":"BEŞ","6":"ALTI","7":"YEDİ","8":"SEKİZ","9":"DOKUZ"},"ar":{"1":"واحد","2":"اثنان","3":"ثلاثة","4":"أربعة","5":"خمسة","6":"ستة","7":"سبعة","8":"ثمانية","9":"تسعة"},"hi":{"1":"एक","2":"दो","3":"तीन","4":"चार","5":"पाँच","6":"छह","7":"सात","8":"आठ","9":"नौ"},"ja":{"1":"いち","2":"に","3":"さん","4":"よん","5":"ご","6":"ろく","7":"なな","8":"はち","9":"きゅう"},"zh":{"1":"一","2":"二","3":"三","4":"四","5":"五","6":"六","7":"七","8":"八","9":"九"},"zh-TW":{"1":"一","2":"二","3":"三","4":"四","5":"五","6":"六","7":"七","8":"八","9":"九"},"ko":{"1":"하나","2":"둘","3":"셋","4":"넷","5":"다섯","6":"여섯","7":"일곱","8":"여덟","9":"아홉"},"el":{"1":"ΕΝΑ","2":"ΔΥΟ","3":"ΤΡΙΑ","4":"ΤΕΣΣΕΡΑ","5":"ΠΕΝΤΕ","6":"ΕΞΙ","7":"ΕΠΤΑ","8":"ΟΚΤΩ","9":"ΕΝΝΕΑ"},"ru":{"1":"ОДИН","2":"ДВА","3":"ТРИ","4":"ЧЕТЫРЕ","5":"ПЯТЬ","6":"ШЕСТЬ","7":"СЕМЬ","8":"ВОСЕМЬ","9":"ДЕВЯТЬ"},"uk":{"1":"ОДИН","2":"ДВА","3":"ТРИ","4":"ЧОТИРИ","5":"П’ЯТЬ","6":"ШІСТЬ","7":"СІМ","8":"ВІСІМ","9":"ДЕВ’ЯТЬ"},"ro":{"1":"UNU","2":"DOI","3":"TREI","4":"PATRU","5":"CINCI","6":"ȘASE","7":"ȘAPTE","8":"OPT","9":"NOUĂ"},"cs":{"1":"JEDNA","2":"DVA","3":"TŘI","4":"ČTYŘI","5":"PĚT","6":"ŠEST","7":"SEDM","8":"OSM","9":"DEVĚT"},"hu":{"1":"EGY","2":"KETTŐ","3":"HÁROM","4":"NÉGY","5":"ÖT","6":"HAT","7":"HÉT","8":"NYOLC","9":"KILENC"},"bg":{"1":"ЕДНО","2":"ДВЕ","3":"ТРИ","4":"ЧЕТИРИ","5":"ПЕТ","6":"ШЕСТ","7":"СЕДЕМ","8":"ОСЕМ","9":"ДЕВЕТ"},"hr":{"1":"JEDAN","2":"DVA","3":"TRI","4":"ČETIRI","5":"PET","6":"ŠEST","7":"SEDAM","8":"OSAM","9":"DEVET"},"da":{"1":"ET","2":"TO","3":"TRE","4":"FIRE","5":"FEM","6":"SEKS","7":"SYV","8":"OTTE","9":"NI"},"nb":{"1":"EN","2":"TO","3":"TRE","4":"FIRE","5":"FEM","6":"SEKS","7":"SYV","8":"ÅTTE","9":"NI"},"fi":{"1":"YKSI","2":"KAKSI","3":"KOLME","4":"NELJÄ","5":"VIISI","6":"KUUSI","7":"SEITSEMÄN","8":"KAHDEKSAN","9":"YHDEKSÄN"},"ga":{"1":"AON","2":"DÓ","3":"TRÍ","4":"CEATHAIR","5":"CÚIG","6":"SÉ","7":"SEACHT","8":"OCHT","9":"NAOI"},"he":{"1":"אחת","2":"שתיים","3":"שלוש","4":"ארבע","5":"חמש","6":"שש","7":"שבע","8":"שמונה","9":"תשע"},"fa":{"1":"یک","2":"دو","3":"سه","4":"چهار","5":"پنج","6":"شش","7":"هفت","8":"هشت","9":"نه"},"ur":{"1":"ایک","2":"دو","3":"تین","4":"چار","5":"پانچ","6":"چھ","7":"سات","8":"آٹھ","9":"نو"},"bn":{"1":"এক","2":"দুই","3":"তিন","4":"চার","5":"পাঁচ","6":"ছয়","7":"সাত","8":"আট","9":"নয়"},"id":{"1":"SATU","2":"DUA","3":"TIGA","4":"EMPAT","5":"LIMA","6":"ENAM","7":"TUJUH","8":"DELAPAN","9":"SEMBILAN"},"vi":{"1":"MỘT","2":"HAI","3":"BA","4":"BỐN","5":"NĂM","6":"SÁU","7":"BẢY","8":"TÁM","9":"CHÍN"},"th":{"1":"หนึ่ง","2":"สอง","3":"สาม","4":"สี่","5":"ห้า","6":"หก","7":"เจ็ด","8":"แปด","9":"เก้า"},"ms":{"1":"SATU","2":"DUA","3":"TIGA","4":"EMPAT","5":"LIMA","6":"ENAM","7":"TUJUH","8":"LAPAN","9":"SEMBILAN"},"fil":{"1":"ISA","2":"DALAWA","3":"TATLO","4":"APAT","5":"LIMA","6":"ANIM","7":"PITO","8":"WALO","9":"SIYAM"},"sw":{"1":"MOJA","2":"MBILI","3":"TATU","4":"NNE","5":"TANO","6":"SITA","7":"SABA","8":"NANE","9":"TISA"},"am":{"1":"አንድ","2":"ሁለት","3":"ሦስት","4":"አራት","5":"አምስት","6":"ስድስት","7":"ሰባት","8":"ስምንት","9":"ዘጠኝ"},"ha":{"1":"ƊAYA","2":"BIYU","3":"UKU","4":"HUƊU","5":"BIYAR","6":"SHIDA","7":"BAKWAI","8":"TAKWAS","9":"TARA"},"zu":{"1":"KUNYE","2":"KUBILI","3":"KUTHATHU","4":"KUNE","5":"KUHLANU","6":"ISITHUPHA","7":"ISIKHOMBISA","8":"ISISHIYAGALOMBILI","9":"ISISHIYAGALOLUNYE"}};
const _i18nLexNorm=new Map();
Object.keys(I18N_LEXICON).forEach(k=>{_i18nLexNorm.set(k.toLowerCase(),k);});
Object.keys(I18N_LITE_LEXICON).forEach(k=>{if(!_i18nLexNorm.has(k.toLowerCase()))_i18nLexNorm.set(k.toLowerCase(),k);});
const _i18nTextOrig=new WeakMap();
const _i18nAttrOrig=new WeakMap();
const _i18nCache={};
const _i18nFastMaps=new Map();
const _i18nMemoMaps=new Map();
const _i18nPendingSet=new Set();
const _i18nInFlight=new Set();
let _i18nApplying=false,_i18nObserver=null,_i18nFlushTimer=null,_i18nRemoteBusy=false,_i18nCacheDirty=false,_i18nMutScheduled=false;
const _i18nStats={lexHits:0,cacheHits:0,accreditedHits:0,neuralHits:0,lastSource:'Curated ISO/CLDR Glossary'};
const _I18N_SKIP_TAGS=new Set(['SCRIPT','STYLE','NOSCRIPT','TEXTAREA','SVG','CANVAS','AUDIO','VIDEO','CODE','PRE']);
function _invalidateI18nFastMap(langCode){
if(langCode){_i18nFastMaps.delete(langCode);_i18nMemoMaps.delete(langCode);}
else{_i18nFastMaps.clear();_i18nMemoMaps.clear();}
}
function _getFastLangMap(langCode){
let fm=_i18nFastMaps.get(langCode);
if(fm)return fm;
fm=new Map();
const idx=_getLangIdx(langCode);
if(idx>=0){
for(const[k,arr]of Object.entries(I18N_LEXICON)){
const v=arr[idx];
if(v){fm.set(k,v);fm.set(k.toLowerCase(),v);}
}
for(const[k,arr]of Object.entries(I18N_LITE_LEXICON)){
const v=arr[idx];
if(v){if(!fm.has(k))fm.set(k,v);if(!fm.has(k.toLowerCase()))fm.set(k.toLowerCase(),v);}
}
for(const[k,arr]of Object.entries(I18N_HELP_LEXICON)){
const v=arr[idx];
if(v){if(!fm.has(k))fm.set(k,v);if(!fm.has(k.toLowerCase()))fm.set(k.toLowerCase(),v);}
}
if(langCode==='pt-BR'){
for(const[k,v]of Object.entries(I18N_PT_BR_OVERRIDES)){
fm.set(k,v);fm.set(k.toLowerCase(),v);
}
}
const cached=_i18nCache[langCode];
if(cached&&typeof cached==='object'){
for(const[k,v]of Object.entries(cached)){
if(typeof v==='string'&&v){fm.set(k,v);fm.set(k.toLowerCase(),v);}
}
}
}
_i18nFastMaps.set(langCode,fm);
return fm;
}
function _getMemoLangMap(langCode){
let mm=_i18nMemoMaps.get(langCode);
if(!mm){mm=new Map();_i18nMemoMaps.set(langCode,mm);}
return mm;
}
function _loadI18nCache(){
try{
const raw=localStorage.getItem(I18N_CACHE_KEY);
if(raw){
const p=JSON.parse(raw);
if(p&&typeof p==='object'){
for(const[lang,map]of Object.entries(p)){
if(map&&typeof map==='object')_i18nCache[lang]=Object.assign({},map);
}
_invalidateI18nFastMap();
}
}
}catch(e){}
if(typeof idbGetAsync==='function'){
idbGetAsync(I18N_CACHE_KEY).then(rec=>{
if(!rec||typeof rec!=='object')return;
let changed=false;
for(const[lang,map]of Object.entries(rec)){
if(!map||typeof map!=='object')continue;
if(!_i18nCache[lang])_i18nCache[lang]={};
for(const[k,v]of Object.entries(map)){
if(typeof v==='string'&&!_i18nCache[lang][k]){_i18nCache[lang][k]=v;changed=true;}
}
}
if(changed){
_invalidateI18nFastMap();
if(!_isDefaultEnLang(getActiveLangCode()))translateDomSubtree(document.body);
}
}).catch(()=>{});
}
}
function _persistI18nCache(){
if(!_i18nCacheDirty)return;
_i18nCacheDirty=false;
try{
const slim={};
for(const[lang,map]of Object.entries(_i18nCache)){
const entries=Object.entries(map||{});
slim[lang]=Object.fromEntries(entries.slice(-2400));
}
localStorage.setItem(I18N_CACHE_KEY,JSON.stringify(slim));
if(typeof idbPutAsync==='function')idbPutAsync(I18N_CACHE_KEY,slim);
}catch(e){}
}
function clearI18nCache(){
Object.keys(_i18nCache).forEach(k=>delete _i18nCache[k]);
_invalidateI18nFastMap();
try{localStorage.removeItem(I18N_CACHE_KEY);}catch(e){}
if(typeof idbPutAsync==='function')idbPutAsync(I18N_CACHE_KEY,{});
tactileTick('tap');
showToast('Translation cache cleared — fresh accredited lookup ready');
if(!_isDefaultEnLang(getActiveLangCode()))translateDomSubtree(document.body);
}
function _isDefaultEnLang(langCode){return langCode==='en-GB'||langCode==='en-JM'||langCode==='en-NG';}
function getActiveLangCode(){
const raw=String(state?.userLanguage||'').trim();
if(raw&&I18N_LANG_META[raw])return raw;
const cid=String(state?.neuro?.cultureId||'').trim();
if(cid&&I18N_LANG_META[cid])return cid;
return'en-GB';
}
function getActiveLangMeta(){
return I18N_LANG_META[getActiveLangCode()]||I18N_LANG_META['en-GB'];
}
const I18N_PT_BR_OVERRIDES={
'Cashflow & Wealth':'Fluxo de caixa e patrimônio',
'Wealth & Resilience':'Patrimônio e resiliência',
'Display & Comfort Controls':'Controles de tela e conforto',
'Display, Sensory & Reading Depth':'Tela, conforto sensorial e profundidade',
'Privacy Vault, Backups & Device Lock':'Cofre de privacidade, backups e bloqueio',
'Informational guide only — not regulated financial or medical advice.':'Apenas guia informativo — não constitui aconselhamento financeiro ou médico regulado.',
'Screen':'Tela',
'Mobile':'Celular',
'Settings':'Configurações',
'Preferences':'Preferências',
'Backup & Privacy':'Backup e privacidade',
'Save':'Salvar',
'Save Essentials & Continue →':'Salvar dados essenciais e continuar →',
'Save Changes':'Salvar alterações',
'Personal Companion':'Companheiro pessoal',
'Startup Configure Assistant':'Assistente de configuração inicial',
'Set Up Your Personal Profile':'Configure seu perfil pessoal',
'Cashflow Configuration (Optional)':'Configuração de fluxo de caixa (opcional)',
'Display Currency':'Moeda de exibição',
'Select your language...':'Selecione seu idioma...',
'Enter your name':'Digite seu nome',
'City, town, or country':'Cidade, município ou país',
'Calendar Holidays & Regional Rhythm (Optional)':'Feriados do calendário e ritmo regional (opcional)',
'Culture, Location & Language':'Cultura, localização e idioma',
'Live Sync & Updates':'Sincronização ao vivo e atualizações',
'Connection & Updates':'Conexão e atualizações',
'Open or close Timer & Stopwatch':'Abrir ou fechar Temporizador e Cronômetro',
'Switch 12h / 24h clock':'Alternar relógio 12h / 24h',
'Quick Add Event, Alarm or Mantra':'Adicionar rapidamente evento, alarme ou mantra',
'Language, Culture & Customs':'Idioma, cultura e costumes',
'Display, Nervous System & Comfort':'Tela, sistema nervoso e conforto',
'Wider':'Ampliado',
'Share Wordless Pulse':'Compartilhar pulso sem palavras',
'Lock Settings':'Bloquear configurações',
'Unlock Settings':'Desbloquear configurações',
'Save Alarm':'Salvar alarme',
'Save Mantra':'Salvar mantra',
'Save & Sync':'Salvar e sincronizar',
'Cashflow Ledger':'Registro de fluxo de caixa'
};
function _getLangIdx(langCode){
const meta=I18N_LANG_META[langCode];
if(!meta||meta.iso==='en')return -1;
const key=meta.iso==='zh-CN'?'zh':(meta.iso==='zh-TW'?'zh-TW':(meta.iso.startsWith('pt')?'pt':meta.iso));
return I18N_LANG_ORDER.indexOf(key);
}
function _isUntranslatableToken(s){
const t=String(s||'').trim();
if(!t||t.length<2)return true;
if(!/[A-Za-z]/.test(t))return true;
if(/^(?:MORNDEL|DEV-[A-F0-9-]+|GBP|USD|EUR|CAD|AUD|CHF|JPY|JMD|NGN|INR|ZAR|AED|BRL|PLN|SEK|DKK|NOK|TRY|RUB|UAH|RON|CZK|HUF|BGN|ILS|IRR|PKR|CNY|TWD|KRW|BDT|IDR|VND|THB|MYR|PHP|KES|ETB|BPM|Hz|kHz|MHz|dB|ms|KB|MB|FM|AM|LW|MW|SW|DAB\+?|EQ|DSP|HLS|RTL|LTR|Aa\+|⌘K|Alt\+[A-Z]|2048|MIDI|WAV|MP3|AAC|FLAC|OGG|OPUS|CSV|JSON|HTML|PDF|PNG|SVG|URL|HTTPS?|UTC|GMT|UK|US|EU|UN|ISO|SHA-256|HMAC-SHA-256|AES-256-GCM|PBKDF2|WCAG|GDPR|FSCS|FCA|ISA|SIPP|LISA|BoE|ONS|HMRC|NHS|ECB|FOMC|FTSE|CPI|CPIH|RPI|RPE|PTT|SOS|GPS|NFC|USB|AUX|BT|LED|RGB|RTA|VU|KCK|SNR|CHH|OHH|CLP|RIM|TOM|CRS|[A-G][#b]?[0-8]|v\d+\.\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:%|px|ms|s|m|h|d|k|Hz|kHz|MHz|dB|BPM|MB|KB|GB|pts))$/i.test(t))return true;
if(state?.userName&&t===state.userName.trim())return true;
if(state?.userLocation&&t===state.userLocation.trim())return true;
return false;
}
function _splitEdgeSymbols(str){
const m=String(str||'').match(/^([\s\u2190-\u2BFF\u2600-\u27BF\u{1F000}-\u{1FAFF}\uFE0F\u200D•·●■▶⏸⏹⏮⏭✓✕×+—–\-|()[\]]*)(.*?)([\s\u2190-\u2BFF\u2600-\u27BF\u{1F000}-\u{1FAFF}\uFE0F\u200D•·●✓✕→←…:]*)$/u);
if(!m)return{pre:'',core:str,post:''};
return{pre:m[1]||'',core:(m[2]||'').trim(),post:m[3]||''};
}
function _lookupFastMap(core,langCode){
if(!core)return null;
if(langCode==='en-US'){
let out=core;
for(const[re,rep]of I18N_US_SPELLING)out=out.replace(re,rep);
return out;
}
const fm=_getFastLangMap(langCode);
const hit=fm.get(core)||fm.get(core.toLowerCase());
if(hit){_i18nStats.lexHits++;return hit;}
return null;
}
function _matchDynamicPattern(core,langCode){
const idx=_getLangIdx(langCode);
if(idx<0)return null;
let m=core.match(/^Step\s+(\d+)\s+of\s+(\d+)$/i);
if(m){
const tmpl=['Paso $1 de $2','Étape $1 sur $2','Schritt $1 von $2','Passo $1 de $2','Passo $1 di $2','Stap $1 van $2','Krok $1 z $2','Steg $1 av $2','Adım $1 / $2','الخطوة $1 من $2','चरण $1 / $2','ステップ $1 / $2','第 $1 步，共 $2 步','$1 / $2 단계','Βήμα $1 από $2','Шаг $1 из $2','Крок $1 з $2','Pasul $1 din $2','Krok $1 z $2','$1. lépés / $2','Стъпка $1 от $2','Korak $1 od $2','Trin $1 af $2','Trinn $1 av $2','Vaihe $1 / $2','Céim $1 de $2','שלב $1 מתוך $2','مرحله $1 از $2','مرحلہ $1 از $2','第 $1 步，共 $2 步','ধাপ $1 / $2','Langkah $1 dari $2','Bước $1 / $2','ขั้นตอน $1 จาก $2','Langkah $1 daripada $2','Hakbang $1 ng $2','Hatua ya $1 kati ya $2','ደረጃ $1 ከ $2','Mataki $1 cikin $2','Isinyathelo $1 kwangu-$2'];
return (tmpl[idx]||'Step $1 of $2').replace('$1',m[1]).replace('$2',m[2]);
}
m=core.match(/^Snooze\s+(\d+)m$/i);
if(m){
const tmpl=['Posponer $1m','Répéter $1m','Schlummern $1m','Adiar $1m','Posticipa $1m','Sluimer $1m','Drzemka $1m','Snooze $1m','Ertele $1dk','غفوة $1 د','स्नूज़ $1 मि.','スヌーズ $1分','贪睡 $1分钟','다시 알림 $1분','Αναβολή $1λ','Отложить $1м','Відкласти $1хв','Amână $1m','Odložit $1m','Szundi $1p','Отложи $1м','Odgodi $1m','Snooze $1m','Slumre $1m','Torkku $1m','Suanlios $1n','נודניק $1ד׳','چرت $1د','اسنوز $1م','貪睡 $1分鐘','স্নুজ $1মি','Tunda $1m','Báo lại $1p','เลื่อนปลุก $1น.','Tunda $1m','Snooze $1m','Ahirisha $1d','አሸልብ $1ደ','Jinkirta $1m','Hlehlisa $1m'];
return (tmpl[idx]||'Snooze $1m').replace('$1',m[1]);
}
m=core.match(/^Day Score\s+(\d+)\/100$/i);
if(m){
const tmpl=['Puntuación del día $1/100','Score du jour $1/100','Tageswert $1/100','Pontuação do dia $1/100','Punteggio giorno $1/100','Dagscore $1/100','Wynik dnia $1/100','Dagspoäng $1/100','Gün Puanı $1/100','نقاط اليوم $1/100','दिन का स्कोर $1/100','今日のスコア $1/100','今日评分 $1/100','오늘의 점수 $1/100','Βαθμολογία Ημέρας $1/100','Оценка дня $1/100','Оцінка дня $1/100','Scorul zilei $1/100','Skóre dne $1/100','Napi pontszám $1/100','Дневен резултат $1/100','Ocjena dana $1/100','Dagsscore $1/100','Dagsscore $1/100','Päivän pisteet $1/100','Scór an Lae $1/100','ציון היום $1/100','امتیاز روز $1/100','دن کا اسکور $1/100','今日評分 $1/100','দিনের স্কোর $1/100','Skor Hari $1/100','Điểm ngày $1/100','คะแนนวันนี้ $1/100','Skor Hari $1/100','Iskor ng Araw $1/100','Alama ya Siku $1/100','የቀን ነጥብ $1/100','Makin Yau $1/100','Amaphuzu Osuku $1/100'];
return (tmpl[idx]||'Day Score $1/100').replace('$1',m[1]);
}
m=core.match(/^Cognitive Load\s+(\d+)%$/i);
if(m){
const tmpl=['Carga cognitiva $1%','Charge cognitive $1%','Kognitive Last $1%','Carga cognitiva $1%','Carico cognitivo $1%','Cognitieve belasting $1%','Obciążenie poznawcze $1%','Kognitiv belastning $1%','Bilişsel Yük %$1','الحمل الذهني $1%','संज्ञानात्मक भार $1%','認知負荷 $1%','认知负荷 $1%','인지 부하 $1%','Γνωστικό Φορτίο $1%','Когнитивная нагрузка $1%','Когнітивне навантаження $1%','Sarcină cognitivă $1%','Kognitivní zátěž $1%','Kognitív terhelés $1%','Когнитивно натоварване $1%','Kognitivno opterećenje $1%','Kognitiv belastning $1%','Kognitiv belastning $1%','Kognitiivinen kuorma $1%','Ualach Cognaíoch $1%','עומס קוגניטיבי $1%','بار شناختی $1%','ذہنی بوجھ $1%','認知負荷 $1%','মানসিক চাপ $1%','Beban Kognitif $1%','Tải nhận thức $1%','ภาระทางความคิด $1%','Beban Kognitif $1%','Pasan sa Isip $1%','Mzigo wa Akili $1%','የአእምሮ ጫና $1%','Nauyin Hankali $1%','Umthwalo Wengqondo $1%'];
return (tmpl[idx]||'Cognitive Load $1%').replace('$1',m[1]);
}
m=core.match(/^(Focus Wave|Rest Window)\s*·\s*(\d+)m$/i);
if(m){
const isRest=/Rest/i.test(m[1]);
const w=isRest
?['Pausa de descanso','Fenêtre de repos','Ruhefenster','Pausa de descanso','Finestra di riposo','Rustvenster','Okno odpoczynku','Vilofönster','Dinlenme Aralığı','فترة راحة','विश्राम अवधि','休息ウィンドウ','休息窗口','휴식 구간','Παράθυρο Ξεκούρασης','Окно отдыха','Вікно відпочинку','Fereastră de odihnă','Okno odpočinku','Pihenő ablak','Прозорец за почивка','Prozor odmora','Hvilevindue','Hvilevindu','Lepoikkuna','Fuinneog Sosa','חלון מנוחה','پنجره استراحت','آرام کا وقفہ','休息視窗','বিশ্রাম সময়','Jendela Istirahat','Khung nghỉ ngơi','ช่วงพักผ่อน','Tempoh Rehat','Oras ng Pahinga','Dirisha la Pumziko','የእረፍት ጊዜ','Lokacin Hutu','Iwindi Lokuphumula']
:['Ola de enfoque','Vague de focus','Fokuswelle','Onda de foco','Onda di focus','Focusgolf','Fala skupienia','Fokusvåg','Odak Dalgası','موجة تركيز','फ़ोकस वेव','集中ウェーブ','专注波','집중 웨이브','Κύμα Εστίασης','Волна фокуса','Хвиля фокусу','Undă de focus','Vlna soustředění','Fókusz hullám','Вълна на фокус','Val fokusa','Fokusbolge','Fokusbølge','Keskittymisaalto','Tonn Fócais','גל מיקוד','موج تمرکز','توجہ کی لہر','專注波','মনোযোগ তরঙ্গ','Gelombang Fokus','Sóng tập trung','คลื่นโฟกัส','Gelombang Fokus','Alon ng Pokus','Wimbi la Umakini','የትኩረት ሞገድ','Taguwar Aiki','Igagasi Lokugxila'];
return `${w[idx]||m[1]} · ${m[2]}m`;
}
m=core.match(/^(\d+)\s+acts$/i);
if(m){
const tmpl=['$1 acciones','$1 actions','$1 Aktionen','$1 ações','$1 azioni','$1 acties','$1 działań','$1 åtgärder','$1 işlem','$1 إجراء','$1 क्रियाएँ','$1 操作','$1 次操作','$1 활동','$1 ενέργειες','$1 действий','$1 дій','$1 acțiuni','$1 akcí','$1 művelet','$1 действия','$1 radnji','$1 handlinger','$1 handlinger','$1 toimintoa','$1 gníomh','$1 פעולות','$1 عمل','$1 اعمال','$1 次操作','$1টি কাজ','$1 aksi','$1 thao tác','$1 กิจกรรม','$1 tindakan','$1 kilos','$1 vitendo','$1 ድርጊቶች','$1 ayyuka','$1 izenzo'];
return (tmpl[idx]||'$1 acts').replace('$1',m[1]);
}
m=core.match(/^Flow\s+(\d+)$/i);
if(m){
const f=I18N_LEXICON['Flow']?.[idx]||'Flow';
return `${f} ${m[1]}`;
}
m=core.match(/^Volume\s+(\d+)%$/i);
if(m){
const vLbl=I18N_LEXICON['Volume']?.[idx]||'Volume';
return `${vLbl} ${m[1]}%`;
}
m=core.match(/^(.+?)\s*\((\d+)\)$/);
if(m){
const base=_lookupFastMap(m[1].trim(),langCode);
if(base)return `${base} (${m[2]})`;
}
m=core.match(/^Closes automatically in\s+(\d+)s$/i);
if(m){
const cl=I18N_LITE_LEXICON['Close']?.[idx]||'Close';
return `${cl}: ${m[1]}s`;
}
m=core.match(/^Tap the number\s+(.+)$/i);
if(m){
const tmpl=['Toca el número $1','Appuyez sur le chiffre $1','Tippe auf die Zahl $1','Toque no número $1','Tocca il numero $1','Tik op het nummer $1','Dotknij cyfrę $1','Tryck på siffran $1','$1 sayısına dokun','اضغط على الرقم $1','संख्या $1 पर टैप करें','数字「$1」をタップ','点击数字 $1','숫자 $1 탭하기','Πατήστε τον αριθμό $1','Нажмите цифру $1','Натисніть цифру $1','Atinge numărul $1','Klepněte na číslo $1','Érintsd meg a(z) $1 számot','Докосни числото $1','Dodirni broj $1','Tryk på tallet $1','Trykk på tallet $1','Napauta numeroa $1','Tapáil an uimhir $1','הקש על המספר $1','عدد $1 را لمس کنید','نمبر $1 پر ٹیپ کریں','點擊數字 $1','$1 নম্বরে ট্যাপ করুন','Ketuk angka $1','Chạm vào số $1','แตะหมายเลข $1','Ketik nombor $1','Pindutin ang numerong $1','Gusa nambari $1','ቁጥር $1 ይንኩ','Taɓa lamba $1','Thepha inombolo $1'];
return (tmpl[idx]||'Tap the number $1').replace('$1',m[1]);
}
m=core.match(/^Gentle Help:\s*(.+)$/i);
if(m){
const ghLbl=I18N_HELP_LEXICON['Gentle Help']?.[idx]||'Gentle Help';
const sub=_lookupFastMap(m[1].trim(),langCode)||m[1].trim();
return `${ghLbl}: ${sub}`;
}
m=core.match(/^Learn about\s+(.+)$/i);
if(m){
const ghLbl=I18N_HELP_LEXICON['Gentle Help']?.[idx]||'Gentle Help';
const sub=_lookupFastMap(m[1].trim(),langCode)||m[1].trim();
return `${ghLbl} — ${sub}`;
}
return null;
}
function _translateLocalSync(origStr,langCode){
if(!origStr||_isDefaultEnLang(langCode))return{text:origStr,hit:true};
const memo=_getMemoLangMap(langCode);
const cachedMemo=memo.get(origStr);
if(cachedMemo!==undefined)return{text:cachedMemo,hit:true};
if(langCode==='en-US'){
let out=origStr;
for(const[re,rep]of I18N_US_SPELLING)out=out.replace(re,rep);
memo.set(origStr,out);
return{text:out,hit:true};
}
if(_isUntranslatableToken(origStr)){memo.set(origStr,origStr);return{text:origStr,hit:true};}
const trimmed=origStr.trim();
const exactFull=_lookupFastMap(trimmed,langCode);
if(exactFull!==null){
const lead=origStr.match(/^\s*/)[0],trail=origStr.match(/\s*$/)[0];
const res=lead+exactFull+trail;
memo.set(origStr,res);
return{text:res,hit:true};
}
const{pre,core,post}=_splitEdgeSymbols(origStr);
if(!core||_isUntranslatableToken(core)){memo.set(origStr,origStr);return{text:origStr,hit:true};}
const exactCore=_lookupFastMap(core,langCode);
if(exactCore!==null){
const res=pre+exactCore+post;
memo.set(origStr,res);
return{text:res,hit:true};
}
const pat=_matchDynamicPattern(core,langCode);
if(pat!==null){
const res=pre+pat+post;
memo.set(origStr,res);
return{text:res,hit:true};
}
if(core.includes(' · ')&&core.length<=110){
const segs=core.split(' · ');
const trSegs=segs.map(seg=>_translateLocalSync(seg,langCode));
if(trSegs.every(r=>r.hit)){
const res=pre+trSegs.map(r=>r.text).join(' · ')+post;
memo.set(origStr,res);
return{text:res,hit:true};
}
}
return{text:origStr,hit:false,core,pre,post};
}
function tText(str){
const s=String(str??'');
const lang=getActiveLangCode();
if(!s||_isDefaultEnLang(lang))return s;
const r=_translateLocalSync(s,lang);
if(r.hit)return r.text;
if(r.core)_queueRemoteTranslation(r.core,lang);
return s;
}
function _protectTokensForMt(text){
const tokens=[];
let masked=String(text||'');
const userEsc=[];
if(state?.userName&&state.userName.trim().length>=2)userEsc.push(state.userName.trim());
if(state?.userLocation&&state.userLocation.trim().length>=2)userEsc.push(state.userLocation.trim());
const fixed=['MORNDEL','AES-256-GCM','HMAC-SHA-256','PBKDF2-SHA256','PBKDF2','SHA-256','WCAG','GDPR','FSCS','FCA','HMRC','NHS','BoE','ONS','FTSE 100','WHO/ITU','ISA','SIPP','LISA','APR%','APR','CPI','RPE','E2EE','HTTPS','PNG','PTT','SOS','DND','AM/MW','DAB+','3 Hz','30×','£120,000','£20,000','£4,000','£450,000','⌘K','Alt+E','Aa+','FM','DAB','LW','MW','SW','BPM','kHz','MHz','Hz','dB'];
for(const tok of[...userEsc,...fixed]){
if(!tok||!masked.includes(tok))continue;
const tag=`ZXQ${tokens.length}ZXQ`;
tokens.push([tag,tok]);
masked=masked.split(tok).join(tag);
}
return{masked,tokens};
}
function _restoreTokensFromMt(translated,tokens){
let out=String(translated||'');
for(const[tag,tok]of tokens){
const re=new RegExp(tag.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi');
out=out.replace(re,tok);
}
return out.replace(/<[^>]*>/g,'').trim();
}
function _isValidMtOutput(orig,cand){
if(!cand||typeof cand!=='string')return false;
const c=cand.trim();
if(!c)return false;
if(/MYMEMORY WARNING|QUERY LENGTH LIMIT|PLEASE SELECT|INVALID TARGET|TOO MANY REQUESTS/i.test(c))return false;
if(c.length>Math.max(44,orig.length*4.5))return false;
return true;
}
async function _fetchAccreditedMyMemorySingle(text,targetIso){
const{masked,tokens}=_protectTokensForMt(text);
const url=`https://api.mymemory.translated.net/get?q=${encodeURIComponent(masked)}&langpair=en|${encodeURIComponent(targetIso)}`;
let data=null;
if(isNativeAndroidApp()){
try{const raw=await nativeAndroidFetchText(url,4500);data=JSON.parse(raw);}catch(e){data=null;}
}
if(!data)data=await fetchJsonWithTimeout(url,4200);
const matchScore=Number(data?.responseData?.match||0);
const tr=data?.responseData?.translatedText||'';
if(matchScore>=0.85&&_isValidMtOutput(text,tr)){
const clean=_restoreTokensFromMt(tr,tokens);
if(_isValidMtOutput(text,clean))return clean;
}
return null;
}
async function _fetchNeuralBatch(items,targetIso){
const maskedEntries=items.map(s=>_protectTokensForMt(s));
const joined=maskedEntries.map((e,i)=>`[${i}] ${e.masked}`).join('\n');
const url=`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(targetIso)}&dt=t&q=${encodeURIComponent(joined)}`;
let json=null;
if(isNativeAndroidApp()){
try{const raw=await nativeAndroidFetchText(url,5000);json=JSON.parse(raw);}catch(e){json=null;}
}
if(!json)json=await fetchJsonWithTimeout(url,4800);
if(!Array.isArray(json)||!Array.isArray(json[0]))return{};
const full=json[0].map(seg=>Array.isArray(seg)?String(seg[0]||''):'').join('');
const out={};
const lines=full.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
for(const ln of lines){
const m=ln.match(/^\[\s*(\d+)\s*\]\s*(.+)$/);
if(!m)continue;
const idx=Number(m[1]);
if(idx>=0&&idx<items.length){
const restored=_restoreTokensFromMt(m[2],maskedEntries[idx].tokens);
if(_isValidMtOutput(items[idx],restored))out[items[idx]]=restored;
}
}
if(Object.keys(out).length===0&&items.length===1){
const restored=_restoreTokensFromMt(full.replace(/^\[\s*0\s*\]\s*/,''),maskedEntries[0].tokens);
if(_isValidMtOutput(items[0],restored))out[items[0]]=restored;
}
return out;
}
async function _fetchCustomInstitutionalMt(items,targetIso){
const ep=String(state?.i18nEndpoint||'').trim();
if(!ep||!/^https:\/\//i.test(ep))return{};
const out={};
const settled=await Promise.allSettled(items.map(async src=>{
const res=await secureEgressFetch(ep,{kind:'api',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:src,source:'en',target:targetIso.split('-')[0],format:'text'}),timeoutMs:6500});
if(!res.ok)return null;
const d=await res.json();
const cand=d?.translatedText||d?.translations?.[0]?.text||'';
return _isValidMtOutput(src,cand)?[src,scrubUserText(cand)]:null;
}));
settled.forEach(r=>{if(r.status==='fulfilled'&&r.value)out[r.value[0]]=r.value[1];});
return out;
}
function _commitRemoteTranslations(langCode,mapObj,sourceLabel){
if(!mapObj||!Object.keys(mapObj).length)return 0;
if(!_i18nCache[langCode])_i18nCache[langCode]={};
let n=0;
for(const[k,v]of Object.entries(mapObj)){
if(typeof v==='string'&&v){_i18nCache[langCode][k]=v;_i18nCacheDirty=true;n++;}
}
if(n){
_i18nStats.neuralHits+=n;
if(sourceLabel)_i18nStats.lastSource=sourceLabel;
_invalidateI18nFastMap(langCode);
}
return n;
}
function _queueRemoteTranslation(core,langCode){
if(!core||isAppOffline())return;
const meta=I18N_LANG_META[langCode];
if(!meta||meta.iso==='en')return;
if(_i18nCache[langCode]&&_i18nCache[langCode][core])return;
const key=`${langCode}::${core}`;
if(_i18nInFlight.has(key)||_i18nPendingSet.has(key))return;
_i18nPendingSet.add(key);
if(!_i18nFlushTimer){
_i18nFlushTimer=setTimeout(()=>_flushRemoteTranslationQueue(),16);
}
}
async function _flushRemoteTranslationQueue(){
_i18nFlushTimer=null;
if(_i18nRemoteBusy||!_i18nPendingSet.size||isAppOffline())return;
const activeLang=getActiveLangCode();
const meta=I18N_LANG_META[activeLang];
if(!meta||meta.iso==='en'){_i18nPendingSet.clear();return;}
const batch=[];
for(const key of Array.from(_i18nPendingSet)){
if(!key.startsWith(activeLang+'::')){_i18nPendingSet.delete(key);continue;}
const core=key.slice(activeLang.length+2);
_i18nPendingSet.delete(key);
if(_i18nCache[activeLang]?.[core])continue;
_i18nInFlight.add(key);
batch.push(core);
if(batch.length>=48)break;
}
if(!batch.length)return;
_i18nRemoteBusy=true;
_syncI18nStatusBadge(true);
try{
let remaining=batch.slice();
if(state?.i18nEndpoint){
const instMap=await _fetchCustomInstitutionalMt(remaining,meta.iso).catch(()=>({}));
_commitRemoteTranslations(activeLang,instMap,'Institutional Endpoint');
remaining=remaining.filter(s=>!_i18nCache[activeLang]?.[s]);
}
if(remaining.length){
const nmtMap=await _fetchNeuralBatch(remaining,meta.iso).catch(()=>({}));
_commitRemoteTranslations(activeLang,nmtMap,'Parallel Neural MT + ISO Glossary');
remaining=remaining.filter(s=>!_i18nCache[activeLang]?.[s]);
}
if(remaining.length){
const fb=await Promise.allSettled(remaining.slice(0,6).map(s=>_fetchAccreditedMyMemorySingle(s,meta.iso).then(v=>([s,v]))));
const mmObj={};
fb.forEach(r=>{if(r.status==='fulfilled'&&r.value&&r.value[1])mmObj[r.value[0]]=r.value[1];});
_commitRemoteTranslations(activeLang,mmObj,'ISO-17100 TM + Neural MT');
}
_persistI18nCache();
if(getActiveLangCode()===activeLang)translateDomSubtree(document.body);
}finally{
for(const core of batch)_i18nInFlight.delete(`${activeLang}::${core}`);
_i18nRemoteBusy=false;
_syncI18nStatusBadge(false);
if(_i18nPendingSet.size&&!isAppOffline()){
_i18nFlushTimer=setTimeout(()=>_flushRemoteTranslationQueue(),24);
}
}
}
function _isNodeExemptFromI18n(el){
if(!el)return true;
let cur=el.nodeType===3?el.parentElement:el;
while(cur&&cur!==document.documentElement){
const tag=cur.tagName;
if(tag&&_I18N_SKIP_TAGS.has(tag))return true;
if(cur.hasAttribute&&(cur.hasAttribute('data-no-i18n')||cur.hasAttribute('data-user-content')))return true;
cur=cur.parentElement;
}
return false;
}
function _applyTextNodeTranslation(node,langCode,missBag=null){
if(!node||node.nodeType!==3)return;
if(_isNodeExemptFromI18n(node))return;
let orig=_i18nTextOrig.get(node);
if(orig===undefined){
orig=node.nodeValue||'';
if(!orig.trim())return;
_i18nTextOrig.set(node,orig);
}
if(_isDefaultEnLang(langCode)){
if(node.nodeValue!==orig)node.nodeValue=orig;
return;
}
const res=_translateLocalSync(orig,langCode);
if(res.hit){
if(node.nodeValue!==res.text)node.nodeValue=res.text;
}else if(res.core){
if(missBag)missBag.add(res.core);
else _queueRemoteTranslation(res.core,langCode);
}
}
function _applyElementAttrsTranslation(el,langCode,missBag=null){
if(!el||el.nodeType!==1||_isNodeExemptFromI18n(el))return;
const ATTRS=['placeholder','title','aria-label'];
let origMap=_i18nAttrOrig.get(el);
for(const attr of ATTRS){
if(!el.hasAttribute(attr))continue;
if(!origMap){origMap={};_i18nAttrOrig.set(el,origMap);}
if(origMap[attr]===undefined)origMap[attr]=el.getAttribute(attr)||'';
const orig=origMap[attr];
if(!orig)continue;
if(_isDefaultEnLang(langCode)){
if(el.getAttribute(attr)!==orig)el.setAttribute(attr,orig);
continue;
}
const res=_translateLocalSync(orig,langCode);
if(res.hit){
if(el.getAttribute(attr)!==res.text)el.setAttribute(attr,res.text);
}else if(res.core){
if(missBag)missBag.add(res.core);
else _queueRemoteTranslation(res.core,langCode);
}
}
}
function translateDomSubtree(rootEl,missBag=null){
const root=rootEl||document.body;
if(!root||_i18nApplying)return;
const langCode=getActiveLangCode();
_i18nApplying=true;
try{
if(root.nodeType===1)_applyElementAttrsTranslation(root,langCode,missBag);
const tw=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
acceptNode(nd){
if(nd.nodeType===1){
if(_I18N_SKIP_TAGS.has(nd.tagName))return NodeFilter.FILTER_REJECT;
if(nd.hasAttribute&&(nd.hasAttribute('data-no-i18n')||nd.hasAttribute('data-user-content')))return NodeFilter.FILTER_REJECT;
}
return NodeFilter.FILTER_ACCEPT;
}
});
let cur=tw.nextNode();
while(cur){
if(cur.nodeType===3)_applyTextNodeTranslation(cur,langCode,missBag);
else if(cur.nodeType===1)_applyElementAttrsTranslation(cur,langCode,missBag);
cur=tw.nextNode();
}
}finally{
_i18nApplying=false;
}
}