function computeV31CompanionPulse(){
const today=todayISO();
const wmOpen=(()=>{try{return countAllWmNetworkThoughts();}catch(e){return 0;}})();
const mom=(state.apexMomentum&&typeof state.apexMomentum==='object')?state.apexMomentum:{};
const doneToday=Number(mom.lastDate===today?mom.completedToday:0)||0;
const sched=(()=>{try{return getTodayScheduleEntries('today');}catch(e){return{entries:[]};}})();
const schedAll=Array.isArray(sched.entries)?sched.entries:[];
const schedOpen=schedAll.filter(e=>!e.done).length;
const schedDone=schedAll.filter(e=>e.done).length;
const nxtAl=(()=>{try{return getNextArmedAlarm();}catch(e){return null;}})();
const cf=(()=>{try{return computeCashflowMetrics();}catch(e){return{items:[],netMo:0,incMo:0,expMo:0,healthScore:50};}})();
const trough=(()=>{try{return computeCashTrough90d();}catch(e){return{hasDip:false,itemCount:0,minBal:0};}})();
const cfItems=Array.isArray(state.cashflow?.items)?state.cashflow.items:[];
const hasMoney=cfItems.length>0||((state.accounts||[]).length>0)||((state.debts||[]).length>0)||(Number(state.cashflow?.openingSavings)||0)>0;
const safeDaily=Math.max(0,(Number(cf.netMo)||0)/30);
const bm=(()=>{try{return ensureBodyMindState();}catch(e){return{completedHotspots:[],activeDays:0,lastActiveDate:''};}})();
const bmSpots=Array.isArray(bm.completedHotspots)?bm.completedHotspots.length:0;
const bmToday=bm.lastActiveDate===today;
const pacts=(()=>{try{return ensureHabitPactsState().items||[];}catch(e){return[];}})();
const pl=(()=>{try{return ensurePulseState();}catch(e){return{selectedEmoId:'calm',entries:[]};}})();
const pulseEntries=Array.isArray(pl.entries)?pl.entries.length:0;
const todayCheck=getV32TodayCheckIn();
const arc=(()=>{try{return ensureLoungeArcadeState();}catch(e){return{xp:0,daily:{score:0,modes:[]}};}})();
const rk=(()=>{try{return getV30ArcadeRank(arc.xp||0);}catch(e){return{cur:{icon:'🌱',name:'Initiate'}};}})();
const audLive=(()=>{try{return isAnyAudioLive();}catch(e){return false;}})();
const pSelf=Math.min(100,Math.round((doneToday>0?52:0)+(wmOpen>0?28:18)+(mom.streakDays>0?20:0)));
const pTime=Math.min(100,Math.round((schedDone>0?50:(schedOpen===0?48:24))+(nxtAl?26:0)+(schedOpen<=4?24:10)));
const pMoney=state.privacyBlur?72:(hasMoney?(trough.hasDip?42:Math.max(45,Math.min(96,Number(cf.healthScore)||74))):22);
const pCare=Math.min(100,Math.round((bmToday?45:15)+(todayCheck?25:0)+Math.min(25,bmSpots*5)+(isQuietNightMode()?10:0)));
const pSocial=Math.min(100,Math.round(30+(pacts.length?Math.min(35,pacts.length*15):0)+(pulseEntries?15:0)+(todayCheck?20:0)));
const pLeisure=Math.min(100,Math.round(((arc.daily?.score||0)>0?45:18)+((arc.daily?.modes||[]).length*15)+(audLive?25:0)));
const score=Math.round((pSelf+pTime+pMoney+pCare+pSocial+pLeisure)/6);
const moneyVal=state.privacyBlur?'Shielded':(!hasMoney?'Setup':(trough.hasDip?'⚠ Dip Ahead':(safeDaily>0?`${money(safeDaily,0)}/d`:`Score ${cf.healthScore||0}`)));
const pillars=[
{id:'self',icon:'🧠',label:'Focus',val:doneToday?`${doneToday} done`:`${wmOpen} open`,pct:pSelf,col:'var(--indigo)',tab:'today',sub:'desk'},
{id:'time',icon:'⏱',label:'Time',val:nxtAl?`⏰ ${nxtAl.time}`:(schedOpen?`${schedOpen} left`:'Clear'),pct:pTime,col:'var(--accent-2)',tab:'calendar',sub:'calendar'},
{id:'money',icon:'💷',label:'Money',val:moneyVal,pct:pMoney,col:'var(--warm)',tab:'money',sub:'cashflow'},
{id:'care',icon:'🧘',label:'Self-Care',val:todayCheck?`${todayCheck.icon} ${todayCheck.label}`:(bmToday?'Checked in':(bmSpots?`${bmSpots}/8 map`:'Reset')),pct:pCare,col:'var(--green)',tab:'today',sub:'body'},
{id:'social',icon:'🫂',label:'Social',val:_v34Coop.connected?'🫧 Live Room':((state.trustedCircle?.members?.length)?`${state.trustedCircle.members.length} trusted`:(pacts.length?`${pacts.length} pact${pacts.length===1?'':'s'}`:'Circle')),pct:Math.min(100,pSocial+((state.trustedCircle?.members?.length||0)*10)+(_v34Coop.connected?20:0)),col:'var(--rose)',tab:'today',sub:'pulse'},
{id:'play',icon:'🌌',label:'Play & Audio',val:audLive?((typeof getActiveAudioOutputSnapshot==='function'?getActiveAudioOutputSnapshot().shortTitle:'Live Audio')||'Live Audio'):`${rk.cur.icon} ${arc.xp||0} XP`,idleVal:`${rk.cur.icon} ${arc.xp||0} XP`,pct:pLeisure,col:'var(--accent)',tab:'games',sub:'lounge'}
];
let suggest={txt:'Your 6-pillar rhythm is steady — pick a calm ritual or stay in flow.',btn:'Morning Sprint',kind:'ritual',ritual:'morning'};
if(trough.hasDip&&!state.privacyBlur){
suggest={txt:`90-day radar spots a future cash dip (${money(trough.minBal,0)}) — review upcoming bills early.`,btn:'Check Radar',kind:'ritual',ritual:'money'};
}else if(!todayCheck){
suggest={txt:'Log a 10-second check-in below so MORNDEL adapts pace, audio, and calm cues to you.',btn:'Companion Hub',kind:'modal'};
}else if(todayCheck.id==='stretched'||todayCheck.id==='tired'){
suggest={txt:todayCheck.reply,btn:'3-Min Reset',kind:'ritual',ritual:'reset'};
}else if(!hasMoney&&!state.privacyBlur){
suggest={txt:'Add one income or recurring bill in Money to activate your 90-day safe-spend radar.',btn:'Set Up Money',kind:'nav',tab:'money',sub:'cashflow'};
}else if(schedOpen>=3&&!bmToday){
suggest={txt:`${schedOpen} plans open today — protect clarity with a 3-minute reset before pushing through.`,btn:'3-Min Reset',kind:'ritual',ritual:'reset'};
}else if((arc.daily?.score||0)===0&&!audLive){
suggest={txt:'Recharge your brain with a soundscape or one of 22 calm-first AV arcade modes.',btn:'AV Lounge',kind:'lounge'};
}else if(wmOpen>0&&doneToday===0){
suggest={txt:`Turn one of your ${wmOpen} open thoughts into a calm 25-minute Deep focus win.`,btn:'Focus Sprint',kind:'ritual',ritual:'morning'};
}
return{score,pillars,suggest,todayCheck,hasMoney,safeDaily,trough};
}
function logV32MicroCheckIn(moodId){
const m=V32_COMPANION_MOODS.find(x=>x.id===moodId)||V32_COMPANION_MOODS[0];
const today=todayISO(),log=ensureV32CompanionLog();
const rec={date:today,ts:Date.now(),id:m.id,icon:m.icon,label:m.label,energy:m.energy,reply:m.reply};
const idx=log.findIndex(x=>x&&x.date===today);
if(idx>=0)log[idx]=rec;else log.unshift(rec);
if(log.length>60)log.length=60;
const n=ensureNeuroState();
n.nsMode=m.ns;
if(m.id==='tired'){state.mood='gentle';state.warmVeil=true;}
else if(m.id==='stretched'){state.mood='gentle';}
else{state.mood='steady';}
tactileTick(m.id==='tired'||m.id==='stretched'?'breathe':'done');
saveState();applyPrefs();renderAll();
if(document.getElementById('modalBackdrop')?.classList.contains('open')&&document.getElementById('v32CompModalRoot'))openV32CompanionModal();
showToast(`${m.icon} ${m.label} logged — ${m.reply}`);
}
function runV32Ritual(ritualId){
closeModal();
if(ritualId==='morning'){
const n=ensureNeuroState();n.nsMode='ventral';
if(typeof tmApplyTimerPreset==='function')tmApplyTimerPreset(25);
if(typeof toggleTimerRun==='function'&&!timerRunning)try{toggleTimerRun();}catch(e){}
if(typeof startV22FocusSound==='function')try{startV22FocusSound('brown');}catch(e){}
tactileTick('milestone');saveState();applyPrefs();
openPriorityNowOverlay();
showToast('☀️ Morning Ignition active — 25m focus timer & brown noise running');
}else if(ritualId==='reset'){
const n=ensureNeuroState();n.nsMode='recovery';
const bm=ensureBodyMindState();bm.lastActiveDate=todayISO();
tactileTick('breathe');saveState();applyPrefs();
if(typeof openNeuroRegulatorModal==='function')openNeuroRegulatorModal('sigh');
else navigateTo('today',{sub:'body'});
showToast('🔋 3-Min Midday Reset — breathe slowly and unclench your shoulders');
}else if(ritualId==='money'){
tactileTick('tap');navigateTo('money',{sub:'cashflow'});
const cp=computeV31CompanionPulse();
showToast(cp.trough.hasDip?`💷 Radar alert: projected dip to ${money(cp.trough.minBal,0)}`:(cp.hasMoney?`💷 Money Peace: est. ${money(cp.safeDaily,0)}/day surplus`:'💷 Add your first income or bill to unlock 90-day radar'));
}else if(ritualId==='winddown'){
const n=ensureNeuroState();n.nsMode='dorsal';n.safeGlow=true;
state.warmVeil=true;state.audio.loungeMode='breath';state.audio.vizMode='aurora';state.audio.worldId='arctic';
if(typeof toggleQuietNightMode==='function')toggleQuietNightMode(true);
tactileTick('breathe');saveState();applyPrefs();
toggleLounge(true);
showToast('🌙 Night Wind-Down — Quiet/Night dim, Safe Glow <3Hz & 4-4-4 Vagal Breathe');
}
}
function shareV32CareCard(){
const check=getV32TodayCheckIn();
const moodNote=check?`Feeling ${check.label.toLowerCase()} today.`:'Taking a quiet breath today.';
const txt=`Thinking of you 🌿 ${moodNote} No rush to reply — if you are free for a quick tea, walk, or catch-up this week, let me know.`;
if(navigator.share){
navigator.share({title:'Quick Check-In',text:txt}).catch(()=>{});
}else if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(txt).then(()=>showToast('🫂 Care check-in copied — paste to any friend or family chat')).catch(()=>showToast('🫂 '+txt));
}else{
showToast('🫂 Care check-in ready to share');
}
}
function openV32CompanionModal(){
const cp=computeV31CompanionPulse(),log=ensureV32CompanionLog();
const days=[];
for(let i=6;i>=0;i--){
const iso=offsetISO(-i);
const rec=log.find(x=>x&&x.date===iso);
const lbl=new Date(iso+'T12:00:00').toLocaleDateString(getActiveLangCode()||'en-GB',{weekday:'short'}).slice(0,2);
days.push({iso,lbl,energy:rec?rec.energy:0,icon:rec?rec.icon:'·',label:rec?rec.label:'No check-in'});
}
const activeSubs=[
{name:'Focus & Task Planner',est:8,on:true},
{name:'Calm / Sleep / Breath App',est:9,on:true},
{name:'Private Budget & Radar',est:11,on:true},
{name:'Mood & Body-Mind Coach',est:6,on:true},
{name:'AI Music & Mastering Lab',est:12,on:true},
{name:'Brain & Reflex Arcade',est:7,on:true}
];
const totalSaved=activeSubs.reduce((s,x)=>s+x.est,0);
const html=`<div id="v32CompModalRoot" class="stack" style="gap:12px">`
+`<div class="between"><div><div class="card-title">🤝 Human Companion Studio</div><div class="card-sub">6-pillar self-management, self-care, emotional rhythm, time, money &amp; healthy play — 100% private on your device.</div></div><button type="button" class="btn btn-icon btn-ghost" data-action="d141" aria-label="Close">✕</button></div>`
+`<div class="v32-val-banner"><div><div style="font-size:13.2px;font-weight:900">Life Balance Score: <span class="mono" style="color:var(--accent)">${cp.score}/100</span></div><div style="font-size:11.6px;color:var(--text-soft)">Consolidates 6 paid app categories offline · £0/mo · Zero ads · Zero tracking</div></div><span class="badge b-green mono">Est. ~£${totalSaved}/mo saved</span></div>`
+`<div><div style="font-size:11.4px;font-weight:850;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted);margin-bottom:6px">10-Second Check-In — How is your energy right now?</div><div class="row" style="gap:5px">${V32_COMPANION_MOODS.map(m=>`<button type="button" class="v32-mood-pill ${cp.todayCheck?.id===m.id?'active':''}" data-action="d1050" data-a0="${m.id}">${m.icon} ${esc(m.label)}</button>`).join('')}</div></div>`
+`<div><div style="font-size:11.4px;font-weight:850;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted);margin-bottom:6px">One-Tap Cross-Pillar Rituals</div><div class="v32-ritual-grid">${V32_RITUALS.map(r=>`<button type="button" class="v32-ritual-card" style="--r-col:${r.col}" data-action="d1049" data-a0="${r.id}"><b>${r.icon} ${esc(r.title)}</b><span>${esc(r.sub)}</span></button>`).join('')}</div></div>`
+`<div><div class="between" style="margin-bottom:6px"><span style="font-size:11.4px;font-weight:850;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">7-Day Private Energy Rhythm</span><span style="font-size:11px;color:var(--text-muted)">Stored only on this device</span></div><div class="v32-spark-row">${days.map(d=>`<div class="v32-spark-col" title="${esc(d.iso+': '+d.label)}"><span style="font-size:12px">${d.icon}</span><div class="v32-spark-track"><div class="v32-spark-bar" style="height:${d.energy?Math.round((d.energy/5)*100):10}%"></div></div><span class="v32-spark-lbl">${esc(d.lbl)}</span></div>`).join('')}</div></div>`
+`<div class="between" style="padding-top:4px;border-top:1px solid var(--border)"><div style="font-size:11.8px;color:var(--text-soft)">🫂 <b>Social-Emotional Fabric:</b> Send a warm, zero-pressure check-in to someone you care about.</div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-indigo" data-action="d1052">🫂 Trusted Circle</button><button type="button" class="btn btn-sm" data-action="d1066" title="Pin Home-Screen Widget &amp; Quick Tiles">📲 Widget &amp; Tiles</button><button type="button" class="btn btn-sm btn-soft" data-action="d1051">💌 Care Card</button></div></div>`
+`</div>`;
openModal(html);
}
function toggleV31CompanionPulse(){state.v31CompassOpen=!state.v31CompassOpen;tactileTick('tap');saveState();renderWorkspace();}
function runV31CompanionAction(){
const cp=computeV31CompanionPulse(),sg=cp.suggest||{};
if(sg.kind==='ritual'&&sg.ritual){runV32Ritual(sg.ritual);return;}
if(sg.kind==='modal'){openV32CompanionModal();return;}
if(sg.kind==='breathe'){openNeuroRegulatorModal('sigh');return;}
if(sg.kind==='lounge'){toggleLounge(true);return;}
if(sg.kind==='pnow'){openPriorityNowOverlay();return;}
if(sg.kind==='nav'&&sg.tab){navigateTo(sg.tab,{sub:sg.sub||''});return;}
openV32CompanionModal();
}
function renderV31CompanionPulseHtml(forLite=false){
try{
const cp=computeV31CompanionPulse();
const isOpen=!!state.v31CompassOpen;
const circ=2*Math.PI*17,dashOff=(circ*(1-Math.max(0,Math.min(100,cp.score))/100)).toFixed(1);
const ringHtml=`<div class="v32-ring-wrap" aria-hidden="true"><svg class="v32-ring-svg" viewBox="0 0 44 44"><circle class="v32-ring-bg" cx="22" cy="22" r="17"></circle><circle class="v32-ring-fg" cx="22" cy="22" r="17" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOff}"></circle></svg><span class="v32-ring-num">${cp.score}</span></div>`;
if(!isOpen){
return `<section class="v31-companion is-compact" aria-label="Daily Companion Summary"><div class="v31-comp-head"><div class="row" style="gap:9px;min-width:0;flex:1 1 200px">${ringHtml}<div style="min-width:0"><div class="row" style="gap:6px"><span class="v31-comp-title">🤝 Daily Pulse</span>${cp.todayCheck?`<span class="badge b-green">${cp.todayCheck.icon} ${esc(cp.todayCheck.label)}</span>`:''}</div><div style="font-size:11.5px;color:var(--text-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(cp.suggest.txt)}</div></div></div><div class="row" style="gap:5px;flex-shrink:0"><button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d1047">${esc(cp.suggest.btn)}</button><button type="button" class="btn ${forLite?'':'btn-sm'} btn-ghost" data-action="d1045" aria-expanded="false">▾ More</button></div></div></section>`;
}
return `<section class="v31-companion" aria-label="6-Pillar Companion Pulse">`
+`<div class="v31-comp-head"><div class="row" style="gap:9px">${ringHtml}<div><div class="row" style="gap:6px"><span class="v31-comp-title">🤝 6-Pillar Companion Pulse</span><span class="badge b-green">100% On-Device</span></div><div style="font-size:11.3px;color:var(--text-soft)">Focus · Time · Money · Self-Care · Social · Play</div></div></div><div class="row" style="gap:5px"><button type="button" class="btn ${forLite?'':'btn-sm'} btn-indigo" data-action="d1048">✨ Rituals &amp; Rhythm</button><button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d1052">${_v34Coop.connected?'🫧 Live Co-Op':'🫂 Circle &amp; Co-Op'}</button><button type="button" class="btn ${forLite?'':'btn-sm'} btn-ghost" data-action="d1045" aria-expanded="true">▴ Shrink</button></div></div>`
+`<div class="v31-pillar-grid">${cp.pillars.map(p=>`<button type="button" class="v31-pillar-btn" style="--p-col:${p.col}" data-action="d194" data-a0="${esc(p.tab)}" data-a1="${esc(p.sub)}"><div class="v31-p-top"><span>${p.icon} ${esc(p.label)}</span><span class="mono">${p.pct}%</span></div><div class="v31-p-val" ${p.id==='play'?`data-v31-audio-val="1" data-v31-idle="${esc(p.idleVal||p.val)}"`:""}>${esc(p.val)}</div><div class="v31-p-bar"><div class="v31-p-fill" style="width:${p.pct}%"></div></div></button>`).join('')}</div>`
+`<div class="v32-checkin-row" role="group" aria-label="10-Second Companion Check-In"><span style="font-size:10.8px;font-weight:850;text-transform:uppercase;color:var(--text-muted)">Check-In:</span>${V32_COMPANION_MOODS.map(m=>`<button type="button" class="v32-mood-pill ${cp.todayCheck?.id===m.id?'active':''}" data-action="d1050" data-a0="${m.id}">${m.icon} ${esc(m.label)}</button>`).join('')}</div>`
+`<div class="v31-comp-nudge"><span class="v31-comp-nudge-txt">💡 <b>Next calm step:</b> ${esc(cp.suggest.txt)}</span><div class="row" style="gap:5px"><button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d1051" title="Send a gentle check-in to someone you care about">💌 Care Card</button><button type="button" class="btn ${forLite?'':'btn-sm'} btn-primary" data-action="d1047">${esc(cp.suggest.btn)} →</button></div></div>`
+`</section>`;
}catch(e){return '';}
}

function renderV20CockpitHeroHtml(forLite=false){
try{
const nowMs=getAuthoritativeNowMs();
const nm=computeNeuroMirror();
const cf=computeCashflowMetrics();
const today=todayISO();
const openToday=(state.events||[]).filter(e=>e&&e.date===today&&!e.done).length;
const chrono=getNearestChronometricEntry(nowMs);
const phase=getV20CockpitPhase(nowMs);
const prof=getV23LifeProfileMeta(state.lifeProfile);
const nba=(typeof computeV19NextBestAction==='function')?computeV19NextBestAction():null;
const safeStr=state.privacyBlur?'Shielded':`${money(Math.max(0,(cf.safeDaily||0)),0)}/day safe`;
const expanded=_greetingBoxExpanded?renderM14ChronographDeckHtml():'';
const isZen=(state.cockpitMode==='zen');
let ctxBtns='';
if(prof.id==='calm'){
ctxBtns=(openToday>=3?`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-warm" data-action="d997" title="Keep your top 2 and move the rest to tomorrow">🪄 Lighten Day</button>`:'')
+`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d21" title="Switch between Simple and Full view">${forLite?'⚡ Full':'🌿 Simple'}</button>`
+(phase.id==='evening'?`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d978">✨ Finish Day</button>`:`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d624">😮‍💨 Breathe</button>`);
}else if(prof.id==='household'){
ctxBtns=`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d1001" title="Open Community Pardner Circle">🤝 Pardner</button>`
+`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d991" data-a0="money" title="Open Safe Spend &amp; 90-Day Trough Radar">💷 Money</button>`;
}else if(prof.id==='detox'){
ctxBtns=`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d991" data-a0="sound" title="Open Live FM Radio">📻 FM</button>`
+`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d33" title="Open Relax Room">🌌 Relax</button>`;
}else{
ctxBtns=phase.id==='evening'
?`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d978" title="Review today’s wins and move anything left to tomorrow">✨ Finish Day</button>`
:`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d624" title="Take a quick 1-minute breather">😮‍💨 Breathe</button>`;
}
const nbaHtml=(nba&&!isZen)
?`<div class="v20-nba-inline">`
+`<div class="v20-nba-main">`
+`<span style="font-size:${forLite?'22px':'17px'};flex-shrink:0" aria-hidden="true">${nba.icon}</span>`
+`<div style="min-width:0"><div class="v20-nba-kicker">${esc(nba.kicker)}</div><div class="v20-nba-txt">${esc(nba.title)}</div></div>`
+`</div>`
+`<button type="button" class="btn btn-primary ${forLite?'':'btn-sm'}" style="flex-shrink:0" data-action="${esc(nba.act)}"${nba.a0?` data-a0="${esc(nba.a0)}"`:''}>${esc(nba.btnLabel)}</button>`
+`</div>`
:'';
const omniPh=prof.id==='calm'
?'Unload one thought, gentle plan, or timer 10m — zero guilt...'
:(prof.id==='household'
?'Type “£12 lunch”, “£45 bill”, “+£600 pay”, or “tomorrow 09:00 rent”...'
:(prof.id==='detox'
?'Capture 100% offline — note, alarm 07:00, timer 25m, or play live FM...'
:(forLite?'Type or speak a plan, thought, bill, alarm, or song...':'Type or speak anything — plan, alarm, £ spend, thought, note, or song...')));
const omniHtml=
`<div id="v20OmniBox" class="v20-omni-box">`
+`<form class="v13-omni-form" data-on-submit="d869">`
+`<span class="v13-omni-ico" style="width:${forLite?'36px':'30px'};height:${forLite?'36px':'30px'};font-size:${forLite?'16px':'14px'}" aria-hidden="true">✦</span>`
+`<input id="v13OmniInp" class="v13-omni-inp" autocomplete="off" placeholder="${esc(omniPh)}" data-on-input="d870">`
+`<button type="button" id="v17OmniMicBtn" class="v17-mic-btn" data-action="d965" aria-label="Speak command or note" title="Speak a thought, reminder, bill, or song">🎙️</button>`
+`<button type="submit" class="btn btn-primary ${forLite?'':'btn-sm'}" style="flex-shrink:0">↵</button>`
+`</form>`
+`<div class="v20-omni-tray">`
+`<span id="v13OmniIntentPill" class="v13-omni-intent">✨ Smart Sort</span>`
+`<div class="v13-omni-dests" role="group" aria-label="Send directly to">`
+`<button type="button" class="v13-dest-pill" data-action="d871" data-a0="wm">🧠 Thoughts</button>`
+`<button type="button" class="v13-dest-pill" data-action="d871" data-a0="schedule">📅 Plan</button>`
+`<button type="button" class="v13-dest-pill" data-action="d871" data-a0="note">📝 Note</button>`
+`<button type="button" class="v13-dest-pill" data-action="d871" data-a0="mindmap">🕸 Ideas</button>`
+`<button type="button" class="v13-dest-pill" data-action="d871" data-a0="music">🎵 Music</button>`
+`</div></div></div>`;
const focusPill=prof.id!=='all'
?`<button type="button" class="v23-focus-pill" data-action="d1000" title="Switch Life Focus Profile (${esc(prof.tagline)})">${prof.icon} ${esc(prof.shortLabel)}</button>`
:`<span class="v20-adapt-badge">${esc(phase.label)}</span>`;
return `<section class="v20-cockpit" aria-label="Today Cockpit">`
+`<div class="v20-cockpit-head">`
+`<div class="v20-cockpit-copy">`
+`<div class="v20-cockpit-greet">${nm.meta.icon} ${esc(nm.rhythm.greeting)}${nm.name?', '+esc(nm.name):''} ${focusPill}</div>`
+`<div class="v20-cockpit-vitals"><span><b>${openToday}</b> open</span><span>·</span><span>${esc(safeStr)}</span>${chrono&&chrono.val?`<span>·</span><span>Next: <b>${esc(chrono.val)}</b></span>`:''}${renderV21MomentumPillHtml()}</div>`
+`</div>`
+`<div class="v20-cockpit-acts">${ctxBtns}${!forLite?`<button type="button" class="btn btn-sm btn-ghost" data-action="d919" aria-expanded="${_greetingBoxExpanded?'true':'false'}" title="${_greetingBoxExpanded?'Hide':'Show'} Chrono Dial">${_greetingBoxExpanded?'▴':'▾'}</button>`:''}</div>`
+`</div>`
+(()=>{const _c1=renderV21FirstRunIntentStripHtml(forLite);if(_c1)return _c1;const _c2=renderV23ProfileStripHtml(forLite);if(_c2)return _c2;const _c3=renderV22CrossModuleCueHtml(forLite);if(_c3)return _c3;return nbaHtml;})()
+omniHtml
+`</section>`
+expanded;
}catch(_){return '';}
}


