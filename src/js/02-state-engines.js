function saveState(broadcast=true){
if(typeof _captureV22UndoPoint==='function')_captureV22UndoPoint();
bumpStateEpoch();
if(typeof _scheduleNeuralRootReconcile==='function')_scheduleNeuralRootReconcile();
if(_atRestLockedPending)return;
try{
const now=Date.now();
state._saveSeq=(Number(state._saveSeq)||0)+1;
state._savedAt=now;
_stateDirtySinceFlush=true;
ensureSovereignDeviceState();
captureLiveWorkspaceSnapshot();
if(isAtRestEncryptionEnabled()){
if(!_atRestAesKey)return;
if(!_saveIdleScheduled){
_saveIdleScheduled=true;
setTimeout(()=>{
_saveIdleScheduled=false;
sealSovereignDeviceConfig().catch(()=>{});
_persistEncryptedAtRestNow(state).then(ok=>{
if(ok&&broadcast&&syncChannel)syncChannel.postMessage({type:'state_sync',sender:_mdTabInstanceId,deviceId:_SOV_ANCHOR.deviceId,saveSeq:state._saveSeq,ts:now});
}).catch(()=>{});
},80);
}
return;
}
_scheduleZeroLagFullPersist(false);MD_DATA_WORKER.scheduleMirror('save');if(typeof scheduleAndroidWidgetSnapshot==='function')scheduleAndroidWidgetSnapshot();
if(!_saveIdleScheduled){
_saveIdleScheduled=true;
setTimeout(()=>{
_saveIdleScheduled=false;
if(broadcast&&syncChannel)syncChannel.postMessage({type:'state_sync',sender:_mdTabInstanceId,deviceId:_SOV_ANCHOR.deviceId,saveSeq:state._saveSeq,ts:Date.now()});
},50);
}
}catch(e){}
}
function flushStateSyncNow(){
if(_atRestLockedPending)return;
try{
_flushLiveFieldsMicroJournal();
ensureSovereignDeviceState();
captureLiveWorkspaceSnapshot();
state._savedAt=Date.now();
state._saveSeq=(Number(state._saveSeq)||0)+1;
if(isAtRestEncryptionEnabled()){
if(_atRestAesKey){_encFlushInFlight=_persistEncryptedAtRestNow(state).catch(()=>{});}
return;
}
idbPutAsync(STORAGE_KEY,{ts:state._savedAt,saveSeq:state._saveSeq,deviceId:_SOV_ANCHOR.deviceId,data:state});
idbPutAsync(getSovereignDeviceKey(),{ts:state._savedAt,saveSeq:state._saveSeq,deviceId:_SOV_ANCHOR.deviceId,data:state});
_writeLocalStorageMirrors(state);
syncAllPersistentMirrors(state,'',true);
}catch(e){}
}
const _mdTabInstanceId='tab_'+Math.random().toString(36).slice(2,9);
if(syncChannel){syncChannel.onmessage=ev=>{const d=ev.data;if(!d||d.sender===_mdTabInstanceId)return;if(d.type==='state_sync'){if(d.deviceId&&d.deviceId!==_SOV_ANCHOR.deviceId)return;if(isAtRestEncryptionEnabled()||_atRestLockedPending)return;if(d.saveSeq&&Number(d.saveSeq)<=(Number(state._saveSeq)||0))return;state=loadState();applyPrefs();restoreLiveWorkspaceSnapshot(false);renderAll();}else if(d.type==='walkie_ptt'&&d.packet){handleIncomingWalkieBroadcast(d.packet);}else if(d.type==='pulse_post'&&d.entry){handleIncomingPulseBroadcast(d.entry);}else if(d.type==='pulse_gesture'&&d.pulseId){handleIncomingPulseGesture(d);}else if(d.type==='pulse_relief_echo'&&d.echo){handleIncomingReliefEcho(d.echo);}else if(d.type==='comp_score'&&d.entry){if(typeof handleIncomingCompBroadcast==='function')handleIncomingCompBroadcast(d.entry);}else if(d.type==='pact_sync'){pullHabitPactsMesh(true);if(state.activeTab==='today')renderWorkspace();}};}
window.addEventListener('pagehide',()=>flushStateSyncNow());
window.addEventListener('beforeunload',()=>flushStateSyncNow());
document.addEventListener('freeze',()=>flushStateSyncNow());
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(typeof pausePongIfPlaying==='function')pausePongIfPlaying();flushStateSyncNow();}});
let _scrollSaveTimer=null;
window.addEventListener('scroll',()=>{if(_scrollSaveTimer)clearTimeout(_scrollSaveTimer);_scrollSaveTimer=setTimeout(()=>{_captureActiveScrollPosition();_stateDirtySinceFlush=true;},240);},{passive:true});
MD_SCHEDULER.register('dirty_flush',12000,()=>{if(_stateDirtySinceFlush&&!_atRestLockedPending)flushStateSyncNow();},{runWhenHidden:true});
function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function getCurrencyRate(code){return WE_CURRENCIES[String(code||'GBP').toUpperCase()]?.ratePerGbp||1;}
function convertCurrency(amount,fromCcy='GBP',toCcy=null){const val=Number(amount)||0,src=String(fromCcy||'GBP').toUpperCase(),dst=String(toCcy||state?.displayCurrency||'GBP').toUpperCase();if(src===dst)return val;return(val/getCurrencyRate(src))*getCurrencyRate(dst);}
function fmtNative(amount,ccy='GBP',decOverride=null,showSign=false){const code=String(ccy||'GBP').toUpperCase(),meta=WE_CURRENCIES[code]||WE_CURRENCIES.GBP,n=Number(amount)||0;const dec=decOverride===null?meta.decimals:decOverride;return(n<0?'-':(showSign&&n>0?'+':''))+meta.symbol+MD_INTL_CACHE.fmtNum(Math.abs(n),dec);}
function money(gbpVal,dec=0,showSign=false){const disp=state?.displayCurrency||'GBP',meta=WE_CURRENCIES[disp]||WE_CURRENCIES.GBP;return fmtNative(convertCurrency(Number(gbpVal)||0,'GBP',disp),disp,meta.decimals===0?0:dec,showSign);}
function moneyHtml(gbpVal,dec=0,showSign=false){return `<span class="mono ${state.privacyBlur?'blur-num':''}" role="button" tabindex="0" aria-label="Toggle privacy blur" data-action="d47" title="Click to toggle privacy blur">${money(gbpVal,dec,showSign)}</span>`;}
function penceMoney(gbpPence,showSign=false){return money((Math.round(Number(gbpPence)||0))/100,2,showSign);}
function showToast(msg,undoFn,opts){const el=document.getElementById('toastEl');const outMsg=(opts&&opts.raw)?String(msg??''):(typeof tText==='function'?tText(msg):String(msg??''));document.getElementById('toastMsg').textContent=outMsg;lastUndoFn=typeof undoFn==='function'?undoFn:null;document.getElementById('toastUndoBtn').style.display=lastUndoFn?'inline-flex':'none';el.classList.add('show');if(toastTimer)clearTimeout(toastTimer);toastTimer=setTimeout(()=>{if(!toastHovered){el.classList.remove('show');lastUndoFn=null;}},computeToastMs(!!lastUndoFn));}
function runToastUndo(){if(lastUndoFn){const f=lastUndoFn;lastUndoFn=null;document.getElementById('toastEl').classList.remove('show');f();}}
let actx=null,preampNode=null,dcBlockFilter=null,boostGainNode=null,subShelf=null,presenceFilter=null,clarityShelf=null,airShelf=null,eq10Nodes=[],hpFilter=null,lpFilter=null,agcComp=null,softClipper=null,masterLimiter=null,brickwallLimiter=null,msMidGain=null,msSideGain=null,pannerNode=null,masterGain=null,analyser=null,localMediaSrc=null,radioCorsMediaSrc=null,backingGainNode=null;
function makeSoftClipCurve(drive=1.0){const n=2048,curve=new Float32Array(n),knee=0.84,rem=1-knee,k=Math.max(0.8,drive);for(let i=0;i<n;i++){const x=(i*2)/(n-1)-1,ax=Math.abs(x);if(ax<=knee){curve[i]=x;}else{const over=(ax-knee)/rem;curve[i]=Math.sign(x)*(knee+rem*Math.tanh(over*k));}}return curve;}
function _readAudioMasterVol(){const raw=state?.audio?.masterVol;const v=(raw===undefined||raw===null||raw==='')?0.72:Number(raw);return Number.isFinite(v)?Math.max(0,Math.min(1,v)):0.72;}
function _computeEffectiveAudioGainMult(){const a=state?.audio||{};const prof=AUDIO_OUTPUT_PROFILES[a.output?.kind]||AUDIO_OUTPUT_PROFILES.speaker;const wbDb=Math.max(0,Math.min(6,Number(a.widebandDb)||0));const preDb=Math.max(-12,Math.min(18,Number(a.preampDb)||0))+wbDb+(prof.gainCapDb||0);const rawBoost=(a.ampBoostPct===undefined||a.ampBoostPct===null||a.ampBoostPct==='')?100:Number(a.ampBoostPct);const boostMult=Math.max(0.5,Math.min(4.0,(Number.isFinite(rawBoost)?rawBoost:100)/100));return{preDb,wbDb,boostMult,totalMult:Math.pow(10,preDb/20)*boostMult};}
function syncAudioDspChain(){const vol=_readAudioMasterVol();const gInfo=_computeEffectiveAudioGainMult();const _bm=(typeof getJamBackingEffectiveGain==='function')?getJamBackingEffectiveGain():1;const directEl=document.getElementById('radioAudioDirectEl');if(directEl)directEl.volume=vol<=0.001?0:Math.max(0,Math.min(1,vol*Math.min(2.5,gInfo.totalMult)*_bm));const rCorsEl=document.getElementById('radioAudioEl');if(rCorsEl){rCorsEl.volume=radioCorsMediaSrc?1:(vol<=0.001?0:Math.max(0,Math.min(1,vol*Math.min(2.5,gInfo.totalMult)*_bm)));}const lCorsEl=document.getElementById('localAudioEl');if(lCorsEl){lCorsEl.volume=localMediaSrc?1:(vol<=0.001?0:Math.max(0,Math.min(1,vol*Math.min(2.5,gInfo.totalMult)*_bm)));}if(actx&&backingGainNode){backingGainNode.gain.setTargetAtTime(_bm,actx.currentTime,0.02);}if(!actx||!preampNode)return;const a=state.audio,now=actx.currentTime;preampNode.gain.setTargetAtTime(Math.pow(10,gInfo.preDb/20),now,0.03);boostGainNode.gain.setTargetAtTime(gInfo.boostMult,now,0.03);const loudSub=a.loudness?3.2:0,loudAir=a.loudness?2.4:0;subShelf.gain.setTargetAtTime(Math.max(-12,Math.min(12,(Number(a.subGain)||0)+loudSub)),now,0.03);if(presenceFilter)presenceFilter.gain.setTargetAtTime(Math.max(-6,Math.min(9,Number(a.presenceDb)||0)),now,0.03);if(clarityShelf){const cDb=((Math.max(0,Math.min(100,Number(a.clarityPct)||0))/100)*4.5);clarityShelf.gain.setTargetAtTime(cDb,now,0.03);}airShelf.gain.setTargetAtTime(Math.max(-12,Math.min(12,(Number(a.airGain)||0)+loudAir)),now,0.03);const eq10=Array.isArray(a.eq10)&&a.eq10.length===10?a.eq10:[0,0,0,0,0,0,0,0,0,0];eq10Nodes.forEach((f,i)=>f.gain.setTargetAtTime(Math.max(-12,Math.min(12,Number(eq10[i])||0)),now,0.03));const nyquist=Math.max(20000,(actx.sampleRate||48000)*0.495);const bw=BANDWIDTH_PROFILES[a.bandwidth]||BANDWIDTH_PROFILES.ultrawide;hpFilter.frequency.setTargetAtTime(bw.hp,now,0.03);lpFilter.frequency.setTargetAtTime(a.bandwidth==='ultrawide'?nyquist:Math.min(nyquist,bw.lp),now,0.03);if(agcComp){const agcOn=a.agcEnabled!==false;const sens=ensureReceptionPrefs().sensitivity;const dxBoost=(sens==='ultra_wide'||sens==='dx_high');agcComp.threshold.setTargetAtTime(agcOn?(dxBoost?-18:-14):-0.5,now,0.04);agcComp.ratio.setTargetAtTime(agcOn?(dxBoost?2.6:2.0):1.0,now,0.04);}if(masterLimiter){masterLimiter.threshold.setTargetAtTime(a.limiter?-2.0:-0.2,now,0.03);masterLimiter.knee.setTargetAtTime(a.limiter?4:0,now,0.03);masterLimiter.ratio.setTargetAtTime(a.limiter?4:1,now,0.03);}if(brickwallLimiter){brickwallLimiter.threshold.setTargetAtTime(-0.3,now,0.02);brickwallLimiter.ratio.setTargetAtTime(20,now,0.02);}if(msMidGain&&msSideGain){const w=Math.max(0.5,Math.min(1.6,(Number(a.stereoWidth)||100)/100));msMidGain.gain.setTargetAtTime(1.0,now,0.03);msSideGain.gain.setTargetAtTime(w,now,0.03);}if(pannerNode)pannerNode.pan.setTargetAtTime(Math.max(-1,Math.min(1,(Number(a.balance)||0)/100)),now,0.03);if(masterGain)masterGain.gain.setTargetAtTime(MD_AUDIO_ENGINE.isActive()?1:(vol<=0.001?0:vol),now,0.02);MD_AUDIO_ENGINE.syncWorklet(actx);}
function ensureAudio(){if(!actx){const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return null;try{actx=new Ctx({latencyHint:'playback'});}catch(e){actx=new Ctx();}
preampNode=actx.createGain();dcBlockFilter=actx.createBiquadFilter();dcBlockFilter.type='highpass';dcBlockFilter.frequency.value=18;dcBlockFilter.Q.value=0.707;boostGainNode=actx.createGain();subShelf=actx.createBiquadFilter();subShelf.type='lowshelf';subShelf.frequency.value=32;presenceFilter=actx.createBiquadFilter();presenceFilter.type='peaking';presenceFilter.frequency.value=3600;presenceFilter.Q.value=1.05;clarityShelf=actx.createBiquadFilter();clarityShelf.type='highshelf';clarityShelf.frequency.value=10000;airShelf=actx.createBiquadFilter();airShelf.type='highshelf';airShelf.frequency.value=14000;eq10Nodes=EQ10_FREQS.map((freq,idx)=>{const f=actx.createBiquadFilter();f.type=idx===0?'lowshelf':(idx===EQ10_FREQS.length-1?'highshelf':'peaking');f.frequency.value=freq;if(f.type==='peaking')f.Q.value=1.4;return f;});hpFilter=actx.createBiquadFilter();hpFilter.type='highpass';hpFilter.frequency.value=10;hpFilter.Q.value=0.707;lpFilter=actx.createBiquadFilter();lpFilter.type='lowpass';lpFilter.frequency.value=Math.max(22000,(actx.sampleRate||48000)*0.495);lpFilter.Q.value=0.707;agcComp=actx.createDynamicsCompressor();agcComp.threshold.value=-14;agcComp.knee.value=12;agcComp.ratio.value=2.0;agcComp.attack.value=0.015;agcComp.release.value=0.22;softClipper=actx.createWaveShaper();softClipper.curve=makeSoftClipCurve(1.15);softClipper.oversample='4x';masterLimiter=actx.createDynamicsCompressor();masterLimiter.threshold.value=-2.0;masterLimiter.knee.value=4;masterLimiter.ratio.value=4;masterLimiter.attack.value=0.003;masterLimiter.release.value=0.11;brickwallLimiter=actx.createDynamicsCompressor();brickwallLimiter.threshold.value=-0.3;brickwallLimiter.knee.value=0;brickwallLimiter.ratio.value=20;brickwallLimiter.attack.value=0.001;brickwallLimiter.release.value=0.055;pannerNode=typeof actx.createStereoPanner==='function'?actx.createStereoPanner():null;masterGain=actx.createGain();analyser=actx.createAnalyser();analyser.fftSize=4096;analyser.smoothingTimeConstant=0.60;let node=preampNode;node.connect(dcBlockFilter);node=dcBlockFilter;node.connect(subShelf);node=subShelf;for(const eq of eq10Nodes){node.connect(eq);node=eq;}
node.connect(presenceFilter);node=presenceFilter;node.connect(clarityShelf);node=clarityShelf;node.connect(airShelf);node=airShelf;node.connect(hpFilter);node=hpFilter;node.connect(lpFilter);node=lpFilter;node.connect(agcComp);node=agcComp;node.connect(boostGainNode);node=boostGainNode;node.connect(softClipper);node=softClipper;node.connect(masterLimiter);node=masterLimiter;node.connect(brickwallLimiter);node=brickwallLimiter;
try{const sp=actx.createChannelSplitter(2),mg=actx.createChannelMerger(2),lM=actx.createGain(),rM=actx.createGain(),lS=actx.createGain(),rS=actx.createGain(),mOutL=actx.createGain(),mOutR=actx.createGain(),sOutL=actx.createGain(),sOutR=actx.createGain();msMidGain=actx.createGain();msSideGain=actx.createGain();lM.gain.value=0.5;rM.gain.value=0.5;lS.gain.value=0.5;rS.gain.value=-0.5;mOutL.gain.value=1;mOutR.gain.value=1;sOutL.gain.value=1;sOutR.gain.value=-1;node.connect(sp);sp.connect(lM,0);sp.connect(rM,1);lM.connect(msMidGain);rM.connect(msMidGain);sp.connect(lS,0);sp.connect(rS,1);lS.connect(msSideGain);rS.connect(msSideGain);msMidGain.connect(mOutL);msMidGain.connect(mOutR);msSideGain.connect(sOutL);msSideGain.connect(sOutR);mOutL.connect(mg,0,0);sOutL.connect(mg,0,0);mOutR.connect(mg,0,1);sOutR.connect(mg,0,1);node=mg;}catch(e){msMidGain=null;msSideGain=null;}
if(pannerNode){node.connect(pannerNode);node=pannerNode;}
node.connect(masterGain);masterGain.connect(analyser);analyser.connect(actx.destination);MD_AUDIO_ENGINE.attachWorklet(actx,masterGain,analyser);backingGainNode=actx.createGain();backingGainNode.gain.value=1;backingGainNode.connect(preampNode);
const lEl=document.getElementById('localAudioEl');if(lEl&&!localMediaSrc){try{lEl.volume=1;lEl.muted=false;localMediaSrc=actx.createMediaElementSource(lEl);localMediaSrc.connect(backingGainNode);}catch(e){}}
const rEl=document.getElementById('radioAudioEl');if(rEl&&!radioCorsMediaSrc){try{rEl.volume=1;rEl.muted=false;radioCorsMediaSrc=actx.createMediaElementSource(rEl);radioCorsMediaSrc.connect(backingGainNode);}catch(e){}}
syncAudioDspChain();if(typeof actx.setSinkId==='function')actx.setSinkId('default').catch(()=>{});autoRouteAudioInBackground().catch(()=>{});}
if(actx.state==='suspended')actx.resume().catch(()=>{});return actx;}
const HAPTIC_SIGNATURES={tap:[4],nav:[6],expand:[5,18,7],clear:[6],done:[8,24,14],focus:[10,30,10],alert:[22,36,22],breathe:[14,55,18],resonance:[10,42,14],echo:[12,48,18,95,12],milestone:[10,20,10,20,18],warn:[16,28,12]};function tactileTick(kind='tap'){if(isQuietNightActiveHere())return;if(state.haptics){const br=getAndroidBridge();if(br&&typeof br.performHaptic==='function'){try{br.performHaptic(String(kind));}catch(e){}}else if(navigator.vibrate){try{navigator.vibrate(HAPTIC_SIGNATURES[kind]||HAPTIC_SIGNATURES.tap);}catch(e){}}}
if(!state.uiFoley||!actx||actx.state!=='running')return;try{const now=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();o.type='sine';const f0=kind==='milestone'?740:(kind==='done'?660:(kind==='focus'?480:(kind==='breathe'?360:(kind==='alert'||kind==='warn'?580:(kind==='nav'?420:520)))));const f1=kind==='milestone'?988:(kind==='done'?880:(kind==='focus'?540:(kind==='breathe'?432:(kind==='alert'||kind==='warn'?440:280))));const dur=(kind==='done'||kind==='milestone'||kind==='breathe')?0.036:0.020;o.frequency.setValueAtTime(f0,now);o.frequency.exponentialRampToValueAtTime(f1,now+dur*0.75);g.gain.setValueAtTime(0.0001,now);g.gain.linearRampToValueAtTime(kind==='done'||kind==='milestone'?0.030:0.017,now+0.003);g.gain.exponentialRampToValueAtTime(0.0001,now+dur);o.connect(g);g.connect(actx.destination);o.start(now);o.stop(now+dur+0.006);}catch(e){}}
function playChime(){if(isQuietNightActiveHere())return;const ctx=ensureAudio();if(!ctx)return;const now=ctx.currentTime;[432,648].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0.0001,now+i*0.08);g.gain.exponentialRampToValueAtTime(0.075,now+i*0.08+0.03);g.gain.exponentialRampToValueAtTime(0.0001,now+i*0.08+0.88);o.connect(g);g.connect(masterLimiter||ctx.destination);o.start(now+i*0.08);o.stop(now+i*0.08+0.92);});}
function isAppOffline(){return!!state.offlineMode||!navigator.onLine;}
function syncNetToggleUi(){const btn=document.getElementById('netToggleBtn'),lbl=document.getElementById('netToggleLabel'),dot=document.getElementById('netLightDot');if(!btn||!lbl)return;const off=isAppOffline();btn.classList.toggle('offline',off);btn.classList.toggle('online',!off);const rawLbl=state.offlineMode?'Offline':(!navigator.onLine?'Offline':(_liveSyncMeta.fxLive?'Live':'Online'));_setStableText(lbl,rawLbl,true);if(dot){_setStableClass(dot,'sig-light '+(off?'idle':(_liveSyncMeta.dueReleasesCount>0?'alert':'live')));}}
function toggleOfflineAirGap(){tactileTick('nav');state.offlineMode=!state.offlineMode;if(state.offlineMode){disconnectMorndelRelayStream();const r1=document.getElementById('radioAudioEl'),r2=document.getElementById('radioAudioDirectEl');const wasRadioActive=radioPlaying||(r1&&!r1.paused)||(r2&&!r2.paused);_streamAttemptToken++;destroyActiveHls();if(r1)r1.pause();if(r2)r2.pause();if(wasRadioActive){handleNoRadioSignal('Offline Mode — no live signal');}else{stopRfStatic();radioNoSignal=false;showToast('🔒 Offline Mode ON — staying completely on-device');}}else{connectMorndelRelayStream();showToast(navigator.onLine?'🟢 Online Mode ON — live radio & sync enabled':'Online selected (waiting for signal)');}
saveState();runSecurityPerimeterScan(false);syncNowPlayingLite();if(state.activeTab==='audio'||state.activeTab==='money')renderWorkspace();}
window.addEventListener('online',()=>{syncNetToggleUi();if(!state.offlineMode)showToast('🟢 Connection restored');});window.addEventListener('offline',()=>{syncNetToggleUi();const r1=document.getElementById('radioAudioEl'),r2=document.getElementById('radioAudioDirectEl');if(radioPlaying||(r1&&!r1.paused)||(r2&&!r2.paused)){if(r1)r1.pause();if(r2)r2.pause();destroyActiveHls();handleNoRadioSignal('Signal lost — offline');}else{showToast('🔒 Offline — local mode active');}});function applyModePreset(presetId){tactileTick('nav');state.modePreset=presetId;if(presetId==='balanced'){state.mood='steady';state.driveMode=false;state.warmVeil=false;state.stillness=false;state.neuroBreathe=false;state.neuroTunnel=false;state.wmCount=4;}else if(presetId==='focus'){state.mood='high';state.driveMode=false;state.stillness=true;state.neuroTunnel=true;state.wmCount=3;if(!timerRunning)toggleTimerRun();tactileTick('focus');}else if(presetId==='gentle'){state.mood='gentle';state.driveMode=false;state.warmVeil=true;state.stillness=true;state.neuroBreathe=true;state.neuroTunnel=false;state.wmCount=2;tactileTick('breathe');}else if(presetId==='driving'){state.driveMode=true;state.stillness=true;state.neuroBreathe=true;if((state.audio?.mix?.binaural||0)>0)setMixVal('binaural',0);if((state.audio?.mix?.drone432||0)>0)setMixVal('drone432',0);}
applyPrefs();saveState();renderAll();logCartoActivity(`Mode → ${presetId}`);showToast(`Applied ${MODE_PRESETS.find(p=>p.id===presetId)?.label||presetId} Mode`);}
function togglePrivacyBlur(){tactileTick('tap');state.privacyBlur=!state.privacyBlur;syncNativeAndroidPrivacy(!!state.privacyBlur||!!(state.sovereignDevice?.configLocked&&state.sovereignDevice?.passHash));saveState();renderWorkspace();}
async function setDisplayCurrency(code){const c=String(code||'GBP').toUpperCase();if(!WE_CURRENCIES[c])return;if(state?.sovereignDevice?.configLocked&&state.sovereignDevice.passHash){if(!(await guardDeviceConfigChange('change display currency')))return;}tactileTick('tap');state.displayCurrency=c;state.currency=WE_CURRENCIES[c].symbol;saveState();renderAll();showToast(`Currency: ${c} (${WE_CURRENCIES[c].name})`);}
let audioOutDevices=[],radioPlaying=false,radioNoSignal=false,localPlayingIntent=false,synthPadLive=false,synthPadLabel='',synthPadTimer=null,activeMirrorIdx=0,localTracks=[],activeLocalIdx=-1;let rfStaticNodes=null;function startRfStatic(){stopRfStatic();const ctx=ensureAudio();if(!ctx||!preampNode)return;try{const len=ctx.sampleRate*3;const buf=ctx.createBuffer(1,len,ctx.sampleRate);const d=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){const white=Math.random()*2-1;last=(last+0.14*white)/1.14;const crackle=Math.random()<0.0012?(Math.random()*2-1)*0.65:0;d[i]=Math.max(-1,Math.min(1,white*0.42+last*0.52+crackle));}
const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1850;bp.Q.value=0.55;const g=ctx.createGain();g.gain.setValueAtTime(0.0001,ctx.currentTime);g.gain.linearRampToValueAtTime(0.11,ctx.currentTime+0.12);src.connect(bp);bp.connect(g);g.connect(preampNode);src.start();rfStaticNodes={src,bp,gain:g};}catch(e){}}
function stopRfStatic(){if(!rfStaticNodes)return;const entry=rfStaticNodes;rfStaticNodes=null;try{if(actx&&entry.gain){entry.gain.gain.cancelScheduledValues(actx.currentTime);entry.gain.gain.setTargetAtTime(0.0001,actx.currentTime,0.03);}
setTimeout(()=>{try{entry.src.stop();entry.src.disconnect();}catch(e){}
try{entry.bp.disconnect();entry.gain.disconnect();}catch(e){}},90);}catch(e){}}
function handleNoRadioSignal(reason='No signal received'){radioPlaying=false;radioNoSignal=true;stopRfStatic();showToast(`📻 ${reason}`);syncNowPlayingLite();if(state.activeTab==='audio'){if((state.audioSub||'radio')==='radio'){if(!patchRadioPresetUiInPlace())renderWorkspace();}else{patchAudioSearchUiInPlace();}}}
function setNoSignalMode(mode){const m=mode==='static'?'static':'silence';tactileTick('tap');state.audio.noSignalMode=m;saveState();if(radioNoSignal){if(m==='static')startRfStatic();else stopRfStatic();}
syncNowPlayingLite();if(state.activeTab==='audio')renderWorkspace();showToast(m==='static'?'📻 When no signal: Radio Static':'🔇 When no signal: Silence');}
const mixNodes={};let seqPlaying=false,seqIdx=0,seqTimer=null;function getAllStations(){const rec=ensureReceptionPrefs(),seen=new Set(),out=[];for(const s of[...RADIO_STATIONS,...(rec.localFmDiscovered||[]),...(state.audio.customStreams||[])]){if(!s||!s.id||seen.has(s.id))continue;seen.add(s.id);out.push(s);}return out;}
function getActiveStation(){return getAllStations().find(s=>s.id===state.audio.activeStationId)||RADIO_STATIONS[0];}
function getActiveRadioEl(){return document.getElementById(_activeRadioBus==='direct'?'radioAudioDirectEl':'radioAudioEl');}
function isAnyAudioLive(){const r1=document.getElementById('radioAudioEl'),r2=document.getElementById('radioAudioDirectEl'),lEl=document.getElementById('localAudioEl');return radioPlaying||!!_pureHlsState.active||(r1&&!r1.paused)||(r2&&!r2.paused)||!!rfStaticNodes||(activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused)))||seqPlaying||synthPadLive||Object.values(state.audio.mix).some(v=>v>0.01);}
function kindMeta(k){return AUDIO_OUTPUT_PROFILES[k]||AUDIO_OUTPUT_PROFILES.speaker;}
function updateMediaSessionMeta(title,artist,album){if(!('mediaSession'in navigator))return;try{const pngArt=generateMediaArtworkPng(title,album);const artwork=pngArt?[{src:pngArt,sizes:'256x256',type:'image/png'}]:[];navigator.mediaSession.metadata=new MediaMetadata({title:title||'MORNDEL',artist:artist||'MORNDEL Radio',album:album||'MORNDEL Audio',artwork});navigator.mediaSession.playbackState=isAnyAudioLive()?'playing':'paused';navigator.mediaSession.setActionHandler('play',()=>{if(!isAnyAudioLive())npTogglePlay();});navigator.mediaSession.setActionHandler('pause',()=>{if(isAnyAudioLive())stopAllAudio();});navigator.mediaSession.setActionHandler('previoustrack',()=>npPrev());navigator.mediaSession.setActionHandler('nexttrack',()=>npNext());navigator.mediaSession.setActionHandler('stop',()=>stopAllAudio());}catch(e){}}
function updateLiveTrackTimePill(){
const pill=document.getElementById('npLiveTime'),lEl=typeof getActiveLocalEl==='function'?getActiveLocalEl():document.getElementById('localAudioEl');
if(!pill)return;
const isLoc=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
if(!isLoc||!lEl){pill.style.display='none';pill.textContent='';return;}
const cur=_fmtTrackClock(lEl.currentTime||0);
const dur=Number.isFinite(lEl.duration)&&lEl.duration>0?_fmtTrackClock(lEl.duration):scrubUserText(localTracks[activeLocalIdx]?.duration||'');
const txt=dur?`${cur} / ${dur}`:cur;
if(txt){pill.style.display='inline-flex';if(pill.textContent!==txt)pill.textContent=txt;}
else{pill.style.display='none';}
const ltLbl=document.getElementById('liteTrackTimeLbl'),ltRng=document.getElementById('liteTrackSeekRng');
if(ltLbl)ltLbl.textContent=txt||'0:00';
if(typeof syncAvLoungeAndTodayAudioUi==='function')syncAvLoungeAndTodayAudioUi();
if(ltRng&&Number.isFinite(lEl.duration)&&lEl.duration>0){ltRng.value=String(Math.min(100,Math.round((lEl.currentTime/lEl.duration)*100)));}
}
function getActiveAudioOutputSnapshot(){
const st=getActiveStation();
const r1=document.getElementById('radioAudioEl'),r2=document.getElementById('radioAudioDirectEl'),lEl=typeof getActiveLocalEl==='function'?getActiveLocalEl():document.getElementById('localAudioEl');
const isRadStreamAudible=!!_pureHlsState.active||(r1&&!r1.paused)||(r2&&!r2.paused);
const isRadOn=radioPlaying||isRadStreamAudible;
const isLocLive=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
const activeMixLayers=MIX_LAYERS.filter(m=>(state.audio.mix[m.id]||0)>0.01);
const activeMix=activeMixLayers.map(m=>m.name).join(' + ');
const outCfg=(state.audio&&state.audio.output&&typeof state.audio.output==='object')?state.audio.output:{kind:'speaker',label:'Device Speaker'};
const outProf=AUDIO_OUTPUT_PROFILES[outCfg.kind]||AUDIO_OUTPUT_PROFILES.speaker;
const volPct=Math.round(_readAudioMasterVol()*100);
const outIcon=volPct<=0?'🔇':(outProf.icon||'🔊');
const outShort=outProf.short||'Speaker';
const outLabel=outCfg.label||outProf.label||'Device Speaker';
const outText=`${outIcon} ${outShort} · ${volPct}%`;
const live=isAnyAudioLive();
let kind='idle',tag='READY',title=st?(st.name||st.station||'Audio Ready'):'Audio Ready',sub='Tap Play to start audio',shortTitle=title,timeText='';
if(rfStaticNodes){
kind='static';tag='STATIC';title='Radio Static (No Signal)';sub='Switch station or tap Stop';shortTitle='Radio Static';
}else if(isLocLive){
const tr=localTracks[activeLocalIdx];
const lt=resolveLocalTrackNowPlaying(tr);
kind='local';tag=tr?.remote?'SEARCH':'MUSIC';
title=lt.title||(tr?.name||'Local Track');
const cur=lEl?_fmtTrackClock(lEl.currentTime||0):'0:00';
const dur=(lEl&&Number.isFinite(lEl.duration)&&lEl.duration>0)?_fmtTrackClock(lEl.duration):scrubUserText(tr?.duration||'');
timeText=dur?`${cur} / ${dur}`:cur;
sub=[lt.artist,lt.album,timeText].filter(Boolean).join(' · ')||(lt.source||'My Music');
shortTitle=lt.artist?`${title} — ${lt.artist}`:title;
}else if(isRadOn){
const bf=resolveBroadcastFields(st);
const isTuning=radioPlaying&&!isRadStreamAudible&&!localPlayingIntent;
kind='radio';tag=isTuning?'TUNING':'● LIVE';
title=bf.song?(bf.artist?`${bf.song} — ${bf.artist}`:bf.song):(bf.station||'Live Radio');
sub=isTuning?`Tuning ${bf.station||''}…`:([bf.song?bf.station:'',bf.show,bf.frequency,bf.location].filter(Boolean).join(' · ')||(st?.band||'Live Radio'));
shortTitle=title;
}else if(seqPlaying){
const seq=getSeqState(),sc=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const activeTr=(seq.tracks||[]).filter(t=>!t.mute).length;
kind='looper';tag='LOOPER';
title=`${activeTr}-Track Looper · ${seq.bpm||92} BPM`;
sub=`Bank ${seq.bank||'A'} · ${seq.length||16} steps · ${sc.name}`;
shortTitle=title;
}else if(synthPadLive){
const v=SYNTH_VOICES[state.audio.voiceId]||SYNTH_VOICES.rhodes;
kind='synth';tag='SYNTH';
title=synthPadLabel||`${v.name} Synth`;
sub='Live On-Device Synthesizer';
shortTitle=title;
}else if(activeMix){
kind='mix';tag='MIX';
title=activeMix;
sub=`Soundscape Mixer · ${activeMixLayers.length} layer${activeMixLayers.length===1?'':'s'}`;
shortTitle=activeMix;
}else{
const resRec=(typeof getAudioResumeRecord==='function')?getAudioResumeRecord():null;
if(resRec&&resRec.title){
tag='RESUME';
title=resRec.artist?`${resRec.title} — ${resRec.artist}`:resRec.title;
const tsStr=(resRec.kind==='local'&&resRec.timeSec>1)?_fmtTrackClock(resRec.timeSec):'';
sub=[resRec.kind==='local'?'Saved Track':'Last Station',tsStr,'Tap Play to resume'].filter(Boolean).join(' · ');
shortTitle=title;
}
}
return{live,kind,tag,title,sub,shortTitle,timeText,outIcon,outShort,outLabel,outText,volPct};
}
function syncAvLoungeAndTodayAudioUi(){
try{
const snap=getActiveAudioOutputSnapshot();
document.querySelectorAll('[data-av-stage-dot]').forEach(el=>el.classList.toggle('on',snap.live));
document.querySelectorAll('[data-av-stage-tag]').forEach(el=>{if(el.textContent!==snap.tag)el.textContent=snap.tag;});
document.querySelectorAll('[data-av-stage-title]').forEach(el=>{if(el.textContent!==snap.shortTitle)el.textContent=snap.shortTitle;el.title=snap.sub?`${snap.shortTitle} · ${snap.sub}`:snap.shortTitle;});
document.querySelectorAll('[data-av-stage-out]').forEach(el=>{if(el.textContent!==snap.outText)el.textContent=snap.outText;el.title=`Active Audio Output: ${snap.outLabel} (${snap.volPct}%)`;});
document.querySelectorAll('[data-av-stage-play]').forEach(el=>{
const nextLbl=snap.live?'⏸ Pause':'▶ Play';
if(el.textContent!==nextLbl)el.textContent=nextLbl;
});
document.querySelectorAll('[data-av-hub-strip]').forEach(el=>el.classList.toggle('is-live',snap.live));
document.querySelectorAll('[data-av-hub-dot]').forEach(el=>el.classList.toggle('on',snap.live));
document.querySelectorAll('[data-av-hub-tag]').forEach(el=>{
if(el.textContent!==snap.tag)el.textContent=snap.tag;
el.className='badge mono '+(snap.live?'b-accent':'b-muted');
});
document.querySelectorAll('[data-av-hub-title]').forEach(el=>{if(el.textContent!==snap.title)el.textContent=snap.title;el.title=snap.title;});
document.querySelectorAll('[data-av-hub-sub]').forEach(el=>{if(el.textContent!==snap.sub)el.textContent=snap.sub;});
document.querySelectorAll('[data-av-hub-out]').forEach(el=>{if(el.textContent!==snap.outText)el.textContent=snap.outText;el.title=`Current Output: ${snap.outLabel} (${snap.volPct}%)`;});
document.querySelectorAll('[data-av-hub-play]').forEach(el=>{
const nextLbl=snap.live?'⏸ Pause':'▶ Play';
if(el.textContent!==nextLbl)el.textContent=nextLbl;
el.classList.toggle('btn-rose',snap.live);
el.classList.toggle('btn-primary',!snap.live);
});
const lPill=document.getElementById('loungeLiveAudioPill');
if(lPill){
const txt=snap.live?`${snap.tag} · ${snap.shortTitle} · ${snap.outShort}`:`${snap.outIcon} ${snap.shortTitle}`;
if(lPill.textContent!==txt)lPill.textContent=txt;
lPill.className='badge '+(snap.live?'b-accent':'b-muted');
lPill.title=`Now Playing: ${snap.title} | Output: ${snap.outLabel} (${snap.volPct}%)`;
}
document.querySelectorAll('[data-v31-audio-val]').forEach(el=>{
const fallback=el.getAttribute('data-v31-idle')||'AV Lounge';
const nextVal=snap.live?snap.shortTitle:fallback;
if(el.textContent!==nextVal)el.textContent=nextVal;
el.title=snap.live?`${snap.tag}: ${snap.title} (${snap.outLabel})`:fallback;
});
}catch(_){}
}

function getLiveNowPlayingRollText(){
const st=getActiveStation(),r1=document.getElementById('radioAudioEl'),r2=document.getElementById('radioAudioDirectEl'),lEl=document.getElementById('localAudioEl');
const isRadStreamAudible=!!_pureHlsState.active||(r1&&!r1.paused)||(r2&&!r2.paused);
const isRadLive=radioPlaying||isRadStreamAudible;
const isLocLive=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
const activeMix=MIX_LAYERS.filter(m=>(state.audio.mix[m.id]||0)>0.01).map(m=>m.name).join(' + ');
if(rfStaticNodes)return'📻 NO SIGNAL   ·   RADIO STATIC   ·   Switch to Silence or pick another station';
if(isLocLive){return resolveLocalTrackNowPlaying(localTracks[activeLocalIdx]).text;}
if(isRadLive){
const bf=resolveBroadcastFields(st);
const isTuning=radioPlaying&&!isRadStreamAudible&&!localPlayingIntent;
return buildRollingNowPlayingText(bf,'',isTuning);
}
if(seqPlaying){
const sc=SCALES[state.audio.scaleId]||SCALES.pentatonic,seq=getSeqState();
const activeTr=(seq.tracks||[]).filter(t=>!t.mute).length;
return `🎛️ ${activeTr}-Track Pro Looper (${seq.length||16}st · Bank ${seq.bank||'A'})   ·   🥁 ${(DRUM_KITS[state.audio.drumKitId]||DRUM_KITS.tr808).name}   ·   🎼 ${sc.name}   ·   ⏱ ${seq.bpm||92} BPM`;
}
if(synthPadLive&&synthPadLabel){return synthPadLabel;}
if(activeMix){return buildRollingNowPlayingText(null,activeMix);}
if(radioNoSignal)return'🔇 NO SIGNAL   ·   SILENCE   ·   Pick another station or check connection';
return buildRollingNowPlayingText(resolveBroadcastFields(st),'',false);
}
function bindMediaElementStateSync(){
for(const id of['radioAudioEl','radioAudioDirectEl','localAudioEl']){
const el=document.getElementById(id);if(!el||el.dataset.npBound)continue;el.dataset.npBound='1';
for(const evName of['play','playing','pause','ended','emptied','error','loadedmetadata','durationchange']){
el.addEventListener(evName,()=>{
if(id==='localAudioEl'){
if(evName==='ended'&&(_activeListenQueue.items.length>1||localTracks.length>1)){npNext();return;}
if(evName==='pause'||evName==='ended'||evName==='error')localPlayingIntent=false;
if(evName==='loadedmetadata'||evName==='durationchange'){updateLiveTrackTimePill();return;}
}
syncNowPlayingLite();
if(state.activeTab==='audio'&&evName!=='play'&&evName!=='loadedmetadata'&&evName!=='durationchange'){
if((state.audioSub||'radio')==='radio'){if(!patchRadioPresetUiInPlace())renderWorkspace();}
else if(state.audioSub==='search'||state.audioSub==='local'){patchAudioSearchUiInPlace();}
}
});
}
if(id==='localAudioEl'||id==='radioAudioDirectEl'){
el.addEventListener('timeupdate',()=>{if(activeLocalIdx>=0){updateLiveTrackTimePill();if(typeof tickPersistLocalAudioPos==='function')tickPersistLocalAudioPos(el);}});
}
}
}
function hasInlineNowPlayingControls(){
if(loungeOpen||(typeof _audioFsOpen!=='undefined'&&_audioFsOpen))return true;
if(state.activeTab==='audio'){
if(_v29StageExpanded)return true;
if(isLiteMode())return true;
if((state.audioSub||'radio')==='radio')return true;
if(document.getElementById('radioDeckHost')||document.getElementById('liteRadioDeckHost'))return true;
}
return false;
}
function syncNowPlayingLite(opts={}){
const bar=document.getElementById('topNowPlayingBar'),eq=document.getElementById('npEq'),tagTxt=document.getElementById('npTagText'),title=document.getElementById('npTitle'),btn=document.getElementById('npPlayBtn');
if(!bar||!title)return;
const r1=document.getElementById('radioAudioEl'),r2=document.getElementById('radioAudioDirectEl'),lEl=document.getElementById('localAudioEl');
const live=isAnyAudioLive();
const hideTopNp=hasInlineNowPlayingControls();
const wasLive=bar.classList.contains('live');
bar.classList.toggle('live',live&&!hideTopNp);
if(hideTopNp)bar.classList.remove('resume-ready');
bar.hidden=(!live||hideTopNp);
if(eq)eq.classList.toggle('playing',live);
if(btn)btn.textContent=live?'⏸':'▶';
const isRadStreamAudible=!!_pureHlsState.active||(r1&&!r1.paused)||(r2&&!r2.paused);
const isRadOn=radioPlaying||isRadStreamAudible;
const isLocLive=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
const gBtn=document.getElementById('npGrabBtn');
if(gBtn){
const showGrab=live&&!isLocLive&&(isRadOn||_grabCue.open);
gBtn.style.display=showGrab?'inline-flex':'none';
const isReady=_grabCue.status==='ready'&&_grabCue.matches.length>0&&_grabCue.stationId===state.audio.activeStationId;
gBtn.className='btn btn-sm '+(isReady?'grab-ready-btn':'btn-soft');
gBtn.textContent=_grabCue.status==='searching'?'⏳ Finding...':(_grabCue.saving?'💾 Saving...':(isReady?'⬇ Save Tune':'⚡ Grab Now'));
}
const lpb=document.getElementById('loungePlayBtn');if(lpb)lpb.textContent=live?'⏸ Audio':'▶ Audio';if(typeof syncLoungeZenAudioUi==='function')syncLoungeZenAudioUi();
const favBtn=document.getElementById('npFavBtn');
if(favBtn&&typeof isCurrentPlayingFav==='function'){
const isF=isCurrentPlayingFav();
favBtn.textContent=isF?'★':'☆';
favBtn.classList.toggle('is-fav',isF);
}
if(!live){
bar.dataset.lastRollTxt='';bar.dataset.lastSrcKey='';
const resRec=(typeof getAudioResumeRecord==='function')?getAudioResumeRecord():null;
if(resRec&&resRec.title&&!hideTopNp){
bar.classList.add('resume-ready');bar.hidden=false;
if(tagTxt)tagTxt.textContent='RESUME';
const tsStr=(resRec.kind==='local'&&resRec.timeSec>1)?(' · '+_fmtTrackClock(resRec.timeSec)):'';
const lbl=`${resRec.kind==='local'?'🎵':'📻'} ${resRec.title}${resRec.artist?' — '+resRec.artist:''}${tsStr}`;
title.classList.remove('scrolling');
title.innerHTML=`<span style="padding-right:12px">${esc(lbl)}</span>`;
}else{
bar.classList.remove('resume-ready');
title.innerHTML='';title.classList.remove('scrolling');
}
updateLiveTrackTimePill();
syncNativeAndroidAudio(false,'','');if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen){const _b=document.getElementById('audioFsPlayBtn');if(_b){_b.className='btn btn-play-center btn-primary';_b.textContent='▶ PLAY';}}
if('mediaSession'in navigator)try{navigator.mediaSession.playbackState='paused';}catch(e){}
if(typeof syncAvLoungeAndTodayAudioUi==='function')syncAvLoungeAndTodayAudioUi();
if(wasLive&&typeof scheduleAndroidWidgetSnapshot==='function')scheduleAndroidWidgetSnapshot();
if(wasLive&&typeof syncViewportBoundaries==='function')syncViewportBoundaries();
if(!(opts&&opts.fromBroadcast)&&typeof _updateFmDialDomOnly==='function'){if(typeof _syncFmDialFromActive==='function')_syncFmDialFromActive();_updateFmDialDomOnly();}
return;
}
bar.classList.remove('resume-ready');
if(tagTxt){
const tagVal=rfStaticNodes?'STATIC':(isLocLive?(localTracks[activeLocalIdx]?.remote?'SEARCH':'MUSIC'):(radioPlaying&&!isRadStreamAudible?'TUNING':(isRadStreamAudible?'● LIVE':(seqPlaying?'LOOPER':(synthPadLive?'SYNTH':'MIX')))));
if(tagTxt.textContent!==tagVal)tagTxt.textContent=tagVal;
}
updateLiveTrackTimePill();
const srcKey=rfStaticNodes?'static':(isLocLive?('loc:'+(localTracks[activeLocalIdx]?.id||activeLocalIdx)):(isRadOn?('rad:'+state.audio.activeStationId):(seqPlaying?'seq':(synthPadLive?'synth':'mix'))));
const rollTxt=getLiveNowPlayingRollText();
const textChanged=bar.dataset.lastRollTxt!==rollTxt;
const srcChanged=bar.dataset.lastSrcKey!==srcKey;
if(textChanged||!wasLive){
bar.dataset.lastRollTxt=rollTxt;
bar.dataset.lastSrcKey=srcKey;
const durSec=Math.max(9,Math.min(28,Math.round(rollTxt.length*0.135)));
title.style.setProperty('--np-dur',durSec+'s');
const segs=title.querySelectorAll('.np-marquee-seg');
if(!srcChanged&&wasLive&&segs.length===2){
segs[0].textContent=rollTxt;
segs[1].textContent=rollTxt;
if(!title.classList.contains('scrolling'))title.classList.add('scrolling');
}else{
const safeSeg=esc(rollTxt);
title.innerHTML=`<span class="np-marquee-seg">${safeSeg}</span><span class="np-marquee-seg" aria-hidden="true">${safeSeg}</span>`;
title.classList.remove('scrolling');
requestAnimationFrame(()=>title.classList.add('scrolling'));
}
}else if(!title.classList.contains('scrolling')){
title.classList.add('scrolling');
}
if(isLocLive){
const lt=resolveLocalTrackNowPlaying(localTracks[activeLocalIdx]);
updateMediaSessionMeta(lt.title||localTracks[activeLocalIdx].name,lt.artist||lt.source,lt.album||lt.source);
}else if(isRadOn){
const st=getActiveStation(),bf=resolveBroadcastFields(st);
const msTitle=bf.song||bf.show||bf.station;
const msArtist=bf.song?(bf.artist||bf.station):(bf.show?bf.station:bf.frequency);
updateMediaSessionMeta(msTitle,msArtist,`${bf.station} · ${bf.frequency}`);
}else if(rfStaticNodes){
updateMediaSessionMeta('Radio Static','Radio','No Signal');
}else if(seqPlaying){
const v=SYNTH_VOICES[state.audio.voiceId]||SYNTH_VOICES.rhodes;
updateMediaSessionMeta(`${v.name} Looper`,'MORNDEL Synth',`${state.audio.seqBpm||84} BPM`);
}else if(Object.values(state.audio.mix).some(v=>v>0.01)){
const lbl=MIX_LAYERS.filter(m=>(state.audio.mix[m.id]||0)>0.01).map(m=>m.name).join(' + ');
updateMediaSessionMeta(lbl,'MORNDEL','Soundscape Mixer');
}
syncNativeAndroidAudio(true,rollTxt.slice(0,90),state.audio.output?.label||'MORNDEL Audio');
if(typeof syncAvLoungeAndTodayAudioUi==='function')syncAvLoungeAndTodayAudioUi();
if((!wasLive||textChanged||srcChanged)&&typeof scheduleAndroidWidgetSnapshot==='function')scheduleAndroidWidgetSnapshot();
if(!wasLive&&typeof syncViewportBoundaries==='function')syncViewportBoundaries();
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen){
patchAudioFsDeckInPlace();
patchAudioSearchUiInPlace();
}
if(!(opts&&opts.fromBroadcast)&&typeof _updateFmDialDomOnly==='function'){
if(typeof _syncFmDialFromActive==='function')_syncFmDialFromActive();
_updateFmDialDomOnly();
}
}
let _inAudioWindowSync=false;
function syncAllAudioWindows(opts={}){
if(_inAudioWindowSync)return;
_inAudioWindowSync=true;
try{
if(!opts.keepManualDial&&typeof _fmManualDialActive!=='undefined')_fmManualDialActive=false;
if(typeof _syncFmDialFromActive==='function')_syncFmDialFromActive();
if(typeof _updateFmDialDomOnly==='function')_updateFmDialDomOnly();
syncNowPlayingLite({fromBroadcast:true});
if(typeof patchRadioPresetUiInPlace==='function')patchRadioPresetUiInPlace({fromBroadcast:true});
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen){
if(typeof patchAudioFsDeckInPlace==='function')patchAudioFsDeckInPlace();
if(typeof patchAudioSearchUiInPlace==='function')patchAudioSearchUiInPlace();
const fsOv=document.getElementById('audioFsOverlay');
if(fsOv){
const activeId=state.audio?.activeStationId||'';
const isRadLive=!localPlayingIntent&&(radioPlaying||!!_pureHlsState.active);
fsOv.querySelectorAll('.audio-fs-card[data-st-id]').forEach(card=>{
card.classList.toggle('playing',isRadLive&&card.getAttribute('data-st-id')===activeId);
});
}
}
if(typeof syncAvLoungeAndTodayAudioUi==='function')syncAvLoungeAndTodayAudioUi();
}finally{_inAudioWindowSync=false;}
}
function npTogglePlay(){tactileTick('tap');if(isAnyAudioLive()){stopAllAudio();return;}if(typeof resumeLastAudioSource==='function'&&resumeLastAudioSource(true))return;if(activeLocalIdx>=0&&localTracks[activeLocalIdx])playLocalTrack(activeLocalIdx);else playRadioStation(state.audio.activeStationId);}
let _activeListenQueue={kind:'none',pool:'',idx:-1,items:[],label:''};
let _queueStepToken=0;
let _wsLastHeight=0;
let _wsResizeObs=null;

function _ensureWorkspaceHeightObserver(){
if(_wsResizeObs||typeof ResizeObserver==='undefined')return;
const host=document.getElementById('workspaceHost');
if(!host)return;
try{
_wsResizeObs=new ResizeObserver(entries=>{
for(const en of entries){
const h=Math.round(en.contentRect?.height||0);
if(h>120)_wsLastHeight=h;
}
});
_wsResizeObs.observe(host);
}catch(e){}
}

function _setActiveListenQueue(kind,items,idx,pool='',label=''){
const arr=Array.isArray(items)?items.slice():[];
const clamped=arr.length?Math.max(0,Math.min(arr.length-1,Number(idx)||0)):-1;
_activeListenQueue={
kind:kind||'none',
pool:String(pool||''),
idx:clamped,
items:arr,
label:String(label||'')
};
}

function _getActiveQueueSummaryText(){
const q=_activeListenQueue;
if(!q||!q.items||!q.items.length||q.kind==='none')return'';
const pos=`${(q.idx>=0?q.idx:0)+1}/${q.items.length}`;
if(q.kind==='search_tracks')return `${q.pool==='pred'?'Deep Cuts':'Search Tracks'} · ${pos}`;
if(q.kind==='custom_mix')return `Auto Mix · ${pos}`;
if(q.kind==='search_radio')return `${q.pool==='rb'?'Radio Search':'Live Radio Results'} · ${pos}`;
if(q.kind==='local')return `${q.label||'My Music'} · ${pos}`;
if(q.kind==='band_radio')return `${q.label||'Radio'} · ${pos}`;
return'';
}

function patchAudioFsDeckInPlace(){
if(typeof _audioFsOpen==='undefined'||!_audioFsOpen)return false;
const tEl=document.getElementById('audioFsTitle');
const sEl=document.getElementById('audioFsSub');
const pBtn=document.getElementById('audioFsPlayBtn');
if(!tEl&&!sEl&&!pBtn)return false;
const st=getActiveStation(),live=isAnyAudioLive();
const lEl=typeof getActiveLocalEl==='function'?getActiveLocalEl():document.getElementById('localAudioEl');
const isLocLive=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
const bf=resolveBroadcastFields(st,isLocLive?localTracks[activeLocalIdx]:null);
const heroTitle=isLocLive?(bf.song||localTracks[activeLocalIdx].name||'Music'):(bf.song?bf.song:bf.station);
const heroSub=isLocLive?[bf.artist,bf.album].filter(Boolean).join(' · '):[bf.song?bf.artist:'',bf.show,bf.song?bf.station:'',bf.frequency].filter(Boolean).join(' · ');
if(tEl)tEl.textContent=`${isLocLive?'🎵':(st.icon||'📻')} ${heroTitle}`;
if(sEl)sEl.textContent=heroSub;
if(pBtn){
pBtn.className=`btn btn-play-center ${live?'btn-rose':'btn-primary'}`;
pBtn.textContent=live?'⏹ STOP':'▶ PLAY';
}
const favBtn=document.querySelector('#audioFsOverlay .audio-fs-vol-row .fav-star-btn');
if(favBtn&&typeof isCurrentPlayingFav==='function'){
const isF=isCurrentPlayingFav();
favBtn.classList.toggle('is-fav',isF);
favBtn.textContent=isF?'★ Fav':'☆ Fav';
}
const qBadge=document.getElementById('audioFsQueueBadge');
if(qBadge){
const qTxt=_getActiveQueueSummaryText();
qBadge.textContent=qTxt?`🔁 ${qTxt}`:'';
qBadge.style.display=qTxt?'inline-flex':'none';
}
return true;
}

function patchAudioSearchUiInPlace(){
const curLoc=(activeLocalIdx>=0&&localTracks[activeLocalIdx])?localTracks[activeLocalIdx]:null;
const locLive=!!(curLoc&&localPlayingIntent);
const radLive=!locLive&&(radioPlaying||!!_pureHlsState.active);
const activeStId=state.audio?.activeStationId||'';
const favTracks=ensureFavTrackIds();
const favSt=state.audio?.favIds||[];
let touched=0;
document.querySelectorAll('[data-tr-id]').forEach(card=>{
touched++;
const id=card.getAttribute('data-tr-id');
const isPlaying=!!(locLive&&curLoc.id===id);
if(card.classList.contains('track-row-wrap')){
card.classList.toggle('is-playing',isPlaying||!!(curLoc&&curLoc.id===id));
const innerCard=card.querySelector('.lite-track-card');
if(innerCard)innerCard.classList.toggle('playing',isPlaying);
const stopBtn=card.querySelector('[data-action="d806"]');
if(stopBtn){
stopBtn.classList.toggle('btn-rose',isPlaying);
stopBtn.classList.toggle('btn-primary',!isPlaying);
stopBtn.textContent=isPlaying?'⏹ Stop':'▶ Play';
}
}else{
card.classList.toggle('playing',isPlaying);
const playBtn=card.querySelector('[data-action="d103"]');
if(playBtn)playBtn.textContent=isPlaying?'● LIVE':'▶ Play';
}
const favBtn=card.querySelector('[data-action="d834"],[data-action="d748"]');
if(favBtn){
const isF=favTracks.includes(id);
favBtn.classList.toggle('is-fav',isF);
if(favBtn.classList.contains('btn-icon')){favBtn.textContent=isF?'★':'☆';}
else if(favBtn.getAttribute('data-action')==='d748'){favBtn.textContent=isF?'★ Favourited':'☆ Favourite';}
else{favBtn.textContent=isF?'★ Saved':'☆ Fav';}
}
});
document.querySelectorAll('[data-st-id]').forEach(card=>{
touched++;
const sid=card.getAttribute('data-st-id');
const isPlaying=!!(radLive&&activeStId===sid);
card.classList.toggle('playing',isPlaying);
const favBtn=card.querySelector('[data-fav-id],[data-action="d835"],[data-action="d490"]');
if(favBtn){
const isF=favSt.includes(sid);
favBtn.classList.toggle('is-fav',isF);
favBtn.textContent=isF?'★':'☆';
if(isLiteMode()&&favBtn.hasAttribute('data-fav-id')){
favBtn.classList.toggle('btn-warm',isF);
favBtn.classList.toggle('btn-ghost',!isF);
}
}
});
document.querySelectorAll('[data-queue-badge]').forEach(el=>{
const qTxt=_getActiveQueueSummaryText();
el.textContent=qTxt?`🔁 Skipping: ${qTxt}`:'';
el.style.display=qTxt?'inline-flex':'none';
});
patchAudioFsDeckInPlace();
return touched>0;
}

function getActiveBandStepList(){
const all=getAllStations(),bf=state?.audio?.band||'ALL',rec=ensureReceptionPrefs();
const scoped=all.filter(s=>stationMatchesBand(s,bf));
const reachable=scoped.filter(s=>rec.showNoSignal||getStationSignalInfo(s).status!=='no_signal');
if(reachable.length>=2)return reachable;
const allReach=all.filter(s=>getStationSignalInfo(s).status!=='no_signal');
return allReach.length?allReach:all;
}
function seekLocalTrackBy(deltaSec){
const lEl=typeof getActiveLocalEl==='function'?getActiveLocalEl():document.getElementById('localAudioEl');
if(!lEl||!Number.isFinite(lEl.duration)||lEl.duration<=0)return;
tactileTick('tap');
lEl.currentTime=Math.max(0,Math.min(lEl.duration,(lEl.currentTime||0)+Number(deltaSec||0)));
updateLiveTrackTimePill();
}

async function _stepTrackQueue(delta){
const q=_activeListenQueue;
if(!q||!Array.isArray(q.items)||!q.items.length)return false;
const stepTok=++_queueStepToken;
const total=q.items.length;
const startIdx=q.idx>=0?q.idx:0;
const maxTries=Math.min(total,8);
for(let attempt=0;attempt<maxTries;attempt++){
const nextIdx=(startIdx+(delta*(attempt+1))+(total*10))%total;
const tr=q.items[nextIdx];
if(!tr)continue;
q.idx=nextIdx;
let url=tr.streamUrl||tr.remoteUrl||tr.url||'';
if(!url){
showToast(`🔍 Loading ${tr.title||'next track'}...`);
try{url=await resolveTrackStreamUrl(tr);}catch(e){url='';}
if(stepTok!==_queueStepToken)return true;
if(url)tr.streamUrl=url;
}
if(!url){
if(attempt===0)showToast(`Skipping unavailable track: “${tr.title||'Track'}”`);
continue;
}
const label=`${tr.title||'Track'}${tr.artist?' — '+tr.artist:''}`;
let existing=localTracks.findIndex(x=>x&&(x.url===url||(x.id&&x.id===tr.id)));
if(existing<0){
localTracks.unshift({
id:tr.id,name:label,title:tr.title||'',artist:tr.artist||'',
album:tr.album||'',year:tr.year||'',duration:tr.duration||'',
folder:q.kind==='custom_mix'?'Auto Mix':'Search',
url,remoteUrl:url,
sizeMB:tr.isFullLength?(tr.duration||'Full Track'):'Preview 30s',
ext:tr.ext||'mp3',addedAt:Date.now(),remote:true,needsReconnect:false
});
existing=0;
syncMusicGrabberCache();
}else{
localTracks[existing].url=url;
localTracks[existing].remoteUrl=url;
}
await playLocalTrack(existing,{preserveQueue:true});
return true;
}
showToast('No playable track found in this active list');
return false;
}

function _stepStationQueue(delta){
const q=_activeListenQueue;
if(!q||!Array.isArray(q.items)||!q.items.length)return false;
const total=q.items.length;
const startIdx=q.idx>=0?q.idx:0;
const nextIdx=(startIdx+delta+(total*10))%total;
const s=q.items[nextIdx];
if(!s)return false;
q.idx=nextIdx;
const targetId=s.localPresetId||s.id;
if(!s.localPresetId){
state.audio.customStreams=state.audio.customStreams||[];
if(!state.audio.customStreams.some(x=>x.id===s.id))state.audio.customStreams.unshift(s);
saveState(false);
}
playRadioStation(targetId,{preserveQueue:true});
return true;
}

function npNext(){
tactileTick('tap');
const q=_activeListenQueue;
if((q.kind==='search_tracks'||q.kind==='custom_mix')&&q.items.length){
_stepTrackQueue(1);
return;
}
if(q.kind==='search_radio'&&q.items.length){
_stepStationQueue(1);
return;
}
if(q.kind==='local'&&q.items.length){
const total=q.items.length;
const nextIdx=((q.idx>=0?q.idx:0)+1)%total;
const hitId=q.items[nextIdx]?.id;
const li=localTracks.findIndex(x=>x&&x.id===hitId);
if(li>=0){q.idx=nextIdx;playLocalTrack(li,{preserveQueue:true});return;}
}
if(localTracks.length&&activeLocalIdx>=0){
playLocalTrack((activeLocalIdx+1)%localTracks.length,{preserveQueue:true});
return;
}
const list=getActiveBandStepList();
if(!list.length)return;
const i=list.findIndex(s=>s.id===state.audio.activeStationId);
const nxt=((i<0?0:i)+1)%list.length;
_setActiveListenQueue('band_radio',list,nxt,state.audio.band||'ALL',(state.audio.band||'ALL')==='FAV'?'Saved Stations':(state.audio.band||'All Radio'));
playRadioStation(list[nxt].id,{preserveQueue:true});
}

function npPrev(){
tactileTick('tap');
const q=_activeListenQueue;
if(activeLocalIdx>=0){
const lEl=typeof getActiveLocalEl==='function'?getActiveLocalEl():document.getElementById('localAudioEl');
if(lEl&&(lEl.currentTime||0)>4){lEl.currentTime=0;updateLiveTrackTimePill();return;}
}
if((q.kind==='search_tracks'||q.kind==='custom_mix')&&q.items.length){
_stepTrackQueue(-1);
return;
}
if(q.kind==='search_radio'&&q.items.length){
_stepStationQueue(-1);
return;
}
if(q.kind==='local'&&q.items.length){
const total=q.items.length;
const prevIdx=((q.idx>=0?q.idx:0)-1+total)%total;
const hitId=q.items[prevIdx]?.id;
const li=localTracks.findIndex(x=>x&&x.id===hitId);
if(li>=0){q.idx=prevIdx;playLocalTrack(li,{preserveQueue:true});return;}
}
if(localTracks.length&&activeLocalIdx>=0){
playLocalTrack((activeLocalIdx-1+localTracks.length)%localTracks.length,{preserveQueue:true});
return;
}
const list=getActiveBandStepList();
if(!list.length)return;
const i=list.findIndex(s=>s.id===state.audio.activeStationId);
const prv=((i<0?list.length:i)-1+list.length)%list.length;
_setActiveListenQueue('band_radio',list,prv,state.audio.band||'ALL',(state.audio.band||'ALL')==='FAV'?'Saved Stations':(state.audio.band||'All Radio'));
playRadioStation(list[prv].id,{preserveQueue:true});
}
function buildStationCandidateUrls(st){if(!st)return[];const raw=[],pushU=u=>{const s=String(u||'').trim();if(s&&/^https?:/i.test(s)&&!raw.includes(s))raw.push(s);};const healed=state.audio.healedUrls&&st.id?state.audio.healedUrls[st.id]:'';if(healed)pushU(healed);if(st.url)pushU(st.url);if(Array.isArray(st.altUrls))st.altUrls.forEach(pushU);const mir=MD_STATION_MIRRORS_2026[st.id];if(mir&&Array.isArray(mir.altUrls))mir.altUrls.forEach(pushU);const expanded=[];const isHttps=window.location&&window.location.protocol==='https:';for(const u of raw){if(/^http:\/\//i.test(u)){const up=u.replace(/^http:\/\//i,'https://');if(!expanded.includes(up))expanded.push(up);if(!isHttps&&!expanded.includes(u))expanded.push(u);}else if(!expanded.includes(u))expanded.push(u);}
if(!browserSupportsNativeHls()){const direct=expanded.filter(u=>!isHlsUrl(u)),hls=expanded.filter(u=>isHlsUrl(u));return[...direct,...hls];}
return expanded;}
function markStationSignal(stId,status,meta={}){if(!stId)return;const rec=ensureReceptionPrefs();rec.signalMap[stId]=Object.assign({status:String(status||'unknown'),ts:Date.now()},meta||{});}
function getStationSignalInfo(st){if(!st)return{status:'unknown',rssi:0};const rec=ensureReceptionPrefs();return rec.signalMap[st.id]||{status:'unknown',rssi:72};}
function setReceiverSensitivity(mode){const rec=ensureReceptionPrefs();rec.sensitivity=RX_SENSITIVITY_MODES[mode]?mode:'ultra_wide';tactileTick('tap');ensureAudio();syncAudioDspChain();saveState();renderWorkspace();const cfg=getSensitivityCfg();showToast(`${cfg.icon} Receiver Sensitivity: ${cfg.label}`);}
function toggleShowNoSignalStations(){const rec=ensureReceptionPrefs();rec.showNoSignal=!rec.showNoSignal;tactileTick('tap');saveState();renderWorkspace();showToast(rec.showNoSignal?'Showing all stations including offline carriers':'Hiding unreachable carriers');}
function renderSignalBarsHtml(st){const info=getStationSignalInfo(st);const lit=info.status==='strong'?4:(info.status==='weak'?2:(info.status==='no_signal'?0:3));const cls=info.status==='strong'?'lit':(info.status==='weak'?'warn':(info.status==='no_signal'?'dead':'lit'));return `<span class="rx-sig-bars" title="Signal: ${esc(info.status)} (${info.rssi||0}%)">${[1,2,3,4].map(n=>`<span class="${n<=lit?cls:''}"></span>`).join('')}</span>`;}
async function probeStationSignal(st,timeoutMs=3800){if(!st)return'no_signal';const cands=buildStationCandidateUrls(st).slice(0,3);if(!cands.length||(st.codec&&!isSupportedBroadcastCodec(st.codec))){markStationSignal(st.id,'no_signal',{rssi:0});return'no_signal';}for(const u of cands){if(!/^https?:/i.test(u))continue;if(isHlsUrl(u)){try{const txt=await fetchTextWithTimeout(u,timeoutMs);if(txt&&txt.includes('#EXTM3U')){markStationSignal(st.id,'strong',{rssi:98,codec:'HLS-AAC'});return'strong';}}catch(e){}continue;}const res=await new Promise(resolve=>{let done=false;const a=document.createElement('audio');a.muted=true;a.volume=0;a.preload='metadata';const fin=(status,rssi)=>{if(done)return;done=true;clearTimeout(tid);try{a.pause();a.removeAttribute('src');a.load();}catch(e){}resolve({status,rssi});};const tid=setTimeout(()=>fin('weak',48),timeoutMs);a.onloadedmetadata=()=>fin('strong',94);a.oncanplay=()=>fin('strong',100);a.onerror=()=>fin('no_signal',0);try{a.src=u;}catch(e){fin('no_signal',0);}});if(res.status==='strong'){markStationSignal(st.id,'strong',{rssi:res.rssi});return'strong';}if(res.status==='weak'){markStationSignal(st.id,'weak',{rssi:res.rssi});return'weak';}}markStationSignal(st.id,'no_signal',{rssi:0});return'no_signal';}
async function runReceiverBoostScan(){if(isAppOffline()){showToast('🔒 Switch to Online to boost & scan live carriers');return;}if(_rxStats.scanning)return;_rxStats.scanning=true;renderWorkspace();showToast('⚡ Sweeping broadcast mirrors & probing signal locks...');await refreshRadioBrowserMirrors(true);const bandFilter=state.audio.band||'ALL';const list=getAllStations().filter(s=>stationMatchesBand(s,bandFilter)).slice(0,12);let strong=0,weak=0,dead=0;for(const st of list){const r=await probeStationSignal(st,2800);if(r==='strong')strong++;else if(r==='weak')weak++;else dead++;}const rec=ensureReceptionPrefs();rec.lastProbeAt=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});_rxStats.scanning=false;saveState(false);renderWorkspace();showToast(`📡 Boost Scan complete: ${strong} crystal-clear · ${weak} weak · ${dead} dead`);}
async function discoverLocalAreaStations(cityName='',countryCode='GB'){if(isAppOffline()){showToast('🔒 Switch to Online to discover local stations');return 0;}const rec=ensureReceptionPrefs(),cfg=getSensitivityCfg();const city=scrubUserText(cityName||rec.localArea||'London').split(',')[0].trim();const cc=String(countryCode||rec.localCountry||'GB').toUpperCase();rec.localArea=cityName||`${city}, ${cc}`;rec.localCountry=cc;showToast(`📍 Finding local stations near ${rec.localArea}...`);const lim=Math.min(60,cfg.limit||45);const queries=[];if(city){const p1=new URLSearchParams({name:city,limit:String(lim),order:'clickcount',reverse:'true',hidebroken:'true'});if(cc&&cc!=='ALL')p1.set('countrycode',cc);queries.push(queryRadioBrowserApi('/json/stations/search?'+p1.toString()));}const p2=new URLSearchParams({tag:'fm',limit:String(lim),order:'clickcount',reverse:'true',hidebroken:'true'});if(cc&&cc!=='ALL')p2.set('countrycode',cc);if(city)p2.set('state',city);queries.push(queryRadioBrowserApi('/json/stations/search?'+p2.toString()));const p3=new URLSearchParams({countrycode:cc||'GB',limit:String(Math.round(lim*0.7)),order:'clickcount',reverse:'true',hidebroken:'true'});queries.push(queryRadioBrowserApi('/json/stations/search?'+p3.toString()));const settled=await Promise.allSettled(queries);const raw=[];settled.forEach(r=>{if(r.status==='fulfilled'&&Array.isArray(r.value))raw.push(...r.value);});const ranked=raw.filter(s=>s&&(s.url_resolved||s.url)&&isSupportedBroadcastCodec(s.codec)).map(s=>{const u=String(s.url_resolved||s.url||'').trim().replace(/^http:\/\//i,'https://');const sc=(Number(s.lastcheckok)===1?200:0)+(/^https:/i.test(u)?50:0)+rankBroadcastCodec(s.codec,s.bitrate);return{s,u,sc};}).filter(x=>/^https?:/i.test(x.u)).sort((a,b)=>b.sc-a.sc);const seen=new Set(RADIO_STATIONS.map(x=>(x.name||'').toLowerCase().trim())),found=[];let vFreq=87.9;for(const{s,u}of ranked){const nm=scrubUserText(s.name||'Local Station').slice(0,48),nk=nm.toLowerCase().trim();if(!nm||seen.has(nk)||seen.has(u))continue;seen.add(nk);seen.add(u);const fmM=(nm+' '+(s.tags||'')).match(/\b(8[7-9]|9[0-9]|10[0-8])\.\d{1,2}\b/);const fq=fmM?Math.round(Number(fmM[0])*10)/10:Number(vFreq.toFixed(1));if(!fmM){vFreq=vFreq>=107.7?88.1:Math.round((vFreq+0.2)*10)/10;}const stObj={id:'loc_'+(s.stationuuid||uid()).slice(0,11),name:nm,freq:fq,band:`FM ${fq.toFixed(1)}`,mux:`${city||cc} Local`,cat:'FM Band (87.5–108)',moodTag:'Local',icon:'📍',url:u,altUrls:s.url&&s.url!==u?[s.url]:[],codec:(s.codec||'IP').toUpperCase(),bitrate:Number(s.bitrate)||0,desc:`${scrubUserText(s.state||city||cc)} · ${(s.codec||'HD').toUpperCase()} ${s.bitrate?s.bitrate+'k':''}`.trim()};found.push(stObj);markStationSignal(stObj.id,Number(s.lastcheckok)===1?'strong':'weak',{rssi:Number(s.lastcheckok)===1?96:62});if(found.length>=36)break;}rec.localFmDiscovered=found;saveState();renderWorkspace();showToast(found.length?`📍 Locked ${found.length} local stations near ${rec.localArea}`:'No additional local stations returned — built-in bands ready');return found.length;}
async function autoLocateLocalStations(){if(isAppOffline()){showToast('🔒 Switch to Online for location-aware scan');return;}if(!navigator.geolocation){discoverLocalAreaStations();return;}showToast('📍 Finding local stations near you...');navigator.geolocation.getCurrentPosition(async pos=>{try{const geo=await fetchJsonWithTimeout(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`,5500);const ad=geo?.address||{};const city=ad.city||ad.town||ad.suburb||ad.county||'London';const cc=String(ad.country_code||'gb').toUpperCase();await discoverLocalAreaStations(`${city}, ${cc}`,cc);}catch(e){discoverLocalAreaStations();}},()=>discoverLocalAreaStations(),{timeout:5500});}
async function autoHealStationViaDirectory(st,token){if(!st||token!==_streamAttemptToken||isAppOffline())return[];const mir=MD_STATION_MIRRORS_2026[st.id]||null;const fullClean=String((mir&&mir.rbQuery)||st.name||st.station||'').replace(/\([^)]*\)/g,'').trim();const shortClean=fullClean.replace(/\b(FM|DAB\+?|AM|LW|MW|SW|UK|HD|London|Live)\b/gi,'').replace(/\s+/g,' ').trim();const cc=(mir&&mir.cc)||(/UK|London|BBC|Capital|Heart|Classic FM|LBC|Smooth|Radio X|KISS|Magic|Greatest Hits|Absolute|Planet Rock|talkSPORT|Times Radio|Virgin|Boom|Mi-Soul|Rinse|Reprezent|Maritime|Resonance/i.test(st.name||'')?'GB':'');const queries=[];if(fullClean){const p1=new URLSearchParams({name:fullClean,hidebroken:'true',order:'clickcount',reverse:'true',limit:'12'});if(cc)p1.set('countrycode',cc);queries.push('/json/stations/search?'+p1.toString());}if(shortClean&&shortClean.toLowerCase()!==fullClean.toLowerCase()&&shortClean.length>=3){const p2=new URLSearchParams({name:shortClean,hidebroken:'true',order:'clickcount',reverse:'true',limit:'10'});if(cc)p2.set('countrycode',cc);queries.push('/json/stations/search?'+p2.toString());}const rows=[];for(const q of queries){if(token!==_streamAttemptToken)return[];const r=await queryRadioBrowserApi(q);if(Array.isArray(r)&&r.length){rows.push(...r);if(rows.length>=8)break;}}const isHttps=window.location&&window.location.protocol==='https:',natHls=browserSupportsNativeHls();const ranked=rows.filter(r=>r&&(r.url_resolved||r.url)&&isSupportedBroadcastCodec(r.codec)).map(r=>{let u=String(r.url_resolved||r.url||'').trim();if(/^http:\/\//i.test(u)&&isHttps)u=u.replace(/^http:\/\//i,'https://');const sc=(Number(r.lastcheckok)===1?200:0)+(/^https:/i.test(u)?50:0)+rankBroadcastCodec(r.codec,r.bitrate)+((!natHls&&isHlsUrl(u))?-20:0);return{u,sc};}).filter(x=>/^https?:/i.test(x.u)).sort((a,b)=>b.sc-a.sc);const uniq=[];for(const x of ranked){if(!uniq.includes(x.u))uniq.push(x.u);if(uniq.length>=5)break;}return uniq;}
function bindLiveStreamWatchdog(audioEl,st,activeUrl,token){clearStreamWatchdog();if(!audioEl||!st)return;let retries=0,stallTid=null;const recover=async()=>{if(token!==_streamAttemptToken||!radioPlaying||state.audio.activeStationId!==st.id||isAppOffline())return;if(retries>=3){playRadioStation(st.id,{skipUrl:activeUrl,silentReconnect:true});return;}retries++;_rxStats.watchdogRecoveries++;await new Promise(r=>setTimeout(r,retries*1100));if(token!==_streamAttemptToken||!radioPlaying||state.audio.activeStationId!==st.id)return;try{if(_liveHlsInstance){_liveHlsInstance.startLoad();audioEl.play().catch(()=>{});}else{const sep=activeUrl.includes('?')?'&':'?';audioEl.src=activeUrl+sep+'_mdr='+Date.now();audioEl.load();await audioEl.play();}}catch(e){playRadioStation(st.id,{skipUrl:activeUrl,silentReconnect:true});}};const onStall=()=>{if(stallTid)clearTimeout(stallTid);stallTid=setTimeout(()=>{if(audioEl.readyState<3||audioEl.paused)recover();},5500);};const onPlay=()=>{retries=0;if(stallTid){clearTimeout(stallTid);stallTid=null;}};const onErr=()=>recover();const onEnd=()=>recover();audioEl.addEventListener('stalled',onStall);audioEl.addEventListener('waiting',onStall);audioEl.addEventListener('playing',onPlay);audioEl.addEventListener('error',onErr);audioEl.addEventListener('ended',onEnd);_streamWatchdogCleanup=()=>{if(stallTid){clearTimeout(stallTid);stallTid=null;}audioEl.removeEventListener('stalled',onStall);audioEl.removeEventListener('waiting',onStall);audioEl.removeEventListener('playing',onPlay);audioEl.removeEventListener('error',onErr);audioEl.removeEventListener('ended',onEnd);};}
async function tryPlayUrlOnBus(audioEl,url,token,timeoutMs=6800,stId=''){if(token!==_streamAttemptToken)return{ok:false,mode:''};destroyActiveHls();try{audioEl.pause();audioEl.removeAttribute('src');audioEl.load();}catch(e){}
const _tv=_readAudioMasterVol(),_tg=_computeEffectiveAudioGainMult().totalMult;audioEl.volume=(audioEl.id==='radioAudioEl'&&radioCorsMediaSrc)?1:(_tv<=0.001?0:Math.max(0,Math.min(1,_tv*Math.min(2.5,_tg))));if(isHlsUrl(url)&&!browserSupportsNativeHls(audioEl)){const HlsCtor=await loadHlsRuntimeOnDemand();if(token!==_streamAttemptToken)return{ok:false,mode:''};if(HlsCtor&&HlsCtor.isSupported()){const ok=await new Promise(resolve=>{let done=false,netRec=0,medRec=0;const fin=v=>{if(done)return;done=true;clearTimeout(tid);audioEl.removeEventListener('playing',onPlay);audioEl.removeEventListener('canplay',onCan);if(!v)destroyActiveHls();resolve(v);};const onPlay=()=>fin(true);const onCan=()=>{if(token===_streamAttemptToken)audioEl.play().then(()=>fin(true)).catch(()=>{});};const tid=setTimeout(()=>fin(false),Math.max(7200,timeoutMs+1400));audioEl.addEventListener('playing',onPlay);audioEl.addEventListener('canplay',onCan);try{const hls=new HlsCtor({enableWorker:true,lowLatencyMode:false,liveSyncDurationCount:3,liveMaxLatencyDurationCount:8,manifestLoadingTimeOut:7500,manifestLoadingMaxRetry:2,levelLoadingMaxRetry:2,fragLoadingMaxRetry:4,backBufferLength:30});_liveHlsInstance=hls;hls.on(HlsCtor.Events.MANIFEST_PARSED,()=>{if(token!==_streamAttemptToken){fin(false);return;}audioEl.play().then(()=>fin(true)).catch(()=>{});});if(HlsCtor.Events&&HlsCtor.Events.FRAG_PARSING_METADATA){hls.on(HlsCtor.Events.FRAG_PARSING_METADATA,(_,data)=>handleHlsTimedId3Metadata(data,stId));}hls.on(HlsCtor.Events.ERROR,(_,data)=>{if(!data||!data.fatal)return;if(data.type===HlsCtor.ErrorTypes.NETWORK_ERROR&&netRec<1){netRec++;try{hls.startLoad();}catch(e){fin(false);}}else if(data.type===HlsCtor.ErrorTypes.MEDIA_ERROR&&medRec<1){medRec++;try{hls.recoverMediaError();}catch(e){fin(false);}}else fin(false);});hls.loadSource(url);hls.attachMedia(audioEl);}catch(e){fin(false);}});if(ok){_rxStats.hlsLocks++;return{ok:true,mode:'hls_js'};}}
const pureOk=await startPureJsHlsFallback(url,token);if(pureOk){_rxStats.hlsLocks++;return{ok:true,mode:'hls_webaudio'};}return{ok:false,mode:''};}
const directOk=await new Promise(resolve=>{let settled=false;const fin=ok=>{if(settled)return;settled=true;clearTimeout(tid);audioEl.removeEventListener('playing',onOk);audioEl.removeEventListener('canplay',onCan);audioEl.removeEventListener('error',onErr);resolve(ok);};const onOk=()=>fin(true);const onCan=()=>{if(token===_streamAttemptToken)audioEl.play().then(()=>fin(true)).catch(()=>{});};const onErr=()=>fin(false);const tid=setTimeout(()=>fin(false),timeoutMs);audioEl.addEventListener('playing',onOk);audioEl.addEventListener('canplay',onCan);audioEl.addEventListener('error',onErr);try{audioEl.src=url;audioEl.load();audioEl.play().then(()=>{if(!audioEl.paused&&audioEl.readyState>=2)fin(true);}).catch(()=>{});}catch(e){fin(false);}});return{ok:directOk,mode:isHlsUrl(url)?'hls_native':'direct'};}
let _radioTuningState={active:false,stage:0,stationId:''};
function _applyIncrementalReceptionBoost(stage){
const rec=ensureReceptionPrefs();
if(stage<=1){rec.sensitivity='local_clear';state.audio.agcEnabled=true;}
else if(stage===2){rec.sensitivity='standard';state.audio.agcEnabled=true;}
else if(stage===3){rec.sensitivity='dx_high';state.audio.agcEnabled=true;}
else{rec.sensitivity='ultra_wide';state.audio.agcEnabled=true;}
ensureAudio();
syncAudioDspChain();
}
async function playRadioStation(id,opts={}){
const st=getAllStations().find(x=>x.id===id)||RADIO_STATIONS[0];
if(!opts.preserveQueue&&!opts.silentReconnect){
const bandList=getActiveBandStepList();
const bIdx=bandList.findIndex(s=>s.id===st.id);
if(bIdx>=0)_setActiveListenQueue('band_radio',bandList,bIdx,state.audio.band||'ALL',(state.audio.band||'ALL')==='FAV'?'Saved Stations':(state.audio.band||'All Radio'));
}
state.audio.activeStationId=st.id;
if(st.freq)state.audio.freq=st.freq;
const corsEl=document.getElementById('radioAudioEl'),dirEl=document.getElementById('radioAudioDirectEl'),lEl=document.getElementById('localAudioEl');
localPlayingIntent=false;activeLocalIdx=-1;
if(lEl&&!lEl.paused)lEl.pause();
try{corsEl.pause();dirEl.pause();}catch(e){}
clearStreamWatchdog();stopLiveMetadataMonitor();destroyActiveHls();stopRfStatic();radioNoSignal=false;
const token=++_streamAttemptToken;
const cands=buildStationCandidateUrls(st).filter(u=>!opts.skipUrl||u!==opts.skipUrl);
if(!cands.length||isAppOffline()){
_radioTuningState={active:false,stage:0,stationId:''};
saveState();ensureAudio();syncAudioDspChain();
handleNoRadioSignal(isAppOffline()?'Offline — no carrier':'No signal on frequency');
syncAllAudioWindows();
return;
}
radioPlaying=true;
if(typeof recordAudioResumePoint==='function')recordAudioResumePoint('radio',{stationId:st.id,title:st.name||st.station||'',artist:st.band||'Radio',wasPlaying:true});
_radioTuningState={active:true,stage:1,stationId:st.id};
_applyIncrementalReceptionBoost(1);
syncAllAudioWindows();saveState();
fetchLiveStationNowPlaying(st,cands[0]||'').catch(()=>{});
const bf=resolveBroadcastFields(st);
if(!opts.silentReconnect)showToast('Tuning, just a moment please...');
if(typeof tryNativeAndroidMedia3Stream==='function'&&tryNativeAndroidMedia3Stream(st,cands,token)){return;}
if(state.activeTab==='audio'){if((state.audioSub||'radio')==='radio'){if(!patchRadioPresetUiInPlace())renderWorkspace();}else{patchAudioSearchUiInPlace();}}
const finishLock=(el,u,mode,idx,isHealed)=>{
_radioTuningState={active:false,stage:0,stationId:''};
stopRfStatic();radioNoSignal=false;
_rxStats.connects++;if(idx>0)_rxStats.mirrorFailovers++;if(isHealed)_rxStats.autoHeals++;
_rxStats.lastMode=mode;_rxStats.lastUrl=u;
markStationSignal(st.id,'strong',{rssi:100,codec:mode});
state.audio.healedUrls[st.id]=u;saveState(false);activeMirrorIdx=idx;
if(!String(mode).includes('webaudio'))bindLiveStreamWatchdog(el,st,u,token);
startLiveMetadataMonitor(st,u);
if(!opts.silentReconnect)showToast(`📻 ${typeof tText==='function'?tText('Connected'):'Connected'} — ${bf.station}`,null,{raw:true});
syncAllAudioWindows();
if(state.activeTab==='audio'){if((state.audioSub||'radio')==='radio'){if(!patchRadioPresetUiInPlace({fromBroadcast:true}))renderWorkspace();}else{patchAudioSearchUiInPlace();}}
};
const tryListIncremental=async(urlList,isHealed=false,baseStage=1)=>{
for(let i=0;i<urlList.length;i++){
if(token!==_streamAttemptToken)return false;
const stage=Math.min(4,baseStage+(i>0?1:0)+(isHealed?1:0));
if(stage!==_radioTuningState.stage){
_radioTuningState.stage=stage;
_applyIncrementalReceptionBoost(stage);
}
const timeoutMs=stage===1?3600:(stage===2?4800:(stage===3?6400:8200));
const unwrapped=await unwrapPlaylistUrls(urlList[i]);
for(const u of unwrapped){
if(token!==_streamAttemptToken)return false;
_activeRadioBus='cors';
const rCors=await tryPlayUrlOnBus(corsEl,u,token,timeoutMs,st.id);
if(rCors.ok){finishLock(corsEl,u,rCors.mode,i,isHealed);return true;}
if(token!==_streamAttemptToken)return false;
_activeRadioBus='direct';
const rDir=await tryPlayUrlOnBus(dirEl,u,token,Math.round(timeoutMs*0.85),st.id);
if(rDir.ok){finishLock(dirEl,u,rDir.mode+'_direct',i,isHealed);return true;}
}
}
return false;
};
if(await tryListIncremental(cands,false,1))return;
if(token!==_streamAttemptToken)return;
_radioTuningState.stage=4;
_applyIncrementalReceptionBoost(4);
const healedUrls=await autoHealStationViaDirectory(st,token);
const freshHealed=healedUrls.filter(u=>!cands.includes(u));
if(freshHealed.length&&await tryListIncremental(freshHealed,true,4))return;
if(token!==_streamAttemptToken)return;
_radioTuningState={active:false,stage:0,stationId:''};
markStationSignal(st.id,'no_signal',{rssi:0});
handleNoRadioSignal(`${bf.station}: no received signal`);
}
const _RADIO_GEO_HINTS={
uk:'GB','united kingdom':'GB',britain:'GB',england:'GB',scotland:'GB',wales:'GB',london:'GB',manchester:'GB',birmingham:'GB',bristol:'GB',glasgow:'GB',brixton:'GB',greenwich:'GB',kent:'GB',surrey:'GB',
us:'US',usa:'US','united states':'US',america:'US','new york':'US',nyc:'US',los:'US',chicago:'US',miami:'US',atlanta:'US',seattle:'US',california:'US',texas:'US',
jamaica:'JM',kingston:'JM',montego:'JM',yard:'JM',caribbean:'JM',trinidad:'TT',barbados:'BB',
nigeria:'NG',lagos:'NG',abuja:'NG',naija:'NG',ghana:'GH',accra:'GH',kenya:'KE',nairobi:'KE','south africa':'ZA',johannesburg:'ZA',cape:'ZA',ethiopia:'ET',
france:'FR',paris:'FR',lyon:'FR',marseille:'FR',germany:'DE',berlin:'DE',munich:'DE',spain:'ES',madrid:'ES',barcelona:'ES',ibiza:'ES',italy:'IT',rome:'IT',milan:'IT',
greece:'GR',athens:'GR',greek:'GR',cyprus:'CY',ireland:'IE',dublin:'IE',netherlands:'NL',amsterdam:'NL',belgium:'BE',portugal:'PT',lisbon:'PT',sweden:'SE',norway:'NO',denmark:'DK',finland:'FI',poland:'PL',switzerland:'CH',austria:'AT',romania:'RO',ukraine:'UA',turkey:'TR',istanbul:'TR',
brazil:'BR',rio:'BR',mexico:'MX',colombia:'CO',argentina:'AR',chile:'CL',peru:'PE',cuba:'CU',canada:'CA',toronto:'CA',montreal:'CA',australia:'AU',sydney:'AU',melbourne:'AU','new zealand':'NZ',
india:'IN',mumbai:'IN',delhi:'IN',punjabi:'IN',hindi:'IN',bollywood:'IN',pakistan:'PK',bangladesh:'BD',japan:'JP',tokyo:'JP',korea:'KR',seoul:'KR',china:'CN',taiwan:'TW',thailand:'TH',vietnam:'VN',indonesia:'ID',philippines:'PH',malaysia:'MY',uae:'AE',dubai:'AE',egypt:'EG',morocco:'MA',israel:'IL'
};
const _RADIO_LANG_HINTS={greek:'greek',french:'french',spanish:'spanish',german:'german',italian:'italian',portuguese:'portuguese',arabic:'arabic',hindi:'hindi',punjabi:'punjabi',urdu:'urdu',bengali:'bengali',japanese:'japanese',korean:'korean',chinese:'chinese',mandarin:'chinese',russian:'russian',ukrainian:'ukrainian',polish:'polish',turkish:'turkish',dutch:'dutch',swedish:'swedish',swahili:'swahili',yoruba:'yoruba',hebrew:'hebrew',persian:'persian',farsi:'persian',thai:'thai',vietnamese:'vietnamese',tagalog:'filipino',indonesian:'indonesian'};
function _inferRadioGeoAndLang(normQ){
const codes=new Set(),langs=new Set();
const words=normQ.split(' ').filter(Boolean);
if(_RADIO_GEO_HINTS[normQ])codes.add(_RADIO_GEO_HINTS[normQ]);
if(_RADIO_LANG_HINTS[normQ])langs.add(_RADIO_LANG_HINTS[normQ]);
for(const[k,cc]of Object.entries(_RADIO_GEO_HINTS)){
if(k.length>=4&&(normQ.includes(k)||words.some(w=>w.length>=4&&_levenshtein(w,k)<=1)))codes.add(cc);
else if(words.includes(k))codes.add(cc);
}
for(const[k,lg]of Object.entries(_RADIO_LANG_HINTS)){
if(normQ.includes(k)||words.some(w=>w.length>=4&&_levenshtein(w,k)<=1))langs.add(lg);
}
return{codes:Array.from(codes).slice(0,3),langs:Array.from(langs).slice(0,2)};
}
async function _agenticRadioSweep(rawQuery,maxCount=40){
const raw=scrubUserText(rawQuery||'').trim();
if(!raw)return[];
const{corrected,changed,matchedGenres}=_applyUnderHoodCorrection(raw);
const activeQ=corrected||_normSearchStr(raw);
const geo=_inferRadioGeoAndLang(activeQ);
const encAct=encodeURIComponent(activeQ),encRaw=encodeURIComponent(raw);
const freqM=raw.match(/\b(\d{2,4}(?:\.\d{1,2})?)\b/);
const ranked=new Map();
const upsertStation=(st,baseBoost=0)=>{
if(!st||!st.url)return;
const cleanUrl=sanitizeUrl(st.url);
if(!cleanUrl)return;
const key=_normSearchStr(st.name||'').slice(0,34)||cleanUrl;
const hay=`${st.name||''} ${st.desc||''} ${st.mux||''} ${st.band||''} ${st.cat||''}`;
let sc=Math.max(_fuzzyMatchScore(activeQ,st.name||''),_fuzzyMatchScore(raw,st.name||''),_fuzzyMatchScore(activeQ,hay)*0.92)+baseBoost;
if(freqM&&String(st.band||st.freq||st.freqKhz||'').includes(freqM[1]))sc+=35;
if(matchedGenres.some(g=>g.aliases.some(a=>_normSearchStr(hay).includes(a))))sc+=18;
const existing=ranked.get(key);
if(!existing||sc>existing._score){
ranked.set(key,Object.assign({},st,{url:cleanUrl,_score:sc}));
}
};
_searchLocalStationsUnderHood(activeQ,matchedGenres).forEach(s=>upsertStation(s,14));
if(freqM){
getAllStations().forEach(s=>{
const fStr=`${s.freq||''} ${s.freqKhz||''} ${s.band||''}`;
if(fStr.includes(freqM[1]))upsertStation({id:s.id,name:s.name||s.station,url:s.url,band:stationBandGroup(s),mux:s.mux||'Live Radio',cat:s.cat||'Live Radio',desc:s.desc||'',icon:s.icon||'📻',localPresetId:s.id},40);
});
}
if(!isAppOffline()){
const calls=[];
const addRb=(path,boost)=>calls.push(queryRadioBrowserApi(path).then(arr=>({arr:Array.isArray(arr)?arr:[],boost})).catch(()=>({arr:[],boost})));
addRb(`/json/stations/search?name=${encAct}&hidebroken=true&order=clickcount&reverse=true&limit=32`,18);
if(changed)addRb(`/json/stations/search?name=${encRaw}&hidebroken=true&order=clickcount&reverse=true&limit=24`,14);
addRb(`/json/stations/search?tag=${encAct}&hidebroken=true&order=votes&reverse=true&limit=30`,12);
addRb(`/json/stations/search?state=${encAct}&hidebroken=true&order=clickcount&reverse=true&limit=20`,10);
addRb(`/json/stations/search?country=${encAct}&hidebroken=true&order=clickcount&reverse=true&limit=24`,10);
const extraTags=new Set();
matchedGenres.forEach(g=>g.tags.forEach(t=>extraTags.add(t)));
Array.from(extraTags).filter(t=>t!==activeQ).slice(0,3).forEach(tg=>{
addRb(`/json/stations/search?tag=${encodeURIComponent(tg)}&hidebroken=true&order=clickcount&reverse=true&limit=22`,11);
});
geo.codes.forEach(cc=>{
const tagQ=matchedGenres[0]?.tags[0]?`&tag=${encodeURIComponent(matchedGenres[0].tags[0])}`:'';
addRb(`/json/stations/search?countrycode=${encodeURIComponent(cc)}${tagQ}&hidebroken=true&order=clickcount&reverse=true&limit=24`,13);
});
geo.langs.forEach(lg=>{
addRb(`/json/stations/search?language=${encodeURIComponent(lg)}&hidebroken=true&order=clickcount&reverse=true&limit=24`,12);
});
const words=activeQ.split(' ').filter(w=>w.length>=3);
if(words.length>=2){
addRb(`/json/stations/search?name=${encodeURIComponent(words[0])}&tag=${encodeURIComponent(words[words.length-1])}&hidebroken=true&order=clickcount&reverse=true&limit=22`,16);
addRb(`/json/stations/search?tagList=${encodeURIComponent(words.slice(0,3).join(','))}&hidebroken=true&order=clickcount&reverse=true&limit=22`,14);
}
const batches=await Promise.all(calls);
const isHttpsPage=window.location&&window.location.protocol==='https:';
for(const{arr,boost}of batches){
for(const r of arr){
if(!r)continue;
const u=sanitizeUrl(r.url_resolved||r.url||'');
if(!u)continue;
if(r.lastcheckok===0)continue;
if(isHttpsPage&&!u.startsWith('https://'))continue;
if(!isSupportedBroadcastCodec(r.codec))continue;
const br=Math.min(20,Math.round((Number(r.bitrate)||0)/16));
const pop=Math.min(18,Math.round(Math.log10(Math.max(10,(Number(r.clickcount)||0)+(Number(r.votes)||0)*3))*5));
const httpsBonus=u.startsWith('https://')?8:0;
upsertStation({
id:'rb_'+(r.stationuuid||uid()).slice(0,12),
name:scrubUserText(r.name||'Live Station').slice(0,56),
url:u,
band:`${(r.codec||'LIVE').toUpperCase()} ${r.bitrate?r.bitrate+'k':''}`.trim(),
mux:scrubUserText([r.country,r.state].filter(Boolean).join(', ')||'Live'),
cat:'Live Radio',
desc:scrubUserText((r.tags||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,4).join(' · ')||'Live Broadcast'),
icon:'📻',
engine:'stream'
},boost+br*0.35+pop+httpsBonus);
}
}
}
return Array.from(ranked.values()).sort((a,b)=>b._score-a._score).slice(0,maxCount);
}
async function searchWorldwideRadio(inpId='rbSearchInp'){
if(isAppOffline()){showToast('🔒 Switch to Online to search worldwide radio stations');return;}
const srcEl=document.getElementById(inpId)||document.getElementById('rbSearchInp')||document.getElementById('audioFsRadioSearchInp');
const q=scrubUserText(srcEl?.value||'').trim();
if(!q){showToast('Enter a station name, frequency, city, country, language, or genre');return;}
_rbSearching=true;_rbLastQuery=q;
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
if(state.activeTab==='audio')renderWorkspace();
_rbSearchResults=await _agenticRadioSweep(q,36);
_rbSearching=false;
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
if(state.activeTab==='audio')renderWorkspace();
showToast(_rbSearchResults.length?`📻 Found ${_rbSearchResults.length} live playable station${_rbSearchResults.length===1?'':'s'}`:'No live stations matched — try a city, genre, or simpler spelling');
}
function syncRadioSearchClearBtn(val,btnId='rbSearchClearBtn'){
_rbLastQuery=scrubUserText(val||'');
const show=!!(_rbLastQuery.trim()||_rbSearchResults.length||_rbSearching);
const b=document.getElementById(btnId);
if(b)b.style.display=show?'inline-flex':'none';
}
function clearRadioSearch(focusInpId='rbSearchInp'){
tactileTick('clear');
_rbLastQuery='';
_rbSearchResults=[];
_rbSearching=false;
try{
const map=_loadLiveFieldsMap();
let dirty=false;
for(const k of Object.keys(map)){
if(k.endsWith('::id:rbSearchInp')||k.endsWith('::id:audioFsRadioSearchInp')){delete map[k];dirty=true;}
}
if(dirty)_flushLiveFieldsMicroJournal();
}catch(e){}
if(state?.sessionResume?.activity)state.sessionResume.activity.rbLastQuery='';
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
if(state.activeTab==='audio')renderWorkspace();
setTimeout(()=>{
const el=document.getElementById(focusInpId)||document.getElementById('rbSearchInp')||document.getElementById('audioFsRadioSearchInp');
if(el){el.value='';try{el.focus({preventScroll:true});}catch(e){}}
},25);
announceSr('Radio search cleared');
showToast('📻 Radio search cleared');
}
function clearRadioPresetFilter(){
tactileTick('clear');
_radioPresetFilter='';
try{
const map=_loadLiveFieldsMap();
let dirty=false;
for(const k of Object.keys(map)){
if(k.endsWith('::id:radioPresetFilterInp')){delete map[k];dirty=true;}
}
if(dirty)_flushLiveFieldsMicroJournal();
}catch(e){}
const inp=document.getElementById('radioPresetFilterInp');
if(inp)inp.value='';
filterRadioPresetsSmooth('');
if(inp){try{inp.focus({preventScroll:true});}catch(e){}}
announceSr('Preset filter cleared');
}
function tuneDiscoveredStation(idx){const s=_rbSearchResults[idx];if(!s)return;_setActiveListenQueue('search_radio',_rbSearchResults,idx,'rb','Radio Search');state.audio.customStreams=state.audio.customStreams||[];if(!state.audio.customStreams.some(x=>x.id===s.id))state.audio.customStreams.unshift(s);saveState(false);playRadioStation(s.id,{preserveQueue:true});}
function addCustomRadioStream(){if(isAppOffline()){showToast('🔒 Switch to Online mode to play custom streams');return;}
const n=scrubUserText(document.getElementById('custRadName')?.value||'').trim();const rawU=document.getElementById('custRadUrl')?.value||'';const chk=evaluateFraudAndUrlSafety(rawU,{httpsOnly:true});const u=chk.ok?chk.clean:'';if(!n||!u){showToast(chk.ok?'Enter station name and valid https:// URL':('🛡️ '+chk.reason));return;}
const item={id:uid(),band:'WORLD',freq:107.5,mux:'Custom Stream',cat:'Global Ad-Free Radio',name:n,desc:'Custom Broadcast',icon:'🌐',url:u};state.audio.customStreams=state.audio.customStreams||[];state.audio.customStreams.unshift(item);saveState();playRadioStation(item.id);}
const _AUDIO_FILE_RE=/\.(mp3|m4a|aac|flac|wav|ogg|opus|webm|alac|aiff|aif|mp4|3gp|wma)$/i;
const _SKIP_SCAN_DIRS=new Set(['.git','node_modules','$recycle.bin','system volume information','.trash','.cache','__macosx','thumbs','appdata']);
const _localFileHandles=new Map(),_savedMusicDirHandles=new Map();
let _musicScanActive=false,_musicScanStatus='',_musicScanDirs=0,_musicScanFound=0,_musicGrabBooted=false;
function ensureMusicGrabberState(){if(!state.audio.musicGrabber||typeof state.audio.musicGrabber!=='object')state.audio.musicGrabber={folders:[],cachedTracks:[],filterQ:'',filterFolder:'all',sortBy:'recent',lastScanAt:''};const g=state.audio.musicGrabber;if(!Array.isArray(g.folders))g.folders=[];if(!Array.isArray(g.cachedTracks))g.cachedTracks=[];return g;}
function parseLocalAudioMeta(fileName,relPath='',rootName='Local Music',sizeBytes=0){const clean=scrubUserText(fileName||'Track'),ext=(clean.split('.').pop()||'mp3').toLowerCase();const base=clean.replace(/\.[^.]+$/,'').replace(/^\d{1,3}[\s._-]+/,'').trim()||clean.replace(/\.[^.]+$/,'');let artist='',title=base;const dIdx=base.indexOf(' - ');if(dIdx>1&&dIdx<base.length-3){artist=base.slice(0,dIdx).trim();title=base.slice(dIdx+3).trim();}const parts=String(relPath||'').split('/').filter(Boolean);const folder=parts.length>=2?parts[parts.length-2]:(rootName||'Local Music');const b=Math.max(0,Number(sizeBytes)||0);const sizeMB=b>=1048576?(b/1048576).toFixed(1)+' MB':(b>0?Math.max(1,Math.round(b/1024))+' KB':'Audio');return{title,artist,folder,ext,sizeBytes:b,sizeMB};}
function makeStableTrackId(folderId,relPath,sizeBytes){return'loc_'+fnv1aHash(`${folderId}|${relPath}|${sizeBytes}`);}
function syncMusicGrabberCache(){const g=ensureMusicGrabberState();g.cachedTracks=localTracks.slice(0,1500).map(t=>({id:t.id,name:t.name,title:t.title||t.name,artist:t.artist||'',album:t.album||'',year:t.year||'',duration:t.duration||'',folder:t.folder||'',rootName:t.rootName||'',folderId:t.folderId||'',relPath:t.relPath||'',ext:t.ext||'mp3',sizeBytes:t.sizeBytes||0,sizeMB:t.sizeMB||'Audio',addedAt:t.addedAt||Date.now(),remote:!!t.remote,remoteUrl:t.remote?(t.remoteUrl||t.url||''):'',grabbed:!!t.grabbed,downloadable:!!t.downloadable,hasBlob:!!t.hasBlob}));g.folders=[..._savedMusicDirHandles.values()].map(f=>({id:f.id,name:f.name,trackCount:f.trackCount||0,permission:f.permission||'prompt',lastScanAt:f.lastScanAt||''}));saveState(false);}
async function hydrateLocalTrackId3(tr){if(!tr||!tr.id||tr._id3Done)return;tr._id3Done=true;try{let fObj=_localFileHandles.get(tr.id);if(fObj&&typeof fObj.getFile==='function')fObj=await fObj.getFile();if(!fObj||typeof fObj.slice!=='function')return;const b=new Uint8Array(await fObj.slice(0,65536).arrayBuffer());if(b.length<20||b[0]!==0x49||b[1]!==0x44||b[2]!==0x33)return;const ver=b[3],tagSz=((b[6]&0x7F)<<21)|((b[7]&0x7F)<<14)|((b[8]&0x7F)<<7)|(b[9]&0x7F),lim=Math.min(b.length,10+tagSz);let off=10,title='',artist='',album='',year='';while(off+10<lim){const fid=String.fromCharCode(b[off],b[off+1],b[off+2],b[off+3]);if(!/^[A-Z0-9]{4}$/.test(fid))break;const fSz=ver===4?(((b[off+4]&0x7F)<<21)|((b[off+5]&0x7F)<<14)|((b[off+6]&0x7F)<<7)|(b[off+7]&0x7F)):((b[off+4]<<24)|(b[off+5]<<16)|(b[off+6]<<8)|b[off+7]);if(fSz<=0||off+10+fSz>lim)break;const body=b.subarray(off+10,off+10+fSz);if(fid==='TIT2'&&!title)title=scrubUserText(_decodeId3TextPayload(body));else if(fid==='TPE1'&&!artist)artist=scrubUserText(_decodeId3TextPayload(body));else if(fid==='TALB'&&!album)album=scrubUserText(_decodeId3TextPayload(body));else if((fid==='TDRC'||fid==='TYER')&&!year)year=scrubUserText(_decodeId3TextPayload(body)).slice(0,4);off+=10+fSz;if(title&&artist&&album&&year)break;}if(title||artist||album||year){if(title)tr.title=title;if(artist)tr.artist=artist;if(album)tr.album=album;if(year)tr.year=year;tr.name=tr.artist&&tr.title?`${tr.title} — ${tr.artist}`:(tr.title||tr.name);syncNowPlayingLite();if(state.activeTab==='audio'&&state.audioSub==='local')renderWorkspace();}}catch(e){}}
async function scanDirHandleRecursive(dirHandle,folderId,rootName,prefix='',depth=0,out=[]){if(depth>10||out.length>=3000)return out;_musicScanDirs++;if(_musicScanDirs%6===0){_musicScanStatus=`Scanning "${rootName}" · ${_musicScanDirs} folders · ${out.length} tracks...`;const el=document.getElementById('musicScanStatusTxt');if(el)el.textContent=_musicScanStatus;await yieldToMain();}try{for await(const[entryName,handle]of dirHandle.entries()){if(out.length>=3000)break;const lo=String(entryName||'').toLowerCase();if(handle.kind==='directory'){if(lo.startsWith('.')||_SKIP_SCAN_DIRS.has(lo))continue;await scanDirHandleRecursive(handle,folderId,rootName,prefix?`${prefix}/${entryName}`:entryName,depth+1,out);}else if(handle.kind==='file'&&_AUDIO_FILE_RE.test(entryName)){const rel=prefix?`${prefix}/${entryName}`:entryName;let sz=0,mod=Date.now();try{const fo=await handle.getFile();sz=fo.size||0;mod=fo.lastModified||Date.now();}catch(e){}const meta=parseLocalAudioMeta(entryName,rel,rootName,sz);const id=makeStableTrackId(folderId,rel,sz);_localFileHandles.set(id,handle);out.push({id,name:meta.artist?`${meta.title} — ${meta.artist}`:meta.title,title:meta.title,artist:meta.artist,folder:meta.folder,rootName,folderId,relPath:rel,ext:meta.ext,sizeBytes:meta.sizeBytes,sizeMB:meta.sizeMB,url:'',addedAt:mod,needsReconnect:false});_musicScanFound=out.length;}}}catch(e){}return out;}
function mergeScannedLocalTracks(folderId,scanned){const urlMap=new Map();localTracks.forEach(t=>{if(t.url)urlMap.set(t.id,t.url);});const kept=localTracks.filter(t=>t.folderId!==folderId);const seen=new Set(kept.map(t=>t.id));let added=0;for(const tr of scanned){if(seen.has(tr.id))continue;seen.add(tr.id);if(urlMap.has(tr.id))tr.url=urlMap.get(tr.id);kept.push(tr);added++;}localTracks=kept;return added;}
async function scanMusicFolderBatch(){if(_musicScanActive){showToast('Folder scan already in progress...');return;}if(typeof window.showDirectoryPicker==='function'){try{const dirHandle=await window.showDirectoryPicker({id:'morndel_music_grabber',startIn:'music',mode:'read'});if(!dirHandle)return;let folderId='fld_'+uid();for(const[fid,rec]of _savedMusicDirHandles.entries()){try{if(rec.handle&&await rec.handle.isSameEntry(dirHandle)){folderId=fid;break;}}catch(e){}}const rootName=scrubUserText(dirHandle.name||'Music Folder');_musicScanActive=true;_musicScanDirs=0;_musicScanFound=0;_musicScanStatus=`Scanning "${rootName}" for music...`;renderWorkspace();const scanned=await scanDirHandleRecursive(dirHandle,folderId,rootName);mergeScannedLocalTracks(folderId,scanned);const stamp=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});const rec={id:folderId,name:rootName,handle:dirHandle,permission:'granted',lastScanAt:stamp,trackCount:scanned.length};_savedMusicDirHandles.set(folderId,rec);await idbSaveMusicFolderHandle(rec);ensureMusicGrabberState().lastScanAt=stamp;_musicScanActive=false;_musicScanStatus='';syncMusicGrabberCache();tactileTick('done');renderWorkspace();showToast(`📂 Batch Grab loaded ${scanned.length} track(s) from "${rootName}"`);return;}catch(err){_musicScanActive=false;_musicScanStatus='';if(err&&err.name==='AbortError')return;}}const fb=document.getElementById('musicFolderFallbackInp');if(fb)fb.click();else showToast('Select a folder using the folder picker');}
async function rescanAllMusicFolders(allowPrompt=true){if(_musicScanActive)return;if(!_savedMusicDirHandles.size){const saved=await idbLoadMusicFolderHandles();saved.forEach(r=>{if(r.id===_SAVE_DIR_HANDLE_ID||r.kind==='save_target'){if(r.handle)_grabSaveDirHandle=r.handle;}else _savedMusicDirHandles.set(r.id,r);});}if(!_savedMusicDirHandles.size){if(allowPrompt)scanMusicFolderBatch();return;}_musicScanActive=true;_musicScanDirs=0;_musicScanFound=0;let total=0,dirs=0;for(const[fid,rec]of _savedMusicDirHandles.entries()){if(!rec.handle)continue;let perm='prompt';try{perm=await rec.handle.queryPermission({mode:'read'});if(perm!=='granted'&&allowPrompt)perm=await rec.handle.requestPermission({mode:'read'});}catch(e){perm='denied';}rec.permission=perm;if(perm==='granted'){_musicScanStatus=`Rescanning "${rec.name}"...`;const scanned=await scanDirHandleRecursive(rec.handle,fid,rec.name);mergeScannedLocalTracks(fid,scanned);rec.trackCount=scanned.length;rec.lastScanAt=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});await idbSaveMusicFolderHandle(rec);total+=scanned.length;dirs++;}}_musicScanActive=false;_musicScanStatus='';if(dirs>0)ensureMusicGrabberState().lastScanAt=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});syncMusicGrabberCache();if(state.activeTab==='audio')renderWorkspace();if(allowPrompt&&dirs>0)showToast(`📂 Rescanned ${dirs} folder(s) · ${total} tracks ready`);}
async function removeSavedMusicFolder(folderId){_savedMusicDirHandles.delete(folderId);await idbDeleteMusicFolderHandle(folderId);localTracks.forEach(t=>{if(t.folderId===folderId){if(t.url&&t.url.startsWith('blob:'))try{URL.revokeObjectURL(t.url);}catch(e){}_localFileHandles.delete(t.id);}});localTracks=localTracks.filter(t=>t.folderId!==folderId);syncMusicGrabberCache();renderWorkspace();showToast('Removed scanned music folder');}
async function autoPreloadMusicFoldersOnBoot(){if(_musicGrabBooted)return;_musicGrabBooted=true;const g=ensureMusicGrabberState();await hydrateAllPersistedMusicBlobs();const saved=await idbLoadMusicFolderHandles();if(!saved.length)return;let anyGranted=false;for(const rec of saved){if(rec.id===MD_FS_HANDLE_ID)continue;if(rec.id===_SAVE_DIR_HANDLE_ID||rec.kind==='save_target'){if(rec.handle){_grabSaveDirHandle=rec.handle;g.saveFolderName=rec.name||g.saveFolderName||'Music';}continue;}_savedMusicDirHandles.set(rec.id,rec);try{if(rec.handle&&typeof rec.handle.queryPermission==='function'){const p=await rec.handle.queryPermission({mode:'read'});rec.permission=p;if(p==='granted')anyGranted=true;}}catch(e){}}if(anyGranted)await rescanAllMusicFolders(false);}
function ingestFileListBatch(fileList,rootLabel='Batch Import'){const files=Array.from(fileList||[]).filter(f=>f&&(_AUDIO_FILE_RE.test(f.name||'')||String(f.type||'').startsWith('audio/')));if(!files.length){showToast('No supported audio files found in selection');return 0;}const firstPath=String(files[0].webkitRelativePath||'');const inferredRoot=firstPath.includes('/')?firstPath.split('/')[0]:rootLabel;const folderId='batch_'+fnv1aHash(inferredRoot);let added=0,firstIdx=-1;for(const f of files){const rel=f.webkitRelativePath||f.name;const meta=parseLocalAudioMeta(f.name,rel,inferredRoot,f.size);const id=makeStableTrackId(folderId,rel,f.size);if(localTracks.some(x=>x.id===id))continue;_localFileHandles.set(id,f);const objU=URL.createObjectURL(f);_mdMediaObjectUrls.set(id,objU);const tr={id,name:meta.artist?`${meta.title} — ${meta.artist}`:meta.title,title:meta.title,artist:meta.artist,folder:meta.folder,rootName:inferredRoot,folderId,relPath:rel,ext:meta.ext,sizeBytes:meta.sizeBytes,sizeMB:meta.sizeMB,url:objU,addedAt:f.lastModified||Date.now(),needsReconnect:false,hasBlob:true};localTracks.push(tr);idbSaveMediaBlob(id,f,{name:tr.name,mime:f.type||''}).catch(()=>{});if(firstIdx<0)firstIdx=localTracks.length-1;added++;}syncMusicGrabberCache();if(state.activeTab==='audio')renderWorkspace();if(added){tactileTick('done');showToast(`🎵 Added ${added} track(s) from ${inferredRoot}`);if(firstIdx>=0&&!isAnyAudioLive())playLocalTrack(firstIdx);}return added;}
function handleLocalMusicPick(ev){ingestFileListBatch(ev?.target?.files,'Selected Files');if(ev?.target)ev.target.value='';}
function handleLocalFolderInputFallback(ev){ingestFileListBatch(ev?.target?.files,'Scanned Folder');if(ev?.target)ev.target.value='';}
async function handleLocalMusicDrop(ev){ev.preventDefault();ev.currentTarget?.classList.remove('over');const dt=ev.dataTransfer;if(!dt)return;const items=Array.from(dt.items||[]);const collected=[];const walkEntry=entry=>new Promise(resolve=>{if(!entry){resolve();return;}if(entry.isFile){entry.file(f=>{if(_AUDIO_FILE_RE.test(f.name||'')||String(f.type||'').startsWith('audio/'))collected.push(f);resolve();},()=>resolve());}else if(entry.isDirectory){const rdr=entry.createReader();const readBatch=()=>rdr.readEntries(async entries=>{if(!entries.length){resolve();return;}for(const en of entries)await walkEntry(en);readBatch();},()=>resolve());readBatch();}else resolve();});if(items.some(it=>typeof it.webkitGetAsEntry==='function')){_musicScanActive=true;_musicScanStatus='Reading dropped folders & audio files...';renderWorkspace();for(const it of items){const en=it.webkitGetAsEntry&&it.webkitGetAsEntry();if(en)await walkEntry(en);}_musicScanActive=false;_musicScanStatus='';if(collected.length)ingestFileListBatch(collected,'Dropped Folder');else{renderWorkspace();showToast('No audio files found in dropped folder');}}else{ingestFileListBatch(dt.files,'Dropped Files');}}
function getFilteredLocalTracks(){const g=ensureMusicGrabberState(),favs=ensureFavTrackIds(),q=String(g.filterQ||'').trim().toLowerCase(),fld=g.filterFolder||'all',sortBy=g.sortBy||'recent';let list=localTracks.map((t,idx)=>({t,idx})).filter(({t})=>{if(fld==='__favs__'){if(!favs.includes(t.id))return false;}else if(fld!=='all'&&(t.folder||t.rootName||'Local')!==fld)return false;if(!q)return true;return `${t.name||''} ${t.artist||''} ${t.folder||''} ${t.ext||''}`.toLowerCase().includes(q);});if(sortBy==='name')list.sort((a,b)=>(a.t.name||'').localeCompare(b.t.name||''));else if(sortBy==='artist')list.sort((a,b)=>(a.t.artist||a.t.name||'').localeCompare(b.t.artist||b.t.name||''));else if(sortBy==='folder')list.sort((a,b)=>(a.t.folder||'').localeCompare(b.t.folder||''));else list.sort((a,b)=>(b.t.addedAt||0)-(a.t.addedAt||0));return list;}
function shuffleLocalMusic(){if(!localTracks.length){showToast('Scan a folder or load music first');return;}const filt=(typeof getFilteredLocalTracks==='function')?getFilteredLocalTracks():[];const pool=filt.length?filt.map(x=>x.t):localTracks.slice();for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const tmp=pool[i];pool[i]=pool[j];pool[j]=tmp;}_setActiveListenQueue('local',pool,0,'shuffle','Shuffled Library');const li=localTracks.findIndex(x=>x&&x.id===pool[0].id);playLocalTrack(li>=0?li:0,{preserveQueue:true});}
function clearLocalMusicLibrary(){if(!localTracks.length)return;const prev=localTracks.slice();localTracks=[];activeLocalIdx=-1;localPlayingIntent=false;const lEl=document.getElementById('localAudioEl');if(lEl)lEl.pause();syncMusicGrabberCache();syncNowPlayingLite();renderWorkspace();let undone=false;showToast('Cleared My Music list',()=>{undone=true;localTracks=prev;syncMusicGrabberCache();renderWorkspace();});setTimeout(()=>{if(!undone&&!localTracks.length)idbClearAllMediaBlobs().catch(()=>{});},5500);}
let _activeLocalBus='cors';
function getActiveLocalEl(){return document.getElementById(_activeLocalBus==='direct'?'radioAudioDirectEl':'localAudioEl');}
async function playLocalTrack(idx,opts={}){
const t=localTracks[idx],lEl=document.getElementById('localAudioEl'),rEl=document.getElementById('radioAudioEl'),r2=document.getElementById('radioAudioDirectEl');
if(!t||!lEl)return;
if(!opts.preserveQueue){
const filt=(typeof getFilteredLocalTracks==='function')?getFilteredLocalTracks():[];
const qItems=filt.length?filt.map(x=>x.t):localTracks.slice();
const fIdx=qItems.findIndex(x=>x&&x.id===t.id);
const mg=(typeof ensureMusicGrabberState==='function')?ensureMusicGrabberState():{};
_setActiveListenQueue('local',qItems,fIdx>=0?fIdx:idx,mg.filterFolder||'local',mg.filterFolder==='__favs__'?'Saved Songs':'My Music');
}
if(!t.url){
if(t.remote&&t.remoteUrl){t.url=t.remoteUrl;t.needsReconnect=false;}
if(!t.url){
const storedBlob=await idbLoadMediaBlob(t.id);
if(storedBlob){
const bu=URL.createObjectURL(storedBlob);
_mdMediaObjectUrls.set(t.id,bu);
_localFileHandles.set(t.id,storedBlob);
t.url=bu;t.needsReconnect=false;t.hasBlob=true;
}
}
if(!t.url){
let h=_localFileHandles.get(t.id);
if(!h&&t.folderId){await rescanAllMusicFolders(true);h=_localFileHandles.get(t.id);}
if(h){try{const f=typeof h.getFile==='function'?await h.getFile():h;t.url=URL.createObjectURL(f);t.needsReconnect=false;idbSaveMediaBlob(t.id,f,{name:t.name,mime:f.type||''}).catch(()=>{});}catch(e){showToast('Tap Rescan Folders to reconnect this local track');return;}}
else{showToast('Tap Rescan Folders to reconnect this local track');return;}
}
}
if(rEl)rEl.pause();if(r2)r2.pause();if(lEl)lEl.pause();
clearStreamWatchdog();stopLiveMetadataMonitor();destroyActiveHls();stopRfStatic();
radioNoSignal=false;radioPlaying=false;activeLocalIdx=idx;localPlayingIntent=true;_activeLocalBus='cors';
if(typeof recordAudioResumePoint==='function')recordAudioResumePoint('local',{trackId:t.id,title:t.title||t.name||'Track',artist:t.artist||t.folder||'',album:t.album||'',remote:!!t.remote,url:t.remote?(t.remoteUrl||t.url||''):'',timeSec:0,wasPlaying:true});
hydrateLocalTrackId3(t);syncAllAudioWindows();ensureAudio();
const _resumeSeekSec=(typeof _pendingAudioResumeSeekSec==='number'&&_pendingAudioResumeSeekSec>1&&_pendingAudioResumeTrackId===t.id)?_pendingAudioResumeSeekSec:0;
if(_resumeSeekSec>0){_pendingAudioResumeSeekSec=0;_pendingAudioResumeTrackId='';lEl.addEventListener('loadedmetadata',()=>{try{if(Number.isFinite(lEl.duration)&&_resumeSeekSec<lEl.duration-1.5)lEl.currentTime=_resumeSeekSec;}catch(e){}},{once:true});}
const tryPlayOn=(el,busName)=>new Promise(resolve=>{
let done=false;
const finish=ok=>{if(done)return;done=true;clearTimeout(tid);el.removeEventListener('playing',onOk);el.removeEventListener('canplay',onOk);el.removeEventListener('error',onErr);resolve(ok);};
const onOk=()=>finish(true);
const onErr=()=>finish(false);
const tid=setTimeout(()=>finish(!el.paused&&el.readyState>=2),t.remote?5500:3500);
el.addEventListener('playing',onOk,{once:true});
el.addEventListener('canplay',onOk,{once:true});
el.addEventListener('error',onErr,{once:true});
try{
el.src=t.url;
if(busName==='direct'){const _lv=_readAudioMasterVol(),_lg=_computeEffectiveAudioGainMult().totalMult;el.volume=_lv<=0.001?0:Math.max(0,Math.min(1,_lv*Math.min(2.5,_lg)));}else if(localMediaSrc){el.volume=1;}
const p=el.play();
if(p&&typeof p.catch==='function')p.catch(()=>finish(false));
}catch(e){finish(false);}
});
if(state.activeTab==='audio'){if(!patchAudioSearchUiInPlace())renderWorkspace();}
let ok=await tryPlayOn(lEl,'cors');
if(!ok&&t.remote&&r2&&activeLocalIdx===idx&&localPlayingIntent){
try{lEl.pause();lEl.removeAttribute('src');lEl.load();}catch(e){}
_activeLocalBus='direct';
ok=await tryPlayOn(r2,'direct');
}
if(!ok&&activeLocalIdx===idx){
localPlayingIntent=false;syncAllAudioWindows();
showToast('Could not start playback for this stream — trying another version is recommended');
}else if(ok&&activeLocalIdx===idx){
syncAllAudioWindows();
if(state.activeTab==='audio'){if(!patchAudioSearchUiInPlace())renderWorkspace();}
}
}
const _SAVE_DIR_HANDLE_ID='morndel_save_music_dir';
let _grabSaveDirHandle=null;
let _grabCue={open:false,status:'idle',stationId:'',stationName:'',detectedQuery:'',queryInput:'',matches:[],selectedIdx:0,prefetchedBlob:null,prefetchedUrl:'',prefetching:false,saving:false,savedFilename:'',djBrief:'',token:0};
function getMusicSaveFolderLabel(){
const g=ensureMusicGrabberState();
return(_grabSaveDirHandle&&_grabSaveDirHandle.name)||g.saveFolderName||'Music (Default)';
}
async function chooseDefaultMusicSaveFolder(){
if(typeof window.showDirectoryPicker!=='function'){
showToast('📁 Your browser saves directly to your default Music / Downloads folder + My Music');
return false;
}
try{
const dirHandle=await window.showDirectoryPicker({id:_SAVE_DIR_HANDLE_ID,startIn:'music',mode:'readwrite'});
if(!dirHandle)return false;
_grabSaveDirHandle=dirHandle;
const g=ensureMusicGrabberState();
g.saveFolderName=scrubUserText(dirHandle.name||'Music');
await idbSaveMusicFolderHandle({id:_SAVE_DIR_HANDLE_ID,name:g.saveFolderName,handle:dirHandle,kind:'save_target'});
saveState();
tactileTick('done');
if(state.activeTab==='audio')renderWorkspace();
showToast(`📁 Save folder set to "${g.saveFolderName}" — one-tap saves will write directly here`);
return true;
}catch(err){
if(err&&err.name!=='AbortError')showToast('Could not select folder — using default Music / Downloads folder');
return false;
}
}
async function resetDefaultMusicSaveFolder(){
_grabSaveDirHandle=null;
const g=ensureMusicGrabberState();
g.saveFolderName='Music (Default)';
await idbDeleteMusicFolderHandle(_SAVE_DIR_HANDLE_ID);
saveState();
if(state.activeTab==='audio')renderWorkspace();
showToast('📁 Save folder reset to Music (Default)');
}
function _cleanAudioFilename(artist,title,ext='m4a'){
const base=(artist&&title&&_normSearchStr(artist)!==_normSearchStr(title))?`${artist} - ${title}`:(title||artist||'MORNDEL-Track');
const safe=scrubUserText(base).replace(/[^a-z0-9\-_ &()]+/gi,'').replace(/\s+/g,' ').trim().slice(0,78)||'MORNDEL-Track';
return `${safe}.${String(ext||'m4a').replace(/[^a-z0-9]/gi,'').toLowerCase()||'m4a'}`;
}
async function saveAudioBlobToMusicFolder(blob,fname,meta={}){
const g=ensureMusicGrabberState();
let writtenDirect=false,folderLabel=getMusicSaveFolderLabel(),fileHandle=null;
if(!_grabSaveDirHandle){
try{
const allH=await idbLoadMusicFolderHandles();
const found=allH.find(h=>h&&(h.id===_SAVE_DIR_HANDLE_ID||h.kind==='save_target')&&h.handle);
if(found)_grabSaveDirHandle=found.handle;
}catch(e){}
}
if(_grabSaveDirHandle&&typeof _grabSaveDirHandle.getFileHandle==='function'){
try{
let perm='prompt';
if(typeof _grabSaveDirHandle.queryPermission==='function')perm=await _grabSaveDirHandle.queryPermission({mode:'readwrite'});
if(perm!=='granted'&&typeof _grabSaveDirHandle.requestPermission==='function')perm=await _grabSaveDirHandle.requestPermission({mode:'readwrite'});
if(perm==='granted'){
fileHandle=await _grabSaveDirHandle.getFileHandle(fname,{create:true});
const ws=await fileHandle.createWritable();
await ws.write(blob);
await ws.close();
writtenDirect=true;
folderLabel=_grabSaveDirHandle.name||g.saveFolderName||'Music';
}
}catch(e){writtenDirect=false;}
}
const objUrl=URL.createObjectURL(blob);
const ext=(fname.split('.').pop()||meta.ext||'m4a').toLowerCase();
const sizeMB=blob.size>=1048576?(blob.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(blob.size/1024))+' KB';
const id='grab_'+uid();
_mdMediaObjectUrls.set(id,objUrl);
_localFileHandles.set(id,fileHandle||blob);
const displayName=meta.artist&&meta.title?`${meta.title} — ${meta.artist}`:fname.replace(/\.[^.]+$/,'');
const persistedBlob=await idbSaveMediaBlob(id,blob,{name:displayName,mime:blob.type||''});
if(!localTracks.some(t=>t.name===displayName&&t.sizeBytes===blob.size)){
localTracks.unshift({id,name:displayName,title:meta.title||displayName,artist:meta.artist||'',folder:writtenDirect?folderLabel:'Grabbed Music',rootName:writtenDirect?folderLabel:'Grabbed Music',folderId:writtenDirect?_SAVE_DIR_HANDLE_ID:'grabbed_music',ext,sizeBytes:blob.size,sizeMB,url:objUrl,addedAt:Date.now(),remote:false,grabbed:true,downloadable:true,hasBlob:persistedBlob,needsReconnect:false});
if(activeLocalIdx>=0)activeLocalIdx++;
syncMusicGrabberCache();
}
if(!writtenDirect){
const a=document.createElement('a');
a.href=objUrl;a.download=fname;
document.body.appendChild(a);a.click();document.body.removeChild(a);
}
return{writtenDirect,folderLabel,fname,sizeMB,objUrl};
}
async function _prefetchGrabCueBlob(tr,token){
_grabCue.prefetchedBlob=null;_grabCue.prefetchedUrl='';_grabCue.prefetching=false;
if(!tr||token!==_grabCue.token)return;
_grabCue.prefetching=true;
try{
const url=await resolveTrackStreamUrl(tr);
if(!url||token!==_grabCue.token){_grabCue.prefetching=false;return;}
_grabCue.prefetchedUrl=url;
const res=await secureEgressFetch(url,{kind:'media',timeoutMs:12000});
if(res&&res.ok&&token===_grabCue.token){
const blob=await res.blob();
if(blob&&blob.size>1024&&token===_grabCue.token){
_grabCue.prefetchedBlob=blob;
}
}
}catch(e){}
if(token===_grabCue.token){
_grabCue.prefetching=false;
if(state.activeTab==='audio'&&state.audioSub==='radio')renderWorkspace();
}
}
function _buildActiveTuneSearchQuery(st){
const bf=resolveBroadcastFields(st);
const liveM=_liveBroadcastMetaCache.get(st.id)||null;
const liveSong=(liveM&&liveM.song)||'';
const liveArtist=(liveM&&liveM.artist)||'';
const isGenericSong=!liveSong||_normSearchStr(liveSong)===_normSearchStr(st.desc||'')||_normSearchStr(liveSong)===_normSearchStr(st.name||'');
if(!isGenericSong&&liveArtist&&_normSearchStr(liveArtist)!==_normSearchStr(st.name||'')){
return `${liveArtist} - ${liveSong}`;
}
if(!isGenericSong)return liveSong;
if(bf.song&&_normSearchStr(bf.song)!==_normSearchStr(st.desc||'')&&_normSearchStr(bf.song)!==_normSearchStr(st.name||'')){
return bf.artist&&_normSearchStr(bf.artist)!==_normSearchStr(st.name||'')?`${bf.artist} - ${bf.song}`:bf.song;
}
return `${st.name||bf.station||''} ${st.moodTag||''}`.trim();
}
function onTopBarGrabTap(){
if(_grabCue.status==='ready'&&_grabCue.matches.length&&_grabCue.stationId===state.audio.activeStationId){
grabNowSaveCued();
return;
}
triggerGrabNowCue();
}
async function triggerGrabNowCue(customQuery=null){
if(isAppOffline()){showToast('🔒 Switch to Online to search & cue live tunes');return;}
const st=getActiveStation();
const rEl=getActiveRadioEl();
const isRadLive=radioPlaying||!!_pureHlsState.active||(rEl&&!rEl.paused);
if(!customQuery&&!isRadLive){
showToast('▶ Tune in to a live station first, then tap Grab Now');
return;
}
const token=++_grabCue.token;
const activeUrl=_rxStats.lastUrl||state.audio.healedUrls?.[st.id]||st.url||'';
_grabCue={open:true,status:'searching',stationId:st.id,stationName:st.name||'Live Radio',detectedQuery:customQuery||'',queryInput:customQuery||'',matches:[],selectedIdx:0,prefetchedBlob:null,prefetchedUrl:'',prefetching:false,saving:false,savedFilename:'',djBrief:'',token};
syncNowPlayingLite();
if(state.activeTab==='audio')renderWorkspace();
let query=scrubUserText(customQuery||'').trim();
if(!query){
showToast(`🔍 Identifying live tune on ${st.name}...`);
await fetchLiveStationNowPlaying(st,activeUrl).catch(()=>{});
if(token!==_grabCue.token)return;
query=_buildActiveTuneSearchQuery(st);
}
_grabCue.detectedQuery=query;
_grabCue.queryInput=query;
if(state.activeTab==='audio')renderWorkspace();
const res=await searchMusicCatalog(query,{silentUi:true,stayInTab:true});
if(token!==_grabCue.token)return;
const combined=[...(res?.primaryTracks||[]),...(res?.predictiveTracks||[])];
const matches=combined.slice(0,6);
_grabCue.matches=matches;
_grabCue.selectedIdx=0;
_grabCue.djBrief=res?.djBrief||'';
_grabCue.status=matches.length?'ready':'empty';
syncNowPlayingLite();
if(state.activeTab==='audio')renderWorkspace();
if(matches.length){
const top=matches[0];
tactileTick('done');
showToast(`⚡ Cued "${top.title} — ${top.artist}" — tap Save to Music for instant download`);
_prefetchGrabCueBlob(top,token);
}else{
showToast(`No exact match for "${query}" — refine the tune name in Grab Now`);
}
}
function selectGrabCueMatch(idx){
if(!_grabCue.matches[idx])return;
_grabCue.selectedIdx=idx;
_grabCue.savedFilename='';
tactileTick('tap');
const tr=_grabCue.matches[idx];
_prefetchGrabCueBlob(tr,_grabCue.token);
syncNowPlayingLite();
if(state.activeTab==='audio')renderWorkspace();
}
async function grabNowSaveCued(){
const tr=_grabCue.matches[_grabCue.selectedIdx];
if(!tr){triggerGrabNowCue();return;}
if(_grabCue.saving)return;
_grabCue.saving=true;
syncNowPlayingLite();
if(state.activeTab==='audio')renderWorkspace();
const fname=_cleanAudioFilename(tr.artist,tr.title,tr.ext||'m4a');
let blob=_grabCue.prefetchedBlob;
let url=_grabCue.prefetchedUrl;
try{
if(!blob){
url=url||await resolveTrackStreamUrl(tr);
if(!url)throw new Error('no_url');
const resp=await secureEgressFetch(url,{kind:'media',timeoutMs:16000});
if(!resp.ok)throw new Error('http_'+resp.status);
blob=await resp.blob();
}
const saved=await saveAudioBlobToMusicFolder(blob,fname,{title:tr.title,artist:tr.artist,ext:tr.ext||'m4a'});
_grabCue.saving=false;
_grabCue.savedFilename=saved.fname;
tactileTick('done');
syncNowPlayingLite();
if(state.activeTab==='audio')renderWorkspace();
showToast(saved.writtenDirect?`✅ Saved "${saved.fname}" directly to ${saved.folderLabel} & My Music`:`✅ Downloaded "${saved.fname}" (${saved.sizeMB}) → ${saved.folderLabel} & My Music`);
}catch(e){
_grabCue.saving=false;
syncNowPlayingLite();
if(state.activeTab==='audio')renderWorkspace();
if(url){
const a=document.createElement('a');a.href=url;a.download=fname;a.target='_blank';a.rel='noopener noreferrer';
document.body.appendChild(a);a.click();document.body.removeChild(a);
showToast(`⬇ Opened direct download for "${fname}"`);
}else{
showToast('Could not retrieve downloadable audio for this version — try an alternate match');
}
}
}
async function previewGrabCueMatch(){
const tr=_grabCue.matches[_grabCue.selectedIdx];
if(!tr)return;
const url=_grabCue.prefetchedUrl||await resolveTrackStreamUrl(tr);
if(!url){showToast('Preview unavailable for this match');return;}
const label=`${tr.title} — ${tr.artist}`;
let existing=localTracks.findIndex(x=>x.url===url);
if(existing<0){
localTracks.unshift({id:tr.id,name:label,title:tr.title,artist:tr.artist,folder:'Grabbed Preview',ext:tr.ext||'m4a',sizeMB:tr.duration||'Audio',url,remoteUrl:url,addedAt:Date.now(),remote:true,needsReconnect:false});syncMusicGrabberCache();
existing=0;
}
playLocalTrack(existing);
}
function closeGrabCue(){
_grabCue.token++;
_grabCue={open:false,status:'idle',stationId:'',stationName:'',detectedQuery:'',queryInput:'',matches:[],selectedIdx:0,prefetchedBlob:null,prefetchedUrl:'',prefetching:false,saving:false,savedFilename:'',djBrief:'',token:_grabCue.token};
syncNowPlayingLite();
if(state.activeTab==='audio')renderWorkspace();
}
function renderGrabCueDockHtml(){
if(!_grabCue.open)return'';
const cur=_grabCue.matches[_grabCue.selectedIdx]||null;
const folderLbl=getMusicSaveFolderLabel();
const hasCustomDir=!!_grabSaveDirHandle||folderLbl!=='Music (Default)';
return `<div class="grab-cue-card"><div class="between"><div class="row" style="gap:6px"><span style="font-size:12.5px;font-weight:850;color:var(--accent)">⚡ Grab Now — One-Tap Cue</span><span class="badge ${_grabCue.status==='ready'?'b-green':(_grabCue.status==='searching'?'b-indigo':'b-warm')}">${_grabCue.status==='searching'?'Searching...':(_grabCue.status==='ready'?( _grabCue.prefetchedBlob?'Instant Ready':'Cued'):'Refine Tune')}</span>${_grabCue.savedFilename?`<span class="badge b-green">✓ Saved</span>`:''}</div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 7px;font-size:11px" data-action="d48" title="View full synced results in Search">🔍 Full Search (${_musicTrackResults.length})</button><button type="button" class="btn btn-icon btn-ghost" style="width:24px;height:24px;min-height:24px" data-action="d49" aria-label="Close Grab Cue">✕</button></div></div>`
+`<form class="qa-inline-bar" data-on-submit="d50"><input id="grabCueRefineInp" class="input input-sm" value="${esc(_grabCue.queryInput||_grabCue.detectedQuery)}" placeholder="Tune playing now (edit title, artist, or lyric to re-cue)..."><button type="submit" class="btn btn-sm btn-soft" style="min-height:32px">${_grabCue.status==='searching'?'...':'↻ Re-Cue'}</button></form>`
+(cur?`<div class="between" style="padding:9px 11px;border-radius:11px;background:var(--bg);border:1px solid var(--border);gap:10px"><div class="row" style="gap:9px;flex-wrap:nowrap;min-width:0;flex:1">${cur.artwork?`<img src="${esc(cur.artwork)}" alt="" class="track-art-thumb">`:`<div class="track-art-thumb">🎵</div>`}<div style="min-width:0;flex:1"><div style="font-weight:850;font-size:13.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(cur.title)}</div><div style="font-size:11.6px;color:var(--text-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(cur.artist)}${cur.album?' · '+esc(cur.album):''}</div><div class="row" style="gap:4px;margin-top:2px">${cur.year?`<span class="badge b-muted mono" style="font-size:9.8px">${esc(cur.year)}</span>`:''}${cur.duration?`<span class="badge b-accent mono" style="font-size:9.8px">${esc(cur.duration)}</span>`:''}${_grabCue.prefetchedBlob?`<span class="badge b-green" style="font-size:9.8px">⚡ Pre-loaded</span>`:''}</div></div></div><div class="row" style="gap:5px;flex-shrink:0"><button type="button" class="btn btn-sm grab-ready-btn" data-action="d51">${_grabCue.saving?'💾 Saving...':'⬇ Save to Music'}</button><button type="button" class="btn btn-sm" data-action="d52" title="Preview cued tune">▶ Preview</button></div></div>`:(_grabCue.status==='searching'?`<div style="font-size:12px;color:var(--text-muted);padding:4px 2px">Scanning live track details &amp; syncing with Power Search...</div>`:`<div style="font-size:12px;color:var(--text-muted);padding:4px 2px">Type the artist, song, or a lyric fragment above and press <b>↻ Re-Cue</b> to retrieve it.</div>`))
+(_grabCue.matches.length>1?`<div class="row" style="gap:4px"><span style="font-size:10.5px;font-weight:800;color:var(--text-muted)">VERSIONS:</span>${_grabCue.matches.map((m,i)=>`<button type="button" class="grab-alt-chip ${i===_grabCue.selectedIdx?'active':''}" data-action="d53" data-a0="${i}" title="${esc(m.title)} — ${esc(m.artist)}">${i+1}. ${esc(m.title)} · ${esc(m.artist)}</button>`).join('')}</div>`:'')
+`<div class="between" style="font-size:11.2px;color:var(--text-muted);padding-top:4px;border-top:1px solid var(--border)"><span>📁 <b>Save Folder:</b> ${esc(folderLbl)}</span><div class="row" style="gap:4px"><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 8px;font-size:11px" data-action="d54">⚙ Change Folder</button>${hasCustomDir?`<button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 7px;font-size:10.8px" data-action="d55">Reset Default</button>`:''}</div></div></div>`;
}
function makeNoiseBuf(ctx,kind){const len=ctx.sampleRate*3,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);let last=0,b0=0,b1=0,b2=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;if(kind==='brown'){last=(last+0.02*w)/1.02;d[i]=last*3.1;}else{b0=0.997*b0+w*0.029;b1=0.985*b1+w*0.032;b2=0.950*b2+w*0.048;d[i]=(b0+b1+b2+w*0.05)*1.45;}}
return buf;}
function setMixVal(id,val){if((id==='binaural'||id==='drone432')&&Number(val)>0.01&&state.driveMode){showToast('🚗 Alpha/Theta & ambient drones stay paused during Driving Mode for road safety');return;}const v=Math.max(0,Math.min(1,Number(val)||0));state.audio.mix[id]=v;const ctx=ensureAudio();if(ctx){if(v<=0.01){if(mixNodes[id]){const e=mixNodes[id];delete mixNodes[id];try{e.gain.gain.setTargetAtTime(0.0001,ctx.currentTime,0.08);setTimeout(()=>e.nodes.forEach(n=>{try{n.stop();n.disconnect();}catch(x){}}),180);}catch(x){}}}else if(mixNodes[id])mixNodes[id].gain.gain.setTargetAtTime(v*0.42,ctx.currentTime,0.09);else{const g=ctx.createGain();g.gain.setValueAtTime(0.0001,ctx.currentTime);g.gain.linearRampToValueAtTime(v*0.42,ctx.currentTime+0.25);g.connect(preampNode);const nodes=[];if(['rain','brown','ocean','wind'].includes(id)){const src=ctx.createBufferSource();src.buffer=makeNoiseBuf(ctx,id==='brown'?'brown':'pink');src.loop=true;const f=ctx.createBiquadFilter();f.type=(id==='rain'||id==='wind')?'bandpass':'lowpass';f.frequency.value=id==='rain'?1050:(id==='wind'?620:(id==='brown'?300:460));if(id==='ocean'||id==='wind'){const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=id==='ocean'?0.1:0.16;lg.gain.value=230;lfo.connect(lg);lg.connect(f.frequency);lfo.start();nodes.push(lfo);}
src.connect(f);f.connect(g);src.start();nodes.push(src);}else if(id==='drone432'){[144,216,432].forEach((freq,i)=>{const o=ctx.createOscillator(),og=ctx.createGain();o.type='sine';o.frequency.value=freq;og.gain.value=i===1?0.15:0.08;o.connect(og);og.connect(g);o.start();nodes.push(o);});}else if(id==='binaural'){const m=ctx.createChannelMerger(2),l=ctx.createOscillator(),r=ctx.createOscillator(),bg=ctx.createGain();l.frequency.value=216;r.frequency.value=226;bg.gain.value=0.16;l.connect(m,0,0);r.connect(m,0,1);m.connect(bg);bg.connect(g);l.start();r.start();nodes.push(l,r);}
mixNodes[id]={gain:g,nodes};}}
const _mPct=Math.round(v*100)+'%';document.querySelectorAll(`[data-mix-lbl="${id}"]`).forEach(el=>{el.textContent=_mPct;});document.querySelectorAll(`[data-mix-slider="${id}"]`).forEach(el=>{if(document.activeElement!==el)el.value=String(v);const row=el.closest('.item-row');if(row){row.style.borderColor=v>0.01?'var(--accent)':'';row.style.background=v>0.01?'var(--accent-soft)':'';}});syncNowPlayingLite();saveState(false);}
function setMasterVol(val){const n=Number(val);state.audio.masterVol=Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;syncAudioDspChain();if(typeof syncNativeAndroidMedia3Vol==='function')syncNativeAndroidMedia3Vol(state.audio.masterVol);saveState(false);if(typeof syncLoungeZenAudioUi==='function')syncLoungeZenAudioUi();if(typeof syncAvLoungeAndTodayAudioUi==='function')syncAvLoungeAndTodayAudioUi();const pctTxt=Math.round(state.audio.masterVol*100)+'%';const valStr=String(state.audio.masterVol);document.querySelectorAll('[data-master-vol-lbl],#liteVolPctLbl,#audioFsVolLbl').forEach(el=>{el.textContent=pctTxt;});document.querySelectorAll('[data-master-vol-slider],#liteVolRange,#audioFsVolRange').forEach(el=>{if(document.activeElement!==el)el.value=valStr;});}
function setPreampDb(db){const n=Number(db);state.audio.preampDb=Number.isFinite(n)?Math.max(-12,Math.min(18,n)):0;ensureAudio();syncAudioDspChain();saveState(false);const txt=(state.audio.preampDb>=0?'+':'')+state.audio.preampDb+' dB';const valStr=String(state.audio.preampDb);document.querySelectorAll('[data-preamp-lbl],#preampLbl,#audioFsPreampLbl').forEach(el=>{el.textContent=txt;});document.querySelectorAll('[data-preamp-slider]').forEach(el=>{if(document.activeElement!==el)el.value=valStr;});updateAmpMeterUi();}
function setAmpBoostPct(pct){const n=Number(pct);state.audio.ampBoostPct=Number.isFinite(n)?Math.max(50,Math.min(400,n)):100;ensureAudio();syncAudioDspChain();saveState(false);const txt=state.audio.ampBoostPct+'%';const valStr=String(state.audio.ampBoostPct);document.querySelectorAll('[data-amp-boost-lbl],#ampBoostLbl,#audioFsAmpLbl').forEach(el=>{el.textContent=txt;});document.querySelectorAll('[data-amp-boost-slider]').forEach(el=>{if(document.activeElement!==el)el.value=valStr;});updateAmpMeterUi();}
function setBandwidthMode(mode){state.audio.bandwidth=BANDWIDTH_PROFILES[mode]?mode:'ultrawide';ensureAudio();syncAudioDspChain();saveState();renderWorkspace();showToast(`🎵 Sound profile: ${BANDWIDTH_PROFILES[state.audio.bandwidth].label}`);}
function setEq10Band(idx,db){state.audio.eq10[idx]=Math.max(-12,Math.min(12,Number(db)||0));state.audio.eqPreset='custom';ensureAudio();syncAudioDspChain();saveState();const el=document.getElementById('eq10Lbl_'+idx);if(el)el.textContent=(state.audio.eq10[idx]>0?'+':'')+state.audio.eq10[idx];const afe=document.getElementById('audioFsEqLbl_'+idx);if(afe)afe.textContent=(state.audio.eq10[idx]>0?'+':'')+state.audio.eq10[idx];}
function applyEq10Preset(key){const pr=EQ10_PRESETS[key];if(!pr)return;state.audio.eq10=pr.bands.slice();state.audio.subGain=pr.sub;state.audio.airGain=pr.air;if(typeof pr.pres==='number')state.audio.presenceDb=pr.pres;if(typeof pr.clarity==='number')state.audio.clarityPct=pr.clarity;state.audio.bandwidth=pr.bw;state.audio.loudness=pr.loud;state.audio.eqPreset=key;ensureAudio();syncAudioDspChain();saveState();renderWorkspace();showToast(`🎛️ Applied ${pr.name}`);}
function setWidebandHeadroomDb(db){state.audio.widebandDb=Math.max(0,Math.min(6,Number(db)||0));ensureAudio();syncAudioDspChain();saveState();renderWorkspace();showToast(`🔊 Extra Volume Headroom +${state.audio.widebandDb} dB`);}
function setPresenceClarityDb(db){state.audio.presenceDb=Math.max(-6,Math.min(9,Number(db)||0));ensureAudio();syncAudioDspChain();saveState();const el=document.getElementById('presLbl');if(el)el.textContent=(state.audio.presenceDb>=0?'+':'')+state.audio.presenceDb.toFixed(1)+' dB';}
function setClarityExciterPct(pct){state.audio.clarityPct=Math.max(0,Math.min(100,Number(pct)||0));ensureAudio();syncAudioDspChain();saveState();const el=document.getElementById('clarLbl');if(el)el.textContent=state.audio.clarityPct+'%';}
function setStereoWidthPct(pct){state.audio.stereoWidth=Math.max(50,Math.min(160,Number(pct)||100));ensureAudio();syncAudioDspChain();saveState();const el=document.getElementById('widthLbl');if(el)el.textContent=state.audio.stereoWidth+'%';}
function updateAmpMeterUi(){const fill=document.getElementById('ampMeterFill');const pct=Math.min(100,Math.round((((Number(state.audio.preampDb)||0)+12)/30)*50+((Number(state.audio.ampBoostPct)||100)/400)*50));if(fill)fill.style.width=pct+'%';const totDb=getTotalAudioGainDb();const totTxt=`${state.audio.ampBoostPct}% (${totDb>=0?'+':''}${totDb} dB)`;document.querySelectorAll('[data-total-gain-lbl]').forEach(el=>{el.textContent=totTxt;});const splBox=document.getElementById('audioSplWarnBox');if(splBox){splBox.style.display=totDb>6?'flex':'none';const sp=splBox.querySelector('[data-spl-db]');if(sp)sp.textContent=`+${totDb} dB`;}}
let _drumNoiseBuf=null,_studioDelayIn=null,_studioDelayWet=null,_studioRecNode=null,_studioRecorder=null,_studioRecChunks=[],_studioRecording=false;let _tapTempoTs=[],_studioFsOpen=false;let _musicQuery='',_musicSearching=false,_musicSearchStage='',_musicCorroboratedCtx=null,_musicTrackResults=[],_musicPredictiveTracks=[],_musicPredictiveTerms=[],_musicRadioResults=[],_musicSearchMode='all',_musicSearchDone=false,_musicDjBrief='',_musicShowAllPrimary=false;function getStudioDelayBus(ctx){if(!_studioDelayIn&&ctx&&preampNode){const dL=ctx.createDelay(1.0),fb=ctx.createGain(),filt=ctx.createBiquadFilter(),wet=ctx.createGain();dL.delayTime.value=0.28;fb.gain.value=0.34;filt.type='lowpass';filt.frequency.value=3400;wet.gain.value=(Number(state.audio.synthSpacePct)||28)/100*0.45;dL.connect(filt);filt.connect(fb);fb.connect(dL);filt.connect(wet);wet.connect(preampNode);_studioDelayIn=dL;_studioDelayWet=wet;}
if(_studioDelayWet&&ctx){_studioDelayWet.gain.setTargetAtTime(((Number(state.audio.synthSpacePct)||28)/100)*0.48,ctx.currentTime,0.04);}
return _studioDelayIn;}
function getDrumNoiseBuf(ctx){if(_drumNoiseBuf&&_drumNoiseBuf.sampleRate===ctx.sampleRate)return _drumNoiseBuf;const len=Math.floor(ctx.sampleRate*1.2),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;_drumNoiseBuf=buf;return buf;}
const _jamMixer={synthAmp:1.20,synthDrive:0.18,synthToneDb:1.5,synthMute:false,synthSolo:false,drumAmp:1.10,drumMute:false,drumSolo:false,backingAmp:0.85,backingMute:false,backingSolo:false,autoDuck:false,fxSend:0.28};
const _jamSynthParams={cutHz:5200,resQ:1.8,atkMs:6,relMs:1150,pitchBend:0,modWheel:0,sustain:false};
let _jamSynthDriveNode=null,_jamSynthToneNode=null,_jamSynthGainNode=null,_jamDrumCompNode=null,_jamDrumGainNode=null,_jamMasterBusNode=null,_jamAnalyserNode=null,_jamKeepAliveOsc=null,_jamKeepAliveGain=null;
let _jamDuckFactor=1.0,_jamDuckTimer=null,_jamOpenHatGate=null;
const _jamHeldVoices=new Map();
const _jamSustainedVoices=new Map();
const _jamXyVoices=new Map();
const _jamVuBuf=new Uint8Array(128);
function _jamHasSolo(){return Boolean(_jamMixer.synthSolo||_jamMixer.drumSolo||_jamMixer.backingSolo);}
function getJamBackingEffectiveGain(){
if(typeof _loungeJamOpen==='undefined'||!_loungeJamOpen)return 1.0;
if(_jamMixer.backingMute)return 0.0;
if(_jamHasSolo()&&!_jamMixer.backingSolo)return 0.0;
return Math.max(0,Math.min(1.5,(Number(_jamMixer.backingAmp)||0)*_jamDuckFactor));
}
function _jamGetSynthBusGain(){
if(_jamMixer.synthMute)return 0.0;
if(_jamHasSolo()&&!_jamMixer.synthSolo)return 0.0;
return Math.max(0,Math.min(2.2,Number(_jamMixer.synthAmp)||0));
}
function _jamGetDrumBusGain(){
if(_jamMixer.drumMute)return 0.0;
if(_jamHasSolo()&&!_jamMixer.drumSolo)return 0.0;
return Math.max(0,Math.min(2.2,Number(_jamMixer.drumAmp)||0));
}
function ensureJamStudioBuses(ctx){
if(!ctx||!preampNode)return null;
if(!_jamMasterBusNode){
_jamMasterBusNode=ctx.createGain();_jamMasterBusNode.gain.value=1.0;
_jamAnalyserNode=ctx.createAnalyser();_jamAnalyserNode.fftSize=256;_jamAnalyserNode.smoothingTimeConstant=0.55;
_jamMasterBusNode.connect(_jamAnalyserNode);_jamAnalyserNode.connect(preampNode);
_jamSynthDriveNode=ctx.createWaveShaper();_jamSynthDriveNode.oversample='2x';
_jamSynthToneNode=ctx.createBiquadFilter();_jamSynthToneNode.type='highshelf';_jamSynthToneNode.frequency.value=3200;
_jamSynthGainNode=ctx.createGain();
_jamSynthDriveNode.connect(_jamSynthToneNode);_jamSynthToneNode.connect(_jamSynthGainNode);_jamSynthGainNode.connect(_jamMasterBusNode);
_jamDrumCompNode=ctx.createDynamicsCompressor();_jamDrumCompNode.threshold.value=-10;_jamDrumCompNode.knee.value=8;_jamDrumCompNode.ratio.value=3.2;_jamDrumCompNode.attack.value=0.004;_jamDrumCompNode.release.value=0.14;
_jamDrumGainNode=ctx.createGain();
_jamDrumCompNode.connect(_jamDrumGainNode);_jamDrumGainNode.connect(_jamMasterBusNode);
}
syncJamMixerBuses();
return{synthIn:_jamSynthDriveNode,drumIn:_jamDrumCompNode,master:_jamMasterBusNode,analyser:_jamAnalyserNode};
}
function syncJamMixerBuses(){
if(actx&&_jamSynthGainNode){
const now=actx.currentTime;
_jamSynthGainNode.gain.setTargetAtTime(_jamGetSynthBusGain(),now,0.015);
if(_jamSynthDriveNode)_jamSynthDriveNode.curve=makeSoftClipCurve(1.0+Math.max(0,Math.min(1,Number(_jamMixer.synthDrive)||0))*3.4);
if(_jamSynthToneNode)_jamSynthToneNode.gain.setTargetAtTime(Math.max(-6,Math.min(9,Number(_jamMixer.synthToneDb)||0)),now,0.02);
if(_jamDrumGainNode)_jamDrumGainNode.gain.setTargetAtTime(_jamGetDrumBusGain(),now,0.015);
if(_studioDelayWet)_studioDelayWet.gain.setTargetAtTime(Math.max(0,Math.min(1,Number(_jamMixer.fxSend)||0))*0.52,now,0.025);
}
syncAudioDspChain();
}
function warmJamAudioEngine(on){
if(on){
const ctx=ensureAudio();if(!ctx)return;
if(ctx.state==='suspended'){try{ctx.resume();}catch(_){}}
ensureJamStudioBuses(ctx);
if(!_jamKeepAliveOsc){
try{
_jamKeepAliveOsc=ctx.createOscillator();_jamKeepAliveGain=ctx.createGain();
_jamKeepAliveOsc.frequency.value=20;_jamKeepAliveGain.gain.value=0.000001;
_jamKeepAliveOsc.connect(_jamKeepAliveGain);_jamKeepAliveGain.connect(ctx.destination);
_jamKeepAliveOsc.start();
}catch(_){}
}
}else{
if(_jamKeepAliveOsc){try{_jamKeepAliveOsc.stop();_jamKeepAliveOsc.disconnect();}catch(_){}_jamKeepAliveOsc=null;}
if(_jamKeepAliveGain){try{_jamKeepAliveGain.disconnect();}catch(_){}_jamKeepAliveGain=null;}
_jamDuckFactor=1.0;
if(_jamDuckTimer){clearTimeout(_jamDuckTimer);_jamDuckTimer=null;}
syncAudioDspChain();
}
}
function _triggerJamAutoDuck(){
if(!_jamMixer.autoDuck||typeof _loungeJamOpen==='undefined'||!_loungeJamOpen)return;
_jamDuckFactor=0.58;
syncAudioDspChain();
if(_jamDuckTimer)clearTimeout(_jamDuckTimer);
_jamDuckTimer=setTimeout(()=>{_jamDuckFactor=1.0;syncAudioDspChain();},210);
}
function getJamEngineTelemetry(){
const ctx=actx;
const sr=ctx?Math.round((ctx.sampleRate||48000)/1000)+'kHz':'48kHz';
const latMs=ctx?Math.max(2,Math.round(((ctx.baseLatency||0.005)+(ctx.outputLatency||0.003))*1000)):6;
let vuPct=0;
if(_jamAnalyserNode){
_jamAnalyserNode.getByteTimeDomainData(_jamVuBuf);
let peak=0;
for(let i=0;i<_jamVuBuf.length;i++){const d=Math.abs(_jamVuBuf[i]-128)/128;if(d>peak)peak=d;}
vuPct=Math.min(100,Math.round(peak*155));
}
return{sr,latMs,running:Boolean(ctx&&ctx.state==='running'),voices:_activeSynthVoices+_jamHeldVoices.size+_jamSustainedVoices.size+_jamXyVoices.size,vuPct};
}
function _jamMidiToFreq(midi){return 440*Math.pow(2,(midi-69)/12);}
function _jamMidiLabel(midi){
const names=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const oct=Math.floor(midi/12)-1;
return names[((midi%12)+12)%12]+oct;
}
function _jamCreateSynthVoice(ctx,buses,freq,vel,voiceKey,opts={}){
const v=SYNTH_VOICES[voiceKey]||SYNTH_VOICES.rhodes;
const now=opts.when||ctx.currentTime;
const cutCap=Math.min(18500,Math.max(240,Number(_jamSynthParams.cutHz)||5200));
const resQ=Math.max(0.5,Math.min(14,(Number(_jamSynthParams.resQ)||1.8)+(v.q||1.0)*0.45+(vel*1.0)));
const atkSec=Math.max(0.002,Math.min(0.45,((Number(_jamSynthParams.atkMs)||6)/1000)+(v.atk||0.006)*0.45)*(1.12-vel*0.35));
const relSec=Math.max(0.08,Math.min(3.5,((Number(_jamSynthParams.relMs)||1150)/1000)*(0.62+vel*0.45)));
const bendMult=Math.pow(2,(Number(_jamSynthParams.pitchBend)||0)*2/12);
const effFreq=freq*(v.oct||1)*bendMult;
const peakGain=Math.max(0.002,Math.min(0.86,(0.11+vel*0.38)*(opts.gainScale||1)));
const env=ctx.createGain();
env.gain.setValueAtTime(0.0001,now);
env.gain.linearRampToValueAtTime(peakGain,now+atkSec);
const filt=ctx.createBiquadFilter();
filt.type='lowpass';filt.Q.value=resQ;
const modBoost=1+(Number(_jamSynthParams.modWheel)||0)*0.85;
const startCut=Math.min(18500,Math.min(cutCap,(v.cut||3200)*(0.55+vel*1.15))*modBoost);
filt.frequency.setValueAtTime(v.acid?Math.min(17000,startCut*2.0):startCut,now);
const o1=ctx.createOscillator(),o2=ctx.createOscillator();
o1.type=v.t1||'triangle';o2.type=v.t2||'sine';
o1.frequency.setValueAtTime(effFreq,now);
o2.frequency.setValueAtTime(effFreq*(v.ratio||1),now);
o2.detune.setValueAtTime(v.det||4,now);
const oscs=[o1,o2];
if(v.fm&&v.fm>0){
const modGain=ctx.createGain();
modGain.gain.setValueAtTime(effFreq*v.fm*(1.0+vel*1.15),now);
modGain.gain.exponentialRampToValueAtTime(0.01,now+Math.min(0.55,relSec));
o2.connect(modGain);modGain.connect(o1.frequency);o1.connect(filt);
}else{o1.connect(filt);o2.connect(filt);}
if(v.unison){
const o3=ctx.createOscillator();o3.type=v.t1||'sawtooth';
o3.frequency.setValueAtTime(effFreq,now);o3.detune.setValueAtTime(-(v.det||14),now);
o3.connect(filt);oscs.push(o3);
}
let lfo=null,lfoG=null;
if((Number(_jamSynthParams.modWheel)||0)>0.03){
lfo=ctx.createOscillator();lfoG=ctx.createGain();
lfo.frequency.value=5.6;lfoG.gain.value=(Number(_jamSynthParams.modWheel)||0)*24;
lfo.connect(lfoG);oscs.forEach(o=>lfoG.connect(o.detune));
lfo.start(now);
}
filt.connect(env);env.connect(buses.synthIn);
if(opts.fxOn!==false&&(Number(_jamMixer.fxSend)||0)>0.02){
const delayBus=getStudioDelayBus(ctx);
if(delayBus)env.connect(delayBus);
}
oscs.forEach(o=>o.start(now));
if(!opts.held){
env.gain.exponentialRampToValueAtTime(0.0001,now+atkSec+relSec);
filt.frequency.exponentialRampToValueAtTime(Math.max(180,startCut*(v.acid?0.16:0.34)),now+atkSec+relSec);
_activeSynthVoices++;
o1.onended=()=>{_activeSynthVoices=Math.max(0,_activeSynthVoices-1);if(lfo){try{lfo.stop();}catch(_){}}};
const stopAt=now+atkSec+relSec+0.05;
oscs.forEach(o=>o.stop(stopAt));
if(lfo)lfo.stop(stopAt);
return null;
}
const susLevel=Math.max(0.001,peakGain*0.72);
env.gain.setTargetAtTime(susLevel,now+atkSec+0.02,Math.max(0.08,relSec*0.38));
return{baseFreq:freq*(v.oct||1),ratio:v.ratio||1,oscs,env,filt,lfo,lfoG,relSec,startCut};
}
function startJamHeldNote(keyId,midiNote,velocity=0.84,opts={}){
releaseJamHeldNote(keyId,true);
const ctx=ensureAudio();if(!ctx||!preampNode)return null;
if(ctx.state==='suspended'){try{ctx.resume();}catch(_){}}
const buses=ensureJamStudioBuses(ctx);if(!buses)return null;
const vel=Math.max(0.14,Math.min(1.0,Number(velocity)||0.84));
const voiceKey=opts.voiceId||state.audio.voiceId||'rhodes';
const chordMode=opts.chordMode||'single';
const semis=chordMode==='seventh'?[0,4,7,11]:(chordMode==='triad'?[0,4,7]:[0]);
const gainScale=semis.length>1?(1/Math.sqrt(semis.length)):1;
const voices=[];
for(const st of semis){
if(_jamHeldVoices.size+_jamSustainedVoices.size>=24)break;
const freq=_jamMidiToFreq(midiNote+st);
const rec=_jamCreateSynthVoice(ctx,buses,freq,vel,voiceKey,{held:true,gainScale,fxOn:opts.fxOn});
if(rec)voices.push(rec);
}
_jamHeldVoices.set(keyId,{midi:midiNote,voices});
_triggerJamAutoDuck();
return{label:_jamMidiLabel(midiNote),freq:Math.round(_jamMidiToFreq(midiNote)*10)/10,vel};
}
function _jamStopVoiceGroup(grp,fast=false){
if(!grp||!Array.isArray(grp.voices))return;
const ctx=actx;const now=ctx?ctx.currentTime:0;
for(const rec of grp.voices){
try{
const rel=fast?0.05:Math.max(0.08,Math.min(2.6,rec.relSec*0.65));
if(ctx&&rec.env){
rec.env.gain.cancelScheduledValues(now);
rec.env.gain.setValueAtTime(Math.max(0.0001,rec.env.gain.value),now);
rec.env.gain.exponentialRampToValueAtTime(0.0001,now+rel);
}
rec.oscs.forEach(o=>{try{o.stop(now+rel+0.04);}catch(_){}});
if(rec.lfo){try{rec.lfo.stop(now+rel+0.04);}catch(_){}}
}catch(_){}
}
}
function releaseJamHeldNote(keyId,forceFast=false){
const grp=_jamHeldVoices.get(keyId);
if(!grp)return;
_jamHeldVoices.delete(keyId);
if(_jamSynthParams.sustain&&!forceFast){
const prev=_jamSustainedVoices.get(grp.midi);
if(prev)_jamStopVoiceGroup(prev,true);
_jamSustainedVoices.set(grp.midi,grp);
return;
}
_jamStopVoiceGroup(grp,forceFast);
}
function setJamSustainPedal(on){
_jamSynthParams.sustain=Boolean(on);
if(!_jamSynthParams.sustain){
for(const grp of _jamSustainedVoices.values())_jamStopVoiceGroup(grp,false);
_jamSustainedVoices.clear();
}
}
function setJamPitchBend(norm){
_jamSynthParams.pitchBend=Math.max(-1,Math.min(1,Number(norm)||0));
if(!actx)return;
const now=actx.currentTime;
const mult=Math.pow(2,_jamSynthParams.pitchBend*2/12);
const updateGrp=grp=>{
for(const rec of grp.voices){
const f=rec.baseFreq*mult;
if(rec.oscs[0])rec.oscs[0].frequency.setTargetAtTime(f,now,0.012);
if(rec.oscs[1])rec.oscs[1].frequency.setTargetAtTime(f*rec.ratio,now,0.012);
if(rec.oscs[2])rec.oscs[2].frequency.setTargetAtTime(f,now,0.012);
}
};
_jamHeldVoices.forEach(updateGrp);
_jamSustainedVoices.forEach(updateGrp);
}
function setJamModWheel(norm){
_jamSynthParams.modWheel=Math.max(0,Math.min(1,Number(norm)||0));
if(!actx)return;
const now=actx.currentTime;
const boost=1+_jamSynthParams.modWheel*0.85;
const updateGrp=grp=>{
for(const rec of grp.voices){
if(rec.filt)rec.filt.frequency.setTargetAtTime(Math.min(18500,rec.startCut*boost),now,0.02);
if(rec.lfoG)rec.lfoG.gain.setTargetAtTime(_jamSynthParams.modWheel*26,now,0.02);
}
};
_jamHeldVoices.forEach(updateGrp);
_jamSustainedVoices.forEach(updateGrp);
}
function panicJamVoices(){
for(const id of Array.from(_jamHeldVoices.keys()))releaseJamHeldNote(id,true);
for(const grp of _jamSustainedVoices.values())_jamStopVoiceGroup(grp,true);
_jamSustainedVoices.clear();
stopAllJamXyVoices();
_jamDuckFactor=1.0;
syncAudioDspChain();
}
function playStudioJamSynth(noteIdx,velocity=0.82,opts={}){
const ctx=ensureAudio();if(!ctx||!preampNode)return;
if(ctx.state==='suspended'){try{ctx.resume();}catch(_){}}
const buses=ensureJamStudioBuses(ctx);if(!buses)return;
const vel=Math.max(0.14,Math.min(1.0,Number(velocity)||0.8));
const sc=SCALES[opts.scaleId||state.audio.scaleId]||SCALES.pentatonic;
const voiceKey=opts.voiceId||state.audio.voiceId||'rhodes';
const octShift=Number(opts.oct??state.audio.synthOctave)||0;
const octMult=Math.pow(2,octShift);
const chordMode=opts.chordMode||'single';
const offsets=chordMode==='seventh'?[0,2,4,6]:(chordMode==='triad'?[0,2,4]:[0]);
const gainScale=offsets.length>1?(1/Math.sqrt(offsets.length)):1;
for(const off of offsets){
if(_activeSynthVoices>=MAX_SYNTH_VOICES)break;
const idx=noteIdx+off;
const len=sc.notes.length;
const wrapOct=Math.floor(idx/len);
const normIdx=((idx%len)+len)%len;
const freq=sc.notes[normIdx]*octMult*Math.pow(2,wrapOct);
_jamCreateSynthVoice(ctx,buses,freq,vel,voiceKey,{held:false,gainScale,fxOn:opts.fxOn});
}
_triggerJamAutoDuck();
}
function playStudioJamDrum(piece='kick',kitId=null,velocity=0.86){
const ctx=ensureAudio();if(!ctx||!preampNode)return;
if(ctx.state==='suspended'){try{ctx.resume();}catch(_){}}
const buses=ensureJamStudioBuses(ctx);if(!buses)return;
const vel=Math.max(0.16,Math.min(1.0,Number(velocity)||0.85));
const effVol=Math.min(1.38,0.18+vel*0.88);
const kit=DRUM_KITS[kitId||state.audio.drumKitId]||DRUM_KITS.tr808;
const now=ctx.currentTime;
const dest=buses.drumIn;
_triggerJamAutoDuck();
if(piece==='ch'&&_jamOpenHatGate){
try{_jamOpenHatGate.gain.cancelScheduledValues(now);_jamOpenHatGate.gain.setTargetAtTime(0.0001,now,0.006);}catch(_){}
_jamOpenHatGate=null;
}
if(piece==='oh'){
const gate=ctx.createGain();gate.gain.setValueAtTime(1.0,now);gate.connect(dest);
_jamOpenHatGate=gate;
playDrumHit('oh',kit.id,effVol,now,gate);
return;
}
if(['kick','snare','ch','clap','rim','tom','crash'].includes(piece)){
playDrumHit(piece,kit.id,effVol,now,dest);
return;
}
const out=ctx.createGain();out.gain.value=effVol;out.connect(dest);
if(piece==='sub808'){
const o=ctx.createOscillator(),g=ctx.createGain();
o.type='sine';o.frequency.setValueAtTime(92,now);o.frequency.exponentialRampToValueAtTime(34,now+0.12);
g.gain.setValueAtTime(0.001,now);g.gain.linearRampToValueAtTime(0.95,now+0.005);g.gain.exponentialRampToValueAtTime(0.001,now+0.88);
const ws=ctx.createWaveShaper();ws.curve=makeSoftClipCurve(1.4+vel*1.3);
o.connect(ws);ws.connect(g);g.connect(out);o.start(now);o.stop(now+0.92);
}else if(piece==='cowbell'){
const o1=ctx.createOscillator(),o2=ctx.createOscillator(),bp=ctx.createBiquadFilter(),g=ctx.createGain();
o1.type='square';o2.type='square';o1.frequency.setValueAtTime(540,now);o2.frequency.setValueAtTime(800,now);
bp.type='bandpass';bp.frequency.setValueAtTime(720+vel*420,now);bp.Q.value=2.4;
g.gain.setValueAtTime(0.001,now);g.gain.linearRampToValueAtTime(0.58,now+0.003);g.gain.exponentialRampToValueAtTime(0.001,now+0.28);
o1.connect(bp);o2.connect(bp);bp.connect(g);g.connect(out);o1.start(now);o2.start(now);o1.stop(now+0.31);o2.stop(now+0.31);
}else if(piece==='shaker'){
const len=Math.floor(ctx.sampleRate*0.11);const buf=ctx.createBuffer(1,len,ctx.sampleRate);const d=buf.getChannelData(0);
for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.sin((i/len)*Math.PI);
const src=ctx.createBufferSource();src.buffer=buf;
const hp=ctx.createBiquadFilter();hp.type='bandpass';hp.frequency.setValueAtTime(6400+vel*3200,now);hp.Q.value=1.8;
const g=ctx.createGain();g.gain.setValueAtTime(0.55,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.11);
src.connect(hp);hp.connect(g);g.connect(out);src.start(now);
}else if(piece==='tom_hi'){
const o=ctx.createOscillator(),g=ctx.createGain();
o.type='triangle';o.frequency.setValueAtTime(260+vel*45,now);o.frequency.exponentialRampToValueAtTime(118,now+0.19);
g.gain.setValueAtTime(0.001,now);g.gain.linearRampToValueAtTime(0.82,now+0.004);g.gain.exponentialRampToValueAtTime(0.001,now+0.24);
o.connect(g);g.connect(out);o.start(now);o.stop(now+0.27);
}else if(piece==='ghost'){
playDrumHit('snare',kit.id,effVol*0.46,now,dest);
}else if(piece==='flam'){
playDrumHit('clap',kit.id,effVol*0.65,now,dest);
playDrumHit('snare',kit.id,effVol*0.92,now+0.022,dest);
}else if(piece==='dblkick'){
playDrumHit('kick',kit.id,effVol,now,dest);
playDrumHit('kick',kit.id,effVol*0.82,now+0.115,dest);
}else if(piece==='hatroll'){
for(let k=0;k<4;k++)playDrumHit('ch',kit.id,effVol*(0.55+k*0.13),now+k*0.055,dest);
}else{
playDrumHit('kick',kit.id,effVol,now,dest);
}
}
function startJamXyVoice(ptrId,nx,ny,fxOn=true){
stopJamXyVoice(ptrId);
const ctx=ensureAudio();if(!ctx||!preampNode)return null;
if(ctx.state==='suspended'){try{ctx.resume();}catch(_){}}
const buses=ensureJamStudioBuses(ctx);if(!buses)return null;
const sc=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const voiceKey=state.audio.voiceId||'rhodes';
const v=SYNTH_VOICES[voiceKey]||SYNTH_VOICES.rhodes;
const octShift=Number(state.audio.synthOctave)||0;
const octMult=Math.pow(2,octShift)*(v.oct||1);
const fx=Math.max(0,Math.min(1,nx)),fy=Math.max(0,Math.min(1,ny));
const totalNotes=sc.notes.length*2;
const idx=Math.round(fx*(totalNotes-1));
const wrapOct=Math.floor(idx/sc.notes.length);
const normIdx=((idx%sc.notes.length)+sc.notes.length)%sc.notes.length;
const freq=sc.notes[normIdx]*octMult*Math.pow(2,wrapOct);
const now=ctx.currentTime;
const o1=ctx.createOscillator(),o2=ctx.createOscillator(),filt=ctx.createBiquadFilter(),env=ctx.createGain();
o1.type=v.t1||'sawtooth';o2.type=v.t2||'triangle';
o1.frequency.setValueAtTime(freq,now);o2.frequency.setValueAtTime(freq*(v.ratio||1),now);o2.detune.setValueAtTime(v.det||8,now);
filt.type='lowpass';filt.Q.value=Math.max(2.2,(Number(_jamSynthParams.resQ)||1.8)+fy*4.2);
filt.frequency.setValueAtTime(260+Math.pow(fy,1.55)*9200,now);
const peak=Math.min(0.68,0.16+fy*0.34);
env.gain.setValueAtTime(0.0001,now);env.gain.linearRampToValueAtTime(peak,now+0.010);
o1.connect(filt);o2.connect(filt);filt.connect(env);env.connect(buses.synthIn);
if(fxOn&&(Number(_jamMixer.fxSend)||0)>0.02){const db=getStudioDelayBus(ctx);if(db)env.connect(db);}
o1.start(now);o2.start(now);
_jamXyVoices.set(ptrId,{o1,o2,filt,env,ratio:v.ratio||1,octMult,sc});
_triggerJamAutoDuck();
return{label:`${sc.labels[normIdx]||''}${wrapOct>0?'+':''}`,freq:Math.round(freq*10)/10,vel:Math.round((0.25+fy*0.75)*100)};
}
function moveJamXyVoice(ptrId,nx,ny){
const rec=_jamXyVoices.get(ptrId);if(!rec||!actx)return null;
const fx=Math.max(0,Math.min(1,nx)),fy=Math.max(0,Math.min(1,ny));
const totalNotes=rec.sc.notes.length*2;
const idx=Math.max(0,Math.min(totalNotes-1,Math.round(fx*(totalNotes-1))));
const wrapOct=Math.floor(idx/rec.sc.notes.length);
const normIdx=((idx%rec.sc.notes.length)+rec.sc.notes.length)%rec.sc.notes.length;
const freq=rec.sc.notes[normIdx]*rec.octMult*Math.pow(2,wrapOct);
const now=actx.currentTime;
rec.o1.frequency.setTargetAtTime(freq,now,0.012);
rec.o2.frequency.setTargetAtTime(freq*rec.ratio,now,0.012);
rec.filt.frequency.setTargetAtTime(260+Math.pow(fy,1.55)*9200,now,0.015);
rec.filt.Q.setTargetAtTime(2.2+fy*4.4,now,0.018);
rec.env.gain.setTargetAtTime(Math.min(0.68,0.16+fy*0.34),now,0.018);
return{label:`${rec.sc.labels[normIdx]||''}${wrapOct>0?'+':''}`,freq:Math.round(freq*10)/10,vel:Math.round((0.25+fy*0.75)*100)};
}
function stopJamXyVoice(ptrId){
const rec=_jamXyVoices.get(ptrId);if(!rec)return;
_jamXyVoices.delete(ptrId);
try{
const now=actx?actx.currentTime:0;
if(actx&&rec.env){rec.env.gain.cancelScheduledValues(now);rec.env.gain.setValueAtTime(Math.max(0.0001,rec.env.gain.value),now);rec.env.gain.exponentialRampToValueAtTime(0.0001,now+0.12);}
if(rec.o1)rec.o1.stop(now+0.14);
if(rec.o2)rec.o2.stop(now+0.14);
}catch(_){}
}
function stopAllJamXyVoices(){for(const id of Array.from(_jamXyVoices.keys()))stopJamXyVoice(id);}
function playDrumHit(piece='kick',kitId=null,vol=0.78,when=null,destNode=null){const ctx=ensureAudio();if(!ctx||!preampNode)return;const kit=DRUM_KITS[kitId||state.audio.drumKitId]||DRUM_KITS.tr808;const now=when||ctx.currentTime;if((Number(vol)||0)<=0.001)return;const gainOut=ctx.createGain();gainOut.gain.value=Math.max(0.001,Math.min(1.45,Number(vol)||0));gainOut.connect(destNode||preampNode);if(piece==='kick'){const o=ctx.createOscillator(),g=ctx.createGain();o.type=kit.id==='drill808'||kit.id==='tr808'?'sine':'triangle';o.frequency.setValueAtTime(kit.kFreq,now);o.frequency.exponentialRampToValueAtTime(kit.kEnd,now+(kit.id==='tr909'?0.045:0.085));g.gain.setValueAtTime(0.001,now);g.gain.linearRampToValueAtTime(0.95,now+0.004);g.gain.exponentialRampToValueAtTime(0.001,now+kit.kDec);if(kit.drive>1.25){const ws=ctx.createWaveShaper();ws.curve=makeSoftClipCurve(kit.drive*1.6);o.connect(ws);ws.connect(g);}else{o.connect(g);}
g.connect(gainOut);o.start(now);o.stop(now+kit.kDec+0.03);if(['tr909','acoustic','dnb','boombap'].includes(kit.id)){const c=ctx.createOscillator(),cg=ctx.createGain();c.type='triangle';c.frequency.setValueAtTime(1100,now);c.frequency.exponentialRampToValueAtTime(160,now+0.018);cg.gain.setValueAtTime(0.32,now);cg.gain.exponentialRampToValueAtTime(0.001,now+0.022);c.connect(cg);cg.connect(gainOut);c.start(now);c.stop(now+0.025);}}else if(piece==='snare'){const src=ctx.createBufferSource();src.buffer=getDrumNoiseBuf(ctx);const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=kit.id==='boombap'?1650:2400;bp.Q.value=0.85;const ng=ctx.createGain();ng.gain.setValueAtTime(0.65,now);ng.gain.exponentialRampToValueAtTime(0.001,now+kit.sDec);src.connect(bp);bp.connect(ng);ng.connect(gainOut);src.start(now);src.stop(now+kit.sDec+0.02);const body=ctx.createOscillator(),bg=ctx.createGain();body.type='triangle';body.frequency.setValueAtTime(kit.sFreq,now);body.frequency.exponentialRampToValueAtTime(kit.sFreq*0.55,now+0.09);bg.gain.setValueAtTime(kit.sTone,now);bg.gain.exponentialRampToValueAtTime(0.001,now+0.13);body.connect(bg);bg.connect(gainOut);body.start(now);body.stop(now+0.14);}else if(piece==='ch'||piece==='oh'){const dec=piece==='oh'?0.36:0.055;const src=ctx.createBufferSource();src.buffer=getDrumNoiseBuf(ctx);const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=kit.hFreq;const g=ctx.createGain();g.gain.setValueAtTime(piece==='oh'?0.36:0.30,now);g.gain.exponentialRampToValueAtTime(0.001,now+dec);src.connect(hp);hp.connect(g);g.connect(gainOut);src.start(now);src.stop(now+dec+0.02);}else if(piece==='clap'){[0,0.011,0.022,0.034].forEach((off,idx)=>{const src=ctx.createBufferSource();src.buffer=getDrumNoiseBuf(ctx);const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1450;bp.Q.value=1.6;const g=ctx.createGain(),d=idx===3?0.22:0.024;g.gain.setValueAtTime(idx===3?0.55:0.38,now+off);g.gain.exponentialRampToValueAtTime(0.001,now+off+d);src.connect(bp);bp.connect(g);g.connect(gainOut);src.start(now+off);src.stop(now+off+d+0.02);});}else if(piece==='rim'){const o=ctx.createOscillator(),g=ctx.createGain();o.type=kit.id==='afrobeats'?'sine':'triangle';o.frequency.setValueAtTime(kit.id==='afrobeats'?1480:920,now);o.frequency.exponentialRampToValueAtTime(420,now+0.032);g.gain.setValueAtTime(0.55,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.048);o.connect(g);g.connect(gainOut);o.start(now);o.stop(now+0.055);}else if(piece==='tom'){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(kit.id==='afrobeats'?235:195,now);o.frequency.exponentialRampToValueAtTime(84,now+0.22);g.gain.setValueAtTime(0.68,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.26);o.connect(g);g.connect(gainOut);o.start(now);o.stop(now+0.28);}else{const src=ctx.createBufferSource();src.buffer=getDrumNoiseBuf(ctx);const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=5400;bp.Q.value=0.5;const g=ctx.createGain();g.gain.setValueAtTime(0.42,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.68);src.connect(bp);bp.connect(g);g.connect(gainOut);src.start(now);src.stop(now+0.72);}}
function playSynthNote(idx,vol=0.25,opts={}){if(isQuietNightMode()&&!opts.ignoreQuiet&&(opts.source==='game'||opts.source==='lounge'||loungeOpen||state.activeTab==='games'))return;const ctx=ensureAudio();if(!ctx||!preampNode)return;const sc=SCALES[opts.scaleId||state.audio.scaleId]||SCALES.pentatonic;const voiceKey=opts.voiceId||state.audio.voiceId||'rhodes';const v=SYNTH_VOICES[voiceKey]||SYNTH_VOICES.rhodes;const voiceTrim=opts.rawVol?1:getSynthVoiceVol(voiceKey);const effVol=(Number(vol)||0)*voiceTrim;if(effVol<=0.001)return;const octShift=(Number(opts.oct??state.audio.synthOctave)||0);const octMult=Math.pow(2,octShift)*(v.oct||1);const now=opts.when||ctx.currentTime;const cutScale=Math.max(0.25,Math.min(1.6,(Number(state.audio.synthCutPct)||100)/100));const playOneVoice=(noteIdx,gainScale=1)=>{if(_activeSynthVoices>=MAX_SYNTH_VOICES)return;_activeSynthVoices++;const len=sc.notes.length;const wrapOct=Math.floor(noteIdx/len);const normIdx=((noteIdx%len)+len)%len;const freq=sc.notes[normIdx]*octMult*Math.pow(2,wrapOct);const env=ctx.createGain();env.gain.setValueAtTime(0.0001,now);env.gain.linearRampToValueAtTime(Math.max(0.0008,Math.min(0.95,effVol*gainScale)),now+v.atk);env.gain.exponentialRampToValueAtTime(0.0001,now+v.rel);const filt=ctx.createBiquadFilter();filt.type='lowpass';filt.Q.value=v.q||1.0;const peakCut=Math.min(18000,v.cut*cutScale);filt.frequency.setValueAtTime(v.acid?Math.min(16000,peakCut*2.1):peakCut,now);filt.frequency.exponentialRampToValueAtTime(Math.max(160,peakCut*(v.acid?0.14:0.28)),now+v.rel);const o1=ctx.createOscillator(),o2=ctx.createOscillator();o1.type=v.t1;o2.type=v.t2;o1.frequency.value=freq;o2.frequency.value=freq*(v.ratio||1);o2.detune.value=v.det||0;if(v.fm&&v.fm>0){const modGain=ctx.createGain();modGain.gain.setValueAtTime(freq*v.fm*1.8,now);modGain.gain.exponentialRampToValueAtTime(0.01,now+Math.min(0.45,v.rel));o2.connect(modGain);modGain.connect(o1.frequency);o1.connect(filt);}else{o1.connect(filt);o2.connect(filt);}
if(v.unison){const o3=ctx.createOscillator();o3.type=v.t1;o3.frequency.value=freq;o3.detune.value=-(v.det||12);o3.connect(filt);o3.start(now);o3.stop(now+v.rel+0.06);}
const _sDest=opts.dest||preampNode;filt.connect(env);env.connect(_sDest);if(!opts.dest){const delayBus=getStudioDelayBus(ctx);if(delayBus&&(Number(state.audio.synthSpacePct)||0)>2)env.connect(delayBus);}o1.onended=()=>{_activeSynthVoices=Math.max(0,_activeSynthVoices-1);};o1.start(now);o2.start(now);o1.stop(now+v.rel+0.06);o2.stop(now+v.rel+0.06);};const cm=opts.chordMode||'single';if(cm==='triad'){playOneVoice(idx,0.72);playOneVoice(idx+2,0.56);playOneVoice(idx+4,0.52);}else if(cm==='seventh'){playOneVoice(idx,0.65);playOneVoice(idx+2,0.50);playOneVoice(idx+4,0.48);playOneVoice(idx+6,0.42);}else{playOneVoice(idx,1.0);}}
function hitDrumPad(pieceId){tactileTick('tap');const kit=DRUM_KITS[state.audio.drumKitId]||DRUM_KITS.tr808;const pc=DRUM_PIECES.find(x=>x.id===pieceId)||DRUM_PIECES[0];synthPadLive=true;synthPadLabel=`${kit.icon} ${kit.name}   ·   🥁 ${pc.name}   ·   📍 Live Drum Engine`;if(synthPadTimer)clearTimeout(synthPadTimer);synthPadTimer=setTimeout(()=>{synthPadLive=false;synthPadTimer=null;syncNowPlayingLite();},2800);syncNowPlayingLite();playDrumHit(pieceId,kit.id,0.85*getStudioMixer().drumBusVol);if(seqPlaying&&state.audio.seq?.overdub){const tr=(state.audio.seq.tracks||[]).find(t=>t.kind==='drum'&&t.piece===pieceId)||(state.audio.seq.tracks||[]).find(t=>t.id===state.audio.seq.selectedTrackId&&t.kind==='drum');if(tr){const _si=seqIdx%(state.audio.seq.length||16);tr.steps[_si]=1;saveState(false);syncDawStepDom(tr.id,_si);}}
document.querySelectorAll(`[data-dpad="${pieceId}"]`).forEach(el=>{el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),130);});}
function hitSynthPad(i){tactileTick('tap');const sc=SCALES[state.audio.scaleId]||SCALES.pentatonic,v=SYNTH_VOICES[state.audio.voiceId]||SYNTH_VOICES.rhodes;const noteLbl=sc.labels[((i%sc.labels.length)+sc.labels.length)%sc.labels.length]||'';synthPadLive=true;synthPadLabel=`🎹 ${v.name} Live Synth   ·   🎵 ${noteLbl} (${state.audio.chordMode||'single'})   ·   🎼 ${sc.name}   ·   📍 Studio Sound`;if(synthPadTimer)clearTimeout(synthPadTimer);synthPadTimer=setTimeout(()=>{synthPadLive=false;synthPadTimer=null;syncNowPlayingLite();},3400);syncNowPlayingLite();playSynthNote(i,0.28*getStudioMixer().synthBusVol,{chordMode:state.audio.chordMode||'single',ignoreQuiet:true});if(seqPlaying&&state.audio.seq?.overdub){const tr=(state.audio.seq.tracks||[]).find(t=>t.id===state.audio.seq.selectedTrackId&&t.kind==='synth')||(state.audio.seq.tracks||[]).find(t=>t.kind==='synth');if(tr){const _si=seqIdx%(state.audio.seq.length||16);tr.steps[_si]=i;saveState(false);syncDawStepDom(tr.id,_si);}}
document.querySelectorAll(`[data-spad="${i}"]`).forEach(el=>{el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),150);});}
function getSeqState(){if(!state.audio.seq)state.audio.seq=defaultState().audio.seq;return state.audio.seq;}
function renderActiveStudioView(){if(_studioFsOpen)renderStudioFsOverlay();else if(state.activeTab==='audio'&&state.audioSub==='synth')renderWorkspace();}
function _dawStepMeta(tr,val,sc){
if(tr.kind==='sample'){const isOn=typeof val==='number'&&val>=0;return{isOn,lbl:isOn?('S'+(val%8+1)):''};}
const isOn=tr.kind==='drum'?(val>0):(typeof val==='number'&&val>=0);
const lbl=tr.kind==='drum'?(val===2?'★':(val===1?'●':'')):(isOn?(sc.labels[val%sc.labels.length]||''):'');
return{isOn,lbl};
}
function syncDawStepDom(trackId,stepIdx){
const seq=getSeqState(),tr=(seq.tracks||[]).find(t=>t.id===trackId);
if(!tr)return false;
const sc=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const rows=document.querySelectorAll(`.daw-track-row[data-daw-track="${trackId}"]`);
if(!rows.length)return false;
const{isOn,lbl}=_dawStepMeta(tr,tr.steps[stepIdx],sc);
rows.forEach(row=>{
const btn=row.querySelector(`.daw-step[data-step="${stepIdx}"]`);
if(btn){btn.classList.toggle('on',isOn);btn.textContent=lbl;}
});
return true;
}
function syncDawTrackDom(trackId){
const seq=getSeqState(),tr=(seq.tracks||[]).find(t=>t.id===trackId);
if(!tr)return false;
const sc=SCALES[state.audio.scaleId]||SCALES.pentatonic,len=seq.length||16;
const rows=document.querySelectorAll(`.daw-track-row[data-daw-track="${trackId}"]`);
if(!rows.length)return false;
const isSel=seq.selectedTrackId===tr.id;
const isBass=tr.kind!=='drum'&&['moog','reese','fm_bass'].includes(tr.voice);
rows.forEach(row=>{
row.classList.toggle('drum',tr.kind==='drum');
row.classList.toggle('sample',tr.kind==='sample');
row.classList.toggle('bass',isBass);
row.classList.toggle('muted',!!tr.mute);
row.classList.toggle('armed',!!(isSel&&seq.overdub));
const nm=row.querySelector('[data-daw-name]');
if(nm)nm.textContent=`${tr.kind==='drum'?'🥁':(tr.kind==='sample'?'🎛️':'🎹')} ${tr.name}`;
const mBtn=row.querySelector('[data-daw-btn="mute"]');
if(mBtn)mBtn.classList.toggle('btn-rose',!!tr.mute);
const sBtn=row.querySelector('[data-daw-btn="solo"]');
if(sBtn)sBtn.classList.toggle('btn-warm',!!tr.solo);
const cBtn=row.querySelector('[data-daw-btn="chord"]');
if(cBtn)cBtn.classList.toggle('btn-indigo',!!tr.chord);
});
document.querySelectorAll(`[data-daw-mix-strip="${trackId}"]`).forEach(st=>{
st.classList.toggle('muted',!!tr.mute);
});
document.querySelectorAll(`[data-daw-mix-btn="mute:${trackId}"]`).forEach(b=>b.classList.toggle('btn-rose',!!tr.mute));
document.querySelectorAll(`[data-daw-mix-btn="solo:${trackId}"]`).forEach(b=>b.classList.toggle('btn-warm',!!tr.solo));
rows.forEach(row=>{
for(let i=0;i<len;i++){
const btn=row.querySelector(`.daw-step[data-step="${i}"]`);
if(!btn)continue;
const{isOn,lbl}=_dawStepMeta(tr,tr.steps[i],sc);
btn.classList.toggle('on',isOn);
btn.textContent=lbl;
}
});
return true;
}
function selectSeqTrack(trackId){
const seq=getSeqState();
seq.selectedTrackId=trackId;
document.querySelectorAll('.daw-track-row[data-daw-track]').forEach(row=>{
row.classList.toggle('armed',!!(seq.overdub&&row.getAttribute('data-daw-track')===trackId));
});
}
function toggleSeqOverdub(){
const seq=getSeqState();
seq.overdub=!seq.overdub;
saveState(false);
document.querySelectorAll('.daw-overdub-btn').forEach(b=>b.classList.toggle('btn-rose',!!seq.overdub));
document.querySelectorAll('.daw-track-row[data-daw-track]').forEach(row=>{
row.classList.toggle('armed',!!(seq.overdub&&row.getAttribute('data-daw-track')===seq.selectedTrackId));
});
}
function setSeqSwing(val){
const seq=getSeqState();
seq.swing=Math.max(0,Math.min(60,Number(val)||0));
saveState(false);
document.querySelectorAll('.daw-swing-lbl').forEach(el=>{el.textContent=`Swing ${seq.swing}%`;});
document.querySelectorAll('.daw-swing-slider').forEach(el=>{if(document.activeElement!==el)el.value=String(seq.swing);});
}
function syncDawPlayBtns(){
document.querySelectorAll('[data-daw-play-btn]').forEach(btn=>{
btn.classList.toggle('btn-rose',!!seqPlaying);
btn.classList.toggle('btn-primary',!seqPlaying);
const isFs=btn.getAttribute('data-daw-play-btn')==='fs';
btn.textContent=seqPlaying?(isFs?'⏹ Stop':'⏹ Stop Loop'):(isFs?'▶ Play Loop':'▶ Play Multi-Track');
});
}
function getStudioMixer(){
if(!state.audio.studioMixer||typeof state.audio.studioMixer!=='object'){
state.audio.studioMixer={open:false,tab:'tracks',drumBusVol:1.0,synthBusVol:1.0,seqBusVol:1.0,voiceVols:{}};
}
const m=state.audio.studioMixer;
if(!m.voiceVols||typeof m.voiceVols!=='object')m.voiceVols={};
if(typeof m.drumBusVol!=='number')m.drumBusVol=1.0;
if(typeof m.synthBusVol!=='number')m.synthBusVol=1.0;
if(typeof m.seqBusVol!=='number')m.seqBusVol=1.0;
if(!['tracks','synths','buses'].includes(m.tab))m.tab='tracks';
return m;
}
function getSynthVoiceVol(voiceKey){
const m=getStudioMixer();
const v=m.voiceVols[voiceKey];
return typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(1.5,v)):1.0;
}
function fmtMixerDb(lin){
const v=Math.max(0,Number(lin)||0);
if(v<=0.001)return'-∞ dB';
const db=20*Math.log10(v);
return (db>=0?'+':'')+db.toFixed(1)+' dB';
}
function setSynthVoiceVol(voiceKey,val){
const m=getStudioMixer();
const v=Math.max(0,Math.min(1.5,Math.round(Number(val)*100)/100));
m.voiceVols[voiceKey]=v;
saveState(false);
const pct=Math.round(v*100)+'%';
document.querySelectorAll(`[data-vvol-lbl="${voiceKey}"]`).forEach(el=>{el.textContent=pct;});
document.querySelectorAll(`[data-vvol-db="${voiceKey}"]`).forEach(el=>{el.textContent=fmtMixerDb(v);});
document.querySelectorAll(`[data-vvol-slider="${voiceKey}"]`).forEach(el=>{if(document.activeElement!==el)el.value=String(v);});
if(voiceKey===state.audio.voiceId){
document.querySelectorAll('[data-active-synth-vol-lbl]').forEach(el=>{el.textContent=pct;});
document.querySelectorAll('[data-active-synth-vol-slider]').forEach(el=>{if(document.activeElement!==el)el.value=String(v);});
}
}
function setStudioBusVol(busKey,val){
const m=getStudioMixer();
if(!['drumBusVol','synthBusVol','seqBusVol'].includes(busKey))return;
const v=Math.max(0,Math.min(1.5,Math.round(Number(val)*100)/100));
m[busKey]=v;
saveState(false);
const pct=Math.round(v*100)+'%';
document.querySelectorAll(`[data-bus-lbl="${busKey}"]`).forEach(el=>{el.textContent=pct;});
document.querySelectorAll(`[data-bus-db="${busKey}"]`).forEach(el=>{el.textContent=fmtMixerDb(v);});
document.querySelectorAll(`[data-bus-slider="${busKey}"]`).forEach(el=>{if(document.activeElement!==el)el.value=String(v);});
}
function auditionSeqTrack(trackId){
const tr=(getSeqState().tracks||[]).find(t=>t.id===trackId);
if(!tr)return;
const tVol=tr.vol===undefined?0.75:Number(tr.vol);
if(tr.kind==='drum')playDrumHit(tr.piece||'kick',tr.kit||state.audio.drumKitId,tVol*getStudioMixer().seqBusVol);
else playSynthNote(4,tVol*getStudioMixer().seqBusVol*0.38,{voiceId:tr.voice||state.audio.voiceId,oct:tr.oct||0,chordMode:tr.chord?'triad':'single',ignoreQuiet:true});
}
function auditionSynthVoice(voiceKey){
playSynthNote(4,0.28*getStudioMixer().synthBusVol,{voiceId:voiceKey,chordMode:state.audio.chordMode||'single',ignoreQuiet:true});
}
function resetStudioMixer(scope='all'){
const m=getStudioMixer();
if(scope==='synths'||scope==='all')m.voiceVols={};
if(scope==='tracks'||scope==='all'){
(getSeqState().tracks||[]).forEach(tr=>{tr.vol=tr.kind==='drum'?0.82:0.70;tr.mute=false;tr.solo=false;});
}
if(scope==='buses'||scope==='all'){m.drumBusVol=1.0;m.synthBusVol=1.0;m.seqBusVol=1.0;}
tactileTick('done');saveState();renderActiveStudioView();
showToast('🎚️ Studio Mixer levels balanced to defaults');
}
function toggleStudioMixer(force){
const m=getStudioMixer();
m.open=typeof force==='boolean'?force:!m.open;
tactileTick('tap');saveState(false);renderActiveStudioView();
}
function setStudioMixerTab(tab){
const m=getStudioMixer();
m.tab=['tracks','synths','buses'].includes(tab)?tab:'tracks';
tactileTick('tap');saveState(false);renderActiveStudioView();
}
function buildStudioMixerHtml(isFullScreen=false){
const m=getStudioMixer();
if(!m.open)return'';
const seq=getSeqState();
const activeVoice=state.audio.voiceId||'rhodes';
let body='';
if(m.tab==='tracks'){
body=`<div class="daw-mixer-strips">${(seq.tracks||[]).map(tr=>{
const v=tr.vol===undefined?0.75:Number(tr.vol);
const isBass=tr.kind!=='drum'&&['moog','reese','fm_bass'].includes(tr.voice);
const cls=`${tr.kind==='drum'?'drum':(isBass?'bass':'')} ${tr.mute?'muted':''}`;
const synthTrimNote=tr.kind==='synth'?` · Voice ${Math.round(getSynthVoiceVol(tr.voice)*100)}%`:'';
return `<div class="daw-mix-strip ${cls}" data-daw-mix-strip="${tr.id}">`
+`<div class="between" style="gap:4px"><span style="font-size:11.5px;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${tr.kind==='drum'?'🥁':'🎹'} ${esc(tr.name)}</span><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 5px;font-size:10px" data-action="d56" data-a0="${esc(tr.id)}" title="Test sound">▶</button></div>`
+`<div class="between" style="font-size:10.5px;color:var(--text-muted)"><span data-daw-vol-lbl="${tr.id}" class="mono">${Math.round(v*100)}%</span><span data-daw-vol-db="${tr.id}" class="mono">${fmtMixerDb(v)}${synthTrimNote}</span></div>`
+`<input type="range" data-daw-vol-slider="${tr.id}" min="0" max="1.25" step="0.02" value="${v}" data-on-input="d57" data-in0="${esc(tr.id)}" aria-label="${esc(tr.name)} volume">`
+`<div class="row" style="gap:4px"><button type="button" data-daw-mix-btn="mute:${tr.id}" class="btn btn-sm ${tr.mute?'btn-rose':''}" style="flex:1;min-height:24px;padding:1px 6px;font-size:10.5px" data-action="d58" data-a0="${esc(tr.id)}">Mute</button><button type="button" data-daw-mix-btn="solo:${tr.id}" class="btn btn-sm ${tr.solo?'btn-warm':''}" style="flex:1;min-height:24px;padding:1px 6px;font-size:10.5px" data-action="d59" data-a0="${esc(tr.id)}">Solo</button></div>`
+`</div>`;
}).join('')}</div>`;
}else if(m.tab==='synths'){
body=`<div class="daw-synth-grid">${Object.entries(SYNTH_VOICES).map(([k,sv])=>{
const v=getSynthVoiceVol(k);
return `<div class="daw-synth-cell ${activeVoice===k?'active':''}">`
+`<div class="between" style="gap:4px"><span style="font-size:11.5px;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">🎹 ${esc(sv.name)}</span><div class="row" style="gap:3px;flex-shrink:0"><span class="badge b-muted" style="font-size:9.5px;padding:1px 5px">${esc(sv.cat)}</span><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 5px;font-size:10px" data-action="d60" data-a0="${esc(k)}" title="Test ${esc(sv.name)} volume">▶</button></div></div>`
+`<div class="daw-vol-inline"><input type="range" data-vvol-slider="${k}" min="0" max="1.5" step="0.02" value="${v}" style="flex:1" data-on-input="d61" data-in0="${esc(k)}" aria-label="${esc(sv.name)} volume"><span class="daw-vol-pct" data-vvol-lbl="${k}">${Math.round(v*100)}%</span></div>`
+`<div class="between" style="font-size:10px;color:var(--text-muted)"><span data-vvol-db="${k}" class="mono">${fmtMixerDb(v)}</span><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:0 5px;font-size:9.8px" data-action="d62" data-a0="${esc(k)}" data-a1="${esc(k)}">Use</button></div>`
+`</div>`;
}).join('')}</div>`;
}else{
const buses=[
{key:'seqBusVol',icon:'🔁',name:'Multi-Track Sequencer Bus',sub:'Balances all looping drum & synth tracks together'},
{key:'synthBusVol',icon:'🎹',name:'Live Synth Pads Bus',sub:'Balances live keyboard pad taps against the loop'},
{key:'drumBusVol',icon:'🥁',name:'Live Drum Machine Bus',sub:'Balances live drum pad hits against the loop'}
];
body=`<div class="daw-bus-grid">${buses.map(b=>{
const v=m[b.key]??1.0;
return `<div class="daw-bus-card"><div class="between"><b style="font-size:12px">${b.icon} ${esc(b.name)}</b><span class="mono" style="font-size:11.5px;font-weight:850"><span data-bus-lbl="${b.key}">${Math.round(v*100)}%</span> · <span data-bus-db="${b.key}" style="color:var(--text-muted)">${fmtMixerDb(v)}</span></span></div><div style="font-size:10.8px;color:var(--text-muted)">${esc(b.sub)}</div><input type="range" data-bus-slider="${b.key}" min="0" max="1.5" step="0.02" value="${v}" data-on-input="d63" data-in0="${esc(b.key)}" aria-label="${esc(b.name)}"></div>`;
}).join('')}</div>`;
}
return `<section class="daw-mixer-panel" aria-label="Studio Audio Mixer" data-no-swipe="1">`
+`<div class="between" style="gap:8px"><div class="row" style="gap:6px"><strong style="font-size:12.6px">🎚️ Studio Mixer</strong><div class="daw-mixer-tabs" role="tablist">`
+[['tracks','🎛️ Track Faders'],['synths','🎹 All 18 Synths'],['buses','🔊 Bus Balance']].map(([id,lbl])=>`<button type="button" role="tab" aria-selected="${m.tab===id?'true':'false'}" class="btn btn-sm ${m.tab===id?'btn-primary':''}" style="min-height:26px;padding:2px 9px;font-size:11px" data-action="d64" data-a0="${esc(id)}">${lbl}</button>`).join('')
+`</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm" style="min-height:26px;padding:2px 8px;font-size:11px" data-action="d65" data-a0="${esc(m.tab)}">↺ Reset</button><button type="button" class="btn btn-sm btn-ghost" style="min-height:26px;padding:2px 7px;font-size:11px" data-action="d66" aria-label="Close Studio Mixer">✕</button></div></div>`
+body+`</section>`;
}
const SEQ_LOOKAHEAD_SEC=0.11,SEQ_TICK_MS=25;
let _seqNextNoteTime=0,_seqSchedStep=0,_seqVisualQueue=[],_seqVisualRaf=0,_seqDrawnStep=-1;
function triggerSeqStepAt(stepIndex,scheduledWhen=null){
const seq=getSeqState(),tracks=seq.tracks||[];
const anySolo=tracks.some(t=>t.solo);
const ctx=ensureAudio();if(!ctx)return;
const bpm=Math.max(40,Math.min(200,Number(seq.bpm)||92));
const stepSec=(60/bpm)/4;
const swingDelay=(stepIndex%2===1)?(stepSec*((Number(seq.swing)||0)/100)*0.62):0;
const when=(typeof scheduledWhen==='number'&&Number.isFinite(scheduledWhen)?scheduledWhen:(ctx.currentTime+0.015))+swingDelay;
const seqBus=getStudioMixer().seqBusVol;
for(const tr of tracks){
if(tr.mute||(anySolo&&!tr.solo))continue;
const tVol=tr.vol===undefined?0.75:Math.max(0,Number(tr.vol)||0);
if(tVol<=0.001||seqBus<=0.001)continue;
const val=tr.steps[stepIndex];
if(tr.kind==='drum'){
if(val&&val>0)playDrumHit(tr.piece||'kick',tr.kit||state.audio.drumKitId,tVol*seqBus*(val===2?1.18:0.92),when);
}else if(tr.kind==='sample'){
if(typeof val==='number'&&val>=0&&typeof playV25SampleSliceAt==='function')playV25SampleSliceAt(val,tVol*seqBus,{filter:tr.sampleFilter||'vocal',pitchSemi:Number(tr.pitchSemi)||0,stepSec,when,durSteps:Number(tr.sliceSteps)||4});
}else if(typeof val==='number'&&val>=0){
playSynthNote(val,tVol*seqBus*0.38,{voiceId:tr.voice||state.audio.voiceId,oct:tr.oct||0,when,chordMode:tr.chord?'triad':'single',ignoreQuiet:true});
}
}
_seqVisualQueue.push({step:stepIndex,time:when});
if(_seqVisualQueue.length>48)_seqVisualQueue.shift();
}
function _pumpSeqVisualHighlights(){
if(!seqPlaying){_seqVisualRaf=0;return;}
if(actx&&_seqVisualQueue.length){
const now=actx.currentTime;
let cur=-1;
while(_seqVisualQueue.length&&_seqVisualQueue[0].time<=now+0.012){
cur=_seqVisualQueue.shift().step;
}
if(cur>=0&&cur!==_seqDrawnStep){
_seqDrawnStep=cur;
seqIdx=cur;
document.querySelectorAll('.daw-step[data-step]').forEach(el=>{
el.classList.toggle('now',Number(el.dataset.step)===cur);
});
}
}
_seqVisualRaf=requestAnimationFrame(_pumpSeqVisualHighlights);
}
function _runSeqLookahead(){
if(!seqPlaying)return;
const ctx=ensureAudio();if(!ctx)return;
const seq=getSeqState();
const len=Math.max(8,Number(seq.length)||16);
const bpm=Math.max(40,Math.min(200,Number(seq.bpm)||92));
const stepSec=(60/bpm)/4;
if(_seqNextNoteTime<ctx.currentTime-0.25){
_seqNextNoteTime=ctx.currentTime+0.02;
_seqVisualQueue=[];
}
let guard=0;
while(_seqNextNoteTime<ctx.currentTime+SEQ_LOOKAHEAD_SEC&&guard<8){
const st=_seqSchedStep%len;
triggerSeqStepAt(st,_seqNextNoteTime);
_seqNextNoteTime+=stepSec;
_seqSchedStep=(st+1)%len;
guard++;
}
}
function restartSeqTimerIfPlaying(){
if(!seqPlaying)return;
if(seqTimer)clearInterval(seqTimer);
seqTimer=setInterval(_runSeqLookahead,SEQ_TICK_MS);
_runSeqLookahead();
}
function toggleSeq(){
if(seqPlaying){stopSeq();syncDawPlayBtns();return;}
const ctx=ensureAudio();if(!ctx)return;
if(ctx.state==='suspended')ctx.resume().catch(()=>{});
seqPlaying=true;seqIdx=0;_seqSchedStep=0;_seqDrawnStep=-1;_seqVisualQueue=[];
_seqNextNoteTime=ctx.currentTime+0.025;
state.audio.seqBpm=getSeqState().bpm||92;
syncNowPlayingLite();
restartSeqTimerIfPlaying();
if(!_seqVisualRaf)_seqVisualRaf=requestAnimationFrame(_pumpSeqVisualHighlights);
syncDawPlayBtns();
}
function stopSeq(){
seqPlaying=false;
if(seqTimer){clearInterval(seqTimer);seqTimer=null;}
if(_seqVisualRaf){cancelAnimationFrame(_seqVisualRaf);_seqVisualRaf=0;}
_seqVisualQueue=[];_seqDrawnStep=-1;
document.querySelectorAll('.daw-step.now').forEach(el=>el.classList.remove('now'));
syncNowPlayingLite();
}
function setSeqBpm(val){const seq=getSeqState();seq.bpm=Math.max(40,Math.min(200,Math.round(Number(val)||92)));state.audio.seqBpm=seq.bpm;saveState(false);restartSeqTimerIfPlaying();document.querySelectorAll('.daw-bpm-lbl').forEach(el=>{el.textContent=seq.bpm+' BPM';});document.querySelectorAll('.daw-bpm-slider').forEach(el=>{if(document.activeElement!==el)el.value=String(seq.bpm);});if(seqPlaying)syncNowPlayingLite();}
function tapSeqTempo(){tactileTick('tap');const now=performance.now();_tapTempoTs=_tapTempoTs.filter(t=>now-t<2400);_tapTempoTs.push(now);if(_tapTempoTs.length>=2){let sum=0;for(let i=1;i<_tapTempoTs.length;i++)sum+=(_tapTempoTs[i]-_tapTempoTs[i-1]);const bpm=Math.round(60000/(sum/(_tapTempoTs.length-1)));setSeqBpm(bpm);}}
function toggleTrackStep(trackId,stepIdx){const seq=getSeqState(),tr=seq.tracks.find(t=>t.id===trackId);if(!tr)return;if(tr.kind==='drum'){tr.steps[stepIdx]=tr.steps[stepIdx]===0?1:(tr.steps[stepIdx]===1?2:0);if(tr.steps[stepIdx]>0)playDrumHit(tr.piece,tr.kit,(tr.vol===undefined?0.8:Number(tr.vol))*getStudioMixer().seqBusVol*(tr.steps[stepIdx]===2?1.15:0.9));}else if(tr.kind==='sample'){const cur=tr.steps[stepIdx];tr.steps[stepIdx]=(cur===undefined||cur<0)?(stepIdx%8):(cur>=7?-1:cur+1);if(tr.steps[stepIdx]>=0&&typeof playV25SampleSliceAt==='function'){const bpm=Math.max(40,Math.min(200,Number(seq.bpm)||92));playV25SampleSliceAt(tr.steps[stepIdx],(tr.vol===undefined?0.85:Number(tr.vol))*getStudioMixer().seqBusVol,{filter:tr.sampleFilter||'vocal',pitchSemi:Number(tr.pitchSemi)||0,stepSec:(60/bpm)/4,durSteps:Number(tr.sliceSteps)||4});}}else{const cur=tr.steps[stepIdx];tr.steps[stepIdx]=(cur===undefined||cur<0)?0:(cur>=7?-1:cur+1);if(tr.steps[stepIdx]>=0)playSynthNote(tr.steps[stepIdx],0.34*(tr.vol===undefined?0.72:Number(tr.vol))*getStudioMixer().seqBusVol,{voiceId:tr.voice,oct:tr.oct||0,chordMode:tr.chord?'triad':'single',ignoreQuiet:true});}
saveState();if(!syncDawStepDom(trackId,stepIdx))renderActiveStudioView();}
function addSeqTrack(kind='synth',opts={}){const seq=getSeqState();if(seq.tracks.length>=16){showToast('Maximum 16 simultaneous tracks reached');return;}
const id=uid();if(kind==='drum'){const used=new Set(seq.tracks.filter(t=>t.kind==='drum').map(t=>t.piece));const nextPiece=opts.piece||(DRUM_PIECES.find(p=>!used.has(p.id))?.id)||DRUM_PIECES[seq.tracks.length%DRUM_PIECES.length].id;const pMeta=DRUM_PIECES.find(p=>p.id===nextPiece)||DRUM_PIECES[0];seq.tracks.push({id,name:opts.name||`${pMeta.name} (${(DRUM_KITS[state.audio.drumKitId]?.name||'Kit').split(' ')[0]})`,kind:'drum',kit:opts.kit||state.audio.drumKitId||'tr808',piece:nextPiece,vol:0.78,mute:false,solo:false,steps:Array(32).fill(0)});}else{const vList=Object.keys(SYNTH_VOICES);const vKey=opts.voice||vList[seq.tracks.length%vList.length];const vMeta=SYNTH_VOICES[vKey]||SYNTH_VOICES.rhodes;seq.tracks.push({id,name:opts.name||vMeta.name,kind:'synth',voice:vKey,oct:0,chord:false,vol:0.68,mute:false,solo:false,steps:Array(32).fill(-1)});}
seq.selectedTrackId=id;tactileTick('done');saveState();renderActiveStudioView();}
function deleteSeqTrack(trackId){const seq=getSeqState();if(seq.tracks.length<=3){showToast('Minimum 3 tracks kept active in Multi-Track Looper');return;}
const idx=seq.tracks.findIndex(t=>t.id===trackId);if(idx<0)return;seq.tracks.splice(idx,1);saveState();renderActiveStudioView();}
function updateSeqTrack(trackId,field,val){const seq=getSeqState(),tr=seq.tracks.find(t=>t.id===trackId);if(!tr)return;if(field==='mute'||field==='solo'||field==='chord')tr[field]=!tr[field];else if(field==='vol'||field==='oct')tr[field]=Number(val);else{tr[field]=val;if(field==='piece'){const p=DRUM_PIECES.find(x=>x.id===val);if(p)tr.name=p.name;}
if(field==='voice'){const v=SYNTH_VOICES[val];if(v)tr.name=v.name;}}
saveState(field!=='vol');if(field==='vol'){const pct=Math.round((Number(tr.vol)||0)*100)+'%',db=fmtMixerDb(tr.vol);document.querySelectorAll(`[data-daw-vol-lbl="${trackId}"]`).forEach(el=>{el.textContent=pct;});document.querySelectorAll(`[data-daw-vol-db="${trackId}"]`).forEach(el=>{el.textContent=db;});document.querySelectorAll(`[data-daw-vol-slider="${trackId}"]`).forEach(el=>{if(document.activeElement!==el)el.value=String(tr.vol);});return;}if(!syncDawTrackDom(trackId))renderActiveStudioView();}
function applyEuclideanToTrack(trackId){const seq=getSeqState(),tr=seq.tracks.find(t=>t.id===trackId);if(!tr)return;const len=seq.length||16;const pulses=tr.kind==='drum'?(tr.piece==='kick'?5:(tr.piece==='snare'?4:11)):6;for(let i=0;i<len;i++){const hit=((i*pulses)%len)<pulses;if(tr.kind==='drum')tr.steps[i]=hit?1:0;else tr.steps[i]=hit?((i*2)%8):-1;}
tactileTick('done');saveState();if(!syncDawTrackDom(trackId))renderActiveStudioView();showToast(`⚡ Auto rhythm applied to ${tr.name}`);}
function shiftSeqTrack(trackId,dir){const seq=getSeqState(),tr=seq.tracks.find(t=>t.id===trackId);if(!tr)return;const len=seq.length||16,slice=tr.steps.slice(0,len);if(dir>0)slice.unshift(slice.pop());else slice.push(slice.shift());for(let i=0;i<len;i++)tr.steps[i]=slice[i];tactileTick('tap');saveState();if(!syncDawTrackDom(trackId))renderActiveStudioView();}
function clearSeqTrack(trackId){const seq=getSeqState(),tr=seq.tracks.find(t=>t.id===trackId);if(!tr)return;tr.steps=Array(32).fill(tr.kind==='drum'?0:-1);saveState();if(!syncDawTrackDom(trackId))renderActiveStudioView();}
function randomizeSeqGroove(){const seq=getSeqState(),len=seq.length||16;seq.tracks.forEach(tr=>{for(let i=0;i<len;i++){if(tr.kind==='drum'){const prob=tr.piece==='kick'?(i%4===0?0.85:0.18):(tr.piece==='snare'?(i%8===4?0.92:0.08):0.52);tr.steps[i]=Math.random()<prob?(Math.random()<0.25?2:1):0;}else{tr.steps[i]=Math.random()<0.34?Math.floor(Math.random()*8):-1;}}});tactileTick('done');saveState();renderActiveStudioView();showToast('🎲 Generated fresh multi-track pattern');}
function switchSeqBank(bank){const seq=getSeqState();seq.banks[seq.bank||'A']=JSON.parse(JSON.stringify(seq.tracks));seq.bank=bank;if(Array.isArray(seq.banks[bank])&&seq.banks[bank].length>=3){seq.tracks=JSON.parse(JSON.stringify(seq.banks[bank]));}
tactileTick('tap');saveState();renderActiveStudioView();showToast(`Switched to Pattern Bank ${bank}`);}
function loadSeqGenrePreset(presetId){const seq=getSeqState();const pad32=(arr,fill)=>{const out=arr.slice();while(out.length<32)out.push(arr[out.length%arr.length]??fill);return out;};const presets={house:{bpm:124,swing:12,scale:'minor',kit:'tr909',tracks:[{id:'tr_k',name:'909 Kick',kind:'drum',kit:'tr909',piece:'kick',vol:0.92,mute:false,solo:false,steps:pad32([2,0,0,0,2,0,0,0,2,0,0,0,2,0,0,0],0)},{id:'tr_c',name:'909 Clap',kind:'drum',kit:'tr909',piece:'clap',vol:0.78,mute:false,solo:false,steps:pad32([0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],0)},{id:'tr_h',name:'909 Offbeat Hat',kind:'drum',kit:'tr909',piece:'oh',vol:0.56,mute:false,solo:false,steps:pad32([0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],0)},{id:'tr_b',name:'TB-303 Acid',kind:'synth',voice:'acid303',oct:0,vol:0.70,mute:false,solo:false,steps:pad32([0,-1,0,2,-1,3,-1,0,4,-1,2,-1,0,-1,5,-1],-1)},{id:'tr_p',name:'Juno-106 Stabs',kind:'synth',voice:'juno',oct:0,chord:true,vol:0.62,mute:false,solo:false,steps:pad32([0,-1,-1,0,-1,-1,2,-1,-1,-1,4,-1,-1,3,-1,-1],-1)}]},drill:{bpm:140,swing:18,scale:'minor',kit:'drill808',tracks:[{id:'tr_k',name:'Drill 808 Sub',kind:'drum',kit:'drill808',piece:'kick',vol:0.95,mute:false,solo:false,steps:pad32([2,0,0,0,0,0,1,0,0,0,2,0,0,0,0,1],0)},{id:'tr_s',name:'Drill Snare',kind:'drum',kit:'drill808',piece:'snare',vol:0.85,mute:false,solo:false,steps:pad32([0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0],0)},{id:'tr_h',name:'Slide Hats',kind:'drum',kit:'drill808',piece:'ch',vol:0.62,mute:false,solo:false,steps:pad32([1,0,0,1,0,0,1,0,1,0,0,1,1,1,0,1],0)},{id:'tr_b',name:'Reese Sub',kind:'synth',voice:'reese',oct:0,vol:0.72,mute:false,solo:false,steps:pad32([0,-1,-1,-1,-1,-1,0,-1,-1,-1,2,-1,-1,-1,1,-1],-1)},{id:'tr_m',name:'Dark Grand',kind:'synth',voice:'grand',oct:0,vol:0.66,mute:false,solo:false,steps:pad32([0,-1,2,-1,4,-1,-1,-1,3,-1,2,-1,0,-1,-1,-1],-1)}]},afrobeats:{bpm:108,swing:22,scale:'pentatonic',kit:'afrobeats',tracks:[{id:'tr_k',name:'Afro Kick',kind:'drum',kit:'afrobeats',piece:'kick',vol:0.90,mute:false,solo:false,steps:pad32([2,0,0,0,1,0,0,0,2,0,0,0,1,0,0,0],0)},{id:'tr_r',name:'Clave / Rim',kind:'drum',kit:'afrobeats',piece:'rim',vol:0.82,mute:false,solo:false,steps:pad32([0,0,0,1,0,0,1,0,0,0,1,0,1,0,0,0],0)},{id:'tr_t',name:'Log Drum',kind:'drum',kit:'afrobeats',piece:'tom',vol:0.80,mute:false,solo:false,steps:pad32([0,0,0,0,0,0,1,0,0,1,0,0,0,0,1,1],0)},{id:'tr_b',name:'FM Bass',kind:'synth',voice:'fm_bass',oct:0,vol:0.72,mute:false,solo:false,steps:pad32([0,-1,-1,2,-1,-1,3,-1,0,-1,-1,4,-1,3,-1,-1],-1)},{id:'tr_k2',name:'Rhodes Groove',kind:'synth',voice:'rhodes',oct:0,chord:true,vol:0.66,mute:false,solo:false,steps:pad32([0,-1,-1,3,-1,-1,4,-1,-1,5,-1,-1,3,-1,-1,-1],-1)}]},dnb:{bpm:172,swing:6,scale:'dorian',kit:'dnb',tracks:[{id:'tr_k',name:'DnB Kick',kind:'drum',kit:'dnb',piece:'kick',vol:0.92,mute:false,solo:false,steps:pad32([2,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0],0)},{id:'tr_s',name:'Break Snare',kind:'drum',kit:'dnb',piece:'snare',vol:0.88,mute:false,solo:false,steps:pad32([0,0,0,0,2,0,0,1,0,1,0,0,2,0,0,0],0)},{id:'tr_h',name:'Fast Hats',kind:'drum',kit:'dnb',piece:'ch',vol:0.58,mute:false,solo:false,steps:pad32([1,1,1,0,1,1,1,1,1,0,1,1,1,1,0,1],0)},{id:'tr_b',name:'Reese Bass',kind:'synth',voice:'reese',oct:0,vol:0.78,mute:false,solo:false,steps:pad32([0,-1,-1,-1,-1,-1,-1,-1,3,-1,-1,-1,2,-1,-1,-1],-1)},{id:'tr_p',name:'Liquid Pad',kind:'synth',voice:'juno',oct:0,chord:true,vol:0.62,mute:false,solo:false,steps:pad32([0,-1,-1,-1,-1,-1,4,-1,-1,-1,-1,-1,5,-1,-1,-1],-1)}]},boombap:{bpm:90,swing:28,scale:'blues',kit:'boombap',tracks:[{id:'tr_k',name:'MPC Kick',kind:'drum',kit:'boombap',piece:'kick',vol:0.92,mute:false,solo:false,steps:pad32([2,0,0,0,0,0,0,1,1,0,1,0,0,0,0,0],0)},{id:'tr_s',name:'Dusty Snare',kind:'drum',kit:'boombap',piece:'snare',vol:0.86,mute:false,solo:false,steps:pad32([0,0,0,0,2,0,0,0,0,0,0,0,2,0,0,0],0)},{id:'tr_h',name:'Swing Hats',kind:'drum',kit:'boombap',piece:'ch',vol:0.56,mute:false,solo:false,steps:pad32([1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,1],0)},{id:'tr_b',name:'Moog Bass',kind:'synth',voice:'moog',oct:0,vol:0.72,mute:false,solo:false,steps:pad32([0,-1,-1,-1,-1,-1,3,-1,2,-1,-1,-1,0,-1,-1,-1],-1)},{id:'tr_w',name:'Wurlitzer Chop',kind:'synth',voice:'wurlitzer',oct:0,chord:true,vol:0.65,mute:false,solo:false,steps:pad32([0,-1,-1,2,-1,-1,-1,-1,4,-1,-1,3,-1,-1,2,-1],-1)}]},synthwave:{bpm:112,swing:6,scale:'minor',kit:'linndrum',tracks:[{id:'tr_k',name:'Linn Kick',kind:'drum',kit:'linndrum',piece:'kick',vol:0.90,mute:false,solo:false,steps:pad32([2,0,0,0,0,0,0,0,2,0,0,0,0,0,1,0],0)},{id:'tr_s',name:'Gated 80s Snare',kind:'drum',kit:'linndrum',piece:'snare',vol:0.86,mute:false,solo:false,steps:pad32([0,0,0,0,2,0,0,0,0,0,0,0,2,0,0,0],0)},{id:'tr_b',name:'Prophet Bass',kind:'synth',voice:'moog',oct:0,vol:0.74,mute:false,solo:false,steps:pad32([0,0,0,0,2,2,2,2,3,3,3,3,4,4,2,2],-1)},{id:'tr_a',name:'Pluck Arp',kind:'synth',voice:'arp_pluck',oct:1,vol:0.64,mute:false,solo:false,steps:pad32([0,2,4,7,0,2,4,7,3,5,7,5,4,2,0,2],-1)},{id:'tr_p',name:'Prophet Brass',kind:'synth',voice:'prophet',oct:0,chord:true,vol:0.62,mute:false,solo:false,steps:pad32([0,-1,-1,-1,-1,-1,-1,-1,5,-1,-1,-1,4,-1,-1,-1],-1)}]}};const pr=presets[presetId];if(!pr)return;seq.bpm=pr.bpm;seq.swing=pr.swing;seq.tracks=pr.tracks;state.audio.scaleId=pr.scale;state.audio.drumKitId=pr.kit;state.audio.seqBpm=pr.bpm;tactileTick('done');saveState();restartSeqTimerIfPlaying();renderActiveStudioView();showToast(`🎛️ Loaded ${presetId.toUpperCase()} multi-track groove (${pr.bpm} BPM)`);}
function autoFillFullScreenTracks(){const seq=getSeqState();const availH=Math.max(260,window.innerHeight-245);const fitCount=Math.max(6,Math.min(14,Math.floor(availH/48)));const extras=[{kind:'drum',piece:'clap',name:'Clap Layer'},{kind:'drum',piece:'oh',name:'Open Hat'},{kind:'drum',piece:'rim',name:'Rim / Clave'},{kind:'drum',piece:'tom',name:'Tom / Log'},{kind:'synth',voice:'arp_pluck',name:'Pluck Arp'},{kind:'synth',voice:'juno',name:'Juno-106 Pad'},{kind:'synth',voice:'supersaw',name:'Supersaw Lead'},{kind:'synth',voice:'dx7',name:'DX7 FM EP'},{kind:'synth',voice:'strings',name:'Warm Strings'},{kind:'drum',piece:'crash',name:'Crash / Perc'}];let idx=0;while(seq.tracks.length<fitCount&&idx<extras.length){const ex=extras[idx++];const exists=seq.tracks.some(t=>(ex.kind==='drum'?(t.kind==='drum'&&t.piece===ex.piece):(t.kind==='synth'&&t.voice===ex.voice)));if(!exists)addSeqTrack(ex.kind,ex);}
saveState();renderActiveStudioView();showToast(`🖥️ Fitted ${seq.tracks.length} tracks to your screen`);}
function toggleStudioRecorder(){const ctx=ensureAudio();if(!ctx||!masterGain){showToast('Audio engine unavailable');return;}
if(_studioRecording&&_studioRecorder){try{_studioRecorder.stop();}catch(e){}
_studioRecording=false;renderActiveStudioView();return;}
if(typeof MediaRecorder==='undefined'||typeof ctx.createMediaStreamDestination!=='function'){showToast('Loop audio recording not supported on this browser');return;}
try{if(!_studioRecNode){_studioRecNode=ctx.createMediaStreamDestination();masterGain.connect(_studioRecNode);}
const mime=MediaRecorder.isTypeSupported('audio/webm;codecs=opus')?'audio/webm;codecs=opus':(MediaRecorder.isTypeSupported('audio/mp4')?'audio/mp4':'');_studioRecChunks=[];_studioRecorder=mime?new MediaRecorder(_studioRecNode.stream,{mimeType:mime}):new MediaRecorder(_studioRecNode.stream);_studioRecorder.ondataavailable=ev=>{if(ev.data&&ev.data.size>0)_studioRecChunks.push(ev.data);};_studioRecorder.onstop=()=>{const blob=new Blob(_studioRecChunks,{type:mime||'audio/webm'});const ext=(mime||'').includes('mp4')?'m4a':'webm';const url=URL.createObjectURL(blob),fname=`MORNDEL-Loop-${getSeqState().bpm}bpm-${todayISO()}.${ext}`;const recId='rec_'+uid();_mdMediaObjectUrls.set(recId,url);_localFileHandles.set(recId,blob);localTracks.unshift({id:recId,name:fname.replace(/\.[^.]+$/,''),title:fname.replace(/\.[^.]+$/,''),artist:'MORNDEL Studio',folder:'Recorded Loops',rootName:'Recorded Loops',ext,sizeBytes:blob.size,sizeMB:(blob.size/1048576).toFixed(2)+' MB',url,addedAt:Date.now(),downloadable:true,hasBlob:true,needsReconnect:false});idbSaveMediaBlob(recId,blob,{name:fname,mime:blob.type||''}).catch(()=>{});syncMusicGrabberCache();const a=document.createElement('a');a.href=url;a.download=fname;a.click();showToast(`⬇ Recorded & downloaded ${fname}`);renderActiveStudioView();};_studioRecorder.start();_studioRecording=true;if(!seqPlaying)toggleSeq();renderActiveStudioView();showToast('⏺ Recording live synth & drum loop — tap Stop Rec to save & download');}catch(e){showToast('Could not start loop recorder');}}
function buildMultiTrackGridHtml(isFullScreen=false){const seq=getSeqState(),sc=SCALES[state.audio.scaleId]||SCALES.pentatonic;const len=seq.length||16;const stepsArr=Array.from({length:len},(_,i)=>i);return `<div class="daw-track-list ${isFullScreen?'fs-daw-tracks':''}">${seq.tracks.map(tr=>{const isSel=seq.selectedTrackId===tr.id;const rowCls=`${tr.kind==='drum'?'drum':(tr.kind==='sample'?'sample':(['moog','reese','fm_bass'].includes(tr.voice)?'bass':''))} ${tr.mute?'muted':''} ${isSel&&seq.overdub?'armed':''}`;return `<div class="daw-track-row ${rowCls}" data-daw-track="${tr.id}" data-action="d67" data-a0="${esc(tr.id)}"><div class="daw-track-ctrl"><div class="between" style="gap:4px"><span data-daw-name="1" style="font-size:11.5px;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${tr.kind==='drum'?'🥁':(tr.kind==='sample'?'🎛️':'🎹')} ${esc(tr.name)}</span><div class="row" style="gap:2px;flex-shrink:0"><button type="button" data-daw-btn="mute" class="btn btn-sm ${tr.mute?'btn-rose':''}" style="min-height:24px;padding:1px 5px;font-size:10px" data-action="d68" data-a0="${esc(tr.id)}" title="Mute">M</button><button type="button" data-daw-btn="solo" class="btn btn-sm ${tr.solo?'btn-warm':''}" style="min-height:24px;padding:1px 5px;font-size:10px" data-action="d69" data-a0="${esc(tr.id)}" title="Solo">S</button>${tr.kind==='synth'?`<button type="button" data-daw-btn="chord" class="btn btn-sm ${tr.chord?'btn-indigo':''}" style="min-height:24px;padding:1px 5px;font-size:10px" data-action="d70" data-a0="${esc(tr.id)}" title="Play Chords">Chord</button>`:''}<button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 5px;font-size:10px" data-action="d71" data-a0="${esc(tr.id)}" title="Auto Rhythm">⚡</button><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 4px;font-size:10px" data-action="d72" data-a0="${esc(tr.id)}" title="Shift Left">◀</button><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 4px;font-size:10px" data-action="d73" data-a0="${esc(tr.id)}" title="Shift Right">▶</button><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 4px;font-size:10px" data-action="d74" data-a0="${esc(tr.id)}" title="Clear Track">⌫</button><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 4px;font-size:10px" data-action="d75" data-a0="${esc(tr.id)}" title="Remove Track">✕</button></div></div><div class="row" style="gap:4px">${tr.kind==='drum'?`<select class="select" style="min-height:24px;padding:1px 5px;font-size:10.5px;flex:1" data-action="d4" data-on-change="d76" data-ch0="${esc(tr.id)}">${Object.values(DRUM_KITS).map(k=>`<option value="${k.id}" ${tr.kit===k.id?'selected':''}>${k.name}</option>`).join('')}</select><select class="select" style="min-height:24px;padding:1px 5px;font-size:10.5px;width:72px" data-action="d4" data-on-change="d77" data-ch0="${esc(tr.id)}">${DRUM_PIECES.map(p=>`<option value="${p.id}" ${tr.piece===p.id?'selected':''}>${p.short}</option>`).join('')}</select>`:(tr.kind==='sample'?`<select class="select" style="min-height:24px;padding:1px 5px;font-size:10.5px;flex:1" data-action="d4" data-on-change="d1015" data-ch0="${esc(tr.id)}" title="Remix Stem Filter">${[['vocal','🎤 Vocal/Mid'],['full','🔊 Full Mix'],['lofi','📻 Warm Lo-Fi'],['airy','✨ Airy Top']].map(([fk,fl])=>`<option value="${fk}" ${(tr.sampleFilter||'vocal')===fk?'selected':''}>${fl}</option>`).join('')}</select><select class="select" style="min-height:24px;padding:1px 4px;font-size:10.5px;width:62px" data-action="d4" data-on-change="d1016" data-ch0="${esc(tr.id)}" title="Pitch Shift (Semitones)">${[-4,-3,-2,-1,0,1,2,3,4].map(st=>`<option value="${st}" ${(Number(tr.pitchSemi)||0)===st?'selected':''}>${st>=0?'+'+st:st} st</option>`).join('')}</select>`:`<select class="select" style="min-height:24px;padding:1px 5px;font-size:10.5px;flex:1" data-action="d4" data-on-change="d78" data-ch0="${esc(tr.id)}">${Object.entries(SYNTH_VOICES).map(([k,v])=>`<option value="${k}" ${tr.voice===k?'selected':''}>${v.name}</option>`).join('')}</select><select class="select" style="min-height:24px;padding:1px 4px;font-size:10.5px;width:58px" data-action="d4" data-on-change="d79" data-ch0="${esc(tr.id)}" title="Octave">${[-2,-1,0,1,2].map(o=>`<option value="${o}" ${(tr.oct||0)===o?'selected':''}>${o>=0?'+'+o:o} Oct</option>`).join('')}</select>`)}<span class="daw-vol-inline" data-action="d4"><input type="range" data-daw-vol-slider="${tr.id}" min="0" max="1.25" step="0.02" value="${tr.vol??0.75}" style="width:52px" data-on-input="d57" data-in0="${esc(tr.id)}" title="Track Volume"><span class="daw-vol-pct" data-daw-vol-lbl="${tr.id}">${Math.round((tr.vol??0.75)*100)}%</span></span></div></div><div class="daw-steps-grid steps-${len}">${stepsArr.map(i=>{const{isOn,lbl}=_dawStepMeta(tr,tr.steps[i],sc);return `<button type="button" class="daw-step ${i%4===0?'beat-start':''} ${isOn?'on':''} ${seqPlaying&&(seqIdx-1+len)%len===i?'now':''}" data-step="${i}" data-action="d80" data-a0="${esc(tr.id)}" data-a1="${i}">${lbl}</button>`;}).join('')}</div></div>`;}).join('')}</div>`;}
function toggleStudioFullScreen(force){
const ov=document.getElementById('studioFsOverlay');
_studioFsOpen=typeof force==='boolean'?force:!_studioFsOpen;
if(ov)ov.classList.toggle('open',_studioFsOpen);
if(typeof mdLayerSync==='function')mdLayerSync('studioFs',_studioFsOpen,'🎹 Studio','studioFsOverlay',()=>toggleStudioFullScreen(false));
if(typeof _syncBodyModalLock==='function')_syncBodyModalLock();
if(typeof syncOverlayInertState==='function')syncOverlayInertState();
if(_studioFsOpen){renderStudioFsOverlay();}
else if(state.activeTab==='audio'){renderWorkspace();}
}
function renderStudioFsOverlay(){
const host=document.getElementById('studioFsHost');
if(!host)return;
const prevTracks=host.querySelector('.fs-daw-tracks');
const savedTop=prevTracks?prevTracks.scrollTop:0;
const savedLeft=prevTracks?prevTracks.scrollLeft:0;
const savedHostTop=host.scrollTop||0;
const seq=getSeqState(),sc=SCALES[state.audio.scaleId]||SCALES.pentatonic,kit=DRUM_KITS[state.audio.drumKitId]||DRUM_KITS.tr808;
setTranslatedHtml(host,`<div class="daw-transport"><div class="row" style="gap:6px"><strong>🎹 MUSIC MAKER</strong><span class="badge b-accent mono">${seq.tracks.length} Tracks</span><button type="button" data-daw-play-btn="fs" class="btn btn-sm ${seqPlaying?'btn-rose':'btn-primary'}" data-action="d81">${seqPlaying?'⏹ Stop':'▶ Play Loop'}</button><button type="button" class="btn btn-sm ${_studioRecording?'btn-rose':'btn-soft'}" data-action="d82">${_studioRecording?'⏹ Stop & Save':'⏺ Rec Loop'}</button><button type="button" class="btn btn-sm daw-overdub-btn ${seq.overdub?'btn-rose':''}" data-action="d83">🔴 Record Live</button><button type="button" class="btn btn-sm ${_v24AiFsOpen?'btn-primary':'btn-indigo'}" data-action="d1007" title="Open AI Music Maker — prompt a full multitrack song or regenerate individual stems">✨ AI Maker</button><button type="button" class="btn btn-sm ${getStudioMixer().open?'btn-primary':'btn-soft'}" data-action="d84" title="Open Studio Mixer — balance individual synth voices, tracks &amp; buses">🎚️ Mixer</button><button type="button" data-midi-pill="1" class="v12-midi-pill ${_studioMidiActive?'live':''}" data-action="d85" title="Connect a USB or Bluetooth MIDI keyboard controller">${_studioMidiActive?`🎹 MIDI (${_studioMidiInputs.length})`:'🎹 MIDI'}</button><button type="button" class="btn btn-sm" data-action="d824" title="Stack or switch any integrated module on top">⧉ Layers</button></div><div class="row" style="gap:6px"><span class="badge b-warm mono daw-bpm-lbl">${seq.bpm} BPM</span><input type="range" class="daw-bpm-slider" min="40" max="200" step="1" value="${seq.bpm}" style="width:92px" data-on-input="d86"><button type="button" class="btn btn-sm" data-action="d87">Tap</button><span class="mono daw-swing-lbl" style="font-size:11px">Swing ${seq.swing||0}%</span><input type="range" class="daw-swing-slider" min="0" max="60" step="2" value="${seq.swing||0}" style="width:62px" data-on-input="d88">${[8,16,32].map(n=>`<button type="button" class="btn btn-sm ${(seq.length||16)===n?'btn-primary':''}" style="min-height:26px;padding:1px 7px" data-action="d89" data-a0="${n}">${n}</button>`).join('')} ${['A','B','C','D'].map(b=>`<button type="button" class="btn btn-sm ${(seq.bank||'A')===b?'btn-indigo':''}" style="min-height:26px;padding:1px 7px" data-action="d90" data-a0="${esc(b)}">${b}</button>`).join('')}<button type="button" class="btn btn-sm btn-soft" data-action="d91" title="Auto-add tracks to fill full screen">⊞ Fill Screen</button><button type="button" class="btn btn-sm" data-action="d92">+ Drum</button><button type="button" class="btn btn-sm" data-action="d93">+ Synth</button><button type="button" class="btn btn-sm" data-action="d94" aria-label="Randomize groove">🎲</button><button type="button" class="btn btn-sm btn-primary" data-action="d95">← Exit (Esc)</button></div></div>${_v24AiFsOpen?renderV24AiMusicMakerHtml(true):''}${buildMultiTrackGridHtml(true)}${buildStudioMixerHtml(true)}<div class="fs-daw-dock"><div class="grid-2" style="gap:10px"><div><div class="between mb-10" style="margin-bottom:5px"><span style="font-size:11.5px;font-weight:800">🥁 ${esc(kit.name)} Live Pads</span><div class="row" style="gap:5px"><select class="select" style="width:154px;min-height:24px;padding:1px 6px;font-size:11px" data-on-change="d96">${Object.values(DRUM_KITS).map(k=>`<option value="${k.id}" ${state.audio.drumKitId===k.id?'selected':''}>${k.icon} ${k.name}</option>`).join('')}</select><span class="daw-vol-inline" title="Live Drum Pads volume"><span style="font-size:10.5px">🔊</span><input type="range" data-bus-slider="drumBusVol" min="0" max="1.5" step="0.02" value="${getStudioMixer().drumBusVol}" style="width:58px" data-on-input="d97"><span class="daw-vol-pct" data-bus-lbl="drumBusVol">${Math.round(getStudioMixer().drumBusVol*100)}%</span></span></div></div><div class="row" style="gap:4px">${DRUM_PIECES.map(p=>`<button type="button" class="drum-pad" style="flex:1;min-width:56px;min-height:40px;font-size:11px" data-dpad="${p.id}" data-on-pointerdown="d98" data-pd0="${esc(p.id)}"><span>${p.icon} ${p.short}</span></button>`).join('')}</div></div><div><div class="between" style="margin-bottom:5px"><span style="font-size:11.5px;font-weight:800">🎹 ${esc((SYNTH_VOICES[state.audio.voiceId]||SYNTH_VOICES.rhodes).name)} · ${esc(sc.name)}</span><div class="row" style="gap:4px"><select class="select" style="width:130px;min-height:24px;padding:1px 6px;font-size:11px" data-on-change="d99">${Object.entries(SYNTH_VOICES).map(([k,v])=>`<option value="${k}" ${state.audio.voiceId===k?'selected':''}>${v.name}</option>`).join('')}</select><select class="select" style="width:115px;min-height:24px;padding:1px 6px;font-size:11px" data-on-change="d100">${Object.entries(SCALES).map(([k,v])=>`<option value="${k}" ${state.audio.scaleId===k?'selected':''}>${v.name}</option>`).join('')}</select><span class="daw-vol-inline" title="Individual volume for active synth voice"><span style="font-size:10.5px">🔊</span><input type="range" data-active-synth-vol-slider="1" data-vvol-slider="${state.audio.voiceId||'rhodes'}" min="0" max="1.5" step="0.02" value="${getSynthVoiceVol(state.audio.voiceId||'rhodes')}" style="width:62px" data-on-input="d101"><span class="daw-vol-pct" data-active-synth-vol-lbl="1" data-vvol-lbl="${state.audio.voiceId||'rhodes'}">${Math.round(getSynthVoiceVol(state.audio.voiceId||'rhodes')*100)}%</span></span></div></div><div class="row" style="gap:4px">${sc.labels.map((l,i)=>`<button type="button" class="synth-pad" style="flex:1;min-width:34px;min-height:40px;font-size:11px" data-spad="${i}" data-on-pointerdown="d102" data-pd0="${i}">${l}</button>`).join('')}</div></div></div></div>`);
const nextTracks=host.querySelector('.fs-daw-tracks');
if(nextTracks&&(savedTop>0||savedLeft>0)){
nextTracks.scrollTop=savedTop;
nextTracks.scrollLeft=savedLeft;
requestAnimationFrame(()=>{
const t=host.querySelector('.fs-daw-tracks');
if(t){t.scrollTop=savedTop;t.scrollLeft=savedLeft;}
});
}
if(savedHostTop>0)host.scrollTop=savedHostTop;
}
function _normSearchStr(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’`]/g,'').replace(/[^a-z0-9&+ -]/g,' ').replace(/\s+/g,' ').trim();}
function _levenshtein(a,b){
const s=_normSearchStr(a),t=_normSearchStr(b);
if(!s)return t.length;if(!t)return s.length;if(s===t)return 0;
const m=s.length,n=t.length;
const d=Array.from({length:m+1},()=>new Uint16Array(n+1));
for(let i=0;i<=m;i++)d[i][0]=i;
for(let j=0;j<=n;j++)d[0][j]=j;
for(let i=1;i<=m;i++){
for(let j=1;j<=n;j++){
const cost=s.charCodeAt(i-1)===t.charCodeAt(j-1)?0:1;
let v=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+cost);
if(i>1&&j>1&&s.charCodeAt(i-1)===t.charCodeAt(j-2)&&s.charCodeAt(i-2)===t.charCodeAt(j-1)){
v=Math.min(v,d[i-2][j-2]+cost);
}
d[i][j]=v;
}
}
return d[m][n];
}
function _phoneticKey(str){
return _normSearchStr(str)
.replace(/\b(the|a|an|of|and|in|on|to|my|your|feat|ft|featuring|with|official|audio|video|hd|hq|remastered|remaster)\b/g,' ')
.replace(/^(kn|gn|pn|wr)/g,m=>m[1])
.replace(/ph/g,'f').replace(/gh/g,'').replace(/ck/g,'k').replace(/qu/g,'k')
.replace(/(sh|ch|ti|ci)/g,'x').replace(/[sz]+/g,'s').replace(/[dt]+/g,'t')
.replace(/[bp]+/g,'b').replace(/[vw]+/g,'v').replace(/[jg]+/g,'j')
.replace(/[cgkq]+/g,'k').replace(/[aeiouy]+/g,'a').replace(/(.)\1+/g,'$1')
.replace(/\s+/g,'');
}
function _fuzzyMatchScore(query,target){
const q=_normSearchStr(query),t=_normSearchStr(target);
if(!q||!t)return 0;
if(t===q)return 100;
if(t.startsWith(q))return 92;
if(t.includes(q))return 84;
const qWords=q.split(' ').filter(w=>w.length>=2);
const tWords=t.split(' ').filter(w=>w.length>=2);
let matchedWords=0,nearWords=0;
for(const qw of qWords){
if(tWords.some(tw=>tw===qw||tw.startsWith(qw)||(qw.length>=4&&tw.includes(qw)))){matchedWords++;continue;}
const phQw=_phoneticKey(qw);
if(tWords.some(tw=>_levenshtein(qw,tw)<=(qw.length>=6?2:1)||(phQw.length>=3&&_phoneticKey(tw)===phQw)))nearWords++;
}
if(qWords.length&&matchedWords===qWords.length)return 80;
const wordRatio=qWords.length?(matchedWords+nearWords*0.78)/qWords.length:0;
const dist=_levenshtein(q,t);
const maxLen=Math.max(q.length,t.length,1);
const editSim=Math.max(0,1-dist/maxLen);
const phQ=_phoneticKey(q),phT=_phoneticKey(t);
const phHit=(phQ.length>=3&&phT.length>=3&&(phT===phQ||phT.includes(phQ)||phQ.includes(phT)||_levenshtein(phQ,phT)<=2))?0.38:0;
return Math.round(Math.min(96,(wordRatio*58)+(editSim*32)+(phHit*36)));
}
const _EXTRA_TYPO_FIXES={
'bohemain':'bohemian','rapsody':'rhapsody','rapsodie':'rhapsody','stariway':'stairway','beatels':'beatles','beetles':'beatles',
'queeen':'queen','fredy mercury':'freddie mercury','freddy mercury':'freddie mercury','elvis presly':'elvis presley',
'jimi hendriks':'jimi hendrix','jimmy hendrix':'jimi hendrix','led zeplin':'led zeppelin','pink floyd':'pink floyd',
'nirvanna':'nirvana','kurt cobane':'kurt cobain','eminem':'eminem','eminen':'eminem','slim shady':'eminem',
'ed sheeran':'ed sheeran','ed sheran':'ed sheeran','adele':'adele','adelle':'adele','bruno marz':'bruno mars',
'justin beber':'justin bieber','ariana grandee':'ariana grande','lady gagga':'lady gaga','elton jon':'elton john',
'phil colins':'phil collins','fleetwod mac':'fleetwood mac','bobby marley':'bob marley','nina simon':'nina simone',
'miles davis':'miles davis','john coltrain':'john coltrane','aretha':'aretha franklin','sam cook':'sam cooke',
'otis reding':'otis redding','al greene':'al green','curtis mayfeild':'curtis mayfield','james browne':'james brown',
'fela cuti':'fela kuti','tems':'tems','asake':'asake','rema':'rema','davido':'davido','central c':'central cee',
'j hus':'j hus','aj tracey':'aj tracey','giggs':'giggs','wiley':'wiley','dizzee':'dizzee rascal','dizzy rascal':'dizzee rascal',
'prodigy':'the prodigy','massive atack':'massive attack','portished':'portishead','aphex':'aphex twin','burial':'burial',
'fourtet':'four tet','bicep':'bicep','calvin haris':'calvin harris','tiesto':'tiësto','avicii':'avicii','avici':'avicii',
'skrilex':'skrillex','disclosure':'disclosure','kaytranada':'kaytranada','anderson paak':'anderson .paak',
'mf doom':'mf doom','nas':'nas','wu tang':'wu-tang clan','outkast':'outkast','outcast':'outkast','a tribe':'a tribe called quest',
'de la soul':'de la soul','erykah badu':'erykah badu','erika badu':'erykah badu','dangelo':"d'angelo",'jill scot':'jill scott',
'luther vandros':'luther vandross','chaka kahn':'chaka khan','earth wind':'earth, wind & fire','chic':'chic','nile rodgers':'nile rodgers',
'celine dion':'céline dion','celin dion':'céline dion','mariah carey':'mariah carey','maria carey':'mariah carey',
'beethoven':'ludwig van beethoven','bethoven':'ludwig van beethoven','mozart':'wolfgang amadeus mozart','mosart':'wolfgang amadeus mozart',
'chopin':'frédéric chopin','debussy':'claude debussy','vivaldi':'antonio vivaldi','tchaikovsky':'pyotr ilyich tchaikovsky','bach':'johann sebastian bach',
'acdc':'ac/dc','guns n roses':"guns n' roses",'red hot chili':'red hot chili peppers','linkin park':'linkin park','lincoln park':'linkin park',
'system of a down':'system of a down','deftones':'deftones','slipknot':'slipknot','tool':'tool','oasis':'oasis','blur':'blur',
'gorilaz':'gorillaz','gorillas':'gorillaz','the smiths':'the smiths','joy divison':'joy division','the cure':'the cure','depeche':'depeche mode'
};
function _applyUnderHoodCorrection(raw){
const norm=_normSearchStr(raw);
if(!norm)return{corrected:'',changed:false,matchedGenres:[]};
let corrected=norm,changed=false;
const allFixes=Object.assign({},_SEARCH_TYPO_FIXES,_EXTRA_TYPO_FIXES);
if(allFixes[norm]){corrected=allFixes[norm];changed=true;}
else{
for(const[bad,good]of Object.entries(allFixes)){
if(bad.includes(' ')&&corrected.includes(bad)){corrected=corrected.replace(bad,good);changed=true;}
}
const parts=corrected.split(' ').map(w=>{
if(allFixes[w]){changed=true;return allFixes[w];}
if(w.length>=4){for(const g of _SEARCH_GENRE_MATRIX){if(_levenshtein(w,g.key)===1){changed=true;return g.key;}}}
return w;
});
corrected=parts.join(' ').replace(/\s+/g,' ').trim();
}
const matchedGenres=_SEARCH_GENRE_MATRIX.filter(g=>g.aliases.some(al=>corrected===al||corrected.includes(al)||(corrected.length>=4&&_levenshtein(corrected,al)<=1)));
return{corrected,changed:changed&&corrected!==norm,matchedGenres};
}
function _detectVersionTag(title,album=''){
const s=`${title||''} ${album||''}`;
if(/\b(live|concert|session|unplugged|tiny desk|in concert|mtv unplugged|bbc session|at the|live at|live from)\b/i.test(s))return'Live';
if(/\b(acoustic|stripped|piano version|unplugged)\b/i.test(s))return'Acoustic';
if(/\b(remix|rmx|rework|vip|bootleg|club mix|dance mix|edit|flip|mashup)\b/i.test(s))return'Remix';
if(/\b(dub|version|riddim|dubplate)\b/i.test(s))return'Dub';
if(/\b(instrumental|beats|karaoke|backing)\b/i.test(s))return'Instrumental';
if(/\b(extended|12"|12 inch|long version|full version|club version)\b/i.test(s))return'Extended';
if(/\b(demo|alternate|alt take|rough mix|outtake|rarit)\b/i.test(s))return'Demo';
if(/\b(remaster|deluxe|anniversary)\b/i.test(s))return'Remaster';
return'';
}
function _isKnockoffOrSpam(title,artist,rawQ){
const hay=`${title||''} ${artist||''}`.toLowerCase(),ql=String(rawQ||'').toLowerCase();
if(/\b(karaoke|ringtone|in the style of|made famous by|tribute band|tribute to|8-bit|8 bit|lullaby babies|music box version|midi version|backing track)\b/i.test(hay)){
if(!/\b(karaoke|tribute|lullaby|8-bit|instrumental|backing)\b/i.test(ql))return true;
}
return false;
}
function _parseDurationSec(durStr){
if(typeof durStr==='number'&&Number.isFinite(durStr))return Math.max(0,Math.round(durStr));
const s=String(durStr||'').trim();
if(!s)return 0;
if(/^\d+(\.\d+)?$/.test(s))return Math.round(Number(s));
const parts=s.split(':').map(x=>Number(x));
if(parts.some(x=>!Number.isFinite(x)))return 0;
if(parts.length===3)return parts[0]*3600+parts[1]*60+parts[2];
if(parts.length===2)return parts[0]*60+parts[1];
return 0;
}
function _fmtDurSec(sec){
const n=Math.max(0,Math.round(Number(sec)||0));
if(!n)return'';
const h=Math.floor(n/3600),m=Math.floor((n%3600)/60),s=n%60;
return h?`${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${m}:${String(s).padStart(2,'0')}`;
}
function _isArtistOrFeaturingMatch(query,track,canonicalArtists=[]){
const targets=[_normSearchStr(query),...canonicalArtists.map(_normSearchStr)].filter(x=>x&&x.length>=2);
if(!targets.length)return{match:false,featuring:false,score:0};
const art=_normSearchStr(track.artist||'');
const ttl=_normSearchStr(track.title||'');
let best={match:false,featuring:false,score:0};
for(const q of targets){
const qEsc=q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const featRe=new RegExp(`(?:feat\\.?|ft\\.?|featuring|with|&|x)\\s+[^)\\]]*${qEsc}`,'i');
const artDirect=art===q||art.startsWith(q+' ')||art.includes(q)||(q.includes(art)&&art.length>=4);
const artFuzzy=_fuzzyMatchScore(q,art);
const phArt=_phoneticKey(art),phQ=_phoneticKey(q);
const phEq=phQ.length>=4&&phArt.length>=4&&(phArt===phQ||phArt.includes(phQ)||phQ.includes(phArt));
const inTitleFeat=featRe.test(ttl)||(ttl.includes(q)&&/\b(feat|ft|featuring|remix|dub|version|with|prod)\b/i.test(ttl));
const inArtFeat=/\b(feat|ft|featuring|&|x|,|with)\b/i.test(art)&&(art.includes(q)||artFuzzy>=74);
let cand={match:false,featuring:false,score:0};
if(artDirect&&!inArtFeat)cand={match:true,featuring:false,score:art===q?100:93};
else if(inTitleFeat||inArtFeat)cand={match:true,featuring:true,score:89};
else if(artFuzzy>=75||phEq)cand={match:true,featuring:false,score:Math.max(artFuzzy,phEq?84:0)};
if(cand.score>best.score)best=cand;
}
return best;
}
function _dedupeTrackList(list){
const seenUrl=new Set(),seenKey=new Map(),out=[];
for(const t of list){
if(!t)continue;
if(t.streamUrl&&seenUrl.has(t.streamUrl))continue;
const ver=_normSearchStr(t.versionTag||_detectVersionTag(t.title,t.album||''));
const durBucket=t.durationSec?Math.round(t.durationSec/20):0;
const baseKey=`${_normSearchStr(t.title).slice(0,34)}|${_normSearchStr(t.artist).slice(0,24)}|${ver||'orig'}`;
const prevIdx=seenKey.get(baseKey);
if(prevIdx!==undefined){
const prev=out[prevIdx];
if(!prev.isFullLength&&t.isFullLength){
out[prevIdx]=Object.assign({},prev,t,{artwork:t.artwork||prev.artwork,album:t.album||prev.album,year:t.year||prev.year});
if(t.streamUrl)seenUrl.add(t.streamUrl);
continue;
}
if(prev.isFullLength&&t.isFullLength&&Math.abs((prev.durationSec||0)-(t.durationSec||0))>=30){
}else{
continue;
}
}
if(t.streamUrl)seenUrl.add(t.streamUrl);
seenKey.set(baseKey,out.length);
out.push(t);
}
return out;
}
function _buildRecallVariants(query){
const norm=_normSearchStr(query);
const stop=new Set(['the','a','an','of','and','in','on','to','for','with','by','my','you','me','is','it','feat','ft','featuring','song','track','music','tune','full','version','official']);
const words=norm.split(' ').filter(w=>w.length>=2&&!stop.has(w));
const variants=[];
if(words.length>=2){
variants.push(words.slice(0,Math.min(3,words.length)).join(' '));
variants.push(words.slice(-2).join(' '));
const longest=words.slice().sort((a,b)=>b.length-a.length)[0];
if(longest&&longest.length>=4)variants.push(longest);
}else if(norm.length>=5){
variants.push(norm.slice(0,Math.max(4,norm.length-2)));
}
return[...new Set(variants.filter(v=>v&&v!==norm))].slice(0,4);
}
function _searchLocalStationsUnderHood(query,matchedGenres){
const q=_normSearchStr(query);
const extraTags=matchedGenres.flatMap(g=>[...g.tags,...g.aliases]);
const hits=[];
for(const s of getAllStations()){
const hay=_normSearchStr(`${s.name||''} ${s.desc||''} ${s.cat||''} ${s.mux||''} ${s.moodTag||''} ${s.band||''}`);
let sc=_fuzzyMatchScore(q,hay);
for(const tg of extraTags){if(tg.length>=3&&hay.includes(tg))sc=Math.max(sc,80);}
if(sc>=52){
hits.push({id:s.id,name:s.name||s.station,url:s.url||'',band:stationBandGroup(s),mux:s.mux||'Live Radio',cat:s.cat||'Live Radio',desc:s.desc||'',icon:s.icon||'📻',engine:'stream',localPresetId:s.id,_score:sc});
}
}
return hits.sort((a,b)=>b._score-a._score);
}
function _parseDjIntent(rawInput){
const orig=String(rawInput||'').trim();
const yearM=orig.match(/\b(19[5-9]\d|20[0-2]\d)\b/);
const decM=orig.match(/\b((?:19)?[5-9]0s|20[0-2]0s|noughties|eighties|nineties|seventies|sixties)\b/i);
const isChart=/\b(chart|charts|top\s*\d+|number\s*1|no\.?\s*1|#1|billboard|hits|trending|viral|hot\s*100|official\s*charts|singles)\b/i.test(orig);
const isLyric=/\b(goes|lyric|lyrics|chorus|hook|words|line|singing|sings|something\s+like|that\s+song)\b/i.test(orig)||orig.split(/\s+/).length>=5;
let stripped=orig
.replace(/^(?:please\s+)?(?:find|play|search|lookup|get|give\s+me|what(?:'s|\s+is)|who\s+(?:sang|sings|made|produced|wrote))\s+(?:me\s+)?(?:that\s+|the\s+)?(?:song|tune|track|music|record|album|artist|singer)?\s*(?:that\s+goes|with\s+lyrics|with\s+the\s+words|called|named|by|from|about)?\s*/i,'')
.replace(/\b(?:song|tune|track)\s+(?:that\s+goes|with\s+lyrics|called|by)\b/gi,' ')
.replace(/["'“”‘’?]+/g,' ')
.replace(/\s+/g,' ').trim();
if(stripped.length<2)stripped=orig;
return{orig,stripped,year:yearM?yearM[1]:'',decade:decM?decM[1].toLowerCase():'',isChart,isLyric};
}
function _extractWikiLeads(wikiQueryRes,wikiOpenRes,rawQ){
const leads=new Set(),artists=new Set(),snippets=[];
const cleanHtml=s=>scrubUserText(String(s||'').replace(/<[^>]+>/g,' ').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ').trim());
const stripParen=t=>String(t||'').replace(/\s*\((?:song|album|band|musician|singer|rapper|dj|producer|record|single|ep|mixtape|disambiguation|[^)]*song|[^)]*album|[^)]*band)\)\s*$/i,'').trim();
const isMusicRelevant=txt=>/\b(song|single|album|track|band|singer|rapper|musician|composer|dj|producer|record|chart|billboard|grammy|brit|riddim|discography|vocalist|guitarist|soundtrack|music|ep|lp|remix|released)\b/i.test(txt);
const pages=Array.isArray(wikiQueryRes?.query?.search)?wikiQueryRes.query.search:[];
for(const pg of pages.slice(0,10)){
const title=cleanHtml(pg.title||''),snip=cleanHtml(pg.snippet||'');
if(!isMusicRelevant(title+' '+snip))continue;
const baseTitle=stripParen(title);
if(baseTitle&&baseTitle.length>=2&&!/^list of\b/i.test(baseTitle)){
leads.add(baseTitle);
if(/\b(singer|musician|band|rapper|dj|composer|vocalist|duo|group|artist)\b/i.test(title+' '+snip.slice(0,95)))artists.add(baseTitle);
}
const byMatch=snip.match(/is a (?:\d{4} )?(?:song|single|track) (?:recorded |performed |written )?by (?:[A-Za-z-]+ ){0,3}?([A-Z][A-Za-z0-9.&'\- ]{1,42}?)(?:,|\.| from| released| featuring| written)/i);
if(byMatch&&byMatch[1]){
const art=byMatch[1].trim();
leads.add(`${baseTitle} ${art}`.trim());
leads.add(art);artists.add(art);
}
const quoted=(snip.match(/"([^"]{2,48})"/g)||[]).map(x=>x.slice(1,-1).trim());
quoted.slice(0,4).forEach(q=>{if(q.length>=2&&!/^(the|and|for|with)$/i.test(q))leads.add(q);});
if(snippets.length<1&&snip.length>24){
snippets.push(`${baseTitle}: ${snip.slice(0,155)}${snip.length>155?'…':''}`);
}
}
if(Array.isArray(wikiOpenRes)&&Array.isArray(wikiOpenRes[1])){
wikiOpenRes[1].slice(0,6).forEach(t=>{
const cl=stripParen(cleanHtml(t));
if(cl&&cl.length>=2&&!/^list of\b/i.test(cl)&&_normSearchStr(cl)!==_normSearchStr(rawQ))leads.add(cl);
});
}
return{leads:Array.from(leads).slice(0,14),artists:Array.from(artists).slice(0,6),brief:snippets[0]||''};
}
function _selectWorldStorefronts(activeQ,matchedGenres){
const cc=new Set(['gb','us']);
matchedGenres.forEach(g=>g.countries.forEach(c=>cc.add(c.toLowerCase())));
if(/\b(reggae|dancehall|roots|dub|riddim|jamaica|kingston|marley|kartel|buju|beenie|shabba|chronixx|koffee|popcaan|beres|tubby|pablo)\b/i.test(activeQ))cc.add('jm');
if(/\b(afro|amapiano|burna|wizkid|davido|tems|rema|asake|fela|lagos|naija|mzansi)\b/i.test(activeQ)){cc.add('ng');cc.add('za');}
if(/\b(k-?pop|bts|blackpink|twice|newjeans|stray|exo|seoul|korean|kdrama)\b/i.test(activeQ))cc.add('kr');
if(/\b(j-?pop|city\s*pop|anime|tokyo|japanese|tatsuro|utada|yoasobi|ado)\b/i.test(activeQ))cc.add('jp');
if(/\b(latin|reggaeton|salsa|bachata|bad bunny|karol|rosalia|shakira|bossa|samba|musica)\b/i.test(activeQ)){cc.add('es');cc.add('mx');cc.add('br');}
if(/\b(bollywood|bhangra|punjabi|desi|hindi|arijit|diljit|rahman)\b/i.test(activeQ))cc.add('in');
if(/\b(chanson|french|paris|stromae|aya|daft|french house)\b/i.test(activeQ))cc.add('fr');
return Array.from(cc).slice(0,5);
}
const _AUDIUS_NODES=['https://api.audius.co','https://discoveryprovider.audius.co','https://discoveryprovider2.audius.co','https://discoveryprovider3.audius.co','https://audius-discovery-1.cultur3stake.com'];
let _audiusActiveNodeIdx=0;
async function _queryAudiusFull(pathAndQuery,ms=6000){
const sep=pathAndQuery.includes('?')?'&':'?';
for(let attempt=0;attempt<3;attempt++){
const base=_AUDIUS_NODES[(_audiusActiveNodeIdx+attempt)%_AUDIUS_NODES.length];
const url=`${base}${pathAndQuery}${sep}app_name=MORNDEL`;
try{
const d=await fetchJsonWithTimeout(url,Math.min(ms,4800));
if(d&&Array.isArray(d.data)){
_audiusActiveNodeIdx=(_audiusActiveNodeIdx+attempt)%_AUDIUS_NODES.length;
return d.data;
}
}catch(e){}
}
return[];
}
const _PIPED_API_NODES=['https://pipedapi.kavin.rocks','https://pipedapi.adminforge.de','https://pipedapi.r4fo.com','https://pipedapi.leptons.xyz'];
const _INVIDIOUS_API_NODES=['https://inv.nadeko.net','https://invidious.nerdvpn.de','https://yewtu.be','https://yt.artemislena.eu'];
let _pipedNodeIdx=0,_invNodeIdx=0;
async function _searchPipedMusic(query,limit=12,ms=4800){
const q=encodeURIComponent(String(query||'').trim());
if(!q)return[];
for(let a=0;a<2;a++){
const base=_PIPED_API_NODES[(_pipedNodeIdx+a)%_PIPED_API_NODES.length];
try{
const data=await fetchJsonWithTimeout(`${base}/search?q=${q}&filter=music_songs`,ms);
const items=Array.isArray(data?.items)?data.items:[];
if(items.length){
_pipedNodeIdx=(_pipedNodeIdx+a)%_PIPED_API_NODES.length;
return items.filter(it=>it&&it.url&&(Number(it.duration)||0)>=35&&(Number(it.duration)||0)<=900).slice(0,limit).map(it=>{
const vid=(String(it.url||'').match(/[?&]v=([a-zA-Z0-9_-]{11})/)||String(it.url||'').match(/\/([a-zA-Z0-9_-]{11})$/)||[])[1]||'';
const dur=Number(it.duration)||0;
return{
id:'yt_'+vid,ytId:vid,title:scrubUserText(it.title||''),
artist:scrubUserText(String(it.uploaderName||'').replace(/\s*-\s*Topic$/i,'')),
album:'YouTube Music',year:'',genre:'',
duration:_fmtDurSec(dur),durationSec:dur,
versionTag:_detectVersionTag(it.title||'',''),
isFullLength:true,needsFullResolve:true,ext:'m4a',
artwork:sanitizeUrl(it.thumbnail||''),
streamUrl:'',downloadUrl:'',_origin:'yt_piped',_sourceBadge:'⚡ Full'
};
}).filter(x=>x.ytId&&x.title);
}
}catch(e){}
}
return[];
}
async function _searchInvidiousMusic(query,limit=10,ms=4800){
const q=encodeURIComponent(String(query||'').trim());
if(!q)return[];
for(let a=0;a<2;a++){
const base=_INVIDIOUS_API_NODES[(_invNodeIdx+a)%_INVIDIOUS_API_NODES.length];
try{
const data=await fetchJsonWithTimeout(`${base}/api/v1/search?q=${q}&type=video&sort_by=relevance`,ms);
const items=Array.isArray(data)?data:[];
if(items.length){
_invNodeIdx=(_invNodeIdx+a)%_INVIDIOUS_API_NODES.length;
return items.filter(it=>it&&it.videoId&&(Number(it.lengthSeconds)||0)>=35&&(Number(it.lengthSeconds)||0)<=900).slice(0,limit).map(it=>{
const dur=Number(it.lengthSeconds)||0;
const thumb=(Array.isArray(it.videoThumbnails)&&it.videoThumbnails[0]?.url)?it.videoThumbnails[0].url:'';
return{
id:'yt_'+it.videoId,ytId:it.videoId,title:scrubUserText(it.title||''),
artist:scrubUserText(String(it.author||'').replace(/\s*-\s*Topic$/i,'')),
album:'YouTube Music',year:'',genre:'',
duration:_fmtDurSec(dur),durationSec:dur,
versionTag:_detectVersionTag(it.title||'',''),
isFullLength:true,needsFullResolve:true,ext:'m4a',
artwork:sanitizeUrl(thumb),
streamUrl:'',downloadUrl:'',_origin:'yt_inv',_sourceBadge:'⚡ Full'
};
}).filter(x=>x.ytId&&x.title);
}
}catch(e){}
}
return[];
}
async function _resolveYouTubeAudioStreams(ytId,ms=5500){
if(!ytId)return[];
const mirrors=[];
for(let a=0;a<2;a++){
const base=_PIPED_API_NODES[(_pipedNodeIdx+a)%_PIPED_API_NODES.length];
try{
const d=await fetchJsonWithTimeout(`${base}/streams/${encodeURIComponent(ytId)}`,ms);
const list=Array.isArray(d?.audioStreams)?d.audioStreams:[];
const valid=list.filter(s=>s&&s.url&&/^https:/i.test(s.url)).sort((x,y)=>(Number(y.bitrate)||0)-(Number(x.bitrate)||0));
for(const s of valid.slice(0,3)){
const mime=String(s.mimeType||'audio/mp4');
const ext=mime.includes('webm')?'webm':(mime.includes('opus')?'opus':'m4a');
mirrors.push({label:`🎵 Full Stream (${Math.round((Number(s.bitrate)||128000)/1000)}kbps ${ext.toUpperCase()})`,url:s.url,ext,isFullLength:true,source:'piped',bitrate:Number(s.bitrate)||128000});
}
if(mirrors.length){_pipedNodeIdx=(_pipedNodeIdx+a)%_PIPED_API_NODES.length;return mirrors;}
}catch(e){}
}
for(let a=0;a<2;a++){
const base=_INVIDIOUS_API_NODES[(_invNodeIdx+a)%_INVIDIOUS_API_NODES.length];
try{
const d=await fetchJsonWithTimeout(`${base}/api/v1/videos/${encodeURIComponent(ytId)}`,ms);
const fmts=Array.isArray(d?.adaptiveFormats)?d.adaptiveFormats:[];
const valid=fmts.filter(f=>f&&f.url&&String(f.type||'').startsWith('audio/')&&/^https:/i.test(f.url)).sort((x,y)=>(Number(y.bitrate)||0)-(Number(x.bitrate)||0));
for(const f of valid.slice(0,3)){
const mime=String(f.type||'audio/mp4');
const ext=mime.includes('webm')?'webm':'m4a';
mirrors.push({label:`🎵 Full Stream Mirror (${Math.round((Number(f.bitrate)||128000)/1000)}kbps ${ext.toUpperCase()})`,url:f.url,ext,isFullLength:true,source:'invidious',bitrate:Number(f.bitrate)||128000});
}
if(mirrors.length){_invNodeIdx=(_invNodeIdx+a)%_INVIDIOUS_API_NODES.length;return mirrors;}
}catch(e){}
}
return mirrors;
}
async function _searchDeezerCatalog(query,limit=20,ms=4800){
const q=encodeURIComponent(String(query||'').trim());
if(!q)return[];
try{
const d=await fetchJsonWithTimeout(`https://api.deezer.com/search?q=${q}&limit=${limit}`,ms);
const list=Array.isArray(d?.data)?d.data:[];
return list.filter(r=>r&&r.title).map(r=>({
id:'dz_'+(r.id||uid()),title:scrubUserText(r.title||''),
artist:scrubUserText(r.artist?.name||'Artist'),
album:scrubUserText(r.album?.title||''),
year:'',genre:'',
duration:_fmtDurSec(Number(r.duration)||0),durationSec:Number(r.duration)||0,
versionTag:_detectVersionTag(r.title||'',r.album?.title||''),
isFullLength:false,needsFullResolve:true,ext:'mp3',
artwork:sanitizeUrl(r.album?.cover_medium||r.album?.cover||''),
streamUrl:'',downloadUrl:'',
_previewFallbackUrl:sanitizeUrl(r.preview||''),
_origin:'deezer'
}));
}catch(e){return[];}
}
async function _unpackArchiveItemFullTracks(doc,maxFiles=6){
const id=doc&&doc.identifier;
if(!id)return[];
try{
const meta=await fetchJsonWithTimeout(`https://archive.org/metadata/${encodeURIComponent(id)}`,5200);
const files=Array.isArray(meta?.files)?meta.files:[];
const mInfo=meta?.metadata||{};
const itemCreator=scrubUserText(Array.isArray(mInfo.creator)?mInfo.creator[0]:(mInfo.creator||doc.creator||'Recording'));
const itemTitle=scrubUserText(Array.isArray(mInfo.title)?mInfo.title[0]:(mInfo.title||doc.title||id));
const itemYear=String(mInfo.year||mInfo.date||'').match(/\b(19\d\d|20\d\d)\b/)?.[1]||'';
const itemArt=`https://archive.org/services/img/${encodeURIComponent(id)}`;
const audioFiles=files.filter(f=>{
const nm=String(f?.name||'');
if(!/\.(mp3|ogg|flac|m4a|opus)$/i.test(nm))return false;
if(/(?:^|\/|[_.-])sample\.(?:mp3|ogg|m4a)$/i.test(nm))return false;
if(/64kb\.mp3$/i.test(nm)&&files.some(o=>o.name===nm.replace(/64kb\.mp3$/i,'.mp3')))return false;
const lenSec=_parseDurationSec(f.length);
const sz=Number(f.size)||0;
if(lenSec>0&&lenSec<42)return false;
if(!lenSec&&sz>0&&sz<320000)return false;
return true;
});
const stemSeen=new Set(),picked=[];
const fmtRank=nm=>/\.mp3$/i.test(nm)?4:(/\.m4a$/i.test(nm)?3:(/\.ogg$|\.opus$/i.test(nm)?2:1));
audioFiles.sort((a,b)=>fmtRank(b.name)-fmtRank(a.name));
for(const f of audioFiles){
const stem=String(f.name||'').replace(/\.[^.]+$/,'').toLowerCase();
if(stemSeen.has(stem))continue;
stemSeen.add(stem);
const ext=(String(f.name||'').split('.').pop()||'mp3').toLowerCase();
const lenSec=_parseDurationSec(f.length);
const rawTitle=scrubUserText(f.title||String(f.name||'').split('/').pop().replace(/\.[^.]+$/,'').replace(/^\d{1,3}[\s._-]+/,'').replace(/[_]+/g,' ').trim()||itemTitle);
const rawArt=scrubUserText(f.artist||f.creator||itemCreator);
const cleanUrl=`https://archive.org/download/${encodeURIComponent(id)}/${String(f.name).split('/').map(encodeURIComponent).join('/')}`;
picked.push({
id:'ia_'+fnv1aHash(id+'|'+f.name),
title:rawTitle.slice(0,78),
artist:rawArt.slice(0,64),
album:itemTitle.slice(0,64),
year:itemYear,
genre:scrubUserText(Array.isArray(mInfo.subject)?mInfo.subject[0]:(mInfo.subject||'')).slice(0,28),
duration:_fmtDurSec(lenSec),
durationSec:lenSec||180,
versionTag:_detectVersionTag(rawTitle,itemTitle),
isFullLength:true,
ext,
artwork:itemArt,
streamUrl:cleanUrl,
downloadUrl:cleanUrl,
_origin:'ia_full'
});
if(picked.length>=maxFiles)break;
}
return picked;
}catch(e){return[];}
}
async function _searchWikimediaFullAudio(query,ms=4800){
try{
const url=`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query+' filetype:audio')}&gsrlimit=12&prop=imageinfo&iiprop=url|mime|size|extmetadata&format=json&origin=*`;
const d=await fetchJsonWithTimeout(url,ms);
const pages=d?.query?.pages?Object.values(d.query.pages):[];
const out=[];
for(const p of pages){
const ii=Array.isArray(p.imageinfo)?p.imageinfo[0]:null;
if(!ii||!ii.url||!String(ii.mime||'').startsWith('audio/'))continue;
if((Number(ii.size)||0)<280000)continue;
const rawName=scrubUserText(String(p.title||'').replace(/^File:/i,'').replace(/\.[^.]+$/,'').replace(/_/g,' ').trim());
const ext=(String(ii.url).split('.').pop()||'ogg').split('?')[0].toLowerCase();
if(!['mp3','ogg','oga','flac','wav','m4a','opus'].includes(ext))continue;
const em=ii.extmetadata||{};
const art=scrubUserText(String(em.Artist?.value||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim())||'Recording';
out.push({
id:'wm_'+fnv1aHash(ii.url),
title:rawName.slice(0,76),
artist:art.slice(0,56),
album:'',year:'',genre:'',
duration:'',durationSec:180,
versionTag:_detectVersionTag(rawName,''),
isFullLength:true,ext,
artwork:'',
streamUrl:sanitizeUrl(ii.url),
downloadUrl:sanitizeUrl(ii.url),
_origin:'wm_full'
});
}
return out;
}catch(e){return[];}
}
async function _resolveAllAudioMirrorsForTrack(tr){
if(!tr)return[];
const mirrors=[];
const seen=new Set();
const pushM=m=>{if(!m||!m.url||seen.has(m.url))return;seen.add(m.url);mirrors.push(m);};
if(tr.streamUrl&&tr.isFullLength){
pushM({label:tr._sourceBadge||'⚡ Direct Full Audio',url:tr.streamUrl,ext:tr.ext||'mp3',isFullLength:true,source:tr._origin||'direct'});
}
if(tr.ytId){
const ytMirrors=await _resolveYouTubeAudioStreams(tr.ytId,5200);
ytMirrors.forEach(pushM);
}
const targetQ=`${tr.artist||''} ${tr.title||''}`.trim();
const canonArt=[tr.artist||''].filter(Boolean);
const expDur=Number(tr.durationSec)||0;
const pickBestMatch=cands=>{
let best=null,bestSc=-1;
for(const c of cands){
if(!c)continue;
if(_isKnockoffOrSpam(c.title,c.artist,targetQ))continue;
const aChk=_isArtistOrFeaturingMatch(tr.artist||'',c,canonArt);
const tSc=_fuzzyMatchScore(tr.title||'',c.title||'');
if(tSc<54)continue;
if(tr.artist&&!aChk.match&&_fuzzyMatchScore(targetQ,`${c.artist} ${c.title}`)<66)continue;
const durOk=!expDur||!c.durationSec||Math.abs(c.durationSec-expDur)<=Math.max(55,expDur*0.5);
const sc=tSc+(aChk.match?35:0)+(durOk?15:-15)+(c.streamUrl||c.ytId?10:0);
if(sc>bestSc){bestSc=sc;best=c;}
}
return bestSc>=80?best:null;
};
if(targetQ){
const [audArr,pipedArr,invArr,iaRes]=await Promise.all([
_queryAudiusFull(`/v1/tracks/search?query=${encodeURIComponent(targetQ)}&limit=12`,4800),
tr.ytId?Promise.resolve([]):_searchPipedMusic(`${targetQ} official audio`,6,4600),
tr.ytId?Promise.resolve([]):_searchInvidiousMusic(`${targetQ} audio`,5,4600),
fetchJsonWithTimeout(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(`(${targetQ}) AND mediatype:(audio)`)}&fl[]=identifier&fl[]=title&fl[]=creator&rows=6&output=json`,4600).catch(()=>null)
]);
const audBase=_AUDIUS_NODES[_audiusActiveNodeIdx]||_AUDIUS_NODES[0];
const audTracks=audArr.filter(t=>t&&t.id&&(Number(t.duration)||0)>=40).map(t=>({
title:scrubUserText(t.title||''),artist:scrubUserText(t.user?.name||t.user?.handle||''),
durationSec:Number(t.duration)||0,
streamUrl:`${audBase}/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=MORNDEL`,
ext:'mp3',isFullLength:true
}));
const bestAud=pickBestMatch(audTracks);
if(bestAud&&bestAud.streamUrl){
pushM({label:'⚡ Full-Length Audio (MP3)',url:bestAud.streamUrl,ext:'mp3',isFullLength:true,source:'audius',durationSec:bestAud.durationSec});
}
const ytPool=[...pipedArr,...invArr];
const bestYt=pickBestMatch(ytPool);
if(bestYt&&bestYt.ytId){
tr.ytId=bestYt.ytId;
const ytMirrors=await _resolveYouTubeAudioStreams(bestYt.ytId,5200);
ytMirrors.forEach(pushM);
}
const iaDocs=Array.isArray(iaRes?.response?.docs)?iaRes.response.docs.slice(0,3):[];
if(iaDocs.length){
const unpacked=(await Promise.all(iaDocs.map(d=>_unpackArchiveItemFullTracks(d,4)))).flat();
const bestIa=pickBestMatch(unpacked);
if(bestIa&&bestIa.streamUrl){
pushM({label:`🏛️ Full Archive Recording (${String(bestIa.ext||'mp3').toUpperCase()})`,url:bestIa.streamUrl,ext:bestIa.ext||'mp3',isFullLength:true,source:'archive',durationSec:bestIa.durationSec});
}
}
}
if(tr._previewFallbackUrl){
pushM({label:'🎵 Instant HQ Preview (30s · Always Ready)',url:tr._previewFallbackUrl,ext:'m4a',isFullLength:false,source:'preview'});
}
tr._resolvedMirrors=mirrors;
return mirrors;
}
async function _resolveFullLengthForCanonicalTrack(tr){
if(!tr)return'';
const mirrors=await _resolveAllAudioMirrorsForTrack(tr);
const full=mirrors.find(m=>m.isFullLength);
if(full){
tr.streamUrl=full.url;tr.downloadUrl=full.url;tr.ext=full.ext||'mp3';tr.isFullLength=true;
tr._sourceBadge='⚡ Full';
if(full.durationSec){tr.durationSec=full.durationSec;tr.duration=_fmtDurSec(full.durationSec);}
return full.url;
}
const prev=mirrors.find(m=>m.url);
if(prev){
tr.streamUrl=prev.url;tr.downloadUrl=prev.url;tr.ext=prev.ext||'m4a';
return prev.url;
}
return'';
}

// =========================================================================
// STAGE 1: CORROBORATION-FIRST MUSIC CONTEXT ENGINE (Wikipedia + Knowledge Graph)
// =========================================================================
function _cleanWikiText(s){
return scrubUserText(String(s||'').replace(/<[^>]+>/g,' ').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&amp;/g,'&').replace(/&ndash;|&mdash;/g,'–').replace(/\s+/g,' ').trim());
}
function _stripWikiParen(t){
return String(t||'').replace(/\s*\([^)]*(?:song|album|band|musician|singer|rapper|dj|producer|record|single|ep|mixtape|soundtrack|group|duo|artist|composition|disambiguation|music|entertainer|vocalist)[^)]*\)\s*$/i,'').trim();
}
function _detectExplicitUserMusicCue(rawQ){
const q=String(rawQ||'').trim();
const explicitType=/\b(album|lp|ep|mixtape|record|discography)\b/i.test(q)?'album'
:(/\b(soundtrack|ost|score|theme song|from the movie|from the film)\b/i.test(q)?'soundtrack'
:(/\b(band|group|duo|trio|quartet|orchestra)\b/i.test(q)?'band'
:(/\b(singer|artist|rapper|musician|dj|vocalist|composer|songs by)\b/i.test(q)?'artist'
:(/\b(song|track|single|tune|lyrics?|chorus|goes)\b/i.test(q)?'song':''))));
let parsedTitle='',parsedArtist='';
const bySplit=q.match(/^["'“”]?([^"'“”]{2,64}?)["'“”]?\s+\bby\b\s+([A-Za-z0-9.&'\-\u00c0-\u024f ]{2,48})$/i);
if(bySplit){parsedTitle=bySplit[1].trim();parsedArtist=bySplit[2].trim();}
else{
const dashSplit=q.match(/^([A-Za-z0-9.&'\-\u00c0-\u024f ]{2,44})\s+[—–-]\s+(.{2,64})$/);
if(dashSplit){parsedArtist=dashSplit[1].trim();parsedTitle=dashSplit[2].trim();}
}
return{explicitType,parsedTitle,parsedArtist};
}
function _classifyWikiEntity(title,text){
const t=String(title||'');
const full=`${t} ${text||''}`;
if(/\((?:[^)]*\s)?(?:album|ep|mixtape|soundtrack)\)/i.test(t)||/\bis (?:the |a |an )?(?:\d+(?:st|nd|rd|th) )?(?:debut |studio |live |compilation |greatest hits |soundtrack |remix )?(?:album|ep|extended play|mixtape)\b/i.test(text||''))return 'album';
if(/\((?:[^)]*\s)?(?:song|single|track|composition)\)/i.test(t)||/\bis (?:a |an )?(?:\d{4} )?(?:song|single|track|ballad|anthem|instrumental|composition|cover)\b/i.test(text||''))return 'song';
if(/\((?:[^)]*\s)?(?:band|group|duo|trio)\)/i.test(t)||/\b(?:are|were|is|was) (?:a |an )?(?:[A-Za-z-]+\s+){0,4}(?:rock |pop |metal |punk |jazz |soul |reggae |hip hop |electronic |indie |alternative |heavy metal |boy |girl |vocal |musical )?(?:band|group|duo|trio|quartet|collective|supergroup|ensemble)\b/i.test(text||''))return 'band';
if(/\b(?:soundtrack|film score|musical score)\b/i.test(full))return 'soundtrack';
if(/\((?:[^)]*\s)?(?:musician|singer|rapper|dj|producer|artist|composer|entertainer|vocalist)\)/i.test(t)||/\b(?:is|was) (?:a |an )?(?:[A-Za-z-]+\s+){0,4}(?:singer|songwriter|musician|rapper|recording artist|record producer|dj|deejay|vocalist|composer|guitarist|pianist|mc|entertainer|performer)\b/i.test(text||''))return 'artist';
return '';
}
function _extractAttributionFromSummary(entityType,cleanTitle,summaryText){
const txt=String(summaryText||'');
let artist='',album='',year='';
const ym=txt.match(/\b(19[3-9]\d|20[0-2]\d)\b/);
if(ym)year=ym[1];
if(entityType==='song'||entityType==='album'||entityType==='soundtrack'){
const mBy=txt.match(/(?:song|single|track|album|ep|extended play|mixtape|soundtrack|score|ballad|composition)\s+(?:recorded\s+|performed\s+|written\s+|composed\s+|released\s+)?by\s+(?:the\s+)?(?:(?:English|British|American|Jamaican|Canadian|Australian|Irish|French|Swedish|German|Japanese|Korean|Nigerian|South African|Scottish|Welsh|Barbadian|Trinidadian|Colombian|Puerto Rican|Latin|rock|pop|heavy metal|hip hop|R&B|reggae|dancehall|electronic|soul|jazz|country|folk|indie|alternative|singer-songwriter|singer|rapper|musician|recording artist|band|group|duo|trio|record producer|DJ)\s+){0,5}([A-Z0-9][A-Za-z0-9.&'\-\u00c0-\u024f ]{1,48}?)(?:,|\.|;|\s+from\b|\s+released\b|\s+featuring\b|\s+written\b|\s+for\b|\s+on\b|\s+in\b|\s+as\b|\s+that\b|\s+which\b|\()/);
if(mBy&&mBy[1])artist=mBy[1].replace(/^(?:the\s+)?(?:band|group|singer|rapper|musician|artist)\s+/i,'').trim();
const mAlb=txt.match(/from\s+(?:their|his|her|its|the)?\s*(?:\d{4}\s+)?(?:debut\s+|second\s+|third\s+|fourth\s+|fifth\s+|studio\s+)?(?:album|soundtrack|EP|mixtape)\s+["'“”]?([A-Z0-9][^".,;()\n]{1,50})["'“”]?/i);
if(mAlb&&mAlb[1]&&entityType==='song')album=mAlb[1].trim();
}
return{artist,album,year};
}
async function _corroborateMusicContextFirst(rawQ,intent,corrected,matchedGenres){
const cleanQ=scrubUserText(intent.stripped||rawQ).trim();
const cues=_detectExplicitUserMusicCue(rawQ);
const isPureGenre=matchedGenres.length>0&&matchedGenres.some(g=>g.aliases.includes(_normSearchStr(cleanQ))||_normSearchStr(cleanQ).length<=g.key.length+4)&&!cues.parsedArtist&&!cues.parsedTitle;
if(isPureGenre){
return{
verified:true,
entityType:'genre',
displayName:matchedGenres[0].label||cleanQ,
canonicalArtist:'',
canonicalTitle:'',
canonicalAlbum:'',
year:intent.year||'',
summary:`Exploring ${matchedGenres[0].label||cleanQ} tracks, classics, and live radio.`,
thumbnail:'',
wikiUrl:`https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(cleanQ+' music')}`,
googleUrl:`https://www.google.com/search?q=${encodeURIComponent(rawQ+' music')}`,
effectiveQuery:corrected||cleanQ,
canonicalArtists:[],
leads:[corrected||cleanQ],
alternatives:[],
mbArt:null,mbRec:null,mbRel:null,lyricsDb:null,wikiMain:null,wikiChart:null,wikidata:null
};
}
const qBase=corrected||cleanQ;
const wikiMusicQ=encodeURIComponent(`${qBase} song OR album OR band OR musician OR singer`);
const wikiBroadQ=encodeURIComponent(qBase);
const qEnc=encodeURIComponent(qBase);
const stage1Calls=[
['wiki_music',fetchJsonWithTimeout(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${wikiMusicQ}&srinfo=suggestion&format=json&origin=*&srlimit=8`,3800)],
['wiki_broad',fetchJsonWithTimeout(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${wikiBroadQ}&srinfo=suggestion&format=json&origin=*&srlimit=6`,3600)],
['wiki_open',fetchJsonWithTimeout(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${qEnc}&limit=8&format=json&origin=*`,3400)],
['wikidata',fetchJsonWithTimeout(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${qEnc}&language=en&format=json&origin=*&limit=8`,3600)],
['mb_art',fetchJsonWithTimeout(`https://musicbrainz.org/ws/2/artist/?query=${qEnc}&fmt=json&limit=8`,4000)],
['mb_rec',fetchJsonWithTimeout(`https://musicbrainz.org/ws/2/recording/?query=${qEnc}&fmt=json&limit=10`,4000)],
['mb_rel',fetchJsonWithTimeout(`https://musicbrainz.org/ws/2/release-group/?query=${qEnc}&fmt=json&limit=8`,4000)],
['lyrics_db',fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${qEnc}`,3800)]
];
if(intent.isChart||intent.year||intent.decade){
const chartWikiQ=encodeURIComponent(`${intent.year||intent.decade||qBase} UK Singles Chart OR Billboard Hot 100 number-one singles`);
stage1Calls.push(['wiki_chart',fetchJsonWithTimeout(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${chartWikiQ}&format=json&origin=*&srlimit=6`,3600)]);
}
const resArr=await Promise.all(stage1Calls.map(([k,p])=>p.then(d=>({k,d})).catch(()=>({k,d:null}))));
const s1={};
resArr.forEach(x=>{if(x&&x.d)s1[x.k]=x.d;});

// Check Wikipedia spelling/entity suggestion if user misspelled the query
const wikiSuggestion=_cleanWikiText(s1.wiki_broad?.query?.searchinfo?.suggestion||s1.wiki_music?.query?.searchinfo?.suggestion||'');
if(wikiSuggestion&&_normSearchStr(wikiSuggestion)!==_normSearchStr(qBase)&&(!s1.wiki_music?.query?.search?.length||_fuzzyMatchScore(qBase,s1.wiki_music.query.search[0]?.title||'')<72)){
try{
const sugRes=await fetchJsonWithTimeout(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(wikiSuggestion+' song OR album OR band OR musician')}&format=json&origin=*&srlimit=6`,3000);
if(Array.isArray(sugRes?.query?.search)&&sugRes.query.search.length){
s1.wiki_sug=sugRes;
}
}catch(_){}
}

const candidates=[];
const seenCand=new Set();
const isMusicSignal=txt=>/\b(song|single|album|track|band|singer|rapper|musician|composer|dj|deejay|producer|record|chart|billboard|grammy|brit|riddim|discography|vocalist|guitarist|soundtrack|music|ep|lp|remix|mixtape|recording artist|hip hop|reggae|dancehall|rock|jazz|soul|pop)\b/i.test(String(txt||''));

const pushCand=(c)=>{
if(!c||!c.label)return;
const k=`${c.entityType}|${_normSearchStr(c.label)}|${_normSearchStr(c.artist||'')}`;
if(seenCand.has(k))return;
seenCand.add(k);
candidates.push(c);
};

// 1) Wikipedia candidates (Music + Suggestion + Broad)
const wikiPages=[
...(Array.isArray(s1.wiki_sug?.query?.search)?s1.wiki_sug.query.search:[]),
...(Array.isArray(s1.wiki_music?.query?.search)?s1.wiki_music.query.search:[]),
...(Array.isArray(s1.wiki_broad?.query?.search)?s1.wiki_broad.query.search:[])
];
const seenWikiTitle=new Set();
for(const pg of wikiPages){
const rawT=_cleanWikiText(pg?.title||'');
if(!rawT||seenWikiTitle.has(rawT.toLowerCase())||/^list of\b|discography$/i.test(rawT))continue;
seenWikiTitle.add(rawT.toLowerCase());
const snip=_cleanWikiText(pg?.snippet||'');
if(!isMusicSignal(`${rawT} ${snip}`))continue;
const base=_stripWikiParen(rawT);
const eType=_classifyWikiEntity(rawT,snip)||'artist';
const attr=_extractAttributionFromSummary(eType,base,snip);
let sc=Math.max(_fuzzyMatchScore(qBase,base),_fuzzyMatchScore(rawQ,base),_fuzzyMatchScore(qBase,`${attr.artist} ${base}`));
if(wikiSuggestion)sc=Math.max(sc,_fuzzyMatchScore(wikiSuggestion,base));
if(cues.explicitType&&cues.explicitType===eType)sc+=18;
if(cues.parsedTitle&&eType==='song'&&_fuzzyMatchScore(cues.parsedTitle,base)>=76)sc+=20;
if(cues.parsedArtist&&attr.artist&&_fuzzyMatchScore(cues.parsedArtist,attr.artist)>=74)sc+=22;
if(intent.isLyric&&eType==='song')sc+=14;
if(/\((?:song|album|band|musician|singer|rapper|[^)]*song|[^)]*album|[^)]*band)\)$/i.test(rawT))sc+=8;
pushCand({
source:'wikipedia',
wikiTitle:rawT,
label:base,
entityType:eType,
artist:eType==='artist'||eType==='band'?base:(attr.artist||cues.parsedArtist||''),
title:eType==='song'?base:'',
album:eType==='album'||eType==='soundtrack'?base:(attr.album||''),
year:attr.year||intent.year||'',
summary:snip,
score:sc+10
});
}

// 2) Wikidata candidates
if(Array.isArray(s1.wikidata?.search)){
for(const wd of s1.wikidata.search.slice(0,8)){
const lbl=_cleanWikiText(wd?.label||'');
const desc=_cleanWikiText(wd?.description||'');
if(!lbl||!isMusicSignal(desc))continue;
const eType=_classifyWikiEntity(lbl,desc)||'artist';
const attr=_extractAttributionFromSummary(eType,lbl,desc);
let sc=Math.max(_fuzzyMatchScore(qBase,lbl),_fuzzyMatchScore(rawQ,lbl));
if(cues.explicitType&&cues.explicitType===eType)sc+=16;
pushCand({
source:'wikidata',
wikiTitle:'',
label:lbl,
entityType:eType,
artist:eType==='artist'||eType==='band'?lbl:(attr.artist||''),
title:eType==='song'?lbl:'',
album:eType==='album'||eType==='soundtrack'?lbl:'',
year:attr.year||intent.year||'',
summary:desc?`${lbl} — ${desc}`:'',
score:sc+6
});
}
}

// 3) MusicBrainz Artists, Recordings & Albums
if(Array.isArray(s1.mb_art?.artists)){
for(const a of s1.mb_art.artists.slice(0,6)){
if(!a||!a.name)continue;
const nm=scrubUserText(a.name);
const mbSc=Number(a.score)||0;
if(mbSc<70&&_fuzzyMatchScore(qBase,nm)<74)continue;
const eType=/group|orchestra|choir/i.test(a.type||'')?'band':'artist';
const disamb=scrubUserText(a.disambiguation||'');
let sc=Math.max(_fuzzyMatchScore(qBase,nm),mbSc*0.92);
if(cues.explicitType==='artist'||cues.explicitType==='band')sc+=15;
pushCand({
source:'musicbrainz',
wikiTitle:'',
label:nm,
entityType:eType,
artist:nm,
title:'',
album:'',
year:String(a['life-span']?.begin||'').slice(0,4),
summary:disamb?`${nm} (${disamb})`:`${nm} — ${eType==='band'?'Band':'Artist'}`,
score:sc+4
});
}
}
if(Array.isArray(s1.mb_rec?.recordings)){
for(const r of s1.mb_rec.recordings.slice(0,8)){
if(!r||!r.title)continue;
const ttl=scrubUserText(r.title);
const ac=scrubUserText(r['artist-credit']?.[0]?.name||'');
const mbSc=Number(r.score)||0;
const combo=ac?`${ac} ${ttl}`:ttl;
let sc=Math.max(_fuzzyMatchScore(qBase,ttl),_fuzzyMatchScore(qBase,combo),mbSc*0.88);
if(sc<68)continue;
if(cues.explicitType==='song'||cues.parsedTitle)sc+=16;
if(cues.parsedArtist&&ac&&_fuzzyMatchScore(cues.parsedArtist,ac)>=74)sc+=18;
const relTitle=scrubUserText(r.releases?.[0]?.title||'');
pushCand({
source:'musicbrainz',
wikiTitle:'',
label:ttl,
entityType:'song',
artist:ac,
title:ttl,
album:relTitle,
year:String(r['first-release-date']||r.releases?.[0]?.date||'').slice(0,4),
summary:ac?`“${ttl}” by ${ac}${relTitle?' (from '+relTitle+')':''}`:`“${ttl}”`,
score:sc+5
});
}
}
if(Array.isArray(s1.mb_rel?.['release-groups'])){
for(const rg of s1.mb_rel['release-groups'].slice(0,6)){
if(!rg||!rg.title)continue;
const alb=scrubUserText(rg.title);
const ac=scrubUserText(rg['artist-credit']?.[0]?.name||'');
const mbSc=Number(rg.score)||0;
const combo=ac?`${ac} ${alb}`:alb;
let sc=Math.max(_fuzzyMatchScore(qBase,alb),_fuzzyMatchScore(qBase,combo),mbSc*0.86);
if(sc<70)continue;
if(cues.explicitType==='album')sc+=22;
pushCand({
source:'musicbrainz',
wikiTitle:'',
label:alb,
entityType:'album',
artist:ac,
title:'',
album:alb,
year:String(rg['first-release-date']||'').slice(0,4),
summary:ac?`${alb} — album by ${ac}`:`${alb} (Album)`,
score:sc+3
});
}
}

// 4) LRCLIB Lyric-to-Song Corroboration
if(Array.isArray(s1.lyrics_db)&&s1.lyrics_db.length){
for(const lr of s1.lyrics_db.slice(0,5)){
if(!lr||!lr.trackName||!lr.artistName)continue;
const ttl=scrubUserText(lr.trackName),art=scrubUserText(lr.artistName),alb=scrubUserText(lr.albumName||'');
let sc=Math.max(_fuzzyMatchScore(qBase,`${art} ${ttl}`),_fuzzyMatchScore(qBase,ttl));
if(intent.isLyric)sc=Math.max(sc,86);
if(sc<68)continue;
pushCand({
source:'lyrics',
wikiTitle:'',
label:ttl,
entityType:'song',
artist:art,
title:ttl,
album:alb,
year:'',
summary:`“${ttl}” by ${art}${alb?' · Album: '+alb:''}`,
score:sc+(intent.isLyric?16:4)
});
}
}

candidates.sort((a,b)=>(b.score||0)-(a.score||0));
let best=candidates[0]||null;

// Fetch rich Wikipedia REST Summary for the top corroborated entity
let wikiThumb='',wikiPageUrl='',richExtract='';
const targetWikiTitle=(best&&best.wikiTitle)?best.wikiTitle:(wikiPages[0]?.title||'');
if(targetWikiTitle){
try{
const sumRes=await fetchJsonWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(targetWikiTitle.replace(/ /g,'_'))}`,2800);
if(sumRes&&sumRes.type!=='disambiguation'&&sumRes.extract){
const ext=_cleanWikiText(sumRes.extract);
const desc=_cleanWikiText(sumRes.description||'');
if(isMusicSignal(`${sumRes.title||''} ${desc} ${ext}`)){
richExtract=ext;
wikiThumb=sanitizeUrl(sumRes.thumbnail?.source||'');
wikiPageUrl=sanitizeUrl(sumRes.content_urls?.desktop?.page||'');
const sumBase=_stripWikiParen(sumRes.title||targetWikiTitle);
const refinedType=_classifyWikiEntity(sumRes.title||targetWikiTitle,`${desc}. ${ext}`)||(best&&best.entityType)||'artist';
const refinedAttr=_extractAttributionFromSummary(refinedType,sumBase,`${desc}. ${ext}`);
if(!best||best.wikiTitle===targetWikiTitle){
best={
source:'wikipedia',
wikiTitle:sumRes.title||targetWikiTitle,
label:sumBase,
entityType:cues.explicitType==='album'&&refinedType!=='artist'&&refinedType!=='band'?'album':refinedType,
artist:(refinedType==='artist'||refinedType==='band')?sumBase:(refinedAttr.artist||(best&&best.artist)||cues.parsedArtist||''),
title:refinedType==='song'?sumBase:(best&&best.title||''),
album:(refinedType==='album'||refinedType==='soundtrack')?sumBase:(refinedAttr.album||(best&&best.album)||''),
year:refinedAttr.year||(best&&best.year)||intent.year||'',
summary:ext.length>220?ext.slice(0,217).replace(/\s+\S*$/,'')+'…':ext,
score:(best?best.score:90)+12
};
}
}
}
}catch(_){}
}

// Cross-corroborate missing artist name from MusicBrainz/LRCLIB when Wikipedia matched a song or album
if(best&&(best.entityType==='song'||best.entityType==='album')&&!best.artist){
const mbPartner=candidates.find(c=>c.artist&&_fuzzyMatchScore(best.label,c.label)>=80);
if(mbPartner)best.artist=mbPartner.artist;
}

const canonicalArtists=new Set();
const leads=[];
const pushL=(v)=>{const cl=scrubUserText(v||'').replace(/\s+/g,' ').trim();if(cl&&cl.length>=2&&cl.length<=72&&!leads.some(x=>_normSearchStr(x)===_normSearchStr(cl)))leads.push(cl);};

if(best){
if(best.artist)canonicalArtists.add(best.artist);
if(best.entityType==='song'&&best.artist&&best.title)pushL(`${best.artist} ${best.title}`);
else if(best.entityType==='album'&&best.artist&&best.album)pushL(`${best.artist} ${best.album}`);
else pushL(best.label);
}
candidates.slice(0,8).forEach(c=>{
if(c.artist&&(c.score||0)>=74)canonicalArtists.add(c.artist);
if(c.entityType==='song'&&c.artist&&c.title)pushL(`${c.artist} ${c.title}`);
else if(c.entityType==='album'&&c.artist&&c.album)pushL(`${c.artist} ${c.album}`);
else if(c.label)pushL(c.label);
});

// Build clean disambiguation alternatives (distinct entities the user might also mean)
const alternatives=[];
const seenAlt=new Set();
if(best)seenAlt.add(`${best.entityType}|${_normSearchStr(best.label)}`);
for(const c of candidates){
if(alternatives.length>=4)break;
const ak=`${c.entityType}|${_normSearchStr(c.label)}`;
if(seenAlt.has(ak))continue;
seenAlt.add(ak);
const qStr=c.entityType==='song'&&c.artist?`${c.title||c.label} by ${c.artist}`:(c.entityType==='album'&&c.artist?`${c.album||c.label} album by ${c.artist}`:`${c.label} ${c.entityType}`);
alternatives.push({
label:c.label,
entityType:c.entityType,
artist:c.artist||'',
query:qStr.trim()
});
}

// Compute the precision effective query for Stage 2 music search
let effectiveQuery=qBase;
if(best){
if(best.entityType==='song')effectiveQuery=[best.artist,best.title||best.label].filter(Boolean).join(' ').trim();
else if(best.entityType==='album')effectiveQuery=[best.artist,best.album||best.label].filter(Boolean).join(' ').trim();
else if(best.entityType==='artist'||best.entityType==='band')effectiveQuery=best.artist||best.label;
else effectiveQuery=best.label||qBase;
}
if(!effectiveQuery||effectiveQuery.length<2)effectiveQuery=qBase;

const displayName=best?(best.entityType==='song'?(best.title||best.label):(best.entityType==='album'?(best.album||best.label):(best.artist||best.label))):qBase;
const finalSummary=best?(best.summary||''):'';

return{
verified:!!best,
entityType:best?best.entityType:'song',
displayName,
canonicalArtist:best?(best.artist||''):'',
canonicalTitle:best?(best.title||''):'',
canonicalAlbum:best?(best.album||''):'',
year:best?(best.year||intent.year||''):(intent.year||''),
summary:finalSummary,
thumbnail:wikiThumb,
wikiUrl:wikiPageUrl||`https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(displayName)}`,
googleUrl:`https://www.google.com/search?q=${encodeURIComponent(effectiveQuery)}`,
effectiveQuery,
correctedFrom:(_normSearchStr(effectiveQuery)!==_normSearchStr(rawQ))?rawQ:'',
canonicalArtists:Array.from(canonicalArtists).slice(0,6),
leads:leads.slice(0,8),
alternatives,
mbArt:s1.mb_art||null,
mbRec:s1.mb_rec||null,
mbRel:s1.mb_rel||null,
lyricsDb:s1.lyrics_db||null,
wikiMain:s1.wiki_music||s1.wiki_broad||null,
wikiOpen:s1.wiki_open||null,
wikiChart:s1.wiki_chart||null,
wikidata:s1.wikidata||null
};
}
function renderMusicContextCardHtml(forLite=false){
const ctx=_musicCorroboratedCtx;
if(!ctx||!ctx.verified){
return _musicDjBrief?`<div class="dj-brief-card mb-10">🎧 <b>Context:</b> ${esc(_musicDjBrief)}</div>`:'';
}
const typeBadgeMap={artist:'🎤 Artist',band:'🎸 Band',song:'🎵 Song',album:'💿 Album',soundtrack:'🎼 Soundtrack',genre:'🎧 Genre'};
const badgeLbl=typeBadgeMap[ctx.entityType]||'🎵 Music';
const metaParts=[];
if((ctx.entityType==='song'||ctx.entityType==='album'||ctx.entityType==='soundtrack')&&ctx.canonicalArtist)metaParts.push(`By ${ctx.canonicalArtist}`);
if(ctx.entityType==='song'&&ctx.canonicalAlbum)metaParts.push(`Album: ${ctx.canonicalAlbum}`);
if(ctx.year)metaParts.push(ctx.year);
const metaLine=metaParts.join(' · ');
return `<div class="music-ctx-card" role="region" aria-label="Verified Music Match">`
+`<div class="music-ctx-head">`
+(ctx.thumbnail?`<img class="music-ctx-thumb" src="${esc(ctx.thumbnail)}" alt="" loading="lazy">`:'')
+`<div class="music-ctx-body">`
+`<div class="music-ctx-title-row"><span class="badge b-accent">${badgeLbl}</span><span class="music-ctx-title" data-no-i18n="1">${esc(ctx.displayName)}</span>${ctx.correctedFrom?`<span class="badge b-green">✓ Verified Match</span>`:''}</div>`
+(metaLine?`<div class="music-ctx-meta" data-no-i18n="1">${esc(metaLine)}</div>`:'')
+(ctx.summary?`<div class="music-ctx-summary" data-no-i18n="1">${esc(ctx.summary)}</div>`:'')
+`</div>`
+`</div>`
+`<div class="music-ctx-links">`
+`<a class="source-chip" href="${esc(ctx.wikiUrl)}" target="_blank" rel="noopener noreferrer" title="Read full article on Wikipedia">🌐 Wikipedia ↗</a>`
+`<a class="source-chip" href="${esc(ctx.googleUrl)}" target="_blank" rel="noopener noreferrer" title="Verify on Google">🔎 Google ↗</a>`
+`<button type="button" class="music-ctx-alt-btn" data-action="d962" title="Share this verified match link">↗ Share Match</button>`
+(ctx.alternatives&&ctx.alternatives.length
?`<span style="font-size:11px;font-weight:800;color:var(--text-muted);margin-left:4px">Or did you mean:</span>`
+ctx.alternatives.map(alt=>`<button type="button" class="music-ctx-alt-btn" data-action="d959" data-a0="${esc(alt.query)}" data-no-i18n="1">${alt.entityType==='album'?'💿':(alt.entityType==='band'?'🎸':(alt.entityType==='artist'?'🎤':'🎵'))} ${esc(alt.label)}${alt.artist&&alt.entityType!=='artist'&&alt.entityType!=='band'?' — '+esc(alt.artist):''}</button>`).join('')
:'')
+`</div>`
+`</div>`;
}

async function searchMusicCatalog(presetQuery=null,opts={}){
if(isAppOffline()){if(!opts.silentUi)showToast('🔒 Switch to Online mode to search music and radio');return null;}
const inp=document.getElementById('musicSearchInp')||document.getElementById('liteMusicSearchInp')||document.getElementById('audioFsSearchInp');
const rawQ=scrubUserText(presetQuery!==null?presetQuery:(inp?.value||_musicQuery||'')).trim();
if(!rawQ){if(!opts.silentUi)showToast('Enter an artist, band, song, album, lyric, or mood');return null;}
_musicQuery=rawQ;_musicSearching=true;_musicSearchDone=false;_musicDjBrief='';_musicShowAllPrimary=false;
_musicSearchStage=`Checking Wikipedia & music context for “${rawQ}”...`;
if(state.activeTab==='audio'&&(state.audioSub==='search'||isLiteMode())&&!opts.stayInTab)renderWorkspace();
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();

// STAGE 1: Corroborate query with Wikipedia, Wikidata, MusicBrainz & Lyrics FIRST
const intent=_parseDjIntent(rawQ);
const{corrected,changed,matchedGenres}=_applyUnderHoodCorrection(intent.stripped||rawQ);
const ctx=await _corroborateMusicContextFirst(rawQ,intent,corrected,matchedGenres);
_musicCorroboratedCtx=ctx;
if(ctx&&ctx.summary)_musicDjBrief=ctx.summary;

// Update live stage feedback so user sees we understood their exact request before music search
const stageLabel=ctx&&ctx.verified
?(ctx.entityType==='album'?`Loading album “${ctx.displayName}”${ctx.canonicalArtist?' by '+ctx.canonicalArtist:''}...`
:(ctx.entityType==='song'?`Finding “${ctx.displayName}”${ctx.canonicalArtist?' by '+ctx.canonicalArtist:''}...`
:`Finding music for ${ctx.displayName}...`))
:`Searching music for “${rawQ}”...`;
_musicSearchStage=stageLabel;
if(state.activeTab==='audio'&&(state.audioSub==='search'||isLiteMode())&&!opts.stayInTab)renderWorkspace();
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();

// STAGE 2: Precision Context-Locked Music Search using verified canonical entity
const activeQ=(ctx&&ctx.effectiveQuery)?ctx.effectiveQuery:(corrected||_normSearchStr(intent.stripped||rawQ));
const encRaw=encodeURIComponent(rawQ),encAct=encodeURIComponent(activeQ);
const isGenreQuery=(ctx&&ctx.entityType==='genre')||(matchedGenres.length>0&&matchedGenres.some(g=>g.aliases.includes(_normSearchStr(activeQ))||_normSearchStr(activeQ).length<=g.key.length+5));
const regions=_selectWorldStorefronts(activeQ,matchedGenres);
const fetches=[];
const pushFetch=(tag,promise)=>fetches.push(promise.then(data=>({tag,ok:true,data})).catch(()=>({tag,ok:false,data:null})));
const audGenre=matchedGenres[0]?.key||'';

// Targeted music catalog calls guided by corroborated entity type
const artistQuery=ctx?.canonicalArtist||activeQ;
const songQuery=ctx?.entityType==='song'?[ctx.canonicalArtist,ctx.canonicalTitle||ctx.displayName].filter(Boolean).join(' '):activeQ;
const albumQuery=ctx?.entityType==='album'?[ctx.canonicalArtist,ctx.canonicalAlbum||ctx.displayName].filter(Boolean).join(' '):activeQ;
const primaryCatalogQ=ctx?.entityType==='album'?albumQuery:(ctx?.entityType==='song'?songQuery:(ctx?.entityType==='artist'||ctx?.entityType==='band'?artistQuery:activeQ));
const encPrim=encodeURIComponent(primaryCatalogQ);

pushFetch('aud_tracks',_queryAudiusFull(`/v1/tracks/search?query=${encPrim}&limit=45`,6500));
pushFetch('aud_users',_queryAudiusFull(`/v1/users/search?query=${encodeURIComponent(artistQuery)}&limit=6`,5200));
if(isGenreQuery&&audGenre){
pushFetch('aud_trend',_queryAudiusFull(`/v1/tracks/trending?genre=${encodeURIComponent(audGenre)}&limit=40`,6200));
}else if(intent.isChart){
pushFetch('aud_trend',_queryAudiusFull(`/v1/tracks/trending?limit=35`,6200));
}
pushFetch('ia_main',fetchJsonWithTimeout(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(`(${primaryCatalogQ}) AND mediatype:(audio)`)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=downloads&sort[]=downloads+desc&rows=18&output=json`,6000));
pushFetch('ia_music',fetchJsonWithTimeout(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(`(${primaryCatalogQ}) AND collection:(etree OR audio_music OR jamendo-albums OR netlabels OR 78rpm)`)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=downloads&sort[]=downloads+desc&rows=18&output=json`,6000));
pushFetch('yt_piped',_searchPipedMusic(primaryCatalogQ,16,5200));
pushFetch('yt_inv',_searchInvidiousMusic(primaryCatalogQ,12,5200));
pushFetch('dz_srch',_searchDeezerCatalog(primaryCatalogQ,28,5000));
pushFetch('wm_audio',_searchWikimediaFullAudio(primaryCatalogQ,4800));

if(intent.isChart||intent.year||intent.decade){
pushFetch('it_chart_gb',fetchJsonWithTimeout(`https://itunes.apple.com/gb/rss/topsongs/limit=25/json`,5000));
pushFetch('it_chart_us',fetchJsonWithTimeout(`https://itunes.apple.com/us/rss/topsongs/limit=25/json`,5000));
}

// Precision iTunes targeting by corroborated entity type
if(ctx&&ctx.entityType==='album'){
pushFetch('it_album_meta',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(albumQuery)}&country=gb&media=music&entity=album&limit=8`,5800));
pushFetch('it_album_gb',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(ctx.canonicalAlbum||ctx.displayName)}&country=gb&media=music&entity=song&attribute=albumTerm&limit=50`,6200));
pushFetch('it_broad_us',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(albumQuery)}&country=us&media=music&entity=song&limit=45`,6200));
}else if(ctx&&ctx.entityType==='song'){
pushFetch('it_song_gb',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(songQuery)}&country=gb&media=music&entity=song&limit=45`,6200));
pushFetch('it_song_exact',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(ctx.canonicalTitle||ctx.displayName)}&country=gb&media=music&entity=song&attribute=songTerm&limit=45`,6000));
pushFetch('it_broad_us',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(songQuery)}&country=us&media=music&entity=song&limit=45`,6200));
if(ctx.canonicalArtist){
pushFetch('it_artist_gb',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(ctx.canonicalArtist)}&country=gb&media=music&entity=song&attribute=artistTerm&limit=35`,5800));
}
}else{
pushFetch('it_artist_gb',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(artistQuery)}&country=gb&media=music&entity=song&attribute=artistTerm&limit=50`,6200));
pushFetch('it_artist_us',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(artistQuery)}&country=us&media=music&entity=song&attribute=artistTerm&limit=50`,6200));
pushFetch('it_song_gb',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encPrim}&country=gb&media=music&entity=song&attribute=songTerm&limit=40`,6000));
pushFetch('it_broad_us',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encPrim}&country=us&media=music&entity=song&limit=40`,6000));
pushFetch('it_album_gb',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encPrim}&country=gb&media=music&entity=song&attribute=albumTerm&limit=25`,5800));
}
regions.filter(c=>c!=='gb'&&c!=='us').forEach(cc=>{
pushFetch('it_reg_'+cc,fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encPrim}&country=${cc}&media=music&entity=song&limit=25`,5800));
});
if(!isGenreQuery&&ctx?.entityType!=='album'){
pushFetch('it_feat',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(artistQuery+' feat')}&country=gb&media=music&entity=song&limit=25`,5400));
}
if(_normSearchStr(primaryCatalogQ)!==_normSearchStr(rawQ)){
pushFetch('it_raw',fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encRaw}&country=gb&media=music&entity=song&limit=20`,5400));
}
pushFetch('radio_sweep',_agenticRadioSweep(primaryCatalogQ,36));

const settled=await Promise.all(fetches);
const byTag={};
settled.forEach(item=>{if(item&&item.ok&&item.data)byTag[item.tag]=item.data;});

const canonicalArtists=new Set(ctx?.canonicalArtists||[]);
if(ctx?.canonicalArtist)canonicalArtists.add(ctx.canonicalArtist);
const predTermsSet=new Set(),djLeadQueries=[];
const pushLead=(term,asQuery=true)=>{
const cl=scrubUserText(String(term||'')).replace(/\s+/g,' ').trim();
if(!cl||cl.length<2||cl.length>68)return;
if(_normSearchStr(cl)!==_normSearchStr(rawQ))predTermsSet.add(cl);
if(asQuery&&!djLeadQueries.some(x=>_normSearchStr(x)===_normSearchStr(cl)))djLeadQueries.push(cl);
};
if(changed)pushLead(corrected,false);
(ctx?.leads||[]).forEach(l=>pushLead(l,true));
const wikiMain=_extractWikiLeads(ctx?.wikiMain,ctx?.wikiOpen,rawQ);
const wikiChart=_extractWikiLeads(ctx?.wikiChart,null,rawQ);
if(!_musicDjBrief&&wikiMain.brief)_musicDjBrief=wikiMain.brief;
else if(!_musicDjBrief&&wikiChart.brief)_musicDjBrief=wikiChart.brief;
wikiMain.artists.forEach(a=>canonicalArtists.add(a));
[...wikiMain.leads,...wikiChart.leads].forEach(l=>pushLead(l,true));

const fullTracks=[],canonicalCatalog=[];
const pushAudiusTracks=(arr,originTag)=>{
if(!Array.isArray(arr))return;
arr.forEach(t=>{
if(!t||!t.id)return;
const dur=Number(t.duration)||0;
if(dur>0&&dur<42)return;
const ttl=scrubUserText(t.title||'Track');
const art=scrubUserText(t.user?.name||t.user?.handle||'Artist');
if(_isKnockoffOrSpam(ttl,art,rawQ))return;
const su=`https://api.audius.co/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=MORNDEL`;
fullTracks.push({
id:'aud_'+t.id,title:ttl,artist:art,album:'',
year:String(t.release_date||'').slice(0,4),
genre:scrubUserText(t.genre||''),
duration:_fmtDurSec(dur),durationSec:dur||180,
versionTag:_detectVersionTag(ttl,''),
isFullLength:true,ext:'mp3',
artwork:sanitizeUrl(t.artwork?.['150x150']||t.artwork?.['480x480']||''),
streamUrl:su,downloadUrl:su,_origin:originTag
});
});
};
pushAudiusTracks(byTag.aud_tracks,'aud_full');
pushAudiusTracks(byTag.aud_trend,'aud_trend');
if(Array.isArray(byTag.wm_audio))fullTracks.push(...byTag.wm_audio);

const pushCanonicalItunes=(res,originTag)=>{
if(!res||!Array.isArray(res.results))return;
res.results.filter(r=>r&&r.wrapperType!=='collection'&&(r.trackName||r.collectionName)).forEach(r=>{
const secs=Math.round((Number(r.trackTimeMillis)||0)/1000);
const ttl=scrubUserText(r.trackName||r.collectionName||'Track');
const art=scrubUserText(r.artistName||'Artist');
if(_isKnockoffOrSpam(ttl,art,rawQ))return;
if(_fuzzyMatchScore(primaryCatalogQ,art)>=82)canonicalArtists.add(art);
const alb=scrubUserText(r.collectionName||'');
canonicalCatalog.push({
id:'cn_'+(r.trackId||uid()),title:ttl,artist:art,album:alb,
trackNumber:Number(r.trackNumber)||0,
year:r.releaseDate?String(r.releaseDate).slice(0,4):'',
genre:scrubUserText(r.primaryGenreName||''),
duration:_fmtDurSec(secs),durationSec:secs,
versionTag:_detectVersionTag(ttl,alb),
isFullLength:false,needsFullResolve:true,
ext:'mp3',
artwork:sanitizeUrl(r.artworkUrl100||r.artworkUrl60||''),
streamUrl:'',downloadUrl:'',
_previewFallbackUrl:sanitizeUrl(r.previewUrl||''),
_origin:originTag
});
});
};
const pushCanonicalChart=(res,originTag)=>{
const entries=Array.isArray(res?.feed?.entry)?res.feed.entry:[];
entries.forEach(en=>{
const ttl=scrubUserText(en['im:name']?.label||'');
const art=scrubUserText(en['im:artist']?.label||'');
if(!ttl)return;
const imgs=Array.isArray(en['im:image'])?en['im:image']:[];
const links=Array.isArray(en.link)?en.link:[];
const prev=links.find(l=>l?.attributes?.type&&String(l.attributes.type).startsWith('audio/'));
canonicalCatalog.push({
id:'ch_'+(en.id?.attributes?.['im:id']||uid()),title:ttl,artist:art||'Artist',
album:scrubUserText(en['im:collection']?.['im:name']?.label||''),
year:String(en['im:releaseDate']?.label||'').slice(0,4),
genre:scrubUserText(en.category?.attributes?.label||''),
duration:'',durationSec:210,
versionTag:_detectVersionTag(ttl,''),
isFullLength:false,needsFullResolve:true,ext:'mp3',
artwork:sanitizeUrl(imgs[imgs.length-1]?.label||''),
streamUrl:'',downloadUrl:'',
_previewFallbackUrl:sanitizeUrl(prev?.attributes?.href||''),
_origin:originTag
});
});
};
Object.keys(byTag).forEach(k=>{
if(k==='it_album_meta')return;
if(k.startsWith('it_chart_'))pushCanonicalChart(byTag[k],k);
else if(k.startsWith('it_'))pushCanonicalItunes(byTag[k],k);
});
if(Array.isArray(byTag.dz_srch))canonicalCatalog.push(...byTag.dz_srch);
if(Array.isArray(byTag.yt_piped))fullTracks.push(...byTag.yt_piped);
if(Array.isArray(byTag.yt_inv))fullTracks.push(...byTag.yt_inv);

// Stage 2B: Official Album Tracklist Lookup + Archive Unpack + Matched Artist Profile
const pass2Tasks=[];
if(ctx&&ctx.entityType==='album'&&Array.isArray(byTag.it_album_meta?.results)&&byTag.it_album_meta.results.length){
const bestAlb=byTag.it_album_meta.results
.filter(a=>a&&a.collectionId)
.sort((a,b)=>{
const sA=_fuzzyMatchScore(ctx.canonicalAlbum||ctx.displayName,a.collectionName||'')+(ctx.canonicalArtist?_fuzzyMatchScore(ctx.canonicalArtist,a.artistName||'')*0.8:0);
const sB=_fuzzyMatchScore(ctx.canonicalAlbum||ctx.displayName,b.collectionName||'')+(ctx.canonicalArtist?_fuzzyMatchScore(ctx.canonicalArtist,b.artistName||'')*0.8:0);
return sB-sA;
})[0];
if(bestAlb&&bestAlb.collectionId){
pass2Tasks.push(fetchJsonWithTimeout(`https://itunes.apple.com/lookup?id=${encodeURIComponent(bestAlb.collectionId)}&entity=song&limit=60`,5000).then(r=>pushCanonicalItunes(r,'it_album_exact')).catch(()=>{}));
}
}
const iaDocsMap=new Map();
[...(byTag.ia_music?.response?.docs||[]),...(byTag.ia_main?.response?.docs||[])].forEach(d=>{
if(d&&d.identifier&&!iaDocsMap.has(d.identifier))iaDocsMap.set(d.identifier,d);
});
Array.from(iaDocsMap.values()).slice(0,8).forEach(doc=>{
pass2Tasks.push(_unpackArchiveItemFullTracks(doc,8).then(arr=>{fullTracks.push(...arr);}));
});
const matchedAudUsers=(Array.isArray(byTag.aud_users)?byTag.aud_users:[]).filter(u=>u&&u.id&&(_fuzzyMatchScore(artistQuery,u.name||u.handle||'')>=74||Array.from(canonicalArtists).some(ca=>_fuzzyMatchScore(ca,u.name||'')>=78))).slice(0,3);
matchedAudUsers.forEach(u=>{
pass2Tasks.push(_queryAudiusFull(`/v1/users/${encodeURIComponent(u.id)}/tracks?limit=45`,5400).then(arr=>pushAudiusTracks(arr,'aud_artist')));
});
const canonArtistArr=Array.from(canonicalArtists).slice(0,6);
const topCanonicalLead=djLeadQueries.filter(q=>_normSearchStr(q)!==_normSearchStr(primaryCatalogQ)).slice(0,2);
if(topCanonicalLead.length&&canonicalCatalog.length<10){
topCanonicalLead.forEach((lead,idx)=>{
pass2Tasks.push(fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${encodeURIComponent(lead)}&country=gb&media=music&entity=song&limit=20`,4500).then(r=>pushCanonicalItunes(r,'it_dj_lead_'+idx)).catch(()=>{}));
});
}
await Promise.allSettled(pass2Tasks);
await yieldToMain();

// Merge full-length streams onto canonical catalog entries
const fullBySig=new Map();
for(const ft of fullTracks){
const sig=`${_normSearchStr(ft.title).slice(0,28)}|${_normSearchStr(ft.artist).slice(0,20)}`;
if(!fullBySig.has(sig))fullBySig.set(sig,ft);
}
for(const ct of canonicalCatalog){
const sig=`${_normSearchStr(ct.title).slice(0,28)}|${_normSearchStr(ct.artist).slice(0,20)}`;
const hit=fullBySig.get(sig);
if(hit){
if(!hit.artwork&&ct.artwork)hit.artwork=ct.artwork;
if(!hit.album&&ct.album)hit.album=ct.album;
if(!hit.year&&ct.year)hit.year=ct.year;
if(!hit.genre&&ct.genre)hit.genre=ct.genre;
if(!hit.trackNumber&&ct.trackNumber)hit.trackNumber=ct.trackNumber;
if(ct._origin==='it_album_exact')hit._origin='it_album_exact';
ct._upgraded=true;
}
}
const combinedRaw=[...fullTracks,...canonicalCatalog.filter(c=>!c._upgraded)];
const deduped=_dedupeTrackList(combinedRaw);

// Precision Corroboration-Aware Scoring & Tiering
const cArtist=ctx?.canonicalArtist||'';
const cTitle=ctx?.canonicalTitle||'';
const cAlbum=ctx?.canonicalAlbum||'';
const cType=ctx?.entityType||'';
const exactPrimary=[],secondaryGood=[],djDiscoveryTracks=[];

for(const tr of deduped){
if(_isKnockoffOrSpam(tr.title,tr.artist,rawQ))continue;
const artCheck=_isArtistOrFeaturingMatch(cArtist||primaryCatalogQ,tr,canonArtistArr);
const titleScore=Math.max(cTitle?_fuzzyMatchScore(cTitle,tr.title):0,_fuzzyMatchScore(primaryCatalogQ,tr.title),_fuzzyMatchScore(rawQ,tr.title));
const albumScore=tr.album?Math.max(cAlbum?_fuzzyMatchScore(cAlbum,tr.album):0,_fuzzyMatchScore(primaryCatalogQ,tr.album)):0;
const comboScore=_fuzzyMatchScore(primaryCatalogQ,`${tr.artist} ${tr.title} ${tr.album||''}`);
const yearMatch=(ctx?.year||intent.year)&&tr.year===(ctx?.year||intent.year)?14:0;
const genreMatch=isGenreQuery&&matchedGenres.some(g=>g.aliases.some(a=>_normSearchStr(tr.genre).includes(a)||_normSearchStr(tr.title).includes(a)||_normSearchStr(tr.album||'').includes(a)));
const fullBonus=tr.isFullLength?14:0;
const verifiedArtistHit=cArtist?(_fuzzyMatchScore(cArtist,tr.artist)>=76||artCheck.match):artCheck.match;

let tier=0;
let sc=Math.max(artCheck.score,titleScore,albumScore,comboScore,genreMatch?82:0)+yearMatch+fullBonus;

if(cType==='song'&&cTitle){
const exactTtl=_fuzzyMatchScore(cTitle,tr.title)>=80;
if(exactTtl&&verifiedArtistHit){tier=3;sc+=90;}
else if(exactTtl){tier=2;sc+=45;}
else if(verifiedArtistHit){tier=1;sc+=22;}
}else if(cType==='album'&&cAlbum){
const exactAlb=tr._origin==='it_album_exact'||(tr.album&&_fuzzyMatchScore(cAlbum,tr.album)>=76);
if(exactAlb&&(verifiedArtistHit||!cArtist)){tier=3;sc+=90;}
else if(exactAlb){tier=2;sc+=40;}
else if(verifiedArtistHit){tier=1;sc+=20;}
}else if((cType==='artist'||cType==='band')&&cArtist){
if(verifiedArtistHit&&!artCheck.featuring){tier=3;sc+=75;}
else if(verifiedArtistHit&&artCheck.featuring){tier=2;sc+=55;}
else if(titleScore>=72||albumScore>=76){tier=1;sc+=15;}
}else{
if(artCheck.match&&!artCheck.featuring){tier=3;sc+=50;}
else if(titleScore>=74||albumScore>=76||artCheck.match){tier=2;sc+=32;}
else if(genreMatch||String(tr._origin||'').startsWith('it_chart_')){tier=2;sc+=24;}
else if(comboScore>=56){tier=1;}
}

tr._feat=artCheck.featuring;
tr._tier=tier;
tr._score=sc;
if(tier>=2)exactPrimary.push(tr);
else if(tier===1)secondaryGood.push(tr);
else if(comboScore>=46||tr.isFullLength)djDiscoveryTracks.push(tr);
}

const sortTracks=(a,b)=>{
if((b._tier||0)!==(a._tier||0))return (b._tier||0)-(a._tier||0);
if(cType==='album'&&(a._tier||0)===3&&(b._tier||0)===3&&(a.trackNumber||0)>0&&(b.trackNumber||0)>0&&a.trackNumber!==b.trackNumber){
return a.trackNumber-b.trackNumber;
}
const scDiff=(b._score||0)-(a._score||0);
if(Math.abs(scDiff)>18)return scDiff;
if(Boolean(a.isFullLength)!==Boolean(b.isFullLength))return a.isFullLength?-1:1;
return scDiff;
};
exactPrimary.sort(sortTracks);
secondaryGood.sort(sortTracks);
djDiscoveryTracks.sort(sortTracks);

_musicSearchMode=cType||(isGenreQuery?'genre':'recall');
let primaryTracks=[...exactPrimary,...secondaryGood.slice(0,28)].slice(0,120);
let secondaryPredictive=[...secondaryGood.slice(28),...djDiscoveryTracks].slice(0,48);
if(!primaryTracks.length&&secondaryPredictive.length){
primaryTracks=secondaryPredictive.slice(0,24);
secondaryPredictive=secondaryPredictive.slice(24);
}

for(const pt of[...primaryTracks,...secondaryPredictive].slice(0,36)){
const tNorm=_normSearchStr(pt.title),aNorm=_normSearchStr(pt.artist),alNorm=_normSearchStr(pt.album||'');
if(predTermsSet.size<20){
if(aNorm&&aNorm!==_normSearchStr(rawQ)&&_fuzzyMatchScore(primaryCatalogQ,pt.artist)>=44)predTermsSet.add(pt.artist);
if(tNorm&&tNorm!==_normSearchStr(rawQ)&&_fuzzyMatchScore(primaryCatalogQ,pt.title)>=44)predTermsSet.add(pt.title);
if(alNorm&&alNorm!==_normSearchStr(rawQ)&&alNorm!==tNorm&&predTermsSet.size<20)predTermsSet.add(pt.album);
}
}

_musicTrackResults=primaryTracks;
_musicPredictiveTracks=secondaryPredictive;
_musicPredictiveTerms=Array.from(predTermsSet).filter(x=>_normSearchStr(x)!==_normSearchStr(rawQ)).slice(0,18);
_musicRadioResults=Array.isArray(byTag.radio_sweep)?byTag.radio_sweep.slice(0,40):[];
_musicSearching=false;_musicSearchStage='';_musicSearchDone=true;
if(state.activeTab==='audio'&&!opts.stayInTab)renderWorkspace();
if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();
const totalTr=_musicTrackResults.length+_musicPredictiveTracks.length;
const labelDone=ctx?.verified?ctx.displayName:rawQ;
if(!opts.silentUi)showToast((totalTr||_musicRadioResults.length)?`🎧 Found ${totalTr} verified track${totalTr===1?'':'s'} for ${labelDone}`:`No matches found for "${rawQ}"`);
return{primaryTracks:_musicTrackResults,predictiveTracks:_musicPredictiveTracks,predTerms:_musicPredictiveTerms,radioResults:_musicRadioResults,djBrief:_musicDjBrief,context:ctx};
}
async function resolveTrackStreamUrl(tr){
if(!tr)return'';
if(tr.streamUrl&&tr.isFullLength&&!tr.needsFullResolve)return tr.streamUrl;
if(tr.iaIdentifier){
const unpacked=await _unpackArchiveItemFullTracks({identifier:tr.iaIdentifier,title:tr.title,creator:tr.artist},1);
if(unpacked[0]&&unpacked[0].streamUrl){
tr.streamUrl=unpacked[0].streamUrl;tr.downloadUrl=unpacked[0].streamUrl;tr.ext=unpacked[0].ext||'mp3';tr.isFullLength=true;tr.needsFullResolve=false;
if(unpacked[0].durationSec){tr.durationSec=unpacked[0].durationSec;tr.duration=unpacked[0].duration;}
return tr.streamUrl;
}
}
const resolved=await _resolveFullLengthForCanonicalTrack(tr);
if(resolved){tr.needsFullResolve=false;return resolved;}
if(tr._previewFallbackUrl){
tr.streamUrl=tr._previewFallbackUrl;tr.downloadUrl=tr._previewFallbackUrl;tr.ext='m4a';
return tr.streamUrl;
}
return tr.streamUrl||'';
}
function _getSearchedTrackRef(pool,idx){const arr=pool==='pred'?_musicPredictiveTracks:_musicTrackResults;return arr[idx]||null;}
async function playSearchedTrack(idx,pool='main',opts={}){
const srcArr=(pool==='pred')?_musicPredictiveTracks:_musicTrackResults;
const tr=_getSearchedTrackRef(pool,idx);if(!tr)return;
const stepTok=++_queueStepToken;
showToast(`🔍 Resolving best audio: ${tr.title} — ${tr.artist}...`);
const url=await resolveTrackStreamUrl(tr);
if(stepTok!==_queueStepToken)return;
if(!url){
openTrackSourcesModal(idx,pool);
showToast(`No direct stream found yet — opened Multi-Source Finder for "${tr.title}"`);
return;
}
tr.streamUrl=url;
if(!opts.preserveQueue){
_setActiveListenQueue('search_tracks',srcArr,idx,pool,pool==='pred'?'Deep Cuts':'Search Tracks');
}
const label=`${tr.title} — ${tr.artist}`;
let existing=localTracks.findIndex(x=>x.url===url||(x.id&&x.id===tr.id));
if(existing<0){
localTracks.unshift({id:tr.id,name:label,title:tr.title||'',artist:tr.artist||'',album:tr.album||'',year:tr.year||'',duration:tr.duration||'',folder:'Search',url,remoteUrl:url,sizeMB:tr.isFullLength?(tr.duration||'Full Track'):'Preview 30s',ext:tr.ext||'mp3',addedAt:Date.now(),remote:true,needsReconnect:false});
existing=0;
syncMusicGrabberCache();
}else{
localTracks[existing].url=url;localTracks[existing].remoteUrl=url;
}
await playLocalTrack(existing,{preserveQueue:true});
if(!tr.isFullLength)showToast(`🎵 Playing HQ Preview of “${tr.title}” — tap ⚡ Sources for full-length mirrors`);
}
function queueSearchedTrack(idx,pool='main'){
const tr=_getSearchedTrackRef(pool,idx);if(!tr)return;
showToast(`Resolving audio for "${tr.title}"...`);
resolveTrackStreamUrl(tr).then(url=>{
if(!url){openTrackSourcesModal(idx,pool);return;}
const label=`${tr.title} — ${tr.artist}`;
if(!localTracks.some(x=>x.url===url||(x.id&&x.id===tr.id))){
localTracks.push({id:tr.id,name:label,title:tr.title||'',artist:tr.artist||'',album:tr.album||'',year:tr.year||'',duration:tr.duration||'',folder:'Search',url,remoteUrl:url,sizeMB:tr.isFullLength?(tr.duration||'Full Track'):'Preview',ext:tr.ext||'mp3',addedAt:Date.now(),remote:true,needsReconnect:false});
syncMusicGrabberCache();
}
showToast(`✓ Added "${tr.title}" to My Music`);
if(state.activeTab==='audio'&&state.audioSub==='local')renderWorkspace();
else patchAudioSearchUiInPlace();
});
}
async function downloadTrackFromUrl(tr,url,extOverride=''){
if(!tr||!url)return false;
const ext=extOverride||tr.ext||'mp3';
const fname=_cleanAudioFilename(tr.artist||'Artist',tr.title||'Track',ext);
showToast(`⬇ Saving ${fname}...`);
try{
const res=await secureEgressFetch(url,{kind:'media',timeoutMs:24000});
if(!res.ok)throw new Error('HTTP '+res.status);
const blob=await res.blob();
if(!blob||blob.size<4096)throw new Error('tiny');
const saved=await saveAudioBlobToMusicFolder(blob,fname,{title:tr.title,artist:tr.artist,ext});
tactileTick('done');
if(state.activeTab==='audio')renderWorkspace();
showToast(saved.writtenDirect?`✅ Saved "${saved.fname}" directly to ${saved.folderLabel} & My Music`:`✅ Downloaded "${saved.fname}" → ${saved.folderLabel} & My Music`);
return true;
}catch(e){
const a=document.createElement('a');a.href=url;a.download=fname;a.target='_blank';a.rel='noopener noreferrer';
document.body.appendChild(a);a.click();document.body.removeChild(a);
showToast(`⬇ Started direct download for ${fname}`);
return true;
}
}
async function downloadSearchedTrack(idx,pool='main'){
const tr=_getSearchedTrackRef(pool,idx);if(!tr)return;
showToast(`⚡ Finding best downloadable audio for “${tr.title}”...`);
const url=await resolveTrackStreamUrl(tr);
if(!url){
openTrackSourcesModal(idx,pool);
showToast(`Choose a mirror or source for “${tr.title}”`);
return;
}
await downloadTrackFromUrl(tr,url,tr.ext||'mp3');
}
function tuneMusicRadioStation(idx){
const s=_musicRadioResults[idx];if(!s)return;
_setActiveListenQueue('search_radio',_musicRadioResults,idx,'mr','Live Radio Results');
if(s.localPresetId){playRadioStation(s.localPresetId,{preserveQueue:true});return;}
state.audio.customStreams=state.audio.customStreams||[];
if(!state.audio.customStreams.some(x=>x.id===s.id))state.audio.customStreams.unshift(s);
saveState(false);playRadioStation(s.id,{preserveQueue:true});
}
function downloadLocalTrackItem(idx){
const t=localTracks[idx];if(!t||!t.url)return;
const a=document.createElement('a');a.href=t.url;a.download=`${(t.name||'track').replace(/[^a-z0-9\-_ ]+/gi,'_')}.${t.ext||'mp3'}`;a.target='_blank';a.rel='noopener noreferrer';a.click();
showToast(`⬇ Saving ${t.name}`);
}
function renderTrackCardHtml(tr,i,pool){const isF=ensureFavTrackIds().includes(tr.id);const curLoc=(activeLocalIdx>=0&&localTracks[activeLocalIdx])?localTracks[activeLocalIdx]:null;const isPlay=!!(curLoc&&localPlayingIntent&&(curLoc.id===tr.id||(tr.streamUrl&&curLoc.url===tr.streamUrl)));const srcTag=tr._sourceBadge||(tr.isFullLength?'⚡ Full':'🎵 Ready');return `<div class="track-res-card ${isPlay?'playing':''}" data-tr-id="${esc(tr.id)}"><div class="row" style="gap:9px;flex-wrap:nowrap;align-items:center">${tr.artwork?`<img src="${esc(tr.artwork)}" alt="" class="track-art-thumb" loading="lazy">`:`<div class="track-art-thumb">🎵</div>`}<div style="min-width:0;flex:1"><div style="font-weight:800;font-size:12.8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(tr.title)}</div><div style="font-size:11.5px;color:var(--text-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(tr.artist)}${tr.album?' · '+esc(tr.album):''}</div><div class="row" style="gap:4px;margin-top:3px"><span class="badge ${tr.isFullLength?'b-green':'b-muted'}" style="font-size:9.8px">${esc(srcTag)}</span> ${tr.versionTag?`<span class="badge b-warm" style="font-size:9.8px">${esc(tr.versionTag)}</span>`:''} ${tr._feat?`<span class="badge b-indigo" style="font-size:9.8px">Feat.</span>`:''} ${tr.year?`<span class="badge b-muted mono" style="font-size:9.8px">${esc(tr.year)}</span>`:''} ${tr.duration?`<span class="badge b-accent mono" style="font-size:9.8px">${esc(tr.duration)}</span>`:''}</div></div><button type="button" class="btn btn-icon fav-star-btn ${isF?'is-fav':''}" data-action="d834" data-a0="${i}" data-a1="${esc(pool)}" aria-label="Favourite song" title="${isF?'Remove from Favourite Songs':'Add song to Favourites'}">${isF?'★':'☆'}</button></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-primary" style="flex:1" data-action="d103" data-a0="${i}" data-a1="${esc(pool)}">${isPlay?'● LIVE':'▶ Play'}</button><button type="button" class="btn btn-sm btn-soft" data-action="d104" data-a0="${i}" data-a1="${esc(pool)}" title="Download Audio File">⬇ Save</button><button type="button" class="btn btn-sm" data-action="d846" data-a0="${i}" data-a1="${esc(pool)}" title="All Available Audio Sources &amp; Downloads">⚡</button><button type="button" class="btn btn-sm" data-action="d845" data-a0="${i}" data-a1="${esc(pool)}" title="View Lyrics">📜</button><button type="button" class="btn btn-sm btn-ghost" data-action="d105" data-a0="${i}" data-a1="${esc(pool)}" title="Add to My Music">+Q</button></div></div>`;}
function stopAllAudio(){if(typeof stopNativeAndroidMedia3Stream==='function')stopNativeAndroidMedia3Stream();if(typeof stopFmAutoScan==='function')stopFmAutoScan(true);if(typeof snapshotAudioResumeBeforeStop==='function')snapshotAudioResumeBeforeStop(false);if(_wtTransmitting)stopWalkiePttTransmit();if(_pulseRec.active)stopPulseLiveVoice();_streamAttemptToken++;clearStreamWatchdog();stopLiveMetadataMonitor();destroyActiveHls();stopRfStatic();radioNoSignal=false;localPlayingIntent=false;synthPadLive=false;if(synthPadTimer){clearTimeout(synthPadTimer);synthPadTimer=null;}const r1=document.getElementById('radioAudioEl'),r2=document.getElementById('radioAudioDirectEl'),lEl=document.getElementById('localAudioEl');if(r1)r1.pause();if(r2)r2.pause();if(lEl)lEl.pause();radioPlaying=false;_radioTuningState={active:false,stage:0,stationId:''};stopSeq();Object.keys(state.audio.mix).forEach(k=>setMixVal(k,0));syncAllAudioWindows();if(state.activeTab==='audio'){if(!patchRadioPresetUiInPlace({fromBroadcast:true}))renderWorkspace();}scheduleIdleAudioSuspend();showToast('■ All audio stopped');}
function toggleFav(id){const i=state.audio.favIds.indexOf(id);const added=i<0;if(i>=0)state.audio.favIds.splice(i,1);else state.audio.favIds.push(id);tactileTick('tap');saveState(false);syncNowPlayingLite();showToast(added?'★ Station added to Favourites':'Removed station from Favourites');if(state.audio.band!=='FAV'){if(patchRadioPresetUiInPlace()|patchAudioSearchUiInPlace())return;}if(typeof _audioFsOpen!=='undefined'&&_audioFsOpen)renderAudioFullScreenOverlay();if(state.activeTab==='audio')renderWorkspace();}
function classifyOutputKind(lbl){const s=String(lbl||'');if(/android auto|carplay|car audio|ford|tesla|bmw|vw|mercedes|toyota|honda/i.test(s))return'android_auto';if(/bluetooth|airpods|buds|bose|sony|jbl|sennheiser|beats|headset|wireless/i.test(s))return'bluetooth';if(/aux|3\.5|headphone|line out|line-out/i.test(s))return'aux_35mm';if(/usb|dac|hdmi|displayport|external|studio/i.test(s))return'usb_dac';return'speaker';}
async function applySinkToBuses(sinkId){for(const t of[actx,document.getElementById('radioAudioEl'),document.getElementById('radioAudioDirectEl'),document.getElementById('localAudioEl')]){if(t&&typeof t.setSinkId==='function'){try{await t.setSinkId(sinkId||'default');}catch(e){}}}}
async function autoRouteAudioInBackground(){
const prevIds=new Set(audioOutDevices.map(d=>d.deviceId));
const prevKind=state?.audio?.output?.kind||'speaker';
if(!navigator.mediaDevices||!navigator.mediaDevices.enumerateDevices){
audioOutDevices=[{deviceId:'default',label:'System Default Output',kind:'speaker'}];
}else{
try{
const list=await navigator.mediaDevices.enumerateDevices();
const outs=list.filter(d=>d.kind==='audiooutput').map((d,i)=>({
deviceId:d.deviceId||'default',
label:d.label||(i===0?'System Default Output':`External Output ${i+1}`),
kind:classifyOutputKind(d.label)
}));
audioOutDevices=outs.length?outs:[{deviceId:'default',label:'System Default Output',kind:'speaker'}];
}catch(e){
audioOutDevices=[{deviceId:'default',label:'System Default Output',kind:'speaker'}];
}
}
const activeDef=audioOutDevices.find(d=>d.deviceId==='default')||audioOutDevices[0]||{deviceId:'default',label:'System Default Output',kind:'speaker'};
const activeKind=classifyOutputKind(activeDef.label);
const dev=state.audio.output||(state.audio.output={sinkId:'default',kind:'speaker',label:'Device Speaker',unplugAutoPause:true});
const hadExternal=prevIds.size>0&&['bluetooth','aux_35mm','android_auto'].includes(prevKind);
const lostExternal=hadExternal&&activeKind==='speaker'&&!audioOutDevices.some(d=>d.kind===prevKind);
dev.sinkId='default';
dev.kind=activeKind;
dev.label=(AUDIO_OUTPUT_PROFILES[activeKind]||AUDIO_OUTPUT_PROFILES.speaker).label;
await applySinkToBuses('default');
if(actx)syncAudioDspChain();
if(lostExternal&&dev.unplugAutoPause!==false&&isAnyAudioLive()){
stopAllAudio();
showToast('Audio paused automatically after device disconnect');
}
if(typeof syncNowPlayingLite==='function')syncNowPlayingLite();
else if(typeof syncAvLoungeAndTodayAudioUi==='function')syncAvLoungeAndTodayAudioUi();
return audioOutDevices;
}
if(navigator.mediaDevices&&'ondevicechange'in navigator.mediaDevices){try{navigator.mediaDevices.addEventListener('devicechange',()=>{autoRouteAudioInBackground().catch(()=>{});});}catch(e){}}
let _csvStaging=null;function flowAmountGbp(it){return convertCurrency(Number(it.amount)||0,it.currency||'GBP','GBP');}
function normaliseToMonthly(amount,freq,currency='GBP'){const f=CASH_FREQS.find(x=>x.id===freq),gbp=convertCurrency(Number(amount)||0,currency||'GBP','GBP');return f?gbp*f.toMonthly:0;}
function flowToAnnualGbp(it){if(it.freq==='one_off')return 0;const f=CASH_FREQS.find(x=>x.id===it.freq);return flowAmountGbp(it)*(f?f.perYear:12);}
function flowForHorizonGbp(it,horizon){const amtGbp=flowAmountGbp(it);if(horizon==='one_off')return it.freq==='one_off'?amtGbp:0;if(it.freq==='one_off')return horizon==='yearly'?amtGbp:0;const ann=flowToAnnualGbp(it);if(horizon==='daily')return ann/365;if(horizon==='weekly')return ann/52;if(horizon==='4weekly')return ann/13;if(horizon==='monthly')return ann/12;return ann;}