/* MORNDEL v36.5.0 Zero-Drift 6-App Commercial Suite Engine */
(function installMorndelSuiteEngine(CFG){
  if(!CFG||CFG.isFlagship)return;
  const _origNav=navigateTo;
  const _origCalmHub=navigateToCalmHub;
  const _origRenderNavs=renderNavs;
  const _origCompass=renderSpatialCompass;
  const _origStep=stepSpace;
  const _origBoot=bootMorndelApp;
  const _allowedTabs=new Set(CFG.allowedTabs||[]);
  const _allowedToday=new Set(CFG.allowedTodaySubs||[]);
  const _navItems=Array.isArray(CFG.navItems)?CFG.navItems:[];
  const _suiteApps=[
    {id:'audio',icon:'🎧',name:'MORNDEL Audio',pkg:'uk.morndel.audio',desc:'Radio, Live Grabber, AI Song Maker, Sample Slicer, Jam Pad, 10-Band EQ & Comms'},
    {id:'plan',icon:'🧠',name:'MORNDEL Plan',pkg:'uk.morndel.plan',desc:'Focus Mode, 9^9 Working Memory Planner, Calendar, 28-Tone Alarms & Habits'},
    {id:'studio',icon:'🎨',name:'MORNDEL Studio',pkg:'uk.morndel.studio',desc:'Encrypted Notepad, Spatial Drag-Drop Media Mind-Maps & Clean-Canvas Sketchpad'},
    {id:'games',icon:'🎮',name:'MORNDEL Games',pkg:'uk.morndel.games',desc:'22-Activity AV Detox Lounge, 6 Mindful Arcade Games & Live XP/Rank Progression'},
    {id:'money',icon:'💷',name:'MORNDEL Money',pkg:'uk.morndel.money',desc:'Cashflow Ledger, 90-Day Trough Radar, Bank CSV/OFX, Debt Shield, Pardner & FX'},
    {id:'reset',icon:'🌿',name:'MORNDEL Reset',pkg:'uk.morndel.reset',desc:'8-Zone Somatic Body Map, Pulse Check-In, Trusted Circle Co-Breathing & Relax Room'},
    {id:'one',icon:'⚡',name:'MORNDEL One',pkg:'uk.morndel.app',desc:'Complete All-in-One Flagship SuperApp with Unified Encrypted Vault'}
  ];

  // Cross-Suite Live Mesh (syncs Theme, 45-Locale i18n, Quiet Night & Simple/Full Mode across open sibling apps)
  let _suiteMesh=null;
  try{
    if('BroadcastChannel' in window){
      _suiteMesh=new BroadcastChannel('morndel_suite_mesh_v1');
      _suiteMesh.onmessage=function(ev){
        const msg=ev&&ev.data;
        if(!msg||msg.from===CFG.id||msg.type!=='SUITE_PREFS_SYNC')return;
        let changed=false;
        if(msg.theme&&state.theme!==msg.theme){state.theme=msg.theme;changed=true;}
        if(typeof msg.quietNightMode==='boolean'&&state.quietNightMode!==msg.quietNightMode){state.quietNightMode=msg.quietNightMode;changed=true;}
        if(typeof msg.stillness==='boolean'&&state.stillness!==msg.stillness){state.stillness=msg.stillness;changed=true;}
        let langChanged=false;
        if(typeof msg.userLanguage==='string'&&state.userLanguage!==msg.userLanguage){state.userLanguage=msg.userLanguage;langChanged=true;changed=true;}
        if(changed){
          if(langChanged&&typeof setAppLanguage==='function'){setAppLanguage(msg.userLanguage||'en-GB',{bypassLock:true,syncCulture:false});}
          applyPrefs();saveState(false);renderAll();showToast(`⚡ Synced display prefs from ${msg.fromName||'MORNDEL Suite'}`);
        }
      };
    }
  }catch(_){}

  window.__broadcastMorndelSuitePrefs=function(){
    if(!_suiteMesh){showToast('ℹ️ Open sibling MORNDEL apps in the same browser to sync prefs live');return;}
    try{
      _suiteMesh.postMessage({
        type:'SUITE_PREFS_SYNC',
        from:CFG.id,
        fromName:CFG.name,
        theme:state.theme||'obsidian',
        quietNightMode:!!state.quietNightMode,
        stillness:!!state.stillness,
        userLanguage:state.userLanguage||''
      });
      showToast('⚡ Synced theme, language & comfort prefs across open MORNDEL Suite apps');
    }catch(_){}
  };

  window.__launchMorndelSuiteApp=function(targetId){
    if(!targetId||targetId===CFG.id){closeModal();return;}
    const target=_suiteApps.find(a=>a.id===targetId);
    if(!target)return;
    const href=String(window.location.href||'');
    if(/\/apps\/[a-z]+\/index\.html/i.test(href)){
      window.location.href=`../${targetId}/index.html`;
      return;
    }
    const cap=targetId.charAt(0).toUpperCase()+targetId.slice(1);
    const fileHint=targetId==='one'?'MORNDEL-v36.4.0-Baseline.html':`MORNDEL-${cap}-v36.5.0.html`;
    closeModal();
    showToast(`🚀 Open ${fileHint} (Android: ${target.pkg})`);
  };

  window.__exportMorndelStudioBundle=function(){
    try{
      const notes=Array.isArray(state.notes)?state.notes:[];
      const mm=(state.mindMap&&Array.isArray(state.mindMap.nodes))?state.mindMap.nodes:[];
      const lines=[`# MORNDEL Studio Export — ${new Date().toISOString().slice(0,10)}`,'',`## Notes (${notes.length})`,''];
      for(const n of notes){
        lines.push(`### ${n.title||'Untitled Note'}`);
        if(n.updatedAt)lines.push(`_Updated: ${n.updatedAt}_`);
        lines.push('',String(n.body||n.text||'').trim(),'');
      }
      lines.push(`## Mind-Map Ideas (${mm.length})`,'');
      for(const nd of mm){lines.push(`- ${nd.label||nd.text||'Node'}`);}
      const blob=new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;a.download=`MORNDEL-Studio-Export-${todayISO()}.md`;
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      showToast(`📦 Exported ${notes.length} notes & ${mm.length} mind-map nodes (.md)`);
    }catch(e){showToast('⚠️ Studio export failed');}
  };

  window.__openMorndelSuiteSwitcher=function(){
    const actCount=Object.keys(__MD_ACTIONS||{}).length;
    const cards=_suiteApps.map(a=>{
      const isCur=a.id===CFG.id;
      return `<button type="button" class="suite-app-tile ${isCur?'current':''}" data-action="act_suite_launch" data-a0="${a.id}"><div class="between" style="width:100%"><strong style="font-size:13.5px">${a.icon} ${esc(a.name)}</strong><span class="badge ${isCur?'b-green':'b-muted'} mono">${isCur?'ACTIVE':esc(a.pkg)}</span></div><span style="font-size:11.6px;color:var(--text-soft);line-height:1.38">${esc(a.desc)}</span></button>`;
    }).join('');
    openModal(
      `<div class="between mb-10"><div><div class="card-title">⚡ MORNDEL Commercial Suite v36.5.0</div><div class="card-sub">Zero-Drift 6-App Architecture · Isolated Local Storage · Unified AES-256-GCM Vault Portability</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
      +`<div class="suite-mesh-bar mb-10"><div class="stack" style="gap:2px"><strong style="font-size:12.4px">${esc(CFG.name)} · <span class="mono">${esc(CFG.packageId)}</span></strong><span style="font-size:11.2px;color:var(--text-soft)">Namespace: <code class="mono">${esc(CFG.storagePrefix)}_v8</code> · Engine: <code class="mono">${actCount} actions</code> · Strict SHA-256 CSP</span></div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="act_suite_mesh_sync">🔄 Sync Prefs</button><button type="button" class="btn btn-sm btn-primary" data-action="d544">🔐 Portable Vault</button></div></div>`
      +`<div class="suite-switcher-grid">${cards}</div>`
    );
  };

  function _siblingLabel(tabId,subId){
    if(tabId==='audio')return 'MORNDEL Audio';
    if(tabId==='money')return 'MORNDEL Money';
    if(tabId==='studio')return 'MORNDEL Studio';
    if(tabId==='games')return 'MORNDEL Games';
    if(tabId==='today'&&(subId==='body'||subId==='pulse'||subId==='lounge'))return 'MORNDEL Reset';
    if(tabId==='calendar'||tabId==='orbit'||tabId==='today')return 'MORNDEL Plan';
    return 'MORNDEL One';
  }

  function _isAllowed(tabId,subId){
    if(!_allowedTabs.has(tabId))return false;
    if(tabId==='today'&&_allowedToday.size>0){
      const s=subId||state.todaySub||CFG.defaultSub;
      if(!_allowedToday.has(s))return false;
    }
    return true;
  }

  function _enforceScope(){
    if(!_isAllowed(state.activeTab,state.todaySub)){
      state.activeTab=CFG.defaultTab;
      if(CFG.defaultTab==='today'&&CFG.defaultSub)state.todaySub=CFG.defaultSub;
      else if(CFG.defaultTab==='audio'&&CFG.defaultSub)state.audioSub=CFG.defaultSub;
      else if(CFG.defaultTab==='money'&&CFG.defaultSub)state.moneySub=CFG.defaultSub;
      else if(CFG.defaultTab==='studio'&&CFG.defaultSub)state.studioSub=CFG.defaultSub;
      else if(CFG.defaultTab==='games'){state.gamesPane='lounge';}
      else if(CFG.defaultTab==='calendar'&&CFG.defaultSub&&state.calendar)state.calendar.sub=CFG.defaultSub;
    }
  }

  function _activeNavId(){
    const t=state.activeTab||CFG.defaultTab;
    if(t==='orbit')return 'orbit';
    if(t==='audio')return state.audioSub||'radio';
    if(t==='money')return state.moneySub||'cashflow';
    if(t==='studio')return state.studioSub||'notepad';
    if(t==='calendar')return (state.calendar&&state.calendar.sub==='alarms')?'alarms':'calendar';
    if(t==='games')return state.gamesPane==='puzzles'?(state.gamesSub||'2048'):'lounge';
    if(t==='today')return state.todaySub||CFG.defaultSub;
    return _navItems[0]?_navItems[0].id:'';
  }

  function _applySuiteChrome(){
    document.documentElement.setAttribute('data-suite-app',CFG.id);
    if(CFG.name)document.title=CFG.name;
    const bt=document.querySelector('.brand-title');
    if(bt&&CFG.name)bt.textContent=CFG.name;
    const orb=document.querySelector('.brand-orb');
    if(orb)orb.classList.add('brand-orb-suite-ring');
    if(!CFG.showFocusTools){
      const fb=document.getElementById('focusTabToggleBtn');
      const pb=document.getElementById('priorityNowTopBtn');
      if(fb)fb.style.display='none';
      if(pb)pb.style.display='none';
    }
    if(!CFG.showQuickAdd){
      const qa=document.getElementById('topQuickAddBtn');
      if(qa)qa.style.display='none';
    }
  }

  function _buildAppProStrip(){
    const inLite=isLiteMode();
    if(CFG.id==='audio'){
      return `<div class="suite-pro-strip">`
        +`<button type="button" class="v7-sub-chip" data-action="d799" title="Full-Screen Audio Deck">⛶ Deck</button>`
        +`<button type="button" class="v7-sub-chip" data-action="d1074" title="Open Studio Jam Pad">🥁 Jam Pad</button>`
        +(inLite?'':`<button type="button" class="v7-sub-chip" data-action="d512" title="Full-Screen AI DAW Studio">🎹 Full DAW</button>`)
        +`<button type="button" class="v7-sub-chip" data-action="act_suite_switcher" title="MORNDEL Suite Switcher (Alt+S)">⚡ Suite</button>`
        +(inLite?'':`<button type="button" class="v7-sub-chip v7-cmd-chip" data-action="d195" title="Search &amp; Quick Actions">🔍</button>`)
        +`</div>`;
    }
    if(CFG.id==='plan'){
      return `<div class="suite-pro-strip">`
        +`<button type="button" class="v7-sub-chip" data-action="d757" title="Full-Screen 9^9 Working Memory Planner">⛶ Planner</button>`
        +`<button type="button" class="v7-sub-chip" data-action="d771" data-a0="day" title="Full-Screen Calendar">📅 Full Cal</button>`
        +`<button type="button" class="v7-sub-chip" data-action="act_suite_switcher" title="MORNDEL Suite Switcher (Alt+S)">⚡ Suite</button>`
        +(inLite?'':`<button type="button" class="v7-sub-chip v7-cmd-chip" data-action="d195" title="Search &amp; Quick Actions">🔍</button>`)
        +`</div>`;
    }
    if(CFG.id==='studio'){
      const nCnt=Array.isArray(state.notes)?state.notes.length:0;
      return `<div class="suite-pro-strip">`
        +`<span class="suite-stat-pill">📝 ${nCnt}</span>`
        +`<button type="button" class="v7-sub-chip" data-action="d431" title="Create New Note">+ Note</button>`
        +`<button type="button" class="v7-sub-chip" data-action="act_suite_studio_export" title="Export Notes &amp; Ideas as Markdown">📦 Export .md</button>`
        +`<button type="button" class="v7-sub-chip" data-action="act_suite_switcher" title="MORNDEL Suite Switcher (Alt+S)">⚡ Suite</button>`
        +(inLite?'':`<button type="button" class="v7-sub-chip v7-cmd-chip" data-action="d195" title="Search &amp; Quick Actions">🔍</button>`)
        +`</div>`;
    }
    if(CFG.id==='games'){
      let xpTxt='⭐ 0 XP';
      try{
        const la=typeof ensureLoungeArcadeState==='function'?ensureLoungeArcadeState():(state.loungeArcade||{xp:0});
        const rk=typeof getV30ArcadeRank==='function'?getV30ArcadeRank(la.xp||0):null;
        xpTxt=(rk&&rk.cur)?`${rk.cur.icon||'⭐'} ${la.xp||0} XP`:`⭐ ${la.xp||0} XP`;
      }catch(_){}
      const curG=state.gamesSub||'2048';
      return `<div class="suite-pro-strip">`
        +`<span class="suite-stat-pill">${xpTxt}</span>`
        +`<button type="button" class="v7-sub-chip" data-action="act_suite_games_fs" data-a0="${esc(curG)}" title="Full-Screen Arcade">⛶ Arcade</button>`
        +`<button type="button" class="v7-sub-chip" data-action="d11" title="Toggle Quiet Night Mode">🌙 Night</button>`
        +`<button type="button" class="v7-sub-chip" data-action="act_suite_switcher" title="MORNDEL Suite Switcher (Alt+S)">⚡ Suite</button>`
        +`</div>`;
    }
    if(CFG.id==='money'){
      let pillHtml='';
      try{
        const cf=computeCashflowMetrics();
        const tr=typeof computeCashTrough90d==='function'?computeCashTrough90d():null;
        const cls=(tr&&tr.minBal<0)||cf.netThisMonth<0?'alert':(cf.healthScore<60?'warn':'');
        pillHtml=`<span class="suite-stat-pill ${cls}" title="Money Health Score &amp; 90-Day Trough">🛡️ ${cf.healthScore}/100</span>`;
      }catch(_){}
      return `<div class="suite-pro-strip">`
        +pillHtml
        +`<button type="button" class="v7-sub-chip" data-action="d938" title="Import Bank CSV / OFX / QIF">📥 CSV/OFX</button>`
        +`<button type="button" class="v7-sub-chip" data-action="d47" title="Toggle Privacy Blur">${state.privacyBlur?'🙈 Blur ON':'👁 Blur'}</button>`
        +`<button type="button" class="v7-sub-chip" data-action="act_suite_switcher" title="MORNDEL Suite Switcher (Alt+S)">⚡ Suite</button>`
        +(inLite?'':`<button type="button" class="v7-sub-chip v7-cmd-chip" data-action="d195" title="Search &amp; Quick Actions">🔍</button>`)
        +`</div>`;
    }
    if(CFG.id==='reset'){
      return `<div class="suite-pro-strip">`
        +`<button type="button" class="v7-sub-chip" data-action="act_suite_reset_reg" data-a0="sigh" title="Guided 60s Somatic Breath Regulator">🫁 Breathe</button>`
        +`<button type="button" class="v7-sub-chip" data-action="d33" title="Open Full-Screen Relax Room">🌌 Relax Room</button>`
        +`<button type="button" class="v7-sub-chip" data-action="d11" title="Toggle Quiet Night Mode">🌙 Night</button>`
        +`<button type="button" class="v7-sub-chip" data-action="act_suite_switcher" title="MORNDEL Suite Switcher (Alt+S)">⚡ Suite</button>`
        +`</div>`;
    }
    return `<div class="v7-orient-tools"><button type="button" class="v7-sub-chip" data-action="act_suite_switcher">⚡ Suite</button></div>`;
  }

  navigateTo=function(tabId,opts={}){
    const sub=opts&&opts.sub?opts.sub:'';
    if(!_isAllowed(tabId,sub)){
      showToast(`✨ Available in ${_siblingLabel(tabId,sub)} or MORNDEL One (Alt+S)`);
      return;
    }
    return _origNav(tabId,opts);
  };

  navigateToCalmHub=function(hubId){
    if(hubId==='you'){openYouSanctuaryModal();return;}
    const hit=_navItems.find(x=>x.id===hubId);
    if(hit){
      if(hit.isToggle){toggleFocusModeHub();return;}
      navigateTo(hit.tab,hit.sub?{sub:hit.sub}:{});
      return;
    }
    const mapTab=hubId==='sound'?'audio':(hubId==='reset'?'today':(hubId==='vault'?'money':(hubId==='mind'?'studio':hubId)));
    const mapSub=hubId==='reset'?'body':'';
    if(_isAllowed(mapTab,mapSub))return _origCalmHub(hubId);
    showToast(`✨ Available in ${_siblingLabel(mapTab,mapSub)} or MORNDEL One (Alt+S)`);
  };

  stepSpace=function(d){
    if(_navItems.length<=1)return;
    const cur=_activeNavId();
    const i=Math.max(0,_navItems.findIndex(x=>x.id===cur));
    const nxt=_navItems[(i+(Number(d)||1)+_navItems.length)%_navItems.length];
    if(nxt)navigateToCalmHub(nxt.id);
  };

  renderNavs=function(){
    _enforceScope();
    _origRenderNavs();
    _applySuiteChrome();
    const curId=_activeNavId();
    const inFocus=(state.activeTab==='orbit');
    const inLite=isLiteMode();
    const dn=document.getElementById('dockNav');
    if(dn){
      setTranslatedHtml(dn,_navItems.map(it=>{
        const isAct=curId===it.id;
        const ariaAttr=it.isToggle?`aria-pressed="${inFocus?'true':'false'}"`:(isAct?'aria-current="page"':'');
        if(inLite){
          return `<button type="button" class="v7-rail-btn ${isAct?'active':''}" ${ariaAttr} data-action="d969" data-a0="${it.id}"><span class="row" style="gap:12px;flex-wrap:nowrap;min-width:0"><span style="font-size:22px">${it.icon}</span><span class="v20-rail-lbl" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${it.label}</span></span>${it.isToggle?`<span class="v36-focus-pill ${inFocus?'on':''}" data-no-i18n="1">${inFocus?'ON':'OFF'}</span>`:''}</button>`;
        }
        return `<button type="button" class="v7-rail-btn ${isAct?'active':''}" ${ariaAttr} data-action="d969" data-a0="${it.id}"><span class="row" style="gap:9px;flex-wrap:nowrap;min-width:0"><span>${it.icon}</span><span class="v20-rail-lbl" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${it.label}</span></span>${it.isToggle?`<span class="row v20-rail-meta" style="gap:5px;flex-shrink:0"><span class="v36-focus-pill ${inFocus?'on':''}" data-no-i18n="1">${inFocus?'ON':'OFF'}</span></span>`:''}</button>`;
      }).join(''));
    }
    const mb=document.getElementById('mobileBar');
    if(mb){
      const mItems=_navItems.slice(0,7);
      mb.style.gridTemplateColumns=`repeat(${mItems.length},minmax(0,1fr))`;
      setTranslatedHtml(mb,mItems.map(it=>{
        const isAct=curId===it.id;
        const ariaAttr=it.isToggle?`aria-pressed="${inFocus?'true':'false'}"`:(isAct?'aria-current="page"':'');
        return `<button type="button" class="mb-btn ${isAct?'active':''}" ${ariaAttr} data-action="d969" data-a0="${it.id}"><span style="font-size:${inLite?'21px':'17px'}">${it.icon}</span><span>${it.label}</span></button>`;
      }).join(''));
    }
  };

  renderSpatialCompass=function(){
    const host=document.getElementById('spatialCompassBar');
    if(!host)return;
    if(state.activeTab==='orbit'){host.style.display='none';return;}
    host.style.display='';
    const activeItem=_navItems.find(x=>x.id===_activeNavId())||_navItems[0];
    const crumbHtml=`<span class="compass-crumb"><span>${activeItem?activeItem.icon:CFG.icon}</span><span class="compass-crumb-sub">${esc(CFG.name)} · ${esc(activeItem?activeItem.label:'')}</span></span>`;
    const toolsHtml=_buildAppProStrip();
    setTranslatedHtml(host,`${crumbHtml}${toolsHtml}<div class="hairline"><div class="hairline-fill" id="scrollHairlineFill"></div></div>`);
  };

  __MD_ACTIONS.d20=function(){navigateTo(CFG.defaultTab,{sub:CFG.defaultSub});};
  if(!CFG.showDateCalendarJump){
    __MD_ACTIONS.d922=function(){showToast(`📅 ${new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}`);};
  }
  if(!CFG.showFocusTools){
    __MD_ACTIONS.d887=function(){showToast('🧭 Deep Focus is included in MORNDEL Plan & MORNDEL One (Alt+S)');};
  }

  document.addEventListener('keydown',function(ev){
    if(ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&String(ev.key||'').toLowerCase()==='s'){
      ev.preventDefault();
      window.__openMorndelSuiteSwitcher();
    }
  });

  bootMorndelApp=function(){
    _enforceScope();
    _applySuiteChrome();
    return _origBoot();
  };
})(__MORNDEL_SUITE_CFG__);