// =========================================================================
// MORNDEL v21.0 ENGINE — Zero-Friction First-Win Onboarding & Daily Momentum Loop
// =========================================================================
function markV21FirstWin(kind='action'){
if(!state)return;
const wasFirst=!state.firstWinDone;
if(wasFirst){
state.firstWinDone=true;
state.welcomeStripDismissed=true;
if(state.neuro)state.neuro.welcomeDone=true;
if(kind==='omni'||kind==='task'){
tactileTick('milestone');
}
}
}
function dismissV21WelcomeStrip(){
state.welcomeStripDismissed=true;
if(state.neuro)state.neuro.welcomeDone=true;
tactileTick('tap');
saveState(false);
renderWorkspace();
}
function runV21WelcomeIntent(intent){
state.welcomeStripDismissed=true;
state.firstWinDone=true;
if(state.neuro)state.neuro.welcomeDone=true;
tactileTick('milestone');
saveState(false);
if(intent==='priority'){openPriorityNowOverlay(false);return;}
if(intent==='money'){state.moneySub='cashflow';navigateTo('money');return;}
if(intent==='sound'){state.audioSub='radio';navigateTo('audio');return;}
if(intent==='personalise'){openStartupAssistantModal(1,false);return;}
renderWorkspace();
}
function renderV21MomentumPillHtml(){
try{
const mo=state.apexMomentum;
if(!mo)return '';
const td=todayISO();
const doneToday=(mo.lastDate===td)?(Number(mo.completedToday)||0):0;
const streak=Number(mo.streakDays)||0;
if(doneToday<=0&&streak<=1)return '';
const parts=[];
if(streak>1)parts.push(`🔥 ${streak}d`);
if(doneToday>0)parts.push(`✓ ${doneToday} win${doneToday===1?'':'s'}`);
if(!parts.length)return '';
return `<span class="v21-streak-pill" title="Your calm daily momentum">${esc(parts.join(' · '))}</span>`;
}catch(_){return '';}
}
function renderV21FirstRunIntentStripHtml(forLite=false){
try{
if(state.welcomeStripDismissed||state.firstWinDone)return '';
const hasAnyData=(state.events||[]).length>0||(state.cashflow?.items||[]).length>0||(typeof countAllWmNetworkThoughts==='function'&&countAllWmNetworkThoughts()>0)||(state.notes||[]).length>0;
if(hasAnyData){state.welcomeStripDismissed=true;state.firstWinDone=true;return '';}
return `<div class="v21-welcome-strip" role="region" aria-label="Choose Your MORNDEL Focus">`
+`<div class="v21-welcome-head"><div><div class="v21-welcome-title">✨ How would you like to use MORNDEL?</div><div class="v21-welcome-sub">No sign-up · Free forever · Stays private on your device · Change anytime in ⚙️ Settings.</div></div><button type="button" class="btn btn-icon btn-ghost" data-action="d992" aria-label="Dismiss welcome">✕</button></div>`
+`<div class="v23-purpose-grid">`
+`<button type="button" class="v23-purpose-card" data-action="d999" data-a0="calm"><div class="v23-purpose-head"><span class="v23-purpose-title">🫧 Calm Mind &amp; Focus</span><span class="badge b-accent">Gentle</span></div><div class="v23-purpose-quote">“The calm life organizer that never nags or sells your data.”</div><div class="v23-purpose-tags">Simple Today · Focus Screen · Lighten Day · Easy Mode</div></button>`
+`<button type="button" class="v23-purpose-card" data-action="d999" data-a0="household"><div class="v23-purpose-head"><span class="v23-purpose-title">💷 Household Money</span><span class="badge b-green">Worldwide</span></div><div class="v23-purpose-quote">“Clear daily money without handing your bank history to ad networks.”</div><div class="v23-purpose-tags">Daily Spend · 90-Day Outlook · Group Savings (Pardner)</div></button>`
+`<button type="button" class="v23-purpose-card" data-action="d999" data-a0="detox"><div class="v23-purpose-head"><span class="v23-purpose-title">🌿 Private Detox</span><span class="badge b-indigo">Free · 6-in-1</span></div><div class="v23-purpose-quote">“One private app that replaces 6 subscriptions.”</div><div class="v23-purpose-tags">Works Offline · Live Radio · Relax Room</div></button>`
+`</div></div>`;
}catch(_){return '';}
}


// =========================================================================
// MORNDEL v22.0.0 ENGINE — 90-Day Cash-Trough Radar, Midday Overload Triage,
// Procedural Focus Soundscapes, 20-Step Undo History, Hub Customiser & Diagnostics
// =========================================================================
const _mdUndoStack=[];
let _mdUndoSuppress=false;
let _mdUndoLastSig='';

function _snapshotV22Core(){
try{
return JSON.stringify({
events:state.events||[],
cfItems:state.cashflow?.items||[],
openingSavings:state.cashflow?.openingSavings||0,
notes:state.notes||[],
wmTree:state.wmTree||{},
alarms:state.alarms||[],
debts:state.debts||[]
});
}catch(_){return '';}
}
function _commitV22UndoPointNow(){
if(_mdUndoSuppress||_atRestLockedPending)return;
const snap=_snapshotV22Core();
if(!snap||snap===_mdUndoLastSig)return;
_mdUndoLastSig=snap;
_mdUndoLastCapTs=Date.now();
_mdPerfStats.undoSaved++;
_mdUndoStack.push({ts:_mdUndoLastCapTs,snap});
if(_mdUndoStack.length>21)_mdUndoStack.shift();
}
function _captureV22UndoPoint(){
if(_mdUndoSuppress||_atRestLockedPending)return;
const now=Date.now();
if(!_mdUndoLastCapTs||(now-_mdUndoLastCapTs)>=380){
if(_mdUndoTimer){clearTimeout(_mdUndoTimer);_mdUndoTimer=null;}
_commitV22UndoPointNow();
return;
}
_mdPerfStats.undoCoalesced++;
if(!_mdUndoTimer){
_mdUndoTimer=setTimeout(()=>{_mdUndoTimer=null;_commitV22UndoPointNow();},240);
}
}
function undoV22LastAction(){
if(_mdUndoTimer){clearTimeout(_mdUndoTimer);_mdUndoTimer=null;_commitV22UndoPointNow();}
if(_mdUndoStack.length<=1){showToast('Nothing further to undo');return;}
_mdUndoStack.pop();
const prev=_mdUndoStack[_mdUndoStack.length-1];
if(!prev||!prev.snap)return;
try{
const d=JSON.parse(prev.snap);
_mdUndoSuppress=true;
state.events=Array.isArray(d.events)?d.events:[];
if(state.cashflow){
state.cashflow.items=Array.isArray(d.cfItems)?d.cfItems:[];
if(Number.isFinite(Number(d.openingSavings)))state.cashflow.openingSavings=Number(d.openingSavings);
}
state.notes=Array.isArray(d.notes)?d.notes:[];
if(d.wmTree&&typeof d.wmTree==='object')state.wmTree=d.wmTree;
state.alarms=Array.isArray(d.alarms)?d.alarms:[];
state.debts=Array.isArray(d.debts)?d.debts:[];
_mdUndoLastSig=prev.snap;
saveState();
_mdUndoSuppress=false;
tactileTick('done');
renderAll();
showToast(`↩ Undid last change (${Math.max(0,_mdUndoStack.length-1)} left in stack)`);
}catch(err){
_mdUndoSuppress=false;
_logV22Fault('undo',err?.message||err);
}
}

function toggleV22HubVisibility(hubId){
if(!['orbit','studio','reset','games','money'].includes(hubId))return;
if(!Array.isArray(state.hiddenHubs))state.hiddenHubs=[];
const idx=state.hiddenHubs.indexOf(hubId);
if(idx>=0)state.hiddenHubs.splice(idx,1);
else state.hiddenHubs.push(hubId);
tactileTick('tap');
const _isOff=state.hiddenHubs.includes(hubId);
if(getActiveCalmHub()===hubId&&_isOff)navigateTo('today',{sub:'desk'});
saveState();
renderAll();
const _hubLbl={orbit:'🧭 Focus',studio:'🎨 Studio',reset:'🌿 Reset',games:'🎮 Games',money:'💷 Money'}[hubId]||hubId;
showToast(_isOff?`${_hubLbl} toggled Off`:`${_hubLbl} toggled On`);
if(document.getElementById('modalBackdrop')?.classList.contains('open'))openYouSanctuaryModal({inPlace:true});
}

function computeCashTrough90d(){
const scope=state.cashflow?.viewScope||'all';
const items=(state.cashflow?.items||[]).filter(it=>it&&(scope==='all'||it.scope===scope));
const startBal=Number(state.cashflow?.openingSavings)||0;
const today=todayISO();
const pts=[];
let bal=startBal;
let minBal=startBal,minDay=0,minIso=today;
let maxBal=startBal;
const DAY_MS=86400000;
const startDayNum=Math.floor(Date.parse(today+'T00:00:00Z')/DAY_MS);

for(let d=0;d<=90;d++){
const iso=offsetISO(d);
const curDayNum=startDayNum+d;
const curDate=new Date(curDayNum*DAY_MS);
const dom=curDate.getUTCDate();
if(d>0){
for(const it of items){
const amt=flowAmountGbp(it);
if(!amt)continue;
const sign=it.kind==='income'?1:-1;
const f=it.freq||'monthly';
let hits=false;
if(f==='one_off'){
if(it.dueDate===iso)hits=true;
}else if(f==='daily'){
hits=true;
}else if(f==='weekly'){
const baseNum=it.dueDate?Math.floor(Date.parse(it.dueDate+'T00:00:00Z')/DAY_MS):startDayNum;
if(((curDayNum-baseNum)%7+7)%7===0)hits=true;
}else if(f==='4weekly'){
const baseNum=it.dueDate?Math.floor(Date.parse(it.dueDate+'T00:00:00Z')/DAY_MS):startDayNum;
if(((curDayNum-baseNum)%28+28)%28===0)hits=true;
}else if(f==='monthly'){
const targetDom=it.dueDate?Math.min(28,Math.max(1,Number(it.dueDate.slice(8,10))||1)):1;
if(dom===targetDom)hits=true;
}else if(f==='quarterly'){
const targetDom=it.dueDate?Math.min(28,Math.max(1,Number(it.dueDate.slice(8,10))||1)):1;
const mDiff=(curDate.getUTCMonth()-(it.dueDate?(Number(it.dueDate.slice(5,7))-1):0)+12)%3;
if(dom===targetDom&&mDiff===0)hits=true;
}else if(f==='yearly'){
if(it.dueDate&&it.dueDate.slice(5)===iso.slice(5))hits=true;
}
if(hits)bal+=sign*amt;
}
}
pts.push({d,iso,bal});
if(bal<minBal){minBal=bal;minDay=d;minIso=iso;}
if(bal>maxBal)maxBal=bal;
}
const endBal=pts.length?pts[pts.length-1].bal:startBal;
return{pts,startBal,minBal,minDay,minIso,maxBal,endBal,hasDip:minBal<0,itemCount:items.length};
}

function renderV22CashTrough90dHtml(disp,forLite=false){
try{
const tr=computeCashTrough90d();
if(!tr.itemCount&&tr.startBal<=0)return '';
const cf=computeCashflowMetrics();
const isDip=tr.minBal<0;
const isWarn=!isDip&&cf.burnRate>0&&tr.minBal<cf.burnRate;
const W=460,H=76,pad=6;
const span=Math.max(1,tr.maxBal-tr.minBal);
const toX=d=>pad+(d/90)*(W-pad*2);
const toY=v=>H-pad-((v-tr.minBal)/span)*(H-pad*2);
const pathD=tr.pts.map((p,idx)=>`${idx?'L':'M'}${toX(p.d).toFixed(1)},${toY(p.bal).toFixed(1)}`).join(' ');
const minX=toX(tr.minDay).toFixed(1),minY=toY(tr.minBal).toFixed(1);
const zeroLine=(tr.minBal<0&&tr.maxBal>0)?`<line x1="${pad}" y1="${toY(0).toFixed(1)}" x2="${W-pad}" y2="${toY(0).toFixed(1)}" stroke="var(--rose)" stroke-width="1" stroke-dasharray="3 3" opacity="0.65"/>`:'';
const strokeCol=isDip?'var(--rose)':(isWarn?'var(--warm)':'var(--accent)');
const statusTxt=isDip
?`Heads-up: balance may dip below 0 around ${fmtShortDate(tr.minIso)}`
:(isWarn
?`Balance gets low on ${fmtShortDate(tr.minIso)} — under 1 month of bills`
:`Looking steady — your lowest balance stays positive on ${fmtShortDate(tr.minIso)}`);
return `<section class="v22-trough-card ${isDip?'is-dip':(isWarn?'is-warn':'')}" aria-label="90-Day Money Outlook">`
+`<div class="between"><div><div style="font-size:${forLite?'16px':'13.4px'};font-weight:880;color:var(--text)">📉 90-Day Money Outlook (${esc(disp||'GBP')})</div><div style="font-size:${forLite?'13.5px':'11.6px'};color:var(--text-soft)">${esc(statusTxt)}</div></div><span class="badge ${isDip?'b-rose':(isWarn?'b-warm':'b-green')}">${isDip?'Low Warning':(isWarn?'Gets Tight':'Looking Good')}</span></div>`
+`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${forLite?'88px':'74px'};display:block;overflow:visible" role="img" aria-label="90-day projected balance curve from ${money(tr.startBal,0)} to ${money(tr.endBal,0)}, lowest ${money(tr.minBal,0)} on ${fmtShortDate(tr.minIso)}">`
+zeroLine
+`<path d="${pathD}" fill="none" stroke="${strokeCol}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
+`<circle cx="${minX}" cy="${minY}" r="4.2" fill="${isDip?'var(--rose)':'var(--warm)'}" stroke="var(--elev)" stroke-width="1.6"/>`
+`</svg>`
+`<div class="v22-trough-stats">`
+`<div class="v22-trough-stat"><span class="v22-trough-lbl">Starting Balance</span><span class="v22-trough-val">${moneyHtml(tr.startBal,0)}</span></div>`
+`<div class="v22-trough-stat"><span class="v22-trough-lbl">Lowest Point (${fmtShortDate(tr.minIso)})</span><span class="v22-trough-val" style="color:${isDip?'var(--rose)':(isWarn?'var(--warm)':'var(--accent)')}">${moneyHtml(tr.minBal,0)}</span></div>`
+`<div class="v22-trough-stat"><span class="v22-trough-lbl">In 90 Days</span><span class="v22-trough-val" style="color:${tr.endBal>=tr.startBal?'var(--green)':'var(--text)'}">${moneyHtml(tr.endBal,0)}</span></div>`
+`</div></section>`;
}catch(err){_logV22Fault('trough90',err?.message||err);return '';}
}

function triageMiddayOverload(){
const td=todayISO(),tmr=offsetISO(1);
const open=(state.events||[]).filter(e=>e&&e.date===td&&!e.done).sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
if(open.length<=2){showToast('Your day is already calm and focused');return;}
const toMove=open.slice(2);
toMove.forEach(e=>{e.date=tmr;});
state.events.sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.time||'').localeCompare(b.time||''));
saveState();
tactileTick('milestone');
renderAll();
showToast(`🪄 Kept top 2 for today · Moved ${toMove.length} cleanly to tomorrow`,()=>{undoV22LastAction();});
}

function renderV22CrossModuleCueHtml(forLite=false){
try{
if(state.cockpitMode==='zen'&&state.lifeProfile!=='calm')return '';
const nowMs=getAuthoritativeNowMs();
const hr=new Date(nowMs).getHours();
const td=todayISO();
const openToday=(state.events||[]).filter(e=>e&&e.date===td&&!e.done);
const tr=computeCashTrough90d();
if(tr.itemCount>0&&tr.minBal<0&&tr.minDay<=30){
return `<div class="v22-cue-bar is-alert"><span>📉 <b>Money Heads-Up:</b> Balance may dip below 0 around ${esc(fmtShortDate(tr.minIso))} (${moneyHtml(tr.minBal,0)}).</span><button type="button" class="btn ${forLite?'':'btn-sm'} btn-rose" data-action="d991" data-a0="money">Check Money</button></div>`;
}
const triageThreshold=(state.lifeProfile==='calm')?3:4;
const triageWindow=(state.lifeProfile==='calm')?true:(hr>=13&&hr<20);
if(triageWindow&&openToday.length>=triageThreshold){
return `<div class="v22-cue-bar is-warm"><span>🪄 <b>Busy Day?</b> ${openToday.length} things left — keep your top 2 and move the rest to tomorrow?</span><button type="button" class="btn ${forLite?'':'btn-sm'} btn-warm" data-action="d997">Keep Top 2 → Tomorrow</button></div>`;
}
return '';
}catch(_){return '';}
}

// --- Procedural Offline Focus Soundscapes for Priority Now ---
const _v22FocusAudio={active:false,mode:'off',src:null,osc1:null,osc2:null,filt:null,gain:null};
function getV22FocusSoundBadge(){
const m=state.focusSound||'off';
if(m==='brown')return '🌊 Brown';
if(m==='rain')return '🌧️ Rain';
if(m==='drone')return '🌌 Drone';
return '🔇 Sound';
}
function stopV22FocusSound(silent=false){
try{
if(_v22FocusAudio.gain&&actx){
const now=actx.currentTime;
_v22FocusAudio.gain.gain.cancelScheduledValues(now);
_v22FocusAudio.gain.gain.setTargetAtTime(0.0001,now,0.08);
}
const s=_v22FocusAudio.src,o1=_v22FocusAudio.osc1,o2=_v22FocusAudio.osc2;
setTimeout(()=>{try{if(s)s.stop();if(o1)o1.stop();if(o2)o2.stop();}catch(_){}},220);
}catch(_){}
_v22FocusAudio.active=false;_v22FocusAudio.src=null;_v22FocusAudio.osc1=null;_v22FocusAudio.osc2=null;_v22FocusAudio.filt=null;_v22FocusAudio.gain=null;
if(!silent){state.focusSound='off';saveState(false);}
}
function startV22FocusSound(mode){
stopV22FocusSound(true);
state.focusSound=mode;
saveState(false);
if(mode==='off'){renderPriorityNowUi();return;}
try{
const ctx=ensureAudio();
if(!ctx){showToast('Tap screen once to unlock audio');return;}
if(ctx.state==='suspended')ctx.resume().catch(()=>{});
const gain=ctx.createGain();
gain.gain.setValueAtTime(0.0001,ctx.currentTime);
const targetVol=Math.max(0.04,Math.min(0.28,(_readAudioMasterVol()||0.7)*0.24));
gain.gain.exponentialRampToValueAtTime(targetVol,ctx.currentTime+0.42);
gain.connect(ctx.destination);
if(mode==='brown'||mode==='rain'){
const sr=ctx.sampleRate||48000,len=sr*3;
const buf=ctx.createBuffer(2,len,sr);
for(let ch=0;ch<2;ch++){
const out=buf.getChannelData(ch);
let last=0,b0=0,b1=0,b2=0;
for(let i=0;i<len;i++){
const w=Math.random()*2-1;
if(mode==='brown'){last=(last+(0.02*w))/1.02;out[i]=last*3.1;}
else{b0=0.997*b0+w*0.029;b1=0.985*b1+w*0.032;b2=0.950*b2+w*0.048;out[i]=(b0+b1+b2+w*0.018)*0.65;}
}
}
const src=ctx.createBufferSource();
src.buffer=buf;src.loop=true;
const filt=ctx.createBiquadFilter();
filt.type='lowpass';filt.frequency.value=(mode==='brown'?420:1450);
src.connect(filt);filt.connect(gain);src.start();
_v22FocusAudio.src=src;_v22FocusAudio.filt=filt;
}else if(mode==='drone'){
const o1=ctx.createOscillator(),o2=ctx.createOscillator(),filt=ctx.createBiquadFilter();
o1.type='sine';o1.frequency.value=144;
o2.type='triangle';o2.frequency.value=216;
filt.type='lowpass';filt.frequency.value=320;
o1.connect(filt);o2.connect(filt);filt.connect(gain);
o1.start();o2.start();
_v22FocusAudio.osc1=o1;_v22FocusAudio.osc2=o2;_v22FocusAudio.filt=filt;
}
_v22FocusAudio.gain=gain;_v22FocusAudio.active=true;_v22FocusAudio.mode=mode;
}catch(err){_logV22Fault('focusSound',err?.message||err);}
renderPriorityNowUi();
}
function cycleV22FocusSound(){
const order=['off','brown','rain','drone'];
const cur=state.focusSound||'off';
const next=order[(order.indexOf(cur)+1)%order.length];
tactileTick('tap');
startV22FocusSound(next);
showToast(next==='off'?'🔇 Focus Soundscape OFF':`🎧 Focus Soundscape: ${getV22FocusSoundBadge()}`);
}

function openV22DiagnosticsModal(){
const entries=_faultLog.slice().reverse();
const undoCnt=Math.max(0,_mdUndoStack.length-1);
const html=
`<div class="between mb-10"><div><div class="card-title">✨ App Status</div><div class="card-sub">Everything runs privately on your device.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="v22-trough-stats mb-10">`
+`<div class="v22-trough-stat"><span class="v22-trough-lbl">App Status</span><span class="v22-trough-val" style="color:${entries.length?'var(--warm)':'var(--green)'}">${entries.length?'Attention':'Smooth'}</span></div>`
+`<div class="v22-trough-stat"><span class="v22-trough-lbl">Undo History</span><span class="v22-trough-val">${undoCnt} / 20</span></div>`
+`<div class="v22-trough-stat"><span class="v22-trough-lbl">Private Storage</span><span class="v22-trough-val">${isAtRestEncryptionEnabled()?'Locked':'On Device'}</span></div>`
+`</div>`
+`<div class="we-callout mb-10">${entries.length?'Recent notice recorded — tap Refresh Status to clear.':'✅ Everything is running smoothly on your device.'}</div>`
+`<div class="between"><button type="button" class="btn btn-sm btn-soft" data-action="d998">↻ Refresh Status</button><button type="button" class="btn btn-sm btn-primary" data-action="d39">Done</button></div>`;
openModal(html);
}


// =========================================================================
// MORNDEL v23.0.0 ENGINE — Purpose-Tailored Life Focus Profiles
// 1. Calm Mind (Overwhelmed / Neurodivergent Adults)
// 2. Household Money (Everyday UK & Diaspora Households)
// 3. Private Detox (Privacy-First Minimalists & Digital Detoxers)
// =========================================================================
const V23_LIFE_PROFILES={
calm:{
id:'calm',
icon:'🫧',
shortLabel:'Calm Mind',
title:'Calm Mind & Focus',
tagline:'The calm life organizer that never nags or sells your data.',
tools:'Simple Today · Focus Screen · Lighten Day · Easy Mode'
},
household:{
id:'household',
icon:'💷',
shortLabel:'Household Money',
title:'Household Money & Pardner',
tagline:'Clear daily money without handing your bank history to ad networks.',
tools:'Daily Spend · 90-Day Outlook · Pardner Circle'
},
detox:{
id:'detox',
icon:'🌿',
shortLabel:'Private Detox',
title:'Private Minimalist & Detox',
tagline:'One private app that replaces 6 subscriptions.',
tools:'Works Offline · Live Radio · Relax Room'
},
all:{
id:'all',
icon:'✨',
shortLabel:'Full Companion',
title:'All-in-One Companion',
tagline:'Balanced access to Today, Money, Sound, and Mind — 100% private.',
tools:'Today · Money · Sound · Mind'
}
};
function getV23LifeProfileMeta(id){
return V23_LIFE_PROFILES[id]||V23_LIFE_PROFILES.all;
}
function applyV23LifeProfile(profileId,opts={}){
const pid=['all','calm','household','detox'].includes(profileId)?profileId:'all';
const meta=getV23LifeProfileMeta(pid);
state.lifeProfile=pid;
state.welcomeStripDismissed=true;
state.firstWinDone=true;
if(state.neuro)state.neuro.welcomeDone=true;
if(!Array.isArray(state.hiddenHubs))state.hiddenHubs=[];
if(pid==='calm'){
state.cognitiveDensity='sanctuary';
state.cockpitMode='auto';
state.neuroBreathe=true;
state.hiddenHubs=state.hiddenHubs.filter(h=>h!=='reset'&&h!=='studio');
}else if(pid==='household'){
state.cognitiveDensity='everyday';
state.cockpitMode='auto';
state.hiddenHubs=state.hiddenHubs.filter(h=>h!=='money');
}else if(pid==='detox'){
state.cockpitMode='zen';
state.hiddenHubs=state.hiddenHubs.filter(h=>h!=='sound'&&h!=='reset'&&h!=='studio');
}else{
state.cockpitMode='auto';
state.hiddenHubs=[];
}
tactileTick('milestone');
applyPrefs();
saveState();
renderAll();
if(opts&&opts.fromModal&&document.getElementById('modalBackdrop')?.classList.contains('open')){
openYouSanctuaryModal({inPlace:true});
}
showToast(`${meta.icon} ${meta.title} — ${meta.tagline}`);
}
function openV23LifeFocusPickerModal(){
const cur=state.lifeProfile||'all';
const items=['calm','household','detox','all'].map(k=>V23_LIFE_PROFILES[k]);
const html=
`<div class="between mb-10"><div><div class="card-title">🎯 Choose Your Focus</div><div class="card-sub">Pick what matters most to you — switch anytime without losing anything.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<div class="stack mb-10" style="gap:8px">`
+items.map(p=>`<button type="button" class="v23-purpose-card ${cur===p.id?'active':''}" data-action="d999" data-a0="${p.id}" data-close-modal="1"><div class="v23-purpose-head"><span class="v23-purpose-title">${p.icon} ${esc(p.title)}</span>${cur===p.id?'<span class="badge b-green">Active</span>':''}</div><div class="v23-purpose-quote">“${esc(p.tagline)}”</div><div class="v23-purpose-tags">${esc(p.tools)}</div></button>`).join('')
+`</div>`
+`<div class="between"><span style="font-size:11.6px;color:var(--text-muted)">100% private on your device · Zero subscriptions</span><button type="button" class="btn btn-sm" data-action="d39">Done</button></div>`;
openModal(html);
}
function renderV23YouFocusSectionHtml(){
const cur=state.lifeProfile||'all';
const _sym0=(WE_CURRENCIES[state.displayCurrency||'GBP']?.symbol||'$')+'0';
const subItems=[['📅 Calendar',_sym0],['💷 Money',_sym0],['🎯 Focus',_sym0],['📝 Notes',_sym0],['📻 Radio',_sym0],['🌌 Relax',_sym0]];
return `<div class="v16-card green mb-10">`
+`<div class="between"><span style="font-size:11.8px;font-weight:850;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">Your Focus</span><span class="badge b-green">${getV23LifeProfileMeta(cur).icon} ${esc(getV23LifeProfileMeta(cur).shortLabel)}</span></div>`
+`<div class="v23-purpose-grid">`
+(['calm','household','detox']).map(k=>{
const p=V23_LIFE_PROFILES[k];
return `<button type="button" class="v23-purpose-card ${cur===k?'active':''}" data-action="d999" data-a0="${k}" data-a1="modal"><div class="v23-purpose-title">${p.icon} ${esc(p.shortLabel)}</div><div class="v23-purpose-quote">${esc(p.tagline)}</div></button>`;
}).join('')
+`</div>`
+`<div class="between" style="padding-top:4px"><span style="font-size:11.2px;color:var(--text-soft)"><b>All-in-One Free:</b> One private hub replacing 6 paid apps.</span>${cur!=='all'?`<button type="button" class="btn btn-sm btn-ghost" data-action="d999" data-a0="all" data-a1="modal">Reset to Full</button>`:''}</div>`
+`<div class="v23-sub-grid">${subItems.map(([n,v])=>`<div class="v23-sub-cell"><span>${n}</span><b>${v}/mo</b></div>`).join('')}</div>`
+`</div>`;
}
function renderV23ProfileStripHtml(forLite=false){
try{
const pid=state.lifeProfile||'all';
if(pid==='all')return '';
if(pid==='calm'){
return `<div class="v23-lens-strip" role="region" aria-label="Calm Mind Focus">`
+`<div class="v23-lens-copy"><span class="v23-lens-kicker">🫧 Calm Mind · Never Nags, Never Sells Your Data</span><span class="v23-lens-line">One clear priority at a time — zero guilt, gentle pacing, and instant Lite Mode.</span></div>`
+`<div class="v23-lens-acts"><button type="button" class="btn ${forLite?'':'btn-sm'} btn-primary" data-action="d887">🎯 Deep focus</button><button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d21">${forLite?'⚡ Full View':'🌿 Simple View'}</button></div>`
+`</div>`;
}
if(pid==='household'){
const cf=computeCashflowMetrics();
const tr=computeCashTrough90d();
const pc=getActiveCircle();
const safeTxt=state.privacyBlur?'Shielded':`${money(Math.max(0,cf.safeDaily||0),0)}/day`;
const troughTxt=state.privacyBlur?'Shielded':(tr.itemCount?`${money(tr.minBal,0)} (${fmtShortDate(tr.minIso)})`:'Add bills to radar');
const pardnerTxt=pc?`${pc.name} · ${fmtShortDate(pc.nextDrawDate)}`:'Set up circle';
return `<div class="v23-lens-strip" role="region" aria-label="Household Money Snapshot">`
+`<div class="v23-lens-copy"><span class="v23-lens-kicker">💷 Clear Daily Money · Zero Bank Logins · Zero Ad Networks</span><span class="v23-lens-line">Daily Spend: <b>${esc(safeTxt)}</b> · 90-Day Low: <b>${esc(troughTxt)}</b> · Pardner: <b>${esc(pardnerTxt)}</b></span></div>`
+`<div class="v23-lens-acts"><button type="button" class="btn ${forLite?'':'btn-sm'} btn-primary" data-action="d991" data-a0="money">📉 90-Day Outlook</button><button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d1001">🤝 Pardner</button></div>`
+`</div>`;
}
if(pid==='detox'){
const off=isAppOffline();
return `<div class="v23-lens-strip" role="region" aria-label="Private Minimalist Ownership">`
+`<div class="v23-lens-copy"><span class="v23-lens-kicker">🌿 No Sign-Up · Replaces 6 Paid Apps (Free Forever)</span><span class="v23-lens-line">Calendar · Money · Focus · Notes · Radio · Relax — ${off?'Offline Only ON':'Saved privately on your device'}.</span></div>`
+`<div class="v23-lens-acts"><button type="button" class="btn ${forLite?'':'btn-sm'} btn-primary" data-action="d33">🌌 Relax Room</button><button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d23">${off?'🔒 Offline ON':'🔒 Go Offline'}</button></div>`
+`</div>`;
}
return '';
}catch(_){return '';}
}


// =========================================================================
// MORNDEL v24.0.0 — OFFLINE AI MUSIC MAKER & CO-PRODUCER ENGINE
// 100% On-Device · Zero Subscriptions · Editable Multi-Track DAW Stems
// Pattern Banks A (Verse) · B (Chorus/Drop) · C (Breakdown) · D (Outro)
// OfflineAudioContext Stereo 16-bit WAV Bounce -> My Music + Download
// =========================================================================
let _v24AiPrompt='';
let _v24AiGenre='lofi';
let _v24AiEnergy='balanced';
let _v24AiOpen=true;
let _v24AiFsOpen=false;
let _v24AiBouncing=false;
let _v24AiLastSummary='';
let _v24AiSeed=1337;

const V24_AI_GENRES={
lofi:{
id:'lofi',icon:'🌧️',label:'Lo-Fi Chill',
prompt:'Rainy night lo-fi Rhodes chords 82 BPM',
bpm:82,swing:24,scale:'dorian',kit:'boombap',
chords:[0,3,5,2],bassVoice:'moog',chordVoice:'rhodes',leadVoice:'wurlitzer',padVoice:'strings',
kickPat:[2,0,0,0,0,0,0,1,0,0,2,0,0,0,0,0],
snarePat:[0,0,0,0,2,0,0,0,0,0,0,0,2,0,0,1],
hatPat:[1,0,1,0,1,0,1,1,1,0,1,0,1,0,1,0],
percPiece:'rim',percPat:[0,0,0,1,0,0,0,0,0,0,0,1,0,0,1,0]
},
drill:{
id:'drill',icon:'🔥',label:'UK Drill',
prompt:'Dark UK drill 142 BPM sliding 808 & piano',
bpm:142,swing:18,scale:'minor',kit:'drill808',
chords:[0,5,3,4],bassVoice:'reese',chordVoice:'grand',leadVoice:'arp_pluck',padVoice:'strings',
kickPat:[2,0,0,0,0,0,1,0,0,0,2,0,0,0,0,1],
snarePat:[0,0,0,0,0,0,0,0,2,0,0,0,0,0,2,0],
hatPat:[1,0,0,1,0,0,1,0,1,0,0,1,1,1,0,1],
percPiece:'clap',percPat:[0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1]
},
afrobeats:{
id:'afrobeats',icon:'🌍',label:'Afrobeats',
prompt:'Warm sunset Afrobeats groove 108 BPM log drum & Rhodes',
bpm:108,swing:22,scale:'pentatonic',kit:'afrobeats',
chords:[0,4,5,3],bassVoice:'fm_bass',chordVoice:'rhodes',leadVoice:'dx7',padVoice:'juno',
kickPat:[2,0,0,0,1,0,0,0,2,0,0,0,1,0,0,0],
snarePat:[0,0,0,2,0,0,1,0,0,0,1,0,2,0,0,0],
hatPat:[1,0,1,0,1,1,0,1,1,0,1,0,1,1,0,1],
percPiece:'tom',percPat:[0,0,0,0,0,0,2,0,0,1,0,0,0,0,2,0]
},
dnb:{
id:'dnb',icon:'🚀',label:'Liquid DnB',
prompt:'Uplifting liquid drum and bass 174 BPM lush Juno & Reese',
bpm:174,swing:6,scale:'minor',kit:'dnb',
chords:[0,5,2,6],bassVoice:'reese',chordVoice:'juno',leadVoice:'harp',padVoice:'strings',
kickPat:[2,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0],
snarePat:[0,0,0,0,2,0,0,0,0,0,0,0,2,0,0,1],
hatPat:[1,1,1,0,1,1,1,0,1,1,1,0,1,1,1,1],
percPiece:'oh',percPat:[0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0]
},
house:{
id:'house',icon:'⚡',label:'Deep House',
prompt:'Late-night deep house 124 BPM acid 303 & Juno stabs',
bpm:124,swing:14,scale:'dorian',kit:'tr909',
chords:[0,2,3,4],bassVoice:'acid303',chordVoice:'juno',leadVoice:'lead_mono',padVoice:'rhodes',
kickPat:[2,0,0,0,2,0,0,0,2,0,0,0,2,0,0,0],
snarePat:[0,0,0,0,2,0,0,0,0,0,0,0,2,0,0,0],
hatPat:[0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
percPiece:'clap',percPat:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,1]
},
dub:{
id:'dub',icon:'🇯🇲',label:'Dub Reggae',
prompt:'Roots dub reggae 76 BPM heavy sub bass & Hammond skank',
bpm:76,swing:20,scale:'minor',kit:'acoustic',
chords:[0,3,4,0],bassVoice:'moog',chordVoice:'hammond',leadVoice:'clav',padVoice:'rhodes',
kickPat:[0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0],
snarePat:[0,0,0,0,0,0,0,0,2,0,0,0,0,0,1,0],
hatPat:[1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0],
percPiece:'rim',percPat:[0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0]
},
synthwave:{
id:'synthwave',icon:'📼',label:'Synthwave',
prompt:'Neon midnight synthwave 112 BPM LinnDrum & Prophet brass',
bpm:112,swing:4,scale:'minor',kit:'linndrum',
chords:[0,5,2,6],bassVoice:'moog',chordVoice:'prophet',leadVoice:'supersaw',padVoice:'juno',
kickPat:[2,0,0,0,0,0,0,0,2,0,1,0,0,0,0,0],
snarePat:[0,0,0,0,2,0,0,0,0,0,0,0,2,0,0,0],
hatPat:[1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0],
percPiece:'tom',percPat:[0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,1]
},
sleep:{
id:'sleep',icon:'🌙',label:'432Hz Calm',
prompt:'432Hz deep calm sleep sanctuary 64 BPM harp & singing bowl',
bpm:64,swing:0,scale:'sleep432',kit:'acoustic',
chords:[0,2,4,3],bassVoice:'bowl',chordVoice:'strings',leadVoice:'harp',padVoice:'bowl',
kickPat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
snarePat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
hatPat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
percPiece:'rim',percPat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
},
amapiano:{
id:'amapiano',icon:'🪘',label:'Amapiano',
prompt:'Deep Johannesburg Amapiano 113 BPM log drum & warm Rhodes',
bpm:113,swing:24,scale:'dorian',kit:'afrobeats',
chords:[0,3,5,4],bassVoice:'fm_bass',chordVoice:'rhodes',leadVoice:'dx7',padVoice:'strings',
kickPat:[2,0,0,0,2,0,0,0,2,0,0,0,2,0,0,0],
snarePat:[0,0,0,1,0,0,1,0,0,0,0,1,0,0,1,0],
hatPat:[1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1],
percPiece:'tom',percPat:[0,0,0,0,0,0,2,0,0,2,0,0,0,0,2,1]
},
ukg:{
id:'ukg',icon:'🇬🇧',label:'UK Garage',
prompt:'Classic London 2-step UK Garage 132 BPM shuffled hats & organ bass',
bpm:132,swing:32,scale:'minor',kit:'tr909',
chords:[0,5,3,2],bassVoice:'fm_bass',chordVoice:'hammond',leadVoice:'rhodes',padVoice:'juno',
kickPat:[2,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0],
snarePat:[0,0,0,0,2,0,0,0,0,0,0,0,2,0,0,0],
hatPat:[0,0,1,0,0,1,1,0,0,0,1,0,0,1,1,0],
percPiece:'rim',percPat:[0,0,0,1,0,0,0,1,0,1,0,0,0,0,1,0]
},
neosoul:{
id:'neosoul',icon:'🎷',label:'Neo-Soul',
prompt:'Velvet neo-soul 86 BPM Rhodes 9th chords & pocket groove',
bpm:86,swing:28,scale:'dorian',kit:'boombap',
chords:[0,2,4,3],bassVoice:'moog',chordVoice:'rhodes',leadVoice:'wurlitzer',padVoice:'strings',
kickPat:[2,0,0,1,0,0,0,0,0,1,2,0,0,0,0,0],
snarePat:[0,0,0,0,2,0,0,0,0,0,0,0,2,0,0,0],
hatPat:[1,0,1,1,1,0,1,0,1,0,1,1,1,0,1,0],
percPiece:'rim',percPat:[0,0,0,0,0,0,1,0,0,0,0,0,0,1,0,0]
},
cinematic:{
id:'cinematic',icon:'🎬',label:'Cinematic',
prompt:'Widescreen orchestral cinema score 96 BPM strings & grand piano',
bpm:96,swing:4,scale:'minor',kit:'acoustic',
chords:[0,5,3,4],bassVoice:'moog',chordVoice:'strings',leadVoice:'grand',padVoice:'harp',
kickPat:[2,0,0,0,0,0,0,0,2,0,0,0,0,0,1,0],
snarePat:[0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0],
hatPat:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
percPiece:'tom',percPat:[0,0,0,0,0,0,0,1,0,0,0,0,0,0,2,0]
},
techno:{
id:'techno',icon:'🎛️',label:'Melodic Techno',
prompt:'Berlin melodic techno 128 BPM hypnotic 303 & Juno arpeggio',
bpm:128,swing:6,scale:'minor',kit:'tr909',
chords:[0,5,6,4],bassVoice:'acid303',chordVoice:'juno',leadVoice:'arp_pluck',padVoice:'strings',
kickPat:[2,0,0,0,2,0,0,0,2,0,0,0,2,0,0,0],
snarePat:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
hatPat:[0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
percPiece:'oh',percPat:[0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,1]
},
trap:{
id:'trap',icon:'💎',label:'Modern Trap',
prompt:'Studio trap 140 BPM deep 808 glides & dark harp melody',
bpm:140,swing:12,scale:'minor',kit:'drill808',
chords:[0,5,4,3],bassVoice:'reese',chordVoice:'grand',leadVoice:'harp',padVoice:'strings',
kickPat:[2,0,0,0,0,0,0,1,0,0,2,0,0,0,0,0],
snarePat:[0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0],
hatPat:[1,1,1,0,1,1,1,1,1,1,1,0,1,1,1,1],
percPiece:'clap',percPat:[0,0,0,0,0,0,0,0,2,0,0,0,0,0,1,0]
}
};
let _v30MasterOpen=false;
const _v30Master={
sr:48000,bits:24,profile:'audiophile',arrMode:'radio',chordColor:'jazzy7',humanize:'human',
warmth:0.28,width:1.18,subMono:true,lastMeter:''
};
const _v30MasterProfiles={
audiophile:{label:'Balanced Studio',targetLufs:-14,ceilingDb:-1.0,drive:1.08,compThr:-14,compRat:2.6},
club:{label:'Club Punch',targetLufs:-9,ceilingDb:-0.5,drive:1.28,compThr:-9,compRat:4.8},
broadcast:{label:'Radio Clear',targetLufs:-16,ceilingDb:-1.0,drive:1.03,compThr:-16,compRat:2.2},
warm_analog:{label:'Warm Tape',targetLufs:-12,ceilingDb:-0.8,drive:1.22,compThr:-12,compRat:3.4}
};
const _v30AiSnapshots={A:null,B:null};
function toggleV30MasterConsole(){_v30MasterOpen=!_v30MasterOpen;tactileTick('tap');renderActiveStudioView();}
function _v30SetMasterOpt(key,val){
if(key==='sr')_v30Master.sr=Number(val)||48000;
else if(key==='bits')_v30Master.bits=Number(val)||24;
else if(key==='profile')_v30Master.profile=String(val||'audiophile');
else if(key==='arrMode')_v30Master.arrMode=String(val||'radio');
else if(key==='chordColor')_v30Master.chordColor=String(val||'jazzy7');
else if(key==='humanize')_v30Master.humanize=String(val||'human');
else if(key==='subMono')_v30Master.subMono=!_v30Master.subMono;
tactileTick('tap');renderActiveStudioView();
}
function _v30SetMasterSlider(key,val){
const n=Number(val);if(!Number.isFinite(n))return;
if(key==='warmth')_v30Master.warmth=Math.max(0,Math.min(1,n));
else if(key==='width')_v30Master.width=Math.max(0.7,Math.min(1.6,n));
const el=document.getElementById('v30Lbl_'+key);
if(el)el.textContent=Math.round(_v30Master[key]*100)+'%';
}
function applyV30MasterToLiveBus(){
const prof=_v30MasterProfiles[_v30Master.profile]||_v30MasterProfiles.audiophile;
state.audio.stereoWidth=Math.round(_v30Master.width*100);
state.audio.limiter=true;
state.audio.presenceDb=_v30Master.profile==='club'?2.5:(_v30Master.profile==='warm_analog'?1.0:1.5);
state.audio.subGain=_v30Master.profile==='club'?3.0:(_v30Master.profile==='warm_analog'?2.0:0.5);
if(typeof ensureAudio==='function')try{ensureAudio();}catch(e){}
if(typeof softClipper!=='undefined'&&softClipper&&typeof makeSoftClipCurve==='function'){try{softClipper.curve=makeSoftClipCurve(1.0+Math.max(0,Math.min(1,_v30Master.warmth||0))*0.85);}catch(_){}}
if(typeof syncAudioDspChain==='function')try{syncAudioDspChain();}catch(e){}
tactileTick('milestone');saveState();
showToast(`🎛️ Live Mastering Bus synced: ${prof.label} · Width ${state.audio.stereoWidth}%`);
}
function saveV30AiSnapshot(slot){
const seq=getSeqState();
_v30AiSnapshots[slot]={
bpm:seq.bpm,swing:seq.swing,length:seq.length,scaleId:state.audio.scaleId,drumKitId:state.audio.drumKitId,
banks:JSON.parse(JSON.stringify(seq.banks||{})),tracks:JSON.parse(JSON.stringify(seq.tracks||[])),
summary:_v24AiLastSummary||`${seq.bpm} BPM`
};
tactileTick('done');renderActiveStudioView();showToast(`💾 Saved Studio Snapshot ${slot}`);
}
function loadV30AiSnapshot(slot){
const snap=_v30AiSnapshots[slot];
if(!snap){showToast(`Snapshot ${slot} is empty — save one first`);return;}
const seq=getSeqState();
seq.bpm=snap.bpm;seq.swing=snap.swing;seq.length=snap.length;
state.audio.seqBpm=snap.bpm;state.audio.scaleId=snap.scaleId;state.audio.drumKitId=snap.drumKitId;
seq.banks=JSON.parse(JSON.stringify(snap.banks||{}));
seq.tracks=JSON.parse(JSON.stringify(snap.tracks||[]));
_v24AiLastSummary=snap.summary;
tactileTick('milestone');saveState();if(seqPlaying)restartSeqTimerIfPlaying();renderActiveStudioView();
showToast(`⇄ Recalled Studio Snapshot ${slot}`);
}

function _v24Rand(){
_v24AiSeed=(Math.imul(_v24AiSeed,1664525)+1013904223)>>>0;
return _v24AiSeed/4294967296;
}
function _v24HashPrompt(txt){
let h=2166136261;
const s=String(txt||'morndel')+'|'+Date.now();
for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
return(h>>>0)||4242;
}
function _v24ParsePrompt(rawTxt,fallbackGenre){
const txt=String(rawTxt||'').trim().toLowerCase();
let gId=fallbackGenre||'lofi';
if(/\b(amapiano|log drum|johannesburg|piano house)\b/.test(txt))gId='amapiano';
else if(/\b(ukg|2-step|two-step|garage|london garage)\b/.test(txt))gId='ukg';
else if(/\b(neo-soul|neosoul|soul|r&b|rnb|velvet|dilla)\b/.test(txt))gId='neosoul';
else if(/\b(cinematic|orchestra|film|score|hans|epic|strings)\b/.test(txt))gId='cinematic';
else if(/\b(techno|berlin|hypnotic|melodic techno|minimal)\b/.test(txt))gId='techno';
else if(/\b(trap|atlanta|hi-hat roll)\b/.test(txt))gId='trap';
else if(/\b(drill|grime|808|sliding)\b/.test(txt))gId='drill';
else if(/\b(afro|dancehall|lagos)\b/.test(txt))gId='afrobeats';
else if(/\b(dnb|drum\s*&?\s*bass|jungle|liquid|17[0-9])\b/.test(txt))gId='dnb';
else if(/\b(house|club|acid|303|909)\b/.test(txt))gId='house';
else if(/\b(dub|reggae|roots|lovers|skank|jamaica|ska)\b/.test(txt))gId='dub';
else if(/\b(synthwave|retro|80s|neon|vapor|cyber|outrun)\b/.test(txt))gId='synthwave';
else if(/\b(sleep|432|528|ambient|meditat|calm|zen|heal|relax|spa|bowl|lullaby)\b/.test(txt))gId='sleep';
else if(/\b(lofi|lo-fi|chill|study|rain|jazz|boom|bap|coffee)\b/.test(txt))gId='lofi';

const base=V24_AI_GENRES[gId]||V24_AI_GENRES.lofi;
let bpm=base.bpm;
const bpmM=txt.match(/\b([4-9]\d|1\d\d|200)\s*bpm\b/);
if(bpmM)bpm=Math.max(44,Math.min(200,Number(bpmM[1])||base.bpm));
else if(/\b(slow|deep|sleep|ambient|lazy)\b/.test(txt))bpm=Math.max(54,Math.round(base.bpm*0.86));
else if(/\b(fast|hype|upbeat|rave|high energy|intense)\b/.test(txt))bpm=Math.min(190,Math.round(base.bpm*1.12));

let scale=base.scale;
if(/\b(528|solfeggio)\b/.test(txt))scale='solfeggio';
else if(/\b(432)\b/.test(txt))scale='sleep432';
else if(/\b(japan|kyoto|tokyo|koto|hirajoshi)\b/.test(txt))scale='hirajoshi';
else if(/\b(blues|soul|funk)\b/.test(txt))scale='blues';
else if(/\b(jazz|dorian)\b/.test(txt))scale='dorian';
else if(/\b(happy|bright|major|uplift|sun)\b/.test(txt))scale='major';
else if(/\b(dark|sad|moody|minor|haunt)\b/.test(txt))scale='minor';
else if(/\b(pentatonic)\b/.test(txt))scale='pentatonic';

let energy=_v24AiEnergy||'balanced';
if(/\b(soft|chill|calm|gentle|minimal|sleep)\b/.test(txt))energy='chill';
else if(/\b(heavy|hard|intense|drop|club|rave|energetic)\b/.test(txt))energy='high';

let chordVoice=base.chordVoice,leadVoice=base.leadVoice,bassVoice=base.bassVoice;
if(/\b(piano|grand)\b/.test(txt))chordVoice='grand';
if(/\b(rhodes)\b/.test(txt))chordVoice='rhodes';
if(/\b(harp)\b/.test(txt))leadVoice='harp';
if(/\b(strings|orchestra|cinema)\b/.test(txt))chordVoice='strings';
if(/\b(organ|hammond)\b/.test(txt))chordVoice='hammond';
if(/\b(acid|303)\b/.test(txt))bassVoice='acid303';
if(/\b(reese)\b/.test(txt))bassVoice='reese';
if(/\b(bell|dx7)\b/.test(txt))leadVoice='dx7';
if(/\b(bowl)\b/.test(txt))leadVoice='bowl';
if(/\b(supersaw|trance|edm)\b/.test(txt))leadVoice='supersaw';

return{gId,base,bpm,swing:base.swing,scale,kit:base.kit,energy,chordVoice,leadVoice,bassVoice};
}

function _v24BuildSectionTracks(spec,section='A'){
const b=spec.base;
const prog=b.chords.slice();
if(section==='B'&&_v24Rand()>0.35){const tmp=prog[1];prog[1]=prog[2];prog[2]=tmp;}
if(section==='C'){prog[0]=prog[2];prog[2]=prog[0];}
const dense=spec.energy==='high'?1.25:(spec.energy==='chill'?0.65:1.0);
const isQuietDrum=(spec.gId==='sleep')||(section==='C'&&spec.gId!=='dnb');
const make32=(pat16,mutateRate=0.08)=>{
const out=[];
for(let i=0;i<32;i++){
let v=pat16[i%16]||0;
if(isQuietDrum)v=0;
else{
if(section==='B'&&i%16===15&&_v24Rand()<0.55)v=Math.max(v,1);
if(section==='D'&&i>=24&&_v24Rand()<0.4)v=0;
if(mutateRate>0&&v===0&&_v24Rand()<mutateRate*dense)v=1;
}
out.push(v);
}
return out;
};
const kickSteps=make32(b.kickPat,section==='B'?0.06:0.02);
const snareSteps=make32(b.snarePat,section==='B'?0.05:0.01);
const hatSteps=make32(b.hatPat,section==='B'?0.16:0.05);
const percSteps=make32(b.percPat,section==='B'?0.08:0.02);
if(section==='C'&&spec.gId!=='sleep'){for(let i=0;i<32;i++){kickSteps[i]=0;if(i%8!==0)hatSteps[i]=0;}}

// Root-locked bassline following chord progression (4 chords x 8 steps = 32 steps)
const bassSteps=Array(32).fill(-1);
for(let i=0;i<32;i++){
const chordRoot=prog[Math.floor(i/8)%prog.length];
const inBar=i%8;
if(spec.gId==='sleep'){
if(inBar===0)bassSteps[i]=chordRoot;
}else if(section==='C'){
if(inBar===0)bassSteps[i]=chordRoot;
}else{
if(inBar===0)bassSteps[i]=chordRoot;
else if(inBar===3&&(spec.gId==='afrobeats'||spec.gId==='house'||spec.gId==='drill'||_v24Rand()<0.45*dense))bassSteps[i]=(chordRoot+4)%8;
else if(inBar===6&&_v24Rand()<0.55*dense)bassSteps[i]=(chordRoot+(_v24Rand()<0.5?2:5))%8;
else if(inBar===7&&section==='B'&&_v24Rand()<0.4)bassSteps[i]=(chordRoot+7)%8;
}
}

// Polyphonic harmonic chords (chord: true -> triad in triggerSeqStepAt)
const chordSteps=Array(32).fill(-1);
for(let i=0;i<32;i++){
const chordRoot=prog[Math.floor(i/8)%prog.length];
const inBar=i%8;
if(spec.gId==='dub'){
if(inBar===2||inBar===6)chordSteps[i]=chordRoot;
}else if(spec.gId==='house'){
if(inBar===0||inBar===3||inBar===6)chordSteps[i]=chordRoot;
}else if(spec.gId==='sleep'){
if(inBar===0)chordSteps[i]=chordRoot;
}else{
if(inBar===0)chordSteps[i]=chordRoot;
else if(inBar===4&&(section==='B'||_v24Rand()<0.45*dense))chordSteps[i]=chordRoot;
}
}

// Motif-driven lead melody (calls & responds across 2 bars, harmonized to chord root)
const leadSteps=Array(32).fill(-1);
const motifOffsets=[0,2,4,2,5,4,2,0];
for(let i=0;i<32;i++){
const chordRoot=prog[Math.floor(i/8)%prog.length];
const inBar=i%8;
const activeProb=(section==='B'?0.58:(section==='C'?0.42:(section==='D'?0.32:0.46)))*dense;
if(spec.gId==='sleep'){
if(inBar===2||inBar===5)leadSteps[i]=(chordRoot+motifOffsets[inBar])%8;
}else if(inBar===0||inBar===2||inBar===4||inBar===6||(section==='B'&&inBar%2===1)){
if(_v24Rand()<activeProb){
const deg=(chordRoot+motifOffsets[(i+Math.floor(_v24Rand()*2))%motifOffsets.length])%8;
leadSteps[i]=deg;
}
}
}

return[
{id:'tr_ai_kick',name:`AI Kick (${b.kit.toUpperCase()})`,kind:'drum',kit:b.kit,piece:'kick',vol:0.92,mute:false,solo:false,steps:kickSteps},
{id:'tr_ai_snare',name:`AI ${spec.gId==='afrobeats'?'Rim/Snare':'Snare'}`,kind:'drum',kit:b.kit,piece:spec.gId==='afrobeats'?'rim':'snare',vol:0.80,mute:false,solo:false,steps:snareSteps},
{id:'tr_ai_hat',name:'AI Hi-Hats',kind:'drum',kit:b.kit,piece:'ch',vol:0.54,mute:false,solo:false,steps:hatSteps},
{id:'tr_ai_perc',name:'AI Accent Perc',kind:'drum',kit:b.kit,piece:b.percPiece||'clap',vol:0.62,mute:false,solo:false,steps:percSteps},
{id:'tr_ai_bass',name:`AI Bass (${SYNTH_VOICES[spec.bassVoice]?.name||spec.bassVoice})`,kind:'synth',voice:spec.bassVoice,oct:0,chord:false,vol:0.74,mute:false,solo:false,steps:bassSteps},
{id:'tr_ai_chords',name:`AI Chords (${SYNTH_VOICES[spec.chordVoice]?.name||spec.chordVoice})`,kind:'synth',voice:spec.chordVoice,oct:0,chord:true,vol:0.66,mute:false,solo:false,steps:chordSteps},
{id:'tr_ai_lead',name:`AI Melody (${SYNTH_VOICES[spec.leadVoice]?.name||spec.leadVoice})`,kind:'synth',voice:spec.leadVoice,oct:1,chord:false,vol:0.56,mute:false,solo:false,steps:leadSteps}
];
}

function composeAiSongToStudio(opts={}){
const inp=document.getElementById('v24AiPromptInp')||document.getElementById('v24AiPromptInpFs');
const rawPrompt=(typeof opts.prompt==='string')?opts.prompt:(inp?inp.value:_v24AiPrompt);
_v24AiPrompt=String(rawPrompt||'').trim();
if(opts.genre&&V24_AI_GENRES[opts.genre])_v24AiGenre=opts.genre;
if(opts.energy&&['chill','balanced','high'].includes(opts.energy))_v24AiEnergy=opts.energy;

const spec=_v24ParsePrompt(_v24AiPrompt||V24_AI_GENRES[_v24AiGenre]?.prompt||'',_v24AiGenre);
_v24AiGenre=spec.gId;
_v24AiEnergy=spec.energy;
_v24AiSeed=_v24HashPrompt((_v24AiPrompt||spec.gId)+(opts.variation?('|var|'+Date.now()):''));

const seq=getSeqState();
seq.bpm=spec.bpm;
seq.swing=spec.swing;
seq.length=32;
state.audio.seqBpm=spec.bpm;
state.audio.scaleId=spec.scale;
state.audio.drumKitId=spec.kit;
state.audio.voiceId=spec.chordVoice;

// Compose 4 interlocked song sections across Pattern Banks A, B, C, D
const bankA=_v24BuildSectionTracks(spec,'A');
const bankB=_v24BuildSectionTracks(spec,'B');
const bankC=_v24BuildSectionTracks(spec,'C');
const bankD=_v24BuildSectionTracks(spec,'D');
seq.banks={A:bankA,B:bankB,C:bankC,D:bankD};
seq.bank='A';
seq.tracks=JSON.parse(JSON.stringify(bankA));
seq.selectedTrackId='tr_ai_lead';

const scName=SCALES[spec.scale]?.name||spec.scale;
_v24AiLastSummary=`${spec.base.icon} ${spec.base.label} · ${spec.bpm} BPM · ${scName} · 4 Sections (A–D)`;

tactileTick('milestone');
saveState();
if(!seqPlaying&&opts.autoPlay!==false)toggleSeq();
else if(seqPlaying)restartSeqTimerIfPlaying();
renderActiveStudioView();
showToast(`✨ AI Composed: ${spec.base.label} (${spec.bpm} BPM, ${scName}) — Banks A–D ready`);
}

function regenV24AiStem(stemKind){
const seq=getSeqState();
const spec=_v24ParsePrompt(_v24AiPrompt||V24_AI_GENRES[_v24AiGenre]?.prompt||'',_v24AiGenre);
_v24AiSeed=_v24HashPrompt(stemKind+'|'+Math.random());
const fresh=_v24BuildSectionTracks(spec,seq.bank||'A');
const mapById=new Map(fresh.map(t=>[t.id,t]));
if(!Array.isArray(seq.tracks)||!seq.tracks.length){composeAiSongToStudio({autoPlay:true});return;}

let updated=0;
if(stemKind==='drums'){
const drumIds=['tr_ai_kick','tr_ai_snare','tr_ai_hat','tr_ai_perc'];
seq.tracks.forEach((tr,idx)=>{
if(tr.kind==='drum'){
const repl=mapById.get(tr.id)||fresh.filter(x=>x.kind==='drum')[idx%4];
if(repl){tr.steps=repl.steps.slice();updated++;}
}
});
if(!updated){drumIds.forEach(id=>{const t=mapById.get(id);if(t)seq.tracks.unshift(t);});updated=drumIds.length;}
}else if(stemKind==='bass'){
const repl=mapById.get('tr_ai_bass');
const tr=seq.tracks.find(t=>t.id==='tr_ai_bass'||(t.kind==='synth'&&['moog','reese','acid303','fm_bass'].includes(t.voice)));
if(tr&&repl){tr.steps=repl.steps.slice();tr.voice=repl.voice;updated=1;}
else if(repl){seq.tracks.push(repl);updated=1;}
}else if(stemKind==='chords'){
const repl=mapById.get('tr_ai_chords');
const tr=seq.tracks.find(t=>t.id==='tr_ai_chords'||(t.kind==='synth'&&t.chord));
if(tr&&repl){tr.steps=repl.steps.slice();tr.voice=repl.voice;tr.chord=true;updated=1;}
else if(repl){seq.tracks.push(repl);updated=1;}
}else if(stemKind==='melody'){
const repl=mapById.get('tr_ai_lead');
const tr=seq.tracks.find(t=>t.id==='tr_ai_lead'||(t.kind==='synth'&&!t.chord&&!['moog','reese','acid303','fm_bass'].includes(t.voice)));
if(tr&&repl){tr.steps=repl.steps.slice();tr.voice=repl.voice;updated=1;}
else if(repl){seq.tracks.push(repl);updated=1;}
}
if(seq.banks&&seq.bank)seq.banks[seq.bank]=JSON.parse(JSON.stringify(seq.tracks));
tactileTick('tap');
saveState();
renderActiveStudioView();
showToast(`✨ Regenerated ${stemKind} stem cleanly`);
}

function selectV24AiGenrePill(genreId){
const g=V24_AI_GENRES[genreId];
if(!g)return;
_v24AiGenre=genreId;
_v24AiPrompt=g.prompt;
const inp=document.getElementById('v24AiPromptInp')||document.getElementById('v24AiPromptInpFs');
if(inp)inp.value=g.prompt;
if(_v25RefSong&&_v25RefSong.buffer){
applyV25SongTransform(_v25RefMode,{genreOverride:genreId});
return;
}
composeAiSongToStudio({prompt:g.prompt,genre:genreId,autoPlay:true});
}

// --- Offline Stereo 16-bit WAV Bouncer (Renders full multi-section arrangement faster than real time) ---
function _v24ScheduleOfflineDrum(octx,dest,piece,kitId,vol,when){
const kit=DRUM_KITS[kitId]||DRUM_KITS.tr808;
const gOut=octx.createGain();
gOut.gain.value=Math.max(0.001,Math.min(1.2,vol));
gOut.connect(dest);
if(piece==='kick'){
const o=octx.createOscillator(),g=octx.createGain();
o.type=kit.id==='drill808'||kit.id==='tr808'?'sine':'triangle';
o.frequency.setValueAtTime(kit.kFreq,when);
o.frequency.exponentialRampToValueAtTime(kit.kEnd,when+0.075);
g.gain.setValueAtTime(0.001,when);
g.gain.linearRampToValueAtTime(0.92,when+0.004);
g.gain.exponentialRampToValueAtTime(0.001,when+kit.kDec);
o.connect(g);g.connect(gOut);o.start(when);o.stop(when+kit.kDec+0.02);
}else if(piece==='snare'||piece==='clap'){
const dur=piece==='clap'?0.18:kit.sDec;
const nLen=Math.floor(octx.sampleRate*dur);
const nb=octx.createBuffer(1,nLen,octx.sampleRate);
const d=nb.getChannelData(0);for(let i=0;i<nLen;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(nLen*0.32));
const ns=octx.createBufferSource();ns.buffer=nb;
const bp=octx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=piece==='clap'?1400:1800;
const ng=octx.createGain();ng.gain.setValueAtTime(0.58,when);ng.gain.exponentialRampToValueAtTime(0.001,when+dur);
ns.connect(bp);bp.connect(ng);ng.connect(gOut);ns.start(when);
const o=octx.createOscillator(),og=octx.createGain();
o.type='triangle';o.frequency.setValueAtTime(kit.sFreq,when);o.frequency.exponentialRampToValueAtTime(95,when+0.09);
og.gain.setValueAtTime(0.45,when);og.gain.exponentialRampToValueAtTime(0.001,when+0.11);
o.connect(og);og.connect(gOut);o.start(when);o.stop(when+0.12);
}else if(piece==='ch'||piece==='oh'){
const dur=piece==='oh'?0.26:0.06;
const nLen=Math.floor(octx.sampleRate*dur);
const nb=octx.createBuffer(1,nLen,octx.sampleRate);
const d=nb.getChannelData(0);for(let i=0;i<nLen;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(nLen*0.35));
const ns=octx.createBufferSource();ns.buffer=nb;
const hp=octx.createBiquadFilter();hp.type='highpass';hp.frequency.value=kit.hFreq||8200;
const hg=octx.createGain();hg.gain.setValueAtTime(0.32,when);hg.gain.exponentialRampToValueAtTime(0.001,when+dur);
ns.connect(hp);hp.connect(hg);hg.connect(gOut);ns.start(when);
}else{
const o=octx.createOscillator(),g=octx.createGain();
o.type=piece==='rim'?'square':'sine';
const f0=piece==='rim'?720:165;
o.frequency.setValueAtTime(f0,when);o.frequency.exponentialRampToValueAtTime(f0*0.48,when+0.11);
g.gain.setValueAtTime(0.42,when);g.gain.exponentialRampToValueAtTime(0.001,when+0.13);
o.connect(g);g.connect(gOut);o.start(when);o.stop(when+0.14);
}
}
function _v24ScheduleOfflineSynth(octx,dest,noteIdx,vol,voiceId,oct,chord,scaleId,when){
const sc=SCALES[scaleId]||SCALES.pentatonic;
const v=SYNTH_VOICES[voiceId]||SYNTH_VOICES.rhodes;
const octMult=Math.pow(2,oct||0)*(v.oct||1);
const cCol=_v30Master.chordColor||'jazzy7';const notes=chord?(cCol==='extended9'?[noteIdx,noteIdx+2,noteIdx+4,noteIdx+6,noteIdx+8]:(cCol==='jazzy7'?[noteIdx,noteIdx+2,noteIdx+4,noteIdx+6]:[noteIdx,noteIdx+2,noteIdx+4])):[noteIdx];const gainScale=chord?(notes.length>4?0.36:(notes.length>3?0.42:0.52)):1.0;
for(const nIdx of notes){
const len=sc.notes.length;
const wrapOct=Math.floor(nIdx/len);
const normIdx=((nIdx%len)+len)%len;
const freq=sc.notes[normIdx]*octMult*Math.pow(2,wrapOct);
const env=octx.createGain();
env.gain.setValueAtTime(0.0001,when);
env.gain.linearRampToValueAtTime(Math.max(0.001,Math.min(0.65,vol*gainScale)),when+v.atk);
env.gain.exponentialRampToValueAtTime(0.0001,when+v.rel);
const filt=octx.createBiquadFilter();
filt.type='lowpass';filt.Q.value=Math.min(8,v.q||1.0);
filt.frequency.setValueAtTime(v.cut||2400,when);
filt.frequency.exponentialRampToValueAtTime(Math.max(180,(v.cut||2400)*0.32),when+v.rel);
const o1=octx.createOscillator(),o2=octx.createOscillator();
o1.type=v.t1||'triangle';o2.type=v.t2||'sine';
o1.frequency.value=freq;o2.frequency.value=freq*(v.ratio||1);o2.detune.value=v.det||3;
o1.connect(filt);o2.connect(filt);filt.connect(env);env.connect(dest);
o1.start(when);o2.start(when);
const stopAt=when+v.rel+0.04;
o1.stop(stopAt);o2.stop(stopAt);
}
}
function _v24EncodeStereoWav(audioBuf,opts={}){
const numCh=2,sr=audioBuf.sampleRate,len=audioBuf.length;
const bits=[16,24,32].includes(Number(opts.bits))?Number(opts.bits):(_v30Master.bits||24);
const isFloat=bits===32;
const prof=_v30MasterProfiles[_v30Master.profile]||_v30MasterProfiles.audiophile;
const warmth=Math.max(0,Math.min(1,_v30Master.warmth??0.28));
const width=Math.max(0.7,Math.min(1.6,_v30Master.width??1.18));
const subMono=!!_v30Master.subMono;
const srcL=audioBuf.getChannelData(0);
const srcR=audioBuf.numberOfChannels>=2?audioBuf.getChannelData(1):srcL;
const procL=new Float32Array(len),procR=new Float32Array(len);
// 1-pole 120Hz LP split for sub-bass mono phase purity + Mid-Side imaging + gentle tape harmonics
const lpAlpha=1-Math.exp(-2*Math.PI*120/Math.max(8000,sr));
let lpSide=0,sumSq=0,peakAbs=0.00001;
const drive=prof.drive*(1+warmth*0.42);
const ceilLin=Math.pow(10,(prof.ceilingDb||-1.0)/20);
for(let i=0;i<len;i++){
let mid=0.5*(srcL[i]+srcR[i]);
let side=0.5*(srcL[i]-srcR[i]);
if(subMono){lpSide+=lpAlpha*(side-lpSide);side-=lpSide;}
side*=width;
let l=mid+side,r=mid-side;
if(warmth>0.01){
l=(1-warmth*0.45)*l+(warmth*0.45)*Math.tanh(l*drive);
r=(1-warmth*0.45)*r+(warmth*0.45)*Math.tanh(r*drive);
}
procL[i]=l;procR[i]=r;
sumSq+=0.5*(l*l+r*r);
const pk=Math.max(Math.abs(l),Math.abs(r));
if(pk>peakAbs)peakAbs=pk;
}
const rmsRaw=Math.sqrt(sumSq/Math.max(1,len));
const estLufsRaw=20*Math.log10(Math.max(1e-6,rmsRaw))-0.691;
const gainDb=Math.max(-9,Math.min(12,(prof.targetLufs||-14)-estLufsRaw));
const normGain=Math.pow(10,gainDb/20);
let finSq=0,finPeak=0.00001;
for(let i=0;i<len;i++){
let l=procL[i]*normGain,r=procR[i]*normGain;
// Soft-knee true-peak brickwall limiter
if(Math.abs(l)>ceilLin)l=Math.sign(l)*(ceilLin*Math.tanh(Math.abs(l)/ceilLin));
if(Math.abs(r)>ceilLin)r=Math.sign(r)*(ceilLin*Math.tanh(Math.abs(r)/ceilLin));
procL[i]=Math.max(-1,Math.min(1,l));
procR[i]=Math.max(-1,Math.min(1,r));
finSq+=0.5*(procL[i]*procL[i]+procR[i]*procR[i]);
const pk=Math.max(Math.abs(procL[i]),Math.abs(procR[i]));
if(pk>finPeak)finPeak=pk;
}
const finRms=Math.sqrt(finSq/Math.max(1,len));
const finLufs=(20*Math.log10(Math.max(1e-6,finRms))-0.691).toFixed(1);
const finDbtp=(20*Math.log10(Math.max(1e-6,finPeak))).toFixed(1);
const drVal=Math.max(3,Math.min(20,(20*Math.log10(Math.max(1e-6,finPeak)/Math.max(1e-6,finRms))))).toFixed(1);
_v30Master.lastMeter=`${prof.label} · ${bits}-bit / ${(sr/1000).toFixed(sr===44100?1:0)} kHz`;
const bytesPerSample=bits/8,blockAlign=numCh*bytesPerSample,dataSize=len*blockAlign;
const ab=new ArrayBuffer(44+dataSize),dv=new DataView(ab);
const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i));};
ws(0,'RIFF');dv.setUint32(4,36+dataSize,true);ws(8,'WAVE');ws(12,'fmt ');
dv.setUint32(16,16,true);dv.setUint16(20,isFloat?3:1,true);dv.setUint16(22,numCh,true);
dv.setUint32(24,sr,true);dv.setUint32(28,sr*blockAlign,true);
dv.setUint16(32,blockAlign,true);dv.setUint16(34,bits,true);
ws(36,'data');dv.setUint32(40,dataSize,true);
let off=44;
for(let i=0;i<len;i++){
const samples=[procL[i],procR[i]];
for(let c=0;c<2;c++){
const s=samples[c];
if(isFloat){dv.setFloat32(off,s,true);off+=4;}
else if(bits===24){
const v=Math.max(-8388608,Math.min(8388607,Math.round(s*8388607)));
dv.setUint8(off,v&255);dv.setUint8(off+1,(v>>8)&255);dv.setUint8(off+2,(v>>16)&255);off+=3;
}else{
// TPDF dither for 16-bit audiophile master
const d=((Math.random()-Math.random())/32768);
const sd=Math.max(-1,Math.min(1,s+d));
dv.setInt16(off,sd<0?sd*32768:sd*32767,true);off+=2;
}
}
}
return new Blob([ab],{type:'audio/wav'});
}
async function _v30RenderArrangementBuffer(stemFilter='all'){
const OffCtx=window.OfflineAudioContext||window.webkitOfflineAudioContext;
if(!OffCtx)throw new Error('OfflineAudioContext unavailable');
const seq=getSeqState();
const bpm=Math.max(44,Math.min(200,Number(seq.bpm)||92));
const len=Math.max(8,Number(seq.length)||16);
const stepSec=(60/bpm)/4;
const swingAmt=(Number(seq.swing)||0)/100;
const scaleId=state.audio.scaleId||'pentatonic';
const bks=seq.banks||{};
const hasABCD=Array.isArray(bks.A)&&Array.isArray(bks.B)&&Array.isArray(bks.C);
let order=[];
if(hasABCD){
const am=_v30Master.arrMode||'radio';
if(am==='club')order=[bks.A,bks.B,bks.C,bks.D||bks.A,bks.C];
else if(am==='loop')order=[seq.tracks||bks.A,seq.tracks||bks.A];
else if(am==='cinematic')order=[bks.A,bks.B,bks.C,bks.D||bks.B];
else order=[bks.A,bks.B,bks.C,bks.B,bks.D||bks.A];
}else{
order=[seq.tracks||[],seq.tracks||[]];
}
const totalSteps=order.length*len,tailSec=2.6;
const sr=[44100,48000,96000].includes(_v30Master.sr)?_v30Master.sr:48000;
const totalSec=Math.min(96,totalSteps*stepSec+tailSec);
const octx=new OffCtx(2,Math.ceil(totalSec*sr),sr);
const prof=_v30MasterProfiles[_v30Master.profile]||_v30MasterProfiles.audiophile;
const master=octx.createGain();master.gain.value=0.82;
const comp=octx.createDynamicsCompressor();
comp.threshold.value=prof.compThr||-12;comp.ratio.value=prof.compRat||3.0;comp.attack.value=0.006;comp.release.value=0.14;
master.connect(comp);comp.connect(octx.destination);
const humAmt=_v30Master.humanize==='pocket'?0.014:(_v30Master.humanize==='human'?0.007:0);
let stepCursor=0;
for(const sectionTracks of order){
const anySolo=sectionTracks.some(t=>t.solo);
for(let s=0;s<len;s++){
const baseWhen=0.04+stepCursor*stepSec;
const swingDelay=(s%2===1)?(stepSec*swingAmt*0.62):0;
if(baseWhen+swingDelay<totalSec-0.4){
for(const tr of sectionTracks){
if(tr.mute||(anySolo&&!tr.solo))continue;
const _isBassTr=tr.kind==='synth'&&!tr.chord&&(tr.id==='tr_ai_bass'||['moog','reese','acid303','fm_bass','sub808','sub'].includes(tr.voice)||(tr.oct||0)<0||/\bbass\b/i.test(String(tr.name||'')));
if(stemFilter==='drums'&&tr.kind!=='drum')continue;
if(stemFilter==='bass'&&!_isBassTr)continue;
if(stemFilter==='chords'&&!(tr.kind==='synth'&&tr.chord))continue;
if(stemFilter==='lead'&&!(tr.kind==='sample'||(tr.kind==='synth'&&!tr.chord&&!_isBassTr)))continue;
const tVol=tr.vol===undefined?0.75:Math.max(0,Number(tr.vol)||0);
if(tVol<=0.001)continue;
const val=tr.steps[s];
const jitter=humAmt?((Math.sin(stepCursor*13.7+s*5.3)*0.5)*humAmt):0;
const when=Math.max(0.01,baseWhen+swingDelay+jitter);
if(tr.kind==='drum'){
if(val&&val>0)_v24ScheduleOfflineDrum(octx,master,tr.piece||'kick',tr.kit||state.audio.drumKitId,tVol*(val===2?1.12:0.88),when);
}else if(tr.kind==='sample'){
if(typeof val==='number'&&val>=0&&typeof _v25ScheduleOfflineSample==='function')_v25ScheduleOfflineSample(octx,master,val,tVol,{filter:tr.sampleFilter||'vocal',pitchSemi:Number(tr.pitchSemi)||0,stepSec,when,durSteps:Number(tr.sliceSteps)||4});
}else if(typeof val==='number'&&val>=0){
_v24ScheduleOfflineSynth(octx,master,val,tVol*0.36,tr.voice||state.audio.voiceId,tr.oct||0,!!tr.chord,scaleId,when);
}
}
}
stepCursor++;
}
}
return{buf:await octx.startRendering(),bpm};
}
async function _v30TriggerBlobDownload(blob,fname,mime,opts={}){
const isWebView=(typeof isNativeAndroidApp==='function'&&isNativeAndroidApp())||/appassets\.androidplatform\.net/i.test(String(window.location?.host||''))||String(window.location?.protocol||'')==='content:';
if(isWebView&&navigator.share&&typeof File==='function'){
try{
const fObj=new File([blob],fname,{type:mime||blob.type||'application/octet-stream'});
if(!navigator.canShare||navigator.canShare({files:[fObj]})){
await navigator.share({title:fname,files:[fObj]});
return true;
}
}catch(e){if(e&&e.name==='AbortError')return false;}
}
const ownUrl=!opts.existingUrl;
const url=opts.existingUrl||URL.createObjectURL(blob);
try{
const a=document.createElement('a');
a.href=url;a.download=fname;a.rel='noopener noreferrer';a.style.display='none';
document.body.appendChild(a);
a.click();
setTimeout(()=>{try{a.remove();}catch(_){}},250);
if(ownUrl&&opts.revoke!==false)setTimeout(()=>{try{URL.revokeObjectURL(url);}catch(_){}},15000);
return true;
}catch(_){
if(ownUrl&&opts.revoke!==false)setTimeout(()=>{try{URL.revokeObjectURL(url);}catch(_){}},15000);
if(blob.size<=2097152&&typeof FileReader==='function'){
try{
const dataUrl=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(blob);});
const a2=document.createElement('a');a2.href=String(dataUrl);a2.download=fname;a2.style.display='none';
document.body.appendChild(a2);a2.click();setTimeout(()=>{try{a2.remove();}catch(_){}},250);
return true;
}catch(__){}
}
return false;
}
}
async function bounceV30StemsPack(){
if(_v24AiBouncing)return;
_v24AiBouncing=true;renderActiveStudioView();
try{
const gMeta=V24_AI_GENRES[_v24AiGenre]||{label:'Studio'};
const safeTag=(gMeta.label||'Studio').replace(/[^a-z0-9]+/gi,'-');
for(const stem of ['drums','bass','chords','lead']){
const{buf,bpm}=await _v30RenderArrangementBuffer(stem);
const blob=_v24EncodeStereoWav(buf,{bits:_v30Master.bits});
const fname=`MORNDEL-STEM-${stem.toUpperCase()}-${safeTag}-${bpm}bpm-${_v30Master.bits}b.wav`;
await _v30TriggerBlobDownload(blob,fname,'audio/wav');
}
tactileTick('milestone');
showToast('🎚️ Exported 4 Audiophile Stems (Drums, Bass, Chords, Lead)');
}catch(err){showToast('Stem export failed — try again');}
finally{_v24AiBouncing=false;renderActiveStudioView();}
}
function exportV30StudioMidi(){
const seq=getSeqState();
const bpm=Math.max(44,Math.min(200,Number(seq.bpm)||92));
const len=Math.max(8,Number(seq.length)||16);
const scaleObj=SCALES[state.audio.scaleId]||SCALES.pentatonic;
const ppq=480,stepTicks=120;
const vlq=n=>{let v=Math.max(0,Math.floor(n));const b=[v&0x7f];while((v>>=7)>0)b.unshift((v&0x7f)|0x80);return b;};
const u32=n=>[(n>>24)&255,(n>>16)&255,(n>>8)&255,n&255];
const u16=n=>[(n>>8)&255,n&255];
const tracks=seq.tracks||[];
const midiTracks=[];
// Tempo track
const usPerBeat=Math.round(60000000/bpm);
const t0=[0,0xFF,0x51,0x03,(usPerBeat>>16)&255,(usPerBeat>>8)&255,usPerBeat&255,0,0xFF,0x2F,0x00];
midiTracks.push(t0);
tracks.forEach((tr,ti)=>{
if(tr.mute||tr.kind==='sample')return;
const ch=tr.kind==='drum'?9:(ti%9);
const evs=[];
for(let s=0;s<len;s++){
const val=tr.steps[s];
if(tr.kind==='drum'){
if(!val)continue;
const note=({kick:36,snare:38,clap:39,ch:42,oh:46,rim:37,tom:45})[tr.piece||'kick']||36;
evs.push({t:s*stepTicks,b:[0x90|ch,note,val===2?115:84]});
evs.push({t:s*stepTicks+80,b:[0x80|ch,note,0]});
}else if(typeof val==='number'&&val>=0){
const freq=scaleObj.notes[val%scaleObj.notes.length]*Math.pow(2,(tr.oct||0)+Math.floor(val/scaleObj.notes.length));
const midiNote=Math.max(24,Math.min(108,Math.round(69+12*Math.log2(Math.max(20,freq)/440))));
const notes=tr.chord?[midiNote,midiNote+3,midiNote+7]:[midiNote];
notes.forEach(mn=>{
evs.push({t:s*stepTicks,b:[0x90|ch,mn,96]});
evs.push({t:s*stepTicks+(tr.chord?stepTicks*3:stepTicks-10),b:[0x80|ch,mn,0]});
});
}
}
evs.sort((a,b)=>a.t-b.t);
const bytes=[];let lastT=0;
evs.forEach(e=>{bytes.push(...vlq(e.t-lastT),...e.b);lastT=e.t;});
bytes.push(0,0xFF,0x2F,0x00);
midiTracks.push(bytes);
});
const out=[0x4D,0x54,0x68,0x64,...u32(6),...u16(1),...u16(midiTracks.length),...u16(ppq)];
midiTracks.forEach(tb=>{out.push(0x4D,0x54,0x72,0x6B,...u32(tb.length),...tb);});
const blob=new Blob([new Uint8Array(out)],{type:'audio/midi'});
const fname=`MORNDEL-Studio-${bpm}bpm-${todayISO()}.mid`;
_v30TriggerBlobDownload(blob,fname,'audio/midi').catch(()=>{});
tactileTick('milestone');showToast(`🎼 Exported Multi-Track MIDI: ${fname}`);
}
async function bounceV24AiSongToWav(){
if(_v24AiBouncing)return;
const OffCtx=window.OfflineAudioContext||window.webkitOfflineAudioContext;
if(!OffCtx){showToast('Offline WAV bounce not supported on this browser');return;}
_v24AiBouncing=true;
renderActiveStudioView();
try{
const{buf:rendered,bpm}=await _v30RenderArrangementBuffer('all');
const blob=_v24EncodeStereoWav(rendered,{bits:_v30Master.bits});
const gMeta=V24_AI_GENRES[_v24AiGenre]||{label:'AI-Track'};
const safeTag=(gMeta.label||'AI-Track').replace(/[^a-z0-9]+/gi,'-');
const fname=`MORNDEL-AI-${safeTag}-${bpm}bpm-${todayISO()}.wav`;
const url=URL.createObjectURL(blob);
const recId='aiwav_'+uid();
_mdMediaObjectUrls.set(recId,url);
_localFileHandles.set(recId,blob);
localTracks.unshift({id:recId,name:fname.replace(/\.wav$/i,''),title:`✨ ${gMeta.label} (${bpm} BPM)`,artist:'MORNDEL AI Music Maker',folder:'AI Studio Exports',rootName:'AI Studio Exports',ext:'wav',sizeBytes:blob.size,sizeMB:(blob.size/1048576).toFixed(2)+' MB',url,addedAt:Date.now(),downloadable:true,hasBlob:true,needsReconnect:false});
idbSaveMediaBlob(recId,blob,{name:fname,mime:'audio/wav'}).catch(()=>{});
syncMusicGrabberCache();
await _v30TriggerBlobDownload(blob,fname,'audio/wav',{existingUrl:url,revoke:false});
tactileTick('milestone');
showToast(`🎧 Exported ${fname} & saved to My Music`);
}catch(err){
_logV22Fault('aiWavBounce',err?.message||err);
showToast('Could not bounce WAV — try shortening loop');
}finally{
_v24AiBouncing=false;
renderActiveStudioView();
}
}

function renderV24AiMusicMakerHtml(isFs=false){
const gList=Object.values(V24_AI_GENRES);
const curPrompt=_v24AiPrompt||(V24_AI_GENRES[_v24AiGenre]?.prompt||'');
const inpId=isFs?'v24AiPromptInpFs':'v24AiPromptInp';
const isOpen=isFs?true:_v24AiOpen;
if(!isOpen){
return `<section class="v24-ai-card" aria-label="AI Music Maker Collapsed"><div class="between"><div class="row" style="gap:7px"><strong>✨ AI Song Maker</strong><span class="badge b-indigo">Works Offline · Free</span>${_v24AiLastSummary?`<span class="v24-arr-badge">${esc(_v24AiLastSummary)}</span>`:''}</div><button type="button" class="btn btn-sm btn-indigo" data-action="d1008">▾ Open</button></div></section>`;
}
return `<section class="v24-ai-card ${isFs?'fs-mode':''}" aria-label="AI Music Maker">`
+`<div class="between" style="gap:8px">`
+`<div><div class="row" style="gap:6px"><strong style="font-size:${isFs?'13.6px':'15px'}">✨ AI Song Maker</strong><span class="badge b-indigo">Works Offline</span><span class="badge b-green">Edit Any Part</span></div>`
+(isFs?'':`<div style="font-size:11.8px;color:var(--text-soft);margin-top:2px">Describe a mood, style, or speed — creates a full song with drums, bass, chords, and melody right on your device.</div>`)
+`</div>`
+`<div class="row" style="gap:5px">`
+`<div class="v24-energy-seg" role="group" aria-label="Song Energy">`
+[['chill','Calm'],['balanced','Balanced'],['high','High']].map(([ek,el])=>`<button type="button" class="v24-energy-btn ${_v24AiEnergy===ek?'active':''}" data-action="d1006" data-a0="${ek}">${el}</button>`).join('')
+`</div>`
+(isFs?`<button type="button" class="btn btn-sm btn-ghost" data-action="d1007" aria-label="Close AI Maker">✕</button>`:`<button type="button" class="btn btn-sm btn-ghost" data-action="d1008" title="Collapse AI Music Maker">▴</button>`)
+`</div></div>`
+`<form class="v24-ai-prompt-row" data-on-submit="d1002">`
+`<input id="${inpId}" class="input" autocomplete="off" value="${esc(curPrompt)}" placeholder="Describe your song — e.g. Rainy night lo-fi 82 BPM, Sunset Afrobeats 108 BPM, Calm sleep harp..." data-on-input="d1009">`
+`<button type="submit" class="btn btn-primary" style="flex-shrink:0">✨ Make Song</button>`
+`</form>`
+renderV25SongImportZoneHtml(isFs)
+`<div class="v24-ai-pills" role="group" aria-label="Quick Genre Vibes">`
+gList.map(g=>`<button type="button" class="v24-ai-pill ${_v24AiGenre===g.id?'active':''}" data-action="d1003" data-a0="${g.id}">${g.icon} ${esc(g.label)}</button>`).join('')
+`</div>`
+`<div class="v24-ai-bar">`
+`<div class="v24-ai-stems" role="group" aria-label="Regenerate Individual Stems">`
+`<span style="font-size:10.6px;font-weight:850;text-transform:uppercase;color:var(--text-muted)">Change Part:</span>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d1004" data-a0="drums" title="Generate a fresh drum pattern while keeping bass, chords &amp; melody">🥁 New Beat</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d1004" data-a0="bass" title="Regenerate root-locked bassline">🎸 New Bass</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d1004" data-a0="chords" title="Regenerate chord progression">🎹 New Chords</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d1004" data-a0="melody" title="Regenerate motif-driven lead melody">🎵 New Melody</button>`
+`<button type="button" class="btn btn-sm btn-indigo" data-action="d1041" title="Generate a fresh melodic &amp; rhythmic motif variation in the current style">🧬 Vary Motif</button>`
+`<button type="button" class="btn btn-sm ${_v30MasterOpen?'btn-primary':'btn-soft'}" data-action="d1035" aria-expanded="${_v30MasterOpen?'true':'false'}" title="Studio Sound Polish — sound presets, warmth, width, stems &amp; MIDI">🎚️ Mastering Pro</button>`
+`<button type="button" class="btn btn-sm btn-warm" data-action="d1005" ${_v24AiBouncing?'disabled':''} title="Render audiophile mastered WAV (${_v30Master.bits}-bit / ${_v30Master.sr/1000}kHz) &amp; save to My Music">${_v24AiBouncing?'⏳ Mastering...':`🎧 Master WAV (${_v30Master.bits}b)`}</button>`
+`</div>`
+`<div class="v30-ab-row" role="group" aria-label="Arrangement A/B Snapshots">`
+`<button type="button" class="btn btn-sm" data-action="d1036" data-a0="A" title="Store current DAW/AI arrangement in Slot A">Save A</button>`
+`<button type="button" class="btn btn-sm ${_v30AiSnapshots.A?'btn-soft':''}" data-action="d1037" data-a0="A" title="Recall Slot A">Recall A</button>`
+`<button type="button" class="btn btn-sm" data-action="d1036" data-a0="B" title="Store current DAW/AI arrangement in Slot B">Save B</button>`
+`<button type="button" class="btn btn-sm ${_v30AiSnapshots.B?'btn-soft':''}" data-action="d1037" data-a0="B" title="Recall Slot B">Recall B</button>`
+`</div>`
+(_v24AiLastSummary?`<div class="v24-ai-meta"><span class="v24-arr-badge">${esc(_v24AiLastSummary)}</span>${_v30Master.lastMeter?`<span class="v30-meter-pill ok">📊 ${esc(_v30Master.lastMeter)}</span>`:''}</div>`:'')
+`</div>`
+(_v30MasterOpen?`<div class="v30-master-console" aria-label="Studio Sound Polish">`
+`<div class="between" style="gap:8px"><div class="row" style="gap:6px"><strong style="font-size:12.6px">🎚️ Studio Sound Polish</strong><span class="badge b-accent">Balanced Studio Sound</span></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" data-action="d1040" title="Apply sound polish live">⚡ Apply Sound</button><button type="button" class="btn btn-sm" data-action="d1038" ${_v24AiBouncing?'disabled':''} title="Export isolated Drums, Bass, Chords &amp; Lead WAV stems">📦 4 Stems WAV</button><button type="button" class="btn btn-sm" data-action="d1039" title="Save MIDI music file">🎼 Save MIDI</button></div></div>`
+`<div class="v30-master-grid">`
+`<div class="qa-field"><label class="qa-label">Mastering Target</label><select class="select select-sm" data-on-change="d1033" data-ch0="profile">${Object.entries(_v30MasterProfiles).map(([k,p])=>`<option value="${k}" ${_v30Master.profile===k?'selected':''}>${esc(p.label)}</option>`).join('')}</select></div>`
+`<div class="qa-field"><label class="qa-label">Sample Rate</label><select class="select select-sm" data-on-change="d1033" data-ch0="sr">${[[44100,'44.1 kHz (CD)'],[48000,'48 kHz (Studio)'],[96000,'96 kHz (Hi-Res)']].map(([r,l])=>`<option value="${r}" ${_v30Master.sr===r?'selected':''}>${l}</option>`).join('')}</select></div>`
+`<div class="qa-field"><label class="qa-label">Bit Depth</label><select class="select select-sm" data-on-change="d1033" data-ch0="bits">${[[16,'Standard Quality (16-bit)'],[24,'High Quality (24-bit)'],[32,'Studio Quality (32-bit)']].map(([b,l])=>`<option value="${b}" ${_v30Master.bits===b?'selected':''}>${l}</option>`).join('')}</select></div>`
+`<div class="qa-field"><label class="qa-label">Song Structure</label><select class="select select-sm" data-on-change="d1033" data-ch0="arrMode">${[['radio','Full Song (A-B-C-B-D)'],['club','Club Extended (Intro-Drop)'],['cinematic','Cinematic Arc (A-B-C-D)'],['loop','Seamless 8-Bar Loop']].map(([k,l])=>`<option value="${k}" ${_v30Master.arrMode===k?'selected':''}>${l}</option>`).join('')}</select></div>`
+`<div class="qa-field"><label class="qa-label">Harmony Voicing</label><select class="select select-sm" data-on-change="d1033" data-ch0="chordColor">${[['triad','Clean Triads'],['jazzy7','Studio 7th Chords'],['extended9','Lush 9th Extensions']].map(([k,l])=>`<option value="${k}" ${_v30Master.chordColor===k?'selected':''}>${l}</option>`).join('')}</select></div>`
+`<div class="qa-field"><label class="qa-label">Groove Feel</label><select class="select select-sm" data-on-change="d1033" data-ch0="humanize">${[['tight','Tight & Crisp'],['human','Natural Feel'],['pocket','Deep Groove']].map(([k,l])=>`<option value="${k}" ${_v30Master.humanize===k?'selected':''}>${l}</option>`).join('')}</select></div>`
+`<div class="qa-field"><label class="qa-label">Tape Warmth <span class="mono" id="v30Lbl_warmth">${Math.round(_v30Master.warmth*100)}%</span></label><input type="range" min="0" max="1" step="0.02" value="${_v30Master.warmth}" data-on-input="d1034" data-in0="warmth"></div>`
+`<div class="qa-field"><label class="qa-label">Stereo Width <span class="mono" id="v30Lbl_width">${Math.round(_v30Master.width*100)}%</span></label><input type="range" min="0.7" max="1.6" step="0.02" value="${_v30Master.width}" data-on-input="d1034" data-in0="width"></div>`
+`</div>`
+`<div class="v30-meter-strip"><span>🔊 Bass Focus: <button type="button" class="btn btn-sm ${_v30Master.subMono?'btn-soft':''}" style="min-height:24px;padding:1px 8px;font-size:10.5px" data-action="d1033" data-a0="subMono">${_v30Master.subMono?'Centred Deep Bass ON':'Wide Stereo Bass'}</button></span><span>${_v30Master.lastMeter?`Last Export: ${esc(_v30Master.lastMeter)}`:'Ready to export high-quality WAV'}</span></div>`
+`</div>`:'')
+`</section>`;
}


// =========================================================================
// MORNDEL v25.0.0 — AI SONG IMPORT ENGINE
// 100% On-Device DSP Analysis (BPM, Key/Chroma, Groove, Melodic Contour)
// Modes: 🎨 Style Template · 🎛️ Live Chop Remix · 🎼 Pure Instrument Rendition
// =========================================================================
let _v25RefSong=null; // {name, duration, sampleRate, bpm, keyName, scaleId, genreId, energy, bassRatio, brightRatio, hookStartSec, beatSec, kickPat, snarePat, hatPat, melodySteps, chordRoots, wavePeaks, buffer}
let _v25RefMode='template'; // 'template' | 'remix' | 'rendition'
let _v25RefLoading=false;
let _v25PreviewNode=null;

function _v25StopPreview(){
if(_v25PreviewNode){try{_v25PreviewNode.stop();}catch(_){}_v25PreviewNode=null;}
}

function _v25AnalyzeAudioBuffer(audioBuf,name){
const sr=audioBuf.sampleRate||44100;
const ch0=audioBuf.getChannelData(0);
const ch1=audioBuf.numberOfChannels>1?audioBuf.getChannelData(1):null;
const totalSamples=ch0.length;
const duration=audioBuf.duration||(totalSamples/sr);

// Build mono mixdown of up to 45s from the energetic middle of the track
const maxAnalyzeSec=Math.min(duration,45);
const startSec=duration>50?Math.min(duration-maxAnalyzeSec,duration*0.22):0;
const startIdx=Math.floor(startSec*sr);
const nSamples=Math.min(totalSamples-startIdx,Math.floor(maxAnalyzeSec*sr));
const hop=512;
const nFrames=Math.max(16,Math.floor(nSamples/hop));

const envAll=new Float32Array(nFrames);
const envLow=new Float32Array(nFrames);
const envMid=new Float32Array(nFrames);
const envHigh=new Float32Array(nFrames);

let lpState=0,hpState=0,prevX=0;
let sumEnergy=0,sumLow=0,sumHigh=0,peakEnv=0;
const lpAlpha=0.065; // ~450 Hz 1-pole lowpass proxy

for(let f=0;f<nFrames;f++){
let eA=0,eL=0,eH=0;
const base=startIdx+f*hop;
for(let j=0;j<hop;j++){
const idx=base+j;
const x=ch1?0.5*(ch0[idx]+ch1[idx]):ch0[idx];
lpState+=lpAlpha*(x-lpState);
const diff=x-prevX;
prevX=x;
hpState=0.82*(hpState+diff);
eA+=x*x;
eL+=lpState*lpState;
eH+=hpState*hpState;
}
const rA=Math.sqrt(eA/hop);
const rL=Math.sqrt(eL/hop);
const rH=Math.sqrt(eH/hop);
const rM=Math.max(0,rA-rL*0.6-rH*0.4);
envAll[f]=rA;envLow[f]=rL;envMid[f]=rM;envHigh[f]=rH;
sumEnergy+=rA;sumLow+=rL;sumHigh+=rH;
if(rA>peakEnv)peakEnv=rA;
}

// Half-wave rectified onset flux for tempo autocorrelation
const onset=new Float32Array(nFrames);
for(let f=1;f<nFrames;f++){
const dL=Math.max(0,envLow[f]-envLow[f-1]);
const dA=Math.max(0,envAll[f]-envAll[f-1]);
onset[f]=dL*1.45+dA*0.75;
}

const fps=sr/hop;
const minBpm=64,maxBpm=182;
let bestBpm=108,bestScore=-1;
for(let bpm=minBpm;bpm<=maxBpm;bpm++){
const lag=Math.round((60/bpm)*fps);
if(lag<=1||lag>=nFrames-2)continue;
let acc=0,cnt=0;
for(let f=0;f<nFrames-lag;f+=2){acc+=onset[f]*onset[f+lag];cnt++;}
// Favor natural musical groove zones gently so half/double-time folds cleanly
const prior=1+0.12*Math.exp(-Math.pow((bpm-112)/42,2));
const score=(acc/Math.max(1,cnt))*prior;
if(score>bestScore){bestScore=score;bestBpm=bpm;}
}
// Disambiguate half/double-time
if(bestBpm<72&&bestBpm*2<=156)bestBpm=Math.round(bestBpm*2);
if(bestBpm>178)bestBpm=Math.round(bestBpm/2);
const bpm=Math.max(60,Math.min(182,Math.round(bestBpm)));
const beatSec=60/bpm;
const barSec=beatSec*4;
const hookDurSec=barSec*2; // 32 sixteenth steps = 2 bars

// Pick most energetic 2-bar hook window in the analyzed region
const hookFrames=Math.max(8,Math.min(nFrames-1,Math.round(hookDurSec*fps)));
let bestHookFrame=0,bestHookSum=-1;
let runSum=0;
for(let f=0;f<nFrames;f++){
runSum+=envAll[f];
if(f>=hookFrames)runSum-=envAll[f-hookFrames];
if(f>=hookFrames-1&&runSum>bestHookSum){
bestHookSum=runSum;
bestHookFrame=f-hookFrames+1;
}
}
// Snap hook start to strongest local low-onset peak within +/- 1 beat
const snapWin=Math.min(Math.round(beatSec*fps),Math.max(2,nFrames-bestHookFrame-1));
let snapOff=0,snapPk=-1;
for(let k=0;k<snapWin;k++){
const o=onset[bestHookFrame+k]||0;
if(o>snapPk){snapPk=o;snapOff=k;}
}
const hookStartSec=Math.max(0,Math.min(Math.max(0,duration-hookDurSec),startSec+(bestHookFrame+snapOff)/fps));

// Extract 32-step rhythmic fingerprint (kick, snare, hat) from the hook window
const kickPat=Array(16).fill(0),snarePat=Array(16).fill(0),hatPat=Array(16).fill(0);
const stepFrames=Math.max(1,hookFrames/32);
let avgL=0,avgM=0,avgH=0;
for(let f=bestHookFrame;f<Math.min(nFrames,bestHookFrame+hookFrames);f++){
avgL+=envLow[f];avgM+=envMid[f];avgH+=envHigh[f];
}
avgL/=Math.max(1,hookFrames);avgM/=Math.max(1,hookFrames);avgH/=Math.max(1,hookFrames);
for(let s=0;s<16;s++){
const f0=Math.min(nFrames-1,Math.floor(bestHookFrame+s*stepFrames));
const f1=Math.min(nFrames,Math.max(f0+1,Math.floor(bestHookFrame+(s+1)*stepFrames)));
let pkL=0,pkM=0,pkH=0;
for(let f=f0;f<f1;f++){
if(envLow[f]>pkL)pkL=envLow[f];
if(envMid[f]>pkM)pkM=envMid[f];
if(envHigh[f]>pkH)pkH=envHigh[f];
}
if(pkL>avgL*1.32)kickPat[s]=2;
else if(pkL>avgL*1.08&&(s%2===0))kickPat[s]=1;
if(pkM>avgM*1.28&&(s%4===2||s%8===4||s===12))snarePat[s]=2;
else if(pkM>avgM*1.12&&(s%4===2))snarePat[s]=1;
if(pkH>avgH*1.04)hatPat[s]=1;
}
if(!kickPat.some(v=>v>0)){kickPat[0]=2;kickPat[8]=2;}
if(!snarePat.some(v=>v>0)){snarePat[4]=2;snarePat[12]=2;}

// Goertzel 12-semitone chromagram across hook window for key/scale + 32-step melodic contour
const NOTE_NAMES=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const chroma=new Float32Array(12);
const melodySteps=Array(32).fill(-1);
const chordRoots=[0,3,4,2];
const goertzelMag=(buf,off,N,freq)=>{
const w=(2*Math.PI*freq)/sr;
const coeff=2*Math.cos(w);
let s0=0,s1=0,s2=0;
const end=Math.min(buf.length,off+N);
for(let i=off;i<end;i++){s0=buf[i]+coeff*s1-s2;s2=s1;s1=s0;}
return Math.max(0,s1*s1+s2*s2-coeff*s1*s2);
};
const sliceSamples=Math.max(512,Math.min(2048,Math.floor((hookDurSec/32)*sr)));
const barBest=Array.from({length:4},()=>new Float32Array(12));
for(let s=0;s<32;s++){
const off=Math.min(Math.max(0,totalSamples-sliceSamples-1),Math.floor((hookStartSec+(s*(hookDurSec/32)))*sr));
let bestPc=0,bestMag=-1;
for(let pc=0;pc<12;pc++){
// Sum octave 3 & 4 energy for robust pitch class
const f3=130.8128*Math.pow(2,pc/12);
const f4=f3*2;
const m=goertzelMag(ch0,off,sliceSamples,f3)+goertzelMag(ch0,off,sliceSamples,f4)*0.85;
chroma[pc]+=m;
barBest[Math.floor(s/8)%4][pc]+=m;
if(m>bestMag){bestMag=m;bestPc=pc;}
}
// Map chromatic pitch class (0..11) smoothly onto 8-step scale degree (0..7)
const stepEnv=envAll[Math.min(nFrames-1,Math.floor(bestHookFrame+s*stepFrames))]||0;
if(stepEnv>sumEnergy/nFrames*0.72&&(s%2===0||stepEnv>sumEnergy/nFrames*1.12)){
melodySteps[s]=Math.round((bestPc/12)*7)%8;
}
}

// Estimate tonic & major/minor/dorian scale from chromagram
let tonic=0,bestTonicScore=-1,isMinor=true;
const majProfile=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];
const minProfile=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
for(let t=0;t<12;t++){
let scMaj=0,scMin=0;
for(let p=0;p<12;p++){
const v=chroma[(t+p)%12];
scMaj+=v*majProfile[p];
scMin+=v*minProfile[p];
}
if(scMaj>bestTonicScore){bestTonicScore=scMaj;tonic=t;isMinor=false;}
if(scMin>bestTonicScore){bestTonicScore=scMin;tonic=t;isMinor=true;}
}
const keyName=`${NOTE_NAMES[tonic]} ${isMinor?'Minor':'Major'}`;
const avgRms=sumEnergy/Math.max(1,nFrames);
const bassRatio=sumLow/Math.max(0.0001,sumEnergy);
const brightRatio=sumHigh/Math.max(0.0001,sumEnergy);
const energy=avgRms>0.22?'high':(avgRms<0.10?'chill':'balanced');

let scaleId=isMinor?(brightRatio>0.42?'dorian':'minor'):(energy==='chill'?'pentatonic':'major');
if(bpm<=68&&energy==='chill')scaleId='sleep432';

// Derive 4 chord roots relative to detected tonic mapped to scale degrees (0..7)
for(let bIdx=0;bIdx<4;bIdx++){
let bPc=tonic,bVal=-1;
for(let pc=0;pc<12;pc++){if(barBest[bIdx][pc]>bVal){bVal=barBest[bIdx][pc];bPc=pc;}}
const rel=(bPc-tonic+12)%12;
chordRoots[bIdx]=Math.round((rel/12)*7)%8;
}

// Infer closest style DNA genre
let genreId='lofi';
if(bpm>=160)genreId='dnb';
else if(bpm>=134)genreId='drill';
else if(bpm>=118&&bpm<=133)genreId='house';
else if(bpm>=100&&bpm<118)genreId=(brightRatio>0.45?'synthwave':'afrobeats');
else if(bpm<72&&energy==='chill')genreId='sleep';
else if(bpm<=82&&bassRatio>0.58)genreId='dub';
else genreId='lofi';

// Build 64-bar waveform mini-preview peaks across the hook window
const wavePeaks=[];
const hookStartSample=Math.floor(hookStartSec*sr);
const hookLenSamples=Math.max(64,Math.min(totalSamples-hookStartSample,Math.floor(hookDurSec*sr)));
const binSz=Math.max(1,Math.floor(hookLenSamples/64));
for(let i=0;i<64;i++){
let pk=0;
const off=hookStartSample+i*binSz;
for(let j=0;j<binSz;j+=8){
const a=Math.abs(ch0[Math.min(totalSamples-1,off+j)]||0);
if(a>pk)pk=a;
}
wavePeaks.push(Math.max(0.08,Math.min(1,pk)));
}

return{
name:String(name||'Imported Song').replace(/\.[^.]+$/,''),
duration,sampleRate:sr,bpm,keyName,scaleId,genreId,energy,
bassRatio,brightRatio,hookStartSec,beatSec,hookDurSec,
kickPat,snarePat,hatPat,melodySteps,chordRoots,wavePeaks,
buffer:audioBuf
};
}

// Real-time beat-synced audio slice playback for Remix Mode
function playV25SampleSliceAt(sliceIdx,vol=0.82,opts={}){
if(!_v25RefSong||!_v25RefSong.buffer)return;
const ctx=ensureAudio();
if(!ctx||!preampNode)return;
const buf=_v25RefSong.buffer;
if(!buf||!Number.isFinite(buf.duration)||buf.duration<=0.02)return;
const when=typeof opts.when==='number'?opts.when:(ctx.currentTime+0.01);
const stepSec=Math.max(0.06,Number(opts.stepSec)||0.13);
const durSteps=Math.max(1,Number(opts.durSteps)||4);
const playDur=stepSec*durSteps;

const totalHook=_v25RefSong.hookDurSec||((60/(_v25RefSong.bpm||108))*8);
const sliceLen=totalHook/8;
const sIdx=((Number(sliceIdx)||0)%8+8)%8;
const offset=Math.max(0,Math.min(Math.max(0,buf.duration-0.02),(_v25RefSong.hookStartSec||0)+sIdx*sliceLen));
const remaining=buf.duration-offset;
if(!Number.isFinite(remaining)||remaining<=0.005)return;

const src=ctx.createBufferSource();
src.buffer=buf;
const bpmRatio=Math.max(0.62,Math.min(1.58,(Number(getSeqState().bpm)||_v25RefSong.bpm||108)/Math.max(40,_v25RefSong.bpm||108)));
const pitchMult=Math.pow(2,(Number(opts.pitchSemi)||0)/12);
src.playbackRate.setValueAtTime(Math.max(0.5,Math.min(2.0,bpmRatio*pitchMult)),when);

const filt=ctx.createBiquadFilter();
const mode=opts.filter||'vocal';
if(mode==='vocal'){filt.type='highpass';filt.frequency.setValueAtTime(240,when);filt.Q.setValueAtTime(0.8,when);}
else if(mode==='lofi'){filt.type='bandpass';filt.frequency.setValueAtTime(1250,when);filt.Q.setValueAtTime(0.95,when);}
else if(mode==='airy'){filt.type='highpass';filt.frequency.setValueAtTime(1400,when);filt.Q.setValueAtTime(0.7,when);}
else{filt.type='allpass';}

const env=ctx.createGain();
const targetGain=Math.max(0.001,Math.min(1.35,Number(vol)||0.82));
env.gain.setValueAtTime(0.0001,when);
env.gain.linearRampToValueAtTime(targetGain,when+0.012);
env.gain.setValueAtTime(targetGain,when+Math.max(0.02,playDur-0.025));
env.gain.linearRampToValueAtTime(0.0001,when+playDur+0.012);

src.connect(filt);filt.connect(env);env.connect(preampNode);
try{src.start(when,offset,Math.max(0.005,Math.min(remaining,(playDur+0.04)*src.playbackRate.value)));}catch(_){}
}

// OfflineAudioContext sample slice renderer for Stereo WAV Export
function _v25ScheduleOfflineSample(octx,dest,sliceIdx,vol,opts={}){
if(!_v25RefSong||!_v25RefSong.buffer)return;
const buf=_v25RefSong.buffer;
if(!buf||!Number.isFinite(buf.duration)||buf.duration<=0.02)return;
const when=Number(opts.when)||0.04;
const stepSec=Math.max(0.06,Number(opts.stepSec)||0.13);
const durSteps=Math.max(1,Number(opts.durSteps)||4);
const playDur=stepSec*durSteps;
const totalHook=_v25RefSong.hookDurSec||((60/(_v25RefSong.bpm||108))*8);
const sliceLen=totalHook/8;
const sIdx=((Number(sliceIdx)||0)%8+8)%8;
const offset=Math.max(0,Math.min(Math.max(0,buf.duration-0.02),(_v25RefSong.hookStartSec||0)+sIdx*sliceLen));
const remaining=buf.duration-offset;
if(!Number.isFinite(remaining)||remaining<=0.005)return;

const src=octx.createBufferSource();
src.buffer=buf;
const bpmRatio=Math.max(0.62,Math.min(1.58,(Number(getSeqState().bpm)||_v25RefSong.bpm||108)/Math.max(40,_v25RefSong.bpm||108)));
const pitchMult=Math.pow(2,(Number(opts.pitchSemi)||0)/12);
const rate=Math.max(0.5,Math.min(2.0,bpmRatio*pitchMult));
src.playbackRate.setValueAtTime(rate,when);

const filt=octx.createBiquadFilter();
const mode=opts.filter||'vocal';
if(mode==='vocal'){filt.type='highpass';filt.frequency.setValueAtTime(240,when);}
else if(mode==='lofi'){filt.type='bandpass';filt.frequency.setValueAtTime(1250,when);filt.Q.setValueAtTime(0.95,when);}
else if(mode==='airy'){filt.type='highpass';filt.frequency.setValueAtTime(1400,when);}
else{filt.type='allpass';}

const env=octx.createGain();
const targetGain=Math.max(0.001,Math.min(1.25,Number(vol)||0.82));
env.gain.setValueAtTime(0.0001,when);
env.gain.linearRampToValueAtTime(targetGain,when+0.012);
env.gain.setValueAtTime(targetGain,when+Math.max(0.02,playDur-0.025));
env.gain.linearRampToValueAtTime(0.0001,when+playDur+0.012);

src.connect(filt);filt.connect(env);env.connect(dest);
try{src.start(when,offset,Math.max(0.005,Math.min(remaining,(playDur+0.04)*rate)));}catch(_){}
}

function applyV25SongTransform(mode,opts={}){
if(!_v25RefSong){showToast('Import or pick a song first');return;}
_v25StopPreview();
const m=['template','remix','rendition'].includes(mode)?mode:'template';
_v25RefMode=m;
const ref=_v25RefSong;
const gId=(opts.genreOverride&&V24_AI_GENRES[opts.genreOverride])?opts.genreOverride:ref.genreId;
_v24AiGenre=gId;
_v24AiEnergy=ref.energy;
_v24AiSeed=_v24HashPrompt(ref.name+'|'+m+'|'+gId);

const base=V24_AI_GENRES[gId]||V24_AI_GENRES.lofi;
const useTargetBpm=(m==='remix'&&opts.genreOverride)?base.bpm:ref.bpm;
const spec={
gId,base,
bpm:useTargetBpm,
swing:base.swing,
scale:ref.scaleId||base.scale,
kit:base.kit,
energy:ref.energy,
chordVoice:m==='rendition'?(gId==='sleep'?'strings':(gId==='dub'?'hammond':(gId==='synthwave'?'prophet':'rhodes'))):base.chordVoice,
leadVoice:m==='rendition'?(gId==='sleep'?'harp':(gId==='drill'?'grand':'wurlitzer')):base.leadVoice,
bassVoice:base.bassVoice
};

const seq=getSeqState();
seq.bpm=spec.bpm;
seq.swing=spec.swing;
seq.length=32;
state.audio.seqBpm=spec.bpm;
state.audio.scaleId=spec.scale;
state.audio.drumKitId=spec.kit;
state.audio.voiceId=spec.chordVoice;

const buildRefSection=(sec)=>{
const trs=_v24BuildSectionTracks(spec,sec);
const findT=id=>trs.find(t=>t.id===id);
if(m==='template'){
// Imprint the imported song's extracted rhythmic groove + chord roots onto fresh original stems
const tk=findT('tr_ai_kick'),ts=findT('tr_ai_snare'),th=findT('tr_ai_hat'),tb=findT('tr_ai_bass'),tc=findT('tr_ai_chords');
for(let i=0;i<32;i++){
if(tk&&sec!=='C')tk.steps[i]=ref.kickPat[i%16]||(sec==='B'&&i%16===14?1:0);
if(ts&&sec!=='C')ts.steps[i]=ref.snarePat[i%16]||0;
if(th&&sec!=='C')th.steps[i]=ref.hatPat[i%16]||(sec==='B'&&i%2===1?1:0);
const rDeg=ref.chordRoots[Math.floor(i/8)%4];
if(tb&&i%8===0)tb.steps[i]=rDeg;
if(tc&&i%8===0)tc.steps[i]=rDeg;
}
}else if(m==='remix'){
// Insert chopped beat-synced AudioBuffer sample track right at the top of the mix!
const sampleSteps=Array(32).fill(-1);
for(let s=0;s<8;s++){
const stepPos=s*4;
if(sec==='A')sampleSteps[stepPos]=s;
else if(sec==='B'){sampleSteps[stepPos]=(s%2===0)?s:((s+2)%8);if(s===3||s===7)sampleSteps[stepPos+2]=s;}
else if(sec==='C'){if(s%2===0)sampleSteps[stepPos]=s;}
else{sampleSteps[stepPos]=7-s;}
}
trs.unshift({
id:'tr_ai_sample',
name:`Remix Flip: ${ref.name.slice(0,18)}`,
kind:'sample',
sampleFilter:(gId==='lofi'||gId==='dub')?'lofi':(gId==='sleep'?'airy':'vocal'),
pitchSemi:0,
sliceSteps:4,
vol:0.88,
mute:false,
solo:false,
steps:sampleSteps
});
// Slightly tuck AI chords/lead so the remixed song slices shine through
const tc=findT('tr_ai_chords'),tl=findT('tr_ai_lead');
if(tc)tc.vol=0.46;
if(tl)tl.vol=0.38;
}else if(m==='rendition'){
// Pure Musical Cover / Rendition: map extracted melodic contour + chord roots onto Studio instruments
const tk=findT('tr_ai_kick'),ts=findT('tr_ai_snare'),th=findT('tr_ai_hat'),tp=findT('tr_ai_perc');
const tb=findT('tr_ai_bass'),tc=findT('tr_ai_chords'),tl=findT('tr_ai_lead');
for(let i=0;i<32;i++){
const rDeg=ref.chordRoots[Math.floor(i/8)%4];
if(tb)tb.steps[i]=(i%8===0||i%8===4)?rDeg:-1;
if(tc)tc.steps[i]=(i%8===0||(sec==='B'&&i%8===4))?rDeg:-1;
if(tl){
const mVal=ref.melodySteps[i];
tl.steps[i]=mVal>=0?(sec==='B'?(mVal+2)%8:mVal):-1;
}
if(gId==='sleep'||sec==='C'){
if(tk)tk.steps[i]=0;if(ts)ts.steps[i]=0;if(th)th.steps[i]=0;if(tp)tp.steps[i]=0;
}else{
if(tk)tk.steps[i]=ref.kickPat[i%16]?(sec==='D'&&i>=24?0:1):0;
if(ts)ts.steps[i]=ref.snarePat[i%16]?1:0;
}
}
if(tc)tc.vol=0.76;
if(tl)tl.vol=0.72;
}
return trs;
};

const bankA=buildRefSection('A');
const bankB=buildRefSection('B');
const bankC=buildRefSection('C');
const bankD=buildRefSection('D');
seq.banks={A:bankA,B:bankB,C:bankC,D:bankD};
seq.bank='A';
seq.tracks=JSON.parse(JSON.stringify(bankA));
seq.selectedTrackId=(m==='remix')?'tr_ai_sample':'tr_ai_lead';

const modeLbl=m==='remix'?'🎛️ Remix':(m==='rendition'?'🎼 Cover':'🎨 Style Match');
_v24AiLastSummary=`${modeLbl} of “${ref.name.slice(0,22)}” · ${spec.bpm} BPM · ${ref.keyName}`;
_v24AiPrompt=`${modeLbl}: ${ref.name} (${base.label}, ${spec.bpm} BPM, ${ref.keyName})`;

tactileTick('milestone');
saveState();
if(!seqPlaying)toggleSeq();
else restartSeqTimerIfPlaying();
renderActiveStudioView();
showToast(`${modeLbl} ready — ${spec.bpm} BPM · ${ref.keyName} (Banks A–D)`);
}

async function importV25SongFile(file){
if(!file)return;
_v25StopPreview();
_v25RefLoading=true;
renderActiveStudioView();
try{
const ctx=ensureAudio();
if(!ctx)throw new Error('AudioContext unavailable');
const ab=await file.arrayBuffer();
const decoded=await ctx.decodeAudioData(ab.slice(0));
_v25RefSong=_v25AnalyzeAudioBuffer(decoded,file.name);
_v25RefLoading=false;
applyV25SongTransform(_v25RefMode);
}catch(err){
_v25RefLoading=false;
_logV22Fault('aiSongImport',err?.message||err);
renderActiveStudioView();
showToast('Could not decode audio file — try MP3, WAV, M4A, OGG, or FLAC');
}
}

async function importV25FromLibrary(trackId){
if(!trackId)return;
const tr=(localTracks||[]).find(t=>t&&t.id===trackId);
if(!tr){showToast('Track not found in My Music');return;}
_v25StopPreview();
_v25RefLoading=true;
renderActiveStudioView();
try{
let blob=_localFileHandles.get(tr.id)||null;
if(!blob&&typeof idbLoadMediaBlob==='function'){
const rec=await idbLoadMediaBlob(tr.id);
if(rec&&rec.blob)blob=rec.blob;
}
let ab=null;
if(blob&&typeof blob.arrayBuffer==='function')ab=await blob.arrayBuffer();
else if(tr.url){
const res=await fetch(tr.url);
if(res.ok)ab=await res.arrayBuffer();
}
if(!ab)throw new Error('Audio data unavailable offline — please re-upload file');
const ctx=ensureAudio();
if(!ctx)throw new Error('AudioContext unavailable');
const decoded=await ctx.decodeAudioData(ab.slice(0));
_v25RefSong=_v25AnalyzeAudioBuffer(decoded,tr.title||tr.name||'Library Track');
_v25RefLoading=false;
applyV25SongTransform(_v25RefMode);
}catch(err){
_v25RefLoading=false;
_logV22Fault('aiLibImport',err?.message||err);
renderActiveStudioView();
showToast('Could not load library track — upload the file directly');
}
}

function previewV25RefHook(){
if(!_v25RefSong||!_v25RefSong.buffer)return;
if(_v25PreviewNode){_v25StopPreview();showToast('⏹ Stopped reference preview');return;}
const ctx=ensureAudio();if(!ctx||!preampNode)return;
if(ctx.state==='suspended')ctx.resume().catch(()=>{});
const src=ctx.createBufferSource();
src.buffer=_v25RefSong.buffer;
const g=ctx.createGain();
g.gain.setValueAtTime(0.75,ctx.currentTime);
src.connect(g);g.connect(preampNode);
src.onended=()=>{_v25PreviewNode=null;};
_v25PreviewNode=src;
const dur=Math.min(5,_v25RefSong.hookDurSec||4);
src.start(ctx.currentTime,Math.max(0,_v25RefSong.hookStartSec||0),dur);
showToast(`▶ Previewing detected hook (${_v25RefSong.bpm} BPM · ${_v25RefSong.keyName})`);
}

function clearV25RefSong(){
_v25StopPreview();
_v25RefSong=null;
const seq=getSeqState();
if(Array.isArray(seq.tracks))seq.tracks=seq.tracks.filter(t=>t.kind!=='sample');
if(seq.banks){['A','B','C','D'].forEach(k=>{if(Array.isArray(seq.banks[k]))seq.banks[k]=seq.banks[k].filter(t=>t.kind!=='sample');});}
saveState();
renderActiveStudioView();
showToast('Cleared imported reference song');
}

function renderV25SongImportZoneHtml(isFs=false){
const libTracks=(localTracks||[]).filter(t=>t&&t.id&&(t.hasBlob||t.url)).slice(0,25);
const libSelect=libTracks.length
?`<select class="select select-sm" style="width:auto;max-width:190px" data-on-change="d1011" aria-label="Import from My Music"><option value="">📂 Pick from My Music...</option>${libTracks.map(t=>`<option value="${esc(t.id)}">${esc((t.title||t.name||'Track').slice(0,34))}</option>`).join('')}</select>`
:'';
if(_v25RefLoading){
return `<div class="v25-ref-zone"><div class="row" style="gap:8px"><span class="badge b-indigo">⏳ Listening to song...</span><span style="font-size:12px;color:var(--text-soft)">Finding the beat, key, and melody on your device...</span></div></div>`;
}
if(!_v25RefSong){
return `<div class="v25-ref-zone" data-on-dragover="d1018" data-on-dragleave="d1020" data-on-drop="d1019">`
+`<div class="v25-ref-head">`
+`<div style="min-width:0"><div style="font-size:12.4px;font-weight:850;color:var(--text)">🎵 Use Any Song — Match Style, Remix, or Cover</div><div style="font-size:11px;color:var(--text-soft)">Drop or pick any song file (MP3, WAV, M4A) — stays 100% offline on your device.</div></div>`
+`<div class="row" style="gap:6px">`
+`<label class="btn btn-sm btn-soft" style="cursor:pointer;margin:0">⬆ Upload Song<input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.webm" style="display:none" data-on-change="d1010"></label>`
+libSelect
+`</div></div></div>`;
}
const r=_v25RefSong;
const barsSvg=(r.wavePeaks||[]).map((p,i)=>{
const h=Math.max(4,Math.round(p*28));
const y=Math.round((34-h)/2);
return `<rect x="${(i*5+1)}" y="${y}" width="3.2" height="${h}" rx="1.5" fill="${_v25RefMode==='remix'?'var(--green)':'var(--indigo)'}" opacity="${0.55+p*0.45}"/>`;
}).join('');
return `<div class="v25-ref-zone loaded" data-on-dragover="d1018" data-on-dragleave="d1020" data-on-drop="d1019">`
+`<div class="v25-ref-head">`
+`<div class="row" style="gap:6px;min-width:0"><strong style="font-size:12.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px">🎧 ${esc(r.name)}</strong><span class="badge b-accent mono">${r.bpm} BPM</span><span class="badge b-indigo">${esc(r.keyName)}</span><span class="badge b-green">${esc(V24_AI_GENRES[r.genreId]?.label||r.genreId)}</span></div>`
+`<div class="row" style="gap:5px">`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d1014" title="Audition detected hook window">▶ Preview</button>`
+`<label class="btn btn-sm" style="cursor:pointer;margin:0">↻ Swap<input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.webm" style="display:none" data-on-change="d1010"></label>`
+`<button type="button" class="btn btn-sm btn-ghost" data-action="d1017" aria-label="Clear reference song" title="Remove imported song">✕</button>`
+`</div></div>`
+(isFs?'':`<svg class="v25-ref-wave" viewBox="0 0 320 34" preserveAspectRatio="none" role="img" aria-label="Imported song hook waveform">${barsSvg}</svg>`)
+`<div class="v25-mode-grid" role="group" aria-label="Song Transformation Mode">`
+`<button type="button" class="v25-mode-btn ${_v25RefMode==='template'?'active':''}" data-action="d1012" data-a0="template"><b>🎨 Match Style</b><span>Make a fresh new song with the same beat and feel</span></button>`
+`<button type="button" class="v25-mode-btn ${_v25RefMode==='remix'?'active':''}" data-action="d1012" data-a0="remix"><b>🎛️ Remix Song</b><span>Blend pieces of the song with a new beat and bass</span></button>`
+`<button type="button" class="v25-mode-btn ${_v25RefMode==='rendition'?'active':''}" data-action="d1012" data-a0="rendition"><b>🎼 Cover Version</b><span>Replay the melody and chords on studio instruments</span></button>`
+`</div></div>`;
}


async function shareMorndelApp(){
const txt='MORNDEL — A simple, private everyday hub for Today, Money, Radio, AI Song Maker & Relax Room. Free forever, works offline, zero sign-up.';
try{
if(navigator.share){
await navigator.share({title:'MORNDEL — Simple Everyday Hub',text:txt});
showToast('📤 Shared MORNDEL');
return;
}
}catch(e){
if(e&&e.name==='AbortError')return;
}
try{
if(navigator.clipboard&&navigator.clipboard.writeText){
await navigator.clipboard.writeText(txt);
showToast('📋 Share note copied — paste anywhere to invite a friend');
return;
}
}catch(_){}
showToast('Share: '+txt.slice(0,68)+'...');
}


// =========================================================================
// MORNDEL v28.0.0 — DEVICE CLOCK SYNC & CLOSED-APP ALARM DELIVERY
// Anchors to Device Hardware Clock + Timezone · Android AlarmManager.setAlarmClock
// Service Worker Alarm Store + TimestampTrigger · Universal .ics VALARM Sync
// =========================================================================
const _v28ClockSync={
lastSyncMs:0,
syncedCount:0,
tz:'Local',
channel:'browser_only',
lastWallMs:Date.now(),
lastPerfMs:(typeof performance!=='undefined'?performance.now():0)
};

function _v28GetDeviceTz(){
try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Device Local Time';}
catch(_){return 'Device Local Time';}
}

function _v28FormatIcsLocal(d){
const pad=n=>String(n).padStart(2,'0');
return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}
function _v28FormatIcsUtc(d){
const pad=n=>String(n).padStart(2,'0');
return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}
function _v28EscapeIcsText(s){
return String(s||'MORNDEL Alarm').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
}

function _v28BuildAlarmsIcs(alarmList){
const tz=_v28GetDeviceTz();
const nowUtc=_v28FormatIcsUtc(new Date());
const byDayMap=['SU','MO','TU','WE','TH','FR','SA'];
const lines=[
'BEGIN:VCALENDAR',
'VERSION:2.0',
'PRODID:-//MORNDEL//Device Clock Alarm Sync v28//EN',
'CALSCALE:GREGORIAN',
'METHOD:PUBLISH',
'X-WR-CALNAME:MORNDEL Alarms',
`X-WR-TIMEZONE:${tz}`
];
let added=0;
for(const al of (alarmList||[])){
const fireMs=computeAlarmNextFireMs(al,Date.now());
if(!Number.isFinite(fireMs))continue;
const startD=new Date(fireMs);
const endD=new Date(fireMs+5*60*1000);
const uidStr=`morndel-alarm-${String(al.id||added).replace(/[^a-z0-9_-]/gi,'')}@morndel.app`;
const summary=_v28EscapeIcsText(`⏰ ${al.label||'MORNDEL Alarm'}`);
lines.push('BEGIN:VEVENT');
lines.push(`UID:${uidStr}`);
lines.push(`DTSTAMP:${nowUtc}`);
lines.push(`DTSTART;TZID=${tz}:${_v28FormatIcsLocal(startD)}`);
lines.push(`DTEND;TZID=${tz}:${_v28FormatIcsLocal(endD)}`);
lines.push(`SUMMARY:${summary}`);
lines.push(`DESCRIPTION:${_v28EscapeIcsText('Synced from MORNDEL Device Clock — rings even when browser is closed.')}`);
const days=Array.isArray(al.days)?al.days.filter(d=>d>=0&&d<=6):[];
if(days.length===7){
lines.push('RRULE:FREQ=DAILY');
}else if(days.length>0){
const byday=days.map(d=>byDayMap[d]).join(',');
lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${byday}`);
}
// Primary exact-time OS audio + display alarm
lines.push('BEGIN:VALARM');
lines.push('ACTION:AUDIO');
lines.push('TRIGGER;RELATED=START:PT0M');
lines.push('REPEAT:2');
lines.push('DURATION:PT1M');
lines.push('END:VALARM');
lines.push('BEGIN:VALARM');
lines.push('ACTION:DISPLAY');
lines.push('TRIGGER;RELATED=START:PT0M');
lines.push(`DESCRIPTION:${summary}`);
lines.push('END:VALARM');
lines.push('END:VEVENT');
added++;
}
lines.push('END:VCALENDAR');
return{ics:lines.join('\r\n')+'\r\n',count:added};
}

function pushAlarmToDeviceClock(alarmId=null){
const list=alarmId
?(state.alarms||[]).filter(a=>a&&a.id===alarmId)
:(state.alarms||[]).filter(a=>a&&a.enabled);
if(!list.length){
showToast('Turn on at least one alarm first');
return;
}
const br=getAndroidBridge();
// On Android APK: push exact hardware setAlarmClock AND offer direct native Clock app set for single alarm
if(isNativeAndroidApp()){
syncAlarmPushSchedules();
if(alarmId&&br&&typeof br.addToDeviceClock==='function'){
const al=list[0];
const{h,m}=parseHHMM(al.time);
try{
br.addToDeviceClock(h,m,String(al.label||'MORNDEL Alarm'),JSON.stringify(Array.isArray(al.days)?al.days:[]));
tactileTick('milestone');
showToast(`🕰️ Sent “${al.label||al.time}” straight to your phone’s Clock app`);
return;
}catch(_){}
}
tactileTick('milestone');
showToast(`✅ Synced ${list.length} alarm${list.length===1?'':'s'} to Android system clock — rings even when closed`);
return;
}
// On Web / iOS / macOS / Windows / Android Browser: download RFC-5545 .ics with native VALARM alerts
const{ics,count}=_v28BuildAlarmsIcs(list);
if(!count){showToast('No upcoming alarm time found');return;}
const blob=new Blob([ics],{type:'text/calendar;charset=utf-8'});
const url=URL.createObjectURL(blob);
const a=document.createElement('a');
const tag=alarmId?(String(list[0].label||'Alarm').replace(/[^a-z0-9]+/gi,'-').slice(0,24)):`${count}-Alarms`;
a.href=url;
a.download=`MORNDEL-Device-Clock-${tag}.ics`;
a.click();
setTimeout(()=>{try{URL.revokeObjectURL(url);}catch(_){}},4000);
tactileTick('milestone');
showToast(`📲 Downloaded ${count} system alarm${count===1?'':'s'} (.ics) — tap to add to your device Clock/Calendar so it rings with browser closed`);
}

async function syncDeviceClockAndAlarms(showFeedback=true){
// Anchor wall clock strictly to the device hardware clock & timezone
_liveSyncMeta.clockOffsetMs=0;
_liveSyncMeta.clockSynced=true;
_clockAnchorWall=Date.now();
_clockAnchorPerf=(typeof performance!=='undefined'?performance.now():0);
_v28ClockSync.lastWallMs=_clockAnchorWall;
_v28ClockSync.lastPerfMs=_clockAnchorPerf;
_v28ClockSync.tz=_v28GetDeviceTz();
try{updateTopClock();}catch(_){}
await syncAlarmPushSchedules();
if(showFeedback){
tactileTick('tap');
const armedCnt=(state.alarms||[]).filter(a=>a&&a.enabled).length;
if(isNativeAndroidApp()){
showToast(`🕰️ Device clock synced (${_v28ClockSync.tz}) · ${armedCnt} alarm${armedCnt===1?'':'s'} armed for closed-app wake`);
}else if(typeof window.TimestampTrigger==='function'&&'Notification'in window&&Notification.permission==='granted'){
showToast(`🕰️ Device clock synced (${_v28ClockSync.tz}) · ${armedCnt} background alert${armedCnt===1?'':'s'} scheduled`);
}else{
showToast(`🕰️ Device clock synced (${_v28ClockSync.tz}) · Tap “Sync to Device Clock” for closed-browser alarms`);
}
}
if(state.activeTab==='calendar')renderWorkspace();
}

function _v28CheckDeviceClockDrift(){
const nowW=Date.now();
const nowP=(typeof performance!=='undefined'?performance.now():0);
const tzNow=_v28GetDeviceTz();
const drift=Math.abs((nowW-_v28ClockSync.lastWallMs)-(nowP-_v28ClockSync.lastPerfMs));
if(drift>4000||tzNow!==_v28ClockSync.tz){
_v28ClockSync.lastWallMs=nowW;
_v28ClockSync.lastPerfMs=nowP;
_v28ClockSync.tz=tzNow;
_clockAnchorWall=nowW;
_clockAnchorPerf=nowP;
syncAlarmPushSchedules();
}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)_v28CheckDeviceClockDrift();});
MD_SCHEDULER.register('clock_drift',60000,()=>{if(!document.hidden)_v28CheckDeviceClockDrift();},{runWhenHidden:false});
setTimeout(()=>{syncDeviceClockAndAlarms(false);},1200);

function renderV28DeviceClockSyncCardHtml(forLite=false){
const isAndroid=isNativeAndroidApp();
const notifOk=('Notification'in window&&Notification.permission==='granted');
const hasTrigger=typeof window.TimestampTrigger==='function';
const tz=_v28GetDeviceTz();
const nowStr=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:!state.clock24h});
const armedCnt=(state.alarms||[]).filter(a=>a&&a.enabled).length;

let badgeCls='b-accent',badgeTxt='📲 Sync Ready',explainer='';
if(isAndroid){
badgeCls='b-green';
badgeTxt='✅ Phone Clock Synced';
explainer='Connected to your phone’s system clock (AlarmManager) — alarms ring even when the app is completely closed or your phone restarts.';
}else if(hasTrigger&&notifOk){
badgeCls='b-green';
badgeTxt='🔔 Background Alerts On';
explainer='Synced to your device clock & browser alerts. For guaranteed ringing with the browser fully closed, also tap “Sync to Device Clock”.';
}else{
badgeCls='b-warm';
badgeTxt='🌐 Browser Tab Mode';
explainer='Web browsers pause when closed. Tap “Sync to Device Clock” to add your alarms to your phone or computer’s built-in Clock/Calendar so they ring even when the browser is closed and offline.';
}
return `<section class="v28-clk-card" aria-label="Device Clock Sync">`
+`<div class="v28-clk-row">`
+`<div style="min-width:0"><div class="row" style="gap:6px"><strong style="font-size:${forLite?'17px':'14.2px'}">🕰️ Device Clock Sync</strong><span class="badge ${badgeCls}">${badgeTxt}</span><span class="badge b-muted mono" data-no-i18n="1">${esc(nowStr)} · ${esc(tz)}</span></div>`
+`<div style="font-size:${forLite?'14px':'11.8px'};color:var(--text-soft);margin-top:3px;line-height:1.42">${explainer}</div></div>`
+`</div>`
+`<div class="v28-clk-acts">`
+`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-primary" data-action="d1023" title="Add all armed alarms to your device Clock/Calendar so they ring even when browser is closed">📲 ${isAndroid?'Sync to Phone Clock':'Sync to Device Clock'} (${armedCnt})</button>`
+`<button type="button" class="btn ${forLite?'':'btn-sm'} btn-soft" data-action="d1022" title="Re-sync MORNDEL clock with your device time &amp; timezone">🔄 Sync Clock Now</button>`
+(!isAndroid&&!notifOk?`<button type="button" class="btn ${forLite?'':'btn-sm'}" data-action="d1025" title="Allow background alert notifications">🔔 Allow Alerts</button>`:'')
+`</div></section>`;
}


// === MORNDEL v34.0.0 — ZERO-SERVER ENCRYPTED TRUSTED CIRCLE & CO-OP COMPANION ROOMS ===
const V34_RELATIONS=[
{id:'family',icon:'🏡',label:'Family'},
{id:'partner',icon:'💛',label:'Partner'},
{id:'friend',icon:'🌿',label:'Close Friend'},
{id:'pardner',icon:'💷',label:'Pardner Group'},
{id:'buddy',icon:'🎯',label:'Focus Buddy'}
];
const V34_COOP_MODES=[
{id:'focus',icon:'🎯',title:'Co-Op Focus (25m)',sub:'Synced 25-minute silent focus sprint together'},
{id:'breathe',icon:'🌬️',title:'Synced Co-Breathe',sub:'4-4-6 shared breathing orb paced on one clock'},
{id:'pardner',icon:'💷',title:'Pardner Check-In',sub:'Private accountability ticks — zero bank links'}
];
const V34_COOP_PULSES=[
{id:'wave',txt:'👋 Gentle wave — thinking of you'},
{id:'breathe',txt:'🌿 Breathing slowly with you'},
{id:'focus',txt:'🎯 Locked in for this focus block'},
{id:'tea',txt:'☕ Tea / water break in 5 mins'},
{id:'proud',txt:'🫂 Proud of you — keep your calm pace'},
{id:'pardner_ok',txt:'💷 Cycle tick complete — on track'}
];
const _v34Coop={
tab:'circle',
pc:null,
dc:null,
bc:null,
connected:false,
transport:'none',
role:'',
peerName:'Trusted Peer',
localOffer:'',
localAnswer:'',
lastToken:'',
sasCode:'----',
focusEndMs:0,
tickTid:null,
orbPhase:'inhale'
};
function _v34GenSecret(len=16){
const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let out='';
try{
const buf=new Uint8Array(len);
crypto.getRandomValues(buf);
for(let i=0;i<len;i++)out+=chars[buf[i]%chars.length];
}catch(_){
for(let i=0;i<len;i++)out+=chars[Math.floor(Math.random()*chars.length)];
}
return out.match(/.{1,4}/g).join('-');
}
function ensureV34CircleState(){
if(!state.trustedCircle||typeof state.trustedCircle!=='object'){
state.trustedCircle={passphrase:'',members:[],feed:[],privacy:{shareMood:true,shareStreak:true,sharePardner:false,hideMoney:true},roomMode:'focus'};
}
const c=state.trustedCircle;
if(!c.passphrase||String(c.passphrase).trim().length<6)c.passphrase=_v34GenSecret(16);
if(!Array.isArray(c.members))c.members=[];
if(!Array.isArray(c.feed))c.feed=[];
if(!c.privacy||typeof c.privacy!=='object')c.privacy={shareMood:true,shareStreak:true,sharePardner:false,hideMoney:true};
c.privacy.hideMoney=true;
if(!['focus','breathe','pardner'].includes(c.roomMode))c.roomMode='focus';
_v34Coop.sasCode=v34ComputeSasSync(c.passphrase);
return c;
}
function v34ComputeSasSync(secret){
const h=fnv1aHash('MD34-SAS|'+String(secret||''))+fnv1aHash('CIRCLE|'+String(secret||''));
return (h.slice(0,4)+'-'+h.slice(4,8)).toUpperCase();
}
function _v34B64UrlEnc(bytes){
let bin='';const u=new Uint8Array(bytes);
for(let i=0;i<u.length;i++)bin+=String.fromCharCode(u[i]);
return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function _v34B64UrlDec(str){
const clean=String(str||'').replace(/-/g,'+').replace(/_/g,'/');
const pad=clean.length%4?'='.repeat(4-(clean.length%4)):'';
const bin=atob(clean+pad);
const out=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
return out;
}
async function _v34DeriveAesKey(passphrase,saltBytes){
const enc=new TextEncoder();
const baseKey=await crypto.subtle.importKey('raw',enc.encode(String(passphrase||'')),'PBKDF2',false,['deriveKey']);
return crypto.subtle.deriveKey(
{name:'PBKDF2',salt:saltBytes,iterations:150000,hash:'SHA-256'},
baseKey,
{name:'AES-GCM',length:256},
false,
['encrypt','decrypt']
);
}
async function v34EncryptEnvelope(payloadObj,passphrase){
if(!crypto?.subtle)throw new Error('WebCrypto AES-GCM unavailable');
const salt=crypto.getRandomValues(new Uint8Array(16));
const iv=crypto.getRandomValues(new Uint8Array(12));
const key=await _v34DeriveAesKey(passphrase,salt);
const plain=new TextEncoder().encode(JSON.stringify(payloadObj));
const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain);
const env={v:1,alg:'A256GCM',kdf:'PBKDF2-150k',s:_v34B64UrlEnc(salt),i:_v34B64UrlEnc(iv),c:_v34B64UrlEnc(cipher)};
return 'MD34:'+_v34B64UrlEnc(new TextEncoder().encode(JSON.stringify(env)));
}
async function v34DecryptEnvelope(tokenStr,passphrase){
if(!crypto?.subtle)throw new Error('WebCrypto AES-GCM unavailable');
const raw=String(tokenStr||'').trim();
const body=raw.startsWith('MD34:')?raw.slice(5):raw;
const env=JSON.parse(new TextDecoder().decode(_v34B64UrlDec(body)));
if(!env||env.v!==1||!env.s||!env.i||!env.c)throw new Error('Invalid encrypted circle token');
const key=await _v34DeriveAesKey(passphrase,_v34B64UrlDec(env.s));
const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:_v34B64UrlDec(env.i)},key,_v34B64UrlDec(env.c));
return JSON.parse(new TextDecoder().decode(plain));
}
function _v34PushFeed(from,text,kind='me'){
const c=ensureV34CircleState();
c.feed.unshift({id:uid(),ts:Date.now(),from:String(from||'You').slice(0,32),text:String(text||'').slice(0,220),kind});
if(c.feed.length>40)c.feed.length=40;
saveState(false);
}
function _v34RefreshIfOpen(){
if(document.getElementById('modalBackdrop')?.classList.contains('open')&&document.getElementById('v34CircleRoot')){
renderV34CircleModal();
}
}
function setV34CircleTab(tabId){
_v34Coop.tab=['circle','coop','safety'].includes(tabId)?tabId:'circle';
tactileTick('tap');
renderV34CircleModal();
}
function v34SetRoomMode(modeId){
const c=ensureV34CircleState();
c.roomMode=['focus','breathe','pardner'].includes(modeId)?modeId:'focus';
tactileTick('tap');
saveState(false);
if(_v34Coop.connected)v34SendCoopSignal('mode',c.roomMode);
renderV34CircleModal();
}
function v34AddCircleMember(){
const c=ensureV34CircleState();
if(c.members.length>=12){showToast('Trusted Circle stays intimate (max 12 people)');return;}
const nameEl=document.getElementById('v34MemNameInp');
const relEl=document.getElementById('v34MemRelSel');
const pactEl=document.getElementById('v34MemPactInp');
const name=scrubUserText(nameEl?.value||'').trim().slice(0,32);
if(!name){showToast('Enter a name or nickname first');return;}
const rel=V34_RELATIONS.find(r=>r.id===(relEl?.value||'friend'))||V34_RELATIONS[2];
const pact=scrubUserText(pactEl?.value||'').trim().slice(0,48);
c.members.unshift({
id:uid(),name,relation:rel.id,avatar:rel.icon,relLabel:rel.label,
pactLabel:pact,lastMood:'Invited',lastMoodIcon:'🌿',lastCheckTs:Date.now(),
lastNote:'Share your encrypted Check-In token to sync privately.',streak:1
});
tactileTick('done');
saveState();
renderAll();
renderV34CircleModal();
showToast(`${rel.icon} ${name} added to your Trusted Circle`);
}
function v34RemoveCircleMember(memberId){
const c=ensureV34CircleState();
const idx=c.members.findIndex(m=>m&&m.id===memberId);
if(idx<0)return;
const nm=c.members[idx].name;
c.members.splice(idx,1);
tactileTick('tap');
saveState();
renderAll();
renderV34CircleModal();
showToast(`Removed ${nm} from Trusted Circle`);
}
async function v34GenerateCheckInToken(){
const c=ensureV34CircleState();
const noteEl=document.getElementById('v34ShareNoteInp');
const note=scrubUserText(noteEl?.value||'').trim().slice(0,140);
const check=getV32TodayCheckIn();
const mom=(state.apexMomentum&&typeof state.apexMomentum==='object')?state.apexMomentum:{};
const myName=scrubUserText(state.userName||state.profileName||'MORNDEL Friend').trim().slice(0,28)||'MORNDEL Friend';
const payload={
type:'circle_checkin',
ts:Date.now(),
from:myName,
mood:c.privacy.shareMood?(check?check.label:'Steady'):'Private',
moodIcon:c.privacy.shareMood?(check?check.icon:'🌿'):'🛡️',
streak:c.privacy.shareStreak?(Number(mom.streakDays)||1):null,
pardnerOk:c.privacy.sharePardner?true:null,
note:note||'Checking in with calm energy.'
};
try{
const tok=await v34EncryptEnvelope(payload,c.passphrase);
_v34Coop.lastToken=tok;
_v34PushFeed('You',`🔐 Encrypted Check-In ready (${payload.moodIcon} ${payload.mood})`,'me');
if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(tok).catch(()=>{});
}
tactileTick('done');
renderV34CircleModal();
showToast('🔐 Private check-in invite copied — share in any chat');
}catch(e){
showToast('Could not encrypt check-in on this device');
}
}
async function v34ImportCheckInToken(){
const c=ensureV34CircleState();
const inp=document.getElementById('v34ImportTokInp');
const tok=(inp?.value||'').trim();
if(!tok){showToast('Paste a friend’s MD34: encrypted token first');return;}
try{
const data=await v34DecryptEnvelope(tok,c.passphrase);
if(!data||!data.from)throw new Error('Malformed payload');
const sender=scrubUserText(data.from).trim().slice(0,32)||'Trusted Peer';
let mem=c.members.find(m=>m&&m.name.toLowerCase()===sender.toLowerCase());
if(!mem&&c.members.length<12){
mem={id:uid(),name:sender,relation:'friend',avatar:'🫂',relLabel:'Trusted Peer',pactLabel:'',streak:1};
c.members.unshift(mem);
}
if(mem){
mem.lastMood=scrubUserText(data.mood||'Calm').slice(0,24);
mem.lastMoodIcon=String(data.moodIcon||'🌿').slice(0,4);
mem.lastNote=scrubUserText(data.note||'').slice(0,160);
mem.lastCheckTs=Number(data.ts)||Date.now();
if(Number.isFinite(Number(data.streak)))mem.streak=Math.max(1,Number(data.streak));
}
_v34PushFeed(sender,`${data.moodIcon||'🌿'} ${data.mood||'Check-in'}${data.note?' — '+data.note:''}`,'peer');
if(inp)inp.value='';
tactileTick('milestone');
saveState();
renderAll();
renderV34CircleModal();
showToast(`🔓 Decrypted check-in from ${sender}`);
}catch(e){
showToast('Decryption failed — check that both devices share the same Circle Passphrase');
}
}
function v34SendCarePulseTo(memberId,kind){
const c=ensureV34CircleState();
const mem=c.members.find(m=>m&&m.id===memberId);
const target=mem?mem.name:'friend';
const msg=kind==='tea'
?`Hey ${target} ☕ Thinking of you — free for a calm tea, walk, or quick catch-up this week? No rush at all.`
:`Sending quiet warmth to you, ${target} 🌿 Hope your day feels steady and light.`;
_v34PushFeed('You',`💌 Care pulse to ${target}: ${kind==='tea'?'Tea/Walk invite':'Warmth sent'}`,'me');
if(_v34Coop.connected)v34SendCoopSignal('pulse',msg);
if(navigator.share){
navigator.share({title:'MORNDEL Care Pulse',text:msg}).catch(()=>{});
}else if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(msg).then(()=>showToast(`💌 Copied care note for ${target}`)).catch(()=>showToast('💌 Care note ready'));
}else{
showToast(`💌 Care pulse logged for ${target}`);
}
renderV34CircleModal();
}
function _v34StartCoopTick(){
if(_v34Coop.tickTid)return;
_v34Coop.tickTid=setInterval(()=>{
const sec=(Date.now()/1000)%14;
const nextPhase=sec<4?'inhale':(sec<8?'hold':'exhale');
_v34Coop.orbPhase=nextPhase;
const orb=document.getElementById('v34CoopOrb');
if(orb){orb.className='v34-coop-orb '+nextPhase;}
const phLbl=document.getElementById('v34CoopPhaseLbl');
if(phLbl){
phLbl.textContent=nextPhase==='inhale'?'Inhale slowly · 4s':(nextPhase==='hold'?'Hold gently · 4s':'Long exhale · 6s');
}
const tmEl=document.getElementById('v34CoopTimerLbl');
if(tmEl&&_v34Coop.focusEndMs>0){
const rem=Math.max(0,Math.ceil((_v34Coop.focusEndMs-Date.now())/1000));
const mm=String(Math.floor(rem/60)).padStart(2,'0'),ss=String(rem%60).padStart(2,'0');
tmEl.textContent=rem>0?`${mm}:${ss}`:'00:00 · Complete 🎉';
if(rem===0){_v34Coop.focusEndMs=0;tactileTick('milestone');}
}
},250);
}
function _v34StopCoopTick(){
if(_v34Coop.tickTid){clearInterval(_v34Coop.tickTid);_v34Coop.tickTid=null;}
}
async function _v34HandleIncomingCoopRaw(rawText){
const c=ensureV34CircleState();
try{
const msg=await v34DecryptEnvelope(rawText,c.passphrase);
if(!msg||!msg.kind)return;
if(msg.from)_v34Coop.peerName=scrubUserText(msg.from).slice(0,28)||'Trusted Peer';
if(msg.kind==='mode'&&['focus','breathe','pardner'].includes(msg.val)){
c.roomMode=msg.val;
_v34PushFeed(_v34Coop.peerName,`Switched Co-Op Room to ${msg.val}`,'peer');
}else if(msg.kind==='focus_start'){
_v34Coop.focusEndMs=Number(msg.endMs)||(Date.now()+25*60000);
c.roomMode='focus';
_v34StartCoopTick();
_v34PushFeed(_v34Coop.peerName,'🎯 Started synced 25m Co-Op Focus Sprint','peer');
}else if(msg.kind==='pulse'){
_v34PushFeed(_v34Coop.peerName,scrubUserText(msg.val||'🌿 Presence pulse').slice(0,180),'peer');
tactileTick('breathe');
}else if(msg.kind==='hello'){
_v34PushFeed(_v34Coop.peerName,'🫧 Joined encrypted Co-Op Room','peer');
}
_v34RefreshIfOpen();
}catch(_){
_v34PushFeed('Security','⚠️ Ignored packet with non-matching Circle Passphrase','peer');
_v34RefreshIfOpen();
}
}
function _v34BindDataChannel(dc){
_v34Coop.dc=dc;
dc.onopen=()=>{
_v34Coop.connected=true;_v34Coop.transport='webrtc';
_v34StartCoopTick();
v34SendCoopSignal('hello','connected');
renderAll();_v34RefreshIfOpen();
showToast('🫧 Encrypted P2P Co-Op Room connected');
};
dc.onclose=()=>{
if(_v34Coop.transport==='webrtc'){_v34Coop.connected=false;_v34Coop.transport='none';_v34StopCoopTick();renderAll();_v34RefreshIfOpen();}
};
dc.onmessage=ev=>{if(typeof ev.data==='string')_v34HandleIncomingCoopRaw(ev.data);};
}
function _v34WaitIce(pc){
return new Promise(resolve=>{
if(pc.iceGatheringState==='complete'){resolve();return;}
const done=()=>{pc.removeEventListener('icegatheringstatechange',onChg);clearTimeout(t);resolve();};
const onChg=()=>{if(pc.iceGatheringState==='complete')done();};
const t=setTimeout(done,1800);
pc.addEventListener('icegatheringstatechange',onChg);
});
}
async function v34StartCoopHost(){
if(typeof RTCPeerConnection==='undefined'){showToast('Direct live room unavailable here — use Local Room or Private Check-In');return;}
v34CloseCoopRoom(true);
try{
const ice=isAppOffline()?[]:[{urls:'stun:stun.l.google.com:19302'}];
const pc=new RTCPeerConnection({iceServers:ice});
_v34Coop.pc=pc;_v34Coop.role='host';
_v34BindDataChannel(pc.createDataChannel('morndel-coop-v34',{ordered:true}));
const offer=await pc.createOffer();
await pc.setLocalDescription(offer);
await _v34WaitIce(pc);
const tok='MDOFFER:'+_v34B64UrlEnc(new TextEncoder().encode(JSON.stringify(pc.localDescription)));
_v34Coop.localOffer=tok;
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(tok).catch(()=>{});
tactileTick('done');
renderV34CircleModal();
showToast('🫧 Room Offer copied — send to your partner, then paste their Answer');
}catch(e){
showToast('Could not start P2P offer — try Local Co-Op Room');
}
}
async function v34JoinCoopAsGuest(){
const inp=document.getElementById('v34RemoteSdpInp');
const raw=(inp?.value||'').trim();
if(!raw.startsWith('MDOFFER:')){showToast('Paste a host MDOFFER: code first');return;}
if(typeof RTCPeerConnection==='undefined'){showToast('Direct live room unavailable in this browser');return;}
v34CloseCoopRoom(true);
try{
const desc=JSON.parse(new TextDecoder().decode(_v34B64UrlDec(raw.slice(8))));
const ice=isAppOffline()?[]:[{urls:'stun:stun.l.google.com:19302'}];
const pc=new RTCPeerConnection({iceServers:ice});
_v34Coop.pc=pc;_v34Coop.role='guest';
pc.ondatachannel=ev=>_v34BindDataChannel(ev.channel);
await pc.setRemoteDescription(desc);
const ans=await pc.createAnswer();
await pc.setLocalDescription(ans);
await _v34WaitIce(pc);
const tok='MDANS:'+_v34B64UrlEnc(new TextEncoder().encode(JSON.stringify(pc.localDescription)));
_v34Coop.localAnswer=tok;
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(tok).catch(()=>{});
tactileTick('done');
renderV34CircleModal();
showToast('✅ Answer code copied — send back to Host to connect live');
}catch(e){
showToast('Invalid MDOFFER: code — check you copied the full text');
}
}
async function v34CompleteCoopHost(){
const inp=document.getElementById('v34RemoteSdpInp');
const raw=(inp?.value||'').trim();
if(!raw.startsWith('MDANS:')||!_v34Coop.pc){showToast('Start a Room as Host first, then paste the MDANS: code');return;}
try{
const desc=JSON.parse(new TextDecoder().decode(_v34B64UrlDec(raw.slice(6))));
await _v34Coop.pc.setRemoteDescription(desc);
tactileTick('milestone');
showToast('🔗 Handshake accepted — establishing E2EE Co-Op link...');
}catch(e){
showToast('Could not apply Answer code');
}
}
function v34ToggleLocalCoopRoom(){
if(_v34Coop.connected&&_v34Coop.transport==='local'){v34CloseCoopRoom();return;}
v34CloseCoopRoom(true);
try{
if(typeof BroadcastChannel!=='undefined'){
const bc=new BroadcastChannel('morndel_v34_coop_local');
bc.onmessage=ev=>{if(ev?.data&&ev.data.sender!==_mdTabInstanceId&&typeof ev.data.env==='string')_v34HandleIncomingCoopRaw(ev.data.env);};
_v34Coop.bc=bc;
}
_v34Coop.connected=true;_v34Coop.transport='local';_v34Coop.role='host';_v34Coop.peerName='Same-Device Co-Op';
_v34StartCoopTick();
_v34PushFeed('System','🫧 Local E2EE Co-Op Room active — open MORNDEL in a second tab or invite a partner via WebRTC','me');
tactileTick('done');
renderAll();renderV34CircleModal();
showToast('🫧 Private Local Room is live');
}catch(e){showToast('Local room unavailable');}
}
function v34CloseCoopRoom(silent=false){
try{if(_v34Coop.dc)_v34Coop.dc.close();}catch(_){}
try{if(_v34Coop.pc)_v34Coop.pc.close();}catch(_){}
try{if(_v34Coop.bc)_v34Coop.bc.close();}catch(_){}
_v34Coop.dc=null;_v34Coop.pc=null;_v34Coop.bc=null;
_v34Coop.connected=false;_v34Coop.transport='none';_v34Coop.localOffer='';_v34Coop.localAnswer='';
_v34StopCoopTick();
if(!silent){renderAll();renderV34CircleModal();showToast('Closed Co-Op Room');}
}
async function v34SendCoopSignal(kind,val=''){
const c=ensureV34CircleState();
const myName=scrubUserText(state.userName||state.profileName||'You').trim().slice(0,28)||'You';
let payload={kind,val,from:myName,ts:Date.now()};
if(kind==='focus_start'){
_v34Coop.focusEndMs=Date.now()+25*60000;
payload.endMs=_v34Coop.focusEndMs;
_v34StartCoopTick();
_v34PushFeed('You','🎯 Started synced 25m Co-Op Focus Sprint','me');
}else if(kind==='pulse'){
_v34PushFeed('You',val,'me');
}
try{
const env=await v34EncryptEnvelope(payload,c.passphrase);
if(_v34Coop.dc&&_v34Coop.dc.readyState==='open')_v34Coop.dc.send(env);
if(_v34Coop.bc)_v34Coop.bc.postMessage({sender:_mdTabInstanceId,env});
}catch(_){}
tactileTick('tap');
_v34RefreshIfOpen();
}
function v34SaveCirclePassphrase(){
const c=ensureV34CircleState();
const inp=document.getElementById('v34PassInp');
const val=String(inp?.value||'').trim();
if(val.length<6){showToast('Use at least 6 characters for your Circle Passphrase');return;}
c.passphrase=val.slice(0,64);
_v34Coop.sasCode=v34ComputeSasSync(c.passphrase);
saveState();renderV34CircleModal();
showToast(`🔐 Circle E2EE key updated · Safety Code ${_v34Coop.sasCode}`);
}
function v34RotateCirclePassphrase(){
const c=ensureV34CircleState();
c.passphrase=_v34GenSecret(16);
_v34Coop.sasCode=v34ComputeSasSync(c.passphrase);
tactileTick('done');
saveState();renderV34CircleModal();
showToast(`🔄 New Circle Passphrase created · Code ${_v34Coop.sasCode}`);
}
function v34TogglePrivacy(key){
const c=ensureV34CircleState();
if(key==='hideMoney'){showToast('🛡️ Financial balances are permanently hidden from Circle shares');return;}
if(key in c.privacy){c.privacy[key]=!c.privacy[key];tactileTick('tap');saveState();renderV34CircleModal();}
}
function v34ClearRoomFeed(){
const c=ensureV34CircleState();
c.feed=[];tactileTick('tap');saveState();renderV34CircleModal();showToast('🧹 Circle room feed cleared');
}
function openV34CircleModal(tabId){
if(tabId)_v34Coop.tab=tabId;
tactileTick('tap');
renderV34CircleModal();
}
function renderV34CircleModal(){
const c=ensureV34CircleState(),tab=_v34Coop.tab||'circle';
const pairSeed=_v34Coop.localOffer||_v34Coop.localAnswer||_v34Coop.lastToken||c.passphrase;
const matrixSvg=typeof _renderPairingMatrixSvg==='function'?_renderPairingMatrixSvg(pairSeed):'';
let body='';
if(tab==='circle'){
const memHtml=c.members.length
?`<div class="v34-circle-grid">${c.members.map(m=>`<div class="v34-member-card"><div class="between"><div class="row" style="gap:8px;min-width:0"><span class="v34-avatar">${m.avatar||'🫂'}</span><div style="min-width:0"><div style="font-size:13.2px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.name)}</div><div style="font-size:10.8px;color:var(--text-muted)">${esc(m.relLabel||'Trusted')} ${m.pactLabel?'· '+esc(m.pactLabel):''}</div></div></div><button type="button" class="btn btn-icon btn-ghost" data-action="d1055" data-a0="${esc(m.id)}" title="Remove">✕</button></div><div class="row" style="gap:5px"><span class="badge b-green">${m.lastMoodIcon||'🌿'} ${esc(m.lastMood||'Steady')}</span><span class="badge b-muted mono">🔥 ${Number(m.streak)||1}d</span></div>${m.lastNote?`<div style="font-size:11.6px;color:var(--text-soft);line-height:1.38">${esc(m.lastNote)}</div>`:''}<div class="row" style="gap:5px;padding-top:4px;border-top:1px solid var(--border)"><button type="button" class="btn btn-sm btn-soft" data-action="d1056" data-a0="${esc(m.id)}" data-a1="warmth">🌿 Warmth</button><button type="button" class="btn btn-sm" data-action="d1056" data-a0="${esc(m.id)}" data-a1="tea">☕ Tea/Walk</button></div></div>`).join('')}</div>`
:`<div class="we-callout">Add up to 12 close people (partner, family, friends, or Pardner group). Everything stays encrypted on your device — zero social feeds, zero servers.</div>`;
body=`<div class="stack" style="gap:10px">`
+`<div class="v16-card accent"><div class="between"><b style="font-size:12.6px">➕ Add to Trusted Circle (${c.members.length}/12)</b><span class="v34-sas-pill">🛡️ Code ${esc(_v34Coop.sasCode)}</span></div><div class="qa-form-grid qa-cols-3"><input id="v34MemNameInp" class="input input-sm" placeholder="Name or nickname" maxlength="32"><select id="v34MemRelSel" class="select select-sm">${V34_RELATIONS.map(r=>`<option value="${r.id}">${r.icon} ${esc(r.label)}</option>`).join('')}</select><input id="v34MemPactInp" class="input input-sm" placeholder="Shared habit / Pardner (optional)" maxlength="48"></div><div class="between"><span style="font-size:11.2px;color:var(--text-muted)">Stored only locally on this device</span><button type="button" class="btn btn-sm btn-primary" data-action="d1054">+ Add Trusted Person</button></div></div>`
+memHtml
+`<div class="v16-card green"><b style="font-size:12.6px">🔐 Private Check-In Code</b><div class="qa-inline-bar"><input id="v34ShareNoteInp" class="input input-sm" placeholder="Optional calm note (e.g. Steady afternoon, free for tea Sunday)" maxlength="140"><button type="button" class="btn btn-sm btn-primary" data-action="d1057">🔐 Create &amp; Copy Token</button></div>`
+(_v34Coop.lastToken?`<div class="v16-qr-wrap">${matrixSvg}<div style="flex:1;min-width:180px" class="stack"><span style="font-size:11px;font-weight:800;color:var(--green)">Encrypted Token Ready — paste into WhatsApp, SMS or Signal:</span><textarea class="v34-token-box" readonly>${esc(_v34Coop.lastToken)}</textarea></div></div>`:'')
+`<div class="qa-inline-bar"><input id="v34ImportTokInp" class="input input-sm mono" placeholder="Paste friend’s MD34:... encrypted token here"><button type="button" class="btn btn-sm btn-soft" data-action="d1058">🔓 Decrypt &amp; Update</button></div></div>`
+`</div>`;
}else if(tab==='coop'){
const activeMode=V34_COOP_MODES.find(m=>m.id===c.roomMode)||V34_COOP_MODES[0];
const feedHtml=c.feed.length
?`<div class="v34-feed">${c.feed.slice(0,14).map(f=>`<div class="v34-msg ${f.kind==='peer'?'peer':'me'}"><div><b>${esc(f.from)}:</b> ${esc(f.text)}</div><span class="mono" style="font-size:10px;opacity:.65;white-space:nowrap">${new Date(f.ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span></div>`).join('')}</div>`
:`<div style="font-size:11.6px;color:var(--text-muted);text-align:center;padding:8px">No pulses in this room yet — tap a gentle presence pulse below.</div>`;
body=`<div class="stack" style="gap:10px">`
+`<div class="between"><div class="row" style="gap:6px"><span class="badge ${_v34Coop.connected?'b-green':'b-muted'}">${_v34Coop.connected?('● Live ('+_v34Coop.transport.toUpperCase()+')'):'○ Standby'}</span><span class="v34-sas-pill">🔐 Private · ${esc(_v34Coop.sasCode)}</span></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm ${_v34Coop.connected&&_v34Coop.transport==='local'?'btn-rose':'btn-soft'}" data-action="d1061">${_v34Coop.connected&&_v34Coop.transport==='local'?'■ Stop Local Room':'🫧 Instant Local Room'}</button>${_v34Coop.connected?`<button type="button" class="btn btn-sm btn-rose" data-action="d1062">✕ Disconnect</button>`:''}</div></div>`
+`<div class="grid-3">${V34_COOP_MODES.map(m=>`<button type="button" class="v32-ritual-card" style="--r-col:${c.roomMode===m.id?'var(--accent)':'var(--border-strong)'};${c.roomMode===m.id?'background:var(--accent-soft);border-color:var(--accent)':''}" data-action="d1064" data-a0="${m.id}"><b>${m.icon} ${esc(m.title)}</b><span>${esc(m.sub)}</span></button>`).join('')}</div>`
+`<div class="v34-room-stage">${c.roomMode==='breathe'?`<div id="v34CoopOrb" class="v34-coop-orb ${_v34Coop.orbPhase}"></div><div id="v34CoopPhaseLbl" style="font-size:14px;font-weight:900">Synchronized 4-4-6 Co-Breathe</div><div style="font-size:11.6px;color:var(--text-soft)">Shared epoch clock keeps both devices breathing in exact calm rhythm</div>`:(c.roomMode==='focus'?`<div id="v34CoopTimerLbl" class="mono" style="font-size:30px;font-weight:950;color:var(--accent)">${_v34Coop.focusEndMs>0?'Running...':'25:00'}</div><div style="font-size:12px;color:var(--text-soft)">Silent Co-Op Focus Sprint — start once to sync both devices</div><button type="button" class="btn btn-sm btn-primary" data-action="d1063" data-a0="focus_start">▶ Start Synced 25m Sprint</button>`:`<div style="font-size:22px;font-weight:900">💷 Pardner &amp; Household Peace Check</div><div style="font-size:12px;color:var(--text-soft)">Confirm cycle progress privately — financial balances are never transmitted</div><button type="button" class="btn btn-sm btn-primary" data-action="d1063" data-a0="pulse" data-a1="💷 Pardner cycle tick complete — on track">✅ Broadcast Cycle Tick</button>`)}<div class="row" style="justify-content:center;gap:5px;padding-top:4px">${V34_COOP_PULSES.map(p=>`<button type="button" class="v32-mood-pill" data-action="d1063" data-a0="pulse" data-a1="${esc(p.txt)}">${esc(p.txt)}</button>`).join('')}</div></div>`
+feedHtml
+`<div class="v16-card indigo"><b style="font-size:12.4px">📡 Direct Device Pairing</b><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-primary" data-action="d1059">1. Host: Create Room Offer</button><button type="button" class="btn btn-sm btn-soft" data-action="d1060" data-a0="guest">2. Guest: Paste Offer → Create Answer</button><button type="button" class="btn btn-sm" data-action="d1060" data-a0="complete">3. Host: Paste Answer → Connect</button></div><textarea id="v34RemoteSdpInp" class="v34-token-box" placeholder="Paste your partner’s pairing code here"></textarea>${(_v34Coop.localOffer||_v34Coop.localAnswer)?`<div class="v16-qr-wrap">${matrixSvg}<div style="flex:1;min-width:180px" class="stack"><span style="font-size:11px;font-weight:850;color:var(--accent)">Your pairing code — copied to clipboard:</span><textarea class="v34-token-box" readonly>${esc(_v34Coop.localOffer||_v34Coop.localAnswer)}</textarea></div></div>`:''}</div>`
+`</div>`;
}else{
body=`<div class="stack" style="gap:10px">`
+`<div class="v16-card green"><div class="between"><b style="font-size:12.8px">🔐 Private Circle Passphrase</b><span class="v34-sas-pill">Code ${esc(_v34Coop.sasCode)}</span></div><div style="font-size:11.8px;color:var(--text-soft)">Both devices enter the same Circle Passphrase to verify identity and decrypt messages. Compare the 8-character code together to verify your private connection.</div><div class="qa-inline-bar"><input id="v34PassInp" class="input input-sm mono" value="${esc(c.passphrase)}" maxlength="64"><button type="button" class="btn btn-sm btn-primary" data-action="d1065" data-a0="save">Save Key</button><button type="button" class="btn btn-sm btn-soft" data-action="d1065" data-a0="rotate">🔄 Rotate 128-bit</button></div></div>`
+`<div class="v16-card"><b style="font-size:12.6px">🛡️ Granular Share Guardrails</b><div class="stack" style="gap:7px">`
+`<div class="between"><span style="font-size:12.4px">🌿 Share Today’s Energy / Mood label</span><button type="button" class="btn btn-sm ${c.privacy.shareMood?'btn-soft':''}" data-action="d1065" data-a0="priv" data-a1="shareMood">${c.privacy.shareMood?'ON':'OFF'}</button></div>`
+`<div class="between"><span style="font-size:12.4px">🔥 Share Focus Streak count</span><button type="button" class="btn btn-sm ${c.privacy.shareStreak?'btn-soft':''}" data-action="d1065" data-a0="priv" data-a1="shareStreak">${c.privacy.shareStreak?'ON':'OFF'}</button></div>`
+`<div class="between"><span style="font-size:12.4px">💷 Include Pardner cycle completion tick</span><button type="button" class="btn btn-sm ${c.privacy.sharePardner?'btn-soft':''}" data-action="d1065" data-a0="priv" data-a1="sharePardner">${c.privacy.sharePardner?'ON':'OFF'}</button></div>`
+`<div class="between"><span style="font-size:12.4px">🔒 Strictly hide bank balances, bills &amp; private notes</span><button type="button" class="btn btn-sm btn-soft" data-action="d1065" data-a0="priv" data-a1="hideMoney">LOCKED ON</button></div>`
+`</div></div>`
+`<div class="between"><span style="font-size:11.6px;color:var(--text-muted)">Zero cloud storage · Respects Offline mode automatically</span><button type="button" class="btn btn-sm btn-rose" data-action="d1065" data-a0="clear">🧹 Clear Room History</button></div>`
+`</div>`;
}
const html=`<div id="v34CircleRoot" class="stack" style="gap:11px">`
+`<div class="between"><div><div class="card-title">🫂 Trusted Circle &amp; Co-Op Companion Rooms</div><div class="card-sub">Private check-ins, calm co-breathing, focus sessions &amp; Pardner updates.</div></div><button type="button" class="btn btn-icon btn-ghost" data-action="d141" aria-label="Close">✕</button></div>`
+`<div class="v34-tabs" role="tablist"><button type="button" class="v34-tab-btn ${tab==='circle'?'active':''}" data-action="d1053" data-a0="circle">🫂 Circle (${c.members.length})</button><button type="button" class="v34-tab-btn ${tab==='coop'?'active':''}" data-action="d1053" data-a0="coop">🫧 Co-Op Room${_v34Coop.connected?' ●':''}</button><button type="button" class="v34-tab-btn ${tab==='safety'?'active':''}" data-action="d1053" data-a0="safety">🛡️ Safety &amp; E2EE</button></div>`
+body
+`</div>`;
openModal(html,{inPlace:true});
if(tab==='coop'&&(_v34Coop.connected||c.roomMode==='breathe'))_v34StartCoopTick();
}


// === MORNDEL v35.0.0 — ANDROID 16 HOME-SCREEN WIDGET LIVE SYNC & QUICK-TILE COMPANION CONTROLS ===
function v35RequestPinAndroidWidget(){
const br=getAndroidBridge();
syncAndroidWidgetSnapshot();
if(br&&typeof br.requestPinWidget==='function'){
try{
const ok=br.requestPinWidget();
showToast(ok?'📲 Android Home-Screen Widget prompt opened':'Long-press your Home Screen → Widgets → MORNDEL');
return;
}catch(_){}
}
showToast('📲 Long-press your Home Screen → Widgets → MORNDEL to pin');
}
function v35RequestAddQuickTile(tileKey){
const br=getAndroidBridge();
syncAndroidWidgetSnapshot();
if(br&&typeof br.requestAddQuickTile==='function'){
try{
const ok=br.requestAddQuickTile(String(tileKey||'focus'));
showToast(ok?'⚡ Quick Settings Tile prompt opened':'Swipe down Quick Settings → Edit → drag MORNDEL tile');
return;
}catch(_){}
}
showToast('⚡ Quick Settings Tiles are available in the mobile app');
}
function v35ForceLiveSurfaceSync(){
syncAndroidWidgetSnapshot();
tactileTick('done');
renderV35AndroidSurfaceModal();
showToast('🔄 Home-screen widget refreshed');
}
function openV35AndroidSurfaceModal(){
tactileTick('tap');
syncAndroidWidgetSnapshot();
renderV35AndroidSurfaceModal();
}
function renderV35AndroidSurfaceModal(){
const snap=typeof buildV35AndroidWidgetSnapshot==='function'?buildV35AndroidWidgetSnapshot():{priorityTop:'Tap to set Deep focus',nextEvent:'Today is clear',timerLabel:'Timer Ready',companionScore:75,moodIcon:'🌿',moodLabel:'Steady',streakDays:1,audioPlaying:false,audioTitle:'Audio Ready',circleCount:0,coopLive:false,safeDaily:'',updatedClock:'--:--'};
const isAndroid=typeof isNativeAndroidApp==='function'&&isNativeAndroidApp();
const tiles=[
{key:'focus',icon:'🎯',title:'Deep focus',sub:snap.timerRunning?`⏱ ${snap.timerLabel}`:`Score ${snap.companionScore}/100`,on:snap.timerRunning||snap.priorityCount>0,act:'priority_now'},
{key:'breathe',icon:'🌬️',title:'Calm Reset',sub:`${snap.moodIcon} ${snap.moodLabel} · 🔥 ${snap.streakDays}d`,on:false,act:'breathe'},
{key:'audio',icon:'📻',title:'MORNDEL Audio',sub:snap.audioPlaying?`▶ ${snap.audioTitle}`:'Tap to play/pause',on:snap.audioPlaying,act:'audio_toggle'}
];
const html=`<div id="v35SurfaceRoot" class="stack" style="gap:12px">`
+`<div class="between"><div><div class="card-title">📲 Home-Screen Widget &amp; Quick Tiles</div><div class="card-sub">Keep your Priority, Audio, and Calm Breathing one tap away on your home screen.</div></div><button type="button" class="btn btn-icon btn-ghost" data-action="d141" aria-label="Close">✕</button></div>`
+`<div class="v35-widget-preview" role="region" aria-label="Live Android 16 Glance Widget Preview">`
+`<div class="between"><div class="row" style="gap:6px"><span style="font-size:12px;font-weight:950;letter-spacing:.05em;color:#00f5c8">MORNDEL</span><span class="badge b-green mono">${snap.companionScore}/100</span><span class="badge b-muted">${snap.moodIcon} ${esc(snap.moodLabel)}</span></div><span class="mono" style="font-size:10.5px;opacity:.7">Synced ${esc(snap.updatedClock)}</span></div>`
+`<div class="v35-wp-hero"><div style="font-size:14.5px;font-weight:900;line-height:1.22">${esc(snap.priorityTop)}</div><div style="font-size:11.6px;color:#b8cbe0">${esc(snap.nextEvent)}</div></div>`
+`<div class="v35-wp-dock">`
+`<button type="button" class="v35-wp-pill" data-action="d1069" data-a0="timer">⏱ ${esc(snap.timerLabel)}</button>`
+`<button type="button" class="v35-wp-pill" data-action="d1069" data-a0="breathe">🌬️ Reset</button>`
+`<button type="button" class="v35-wp-pill" data-action="d1069" data-a0="audio_toggle">${snap.audioPlaying?'⏸':'▶'} Audio</button>`
+`<button type="button" class="v35-wp-pill" data-action="d1069" data-a0="circle">🫂 ${snap.coopLive?'Live':(snap.circleCount?snap.circleCount+' Circle':'Circle')}</button>`
+`</div>`
+`<div class="between" style="font-size:11px;color:#94a8c7"><span>🔥 ${snap.streakDays}d streak${snap.safeDaily?' · '+esc(snap.safeDaily):''}</span><span>${state.privacyBlur?'🛡️ Money hidden on widget':'👁️ Privacy Blur off'}</span></div>`
+`</div>`
+`<div><div class="between" style="margin-bottom:6px"><span style="font-size:11.2px;font-weight:850;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted)">3 Quick Settings Shortcut Tiles</span><span class="badge ${isAndroid?'b-green':'b-muted'}">${isAndroid?'Device Ready':'Live Web Preview'}</span></div>`
+`<div class="v35-tile-grid">${tiles.map(t=>`<div class="v35-qs-tile ${t.on?'on':''}"><div class="between" style="width:100%"><b>${t.icon} ${esc(t.title)}</b><span class="badge ${t.on?'b-accent':'b-muted'}">${t.on?'Active':'Ready'}</span></div><div style="font-size:11.4px;color:var(--text-soft)">${esc(t.sub)}</div><div class="row" style="gap:5px;margin-top:4px;width:100%"><button type="button" class="btn btn-sm btn-soft" style="flex:1" data-action="d1068" data-a0="${t.key}">+ Pin Tile</button><button type="button" class="btn btn-sm" data-action="d1069" data-a0="${t.act}">Test</button></div></div>`).join('')}</div></div>`
+`<div class="between" style="padding-top:4px;border-top:1px solid var(--border)"><button type="button" class="btn btn-sm btn-primary" data-action="d1067">📲 Pin Home-Screen Widget</button><button type="button" class="btn btn-sm btn-soft" data-action="d1069" data-a0="sync">🔄 Sync Now</button></div>`
+`</div>`;
openModal(html,{inPlace:true});
}
