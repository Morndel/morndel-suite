function computeCashflowMetrics(){const mk=`${_stateEpoch}|${state.displayCurrency}|${state.cashflow.viewScope}|${state.cashflow.horizon}`;if(_memo.cfKey===mk&&_memo.cfVal)return _memo.cfVal;const scope=state.cashflow.viewScope||'all',horizon=state.cashflow.horizon||'monthly';const items=(state.cashflow.items||[]).filter(it=>scope==='all'||it.scope===scope);let incMo=0,expMo=0,oneOffInc=0,oneOffExp=0,incH=0,expH=0,monthlyBurnEss=0;const ccyExposure={};items.forEach(it=>{const ccy=(it.currency||'GBP').toUpperCase();ccyExposure[ccy]=(ccyExposure[ccy]||0)+(it.kind==='income'?Number(it.amount):-Number(it.amount));const vh=flowForHorizonGbp(it,horizon);if(it.kind==='income')incH+=vh;else expH+=vh;if(it.freq==='one_off'){if(it.kind==='income')oneOffInc+=flowAmountGbp(it);else oneOffExp+=flowAmountGbp(it);}else{const m=normaliseToMonthly(it.amount,it.freq,it.currency);if(it.kind==='income')incMo+=m;else{expMo+=m;if(it.essential)monthlyBurnEss+=m;}}});const netMo=incMo-expMo,netThisMonth=netMo+oneOffInc-oneOffExp,netH=incH-expH;const burnRate=monthlyBurnEss>0?monthlyBurnEss:expMo;const savingsRate=incMo>0?Math.max(-100,Math.min(100,Math.round((netMo/incMo)*1000)/10)):0;const opening=Number(state.cashflow.openingSavings)||0;const runwayMonths=burnRate>0?Number((opening/burnRate).toFixed(1)):0;const shieldTarget6m=burnRate*6,escape30x=Math.round((burnRate*12)*1.03*30);const netWage=Math.max(0,Number(state.cashflow.netHourlyWage)||0),hrsReclaimedMo=netWage>0?Math.round((netMo/netWage)*10)/10:0;const healthScore=Math.max(5,Math.min(100,Math.round(Math.max(0,Math.min(40,savingsRate*1.4))+Math.max(0,Math.min(35,(runwayMonths/6)*35))+(netThisMonth>=0?25:Math.max(0,25+(netThisMonth/Math.max(1,incMo))*50)))));const healthBand=healthScore>=80?'Thriving & Resilient':(healthScore>=60?'Steady & Building':(healthScore>=40?'Tight — Watch Margin':'Fragile — Trim Costs'));const rMo=(Number(state.cashflow.projAnnualReturn)||0)/100/12;const proj12=[];let bal=opening;for(let m=1;m<=12;m++){bal=bal*(1+rMo)+(m===1?netThisMonth:netMo);proj12.push(Math.round(bal));}
let bal5y=opening;for(let m=1;m<=60;m++)bal5y=bal5y*(1+rMo)+(m===1?netThisMonth:netMo);const res={items,horizon,incH,expH,netH,incMo,expMo,netMo,oneOffInc,oneOffExp,netThisMonth,burnRate,shieldTarget6m,escape30x,hrsReclaimedMo,ccyExposure,safeDaily:netThisMonth/30.4375,fourWkNet:netMo*(12/13),yearlyNet:netMo*12,savingsRate,runwayMonths,healthScore,healthBand,proj12,end12m:proj12[11]||opening,end5y:Math.round(bal5y)};_memo.cfKey=mk;_memo.cfVal=res;return res;}
function isTickerAlertTriggered(t){if(t.muted)return false;const v=Number(t.value),th=Number(t.threshold);if(!Number.isFinite(v)||!Number.isFinite(th))return false;return t.alertDir==='below'?v<=th:v>=th;}
function computeTickerWeight(t){const tierBase=Number(t.baseWeight)||({1:100,2:82,3:72,4:60}[t.tier]||60);const triggered=isTickerAlertTriggered(t)?45:0;const userBoost=(Number(t.priority)||0)*15;const pinBoost=t.pinned?20:0;const mutePenalty=t.muted?-70:0;return tierBase+triggered+userBoost+pinBoost+mutePenalty;}
function getOrderedRegulatedTickers(){const mk=`${_stateEpoch}`;if(_memo.tkKey===mk&&_memo.tkVal)return _memo.tkVal;const list=(state.wealth.tickers||[]).map(t=>Object.assign({},t,{triggered:isTickerAlertTriggered(t),weight:computeTickerWeight(t)})).sort((a,b)=>b.weight-a.weight||a.tier-b.tier);_memo.tkKey=mk;_memo.tkVal=list;return list;}
function fmtTickerVal(t){const v=Number(t.value)||0;if(t.unit==='£'||t.unit==='£/yr')return'£'+v.toLocaleString('en-GB')+(t.unit==='£/yr'?'/yr':'');if(t.unit==='%')return v.toFixed(2)+'%';if(t.unit==='pts')return v.toLocaleString('en-GB');return v.toLocaleString('en-GB',{maximumFractionDigits:3})+(t.unit?' '+t.unit:'');}
function updateTickerField(id,field,val){const t=(state.wealth.tickers||[]).find(x=>x.id===id);if(!t)return;if(field==='value'||field==='threshold'||field==='priority'||field==='tier')t[field]=Number(val);else if(field==='pinned'||field==='muted')t[field]=!t[field];else t[field]=val;tactileTick('tap');saveState();renderWorkspace();}
function addCustomRegulatedTicker(){const symbol=neutraliseFormulaPrefix(document.getElementById('tkSym')?.value||'');const outlet=neutraliseFormulaPrefix(document.getElementById('tkOut')?.value||'');const url=sanitizeUrl(document.getElementById('tkUrl')?.value||'');const value=Number(document.getElementById('tkVal')?.value||0);const unit=neutraliseFormulaPrefix(document.getElementById('tkUnit')?.value||'%');const tier=Math.max(1,Math.min(4,Number(document.getElementById('tkTier')?.value||2)));const alertDir=document.getElementById('tkDir')?.value||'above';const threshold=Number(document.getElementById('tkThr')?.value||value);const trickleChain=neutraliseFormulaPrefix(document.getElementById('tkChain')?.value||'')||'Regulated Indicator → Household Cashflow & Allocation';if(!symbol||!outlet){showToast('Enter indicator name and regulated outlet');return;}
const baseWeight=({1:96,2:82,3:72,4:60})[tier]||70;state.wealth.tickers.push({id:uid(),symbol,outlet,url:url||'https://www.bankofengland.co.uk/',value,unit,tier,baseWeight,priority:1,pinned:true,muted:false,alertDir,threshold,trickleChain,note:'Custom user-tracked indicator'});tactileTick('done');saveState();renderWorkspace();showToast(`📊 Added indicator "${symbol}"`);}
function deleteRegulatedTicker(id){const i=(state.wealth.tickers||[]).findIndex(x=>x.id===id);if(i<0)return;const rem=state.wealth.tickers.splice(i,1)[0];saveState();renderWorkspace();showToast(`Removed ticker "${rem.symbol}"`,()=>{state.wealth.tickers.splice(i,0,rem);saveState();renderWorkspace();});}
function openRegulatedSourceUrl(url,name){const clean=sanitizeUrl(url);if(!clean)return;if(isAppOffline()){showToast(`🔒 Offline Mode: ${name} saved summary is active on-device`);return;}
window.open(clean,'_blank','noopener,noreferrer');}
function getSyncedCalendarEntries(){const mk=`${_stateEpoch}|${state.displayCurrency}|${state.calendar.year}|${state.calendar.month}|${todayISO()}`;if(_memo.calKey===mk&&_memo.calVal)return _memo.calVal;const out=(state.events||[]).map(e=>({...e,source:'user',originModule:e.originModule||'schedule'}));const linkedAlarmIds=new Set(out.map(e=>e.alarmId).filter(Boolean));const linkedWmIds=new Set(out.map(e=>e.wmLinkId).filter(Boolean));const linkedMmIds=new Set(out.map(e=>e.mmNodeId).filter(Boolean));const nowMs=getAuthoritativeNowMs();for(const al of(state.alarms||[])){if(!al||!al.enabled||linkedAlarmIds.has(al.id))continue;const ms=computeAlarmNextFireMs(al,nowMs);let aIso=al.date||'';if(!aIso&&Number.isFinite(ms)){const d=new Date(ms);aIso=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}if(aIso)out.push({id:'alcal_'+al.id,alarmId:al.id,date:aIso,time:al.time||'08:00',type:'reminder',title:`⏰ ${al.label||'Alarm'}`,alarm:true,done:false,source:'alarm'});}if(typeof _neuralScanWmDatedSlots==='function'){for(const rec of _neuralScanWmDatedSlots()){if(rec.slot.eventId||linkedWmIds.has(rec.slot.id))continue;out.push({id:'wmcal_'+rec.slot.id,wmLinkId:rec.slot.id,date:rec.iso,time:rec.time||'09:00',type:'reminder',title:`🧠 ${rec.slot.text}`,alarm:!!rec.slot.alarmOn,done:!!rec.slot.done,source:'matrix'});}}for(const nd of(state.mindMap?.nodes||[])){if(!nd||!nd.dueDate||linkedMmIds.has(nd.id))continue;out.push({id:'mmcal_'+nd.id,mmNodeId:nd.id,date:nd.dueDate,time:nd.dueTime||'09:00',type:'milestone',title:`🕸 ${nd.label}`,note:nd.note||'',alarm:false,done:false,source:'mindmap'});}if(state.cashflow.syncToCalendar){state.cashflow.items.forEach(it=>{if(!it.syncCal||!it.dueDate)return;const ccyTag=(it.currency&&it.currency!==(state.displayCurrency||'GBP'))?` [${fmtNative(it.amount,it.currency)}]`:'';out.push({id:'cfcal_'+it.id,date:it.dueDate,time:it.kind==='income'?'08:00':'09:00',type:'cashflow',title:`${it.kind==='income'?'+':'-'}${money(flowAmountGbp(it))} ${it.name}${ccyTag}`,alarm:false,done:false,source:'cashflow'});});}const y=state.calendar.year,m0=state.calendar.month,dim=new Date(y,m0+1,0).getDate();(state.wealth.debts||[]).forEach(db=>{if(Number(db.balance)<=0)return;const d=Math.min(dim,Math.max(1,Number(db.dueDay)||15)),iso=`${y}-${String(m0+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;out.push({id:'dbcal_'+db.id,date:iso,time:'10:00',type:'debt',title:`Debt Min (${money(db.minPay)}): ${db.name}`,alarm:false,done:false,source:'debt'});});state.pardner.circles.forEach(c=>{if(c.syncCal&&c.nextDrawDate){const pot=c.handAmount*c.members.length,rec=c.members.find(m=>m.drawOrder===c.currentCycle)||c.members[0];out.push({id:'pdcal_'+c.id,date:c.nextDrawDate,time:'18:00',type:'pardner',title:`Pardner Draw (${money(pot)}) → ${rec?rec.name:'Member'}`,alarm:true,done:false,source:'pardner'});}});const _minCalIso=todayISO();const _fwdOut=out.filter(e=>e&&e.date&&e.date>=_minCalIso);_fwdOut.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));_memo.calKey=mk;_memo.calVal=_fwdOut;return _fwdOut;}
function buildIcsText(){const entries=getSyncedCalendarEntries();const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MORNDEL//Calendar Sync//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';entries.forEach((ev,idx)=>{const dt=String(ev.date||todayISO()).replace(/-/g,''),sum=String(ev.title||'MORNDEL Item').replace(/[\r\n,;]/g,' ');lines.push('BEGIN:VEVENT',`UID:mdnx-${dt}-${idx+1}@morndel.local`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${dt}`,`SUMMARY:${sum}`,`DESCRIPTION:MORNDEL (${ev.source||'user'})`,'END:VEVENT');});lines.push('END:VCALENDAR');return lines.join('\r\n');}
function exportIcsCalendar(){const blob=new Blob([buildIcsText()],{type:'text/calendar;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`MORNDEL-Calendar-${state.calendar.year}-${String(state.calendar.month+1).padStart(2,'0')}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);showToast('📅 Calendar (.ics) exported');}
function handleIcsUpload(ev){const f=ev?.target?.files?.[0];if(!f)return;persistUserFileOnDevice(f,'calendar_ics').catch(()=>{});f.text().then(txt=>{const blocks=String(txt||'').split(/BEGIN:VEVENT/i).slice(1);let n=0;for(const blk of blocks){const dm=blk.match(/DTSTART[^:]*:(\d{4})(\d{2})(\d{2})/),sm=blk.match(/SUMMARY[^:]*:([^\r\n]+)/);if(dm&&sm){state.events.push({id:uid(),date:`${dm[1]}-${dm[2]}-${dm[3]}`,time:'09:00',type:'event',title:scrubUserText(sm[1].trim()).slice(0,100),alarm:false,done:false,firedDate:''});n++;}}
if(n){state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));saveState();renderAll();}
showToast(n?`📅 Imported ${n} calendar event(s)`:'No calendar events found');});ev.target.value='';}
function parseCsvMatrix(rawText){const text=String(rawText||'').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\r/g,'\n');const first=text.split('\n')[0]||'',delim=(first.split('\t').length>first.split(',').length)?'\t':((first.split(';').length>first.split(',').length&&!first.includes(','))?';':',');const rows=[];let row=[],cell='',inQ=false;for(let i=0;i<text.length;i++){const ch=text[i],nxt=text[i+1];if(inQ){if(ch==='"'&&nxt==='"'){cell+='"';i++;}else if(ch==='"')inQ=false;else cell+=ch;}else{if(ch==='"')inQ=true;else if(ch===delim){row.push(cell.trim());cell='';}else if(ch==='\n'){row.push(cell.trim());if(row.some(x=>x!==''))rows.push(row);row=[];cell='';}else cell+=ch;}}
row.push(cell.trim());if(row.some(x=>x!==''))rows.push(row);return rows;}
function parseFlexibleDate(raw){const s=String(raw||'').trim();if(!s)return todayISO();const isoM=s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);if(isoM)return `${isoM[1]}-${isoM[2].padStart(2,'0')}-${isoM[3].padStart(2,'0')}`;const ukM=s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);if(ukM)return `${ukM[3].length===2?'20'+ukM[3]:ukM[3]}-${ukM[2].padStart(2,'0')}-${ukM[1].padStart(2,'0')}`;const mm={jan:'01',feb:'02',mar:'03',apr:'04',may:'05',jun:'06',jul:'07',aug:'08',sep:'09',oct:'10',nov:'11',dec:'12'};const tm=s.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);if(tm&&mm[tm[2].toLowerCase()])return `${tm[3]}-${mm[tm[2].toLowerCase()]}-${tm[1].padStart(2,'0')}`;return todayISO();}
function parseCurrencyNumber(raw){let s=String(raw||'').trim();if(!s)return NaN;const negP=/^\(.+\)$/.test(s);s=s.replace(/[£$€¥₦₹,\s()]/g,'').replace(/^[A-Z]{2,3}\s*/i,'');const n=Number(s);return Number.isFinite(n)?(negP?-Math.abs(n):n):NaN;}
function inferCat(desc,kind){const d=String(desc||'').toLowerCase();if(kind==='income')return /salary|payroll|wages|hmrc|pension/.test(d)?{essential:false,cat:'Salary'}:{essential:false,cat:'Income'};if(/rent|mortgage|council tax|landlord/.test(d))return{essential:true,cat:'Housing'};if(/octopus|edf|british gas|thames water|bt |virgin media|hyperoptic|energy|water|broadband/.test(d))return{essential:true,cat:'Utilities'};if(/tesco|sainsbury|aldi|lidl|asda|waitrose|morrisons|co-op|grocer|ocado/.test(d))return{essential:true,cat:'Food'};if(/insurance|aviva|admiral|direct line/.test(d))return{essential:true,cat:'Insurance'};if(/tfl|trainline|uber|shell|bp |national rail|oyster|eurostar/.test(d))return{essential:false,cat:'Transport'};return{essential:false,cat:'Bank Import'};}
function parseBankStatementCsv(rawCsvText,fallbackCcy='GBP'){const matrix=parseCsvMatrix(rawCsvText);if(matrix.length<2)return{rows:[],bankFormat:'Empty'};const headers=matrix[0].map(h=>h.toLowerCase().trim()),findCol=pats=>headers.findIndex(h=>pats.some(p=>p.test(h)));let iDate=findCol([/^date$/,/completed date/,/started date/,/transaction date/,/posting date/,/created/]);let iDesc=findCol([/description/,/^name$/,/counterparty/,/merchant/,/reference/,/narrative/,/memo/,/payee/]);let iAmt=findCol([/^amount$/,/^value$/,/net amount/,/money in\/out/,/gbp/]);let iIn=findCol([/money in/,/paid in/,/credit/,/deposit/,/inflow/]);let iOut=findCol([/money out/,/paid out/,/debit/,/withdrawal/,/outflow/]);let iCcy=findCol([/^currency$/,/^ccy$/,/local currency/]),iCat=findCol([/^category$/,/^type$/]);if(iDate===-1)iDate=0;if(iDesc===-1)iDesc=Math.min(1,headers.length-1);if(iAmt===-1&&iIn===-1&&iOut===-1)iAmt=headers.length-1;const bankFormat=headers.includes('counter party')||headers.includes('spending category')?'Starling Bank':(headers.includes('started date')&&headers.includes('completed date')?'Revolut':(headers.includes('local amount')&&headers.includes('money out')?'Monzo':(iIn!==-1&&iOut!==-1?'UK Bank Statement':'Standard Statement')));const existingKeys=new Set((state.cashflow.items||[]).map(f=>`${f.dueDate||''}|${Math.round((Number(f.amount)||0)*100)}|${(f.name||'').toLowerCase().slice(0,18)}`));const parsed=[],mCounts={};for(let r=1;r<matrix.length;r++){const cols=matrix[r];if(!cols||cols.length<2)continue;const dateISO=parseFlexibleDate(cols[iDate]),rawDesc=neutraliseFormulaPrefix(cols[iDesc]||(iCat!==-1?cols[iCat]:'')||`Transaction #${r}`);if(!rawDesc)continue;let signed=NaN;if(iIn!==-1||iOut!==-1){const vIn=iIn!==-1?parseCurrencyNumber(cols[iIn]):NaN,vOut=iOut!==-1?parseCurrencyNumber(cols[iOut]):NaN;if(Number.isFinite(vIn)&&Math.abs(vIn)>0)signed=Math.abs(vIn);else if(Number.isFinite(vOut)&&Math.abs(vOut)>0)signed=-Math.abs(vOut);}
if(!Number.isFinite(signed)&&iAmt!==-1)signed=parseCurrencyNumber(cols[iAmt]);if(!Number.isFinite(signed)||signed===0)continue;const kind=signed>=0?'income':'expense',absAmt=Math.round(Math.abs(signed)*100)/100;const rawCcy=(iCcy!==-1?String(cols[iCcy]||'').trim().toUpperCase():'')||fallbackCcy,currency=WE_CURRENCIES[rawCcy]?rawCcy:fallbackCcy;const inf=inferCat(rawDesc,kind),cat=(iCat!==-1&&cols[iCat])?neutraliseFormulaPrefix(cols[iCat]):inf.cat;const mKey=rawDesc.toLowerCase().replace(/\d+/g,'').trim().slice(0,20);mCounts[mKey]=(mCounts[mKey]||0)+1;const isDuplicate=existingKeys.has(`${dateISO}|${Math.round(absAmt*100)}|${rawDesc.toLowerCase().slice(0,18)}`);parsed.push({idx:parsed.length,selected:!isDuplicate,isDuplicate,date:dateISO,name:rawDesc,kind,amount:absAmt,currency,freq:/salary|rent|mortgage|council tax|octopus|broadband|netflix|spotify/i.test(rawDesc)?'monthly':'one_off',essential:inf.essential,cat,mKey});}
parsed.forEach(row=>{if(mCounts[row.mKey]>=2&&row.freq==='one_off')row.recurringHint=true;});return{rows:parsed,bankFormat};}
function stageCsvText(rawText,fileName='BankStatement.csv'){const res=parseBankStatementCsv(rawText,state.displayCurrency||'GBP');if(!res.rows.length){showToast('No transactions detected in file');return;}
_csvStaging={fileName,bankFormat:res.bankFormat,rows:res.rows};openCsvReviewModal();}
function handleCsvFileUpload(ev){const f=ev?.target?.files?.[0];if(!f)return;persistUserFileOnDevice(f,'cashflow_csv').catch(()=>{});f.text().then(t=>stageCsvText(t,f.name));ev.target.value='';}
function handleCsvDrop(ev){ev.preventDefault();ev.currentTarget?.classList.remove('over');const f=ev.dataTransfer?.files?.[0];if(f){persistUserFileOnDevice(f,'cashflow_csv').catch(()=>{});f.text().then(t=>stageCsvText(t,f.name));}}
function openPasteCsvModal(){openModal(`<div class="between mb-10"><div class="card-title">📋 Paste Bank Statement</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div class="card-sub mb-10">Works with bank CSV, OFX &amp; QIF exports worldwide (Chase, Monzo, Revolut, Wise, HSBC, Barclays &amp; more).</div><textarea id="rawCsvPaste" class="textarea mb-10" placeholder="Date,Description,Amount,Currency"></textarea><div class="between"><span style="font-size:11.5px;color:var(--text-muted)">Paste CSV or TSV rows from your statement</span><button type="button" class="btn btn-sm btn-primary" data-action="d106">Preview Import</button></div>`);}
function openCsvReviewModal(){if(!_csvStaging)return;const stg=_csvStaging,selCnt=stg.rows.filter(r=>r.selected).length,dupCnt=stg.rows.filter(r=>r.isDuplicate).length;openModal(`<div class="between mb-10"><div><div class="row" style="gap:5px"><span class="badge b-green">${esc(stg.bankFormat)}</span><span class="badge b-indigo">${stg.rows.length} Transactions</span>${dupCnt?`<span class="badge b-warm">${dupCnt} Duplicates Skipped</span>`:''}</div><div class="card-title mt-10">Review Statement (${esc(stg.fileName)})</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div class="qa-table-wrap mb-10" style="max-height:340px;overflow-y:auto"><table class="qa-table"><thead><tr><th class="col-center">Use</th><th>Date</th><th>Description</th><th class="col-num">Amount</th><th>Frequency</th><th class="col-center">Essential</th></tr></thead><tbody>${stg.rows.map((r,i)=>`<tr style="${r.isDuplicate?'opacity:0.58;':''}"><td class="col-center"><input type="checkbox" ${r.selected?'checked':''} data-on-change="d107" data-ch0="${i}"></td><td class="cell-date">${esc(fmtShortDate(r.date))}</td><td><div class="cell-primary">${esc(r.name)}</div>${(r.isDuplicate||r.recurringHint)?`<div class="cell-tags">${r.isDuplicate?'<span class="badge b-warm">Duplicate</span>':''}${r.recurringHint?'<span class="badge b-indigo">Repeats</span>':''}</div>`:''}</td><td class="col-num" style="font-weight:800;color:${r.kind==='income'?'var(--green)':'var(--rose)'};">${fmtNative(r.kind==='income'?r.amount:-r.amount,r.currency,null,true)} ${r.currency}</td><td><select class="select select-sm" style="width:104px" data-on-change="d108" data-ch0="${i}">${CASH_FREQS.map(f=>`<option value="${f.id}" ${r.freq===f.id?'selected':''}>${f.label}</option>`).join('')}</select></td><td class="col-center"><input type="checkbox" ${r.essential?'checked':''} data-on-change="d109" data-ch0="${i}"></td></tr>`).join('')}</tbody></table></div><div class="between"><div class="row"><button type="button" class="btn btn-sm" data-action="d110">All</button><button type="button" class="btn btn-sm" data-action="d111">None</button></div><button type="button" class="btn btn-sm btn-primary" data-action="d112">Import ${selCnt} Selected</button></div>`);}
function commitCsvStaging(){if(!_csvStaging)return;const chosen=_csvStaging.rows.filter(r=>r.selected);chosen.forEach(r=>{state.cashflow.items.unshift({id:uid(),name:r.name,kind:r.kind,scope:r.essential?'household':'personal',freq:r.freq||'one_off',amount:r.amount,currency:r.currency||'GBP',essential:!!r.essential,dueDate:r.date,syncCal:true,custom:{'Provider / Account':r.cat||'Bank Import','Notes':'Imported'}});});_csvStaging=null;tactileTick('done');saveState();closeModal();renderAll();showToast(`📥 Imported ${chosen.length} transaction(s)`);}
function simulateDebt(debtsInput,extraMonthly,strategy='avalanche'){const list=(debtsInput||[]).filter(d=>Number(d.balance)>0).map(d=>({id:d.id,name:d.name,bal:Number(d.balance),apr:Number(d.apr)||0,min:Math.max(0,Number(d.minPay)||0)}));if(!list.length)return{months:0,totalInterest:0,totalPaid:0,order:[]};const orderFn=(a,b)=>strategy==='snowball'?(a.bal-b.bal||b.apr-a.apr):(b.apr-a.apr||a.bal-b.bal);list.sort(orderFn);const totalBudget=list.reduce((s,d)=>s+d.min,0)+Math.max(0,Number(extraMonthly)||0);if(totalBudget<=0)return{months:0,totalInterest:0,totalPaid:0,order:list.map(d=>({id:d.id,name:d.name,payoffMonth:0}))};let months=0,totalInterest=0,totalPaid=0;const payoffMonths={};while(months<600&&list.some(d=>d.bal>0.01)){months++;let pool=totalBudget;for(const d of list){if(d.bal<=0.01)continue;const intr=d.bal*((d.apr/100)/12);d.bal+=intr;totalInterest+=intr;}
for(const d of list){if(d.bal<=0.01)continue;const pay=Math.min(d.bal,d.min,pool);d.bal-=pay;pool-=pay;totalPaid+=pay;if(d.bal<=0.01&&!payoffMonths[d.id])payoffMonths[d.id]=months;}
list.sort(orderFn);for(const d of list){if(d.bal<=0.01||pool<=0.01)continue;const pay=Math.min(d.bal,pool);d.bal-=pay;pool-=pay;totalPaid+=pay;if(d.bal<=0.01&&!payoffMonths[d.id])payoffMonths[d.id]=months;}}
return{months,totalInterest:Math.round(totalInterest*100)/100,totalPaid:Math.round(totalPaid*100)/100,order:list.map(d=>({id:d.id,name:d.name,apr:d.apr,clearedMonth:payoffMonths[d.id]||months}))};}
function projectCompounding(startBal,monthlyContrib,nominalPct,inflationPct,years){const realRate=((1+nominalPct/100)/(1+inflationPct/100))-1,nomM=(nominalPct/100)/12,realM=realRate/12;let nom=Number(startBal)||0,real=Number(startBal)||0,contrib=Number(startBal)||0;const pts=[{yr:0,nom:Math.round(nom),real:Math.round(real),contrib:Math.round(contrib)}];for(let y=1;y<=years;y++){for(let m=0;m<12;m++){nom=nom*(1+nomM)+monthlyContrib;real=real*(1+realM)+monthlyContrib;contrib+=monthlyContrib;}
pts.push({yr:y,nom:Math.round(nom),real:Math.round(real),contrib:Math.round(contrib)});}
return{points:pts,endNom:pts[pts.length-1].nom,endReal:pts[pts.length-1].real,totalContrib:pts[pts.length-1].contrib,realRatePct:Math.round(realRate*10000)/100};}
function computePieAnalysis(slices){const list=Array.isArray(slices)?slices:[];const totalVal=list.reduce((s,x)=>s+Math.max(0,Number(x.currentVal)||0),0),rawTargetSum=list.reduce((s,x)=>s+Math.max(0,Number(x.targetPct)||0),0),targetSum=list.length?(rawTargetSum||100):0;let weightedReturn=0;const rows=list.map(x=>{const normTarget=targetSum>0?(Number(x.targetPct)||0)*(100/targetSum):0,actualPct=totalVal>0?((Number(x.currentVal)||0)/totalVal)*100:0;const deltaVal=totalVal*(normTarget/100)-(Number(x.currentVal)||0);weightedReturn+=(normTarget/100)*(Number(x.expectedReturn)||0);return Object.assign({},x,{normTarget:Math.round(normTarget*10)/10,actualPct:Math.round(actualPct*10)/10,deltaVal:Math.round(deltaVal)});});return{totalVal,targetSum:rawTargetSum,weightedReturn:Math.round(weightedReturn*100)/100,rows};}
function buildPieSvg(rows){const r=72,cx=92,cy=92,circ=2*Math.PI*r;if(!rows||!rows.length){return `<svg width="184" height="184" viewBox="0 0 184 184" aria-label="Portfolio Allocation Pie"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border-strong)" stroke-width="25" stroke-dasharray="6 6"/><circle cx="${cx}" cy="${cy}" r="48" fill="var(--elev)"/><text x="${cx}" y="${cy-3}" text-anchor="middle" fill="var(--text-muted)" font-size="13" font-weight="850">0%</text><text x="${cx}" y="${cy+13}" text-anchor="middle" fill="var(--text-muted)" font-size="9.5" font-weight="700">No Slices</text></svg>`;}let offset=0;const segs=rows.map(row=>{const len=(row.normTarget/100)*circ;const el=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${row.color}" stroke-width="25" stroke-dasharray="${len.toFixed(2)} ${(circ-len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;offset+=len;return el;}).join('');return `<svg width="184" height="184" viewBox="0 0 184 184" aria-label="Portfolio Allocation Pie">${segs}<circle cx="${cx}" cy="${cy}" r="48" fill="var(--elev)"/><text x="${cx}" y="${cy-3}" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="850">100%</text><text x="${cx}" y="${cy+13}" text-anchor="middle" fill="var(--text-muted)" font-size="9.5" font-weight="700">Target Pie</text></svg>`;}
function buildCompoundingSvg(points){const w=480,h=148,padL=10,padR=10,padT=12,padB=20,maxY=Math.max(...points.map(p=>p.nom),1000);const toX=i=>padL+(i/Math.max(1,points.length-1))*(w-padL-padR),toY=v=>h-padB-(v/maxY)*(h-padT-padB);return `<svg width="100%" viewBox="0 0 ${w} ${h}" style="display:block" aria-label="Compounding Growth"><polyline fill="none" stroke="var(--text-muted)" stroke-width="1.6" stroke-dasharray="4 4" points="${points.map((p,i)=>`${toX(i).toFixed(1)},${toY(p.contrib).toFixed(1)}`).join(' ')}"/><polyline fill="none" stroke="var(--indigo)" stroke-width="2.5" points="${points.map((p,i)=>`${toX(i).toFixed(1)},${toY(p.real).toFixed(1)}`).join(' ')}"/><polyline fill="none" stroke="var(--accent)" stroke-width="3" points="${points.map((p,i)=>`${toX(i).toFixed(1)},${toY(p.nom).toFixed(1)}`).join(' ')}"/><text x="${padL}" y="${h-4}" fill="var(--text-muted)" font-size="10">Yr 0</text><text x="${w-padR}" y="${h-4}" text-anchor="end" fill="var(--text-muted)" font-size="10">Yr ${points[points.length-1].yr} · Real ${money(points[points.length-1].real)}</text></svg>`;}
function evalPardnerFairValue(stakePence,rounds,slot,feePence,bufferMult=1){const C=Math.max(500,Math.round(Number(stakePence)||500)),N=Math.max(4,Math.min(12,Math.round(Number(rounds)||10))),s=Math.max(1,Math.min(N,Math.round(Number(slot)||1)));const potPence=C*N,isMicro=C<=500,lateRebate=!isMicro&&s>Math.floor(N*0.75);const rawFee=isMicro?0:Math.max(0,Math.round(Number(feePence)||0))*N,netFee=lateRebate?Math.round(rawFee*0.5):rawFee;const pct=potPence>0?Math.round((netFee/potPence)*10000)/100:0;return{potPence,netFee,pct,isMicro,lateRebate,bufferPence:C*(bufferMult===2?2:1),pass:isMicro?netFee===0:pct<=1.50};}
function evalPardnerAffordability(a){const inc=[a.m1,a.m2,a.m3].map(v=>Math.max(0,Number(v)||0)),mean=Math.floor((inc[0]+inc[1]+inc[2])/3),minV=Math.min(...inc);const sd=Math.sqrt(inc.reduce((s,x)=>s+Math.pow(x-mean,2),0)/3),cv=mean>0?Math.round((sd/mean)*1000)/1000:0;const verified=cv>0.20?Math.floor((minV*7+mean*3)/10):mean,ess=(Number(a.housing)||0)+Math.max(45000,Number(a.nonHousing)||0);const disp=Math.max(0,verified-ess-(Number(a.activeCommit)||0)),tierCap=({0:2500,1:10000,2:25000,3:40000})[a.crsTier]||10000;if(a.dca)return{decision:'Paused — Seek Free Support First',ok:false,verified,disp,cap:0,cv};const rawCap=Math.min(tierCap,Math.floor(disp*(a.crsTier===0?0.20:0.25)));let cap=0;for(const st of[500,2000,5000,10000,20000,25000,40000])if(st<=rawCap)cap=st;if(cap<(Number(a.reqCommit)||0))return{decision:'Reduce Stake to Fit Disposable',ok:false,verified,disp,cap,cv};if((Number(a.clearedCash)||0)<(Number(a.reqBuffer)||0)+10000)return{decision:'Top Up Buffer First',ok:false,verified,disp,cap,cv};return{decision:cap<tierCap?'Approved (Scaled Safely)':'Approved',ok:true,verified,disp,cap,cv};}
function svgHealthRing(score,lbl='HEALTH'){const r=41,c=2*Math.PI*r,off=c*(1-score/100),col=score>=75?'var(--green)':(score>=50?'var(--accent)':(score>=35?'var(--warm)':'var(--rose)'));return `<svg width="100" height="100" viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--soft)" stroke-width="8.5"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-width="8.5" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 50 50)"/><text x="50" y="47" text-anchor="middle" dominant-baseline="middle" fill="var(--text)" font-size="22" font-weight="850">${score}</text><text x="50" y="65" text-anchor="middle" dominant-baseline="middle" fill="var(--text-muted)" font-size="8.5" font-weight="800">${lbl}</text></svg>`;}
function svgProjectionChart(pts){const w=360,h=98,pad=11,mn=Math.min(...pts,0),mx=Math.max(...pts,100),sp=Math.max(1,mx-mn);const cs=pts.map((v,i)=>[pad+(i/(pts.length-1))*(w-pad*2),h-pad-((v-mn)/sp)*(h-pad*2)]);const d=cs.map((c,i)=>(i===0?'M':'L')+c[0].toFixed(1)+','+c[1].toFixed(1)).join(' ');return `<svg width="100%" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible"><defs><linearGradient id="p5G" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--accent)" stop-opacity="0.32"/><stop offset="100%" stop-color="var(--accent)" stop-opacity="0.02"/></linearGradient></defs><path d="${d} L${cs[cs.length-1][0].toFixed(1)},${h-pad} L${cs[0][0].toFixed(1)},${h-pad} Z" fill="url(#p5G)"/><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"/><circle cx="${cs[11][0].toFixed(1)}" cy="${cs[11][1].toFixed(1)}" r="4.5" fill="var(--accent)"/></svg>`;}
let _cfSearchQuery='',_cfKindFilter='all',_cfSortBy='default',_cfAddOpen=false,_cfColsOpen=false;
function setCfKindFilter(k){_cfKindFilter=k;tactileTick('tap');renderWorkspace();}
function setCfSortBy(s){_cfSortBy=s;tactileTick('tap');renderWorkspace();}
function onCfSearchInput(val){
_cfSearchQuery=val;
const el=document.getElementById('cfSearchInp');
const pos=el?el.selectionStart:val.length;
renderWorkspace();
const next=document.getElementById('cfSearchInp');
if(next){next.focus();try{next.setSelectionRange(pos,pos);}catch(e){}}
}
function toggleCfAddDrawer(force){_cfAddOpen=typeof force==='boolean'?force:!_cfAddOpen;tactileTick('tap');renderWorkspace();if(_cfAddOpen)setTimeout(()=>document.getElementById('cfName')?.focus(),25);}
function toggleCfColsDrawer(force){_cfColsOpen=typeof force==='boolean'?force:!_cfColsOpen;tactileTick('tap');renderWorkspace();}
function getFilteredSortedCashItems(items){
const q=String(_cfSearchQuery||'').trim().toLowerCase();
let list=(items||[]).filter(it=>{
if(_cfKindFilter==='income'&&it.kind!=='income')return false;
if(_cfKindFilter==='expense'&&it.kind!=='expense')return false;
if(_cfKindFilter==='essential'&&!it.essential)return false;
if(!q)return true;
const customVals=Object.values(it.custom||{}).join(' ');
const hay=`${it.name||''} ${it.currency||''} ${it.freq||''} ${it.scope||''} ${customVals}`.toLowerCase();
return hay.includes(q);
});
if(_cfSortBy==='amount_desc')list=list.slice().sort((a,b)=>flowAmountGbp(b)-flowAmountGbp(a));
else if(_cfSortBy==='due_asc')list=list.slice().sort((a,b)=>String(a.dueDate||'9999').localeCompare(String(b.dueDate||'9999')));
else if(_cfSortBy==='name_asc')list=list.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
return list;
}
function openEditCashItemModal(id){
const it=(state.cashflow.items||[]).find(x=>x.id===id);
if(!it)return;
const fCcy=it.currency||'GBP';
openModal(`<div class="between mb-10"><div><div class="card-title">✎ Edit Cashflow Entry</div><div class="card-sub">Refine amount, cadence, currency, or tags — your forecast and calendar update live.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<form class="stack" data-on-submit="d113" data-su0="${esc(it.id)}">`
+`<div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="edCfName">Entry Name</label><input id="edCfName" class="input" value="${esc(it.name)}" required></div><div class="qa-field"><label class="qa-label" for="edCfAmt">Amount</label><div class="row" style="gap:6px;flex-wrap:nowrap"><input id="edCfAmt" class="input input-num" type="number" step="0.01" value="${Number(it.amount)||0}" required><select id="edCfCcy" class="select" style="width:92px;flex-shrink:0">${Object.values(WE_CURRENCIES).map(c=>`<option value="${c.code}" ${c.code===fCcy?'selected':''}>${c.code}</option>`).join('')}</select></div></div></div>`
+`<div class="qa-form-grid qa-cols-4"><div class="qa-field"><label class="qa-label" for="edCfKind">Type</label><select id="edCfKind" class="select"><option value="expense" ${it.kind==='expense'?'selected':''}>Expense</option><option value="income" ${it.kind==='income'?'selected':''}>Income</option></select></div><div class="qa-field"><label class="qa-label" for="edCfScope">Scope</label><select id="edCfScope" class="select"><option value="household" ${it.scope==='household'?'selected':''}>🏠 Household</option><option value="personal" ${it.scope==='personal'?'selected':''}>👤 Personal</option></select></div><div class="qa-field"><label class="qa-label" for="edCfFreq">Frequency</label><select id="edCfFreq" class="select">${CASH_FREQS.map(f=>`<option value="${f.id}" ${it.freq===f.id?'selected':''}>${f.label}</option>`).join('')}</select></div><div class="qa-field"><label class="qa-label" for="edCfDue">Due Date</label><input id="edCfDue" class="input mono" type="date" value="${esc(it.dueDate||todayISO())}"></div></div>`
+`<div class="qa-form-grid qa-cols-2">${(state.cashflow.customFields||[]).map((f,i)=>`<div class="qa-field"><label class="qa-label" for="edCfCust_${i}">${esc(f)}</label><input id="edCfCust_${i}" class="input" value="${esc((it.custom&&it.custom[f])||'')}" placeholder="${esc(f)}..."></div>`).join('')}</div>`
+`<div class="qa-action-row"><div class="row" style="gap:8px"><label class="qa-check-pill"><input type="checkbox" id="edCfEss" ${it.essential?'checked':''}> Essential Bill</label><label class="qa-check-pill"><input type="checkbox" id="edCfCal" ${it.syncCal?'checked':''}> Sync to Calendar</label></div><div class="row" style="gap:6px"><button type="button" class="btn btn-rose btn-sm" data-action="d114" data-a0="${esc(it.id)}">Remove</button><button type="submit" class="btn btn-primary">Save Changes</button></div></div></form>`);
}
function saveEditedCashItem(id){
const it=(state.cashflow.items||[]).find(x=>x.id===id);
if(!it)return;
const name=neutraliseFormulaPrefix(document.getElementById('edCfName')?.value||'');
const amt=Number(document.getElementById('edCfAmt')?.value||0);
if(!name||amt<=0){showToast('Enter entry name & positive amount');return;}
it.name=name;
it.amount=amt;
it.currency=document.getElementById('edCfCcy')?.value||'GBP';
it.kind=document.getElementById('edCfKind')?.value||'expense';
it.scope=document.getElementById('edCfScope')?.value||'household';
it.freq=document.getElementById('edCfFreq')?.value||'monthly';
it.dueDate=document.getElementById('edCfDue')?.value||todayISO();
it.essential=!!document.getElementById('edCfEss')?.checked;
it.syncCal=!!document.getElementById('edCfCal')?.checked;
it.custom=it.custom||{};
(state.cashflow.customFields||[]).forEach((f,i)=>{it.custom[f]=neutraliseFormulaPrefix(document.getElementById('edCfCust_'+i)?.value||'');});
tactileTick('done');saveState();closeModal();renderAll();showToast(`Updated "${it.name}"`);
}
function addCashItem(){const name=neutraliseFormulaPrefix(document.getElementById('cfName')?.value||''),amount=Number(document.getElementById('cfAmt')?.value||0);if(!name||amount<=0){showToast('Enter entry name & positive amount');return;}
const custom={};(state.cashflow.customFields||[]).forEach((f,i)=>{custom[f]=neutraliseFormulaPrefix(document.getElementById('cfCust_'+i)?.value||'');});const ccy=document.getElementById('cfCcy')?.value||state.displayCurrency||'GBP';state.cashflow.items.unshift({id:uid(),name,kind:document.getElementById('cfKind').value,scope:document.getElementById('cfScope').value,freq:document.getElementById('cfFreq').value,amount,currency:ccy,essential:!!document.getElementById('cfEss')?.checked,dueDate:document.getElementById('cfDueDate').value||todayISO(),syncCal:!!document.getElementById('cfSyncCal')?.checked,custom});_cfAddOpen=false;tactileTick('done');saveState();renderAll();showToast(`Added ${name} (${fmtNative(amount,ccy)})`);}
function toggleCashCalSync(id){const it=state.cashflow.items.find(x=>x.id===id);if(!it)return;it.syncCal=!it.syncCal;tactileTick('tap');saveState();renderTopStrips();renderWorkspace();}
function deleteCashItem(id){const i=state.cashflow.items.findIndex(x=>x.id===id);if(i<0)return;const rem=state.cashflow.items.splice(i,1)[0];saveState();renderAll();showToast(`Removed "${rem.name}"`,()=>{state.cashflow.items.splice(i,0,rem);saveState();renderAll();});}
function addCustomCashField(){const inp=document.getElementById('newCustFieldInp'),n=neutraliseFormulaPrefix(inp?.value||'');if(!n)return;if(!state.cashflow.customFields.includes(n))state.cashflow.customFields.push(n);inp.value='';saveState();renderWorkspace();}
function removeCustomCashField(i){state.cashflow.customFields.splice(i,1);saveState();renderWorkspace();}
const CF_MENTOR_GOALS=[
{id:'stability',icon:'⚖️',label:'Stabilise Monthly Cashflow',desc:'Keep essentials comfortable and end every month clearly in surplus'},
{id:'emergency',icon:'🛡️',label:'Build Emergency Shield',desc:'Reach your target months of essential runway as steadily as possible'},
{id:'debt_free',icon:'⚡',label:'Accelerate Debt Freedom',desc:'Free up monthly surplus to clear high-APR balances faster'},
{id:'invest',icon:'📈',label:'Grow Long-Term Investments',desc:'Maximise recurring surplus towards ISA, pension, or compounding assets'},
{id:'milestone',icon:'🏡',label:'Save for a Major Milestone',desc:'Build a dedicated fund for a home deposit, education, or relocation'},
{id:'custom',icon:'✨',label:'Custom Personal Goal',desc:'Define your own priority in your own words'}
];
const CF_WIZ_MODULES=[
{id:'income',icon:'💼',title:'Income & Pay Streams',desc:'Salary, freelance, business, benefits, or side income',kind:'income',scope:'personal',ess:false},
{id:'essentials',icon:'🏠',title:'Housing & Essential Bills',desc:'Rent/mortgage, utilities, council tax, groceries, transport',kind:'expense',scope:'household',ess:true},
{id:'savings',icon:'🛡️',title:'Savings & Hourly Value',desc:'Current emergency savings & net hourly rate (optional)',kind:'meta',scope:'personal',ess:false},
{id:'lifestyle',icon:'🎯',title:'Lifestyle & Discretionary',desc:'Dining, hobbies, subscriptions, wellness, personal spend',kind:'expense',scope:'personal',ess:false},
{id:'debt',icon:'⚡',title:'Debt & Recurring Commitments',desc:'Credit repayments, loans, family support, or Pardner hand',kind:'expense',scope:'personal',ess:true},
{id:'sinking',icon:'📦',title:'Sinking Funds & Annual Costs',desc:'Insurance, car MOT, holidays, gifts, or seasonal expenses',kind:'expense',scope:'household',ess:false}
];
let _cfWizDraft=null;
function ensureCashflowMentorProfile(){
if(!state.cashflow||typeof state.cashflow!=='object')state.cashflow=defaultState().cashflow;
if(!state.cashflow.mentorProfile||typeof state.cashflow.mentorProfile!=='object'){
state.cashflow.mentorProfile={configured:false,primaryGoal:'stability',customGoalLabel:'',targetRunwayMonths:6,targetSavingsRatePct:20,essentialCapPct:50,payCycle:'monthly',tone:'encouraging',activeModules:['income','essentials','savings'],whatIfDelta:0};
}
const mp=state.cashflow.mentorProfile;
if(!CF_MENTOR_GOALS.some(g=>g.id===mp.primaryGoal))mp.primaryGoal='stability';
if(!Array.isArray(mp.activeModules)||!mp.activeModules.length)mp.activeModules=['income','essentials','savings'];
mp.targetRunwayMonths=Math.max(1,Math.min(24,Number(mp.targetRunwayMonths)||6));
mp.targetSavingsRatePct=Math.max(5,Math.min(70,Number(mp.targetSavingsRatePct)||20));
mp.essentialCapPct=Math.max(25,Math.min(85,Number(mp.essentialCapPct)||50));
if(!['encouraging','analytical','direct'].includes(mp.tone))mp.tone='encouraging';
if(typeof mp.whatIfDelta!=='number'||!Number.isFinite(mp.whatIfDelta))mp.whatIfDelta=0;
return mp;
}
function setCashflowMentorWhatIf(val){
const mp=ensureCashflowMentorProfile();
mp.whatIfDelta=Math.max(-1000,Math.min(2000,Math.round(Number(val)||0)));
saveState(false);
renderWorkspace();
}
function renderCashflowMentorHtml(cf){
const mp=ensureCashflowMentorProfile();
const disp=state.displayCurrency||'GBP';
const goalMeta=CF_MENTOR_GOALS.find(g=>g.id===mp.primaryGoal)||CF_MENTOR_GOALS[0];
const goalName=(mp.primaryGoal==='custom'&&mp.customGoalLabel)?mp.customGoalLabel:goalMeta.label;
const hasEntries=(state.cashflow.items||[]).length>0||(Number(state.cashflow.openingSavings)||0)>0;
const deltaGbp=convertCurrency(mp.whatIfDelta||0,disp,'GBP');
const simNet=cf.netMo+deltaGbp;
const simSavRate=cf.incMo>0?Math.round((simNet/cf.incMo)*100):0;
const essRatio=cf.incMo>0?Math.round((cf.burnRate/cf.incMo)*100):0;
const targetShieldGbp=cf.burnRate*mp.targetRunwayMonths;
const shieldGapGbp=Math.max(0,targetShieldGbp-(Number(state.cashflow.openingSavings)||0));
const monthsToTarget=shieldGapGbp<=0?0:(simNet>0?Math.ceil(shieldGapGbp/simNet):Infinity);
const runwayPct=targetShieldGbp>0?Math.min(100,Math.round(((Number(state.cashflow.openingSavings)||0)/targetShieldGbp)*100)):0;
const tips=[];
const tonePrefix=(enc,ana,dir)=>mp.tone==='analytical'?ana:(mp.tone==='direct'?dir:enc);
if(!hasEntries){
tips.push({cls:'',txt:`Start with the Modular Criteria Assistant to add only the income, bills, and savings blocks that fit your real life — zero preset assumptions.`});
}else{
if(cf.netMo<0){
tips.push({cls:'alert',txt:tonePrefix(
`Your current outflows exceed inflows by ${money(Math.abs(cf.netMo),0)}/mo. Trimming non-essential items or adding a flexible inflow will quickly restore breathing room.`,
`Monthly deficit of ${money(Math.abs(cf.netMo),0)} (${cf.savingsRate}% savings rate vs ${mp.targetSavingsRatePct}% target). Reducing discretionary spend is the highest-leverage lever.`,
`Deficit: -${money(Math.abs(cf.netMo),0)}/mo. Cut discretionary lines or raise monthly inflow by ${money(Math.abs(cf.netMo),0)} to break even.`
)});
}else if(cf.savingsRate<mp.targetSavingsRatePct){
const needed=Math.max(0,Math.round((cf.incMo*(mp.targetSavingsRatePct/100))-cf.netMo));
tips.push({cls:'warn',txt:tonePrefix(
`You are saving ${cf.savingsRate}% of inflows — just ${money(needed,0)}/mo away from your ${mp.targetSavingsRatePct}% target. Small recurring tweaks add up fast.`,
`Current savings rate ${cf.savingsRate}% trails your ${mp.targetSavingsRatePct}% criterion by ${mp.targetSavingsRatePct-cf.savingsRate} pts (${money(needed,0)}/mo gap).`,
`Savings gap: +${money(needed,0)}/mo needed to hit ${mp.targetSavingsRatePct}%.`
)});
}else{
tips.push({cls:'',txt:tonePrefix(
`Strong discipline — your ${cf.savingsRate}% savings rate beats your bespoke ${mp.targetSavingsRatePct}% target, generating ${money(cf.netMo,0)}/mo for "${goalName}".`,
`Savings rate (${cf.savingsRate}%) exceeds target (${mp.targetSavingsRatePct}%) by +${cf.savingsRate-mp.targetSavingsRatePct} pts. Monthly deployable surplus: ${money(cf.netMo,0)}.`,
`On target: ${cf.savingsRate}% saved (${money(cf.netMo,0)}/mo surplus) towards ${goalName}.`
)});
}
if(cf.incMo>0&&essRatio>mp.essentialCapPct){
tips.push({cls:'warn',txt:`Core bills are ${essRatio}% of income vs your ${mp.essentialCapPct}% ceiling (${money(cf.burnRate,0)}/mo). Reviewing your top 1–2 essential contracts could reclaim ${money(Math.max(0,cf.burnRate-(cf.incMo*mp.essentialCapPct/100)),0)}/mo.`});
}else if(cf.burnRate>0){
tips.push({cls:'',txt:`Core essentials sit cleanly at ${essRatio}% of income (within your ${mp.essentialCapPct}% cap).`});
}
if(shieldGapGbp>0){
tips.push({cls:Number.isFinite(monthsToTarget)?'':'warn',txt:Number.isFinite(monthsToTarget)?`Your ${mp.targetRunwayMonths}-month Emergency Shield target is ${money(targetShieldGbp,0)} (${money(shieldGapGbp,0)} to go — about ${monthsToTarget} month${monthsToTarget===1?'':'s'} at current pace).`:`Emergency Shield target is ${money(targetShieldGbp,0)}. Create a positive monthly surplus to start building runway.`});
}else if(targetShieldGbp>0){
tips.push({cls:'',txt:`Emergency Shield target (${mp.targetRunwayMonths} months · ${money(targetShieldGbp,0)}) is fully funded — surplus can flow straight into ${goalName}.`});
}
}
return `<section class="cf-mentor-card"><div class="between"><div><div class="row" style="gap:6px"><span class="card-title">🧭 Bespoke Cashflow Mentor</span><span class="badge b-accent">${goalMeta.icon} ${esc(goalName)}</span><span class="badge b-muted">${esc(mp.tone)}</span></div><div class="card-sub">Guidance calibrated strictly to your own targets: ${mp.targetRunwayMonths}m shield · ${mp.targetSavingsRatePct}% savings · ${mp.essentialCapPct}% essentials cap</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" data-action="d115">⚙ Tune Criteria</button><button type="button" class="btn btn-sm btn-primary" data-action="d116">🪄 Modular Assistant</button></div></div>`
+`<div class="cf-mentor-grid"><div class="cf-mentor-pill"><span class="kpi-lbl">Target Shield (${mp.targetRunwayMonths}m)</span><div class="between"><b class="mono">${cf.runwayMonths}m / ${mp.targetRunwayMonths}m</b><span class="badge ${runwayPct>=100?'b-green':'b-accent'} mono">${runwayPct}%</span></div><div class="track"><div class="fill" style="width:${runwayPct}%"></div></div></div><div class="cf-mentor-pill"><span class="kpi-lbl">Savings Rate vs Target</span><div class="between"><b class="mono">${simSavRate}% / ${mp.targetSavingsRatePct}%</b><span class="badge ${simSavRate>=mp.targetSavingsRatePct?'b-green':'b-warm'}">${simSavRate>=mp.targetSavingsRatePct?'On Target':'Building'}</span></div><div class="track"><div class="fill" style="width:${Math.max(0,Math.min(100,Math.round((simSavRate/Math.max(1,mp.targetSavingsRatePct))*100)))}%"></div></div></div><div class="cf-mentor-pill"><span class="kpi-lbl">Essential Bills vs Cap</span><div class="between"><b class="mono">${essRatio}% / ${mp.essentialCapPct}%</b><span class="badge ${essRatio<=mp.essentialCapPct?'b-green':'b-rose'}">${essRatio<=mp.essentialCapPct?'Healthy':'Tight'}</span></div><div class="track"><div class="fill" style="width:${Math.max(0,Math.min(100,essRatio))}%"></div></div></div></div>`
+`<div class="stack" style="gap:6px">${tips.map(t=>`<div class="cf-mentor-tip ${t.cls}">${t.txt}</div>`).join('')}</div>`
+(hasEntries?`<div class="between" style="padding:9px 12px;border-radius:11px;background:var(--elev);border:1px solid var(--border);gap:10px"><div style="min-width:190px;flex:1"><div class="between" style="font-size:11.5px;font-weight:800"><span>🎛️ What-If Mentor Simulator</span><span class="mono" style="color:${mp.whatIfDelta>=0?'var(--green)':'var(--rose)'}">${mp.whatIfDelta>=0?'+':''}${fmtNative(mp.whatIfDelta,disp,0)}/mo</span></div><input type="range" min="-500" max="1000" step="25" value="${mp.whatIfDelta}" data-on-input="d117" aria-label="What-If monthly adjustment"></div><div class="row" style="gap:6px;font-size:11.8px"><span class="badge b-accent mono">Net: ${money(simNet,0,true)}/mo</span><span class="badge b-green mono">12m: ${money((Number(state.cashflow.openingSavings)||0)+simNet*12,0)}</span>${mp.whatIfDelta?`<button type="button" class="btn btn-sm btn-ghost" data-action="d118">Reset</button>`:''}</div></div>`:'')
+`</section>`;
}
function openCashflowWizard(startStep=1){
const mp=ensureCashflowMentorProfile();
const disp=state.displayCurrency||'GBP';
_cfWizDraft={
step:Math.max(1,Math.min(3,Number(startStep)||1)),
currency:disp,
primaryGoal:mp.primaryGoal,
customGoalLabel:mp.customGoalLabel||'',
targetRunwayMonths:mp.targetRunwayMonths,
targetSavingsRatePct:mp.targetSavingsRatePct,
essentialCapPct:mp.essentialCapPct,
payCycle:mp.payCycle||'monthly',
tone:mp.tone||'encouraging',
activeModules:mp.activeModules.slice(),
openingSavings:state.cashflow.openingSavings>0?Math.round(convertCurrency(state.cashflow.openingSavings,'GBP',disp)):'',
netHourlyWage:state.cashflow.netHourlyWage>0?convertCurrency(state.cashflow.netHourlyWage,'GBP',disp).toFixed(2):'',
replaceExisting:false,
rows:{}
};
CF_WIZ_MODULES.forEach(m=>{if(m.kind!=='meta')_cfWizDraft.rows[m.id]=[{id:uid(),name:'',amount:'',freq:m.id==='sinking'?'yearly':(mp.payCycle==='weekly'?'weekly':'monthly'),scope:m.scope,ess:m.ess}];});
renderCashflowWizardModal();
}
function _cfWizReadStep1(){
if(!_cfWizDraft)return;
const g=id=>document.getElementById(id);
if(g('cwCcy'))_cfWizDraft.currency=g('cwCcy').value||_cfWizDraft.currency;
if(g('cwGoal'))_cfWizDraft.primaryGoal=g('cwGoal').value||_cfWizDraft.primaryGoal;
if(g('cwCustomGoal'))_cfWizDraft.customGoalLabel=scrubUserText(g('cwCustomGoal').value||'').trim().slice(0,48);
if(g('cwRunway'))_cfWizDraft.targetRunwayMonths=Math.max(1,Math.min(24,Number(g('cwRunway').value)||6));
if(g('cwSavRate'))_cfWizDraft.targetSavingsRatePct=Math.max(5,Math.min(70,Number(g('cwSavRate').value)||20));
if(g('cwEssCap'))_cfWizDraft.essentialCapPct=Math.max(25,Math.min(85,Number(g('cwEssCap').value)||50));
if(g('cwPayCycle'))_cfWizDraft.payCycle=g('cwPayCycle').value||'monthly';
if(g('cwTone'))_cfWizDraft.tone=g('cwTone').value||'encouraging';
}
function _cfWizReadStep3(){
if(!_cfWizDraft)return;
const op=document.getElementById('cwOpenSav'),hw=document.getElementById('cwHourly'),rep=document.getElementById('cwReplace');
if(op)_cfWizDraft.openingSavings=op.value;
if(hw)_cfWizDraft.netHourlyWage=hw.value;
if(rep)_cfWizDraft.replaceExisting=!!rep.checked;
for(const modId of _cfWizDraft.activeModules){
const arr=_cfWizDraft.rows[modId];
if(!Array.isArray(arr))continue;
arr.forEach((r,idx)=>{
const nEl=document.getElementById(`cwr_n_${modId}_${idx}`);
const aEl=document.getElementById(`cwr_a_${modId}_${idx}`);
const fEl=document.getElementById(`cwr_f_${modId}_${idx}`);
const sEl=document.getElementById(`cwr_s_${modId}_${idx}`);
if(nEl)r.name=scrubUserText(nEl.value||'').trim();
if(aEl)r.amount=aEl.value;
if(fEl)r.freq=fEl.value;
if(sEl)r.scope=sEl.value;
});
}
}
function cfWizGoStep(nextStep){
if(!_cfWizDraft)return;
if(_cfWizDraft.step===1)_cfWizReadStep1();
if(_cfWizDraft.step===3)_cfWizReadStep3();
_cfWizDraft.step=Math.max(1,Math.min(3,Number(nextStep)||1));
tactileTick('tap');
renderCashflowWizardModal();
}
function cfWizToggleModule(modId){
if(!_cfWizDraft)return;
const idx=_cfWizDraft.activeModules.indexOf(modId);
if(idx>=0){
if(_cfWizDraft.activeModules.length<=1){showToast('Keep at least one module selected');return;}
_cfWizDraft.activeModules.splice(idx,1);
}else{
_cfWizDraft.activeModules.push(modId);
}
tactileTick('tap');
renderCashflowWizardModal();
}
function cfWizAddRow(modId){
if(!_cfWizDraft)return;
_cfWizReadStep3();
const meta=CF_WIZ_MODULES.find(m=>m.id===modId);
if(!meta||meta.kind==='meta')return;
_cfWizDraft.rows[modId]=_cfWizDraft.rows[modId]||[];
_cfWizDraft.rows[modId].push({id:uid(),name:'',amount:'',freq:modId==='sinking'?'yearly':(_cfWizDraft.payCycle==='weekly'?'weekly':'monthly'),scope:meta.scope,ess:meta.ess});
renderCashflowWizardModal();
}
function cfWizRemoveRow(modId,idx){
if(!_cfWizDraft)return;
_cfWizReadStep3();
const arr=_cfWizDraft.rows[modId];
if(!Array.isArray(arr))return;
if(arr.length<=1){arr[0].name='';arr[0].amount='';}
else arr.splice(idx,1);
renderCashflowWizardModal();
}
function renderCashflowWizardModal(){
if(!_cfWizDraft)return openCashflowWizard(1);
const d=_cfWizDraft,step=d.step;
const ccyMeta=WE_CURRENCIES[d.currency]||WE_CURRENCIES.GBP;
const stepper=`<div class="sa-stepper">${[[1,'1. Bespoke Criteria'],[2,'2. Pick Modules'],[3,'3. Entries & Apply']].map(([n,lbl])=>`<button type="button" class="sa-step-pill ${step===n?'active':(step>n?'done':'')}" data-action="d119" data-a0="${n}">${lbl}</button>`).join('')}</div>`;
let body='';
if(step===1){
body=`<div class="stack" style="gap:10px">`
+`<div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="cwCcy">Display Currency</label><select id="cwCcy" class="select">${Object.values(WE_CURRENCIES).map(c=>`<option value="${c.code}" ${d.currency===c.code?'selected':''}>${c.code} (${c.symbol.trim()}) — ${c.name}</option>`).join('')}</select></div><div class="qa-field"><label class="qa-label" for="cwPayCycle">Primary Pay Rhythm</label><select id="cwPayCycle" class="select">${[['monthly','Monthly'],['4weekly','4-Weekly'],['weekly','Weekly'],['irregular','Irregular / Freelance']].map(([k,l])=>`<option value="${k}" ${d.payCycle===k?'selected':''}>${l}</option>`).join('')}</select></div></div>`
+`<div class="qa-field"><label class="qa-label" for="cwGoal">Primary Financial Goal</label><select id="cwGoal" class="select" data-on-change="d120">${CF_MENTOR_GOALS.map(g=>`<option value="${g.id}" ${d.primaryGoal===g.id?'selected':''}>${g.icon} ${esc(g.label)}</option>`).join('')}</select></div>`
+`<div class="qa-field" id="cwCustomGoalWrap" style="display:${d.primaryGoal==='custom'?'flex':'none'}"><label class="qa-label" for="cwCustomGoal">Your Custom Goal</label><input id="cwCustomGoal" class="input" value="${esc(d.customGoalLabel)}" placeholder="Name what financial freedom looks like for you..."></div>`
+`<div class="qa-form-grid qa-cols-3"><div class="qa-field"><label class="qa-label" for="cwRunway">Target Shield (Months)</label><input id="cwRunway" class="input input-num" type="number" min="1" max="24" value="${d.targetRunwayMonths}"></div><div class="qa-field"><label class="qa-label" for="cwSavRate">Target Savings Rate (%)</label><input id="cwSavRate" class="input input-num" type="number" min="5" max="70" value="${d.targetSavingsRatePct}"></div><div class="qa-field"><label class="qa-label" for="cwEssCap">Essential Bills Cap (%)</label><input id="cwEssCap" class="input input-num" type="number" min="25" max="85" value="${d.essentialCapPct}"></div></div>`
+`<div class="qa-field"><label class="qa-label" for="cwTone">Cashflow Mentor Tone</label><select id="cwTone" class="select"><option value="encouraging" ${d.tone==='encouraging'?'selected':''}>🌿 Encouraging &amp; Supportive</option><option value="analytical" ${d.tone==='analytical'?'selected':''}>📊 Analytical &amp; Data-First</option><option value="direct" ${d.tone==='direct'?'selected':''}>⚡ Direct &amp; Action-Focused</option></select></div>`
+`<div class="between mt-10"><button type="button" class="btn btn-sm" data-action="d121">Save Criteria Only</button><button type="button" class="btn btn-primary" data-action="d122">Next: Pick Modules →</button></div></div>`;
}else if(step===2){
body=`<div class="stack" style="gap:10px"><div style="font-size:12.4px;color:var(--text-soft)">Toggle only the modular building blocks you want to configure right now:</div>`
+`<div class="cf-wiz-mod-grid">${CF_WIZ_MODULES.map(m=>{const on=d.activeModules.includes(m.id);return `<button type="button" class="cf-wiz-mod ${on?'active':''}" data-action="d123" data-a0="${esc(m.id)}"><div class="between"><b style="font-size:12.8px">${m.icon} ${esc(m.title)}</b><span class="badge ${on?'b-green':'b-muted'}">${on?'Included':'Off'}</span></div><span style="font-size:11.4px;color:var(--text-muted)">${esc(m.desc)}</span></button>`;}).join('')}</div>`
+`<div class="between mt-10"><button type="button" class="btn btn-sm" data-action="d124">← Back</button><div class="row" style="gap:6px"><button type="button" class="btn btn-sm" data-action="d121">Save Criteria</button><button type="button" class="btn btn-primary" data-action="d125">Next: Enter Your Numbers →</button></div></div></div>`;
}else{
const modBlocks=d.activeModules.map(modId=>{
const m=CF_WIZ_MODULES.find(x=>x.id===modId);
if(!m)return'';
if(m.kind==='meta'){
return `<div class="sa-opt-card"><b style="font-size:12.8px">${m.icon} ${esc(m.title)} (${d.currency})</b><div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="cwOpenSav">Current Emergency Savings (${ccyMeta.symbol.trim()})</label><input id="cwOpenSav" class="input input-num" type="number" step="1" value="${esc(d.openingSavings)}" placeholder="0"></div><div class="qa-field"><label class="qa-label" for="cwHourly">Net Hourly Wage (${ccyMeta.symbol.trim()}/hr · Optional)</label><input id="cwHourly" class="input input-num" type="number" step="0.5" value="${esc(d.netHourlyWage)}" placeholder="0.00"></div></div></div>`;
}
const rows=d.rows[modId]||[];
return `<div class="sa-opt-card"><div class="between"><b style="font-size:12.8px">${m.icon} ${esc(m.title)}</b><button type="button" class="btn btn-sm btn-soft" data-action="d126" data-a0="${esc(modId)}">+ Add Row</button></div><div class="stack" style="gap:6px">${rows.map((r,idx)=>`<div class="cf-wiz-row"><input id="cwr_n_${modId}_${idx}" class="input input-sm" value="${esc(r.name)}" placeholder="Item name..."><input id="cwr_a_${modId}_${idx}" class="input input-sm input-num" type="number" step="0.01" value="${esc(r.amount)}" placeholder="${ccyMeta.symbol.trim()} 0"><select id="cwr_f_${modId}_${idx}" class="select select-sm">${CASH_FREQS.map(f=>`<option value="${f.id}" ${r.freq===f.id?'selected':''}>${f.label}</option>`).join('')}</select><select id="cwr_s_${modId}_${idx}" class="select select-sm"><option value="household" ${r.scope==='household'?'selected':''}>🏠 Household</option><option value="personal" ${r.scope==='personal'?'selected':''}>👤 Personal</option></select><button type="button" class="btn btn-icon btn-ghost" data-action="d127" data-a0="${esc(modId)}" data-a1="${idx}" aria-label="Remove row">✕</button></div>`).join('')}</div></div>`;
}).join('');
body=`<form class="stack" style="gap:10px" data-on-submit="d128">${modBlocks}<label class="qa-check-pill" style="align-self:flex-start"><input type="checkbox" id="cwReplace" ${d.replaceExisting?'checked':''}> Replace existing Cashflow entries instead of adding</label><div class="between mt-10"><button type="button" class="btn btn-sm" data-action="d122">← Back to Modules</button><button type="submit" class="btn btn-primary">✓ Save Criteria &amp; Apply</button></div></form>`;
}
openModal(`<div class="between mb-10"><div><div class="card-title">🪄 Modular Cashflow Assistant</div><div class="card-sub">Configure bespoke criteria, modules, and personal mentor targets in ${esc(d.currency)}.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>${stepper}${body}`);
}
function runCashflowWizard(criteriaOnly=false){
if(!_cfWizDraft)return;
if(_cfWizDraft.step===1)_cfWizReadStep1();
if(_cfWizDraft.step===3)_cfWizReadStep3();
const d=_cfWizDraft;
const mp=ensureCashflowMentorProfile();
mp.configured=true;
mp.primaryGoal=d.primaryGoal;
mp.customGoalLabel=d.customGoalLabel;
mp.targetRunwayMonths=d.targetRunwayMonths;
mp.targetSavingsRatePct=d.targetSavingsRatePct;
mp.essentialCapPct=d.essentialCapPct;
mp.payCycle=d.payCycle;
mp.tone=d.tone;
mp.activeModules=d.activeModules.slice();
if(WE_CURRENCIES[d.currency]){state.displayCurrency=d.currency;state.currency=WE_CURRENCIES[d.currency].symbol;}
let addedCount=0;
if(!criteriaOnly){
if(d.activeModules.includes('savings')){
if(String(d.openingSavings||'').trim()!==''){state.cashflow.openingSavings=Math.max(0,convertCurrency(Number(d.openingSavings)||0,d.currency,'GBP'));}
if(String(d.netHourlyWage||'').trim()!==''){state.cashflow.netHourlyWage=Math.max(0,convertCurrency(Number(d.netHourlyWage)||0,d.currency,'GBP'));}
}
if(d.replaceExisting)state.cashflow.items=[];
for(const modId of d.activeModules){
const meta=CF_WIZ_MODULES.find(m=>m.id===modId);
if(!meta||meta.kind==='meta')continue;
const rows=d.rows[modId]||[];
rows.forEach((r,idx)=>{
const amt=Number(r.amount)||0;
if(amt<=0)return;
const nm=scrubUserText(r.name||'').trim()||`${meta.title} #${idx+1}`;
state.cashflow.items.push({
id:uid(),name:nm,kind:meta.kind,scope:r.scope||meta.scope,freq:r.freq||'monthly',
amount:amt,currency:d.currency,essential:!!meta.ess,dueDate:todayISO(),syncCal:true,
custom:{'Provider / Account':meta.title,'Notes':''}
});
addedCount++;
});
}
}
_cfWizDraft=null;
tactileTick('done');
saveState();closeModal();renderAll();
showToast(criteriaOnly?'🧭 Bespoke Cashflow Mentor criteria saved':`🪄 Saved criteria${addedCount?` & added ${addedCount} entry(s)`:''}`);
}
function exportCashflowCsv(){const cf=state.cashflow.customFields||[];const rows=[['Date','Name','Kind','Scope','Freq','Amount','Currency','EssentialBurn','CalSync','MonthlyEqGBP',...cf],...state.cashflow.items.map(it=>[it.dueDate||todayISO(),it.name,it.kind,it.scope,it.freq,it.kind==='income'?it.amount:-Math.abs(it.amount),it.currency||'GBP',it.essential?'Yes':'No',it.syncCal?'Yes':'No',normaliseToMonthly(it.amount,it.freq,it.currency).toFixed(2),...cf.map(f=>(it.custom&&it.custom[f])||'')])];const blob=new Blob([rows.map(r=>r.map(safeCsvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`MORNDEL-Cashflow-${todayISO()}.csv`;a.click();showToast('Spreadsheet exported');}
let _dbAddOpen=false;
function toggleDbAddDrawer(force){_dbAddOpen=typeof force==='boolean'?force:!_dbAddOpen;tactileTick('tap');renderWorkspace();if(_dbAddOpen)setTimeout(()=>document.getElementById('dbName')?.focus(),25);}
function setDebtStrategy(strat){state.wealth.debtStrategy=strat==='snowball'?'snowball':'avalanche';tactileTick('tap');saveState();renderWorkspace();}
function setDebtExtraPreset(gbpVal){state.wealth.debtExtraMonthly=Math.max(0,Number(gbpVal)||0);tactileTick('tap');saveState();renderWorkspace();}
function fmtPayoffMonth(monthsAhead){if(!monthsAhead||!Number.isFinite(monthsAhead))return'Paid off';const d=new Date(getAuthoritativeNowMs());d.setMonth(d.getMonth()+monthsAhead);return d.toLocaleDateString('en-GB',{month:'short',year:'numeric'});}
function openEditDebtModal(id){
const d=(state.wealth.debts||[]).find(x=>x.id===id);
if(!d)return;
const disp=state.displayCurrency||'GBP',sym=(WE_CURRENCIES[disp]?.symbol||'£').trim();
openModal(`<div class="between mb-10"><div><div class="card-title">✎ Edit Account</div><div class="card-sub">Fine-tune balance, APR, minimum payment, or due day — your fastest debt-free path recalculates instantly.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<form class="stack" data-on-submit="d129" data-su0="${esc(d.id)}">`
+`<div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="edDbName">Account Name</label><input id="edDbName" class="input" value="${esc(d.name)}" required></div><div class="qa-field"><label class="qa-label" for="edDbBal">Balance (${sym})</label><input id="edDbBal" class="input input-num" type="number" step="0.01" value="${Number(convertCurrency(d.balance,'GBP',disp).toFixed(2))}" required></div></div>`
+`<div class="qa-form-grid qa-cols-3"><div class="qa-field"><label class="qa-label" for="edDbApr">Interest Rate %</label><input id="edDbApr" class="input input-num" type="number" step="0.1" value="${Number(d.apr)||0}"></div><div class="qa-field"><label class="qa-label" for="edDbMin">Minimum / Mo (${sym})</label><input id="edDbMin" class="input input-num" type="number" step="0.01" value="${Number(convertCurrency(d.minPay,'GBP',disp).toFixed(2))}"></div><div class="qa-field"><label class="qa-label" for="edDbDay">Due Day (1–28)</label><input id="edDbDay" class="input input-num" type="number" min="1" max="28" value="${Number(d.dueDay)||15}"></div></div>`
+`<div class="qa-action-row"><button type="button" class="btn btn-rose btn-sm" data-action="d130" data-a0="${esc(d.id)}">Remove</button><button type="submit" class="btn btn-primary">Save Changes</button></div></form>`);
}
function saveEditedDebt(id){
const d=(state.wealth.debts||[]).find(x=>x.id===id);
if(!d)return;
const disp=state.displayCurrency||'GBP';
const name=neutraliseFormulaPrefix(document.getElementById('edDbName')?.value||'');
const bal=Math.max(0,convertCurrency(Number(document.getElementById('edDbBal')?.value||0),disp,'GBP'));
if(!name){showToast('Enter an account name');return;}
d.name=name;
d.balance=Math.round(bal*100)/100;
d.apr=Math.max(0,Number(document.getElementById('edDbApr')?.value||0));
d.minPay=Math.max(0,convertCurrency(Number(document.getElementById('edDbMin')?.value||0),disp,'GBP'));
d.dueDay=Math.max(1,Math.min(28,Number(document.getElementById('edDbDay')?.value||15)));
tactileTick('done');saveState();closeModal();renderWorkspace();showToast(`Updated "${d.name}"`);
}
function openLogDebtPaymentModal(id){
const d=(state.wealth.debts||[]).find(x=>x.id===id);
if(!d)return;
const disp=state.displayCurrency||'GBP',sym=(WE_CURRENCIES[disp]?.symbol||'£').trim();
const suggested=Math.round(convertCurrency(Math.min(d.balance,d.minPay+state.wealth.debtExtraMonthly),'GBP',disp));
openModal(`<div class="between mb-10"><div><div class="card-title">💳 Record Payment</div><div class="card-sub">${esc(d.name)} · Current balance ${money(d.balance)}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<form class="stack" data-on-submit="d131" data-su0="${esc(d.id)}">`
+`<div class="qa-field"><label class="qa-label" for="payDbAmt">Payment Amount (${sym})</label><input id="payDbAmt" class="input input-num" type="number" step="0.01" value="${suggested}" required></div>`
+`<div class="row" style="gap:6px">${[50,100,250].map(v=>`<button type="button" class="btn btn-sm" data-action="d132" data-a0="${v}">${sym}${v}</button>`).join('')}<button type="button" class="btn btn-sm btn-soft" data-action="d132" data-a0="${Number(convertCurrency(d.balance,'GBP',disp).toFixed(2))}">Pay Full Balance</button></div>`
+`<button type="submit" class="btn btn-primary">Apply Payment</button></form>`);
setTimeout(()=>document.getElementById('payDbAmt')?.focus(),25);
}
function applyDebtPayment(id){
const d=(state.wealth.debts||[]).find(x=>x.id===id);
if(!d)return;
const disp=state.displayCurrency||'GBP';
const rawAmt=Math.max(0,Number(document.getElementById('payDbAmt')?.value||0));
if(rawAmt<=0){showToast('Enter a positive payment amount');return;}
const gbpAmt=convertCurrency(rawAmt,disp,'GBP');
const prevBal=d.balance;
d.balance=Math.max(0,Math.round((d.balance-gbpAmt)*100)/100);
tactileTick('done');saveState();closeModal();renderAll();
showToast(d.balance<=0?`🎉 Paid off "${d.name}"!`:`Applied ${money(gbpAmt,2)} to "${d.name}"`,()=>{d.balance=prevBal;saveState();renderAll();});
}
function addDebtItem(){const disp=state.displayCurrency||'GBP',name=neutraliseFormulaPrefix(document.getElementById('dbName')?.value||'');const balance=convertCurrency(Number(document.getElementById('dbBal')?.value||0),disp,'GBP');const apr=Number(document.getElementById('dbApr')?.value||0),minPay=Math.max(0,convertCurrency(Number(document.getElementById('dbMin')?.value||0),disp,'GBP'));const rawDue=Number(document.getElementById('dbDay')?.value||0);const dueDay=rawDue>=1?Math.max(1,Math.min(28,Math.round(rawDue))):1;if(!name||balance<=0){showToast('Enter debt name & balance');return;}
state.wealth.debts.push({id:uid(),name,balance,apr,minPay,dueDay});_dbAddOpen=false;tactileTick('done');saveState();renderWorkspace();showToast(`Added ${name} (${apr}%)`);}
function deleteDebtItem(id){const i=state.wealth.debts.findIndex(d=>d.id===id);if(i<0)return;const rem=state.wealth.debts.splice(i,1)[0];saveState();renderWorkspace();showToast(`Removed "${rem.name}"`,()=>{state.wealth.debts.splice(i,0,rem);saveState();renderWorkspace();});}
function updateDebtControls(){const disp=state.displayCurrency||'GBP';state.wealth.debtStrategy=document.getElementById('dbStratSel')?.value||'avalanche';state.wealth.debtExtraMonthly=Math.max(0,convertCurrency(Number(document.getElementById('dbExtraInp')?.value||0),disp,'GBP'));saveState();renderWorkspace();}
function updateInvestSettings(){const inv=state.wealth.invest,disp=state.displayCurrency||'GBP';inv.currentPortfolio=Math.max(0,convertCurrency(Number(document.getElementById('invPort')?.value||0),disp,'GBP'));inv.monthlyContrib=Math.max(0,convertCurrency(Number(document.getElementById('invMon')?.value||0),disp,'GBP'));inv.nominalReturnPct=Math.max(0,Number(document.getElementById('invRet')?.value||0));inv.inflationPct=Math.max(0,Number(document.getElementById('invInf')?.value||0));inv.years=Math.max(0,Math.min(45,Number(document.getElementById('invYrs')?.value||0)));inv.isaUsed=Math.max(0,Math.min(20000,Number(document.getElementById('invIsa')?.value||0)));inv.sippUsed=Math.max(0,Math.min(60000,Number(document.getElementById('invSipp')?.value||0)));inv.lisaUsed=Math.max(0,Math.min(4000,Number(document.getElementById('invLisa')?.value||0)));saveState();renderWorkspace();}
function updatePieSlice(id,field,val){const s=state.wealth.pieSlices.find(x=>x.id===id);if(!s)return;s[field]=field==='currentVal'?Math.max(0,convertCurrency(Number(val)||0,state.displayCurrency||'GBP','GBP')):Math.max(0,Number(val)||0);saveState();renderWorkspace();}
function addPieSlice(){const name=neutraliseFormulaPrefix(document.getElementById('pieNewName')?.value||'');if(!name){showToast('Name the asset slice');return;}
const palette=['#0d7a66','#4f46e5','#0284c7','#d97706','#10b981','#e11d48','#7c3aed'];state.wealth.pieSlices.push({id:uid(),name,targetPct:Math.max(1,Number(document.getElementById('pieNewPct')?.value||5)),currentVal:Math.max(0,convertCurrency(Number(document.getElementById('pieNewVal')?.value||0),state.displayCurrency||'GBP','GBP')),expectedReturn:Math.max(0,Number(document.getElementById('pieNewRet')?.value||6)),color:palette[state.wealth.pieSlices.length%palette.length]});tactileTick('done');saveState();renderWorkspace();}
function deletePieSlice(id){if(state.wealth.pieSlices.length<=1){showToast('Keep at least 1 slice');return;}state.wealth.pieSlices=state.wealth.pieSlices.filter(x=>x.id!==id);saveState();renderWorkspace();}
function getActiveCircle(){const list=state.pardner?.circles||[];return list.find(c=>c.id===state.pardner.activeCircleId)||list[0]||null;}
function computeFallbackRef(c){const s=`${c.id}|${c.currentCycle}|${c.members.map(m=>m.paidThisCycle?1:0).join('')}|${todayISO()}`;let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
return'REF-'+(h>>>0).toString(16).toUpperCase().padStart(8,'0');}
let cachedRefs={};async function refreshReceiptRef(c){if(!c)return'';const payload=`${c.id}|${c.name}|${c.currentCycle}|${c.handAmount}|${c.members.map(m=>m.name+':'+(m.paidThisCycle?1:0)).join(',')}|${todayISO()}`;if(window.crypto&&crypto.subtle&&window.TextEncoder){try{const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload));cachedRefs[c.id]='VER-'+Array.from(new Uint8Array(buf)).slice(0,4).map(b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();const el=document.getElementById('receiptVerBadge');if(el)el.textContent=cachedRefs[c.id];return cachedRefs[c.id];}catch(e){}}
cachedRefs[c.id]=computeFallbackRef(c);return cachedRefs[c.id];}
function getReceiptRef(c){return cachedRefs[c.id]||computeFallbackRef(c);}
function togglePardnerPaid(mid){const c=getActiveCircle();if(!c)return;const m=c.members.find(x=>x.id===mid);if(!m)return;m.paidThisCycle=!m.paidThisCycle;if(m.paidThisCycle)m.shielded=false;c.ledger.unshift({id:uid(),date:todayISO(),note:`${m.name} marked ${m.paidThisCycle?'PAID':'PENDING'} (${money(c.handAmount)}) · Cycle ${c.currentCycle}`});tactileTick(m.paidThisCycle?'done':'tap');refreshReceiptRef(c);saveState();renderWorkspace();}
function shieldPardnerSlot(mid){const c=getActiveCircle();if(!c)return;const m=c.members.find(x=>x.id===mid);if(!m||m.paidThisCycle||m.shielded)return;const stakePence=Math.round(c.handAmount*100);if((c.shieldVaultPence||0)<stakePence){showToast('Mutual Buffer Vault below 1 hand');return;}
m.shielded=true;c.shieldVaultPence-=stakePence;c.ledger.unshift({id:uid(),date:todayISO(),note:`🛡️ Mutual Buffer Shield covered ${m.name} (${money(c.handAmount)}) — zero payout delay`});tactileTick('done');refreshReceiptRef(c);saveState();renderWorkspace();showToast(`🛡️ Mutual Buffer covered ${m.name} — zero payout delay`);}
function updatePardnerAffordability(){const a=state.pardner.ais,p=id=>Math.round((Number(document.getElementById(id)?.value)||0)*100);a.m1=p('paM1');a.m2=p('paM2');a.m3=p('paM3');a.housing=p('paHouse');a.nonHousing=p('paNon');a.clearedCash=p('paCash');a.reqCommit=p('paReq');a.reqBuffer=p('paReq');a.dca=!!document.getElementById('paDca')?.checked;saveState();renderWorkspace();showToast('Updated Affordability Check');}
function advancePardnerCycle(){const c=getActiveCircle();if(!c)return;const rec=c.members.find(m=>m.drawOrder===c.currentCycle)||c.members[0];if(rec)rec.receivedDraw=true;c.ledger.unshift({id:uid(),date:todayISO(),note:`✅ Cycle ${c.currentCycle} Draw (${money(c.handAmount*c.members.length)}) released to ${rec?rec.name:'Member'}`});c.currentCycle=c.currentCycle>=c.members.length?1:c.currentCycle+1;c.members.forEach(m=>{m.paidThisCycle=false;m.shielded=false;if(c.currentCycle===1)m.receivedDraw=false;});tactileTick('done');playChime();refreshReceiptRef(c);saveState();renderWorkspace();showToast(`🤝 Draw released! Cycle ${c.currentCycle} open`);}
function addPardnerMember(){const c=getActiveCircle(),inp=document.getElementById('newPmName'),n=neutraliseFormulaPrefix(inp?.value||'');if(!c||!n)return;c.members.push({id:uid(),name:n,drawOrder:c.members.length+1,paidThisCycle:false,receivedDraw:false,shielded:false});inp.value='';saveState();renderWorkspace();}
function openNewPardnerCircleModal(){openModal(`<div class="between mb-10"><div class="card-title">🤝 Create New Pardner Circle</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><form class="stack" data-on-submit="d133"><div class="qa-field"><label class="qa-label" for="npName">Circle Name</label><input id="npName" class="input" placeholder="Circle name" required></div><div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="npBanker">Banker</label><input id="npBanker" class="input" placeholder="Banker name"></div><div class="qa-field"><label class="qa-label" for="npHand">Hand Amount (£)</label><input id="npHand" class="input input-num" type="number" min="5" placeholder="0" required></div></div><div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="npFreq">Frequency</label><select id="npFreq" class="select"><option value="weekly">Weekly</option><option value="4weekly" selected>4-Weekly</option><option value="monthly">Monthly</option></select></div><div class="qa-field"><label class="qa-label" for="npDate">First Draw Date</label><input id="npDate" class="input mono" type="date"></div></div><button type="submit" class="btn btn-primary">Launch Circle</button></form>`);}
function createPardnerCircle(){const name=neutraliseFormulaPrefix(document.getElementById('npName').value||'');if(!name)return;const rawHand=Number(document.getElementById('npHand').value||0);if(rawHand<5){showToast('Enter a hand amount (min 5)');return;}const hand=rawHand;const c={id:uid(),name,banker:neutraliseFormulaPrefix(document.getElementById('npBanker').value||'')||'Banker',handAmount:hand,frequency:document.getElementById('npFreq').value||'4weekly',currentCycle:1,mySlot:1,feePence:hand<=5?0:150,bufferMult:1,shieldVaultPence:Math.round(hand*400),nextDrawDate:document.getElementById('npDate').value||offsetISO(14),syncCal:true,rules:'Zero-interest rotating community savings · Fair-Value <=1.50% cap.',members:[{id:uid(),name:'You (Founder)',drawOrder:1,paidThisCycle:true,receivedDraw:false,shielded:false}],ledger:[{id:uid(),date:todayISO(),note:`Circle "${name}" created.`}]};state.pardner.circles.push(c);state.pardner.activeCircleId=c.id;saveState();closeModal();renderWorkspace();showToast(`🤝 Created "${name}"`);}
function syncPardnerToCashflow(){const c=getActiveCircle();if(!c)return;state.cashflow.items.unshift({id:uid(),name:`Pardner Hand: ${c.name}`,kind:'expense',scope:'personal',freq:c.frequency,amount:c.handAmount,currency:'GBP',essential:false,dueDate:c.nextDrawDate||todayISO(),syncCal:true,custom:{'Provider / Account':c.banker,'Notes':`Pot ${money(c.handAmount*c.members.length)}`}});saveState();showToast('Synced hand to Cashflow & Calendar');}
function buildPardnerShareText(fmt){const c=getActiveCircle();if(!c)return'';const pot=c.handAmount*c.members.length,paid=c.members.filter(m=>m.paidThisCycle||m.shielded),pend=c.members.filter(m=>!m.paidThisCycle&&!m.shielded);const pct=Math.round((paid.length/Math.max(1,c.members.length))*100),rec=c.members.find(m=>m.drawOrder===c.currentCycle)||c.members[0],ref=getReceiptRef(c);if(fmt==='sms')return `PARDNER RECEIPT: ${c.name} (${ref}) | Cycle ${c.currentCycle}/${c.members.length} (${c.frequency}) | Hand ${money(c.handAmount)} | Pot ${money(pot)} | Covered ${money(paid.length*c.handAmount)} (${paid.length}/${c.members.length}, ${pct}%) | Next Draw: ${rec?rec.name:'TBD'} on ${c.nextDrawDate}. Paid/Shielded: ${paid.map(m=>m.name).join(', ')||'None'}. Pending: ${pend.map(m=>m.name).join(', ')||'None'}.`;return[`🤝 *PARDNER STATEMENT RECEIPT*`,`*${c.name}*`,`Ref: ${ref} · Cycle ${c.currentCycle}/${c.members.length} (${c.frequency})`,`Banker: ${c.banker} · Issued: ${todayISO()}`,``,`💷 *Hand Throw:* ${money(c.handAmount)} | *Full Pot:* ${money(pot)}`,`✅ *Covered:* ${money(paid.length*c.handAmount)} (${paid.length}/${c.members.length} · ${pct}%)`,`★ *Next Draw:* *${rec?rec.name:'TBD'}* on ${c.nextDrawDate}`,``,`*Member Roster:*`,...c.members.map(m=>`${m.shielded?'🛡️':(m.paidThisCycle?'✅':'⏳')} #${m.drawOrder} ${m.name} — ${m.shielded?'SHIELDED':(m.paidThisCycle?'PAID ('+money(c.handAmount)+')':'PENDING')}${m.drawOrder===c.currentCycle?' ★ NEXT DRAW':(m.receivedDraw?' [Drawn]':'')}`),``,`_${c.rules}_`,`_MORNDEL · Verified Community Ledger_`].join('\n');}
function copyPardnerSummary(fmt){const txt=buildPardnerShareText(fmt);if(!txt)return;const finish=()=>{tactileTick('done');logCartoActivity(`Copied Pardner ${fmt==='sms'?'SMS':'WhatsApp'}`,'money');showToast(fmt==='sms'?'📱 SMS summary copied!':'💬 WhatsApp summary copied!');};if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(txt).then(finish).catch(()=>{fallbackCopy(txt);finish();});else{fallbackCopy(txt);finish();}}
function fallbackCopy(txt){const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e){}document.body.removeChild(ta);}
function launchPardnerShareApp(fmt){if(isAppOffline()){copyPardnerSummary(fmt);showToast('🔒 Offline Mode — copied to clipboard instead');return;}
const txt=buildPardnerShareText(fmt);if(!txt)return;if(fmt==='sms')window.location.href=`sms:?&body=${encodeURIComponent(txt)}`;else window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`,'_blank','noopener,noreferrer');}
function openPardnerReceiptModal(){const c=getActiveCircle();if(!c)return;refreshReceiptRef(c);const pot=c.handAmount*c.members.length,paidCnt=c.members.filter(m=>m.paidThisCycle||m.shielded).length,rec=c.members.find(m=>m.drawOrder===c.currentCycle)||c.members[0],ref=getReceiptRef(c);openModal(`<div class="between mb-10 no-print"><div><div class="card-title">🧾 Pardner Statement Receipt</div><div class="card-sub">Build effortless group trust — share clear receipts via WhatsApp or SMS, export as an image, or print.</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-primary" data-action="d134">💬 Copy WhatsApp</button><button type="button" class="btn btn-sm btn-soft" data-action="d135">📱 Copy SMS</button><button type="button" class="btn btn-sm" data-action="d136">📲 WA</button><button type="button" class="btn btn-sm btn-soft" data-action="d137">⬇ Save Image</button><button type="button" class="btn btn-sm" data-action="d138">🖨 Print</button><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div></div><details class="mb-10 no-print" style="padding:8px 11px;border-radius:11px;background:var(--soft);border:1px solid var(--border)"><summary style="cursor:pointer;font-size:12px;font-weight:750;color:var(--accent)">Preview WhatsApp / SMS Summary</summary><div class="share-preview mt-10">${esc(buildPardnerShareText('wa'))}</div></details><div class="receipt-paper"><div class="between" style="border-bottom:2px solid #0d7a66;padding-bottom:12px;margin-bottom:14px"><div><div style="font-size:10.5px;font-weight:800;letter-spacing:0.08em;color:#0d7a66">OFFICIAL PARDNER STATEMENT RECEIPT</div><div style="font-size:20px;font-weight:850">${esc(c.name)}</div><div style="font-size:12px;color:#4b5563">Banker: <b>${esc(c.banker)}</b> · ${esc(c.frequency)} · Issued ${todayISO()}</div></div><div style="text-align:right"><div style="font-size:10.5px;font-weight:800;color:#6b7280">VERIFICATION REF</div><div class="mono" id="receiptVerBadge" style="font-size:14px;font-weight:850;color:#0d7a66">${ref}</div><div style="font-size:11.5px;color:#4b5563">Cycle ${c.currentCycle} of ${c.members.length}</div></div></div><div class="grid-4 mb-10" style="gap:8px"><div style="padding:10px;border-radius:10px;background:#f3f4f6"><div style="font-size:10px;font-weight:800;color:#6b7280">HAND</div><div class="mono" style="font-size:17px;font-weight:850">${money(c.handAmount)}</div></div><div style="padding:10px;border-radius:10px;background:#ecfdf5"><div style="font-size:10px;font-weight:800;color:#047857">FULL POT</div><div class="mono" style="font-size:17px;font-weight:850;color:#047857">${money(pot)}</div></div><div style="padding:10px;border-radius:10px;background:#f3f4f6"><div style="font-size:10px;font-weight:800;color:#6b7280">COVERED</div><div class="mono" style="font-size:17px;font-weight:850">${paidCnt}/${c.members.length} (${money(paidCnt*c.handAmount)})</div></div><div style="padding:10px;border-radius:10px;background:#fef3c7"><div style="font-size:10px;font-weight:800;color:#b45309">NEXT PAYOUT</div><div style="font-size:14px;font-weight:850;color:#92400e">${rec?esc(rec.name):'—'}</div><div class="mono" style="font-size:10.5px;color:#92400e">${esc(c.nextDrawDate)}</div></div></div><div class="table-wrap"><table><thead><tr><th>#</th><th>Member</th><th>Status</th><th>Covered</th><th>Draw</th></tr></thead><tbody>${c.members.map(m=>`<tr><td class="mono"><b>#${m.drawOrder}</b></td><td><b>${esc(m.name)}</b> ${m.drawOrder===c.currentCycle?'★':''}</td><td style="font-weight:800;color:${m.shielded?'#4f46e5':(m.paidThisCycle?'#059669':'#dc2626')};">${m.shielded?'🛡️ SHIELDED':(m.paidThisCycle?'✓ PAID':'○ PENDING')}</td><td class="mono">${(m.paidThisCycle||m.shielded)?money(c.handAmount):money(0)}</td><td>${m.receivedDraw?'Received':(m.drawOrder===c.currentCycle?'Next':'Queued')}</td></tr>`).join('')}</tbody></table></div><div class="between mt-10" style="font-size:11.5px;color:#6b7280;border-top:1px dashed #d1d5db;padding-top:10px"><span>${esc(c.rules)}</span><span class="mono">0% Interest · Community Verified</span></div></div><canvas id="pardnerReceiptCv" width="880" height="860" style="display:none"></canvas>`);}
function downloadPardnerReceiptPng(){const c=getActiveCircle(),cv=document.getElementById('pardnerReceiptCv');if(!c||!cv)return;const h=Math.max(720,410+c.members.length*44);cv.height=h;const ctx=cv.getContext('2d'),pot=c.handAmount*c.members.length,paid=c.members.filter(m=>m.paidThisCycle||m.shielded).length,rec=c.members.find(m=>m.drawOrder===c.currentCycle)||c.members[0];ctx.fillStyle='#fff';ctx.fillRect(0,0,880,h);ctx.fillStyle='#0d7a66';ctx.fillRect(0,0,880,12);ctx.fillStyle='#0d7a66';ctx.font='800 14px Inter, sans-serif';ctx.fillText('MORNDEL · OFFICIAL PARDNER STATEMENT RECEIPT',44,56);ctx.fillStyle='#111827';ctx.font='800 32px Inter, sans-serif';ctx.fillText(c.name,44,96);ctx.fillStyle='#4b5563';ctx.font='600 15px Inter, sans-serif';ctx.fillText(`Banker: ${c.banker} · Cycle ${c.currentCycle}/${c.members.length} (${c.frequency}) · Ref ${getReceiptRef(c)} · ${todayISO()}`,44,128);[['HAND',money(c.handAmount)],['FULL POT',money(pot)],['COVERED',`${money(paid*c.handAmount)} (${paid}/${c.members.length})`],['NEXT DRAW',rec?rec.name:'—']].forEach(([k,v],i)=>{const x=44+i*202;ctx.fillStyle=i===1?'#ecfdf5':(i===3?'#fef3c7':'#f3f4f6');ctx.beginPath();ctx.roundRect(x,152,188,74,12);ctx.fill();ctx.fillStyle='#6b7280';ctx.font='700 11px Inter, sans-serif';ctx.fillText(k,x+14,178);ctx.fillStyle='#111827';ctx.font='800 19px Inter, sans-serif';ctx.fillText(v.slice(0,16),x+14,208);});c.members.forEach((m,i)=>{const y=290+i*44;if(m.drawOrder===c.currentCycle){ctx.fillStyle='#ecfdf5';ctx.fillRect(44,y-24,792,34);}
ctx.fillStyle='#111827';ctx.font='700 15px monospace';ctx.fillText('#'+m.drawOrder,48,y);ctx.font='700 15px Inter, sans-serif';ctx.fillText(m.name+(m.drawOrder===c.currentCycle?' ★':''),120,y);ctx.fillStyle=m.shielded?'#4f46e5':(m.paidThisCycle?'#059669':'#dc2626');ctx.fillText(m.shielded?'SHIELDED':(m.paidThisCycle?'PAID':'PENDING'),470,y);ctx.fillStyle='#111827';ctx.font='700 15px monospace';ctx.fillText((m.paidThisCycle||m.shielded)?money(c.handAmount):money(0),630,y);ctx.fillStyle='#6b7280';ctx.font='600 14px Inter, sans-serif';ctx.fillText(m.receivedDraw?'Received':(m.drawOrder===c.currentCycle?'Next':'Queued'),745,y);});const a=document.createElement('a');a.download=`MORNDEL-Pardner-Cycle${c.currentCycle}.png`;a.href=cv.toDataURL('image/png');a.click();showToast('🧾 PNG Receipt downloaded!');}
function getActiveNote(){const list=state.notes||[];return list.find(n=>n.id===state.activeNoteId)||list[0]||null;}
function createNewNote(){const n={id:uid(),title:'Untitled Note',body:'',updatedAt:todayISO()};state.notes.unshift(n);state.activeNoteId=n.id;tactileTick('done');saveState();renderWorkspace();setTimeout(()=>document.getElementById('noteTitleInp')?.focus(),20);}
function updateActiveNote(field,val){const n=getActiveNote();if(!n)return;n[field]=scrubUserText(val);n.updatedAt=todayISO();saveState();const wc=document.getElementById('noteWordCount');if(wc){const words=(n.body||'').trim()?(n.body||'').trim().split(/\s+/).length:0;wc.textContent=`${words} words · ${(n.body||'').length} chars`;}
const btn=document.getElementById('noteBtn_'+n.id);if(btn&&field==='title'){const b=btn.querySelector('b');if(b)b.textContent=n.title||'Untitled Note';}}
function deleteActiveNote(){if(state.notes.length<=1){const n=state.notes[0];const prev={...n};n.title='Untitled Note';n.body='';saveState();renderWorkspace();showToast('Cleared note',()=>{state.notes[0]=prev;saveState();renderWorkspace();});return;}
const i=state.notes.findIndex(x=>x.id===state.activeNoteId);if(i<0)return;const rem=state.notes.splice(i,1)[0];state.activeNoteId=state.notes[0].id;saveState();renderWorkspace();showToast(`Deleted "${rem.title}"`,()=>{state.notes.splice(i,0,rem);state.activeNoteId=rem.id;saveState();renderWorkspace();});}
function copyActiveNote(){const n=getActiveNote();if(!n)return;const txt=`${n.title}\n\n${n.body}`;if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(txt).then(()=>showToast('📋 Note copied')).catch(()=>{fallbackCopy(txt);showToast('📋 Note copied');});else{fallbackCopy(txt);showToast('📋 Note copied');}}
function downloadActiveNoteTxt(){const n=getActiveNote();if(!n)return;const blob=new Blob([`${n.title}\nUpdated: ${n.updatedAt}\n\n${n.body}`],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${(n.title||'note').replace(/[^a-z0-9-_]+/gi,'_')}.txt`;a.click();showToast('⬇ Note saved as .txt');}
function pinActiveNoteToMemoBar(){const n=getActiveNote();if(!n)return;const txt=[n.title,n.body].filter(Boolean).join(' — ').replace(/\s+/g,' ').trim().slice(0,2400);if(!txt)return;state.mantraText=txt;state.mantraVisible=true;saveState();renderTopStrips();showToast('✨ Synced to Memo/Mantra/Memorise Bar');}
function promoteActiveNote(dest){const n=getActiveNote();if(!n||!(n.title||n.body).trim())return;const summary=(n.title&&n.title!=='Untitled Note')?n.title:n.body.trim().slice(0,60);catchPassingThought(dest,summary);}
let sketchTool='pen',sketchColor='#0d7a66',sketchSize=4,sketchAlpha=1.0,sketchDrawing=false,_sketchToolsOpen=false,_v29StageExpanded=false;let sketchStart=null,sketchSnapshot=null,sketchHistory=[],sketchRedoStack=[],draggingMmId=null;function drawSketchPaperBg(c,w,h,style){c.save();c.fillStyle='#ffffff';c.fillRect(0,0,w,h);if(style==='dotted'){c.fillStyle='rgba(17,24,28,0.18)';for(let x=20;x<w;x+=22)for(let y=20;y<h;y+=22){c.beginPath();c.arc(x,y,1.15,0,Math.PI*2);c.fill();}}else if(style==='ruled'){c.strokeStyle='rgba(13,122,102,0.14)';c.lineWidth=1;for(let y=28;y<h;y+=28){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
c.strokeStyle='rgba(212,27,69,0.22)';c.beginPath();c.moveTo(46,0);c.lineTo(46,h);c.stroke();}else if(style==='grid'){c.strokeStyle='rgba(17,24,28,0.09)';c.lineWidth=1;for(let x=24;x<w;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
for(let y=24;y<h;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}}
c.restore();}
function initSketchPad(){const cv=document.getElementById('sketchCanvas');if(!cv)return;const dpr=getOptimalDpr(3),w=Math.max(200,Math.round(cv.clientWidth||720)),h=Math.max(220,Math.round(cv.clientHeight||360));cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);drawSketchPaperBg(c,w,h,state.sketchBg||'blank');if(state.sketchDataUrl){const img=new Image();img.onload=()=>{c.setTransform(dpr,0,0,dpr,0,0);c.drawImage(img,0,0,w,h);};img.src=state.sketchDataUrl;}
const pt=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};const pushHistory=()=>{sketchHistory.push(cv.toDataURL('image/png'));if(sketchHistory.length>25)sketchHistory.shift();sketchRedoStack=[];};cv.onpointerdown=e=>{const p=pt(e);if(sketchTool==='text'){openPromptModal({title:'🔤 Stamp Text on Sketch',subtitle:'Enter a crisp label to place at your tapped point.',placeholder:'Type text label...',isPassword:false,minLength:1,confirmLabel:'✓ Stamp Text'}).then(txt=>{if(txt&&txt.trim()){pushHistory();c.save();c.globalAlpha=sketchAlpha;c.fillStyle=sketchColor;c.font=`700 ${Math.max(14,sketchSize*3.2)}px Inter, sans-serif`;c.fillText(scrubUserText(txt.trim()).slice(0,80),p.x,p.y);c.restore();state.sketchDataUrl=cv.toDataURL('image/png');saveState();}});
return;}
pushHistory();sketchDrawing=true;sketchStart=p;if(['line','rect','circle'].includes(sketchTool)){sketchSnapshot=c.getImageData(0,0,cv.width,cv.height);}else{c.save();c.beginPath();c.moveTo(p.x,p.y);c.globalAlpha=sketchTool==='highlighter'?Math.min(0.32,sketchAlpha):(sketchTool==='eraser'?1:sketchAlpha);c.strokeStyle=sketchTool==='eraser'?'#ffffff':sketchColor;c.lineWidth=sketchTool==='eraser'?sketchSize*4:(sketchTool==='highlighter'?sketchSize*3.2:sketchSize);c.lineCap='round';c.lineJoin='round';}};cv.onpointermove=e=>{if(!sketchDrawing)return;const p=pt(e);if(['line','rect','circle'].includes(sketchTool)&&sketchSnapshot&&sketchStart){c.putImageData(sketchSnapshot,0,0);c.save();c.setTransform(dpr,0,0,dpr,0,0);c.globalAlpha=sketchAlpha;c.strokeStyle=sketchColor;c.lineWidth=sketchSize;c.lineCap='round';c.lineJoin='round';c.beginPath();if(sketchTool==='line'){c.moveTo(sketchStart.x,sketchStart.y);c.lineTo(p.x,p.y);}else if(sketchTool==='rect'){c.strokeRect(sketchStart.x,sketchStart.y,p.x-sketchStart.x,p.y-sketchStart.y);}else if(sketchTool==='circle'){const rx=Math.hypot(p.x-sketchStart.x,p.y-sketchStart.y);c.arc(sketchStart.x,sketchStart.y,rx,0,Math.PI*2);}
c.stroke();c.restore();}else{c.lineTo(p.x,p.y);c.stroke();}};const end=()=>{if(!sketchDrawing)return;sketchDrawing=false;sketchSnapshot=null;sketchStart=null;try{c.restore();}catch(e){}
state.sketchDataUrl=cv.toDataURL('image/png');saveState();};cv.onpointerup=end;cv.onpointerleave=end;}
function undoSketch(){const cv=document.getElementById('sketchCanvas');if(!cv||!sketchHistory.length)return;sketchRedoStack.push(cv.toDataURL('image/png'));const prev=sketchHistory.pop(),dpr=Math.min(2,window.devicePixelRatio||1),w=cv.width/dpr,h=cv.height/dpr;const img=new Image();img.onload=()=>{const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.drawImage(img,0,0,w,h);state.sketchDataUrl=cv.toDataURL('image/png');saveState();};img.src=prev;}
function redoSketch(){const cv=document.getElementById('sketchCanvas');if(!cv||!sketchRedoStack.length)return;sketchHistory.push(cv.toDataURL('image/png'));const nxt=sketchRedoStack.pop(),dpr=Math.min(2,window.devicePixelRatio||1),w=cv.width/dpr,h=cv.height/dpr;const img=new Image();img.onload=()=>{const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.drawImage(img,0,0,w,h);state.sketchDataUrl=cv.toDataURL('image/png');saveState();};img.src=nxt;}
function setSketchPaper(bg){state.sketchBg=bg;state.sketchDataUrl='';saveState();initSketchPad();renderWorkspace();showToast(`Sketch paper: ${bg}`);}
function _wipeSketchBinaryOnDevice(){_mdLastSketchPersisted='';try{idbDelAsync(MD_SKETCH_IDB_KEY);}catch(e){}try{if(navigator.storage&&typeof navigator.storage.getDirectory==='function'){navigator.storage.getDirectory().then(r=>r.removeEntry('morndel-sketch-live.txt')).catch(()=>{});}}catch(e){}}
function clearSketch(){const prev=state.sketchDataUrl;state.sketchDataUrl='';state._sketchInIdb=false;sketchHistory=[];sketchRedoStack=[];_wipeSketchBinaryOnDevice();saveState();initSketchPad();showToast('Page cleared',()=>{if(prev){state.sketchDataUrl=prev;saveState();initSketchPad();}});}
function toggleSketchTools(){_sketchToolsOpen=!_sketchToolsOpen;tactileTick('tap');renderWorkspace();}
function toggleV29StageExpanded(force){_v29StageExpanded=typeof force==='boolean'?force:!_v29StageExpanded;tactileTick('tap');renderWorkspace();syncNowPlayingLite();}
function downloadSketchPng(){const cv=document.getElementById('sketchCanvas');if(!cv)return;const a=document.createElement('a');a.download=`MORNDEL-Sketch-${todayISO()}.png`;a.href=cv.toDataURL('image/png');a.click();showToast('⬇ Sketch PNG downloaded');}
function addMindMapNode(){const inp=document.getElementById('mmNewNodeInp'),lbl=scrubUserText(inp?.value||'').trim();if(!lbl)return;if(!Array.isArray(state.mindMap.nodes))state.mindMap.nodes=[];if(!state.mindMap.nodes.length){state.mindMap.nodes.push({id:'mm_root',label:lbl,x:50,y:50,parentId:null});state.mindMap.selectedId='mm_root';inp.value='';tactileTick('done');saveState();renderWorkspace();return;}const p=state.mindMap.nodes.find(n=>n.id===state.mindMap.selectedId)||state.mindMap.nodes[0],pid=p.id,ang=Math.random()*Math.PI*2,id=uid();state.mindMap.nodes.push({id,label:lbl,x:Math.max(12,Math.min(88,p.x+Math.cos(ang)*24)),y:Math.max(14,Math.min(86,p.y+Math.sin(ang)*24)),parentId:pid});state.mindMap.selectedId=id;inp.value='';tactileTick('done');saveState();renderWorkspace();}
function deleteSelectedMmNode(){
const s=state.mindMap.selectedId;if(!s)return;
const toRemove=new Set();
if(s==='mm_root'){
(state.mindMap.nodes||[]).forEach(n=>toRemove.add(n.id));
}else{
toRemove.add(s);
let added=true;
while(added){
added=false;
for(const n of(state.mindMap.nodes||[])){
if(n.parentId&&toRemove.has(n.parentId)&&!toRemove.has(n.id)){toRemove.add(n.id);added=true;}
}
}
}
for(const n of(state.mindMap.nodes||[])){
if(toRemove.has(n.id)&&n.attachment&&n.attachment.fileId){
deleteUserFileFromDevice(n.attachment.fileId).catch(()=>{});
}
}
state.mindMap.nodes=(state.mindMap.nodes||[]).filter(n=>!toRemove.has(n.id));
state.mindMap.selectedId=state.mindMap.nodes[0]?.id||'';
tactileTick('tap');saveState();renderWorkspace();
}
function renderMindSelection(id){document.querySelectorAll('.mm-node').forEach(el=>el.classList.toggle('selected',el.id==='mmn_'+id));}
function drawMindMapLines(){const svg=document.getElementById('mmLinesSvg');if(!svg)return;svg.innerHTML=(state.mindMap.nodes||[]).filter(n=>n.parentId).map(n=>{const p=state.mindMap.nodes.find(x=>x.id===n.parentId);return p?`<line x1="${p.x}%" y1="${p.y}%" x2="${n.x}%" y2="${n.y}%" stroke="var(--accent)" stroke-opacity="0.48" stroke-width="2" stroke-dasharray="4 3"/>`:'';}).join('');}
function _mmNodeHalfBounds(n){
const hasM=!!(n&&n.attachment);
const hw=hasM?92:Math.min(98,Math.max(46,((n?.label||'').length*3.6)+24));
const hh=hasM?(n.attachment.thumb?52:32):22;
return{hw,hh};
}
function clampMindMapNodes(){
const st=document.getElementById('mmStage');if(!st)return;
const r=st.getBoundingClientRect();if(!r.width||!r.height)return;
let moved=false;
for(const n of(state.mindMap.nodes||[])){
const el=document.getElementById('mmn_'+n.id);
const{hw,hh}=_mmNodeHalfBounds(n);
const minX=Math.min(48,(hw/r.width)*100),maxX=Math.max(52,100-minX);
const minY=Math.min(46,(hh/r.height)*100),maxY=Math.max(54,100-minY);
const nx=Math.max(minX,Math.min(maxX,Number(n.x)||50));
const ny=Math.max(minY,Math.min(maxY,Number(n.y)||50));
if(Math.abs(nx-n.x)>0.05||Math.abs(ny-n.y)>0.05){n.x=nx;n.y=ny;moved=true;}
if(el){el.style.left=n.x+'%';el.style.top=n.y+'%';}
}
drawMindMapLines();if(moved)saveState(false);
}
let _mmDragStartX=0,_mmDragStartY=0,_mmDragMoved=false,_mmWasSelectedOnDown=false,_mmLastTapId='',_mmLastTapTs=0;
function bindMindMapDrag(){
const st=document.getElementById('mmStage');if(!st)return;
clampMindMapNodes();
st.onpointermove=e=>{
if(!draggingMmId)return;
const dx=e.clientX-_mmDragStartX,dy=e.clientY-_mmDragStartY;
if(!_mmDragMoved&&(dx*dx+dy*dy)>30)_mmDragMoved=true;
if(!_mmDragMoved)return;
const r=st.getBoundingClientRect(),n=state.mindMap.nodes.find(x=>x.id===draggingMmId);
if(!n||!r.width||!r.height)return;
const el=document.getElementById('mmn_'+n.id);
const{hw,hh}=_mmNodeHalfBounds(n);
const minX=Math.min(48,(hw/r.width)*100),maxX=Math.max(52,100-minX);
const minY=Math.min(46,(hh/r.height)*100),maxY=Math.max(54,100-minY);
n.x=Math.max(minX,Math.min(maxX,((e.clientX-r.left)/r.width)*100));
n.y=Math.max(minY,Math.min(maxY,((e.clientY-r.top)/r.height)*100));
if(el){el.style.left=n.x+'%';el.style.top=n.y+'%';}
drawMindMapLines();
};
const endDrag=()=>{
if(!draggingMmId)return;
const id=draggingMmId;
const moved=_mmDragMoved;
draggingMmId=null;_mmDragMoved=false;
if(moved){saveState();return;}
const now=Date.now();
const isDbl=(_mmLastTapId===id&&(now-_mmLastTapTs)<420);
_mmLastTapId=id;_mmLastTapTs=now;
if(_mmWasSelectedOnDown||isDbl){
openMindMapNodeInspector(id);
}else{
renderWorkspace();
}
};
st.onpointerup=endDrag;st.onpointercancel=endDrag;
st.ondragover=e=>{e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy';st.classList.add('drop-over');};
st.ondragleave=e=>{if(e.target===st||!st.contains(e.relatedTarget))st.classList.remove('drop-over');};
st.ondrop=e=>{
e.preventDefault();st.classList.remove('drop-over');
const r=st.getBoundingClientRect();
const dropX=r.width?Math.max(12,Math.min(88,((e.clientX-r.left)/r.width)*100)):null;
const dropY=r.height?Math.max(14,Math.min(86,((e.clientY-r.top)/r.height)*100)):null;
handleMindMapDataTransfer(e.dataTransfer,{x:dropX,y:dropY});
};
}
let _boundaryResizeTimer=null,_headerResizeObs=null;let _lastHeaderH=0,_vpSyncRaf=0;
let _hdrResizeDebounce=null;
function syncViewportBoundaries(){if(_vpSyncRaf)return;_vpSyncRaf=requestAnimationFrame(()=>{_vpSyncRaf=0;const hdr=document.querySelector('.cmd-header');if(hdr){const h=Math.ceil(hdr.getBoundingClientRect().height);if(h>0&&Math.abs(h-_lastHeaderH)>=4){_lastHeaderH=h;document.documentElement.style.setProperty('--header-h',h+'px');}}});
if(state.activeTab==='studio'&&state.studioSub==='mindmap')clampMindMapNodes();if(loungeOpen)refreshLoungeMetrics();}
function initViewportBoundaryGuard(){syncViewportBoundaries();const hdr=document.querySelector('.cmd-header');if(hdr&&typeof ResizeObserver!=='undefined'&&!_headerResizeObs){try{_headerResizeObs=new ResizeObserver(()=>{if(_hdrResizeDebounce)clearTimeout(_hdrResizeDebounce);_hdrResizeDebounce=setTimeout(()=>syncViewportBoundaries(),120);});_headerResizeObs.observe(hdr);}catch(e){}}
const onResize=()=>{syncViewportBoundaries();if(_boundaryResizeTimer)clearTimeout(_boundaryResizeTimer);_boundaryResizeTimer=setTimeout(()=>{syncViewportBoundaries();if(state.activeTab==='studio'&&state.studioSub==='sketch')initSketchPad();},140);};window.addEventListener('resize',onResize,{passive:true});window.addEventListener('orientationchange',onResize,{passive:true});if(window.visualViewport){window.visualViewport.addEventListener('resize',onResize,{passive:true});}}
function catchPassingThought(dest,rawText){const txt=scrubUserText(rawText||'').trim();if(!txt){showToast('Enter a thought, alarm, timer, or expense');return;}tactileTick('done');if(dest==='wm'){const alM=txt.match(/^alarm\s+(\d{1,2}:\d{2})(?:\s+(.+))?$/i);if(alM){const{h,m}=parseHHMM(alM[1]),fmt=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`,lbl=(alM[2]||'Quick Alarm').trim();state.alarms=state.alarms||[];state.alarms.unshift({id:uid(),time:fmt,label:lbl,days:[1,2,3,4,5],enabled:true,tone:'sunrise',stationId:state.audio.activeStationId||'fm_classic',snoozeMins:5,vibrate:true,pushWake:true,keepAwake:true,lastFiredKey:''});state.alarms.sort((a,b)=>a.time.localeCompare(b.time));saveState();syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();if(state.activeTab==='calendar'||state.activeTab==='today')renderWorkspace();announceSr(`Alarm set for ${fmt}`);showToast(`⏰ Alarm set: ${fmt} — ${lbl}`);return;}const tmM=txt.match(/^timer\s+(\d+)\s*(h|hr|hrs|m|min|mins|s|sec|secs)?(?:\s+(.+))?$/i);if(tmM){const n=Math.max(1,Number(tmM[1])||1),u=(tmM[2]||'m').toLowerCase(),secs=u.startsWith('h')?n*3600:(u.startsWith('s')?n:n*60);_tmTimerLabel=(tmM[3]||'').trim();timerSecs=secs;_tmTotalSecs=secs;timerRunning=false;_tmMode='timer';toggleTimerTool(true);toggleTimerRun();announceSr(`Timer started for ${fmtTimer(secs)}`);showToast(`⏳ Timer started: ${fmtTimer(secs)}`);return;}const manM=txt.match(/^mantra\s+(.+)$/i);if(manM){state.mantraText=manM[1].trim().slice(0,2400);state.mantraVisible=true;saveState();renderTopStrips();if(state.activeTab==='today')renderWorkspace();announceSr('Mantra updated');showToast('✨ Mantra live on scrolling bar');return;}const cfM=txt.match(/^([+-]?)\s*([£$€])\s*(\d+(?:\.\d{1,2})?)\s+(.+)$/);if(cfM){const kind=cfM[1]==='+'?'income':'expense',ccy=cfM[2]==='$'?'USD':(cfM[2]==='€'?'EUR':'GBP'),amt=Number(cfM[3]),nm=neutraliseFormulaPrefix(cfM[4]);if(amt>0&&nm){state.cashflow.items.unshift({id:uid(),name:nm,kind,scope:'personal',freq:'one_off',amount:amt,currency:ccy,essential:false,dueDate:todayISO(),syncCal:true,custom:{'Provider / Account':'Quick Add','Notes':''}});saveState();renderAll();announceSr(`Logged ${nm}`);showToast(`💷 Logged ${kind==='income'?'+':'-'}${fmtNative(amt,ccy)} ${nm}`);return;}}const evM=txt.match(/^(today|tomorrow)\s+(\d{1,2}:\d{2})\s+(.+)$/i);if(evM){const dt=evM[1].toLowerCase()==='tomorrow'?offsetISO(1):todayISO(),{h,m}=parseHHMM(evM[2]),tm=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`,ttl=evM[3].trim();state.events.push({id:uid(),date:dt,time:tm,type:'reminder',title:ttl,alarm:true,done:false,firedDate:''});state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));saveState();renderAll();announceSr(`Scheduled ${ttl}`);showToast(`📅 Scheduled "${ttl}" (${dt} ${tm})`);return;}let idx=state.wmSlots.slice(0,state.wmCount).findIndex(s=>!s.text.trim());if(idx<0){if(state.wmCount<9){state.wmCount++;idx=state.wmCount-1;}else idx=state.wmCount-1;}state.wmSlots[idx].text=txt;saveState();if(state.activeTab==='today')renderWorkspace();announceSr(`Saved quick note ${idx+1}`);showToast(`💭 Saved to Quick Notes #${idx+1}`);}else if(dest==='mindmap'){const p=state.mindMap.selectedId||'mm_root',ang=Math.random()*Math.PI*2;state.mindMap.nodes.push({id:uid(),label:txt.slice(0,30),x:Math.max(12,Math.min(88,50+Math.cos(ang)*28)),y:Math.max(14,Math.min(86,50+Math.sin(ang)*28)),parentId:p});saveState();if(state.activeTab==='studio')renderWorkspace();showToast('🕸 Added to Visual Mind Map');}else{state.events.push({id:uid(),date:todayISO(),time:new Date().toTimeString().slice(0,5),type:'reminder',title:txt,alarm:false,done:false,firedDate:''});state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));saveState();renderTopStrips();if(state.activeTab==='today'||state.activeTab==='calendar')renderWorkspace();showToast('📌 Added to Today’s Schedule');}}
function adjustWm(d){tactileTick('tap');const node=getWmLayerNode(state.wmPath,true);node.count=Math.max(1,Math.min(9,node.count+d));_pruneEmptyWmNode(state.wmPath);saveState();renderWorkspace();renderNavs();}
function moveWm(i,dir){
const node=getWmLayerNode(state.wmPath,true);
const filled=_wmGetFilledIndices(node);
const pos=filled.indexOf(i);
const targetPos=pos+dir;
if(pos<0||targetPos<0||targetPos>=filled.length)return;
const j=filled[targetPos];
const tmp=node.slots[i];node.slots[i]=node.slots[j];node.slots[j]=tmp;
_swapWmSubtrees(state.wmPath,i,j);
_wmExpandedMoreIdx=j;
tactileTick('tap');saveState();renderWorkspace();
announceSr(`Moved to position ${targetPos+1}`);
}
function openNextFreeWmSlot(){const node=getWmLayerNode(state.wmPath,true);let idx=node.slots.slice(0,node.count).findIndex(s=>!s||!s.text||!s.text.trim());if(idx<0){if(node.count<9){node.count=node.count+1;idx=node.count-1;saveState();renderNavs();}else idx=node.count-1;}editWm(idx);}
function editWm(i){
const node=getWmLayerNode(state.wmPath,true);
const s=node.slots[i]||{id:uid(),text:'',rolling:false,done:false};
const crumbs=getWmBreadcrumbItems();
const pathLbl=crumbs.map((c,ci)=>ci===0?'Main Thoughts':c.short).join(' › ');
const canDrill=node.layer<WM_MAX_LAYERS;
const hasTxt=!!(s.text&&s.text.trim());
openModal(
`<div class="between mb-10"><div><div class="card-title">🧠 ${hasTxt?'Edit Thought':'Hold a Thought'}</div><div class="card-sub">${esc(pathLbl)}</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>`
+`<form data-on-submit="d139" data-su0="${i}" data-su1="${i}">`
+`<div class="qa-field mb-10"><label class="qa-label" for="wmEditInp">What is on your mind?</label><input id="wmEditInp" class="input" style="min-height:48px;font-size:15.5px" value="${esc(s.text||'')}" placeholder="Write one clear thought, memo, or step..."></div>`
+`<div class="qa-form-grid qa-cols-2 mb-10"><div class="qa-field"><label class="qa-label" for="wmEditDate">Target Date (Optional · Auto-Syncs All)</label><input id="wmEditDate" class="input mono" type="date" min="${todayISO()}" value="${esc(clampIsoToPresentOrFuture(s.dateIso||s.alarmDate||getDayIsoForWmPath(state.wmPath)||'',false))}"></div><div class="qa-field"><label class="qa-label" for="wmEditTime">Time (Optional)</label><input id="wmEditTime" class="input mono" type="time" value="${esc(s.alarmTime||'09:00')}"></div></div>`
+`<div class="qa-action-row" style="gap:8px">`
+`<div class="row" style="gap:6px;flex-wrap:wrap">`
+(hasTxt?`<span class="badge b-green" style="font-size:10.8px">∞ Auto-Synced</span><button type="button" class="btn btn-sm btn-rose" data-action="d756" data-a0="${i}">🗑️ Remove</button>`:'')
+`</div>`
+`<div class="row" style="gap:6px;flex-wrap:wrap">`
+(canDrill?`<button type="button" class="btn btn-soft" data-action="d746" data-a0="${i}">↳ Save &amp; Break into Steps</button>`:'')
+`<button type="submit" class="btn btn-primary">✓ Save</button>`
+`</div></div></form>`
);
setTimeout(()=>document.getElementById('wmEditInp')?.focus(),20);
}
function clearWm(i){const node=getWmLayerNode(state.wmPath,true);const prevObj=node.slots[i]?Object.assign({},node.slots[i]):null;if(!prevObj||!prevObj.text)return;_wmExpandedMoreIdx=-1;if(prevObj.eventId&&typeof unlinkWmSlotFromSchedule==='function')unlinkWmSlotFromSchedule(prevObj);node.slots[i]={id:uid(),text:'',rolling:false,done:false};_pruneEmptyWmNode(state.wmPath);saveState();pulseNeuralRootNetwork('wm');renderWorkspace();showToast(`Cleared “${prevObj.text.slice(0,26)}”`,()=>{const rn=getWmLayerNode(state.wmPath,true);rn.slots[i]=Object.assign({},prevObj,{eventId:''});if(typeof syncWmSlotToNeuralRoot==='function')syncWmSlotToNeuralRoot(rn.slots[i],state.wmPath);saveState();pulseNeuralRootNetwork('wm');renderWorkspace();});}
function promoteWm(i){const node=getWmLayerNode(state.wmPath,true);const s=node.slots[i];const t=(s?.text||'').trim();if(!t)return;const dt=getDayIsoForWmPath(state.wmPath)||todayISO();const ev={id:uid(),date:dt,time:s.alarmTime||new Date().toTimeString().slice(0,5),type:'work',title:t,note:'',alarm:!!s.alarmOn,done:!!s.done,firedDate:'',wmLinkId:s.id||uid()};s.id=ev.wmLinkId;s.eventId=ev.id;state.events.push(ev);state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));tactileTick('done');saveState();syncAlarmPushSchedules();updateLiveAlarmPill();renderTopStrips();renderWorkspace();showToast(`✓ Linked “${t}” to ${fmtShortDate(dt,true)} Schedule`);}
function toggleEventDone(id){const e=state.events.find(x=>x.id===id);if(!e)return;e.done=!e.done;if(typeof syncEventDoneToMatrix==='function')syncEventDoneToMatrix(e);tactileTick(e.done?'done':'tap');if(e.done){playChime();recordMomentumEvent('task');markV21FirstWin('task');if(typeof recordBehavioralSignal==='function')recordBehavioralSignal('task_done');}saveState();syncAlarmPushSchedules();updateLiveAlarmPill();applyAwarenessAura();if(_wmFsOpen)renderWmFullScreenOverlay();if(_calFsOpen)renderCalFullScreenOverlay();renderTopStrips();renderWorkspace();}
const MIN_SCHEDULE_COUNTDOWN_ALARMS=0;
const _DAY_ABBR_CACHE=new Map();
function getDayAbbr(iso){
const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
if(!m)return'';
const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]));
if(Number.isNaN(d.getTime()))return'';
const loc=(typeof getActiveLangCode==='function'&&getActiveLangCode())||(typeof getActiveCulture==='function'&&getActiveCulture().lang)||'en-GB';
const ck=loc+'|'+d.getDay();
if(_DAY_ABBR_CACHE.has(ck))return _DAY_ABBR_CACHE.get(ck);
let abbr='';
try{abbr=d.toLocaleDateString(loc,{weekday:'short'}).replace(/\.$/,'');}catch(e){}
if(!abbr)abbr=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
_DAY_ABBR_CACHE.set(ck,abbr);
return abbr;
}
function clampCountdownAlert(raw){
const a=raw&&typeof raw==='object'?raw:{};
return{
id:String(a.id||uid()),
months:Math.max(0,Math.min(12,Math.floor(Number(a.months)||0))),
days:Math.max(0,Math.min(31,Math.floor(Number(a.days)||0))),
hours:Math.max(0,Math.min(24,Math.floor(Number(a.hours)||0))),
minutes:Math.max(0,Math.min(60,Math.floor(Number(a.minutes)||0))),
firedKey:String(a.firedKey||'')
};
}
function defaultCountdownAlarms(){
return[
clampCountdownAlert({id:uid(),months:0,days:1,hours:0,minutes:0}),
clampCountdownAlert({id:uid(),months:0,days:0,hours:2,minutes:0}),
clampCountdownAlert({id:uid(),months:0,days:0,hours:0,minutes:30})
];
}
function isCountdownAlertActive(a){
if(!a)return false;
return(Number(a.months)||0)+(Number(a.days)||0)+(Number(a.hours)||0)+(Number(a.minutes)||0)>0;
}
function ensureEventCountdownAlarms(ev){
if(!ev||typeof ev!=='object')return[];
if(!Array.isArray(ev.countdownAlarms))ev.countdownAlarms=[];
ev.countdownAlarms=ev.countdownAlarms.map(clampCountdownAlert).filter(isCountdownAlertActive);
return ev.countdownAlarms;
}
function subtractCalendarMonths(dateObj,months){
const m=Math.max(0,Math.min(12,Math.floor(Number(months)||0)));
if(!m)return new Date(dateObj.getTime());
const tm=dateObj.getMonth()-m;
const yr=dateObj.getFullYear()+Math.floor(tm/12);
const nm=((tm%12)+12)%12;
const maxD=new Date(yr,nm+1,0).getDate();
return new Date(yr,nm,Math.min(dateObj.getDate(),maxD),dateObj.getHours(),dateObj.getMinutes(),0,0);
}
function computeEventStartMs(dateISO,timeHHMM='09:00'){
const m=String(dateISO||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
if(!m)return NaN;
const{h,m:min}=parseHHMM(timeHHMM||'09:00');
return new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),h,min,0,0).getTime();
}
function computeCountdownAlertFireMs(dateISO,timeHHMM,alertObj){
const baseMs=computeEventStartMs(dateISO,timeHHMM||'09:00');
if(!Number.isFinite(baseMs)||!alertObj)return NaN;
const a=clampCountdownAlert(alertObj);
const afterMo=subtractCalendarMonths(new Date(baseMs),a.months);
return afterMo.getTime()-(a.days*86400000)-(a.hours*3600000)-(a.minutes*60000);
}
function formatCountdownLead(a){
const c=clampCountdownAlert(a);
const p=[];
if(c.months)p.push(`${c.months}mo`);
if(c.days)p.push(`${c.days}d`);
if(c.hours)p.push(`${c.hours}h`);
if(c.minutes)p.push(`${c.minutes}m`);
return p.length?p.join(' '):'0m (inactive)';
}
function formatCountdownTriggerStamp(dateISO,timeHHMM,a){
if(!isCountdownAlertActive(a))return{text:'Choose at least 1 non-zero field',past:false,invalid:true};
const ms=computeCountdownAlertFireMs(dateISO,timeHHMM||'09:00',a);
if(!Number.isFinite(ms))return{text:'Set date & time',past:false,invalid:false};
const d=new Date(ms),nowMs=getAuthoritativeNowMs();
const loc=(typeof getActiveLangCode==='function'&&getActiveLangCode())||(typeof getActiveCulture==='function'&&getActiveCulture().lang)||'en-GB';
const dtStr=d.toLocaleDateString(loc,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const tmStr=d.toLocaleTimeString(loc,{hour:'2-digit',minute:'2-digit',hour12:!state.clock24h});
const diffMin=Math.round((ms-nowMs)/60000);
if(diffMin<0)return{text:`${dtStr} · ${tmStr} (already passed)`,past:true,invalid:false};
return{text:`${dtStr} · ${tmStr} (${formatAlarmCountdown(ms)})`,past:false,invalid:false};
}
function getNextEventCountdownAlert(ev){
if(!ev||!ev.alarm||ev.done)return null;
const nowMs=getAuthoritativeNowMs();
const list=ensureEventCountdownAlarms(ev);
let best=null;
for(const ca of list){
if(!isCountdownAlertActive(ca))continue;
const ms=computeCountdownAlertFireMs(ev.date,ev.time||'09:00',ca);
if(Number.isFinite(ms)&&ms>=nowMs-60000&&(!best||ms<best.fireMs)){
best={ca,fireMs:ms};
}
}
return best;
}
function getUpcomingScheduleCountdownPayloads(horizonDays=45){
const nowMs=getAuthoritativeNowMs(),limMs=nowMs+horizonDays*86400000,out=[];
for(const ev of(state.events||[])){
if(!ev||!ev.alarm||ev.done)continue;
const list=ensureEventCountdownAlarms(ev);
for(const ca of list){
if(!isCountdownAlertActive(ca))continue;
const fireMs=computeCountdownAlertFireMs(ev.date,ev.time||'09:00',ca);
if(Number.isFinite(fireMs)&&fireMs>nowMs+2000&&fireMs<=limMs){
const d=new Date(fireMs);
const hhmm=`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
out.push({
id:`evcd__${ev.id}__${ca.id}`,
time:hhmm,
label:`⏳ ${ev.title} (${formatCountdownLead(ca)} before)`,
snoozeMins:5,
vibrate:true,
nextFireMs:fireMs
});
}
}
}
return out;
}
let _cdDraftAlerts=[];
let _cdDraftCtx='qa';
function _buildNumOptsHtml(maxN,curVal,unit){
let s='';
for(let i=0;i<=maxN;i++)s+=`<option value="${i}" ${i===curVal?'selected':''}>${i} ${unit}</option>`;
return s;
}
function _getDraftDateAndTime(){
if(_cdDraftCtx==='day'){
return{
date:document.getElementById('dayEvDate')?.value||todayISO(),
time:document.getElementById('dayEvTime')?.value||'09:00',
enabled:!!document.getElementById('dayEvAlarm')?.checked
};
}
return{
date:document.getElementById('qaDate')?.value||todayISO(),
time:document.getElementById('qaTime')?.value||'09:00',
enabled:!!document.getElementById('qaAlarm')?.checked
};
}
function applyCountdownPresetPack(pack){
tactileTick('tap');
const map={
sameday:[[0,0,2,0],[0,0,0,45],[0,0,0,15]],
standard:[[0,1,0,0],[0,0,2,0],[0,0,0,30]],
advance:[[0,7,0,0],[0,1,0,0],[0,0,2,0]],
longrange:[[1,0,0,0],[0,7,0,0],[0,1,0,0]]
};
const seeds=map[pack]||map.standard;
_cdDraftAlerts=seeds.map(s=>clampCountdownAlert({id:uid(),months:s[0],days:s[1],hours:s[2],minutes:s[3]}));
refreshCountdownEditorDom();
}
function updateDraftCountdownField(idx,field,val){
if(!_cdDraftAlerts[idx])return;
const lims={months:12,days:31,hours:24,minutes:60};
const maxN=lims[field]??60;
_cdDraftAlerts[idx][field]=Math.max(0,Math.min(maxN,Math.floor(Number(val)||0)));
_cdDraftAlerts[idx].firedKey='';
refreshCountdownEditorDom();
}
function addDraftCountdownAlert(){
if(_cdDraftAlerts.length>=10){showToast('Maximum 10 countdown alerts per scheduled event');return;}
tactileTick('tap');
_cdDraftAlerts.push(clampCountdownAlert({id:uid(),months:0,days:0,hours:0,minutes:15}));
refreshCountdownEditorDom();
}
function removeDraftCountdownAlert(idx){
tactileTick('tap');
_cdDraftAlerts.splice(idx,1);
refreshCountdownEditorDom();
}
function clearDraftCountdownAlerts(){
tactileTick('tap');
_cdDraftAlerts=[];
refreshCountdownEditorDom();
}
function quickAddDraftCountdown(months,days,hours,minutes){
if(_cdDraftAlerts.length>=10){showToast('Maximum 10 countdown reminders per entry');return;}
tactileTick('tap');
_cdDraftAlerts.push(clampCountdownAlert({id:uid(),months,days,hours,minutes}));
refreshCountdownEditorDom();
}
function buildCountdownEditorInnerHtml(dateISO,timeHHMM,enabled){
const activeCount=_cdDraftAlerts.filter(isCountdownAlertActive).length;
if(!enabled){
return `<div class="between"><span style="font-size:11.6px;color:var(--text-muted)">Turn on Schedule Alarm above to add optional countdown reminders (0 or more, your choice).${gentleHelpBtn('countdown_alarms')}</span></div>`;
}
return `<div class="between"><div class="row" style="gap:6px"><span style="font-size:12px;font-weight:850">⏳ Countdown Reminders (Optional)</span><span class="badge ${activeCount>0?'b-green':'b-muted'}">${activeCount===0?'Skipped (Start Time Only)':`${activeCount} Set`}</span></div><div class="row" style="gap:4px">${_cdDraftAlerts.length?`<button type="button" class="btn btn-sm btn-ghost" style="min-height:25px;padding:1px 8px;font-size:11px" data-action="d838" title="Skip all countdown reminders">Skip All (0)</button>`:''}<button type="button" class="btn btn-sm btn-soft" style="min-height:25px;padding:1px 8px;font-size:11px" data-action="d140">+ Add Reminder</button></div></div>`
+`<div class="row" style="gap:4px;flex-wrap:wrap"><span style="font-size:10.5px;font-weight:800;color:var(--text-muted)">QUICK ADD:</span><button type="button" class="btn btn-sm" style="min-height:24px;padding:1px 7px;font-size:10.6px" data-action="d837" data-a0="0" data-a1="0" data-a2="0" data-a3="15">+15m</button><button type="button" class="btn btn-sm" style="min-height:24px;padding:1px 7px;font-size:10.6px" data-action="d837" data-a0="0" data-a1="0" data-a2="1" data-a3="0">+1h</button><button type="button" class="btn btn-sm" style="min-height:24px;padding:1px 7px;font-size:10.6px" data-action="d837" data-a0="0" data-a1="1" data-a2="0" data-a3="0">+1d</button><span style="opacity:.4">|</span><button type="button" class="btn btn-sm" style="min-height:24px;padding:1px 7px;font-size:10.6px" data-action="d141">⚡ Same-Day</button><button type="button" class="btn btn-sm" style="min-height:24px;padding:1px 7px;font-size:10.6px" data-action="d142">📅 Standard</button><button type="button" class="btn btn-sm" style="min-height:24px;padding:1px 7px;font-size:10.6px" data-action="d143">🗓️ 1-Week</button><button type="button" class="btn btn-sm" style="min-height:24px;padding:1px 7px;font-size:10.6px" data-action="d144">🧳 1-Month</button></div>`
+(_cdDraftAlerts.length===0
?`<div style="font-size:11.6px;color:var(--text-muted);padding:6px 8px;border-radius:9px;background:var(--elev);border:1px dashed var(--border)">No countdown reminders added — skip to alert at start time only, or tap <b>+ Add Reminder</b> / a quick button above to set any number (minutes, hours, days, months).</div>`
:`<div class="stack" style="gap:7px">${_cdDraftAlerts.map((ca,i)=>{
const c=clampCountdownAlert(ca);
const active=isCountdownAlertActive(c);
const stamp=formatCountdownTriggerStamp(dateISO,timeHHMM||'09:00',c);
return `<div class="cd-alarm-row ${active?'':'invalid'}"><div class="between"><span class="badge ${active?'b-accent':'b-warm'}">Reminder #${i+1} · ${esc(formatCountdownLead(c))} before</span><button type="button" class="btn btn-icon btn-ghost" style="width:24px;height:24px;min-height:24px" data-action="d145" data-a0="${i}" title="Remove reminder">✕</button></div>`
+`<div class="cd-fields-4">`
+`<div class="qa-field"><label class="qa-label">Min (0–60)</label><select class="select select-sm mono" data-on-change="d146" data-ch0="${i}">${_buildNumOptsHtml(60,c.minutes,'min')}</select></div>`
+`<div class="qa-field"><label class="qa-label">Hours (0–24)</label><select class="select select-sm mono" data-on-change="d147" data-ch0="${i}">${_buildNumOptsHtml(24,c.hours,'hr')}</select></div>`
+`<div class="qa-field"><label class="qa-label">Days (0–31)</label><select class="select select-sm mono" data-on-change="d148" data-ch0="${i}">${_buildNumOptsHtml(31,c.days,'day')}</select></div>`
+`<div class="qa-field"><label class="qa-label">Months (0–12)</label><select class="select select-sm mono" data-on-change="d149" data-ch0="${i}">${_buildNumOptsHtml(12,c.months,'mo')}</select></div>`
+`</div><div class="cd-fire-stamp"><span>${stamp.invalid?'⚠️ ':'🔔 '}${esc(stamp.text)}</span>${stamp.past?'<span class="badge b-warm" style="font-size:9.6px">Time Passed</span>':''}</div></div>`;
}).join('')}</div>`);
}
function refreshCountdownEditorDom(){
const info=_getDraftDateAndTime();
const sec=document.getElementById('dayEvAlarmSection')||document.getElementById('qaEvAlarmSection');
if(sec)sec.style.display=info.enabled?'flex':'none';
const host=document.getElementById('cdEditorHost');
if(!host)return;
host.innerHTML=buildCountdownEditorInnerHtml(info.date,info.time,info.enabled);
}
function toggleEventAlarm(id){
const e=state.events.find(x=>x.id===id);if(!e)return;
e.alarm=!e.alarm;
if(e.alarm)ensureEventCountdownAlarms(e);
syncEventToDayMatrix(e);
tactileTick('tap');saveState();pulseNeuralRootNetwork('schedule');renderWorkspace();
showToast(e.alarm?((e.countdownAlarms||[]).length?`🔔 Alarm ON (${e.countdownAlarms.length} reminder${e.countdownAlarms.length===1?'':'s'})`:'🔔 Alarm ON'):'Alarm muted');
}
function deleteEvent(id){const i=state.events.findIndex(x=>x.id===id);if(i<0)return;const rem=state.events.splice(i,1)[0];if(rem&&rem.wmLinkId&&typeof unlinkEventFromMatrix==='function')unlinkEventFromMatrix(rem,true);if(rem&&rem.alarmId){const al=(state.alarms||[]).find(a=>a.id===rem.alarmId);if(al)al.enabled=false;}saveState();pulseNeuralRootNetwork('schedule');renderWorkspace();showToast(`Removed “${rem.title}”`,()=>{state.events.splice(i,0,rem);if(rem&&typeof syncEventToDayMatrix==='function')syncEventToDayMatrix(rem);saveState();pulseNeuralRootNetwork('schedule');renderWorkspace();});}
let _editingDayEventId='';
function openCalendarDayEntryModal(iso,editEventId=''){
const dt=clampIsoToPresentOrFuture(iso||state.calendar.selectedISO,true);
state.calendar.selectedISO=dt;
_editingDayEventId=editEventId||'';
_cdDraftCtx='day';
const editEv=_editingDayEventId?(state.events||[]).find(x=>x.id===_editingDayEventId):null;
if(editEv){
ensureEventCountdownAlarms(editEv);
_cdDraftAlerts=Array.isArray(editEv.countdownAlarms)
?editEv.countdownAlarms.map(a=>clampCountdownAlert(Object.assign({},a)))
:[];
}else{
_cdDraftAlerts=[];
}
const dayAbbr=getDayAbbr(dt);
const allEntries=getSyncedCalendarEntries().filter(e=>e.date===dt);
const hol=getActiveCultureHolidays()[dt];
const tones=getAllAlarmTones();
const fType=editEv?editEv.type:'work';
const fTitle=editEv?editEv.title:'';
const fNote=editEv?(editEv.note||''):'';
const fTime=editEv?(editEv.time||'09:00'):'09:00';
const fTone=editEv?(editEv.alarmTone||'chime'):'chime';
const fAlarm=editEv?!!editEv.alarm:false;
const fSyncWm=editEv?!!editEv.wmLinkId:true;
openModal(`<div class="between mb-10"><div><div class="row" style="gap:6px"><span class="badge b-accent">${esc(dayAbbr)}</span><span class="badge b-muted mono">${esc(dt)}</span>${hol?`<span class="badge b-indigo">${esc(hol)}</span>`:''}</div><div class="card-title mt-10">${editEv?'✎ Edit Plan':`📅 ${esc(fmtShortDate(dt,true))}`}</div><div class="card-sub">Fast, effortless planning — type a title, add an optional note, skip or set alarms, and auto-sync to your Day Matrix.</div></div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d821" data-a0="${esc(dt)}" title="Open Working Memory Matrix for this day">🧠 Day Plan</button><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div></div>`
+`<form class="stack" style="gap:10px" data-on-submit="d150">`
+`<div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="dayEvTitle">Plan / Title</label><input id="dayEvTitle" class="input" value="${esc(fTitle)}" placeholder="What’s the plan?" autocomplete="off" required></div><div class="qa-field"><label class="qa-label" for="dayEvType">Category</label><select id="dayEvType" class="select">${EVENT_TYPES.slice(0,11).map(t=>`<option value="${t.id}" ${fType===t.id?'selected':''}>${t.icon} ${t.label}</option>`).join('')}</select></div></div>`
+`<div class="qa-field"><label class="qa-label" for="dayEvNote">Quick Note (Optional)</label><input id="dayEvNote" class="input" value="${esc(fNote)}" placeholder="Room, address, link, or quick reminder note..." autocomplete="off"></div>`
+`<div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="dayEvDate">Date</label><input id="dayEvDate" class="input mono" type="date" min="${todayISO()}" value="${esc(clampIsoToPresentOrFuture(editEv?editEv.date:dt,true))}" data-on-change="d151"></div><div class="qa-field"><label class="qa-label" for="dayEvTime">Time</label><input id="dayEvTime" class="input mono" type="time" value="${esc(fTime)}" data-on-change="d151"></div></div>`
+`<div class="sched-quick-pills" role="group" aria-label="Quick Time Presets"><span style="font-size:10.5px;font-weight:800;color:var(--text-muted)">QUICK TIME:</span>${[['08:00','08:00'],['09:00','09:00'],['12:00','12:00'],['15:00','15:00'],['18:00','18:00'],['20:00','20:00']].map(([v,lbl])=>`<button type="button" class="sched-tpill ${fTime===v?'active':''}" data-action="d841" data-a0="dayEvTime" data-a1="${v}">${lbl}</button>`).join('')}</div>`
+`<div class="between" style="gap:7px;flex-wrap:wrap"><div class="row" style="gap:6px"><label class="qa-check-pill"><input type="checkbox" id="dayEvAlarm" ${fAlarm?'checked':''} data-on-change="d151"> 🔔 Alarm (Optional)</label><label class="qa-check-pill"><input type="checkbox" id="dayEvSaveNote"> 📝 Copy to Notepad</label></div><span class="badge b-green" title="Automatically synced across Memory Matrix, Schedule, Calendar &amp; Chronometric">∞ Synced All Modules</span>${editEv?`<button type="button" class="btn btn-sm btn-ghost" data-action="d152" data-a0="${esc(dt)}">+ New</button>`:''}</div>`
+`<div id="dayEvAlarmSection" class="stack" style="gap:8px;${fAlarm?'':'display:none'}"><div class="cd-alarm-box" id="cdEditorHost">${buildCountdownEditorInnerHtml(editEv?editEv.date:dt,fTime,fAlarm)}</div><details class="sched-adv-details"><summary><span>🔊 Alarm Sound, Volume &amp; High-dB Boost</span><span class="badge b-muted mono">${Math.round((editEv?.alarmVol??1)*100)}% · ${editEv?.alarmAmpPct??320}%</span></summary><div class="stack mt-10" style="gap:9px"><div class="row" style="gap:6px;flex-wrap:nowrap"><select id="dayEvTone" class="select" style="flex:1;min-width:0" data-on-change="d809">${buildAlarmToneOptionsHtml(fTone,'all')}</select><button type="button" class="btn btn-sm btn-soft" style="flex-shrink:0;min-height:38px" data-action="d809">▶ Preview</button></div><div class="grid-2" style="gap:10px"><div><div class="between" style="font-size:11px;margin-bottom:2px"><span>Volume</span><b class="mono" id="dayEvVolLbl">${Math.round((editEv?.alarmVol??1)*100)}%</b></div><input id="dayEvVolInp" type="range" min="0.1" max="1" step="0.05" value="${editEv?.alarmVol??1}" data-on-input="d810"></div><div><div class="between" style="font-size:11px;margin-bottom:2px"><span>High-dB Boost</span><b class="mono" style="color:var(--rose)" id="dayEvAmpLbl">${editEv?.alarmAmpPct??320}%</b></div><input id="dayEvAmpInp" type="range" min="100" max="600" step="20" value="${editEv?.alarmAmpPct??320}" data-on-input="d810"></div></div></div></details></div>`
+`<div class="between"><button type="button" class="btn btn-sm" data-action="d39">Cancel</button><div class="row" style="gap:6px">${editEv?`<button type="button" class="btn btn-sm btn-rose" data-action="d154" data-a0="${esc(editEv.id)}" data-a1="${esc(dt)}">✕ Delete</button>`:''}<button type="submit" class="btn btn-primary">${editEv?'✓ Save Changes':'✓ Save Plan'}</button></div></div>`
+`</form>`
+(allEntries.length?`<div class="stack mt-10" style="gap:6px;padding-top:10px;border-top:1px solid var(--border)"><div class="qa-label">On ${esc(fmtShortDate(dt))} (${allEntries.length}) · Tap any to edit</div>${allEntries.map(e=>{const et=EVENT_TYPES.find(t=>t.id===e.type)||EVENT_TYPES[0];const isU=e.source==='user';const cdCnt=Array.isArray(e.countdownAlarms)?e.countdownAlarms.filter(isCountdownAlertActive).length:0;return `<div class="qa-list-row ${e.done?'done':''} ${isU?'sched-entry-pressable':''}" ${isU?`role="button" tabindex="0" data-action="d153" data-a0="${esc(dt)}" data-a1="${esc(e.id)}"`:''}><span class="qa-time-col">${esc(e.time||'09:00')}</span><div style="min-width:0"><div class="item-txt" style="font-weight:750;font-size:12.8px">${et.icon} ${esc(e.title)}</div>${e.note?`<div class="sched-note-line">📝 ${esc(e.note)}</div>`:''}${e.alarm?`<div style="font-size:10.5px;color:var(--accent)">🔔 ${cdCnt?`${cdCnt} reminder${cdCnt===1?'':'s'}`:'Start-time alarm'}</div>`:''}</div>${isU?`<div class="row" style="gap:3px"><button type="button" class="sched-edit-pill" data-action="d153" data-a0="${esc(dt)}" data-a1="${esc(e.id)}">✎ Edit</button><button type="button" class="btn btn-icon btn-ghost" data-action="d154" data-a0="${esc(e.id)}" data-a1="${esc(dt)}" title="Delete">✕</button></div>`:`<span class="badge ${et.color}">${et.label}</span>`}</div>`;}).join('')}</div>`:''));
setTimeout(()=>document.getElementById('dayEvTitle')?.focus(),25);
}
function submitCalendarDayEntry(){
const title=scrubUserText(document.getElementById('dayEvTitle')?.value||'').trim();
const note=scrubUserText(document.getElementById('dayEvNote')?.value||'').trim().slice(0,280);
const date=clampIsoToPresentOrFuture(document.getElementById('dayEvDate')?.value||state.calendar.selectedISO,true);
const time=String(document.getElementById('dayEvTime')?.value||'09:00').trim()||'09:00';
const type=document.getElementById('dayEvType')?.value||'work';
const alarm=!!document.getElementById('dayEvAlarm')?.checked;
const syncWm=true;
const saveToNotepad=!!document.getElementById('dayEvSaveNote')?.checked;
const alarmTone=document.getElementById('dayEvTone')?.value||'chime';
const alarmVol=Math.max(0.1,Math.min(1.0,Number(document.getElementById('dayEvVolInp')?.value||1.0)));
const alarmAmpPct=Math.max(100,Math.min(600,Number(document.getElementById('dayEvAmpInp')?.value||320)));
if(!title){showToast('Enter a short title first');return;}
const cleanAlerts=alarm?_cdDraftAlerts.map(clampCountdownAlert).filter(isCountdownAlertActive):[];
let savedEv=null;
if(_editingDayEventId){
const ev=(state.events||[]).find(x=>x.id===_editingDayEventId);
if(ev){
Object.assign(ev,{date,time,type,title,note,alarm,alarmTone,alarmVol,alarmAmpPct,countdownAlarms:cleanAlerts,firedDate:''});
savedEv=ev;
}
_editingDayEventId='';
}else{
savedEv={id:uid(),date,time,type,title,note,alarm,alarmTone,alarmVol,alarmAmpPct,countdownAlarms:cleanAlerts,done:false,firedDate:'',wmLinkId:''};
state.events.push(savedEv);
}
if(savedEv){
if(syncWm)syncEventToDayMatrix(savedEv);
else if(savedEv.wmLinkId)unlinkEventFromMatrix(savedEv,false);
}
if(saveToNotepad)saveQuickNoteEntry(title,note?`${fmtShortDate(date,true)} · ${time}\n${note}`:`${fmtShortDate(date,true)} · ${time}`);
state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
state.calendar.selectedISO=date;
tactileTick('done');saveState();pulseNeuralRootNetwork('cal');closeModal();
renderWorkspace();
const bits=[];
if(alarm)bits.push(cleanAlerts.length?`${cleanAlerts.length} reminder${cleanAlerts.length===1?'':'s'}`:'alarm');
if(syncWm)bits.push('Matrix');
if(saveToNotepad)bits.push('Note');
showToast(`✓ Saved “${title}”${bits.length?' · '+bits.join(' + '):''}`);
}
let _calLpTimer=null,_calLpStartX=0,_calLpStartY=0,_calLpCell=null,_calLpIso='',_calLpSuppressClickUntil=0;
function _clearCalLongPress(){
if(_calLpTimer){clearTimeout(_calLpTimer);_calLpTimer=null;}
if(_calLpCell){_calLpCell.classList.remove('lp-pressing');_calLpCell=null;}
_calLpIso='';
}
function handleCalCellClick(iso){
if(Date.now()<_calLpSuppressClickUntil)return;
const clean=clampIsoToPresentOrFuture(iso,true);
if(iso&&iso<todayISO()){showToast('📅 Time & task management starts from today — check History for past plans');}
state.calendar.selectedISO=clean;
saveState();renderWorkspace();
}
function initCalendarLongPress(){
if(window._mdCalLpBound)return;
window._mdCalLpBound=true;
document.addEventListener('pointerdown',e=>{
const cell=e.target&&e.target.closest?e.target.closest('.cal-cell[data-cal-iso]'):null;
if(!cell)return;
if(e.pointerType==='mouse'&&e.button!==0)return;
_clearCalLongPress();
_calLpCell=cell;
_calLpIso=cell.dataset.calIso||'';
_calLpStartX=e.clientX;_calLpStartY=e.clientY;
cell.classList.add('lp-pressing');
_calLpTimer=setTimeout(()=>{
const targetIso=_calLpIso;
_clearCalLongPress();
if(!targetIso)return;
_calLpSuppressClickUntil=Date.now()+750;
tactileTick('focus');
state.calendar.selectedISO=targetIso;
saveState();renderWorkspace();
openCalendarDayEntryModal(targetIso);
},460);
},{passive:true});
document.addEventListener('pointermove',e=>{
if(!_calLpTimer)return;
if(Math.hypot(e.clientX-_calLpStartX,e.clientY-_calLpStartY)>12)_clearCalLongPress();
},{passive:true});
document.addEventListener('pointerup',_clearCalLongPress,{passive:true});
document.addEventListener('pointercancel',_clearCalLongPress,{passive:true});
document.addEventListener('contextmenu',e=>{
const cell=e.target&&e.target.closest?e.target.closest('.cal-cell[data-cal-iso]'):null;
if(cell)e.preventDefault();
});
}
function openQuickAddModal(prefill,initialCat='work'){
const dt=prefill||state.calendar.selectedISO||todayISO();
const tones=getAllAlarmTones();
_cdDraftCtx='qa';
_cdDraftAlerts=[];
const _qaExpandForm=Boolean(prefill||(initialCat&&initialCat!=='work'));
openModal(`<div class="between mb-10"><div><div class="card-title" id="qaModalTitle">⚡ Instant Add</div><div class="card-sub" id="qaModalSub">Type or speak one line — MORNDEL routes events, alarms, timers, spending, notes, or music automatically.</div></div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><form class="v13-omni-wrap mb-10" data-on-submit="d971"><div class="v13-omni-form"><span class="v13-omni-ico" aria-hidden="true">✦</span><input id="v19QaInstantInp" class="v13-omni-inp" autocomplete="off" placeholder="e.g. Dentist tomorrow 14:00 remind 1h before £65 · £6 coffee · alarm 07:30 · play jazz"><button type="button" id="v19QaMicBtn" class="v17-mic-btn" data-action="d972" aria-label="Speak to add" title="Speak your command">🎙️</button><button type="submit" class="btn btn-primary btn-sm">Add ↵</button></div><div class="v19-qs-chips" style="padding-top:4px"><button type="button" class="v19-qs-chip" data-action="d976" data-a0="Coffee" data-a1="4" data-a2="expense">☕ -4 Coffee</button><button type="button" class="v19-qs-chip" data-action="d976" data-a0="Groceries" data-a1="25" data-a2="expense">🛒 -25 Groceries</button><button type="button" class="v19-qs-chip" data-action="d974" data-a0="Quick 2-Minute Focus">▶ 2m Focus</button></div></form><details class="v19-adv-details" ${_qaExpandForm?'open':''}><summary><span>🎛️ Detailed Form &amp; Custom Options</span><span style="font-size:11px;color:var(--text-muted)">Optional ▾</span></summary><form class="stack mt-10" style="gap:10px" data-on-submit="d155"><div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="qaType">What are you adding?</label><select id="qaType" class="select" data-on-change="d156"><option value="note" ${initialCat==='note'?'selected':''}>📝 Quick Note</option><option value="wm" ${initialCat==='wm'?'selected':''}>🧠 Working Memory</option><option value="alarm" ${initialCat==='alarm'?'selected':''}>⏰ Alarm</option><option value="mantra" ${initialCat==='mantra'?'selected':''}>✨ Add a Mantra</option>${EVENT_TYPES.slice(0,11).map(t=>`<option value="${t.id}" ${initialCat===t.id?'selected':''}>${t.icon} ${t.label}</option>`).join('')}</select></div><div class="qa-field" id="qaTitleWrap"><label class="qa-label" for="qaTitle" id="qaTitleLbl">Title</label><input id="qaTitle" class="input" placeholder="Plan, note, or reminder..." autocomplete="off"></div></div><div id="qaEventFields" class="stack" style="gap:9px"><div class="qa-field"><label class="qa-label" for="qaNote">Quick Note (Optional)</label><input id="qaNote" class="input" placeholder="Optional details, location, or checklist..." autocomplete="off"></div><div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="qaDate">Date</label><input id="qaDate" class="input mono" type="date" min="${todayISO()}" value="${esc(clampIsoToPresentOrFuture(dt,true))}" data-on-change="d151"></div><div class="qa-field"><label class="qa-label" for="qaTime">Time</label><input id="qaTime" class="input mono" type="time" value="09:00" data-on-change="d151"></div></div><div class="sched-quick-pills">${[['08:00','08:00'],['09:00','09:00'],['12:00','12:00'],['15:00','15:00'],['18:00','18:00']].map(([v,lbl])=>`<button type="button" class="sched-tpill" data-action="d841" data-a0="qaTime" data-a1="${v}">${lbl}</button>`).join('')}</div><div class="qa-action-row"><div class="row" style="gap:6px"><label class="qa-check-pill"><input type="checkbox" id="qaAlarm" data-on-change="d151"> 🔔 Alarm (Optional)</label><span class="badge b-green">∞ Auto-Synced</span></div><button type="submit" class="btn btn-primary">✓ Save</button></div><div id="qaEvAlarmSection" class="stack" style="gap:8px;display:none"><div class="cd-alarm-box" id="cdEditorHost">${buildCountdownEditorInnerHtml(dt,'09:00',false)}</div><div class="qa-field"><label class="qa-label" for="qaEvTone">Alert Sound</label><select id="qaEvTone" class="select">${buildAlarmToneOptionsHtml('chime','all')}</select></div></div></div><div id="qaNoteFields" class="stack" style="display:none"><div class="qa-field"><label class="qa-label" for="qaNoteBody">Quick Note</label><textarea id="qaNoteBody" class="textarea" style="min-height:88px" placeholder="Jot it down fast — saves straight to your Notepad &amp; on-device vault..."></textarea></div><div class="qa-action-row"><label class="qa-check-pill"><input type="checkbox" id="qaNoteAlsoWm"> 🧠 Also hold in Working Memory</label><button type="submit" class="btn btn-primary">📝 Save Note</button></div></div><div id="qaAlarmFields" class="stack" style="display:none"><div class="qa-form-grid qa-cols-4"><div class="qa-field"><label class="qa-label" for="qaAlTime">Alarm Time</label><input id="qaAlTime" class="input mono" type="time" value="08:00"></div><div class="qa-field"><label class="qa-label" for="qaAlDate">Date (Optional)</label><input id="qaAlDate" class="input mono" type="date" min="${todayISO()}" value=""></div><div class="qa-field"><label class="qa-label" for="qaAlRepeat">Repeat</label><select id="qaAlRepeat" class="select"><option value="weekdays">Mon – Fri</option><option value="daily">Every Day</option><option value="weekends">Sat – Sun</option><option value="once">Once</option></select></div><div class="qa-field"><label class="qa-label" for="qaAlTone">Wake Sound (${tones.length})</label><select id="qaAlTone" class="select">${buildAlarmToneOptionsHtml('sunrise','all')}</select></div></div><div class="qa-form-grid qa-cols-2"><div class="qa-field"><div class="between"><label class="qa-label" for="qaAlVol">Alarm Volume</label><span class="mono" style="font-size:11px;font-weight:800" id="qaAlVolLbl">90%</span></div><input id="qaAlVol" type="range" min="0.1" max="1" step="0.05" value="0.9" data-on-input="d157"></div><div class="qa-field"><div class="between"><label class="qa-label" for="qaAlAmp">Amplification Boost</label><span class="mono" style="font-size:11px;font-weight:800" id="qaAlAmpLbl">120%</span></div><input id="qaAlAmp" type="range" min="50" max="600" step="10" value="120" data-on-input="d158"></div></div><div class="qa-action-row"><label class="qa-check-pill"><input type="checkbox" id="qaAlPush" checked> 🔔 Send Notification</label><button type="submit" class="btn btn-primary">⏰ Save Alarm</button></div></div><div id="qaMantraFields" class="stack" style="display:none"><div class="qa-field"><label class="qa-label" for="qaMantraInp">Mantra Text</label><textarea id="qaMantraInp" class="textarea" style="min-height:76px" placeholder="Anchor your day with a calm intention, mantra, or guiding focus..."></textarea></div><div class="qa-action-row"><div class="row" style="gap:6px"><label class="qa-check-pill"><input type="radio" name="qaMantraMode" value="replace" checked> Replace Bar</label><label class="qa-check-pill"><input type="radio" name="qaMantraMode" value="append"> Add to Bar</label></div><button type="submit" class="btn btn-primary">✨ Save Mantra</button></div></div><div id="qaWmFields" class="stack" style="display:none"><div class="qa-action-row"><span style="font-size:12px;color:var(--text-muted)">Also supports smart phrases: <span class="mono">alarm 07:30</span>, <span class="mono">timer 10m</span>, <span class="mono">£12 coffee</span></span><button type="submit" class="btn btn-primary">🧠 Save to Working Memory</button></div></div></form></details>`);
onQuickAddCategoryChange();
if(!_qaExpandForm){setTimeout(()=>{const el=document.getElementById('v19QaInstantInp');if(el)el.focus();},60);}
}
function onQuickAddCategoryChange(){const cat=document.getElementById('qaType')?.value||'work';const isAl=cat==='alarm',isMan=cat==='mantra',isWm=cat==='wm',isNote=cat==='note';const evBox=document.getElementById('qaEventFields'),alBox=document.getElementById('qaAlarmFields'),manBox=document.getElementById('qaMantraFields'),noteBox=document.getElementById('qaNoteFields'),tWrap=document.getElementById('qaTitleWrap'),tInp=document.getElementById('qaTitle'),tLbl=document.getElementById('qaTitleLbl'),mTitle=document.getElementById('qaModalTitle'),mSub=document.getElementById('qaModalSub');if(evBox)evBox.style.display=(!isAl&&!isMan&&!isWm&&!isNote)?'flex':'none';if(alBox)alBox.style.display=isAl?'flex':'none';if(manBox)manBox.style.display=isMan?'flex':'none';if(noteBox)noteBox.style.display=isNote?'flex':'none';const wmBox=document.getElementById('qaWmFields');if(wmBox)wmBox.style.display=isWm?'flex':'none';if(tWrap)tWrap.style.display=isMan?'none':'flex';if(tLbl)tLbl.textContent=isAl?'Alarm Label':(isWm?'Working Memory Thought':(isNote?'Note Title (Optional)':'Plan Title'));if(tInp)tInp.placeholder=isAl?'e.g. Wake up...':(isWm?'Hold one clear priority in Working Memory...':(isNote?'Short title (or leave blank)...':'What’s the plan?'));if(mTitle)mTitle.textContent=isAl?'⏰ Quick Alarm':(isMan?'✨ Add a Mantra':(isWm?'🧠 Working Memory':(isNote?'📝 Quick Note':'⚡ Quick Plan')));if(mSub)mSub.textContent=isAl?'Arm an alarm with volume and sound control.':(isMan?'Pin an encouraging mantra to your calm bar.':(isWm?'Hold a passing thought in your 9⁹ Working Memory Matrix.':(isNote?'Jot a quick note and save instantly to Notepad.':'Plan in seconds — alarms are optional, Day Matrix stays in sync.')));setTimeout(()=>{const focusEl=isMan?document.getElementById('qaMantraInp'):(isNote?document.getElementById('qaNoteBody'):(isAl?document.getElementById('qaAlTime'):tInp));if(focusEl)try{focusEl.focus({preventScroll:true});}catch(e){}},20);}
function submitQuickAdd(){const type=document.getElementById('qaType')?.value||'work';if(type==='note'){const nTitle=scrubUserText(document.getElementById('qaTitle')?.value||'').trim();const nBody=scrubUserText(document.getElementById('qaNoteBody')?.value||'').trim();const alsoWm=!!document.getElementById('qaNoteAlsoWm')?.checked;if(!nTitle&&!nBody){showToast('Write a quick note first');return;}const savedN=saveQuickNoteEntry(nTitle||nBody.split('\n')[0].slice(0,48),nBody||nTitle);if(alsoWm)catchPassingThought('wm',nTitle||nBody.slice(0,80));closeModal();renderWorkspace();showToast(`📝 Saved note “${savedN.title}”`);return;}if(type==='wm'){const raw=scrubUserText(document.getElementById('qaTitle')?.value||'').trim();if(!raw){showToast('Enter a thought first');return;}closeModal();catchPassingThought('wm',raw);renderNavs();return;}if(type==='mantra'){const raw=scrubUserText(document.getElementById('qaMantraInp')?.value||'').trim().replace(/\s+/g,' ').slice(0,2400);if(!raw){showToast('Write your mantra text first');return;}const mode=document.querySelector('input[name="qaMantraMode"]:checked')?.value||'replace';const cur=String(state.mantraText||'').trim();if(mode==='append'&&cur&&cur!=='Memo/Mantra/Memorise'){state.mantraText=(cur+' · '+raw).slice(0,2400);}else{state.mantraText=raw;}state.mantraVisible=true;tactileTick('done');saveState();closeModal();renderTopStrips();if(state.activeTab==='today')renderWorkspace();showToast('✨ Mantra live on scrolling bar');return;}if(type==='alarm'){const label=scrubUserText(document.getElementById('qaTitle')?.value||'').trim()||'Alarm';const rawAlT=String(document.getElementById('qaAlTime')?.value||'').trim();if(!rawAlT){showToast('Choose an alarm time first');return;}const{h,m}=parseHHMM(rawAlT);const fmtTime=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;const rep=document.getElementById('qaAlRepeat')?.value||'weekdays';const days=rep==='daily'?[0,1,2,3,4,5,6]:(rep==='weekdays'?[1,2,3,4,5]:(rep==='weekends'?[0,6]:[]));const tone=document.getElementById('qaAlTone')?.value||'sunrise';const volume=Math.max(0.1,Math.min(1.0,Number(document.getElementById('qaAlVol')?.value||0.9)));const ampBoost=Math.max(50,Math.min(600,Number(document.getElementById('qaAlAmp')?.value||120)));const pushWake=!!document.getElementById('qaAlPush')?.checked;const qaAlDateRaw=String(document.getElementById('qaAlDate')?.value||'').trim();const qaAlDate=clampIsoToPresentOrFuture(qaAlDateRaw,false);state.alarms=state.alarms||[];const _newQaAl={id:uid(),time:fmtTime,date:qaAlDate,label,days:qaAlDate?[]:days,enabled:true,tone,stationId:state.audio.activeStationId||'fm_classic',snoozeMins:state.alarmPrefs?.defaultSnooze||5,volume,ampBoost,vibrate:true,pushWake,keepAwake:true,lastFiredKey:''};state.alarms.unshift(_newQaAl);if(typeof syncAlarmToNeuralRoot==='function')syncAlarmToNeuralRoot(_newQaAl);state.alarms.sort((a,b)=>a.time.localeCompare(b.time));tactileTick('done');saveState();syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();closeModal();if(state.activeTab==='calendar'||state.activeTab==='today')renderWorkspace();showToast(`⏰ Alarm set for ${fmtTime} — ${label}`);return;}const title=scrubUserText(document.getElementById('qaTitle')?.value||'').trim(),note=scrubUserText(document.getElementById('qaNote')?.value||'').trim().slice(0,280),date=clampIsoToPresentOrFuture(document.getElementById('qaDate')?.value,true),time=String(document.getElementById('qaTime')?.value||'09:00').trim()||'09:00',alarm=!!document.getElementById('qaAlarm')?.checked,syncWm=true,alarmTone=document.getElementById('qaEvTone')?.value||'chime';if(!title){showToast('Enter a title first');return;}const cleanAlerts=alarm?_cdDraftAlerts.map(clampCountdownAlert).filter(isCountdownAlertActive):[];const ev={id:uid(),date,time,type,title,note,alarm,alarmTone,countdownAlarms:cleanAlerts,done:false,firedDate:'',wmLinkId:''};state.events.push(ev);if(syncWm)syncEventToDayMatrix(ev);state.events.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));tactileTick('done');saveState();pulseNeuralRootNetwork('quickadd');closeModal();renderWorkspace();showToast(`✓ Saved “${title}” · Synced across Matrix, Schedule & Calendar`);}
let timerSecs=(Number(state.timerMins)||0)*60,timerRunning=false;
let _tmOpen=false,_tmMode='timer',_tmTotalSecs=(Number(state.timerMins)||0)*60,_tmTimerLabel='',_tmTimerSound=true,_tmTimerEndMs=0;
let _tmSwRunning=false,_tmSwElapsedMs=0,_tmSwStartMs=0,_tmSwLaps=[],_tmSwInterval=null;
function fmtTimer(s){
const total=Math.max(0,Math.floor(Number(s)||0));
const hrs=Math.floor(total/3600),mins=Math.floor((total%3600)/60),secs=total%60;
if(hrs>0)return `${hrs}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
return `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
}
function fmtStopwatchMs(ms){
const clamped=Math.max(0,Math.floor(Number(ms)||0));
const tenths=Math.floor((clamped%1000)/100);
const totalSecs=Math.floor(clamped/1000);
const hrs=Math.floor(totalSecs/3600),mins=Math.floor((totalSecs%3600)/60),secs=totalSecs%60;
if(hrs>0)return `${hrs}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}.${tenths}`;
return `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}.${tenths}`;
}
function getSwCurrentMs(){return _tmSwRunning?(_tmSwElapsedMs+(Date.now()-_tmSwStartMs)):_tmSwElapsedMs;}
function syncTimerToolTopBtn(){
const btn=document.getElementById('timerToolToggleBtn'),lbl=document.getElementById('timerToolBtnLabel'),dot=document.getElementById('tmLightDot');
if(!btn||!lbl)return;
const anyRun=timerRunning||_tmSwRunning;
btn.classList.toggle('open',_tmOpen);
btn.classList.toggle('running',anyRun);
const exp=String(_tmOpen);
if(btn.getAttribute('aria-expanded')!==exp)btn.setAttribute('aria-expanded',exp);
if(dot)_setStableClass(dot,'sig-light '+(anyRun?'active':(_tmOpen?'live':'idle')));
if(timerRunning&&(!_tmSwRunning||_tmMode==='timer'))_setStableText(lbl,`⏳ ${fmtTimer(timerSecs)}`,false);
else if(_tmSwRunning)_setStableText(lbl,`⏱ ${fmtStopwatchMs(getSwCurrentMs())}`,false);
else _setStableText(lbl,'⏱ '+(typeof tText==='function'?tText('Timer'):'Timer'),false);
}
function syncTimerPillUi(){
syncTimerToolTopBtn();
const dig=document.getElementById('tmTimerDigits');
if(dig)dig.textContent=fmtTimer(timerSecs);
const fill=document.getElementById('tmTimerProgFill');
if(fill){
const pct=_tmTotalSecs>0?Math.max(0,Math.min(100,((_tmTotalSecs-timerSecs)/_tmTotalSecs)*100)):0;
fill.style.width=pct.toFixed(1)+'%';
}
if(typeof syncPriorityNowTimerUi==='function')syncPriorityNowTimerUi();
}
function ensureTimerToolSwLoop(){
if(_tmSwRunning&&!_tmSwInterval){
_tmSwInterval=setInterval(()=>{
if(!_tmSwRunning){clearInterval(_tmSwInterval);_tmSwInterval=null;return;}
const cur=getSwCurrentMs();
const dig=document.getElementById('tmSwDigits');
if(dig)dig.textContent=fmtStopwatchMs(cur);
syncTimerToolTopBtn();
if(typeof syncPriorityNowTimerUi==='function')syncPriorityNowTimerUi();
},100);
}else if(!_tmSwRunning&&_tmSwInterval){
clearInterval(_tmSwInterval);_tmSwInterval=null;
}
}
function toggleTimerTool(force){
const dock=document.getElementById('timerToolDock');
_tmOpen=typeof force==='boolean'?force:!_tmOpen;
if(dock)dock.classList.toggle('open',_tmOpen);
if(typeof mdLayerSync==='function')mdLayerSync('timer',_tmOpen,'⏱️ Timer','timerToolDock',()=>toggleTimerTool(false),true);
if(_tmOpen){tactileTick('nav');renderTimerToolPanel();}
syncTimerToolTopBtn();if(typeof syncOverlayInertState==='function')syncOverlayInertState();saveState(false);
}
function setTimerToolMode(mode){
_tmMode=mode==='stopwatch'?'stopwatch':'timer';
tactileTick('tap');
renderTimerToolPanel();
syncTimerToolTopBtn();
}
function tmSetProgramFromInputs(){
const h=Math.max(0,Math.min(23,Math.floor(Number(document.getElementById('tmProgH')?.value)||0)));
const m=Math.max(0,Math.min(59,Math.floor(Number(document.getElementById('tmProgM')?.value)||0)));
const s=Math.max(0,Math.min(59,Math.floor(Number(document.getElementById('tmProgS')?.value)||0)));
const total=h*3600+m*60+s;
if(total<=0){showToast('Set at least 1 second for the timer');return false;}
timerRunning=false;
timerSecs=total;
_tmTotalSecs=total;
state.timerMins=Math.max(1,Math.round(total/60));
saveState(false);
syncTimerPillUi();
if(_tmOpen)renderTimerToolPanel();
return true;
}
function tmApplyTimerPreset(mins){
const secs=Math.max(10,Math.round(Number(mins)*60));
timerRunning=false;
timerSecs=secs;
_tmTotalSecs=secs;
state.timerMins=Math.max(1,Math.round(secs/60));
tactileTick('tap');
saveState(false);
syncTimerPillUi();
if(_tmOpen)renderTimerToolPanel();
}
function tmAddTimerMinute(){
timerSecs+=60;
_tmTotalSecs=Math.max(_tmTotalSecs,timerSecs);
if(timerRunning)_tmTimerEndMs+=60000;
tactileTick('tap');
syncTimerPillUi();
if(_tmOpen)renderTimerToolPanel();
}
function tmResetTimer(){
timerRunning=false;
timerSecs=Math.max(0,_tmTotalSecs||(Number(state.timerMins)||0)*60);
tactileTick('tap');
syncTimerPillUi();
applyAwarenessAura();
if(_tmOpen)renderTimerToolPanel();
}
function toggleTimerRun(){
tactileTick(timerRunning?'tap':'focus');
if(!timerRunning){
if(timerSecs<=0)timerSecs=Math.max(0,_tmTotalSecs||(Number(state.timerMins)||0)*60);
if(timerSecs<=0){showToast('Set a timer duration first');return;}
_tmTotalSecs=Math.max(_tmTotalSecs,timerSecs);
_tmTimerEndMs=Date.now()+timerSecs*1000;
timerRunning=true;
}else{
timerRunning=false;
}
syncTimerPillUi();
applyAwarenessAura();
if(_tmOpen)renderTimerToolPanel();
saveState(false);
}
function tmToggleStopwatch(){
tactileTick(_tmSwRunning?'tap':'focus');
if(_tmSwRunning){
_tmSwElapsedMs=getSwCurrentMs();
_tmSwRunning=false;
}else{
_tmSwStartMs=Date.now();
_tmSwRunning=true;
}
ensureTimerToolSwLoop();
syncTimerToolTopBtn();
if(_tmOpen)renderTimerToolPanel();
if(typeof syncPriorityNowTimerUi==='function')syncPriorityNowTimerUi(true);
saveState(false);
}
function tmLapStopwatch(){
const cur=getSwCurrentMs();
if(cur<=0)return;
const prevTotal=_tmSwLaps.length?_tmSwLaps[0].totalMs:0;
_tmSwLaps.unshift({num:_tmSwLaps.length+1,splitMs:Math.max(0,cur-prevTotal),totalMs:cur});
if(_tmSwLaps.length>30)_tmSwLaps.length=30;
tactileTick('done');
if(_tmOpen)renderTimerToolPanel();
saveState(false);
}
function tmResetStopwatch(){
_tmSwRunning=false;
_tmSwElapsedMs=0;
_tmSwStartMs=0;
_tmSwLaps=[];
ensureTimerToolSwLoop();
tactileTick('tap');
syncTimerToolTopBtn();
if(_tmOpen)renderTimerToolPanel();
if(typeof syncPriorityNowTimerUi==='function')syncPriorityNowTimerUi(true);
}
function renderTimerToolPanel(){
const host=document.getElementById('timerToolDock');
if(!host||!_tmOpen)return;
const hVal=Math.floor(_tmTotalSecs/3600),mVal=Math.floor((_tmTotalSecs%3600)/60),sVal=_tmTotalSecs%60;
const pct=_tmTotalSecs>0?Math.max(0,Math.min(100,((_tmTotalSecs-timerSecs)/_tmTotalSecs)*100)):0;
const swCur=getSwCurrentMs();
setTranslatedHtml(host,`<div class="between">
    <div class="row" style="gap:6px"><strong style="font-size:14.5px">⏱ Timer</strong>${(timerRunning||_tmSwRunning)?`<span class="badge b-indigo">Running</span>`:''}</div>
    <button type="button" class="btn btn-icon btn-ghost" data-action="d159" aria-label="Close Timer and Stopwatch">✕</button>
  </div>
  <div class="row" style="gap:6px">
    <button type="button" class="btn btn-sm ${_tmMode==='timer'?'btn-primary':''}" style="flex:1" data-action="d160">⏳ Programmable Timer</button>
    <button type="button" class="btn btn-sm ${_tmMode==='stopwatch'?'btn-primary':''}" style="flex:1" data-action="d161">⏱ Stopwatch</button>
  </div>`
+(_tmMode==='timer'
?`<div class="tm-readout">
        <div class="mono tm-digits" id="tmTimerDigits">${fmtTimer(timerSecs)}</div>
        <div style="font-size:11.5px;color:var(--text-muted)">${esc(_tmTimerLabel||'Custom Countdown Timer')}</div>
        <div class="tm-prog-track"><div class="tm-prog-fill" id="tmTimerProgFill" style="width:${pct.toFixed(1)}%;"></div></div>
      </div>
      <div class="row" style="gap:6px">
        <button type="button" class="btn ${timerRunning?'btn-warm':'btn-primary'}" style="flex:1.4" data-action="d162">${timerRunning?'⏸ Pause':'▶ Start'}</button>
        <button type="button" class="btn btn-soft" data-action="d163">+1m</button>
        <button type="button" class="btn" data-action="d164">↺ Reset</button>
      </div>
      <div class="stack" style="gap:8px;padding-top:6px;border-top:1px solid var(--border)">
        <div class="tm-hms-grid">
          <div class="qa-field"><label class="qa-label" for="tmProgH">Hours</label><input id="tmProgH" class="input input-sm input-num" type="number" min="0" max="23" value="${hVal}" data-on-change="d165"></div>
          <div class="qa-field"><label class="qa-label" for="tmProgM">Minutes</label><input id="tmProgM" class="input input-sm input-num" type="number" min="0" max="59" value="${mVal}" data-on-change="d165"></div>
          <div class="qa-field"><label class="qa-label" for="tmProgS">Seconds</label><input id="tmProgS" class="input input-sm input-num" type="number" min="0" max="59" value="${sVal}" data-on-change="d165"></div>
        </div>
        <div class="row" style="gap:4px">${[1,5,10,15,25,45,60].map(m=>`<button type="button" class="btn btn-sm ${_tmTotalSecs===m*60?'btn-soft':''}" style="min-height:26px;padding:2px 8px;font-size:11px" data-action="d166" data-a0="${m}">${m}m</button>`).join('')}</div>
        <div class="qa-field"><label class="qa-label" for="tmLblInp">Timer Label (Optional)</label><input id="tmLblInp" class="input input-sm" value="${esc(_tmTimerLabel)}" placeholder="Optional timer label" data-on-input="d167"></div>
        <label class="qa-check-pill" style="align-self:flex-start"><input type="checkbox" ${_tmTimerSound?'checked':''} data-on-change="d168"> 🔔 Sound alert when finished</label>
      </div>`
:`<div class="tm-readout">
        <div class="mono tm-digits" id="tmSwDigits">${fmtStopwatchMs(swCur)}</div>
        <div style="font-size:11.5px;color:var(--text-muted)">${_tmSwLaps.length?`${_tmSwLaps.length} lap${_tmSwLaps.length===1?'':'s'} recorded`:'Precision stopwatch with lap splits'}</div>
      </div>
      <div class="row" style="gap:6px">
        <button type="button" class="btn ${_tmSwRunning?'btn-warm':'btn-primary'}" style="flex:1.4" data-action="d169">${_tmSwRunning?'⏸ Pause':(swCur>0?'▶ Resume':'▶ Start')}</button>
        <button type="button" class="btn btn-soft" data-action="d170" ${swCur>0?'':'disabled'}>🏁 Lap</button>
        <button type="button" class="btn" data-action="d171">↺ Reset</button>
      </div>
      ${_tmSwLaps.length?`<div class="tm-lap-list">${_tmSwLaps.map(lp=>`<div class="tm-lap-row"><span class="badge b-muted mono">Lap ${lp.num}</span><span class="mono" style="color:var(--accent)">+${fmtStopwatchMs(lp.splitMs)}</span><span class="mono" style="font-weight:800">${fmtStopwatchMs(lp.totalMs)}</span></div>`).join('')}</div>`:''}`
));
}
const ALARM_TONES=[
{id:'sunrise',cat:'gentle',icon:'🌅',name:'Sunrise Arpeggio',desc:'Warm rising triad for effortless light waking'},
{id:'chime',cat:'gentle',icon:'🔔',name:'Harmonic 432Hz Chime',desc:'Pure crystal bell overtones'},
{id:'harp_dawn',cat:'gentle',icon:'🪕',name:'Harp Morning Dew',desc:'Delicate plucked pentatonic harp'},
{id:'singing_bowl',cat:'gentle',icon:'🪷',name:'Tibetan Singing Bowl',desc:'Deep shimmering meditation resonance'},
{id:'music_box',cat:'gentle',icon:'🎼',name:'Porcelain Music Box',desc:'Soft crystalline lullaby notes'},
{id:'forest_flute',cat:'gentle',icon:'🎋',name:'Bamboo Dawn Flute',desc:'Breathy warm organic fifths'},
{id:'ocean_swell',cat:'gentle',icon:'🌊',name:'Ocean Surf & Chime',desc:'Soft coastal swell with calm bell'},
{id:'celestial_pad',cat:'gentle',icon:'✨',name:'Celestial Warm Bloom',desc:'Slow-swell ambient sunrise chord'},
{id:'wind_chimes',cat:'gentle',icon:'🎐',name:'Garden Wind Chimes',desc:'Light sparkling metallic breeze'},
{id:'beacon',cat:'balanced',icon:'📡',name:'Pulse Beacon',desc:'Clear rhythmic wake pulses'},
{id:'classic',cat:'balanced',icon:'⏰',name:'Classic Bedside Bell',desc:'Bright familiar twin-tone wake'},
{id:'marimba_bright',cat:'balanced',icon:'🥁',name:'Sunny Marimba',desc:'Cheerful upbeat wooden mallet rhythm'},
{id:'rhodes_wake',cat:'balanced',icon:'🎹',name:'Warm Rhodes Chords',desc:'Soulful electric piano morning groove'},
{id:'morning_birds',cat:'balanced',icon:'🐦',name:'Dawn Chorus Birds',desc:'Lively chirping songbird trills'},
{id:'radar_soft',cat:'balanced',icon:'🛰️',name:'Crisp Radar Pulse',desc:'Clean modern ascending signal'},
{id:'digital_beep',cat:'balanced',icon:'⌚',name:'Retro Quartz Beep',desc:'Classic 4-pulse digital watch alarm'},
{id:'church_bells',cat:'balanced',icon:'⛪',name:'Cathedral Chimes',desc:'Rich resonant Westminster bell cadence'},
{id:'twin_bell_metal',cat:'heavy',icon:'🔔',name:'Heavy Metal Twin-Bell',desc:'High-dB rapid brass hammer clatter'},
{id:'piezo_piercer',cat:'heavy',icon:'⚡',name:'Piercing Piezo 3.2kHz',desc:'Ultra-sharp resonant high-dB buzzer'},
{id:'air_raid_siren',cat:'heavy',icon:'🚨',name:'Air-Raid Siren Sweep',desc:'Loud rising & falling heavy-sleeper siren'},
{id:'industrial_klaxon',cat:'heavy',icon:'🏭',name:'Industrial Klaxon Horn',desc:'Hard-hitting sawtooth factory horn'},
{id:'nuclear_alert',cat:'heavy',icon:'☢️',name:'Extreme Dual-Tone Alert',desc:'Alternating 2.9kHz / 3.8kHz piercing warble'},
{id:'fire_bell',cat:'heavy',icon:'🚒',name:'Rapid Fire-Bell Strike',desc:'Relentless high-frequency steel hammer'},
{id:'military_bugle',cat:'heavy',icon:'🎺',name:'Reveille Bugle Call',desc:'Bold brassy wake-up fanfare'},
{id:'foghorn_whistle',cat:'heavy',icon:'🚢',name:'Foghorn + High Whistle',desc:'Deep 110Hz horn + piercing 3.1kHz whistle'},
{id:'strobe_buzzer',cat:'heavy',icon:'📢',name:'Overdrive Strobe Buzzer',desc:'Aggressive rapid-fire square-wave cut-through'},
{id:'supersonic_chirp',cat:'heavy',icon:'💥',name:'Supersonic Triple-Chirp',desc:'Maximum ear-sensitivity 3.5–4.4kHz pulse'},
{id:'radio',cat:'radio',icon:'📻',name:'Wake to Live Radio',desc:'Live FM/DAB+/Global broadcast wake'}
];
let _alarmToneCatFilter='all',_alarmFormVol=0.9,_alarmFormAmp=120;const ALARM_DAY_NAMES=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];const ALARM_DAY_ORDER=[1,2,3,4,5,6,0];let alarmRinging=false,alarmRingTimer=null,alarmRingStep=0,activeAlarmId='',activeAlarmSnoozeMins=5;let _alarmWakeSentinel=null,_alarmFormDays=[1,2,3,4,5],_editingAlarmId='';function parseHHMM(str){const m=String(str||'07:00').match(/^(\d{1,2}):(\d{2})$/);if(!m)return{h:7,m:0};return{h:Math.max(0,Math.min(23,Number(m[1]))),m:Math.max(0,Math.min(59,Number(m[2])))};}
function computeAlarmNextFireMs(al,nowMs=getAuthoritativeNowMs()){if(!al||!al.enabled)return Infinity;const{h,m}=parseHHMM(al.time);if(al.date&&/^\d{4}-\d{2}-\d{2}$/.test(al.date)){if(al.date<todayISO())return Infinity;const ms=computeEventStartMs(al.date,`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`);return(Number.isFinite(ms)&&ms>nowMs-1000)?ms:Infinity;}const days=Array.isArray(al.days)?al.days:[];const base=new Date(nowMs);for(let offset=0;offset<=7;offset++){const cand=new Date(base.getFullYear(),base.getMonth(),base.getDate()+offset,h,m,0,0);if(cand.getTime()<=nowMs-1000)continue;if(!days.length||days.includes(cand.getDay()))return cand.getTime();}
return Infinity;}
function formatAlarmCountdown(targetMs,nowMs=getAuthoritativeNowMs()){if(!Number.isFinite(targetMs))return'Off';const diffMin=Math.max(1,Math.ceil((targetMs-nowMs)/60000));const d=Math.floor(diffMin/1440),hr=Math.floor((diffMin%1440)/60),mn=diffMin%60;if(d>0)return `in ${d}d ${hr}h`;if(hr>0)return `in ${hr}h ${mn}m`;return `in ${mn}m`;}
function formatAlarmRepeat(days){const d=Array.isArray(days)?days.slice().sort((a,b)=>a-b):[];if(!d.length)return'Once';if(d.length===7)return'Every day';if(d.length===5&&[1,2,3,4,5].every(x=>d.includes(x)))return'Weekdays';if(d.length===2&&d.includes(0)&&d.includes(6))return'Weekends';return ALARM_DAY_ORDER.filter(x=>d.includes(x)).map(x=>ALARM_DAY_NAMES[x]).join(' · ');}
function getNextArmedAlarm(){const now=getAuthoritativeNowMs();let best=null,bestMs=Infinity;for(const al of(state.alarms||[])){if(!al.enabled)continue;const ms=computeAlarmNextFireMs(al,now);if(ms<bestMs){bestMs=ms;best=al;}}
for(const ev of(state.events||[])){if(!ev||!ev.alarm||ev.done)continue;const sMs=computeEventStartMs(ev.date,ev.time||'09:00');if(Number.isFinite(sMs)&&sMs>now+1000&&sMs<bestMs){bestMs=sMs;best={id:ev.id,time:ev.time||'09:00',label:'📅 '+ev.title};}for(const ca of ensureEventCountdownAlarms(ev)){if(!isCountdownAlertActive(ca))continue;const fMs=computeCountdownAlertFireMs(ev.date,ev.time||'09:00',ca);if(Number.isFinite(fMs)&&fMs>now+1000&&fMs<bestMs){const d=new Date(fMs);bestMs=fMs;best={id:`evcd__${ev.id}__${ca.id}`,time:`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`,label:'⏳ '+ev.title};}}}
if(typeof _wmCollectAllArmedAlarms==='function'&&(state.wmSlots||state.wmTree)){const wmList=[];_wmCollectAllArmedAlarms(null,[],wmList);for(const item of wmList){const{h,m}=parseHHMM(item.slot.alarmTime||'09:00');const slotIso=item.slot.alarmDate||item.slot.dateIso||getDayIsoForWmPath(item.path)||todayISO();const cand=computeEventStartMs(slotIso,`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`);if(Number.isFinite(cand)&&cand>now+1000&&cand<bestMs){bestMs=cand;best={id:'wm_'+item.slot.id,date:slotIso,time:item.slot.alarmTime,label:'🧠 '+item.slot.text};}}}
return best?{alarm:best,nextMs:bestMs}:null;}
function updateLiveAlarmPill(){const foot=document.getElementById('railAlarmFoot'),pill=document.getElementById('liveAlarmPill'),txt=document.getElementById('liveAlarmTxt');if(!pill)return;if(alarmRinging){if(foot)foot.style.display='';if(txt)txt.textContent='RINGING';else pill.textContent='🔔 RINGING';pill.style.color='var(--rose)';return;}pill.style.color='';const nxt=getNextArmedAlarm();if(foot)foot.style.display=nxt?'':'none';const label=nxt?`${nxt.alarm.time} (${formatAlarmCountdown(nxt.nextMs)})`:'Off';if(txt)txt.textContent=label;else pill.textContent='⏰ '+label;}
const ALARM_MAKER_PRESETS=[
{id:'sunrise_glow',icon:'🌅',name:'Gentle Sunrise',desc:'Warm rising piano',voice:'rhodes',scale:'pentatonic',bpm:82,notes:[0,2,3,4,5,4,3,2],fadeIn:true,softBeat:false,oct:0},
{id:'crystal_chime',icon:'🔔',name:'Crystal Chimes',desc:'Clear peaceful bells',voice:'harp',scale:'major',bpm:88,notes:[0,4,2,5,4,7,5,4],fadeIn:true,softBeat:false,oct:0},
{id:'morning_piano',icon:'🎹',name:'Morning Piano',desc:'Bright uplifting keys',voice:'grand',scale:'major',bpm:96,notes:[0,2,4,5,4,2,4,7],fadeIn:true,softBeat:true,oct:0},
{id:'peaceful_dawn',icon:'🕊️',name:'Peaceful Dawn',desc:'Calm soothing chimes',voice:'bowl',scale:'sleep432',bpm:72,notes:[0,-1,3,-1,5,-1,4,-1],fadeIn:true,softBeat:false,oct:0},
{id:'upbeat_wake',icon:'☀️',name:'Upbeat Wake',desc:'Fresh energetic pulse',voice:'dx7',scale:'pentatonic',bpm:114,notes:[0,3,4,5,7,5,4,3],fadeIn:false,softBeat:true,oct:0},
{id:'dreamy_drift',icon:'🌙',name:'Dreamy Drift',desc:'Soft warm synth pad',voice:'juno',scale:'dorian',bpm:78,notes:[0,2,-1,4,5,-1,3,2],fadeIn:true,softBeat:false,oct:0}
];
let _amOpen=true,_amPreviewPlaying=false,_amPreviewTimer=null,_amPreviewStep=-1,_amArmTime='';
let _amDraft={presetId:'sunrise_glow',name:'Gentle Sunrise',voice:'rhodes',scale:'pentatonic',bpm:82,notes:[0,2,3,4,5,4,3,2],fadeIn:true,softBeat:false,oct:0,fromBeat:false,beatTracks:null};
function getAllAlarmTones(){
const custom=(state.audio&&Array.isArray(state.audio.customAlarmTones))?state.audio.customAlarmTones:[];
return [...ALARM_TONES,...custom.map(c=>({id:c.id,cat:'custom',icon:c.icon||'🎵',name:c.name,desc:'Custom Synth Alarm',custom:true,spec:c}))];
}
function buildAlarmToneOptionsHtml(selectedId,catFilter='all'){
const all=getAllAlarmTones();
const groups=[
['gentle','🌿 Gentle & Light Sleepers'],
['balanced','☀️ Balanced & Melodic'],
['heavy','🚨 Heavy Sleepers (High-dB Piercing)'],
['radio','📻 Live Broadcast'],
['custom','🎵 My Custom Sounds']
];
return groups.filter(([k])=>catFilter==='all'||catFilter===k).map(([k,lbl])=>{
const items=all.filter(t=>(t.cat||'balanced')===k);
if(!items.length)return'';
return `<optgroup label="${lbl}">${items.map(t=>`<option value="${esc(t.id)}" ${selectedId===t.id?'selected':''}>${t.icon} ${esc(t.name)}</option>`).join('')}</optgroup>`;
}).join('');
}
function findCustomAlarmTone(toneId){
return ((state.audio&&state.audio.customAlarmTones)||[]).find(c=>c.id===toneId)||null;
}
function selectAlarmMakerPreset(presetId){
const p=ALARM_MAKER_PRESETS.find(x=>x.id===presetId)||ALARM_MAKER_PRESETS[0];
stopAlarmMakerPreview();
_amDraft={presetId:p.id,name:p.name,voice:p.voice,scale:p.scale,bpm:p.bpm,notes:p.notes.slice(),fadeIn:p.fadeIn,softBeat:p.softBeat,oct:p.oct||0,fromBeat:false,beatTracks:null};
tactileTick('tap');
previewAlarmMaker(true);
if(state.activeTab==='audio')renderWorkspace();
}
function captureCurrentBeatAsAlarm(){
stopAlarmMakerPreview();
const seq=getSeqState();
const snap=JSON.parse(JSON.stringify((seq.tracks||[]).slice(0,8)));
_amDraft={presetId:'custom_beat',name:`My Studio Wake (${seq.bpm||92} BPM)`,voice:state.audio.voiceId||'rhodes',scale:state.audio.scaleId||'pentatonic',bpm:seq.bpm||92,notes:[0,2,4,5,4,2,3,0],fadeIn:true,softBeat:true,oct:0,fromBeat:true,beatTracks:snap};
tactileTick('done');
previewAlarmMaker(true);
if(state.activeTab==='audio')renderWorkspace();
showToast('🎵 Loaded your current beat into Alarm Sound Creator');
}
function composeNewAlarmMelody(){
stopAlarmMakerPreview();
const motifs=[[0,2,4,5,7,5,4,2],[0,3,2,4,5,3,4,7],[0,2,3,5,4,2,0,4],[2,4,5,7,5,4,2,0],[0,-1,2,4,5,-1,4,2],[0,4,3,5,7,4,5,2]];
const pick=motifs[Math.floor(Math.random()*motifs.length)].slice();
if(Math.random()<0.45)pick[Math.floor(Math.random()*8)]=Math.floor(Math.random()*8);
_amDraft.notes=pick;
_amDraft.fromBeat=false;
_amDraft.beatTracks=null;
tactileTick('tap');
previewAlarmMaker(true);
if(state.activeTab==='audio')renderWorkspace();
}
function toggleAlarmMakerNote(idx){
const cur=_amDraft.notes[idx];
_amDraft.notes[idx]=(typeof cur!=='number'||cur<0)?0:(cur>=7?-1:cur+1);
_amDraft.fromBeat=false;
_amDraft.beatTracks=null;
if(_amDraft.notes[idx]>=0)playSynthNote(_amDraft.notes[idx],0.24,{voiceId:_amDraft.voice,scaleId:_amDraft.scale,oct:_amDraft.oct||0});
if(state.activeTab==='audio')renderWorkspace();
}
function playCustomAlarmStep(spec,stepIdx,volScale=1.0,when=null,destNode=null){
if(!spec)return;
if(spec.fromBeat&&Array.isArray(spec.beatTracks)&&spec.beatTracks.length){
const sIdx=stepIdx%16;
for(const tr of spec.beatTracks){
if(tr.mute)continue;
const v=tr.steps?.[sIdx];
if(tr.kind==='drum'){if(v>0)playDrumHit(tr.piece||'kick',tr.kit||'tr808',(Number(tr.vol)||0.7)*0.7*volScale,when,destNode);}
else if(typeof v==='number'&&v>=0){playSynthNote(v,(Number(tr.vol)||0.6)*0.32*volScale,{voiceId:tr.voice||'rhodes',scaleId:spec.scale||'pentatonic',oct:tr.oct||0,when,chordMode:tr.chord?'triad':'single',dest:destNode,ignoreQuiet:!!destNode});}
}
return;
}
const nIdx=spec.notes?.[stepIdx%8];
if(typeof nIdx==='number'&&nIdx>=0){
playSynthNote(nIdx,0.28*volScale,{voiceId:spec.voice||'rhodes',scaleId:spec.scale||'pentatonic',oct:spec.oct||0,when,dest:destNode,ignoreQuiet:!!destNode});
}
if(spec.softBeat){
if(stepIdx%4===0)playDrumHit('kick','acoustic',0.38*volScale,when,destNode);
else if(stepIdx%4===2)playDrumHit('ch','acoustic',0.22*volScale,when,destNode);
}
}
function playCustomAlarmBurst(spec,volScale=1.0,destNode=null){
const ctx=ensureAudio();
if(!ctx||!spec)return;
const bpm=Math.max(60,Math.min(160,Number(spec.bpm)||88));
const stepSec=Math.max(0.14,Math.min(0.45,(60/bpm)/2));
const count=8;
const baseNow=ctx.currentTime+0.02;
for(let i=0;i<count;i++){
const ramp=spec.fadeIn?Math.min(1,0.45+(i/count)*0.55):1;
playCustomAlarmStep(spec,i,volScale*ramp,baseNow+i*stepSec,destNode);
}
}
function stopAlarmMakerPreview(){
_amPreviewPlaying=false;
_amPreviewStep=-1;
if(_amPreviewTimer){clearInterval(_amPreviewTimer);_amPreviewTimer=null;}
document.querySelectorAll('.am-note-btn.now').forEach(el=>el.classList.remove('now'));
}
function previewAlarmMaker(forceStart=false){
if(_amPreviewPlaying&&!forceStart){stopAlarmMakerPreview();if(state.activeTab==='audio')renderWorkspace();return;}
stopAlarmMakerPreview();
ensureAudio();
_amPreviewPlaying=true;
let step=0;
const totalSteps=_amDraft.fromBeat?16:8;
const bpm=Math.max(60,Math.min(160,Number(_amDraft.bpm)||88));
const stepMs=Math.max(135,Math.round((60/bpm/2)*1000));
const tick=()=>{
if(!_amPreviewPlaying)return;
const idx=step%totalSteps;
_amPreviewStep=idx;
const ramp=_amDraft.fadeIn?Math.min(1,0.35+(step/totalSteps)*0.65):1;
playCustomAlarmStep(_amDraft,idx,ramp);
document.querySelectorAll('.am-note-btn[data-amstep]').forEach(el=>el.classList.toggle('now',Number(el.dataset.amstep)===(idx%8)));
step++;
if(step>=totalSteps*2){stopAlarmMakerPreview();if(state.activeTab==='audio')renderWorkspace();}
};
tick();
_amPreviewTimer=setInterval(tick,stepMs);
if(state.activeTab==='audio')renderWorkspace();
}
function saveAlarmMakerSound(andArmAlarm=false){
stopAlarmMakerPreview();
const nameInp=document.getElementById('amNameInp');
const cleanName=scrubUserText((nameInp?nameInp.value:_amDraft.name)||'').trim()||'My Wake Sound';
_amDraft.name=cleanName;
state.audio.customAlarmTones=state.audio.customAlarmTones||[];
const presetMeta=ALARM_MAKER_PRESETS.find(p=>p.id===_amDraft.presetId);
const toneId='am_'+uid();
const saved={id:toneId,icon:presetMeta?presetMeta.icon:'🎵',name:cleanName,voice:_amDraft.voice,scale:_amDraft.scale,bpm:Number(_amDraft.bpm)||88,notes:(_amDraft.notes||[0,2,4,5,4,2,3,0]).slice(0,8),fadeIn:!!_amDraft.fadeIn,softBeat:!!_amDraft.softBeat,oct:Number(_amDraft.oct)||0,fromBeat:!!_amDraft.fromBeat,beatTracks:_amDraft.beatTracks?JSON.parse(JSON.stringify(_amDraft.beatTracks)):null};
state.audio.customAlarmTones.unshift(saved);
if(state.audio.customAlarmTones.length>12)state.audio.customAlarmTones.length=12;
tactileTick('done');
if(andArmAlarm){
const tmInp=document.getElementById('amArmTimeInp');
const cleanTime=String((tmInp?tmInp.value:_amArmTime)||'').trim();if(!cleanTime){showToast('Choose an alarm time first');return;}
_amArmTime=cleanTime;
const{h,m}=parseHHMM(cleanTime);
const fmtTime=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
state.alarms=state.alarms||[];
state.alarms.unshift({id:uid(),time:fmtTime,label:cleanName,days:[1,2,3,4,5],enabled:true,tone:toneId,stationId:state.audio.activeStationId,snoozeMins:5,vibrate:true,pushWake:true,keepAwake:true,lastFiredKey:''});
state.alarms.sort((a,b)=>a.time.localeCompare(b.time));
saveState();syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();
navigateTo('calendar',{sub:'alarms'});
showToast(`⏰ Saved "${cleanName}" and set alarm for ${fmtTime}!`);
return;
}
saveState();
if(state.activeTab==='audio')renderWorkspace();
showToast(`🔔 Saved "${cleanName}" — ready in Alarms!`);
}
function deleteCustomAlarmSound(toneId){
const list=state.audio.customAlarmTones||[];
const idx=list.findIndex(x=>x.id===toneId);
if(idx<0)return;
const rem=list.splice(idx,1)[0];
(state.alarms||[]).forEach(a=>{if(a.tone===toneId)a.tone='sunrise';});
saveState();
if(state.activeTab==='audio')renderWorkspace();
showToast(`Removed "${rem.name}"`);
}
function openAlarmSoundCreatorFromAlarms(){
_amOpen=true;
navigateTo('audio',{sub:'synth'});
setTimeout(()=>document.getElementById('alarmMakerCard')?.scrollIntoView({behavior:'smooth',block:'start'}),60);
}
function exportAlarmMakerWav(){
try{
const sampleRate=22050,bpm=Math.max(60,Math.min(160,Number(_amDraft.bpm)||88));
const stepSec=Math.max(0.14,Math.min(0.45,(60/bpm)/2));
const loops=3,stepsPerLoop=8,totalDur=loops*stepsPerLoop*stepSec+1.0;
const totalSamples=Math.floor(totalDur*sampleRate);
const buf=new Float32Array(totalSamples);
const sc=SCALES[_amDraft.scale]||SCALES.pentatonic;
const v=SYNTH_VOICES[_amDraft.voice]||SYNTH_VOICES.rhodes;
const octMult=Math.pow(2,_amDraft.oct||0)*(v.oct||1);
for(let lp=0;lp<loops;lp++){
for(let s=0;s<stepsPerLoop;s++){
const nIdx=_amDraft.notes[s];
const t0=(lp*stepsPerLoop+s)*stepSec;
const ramp=_amDraft.fadeIn?Math.min(1,0.35+((lp*stepsPerLoop+s)/(loops*stepsPerLoop))*0.65):1;
if(typeof nIdx==='number'&&nIdx>=0){
const freq=sc.notes[nIdx%sc.notes.length]*octMult;
const dur=Math.min(0.9,stepSec*1.8);
const iStart=Math.floor(t0*sampleRate),iEnd=Math.min(totalSamples,iStart+Math.floor(dur*sampleRate));
for(let i=iStart;i<iEnd;i++){
const dt=(i-iStart)/sampleRate;
const env=Math.min(1,dt/0.015)*Math.exp(-dt*3.2)*0.36*ramp;
const wave=Math.sin(2*Math.PI*freq*dt)*0.72+Math.sin(4*Math.PI*freq*dt)*0.22+Math.sin(6*Math.PI*freq*dt)*0.06;
buf[i]+=wave*env;
}
}
if(_amDraft.softBeat&&s%4===0){
const iStart=Math.floor(t0*sampleRate),iEnd=Math.min(totalSamples,iStart+Math.floor(0.18*sampleRate));
for(let i=iStart;i<iEnd;i++){
const dt=(i-iStart)/sampleRate;
const f=120*Math.exp(-dt*14)+42;
buf[i]+=Math.sin(2*Math.PI*f*dt)*Math.exp(-dt*15)*0.32*ramp;
}
}
}
}
const ab=new ArrayBuffer(44+totalSamples*2),dv=new DataView(ab);
const ws=(o,str)=>{for(let i=0;i<str.length;i++)dv.setUint8(o+i,str.charCodeAt(i));};
ws(0,'RIFF');dv.setUint32(4,36+totalSamples*2,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);
dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,sampleRate,true);dv.setUint32(28,sampleRate*2,true);
dv.setUint16(32,2,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,totalSamples*2,true);
for(let i=0;i<totalSamples;i++){const x=Math.max(-1,Math.min(1,buf[i]));dv.setInt16(44+i*2,x<0?x*32768:x*32767,true);}
const blob=new Blob([ab],{type:'audio/wav'});
const url=URL.createObjectURL(blob),a=document.createElement('a');
a.href=url;a.download=`${(_amDraft.name||'My-Alarm-Sound').replace(/[^a-z0-9\-_]+/gi,'-')}.wav`;
a.click();setTimeout(()=>URL.revokeObjectURL(url),2500);
showToast('⬇ Alarm sound downloaded!');
}catch(e){showToast('Could not export alarm sound');}
}
function renderAlarmMakerPanelHtml(){
const sc=SCALES[_amDraft.scale]||SCALES.pentatonic;
const savedList=(state.audio&&Array.isArray(state.audio.customAlarmTones))?state.audio.customAlarmTones:[];
const friendlyVoices=[['rhodes','Warm Electric Piano'],['grand','Bright Piano'],['harp','Gentle Harp'],['bowl','Peaceful Chime'],['dx7','Sparkling Bell'],['juno','Soft Synth Pad'],['strings','Warm Strings']];
const friendlyScales=[['pentatonic','Bright & Uplifting'],['major','Happy Morning'],['dorian','Smooth & Jazzy'],['sleep432','Calm & Peaceful'],['hirajoshi','Zen Garden']];
return `<section class="am-card" id="alarmMakerCard"><div class="between"><div><div class="card-title">⏰ Easy Alarm Sound Creator</div><div class="card-sub">Compose your own wake-up melody in 3 effortless steps — saved locally and ready inside any MORNDEL alarm.</div></div><button type="button" class="btn btn-sm ${_amOpen?'btn-soft':'btn-primary'}" data-action="d172">${_amOpen?'Hide':'Open Creator'}</button></div>`
+(_amOpen?`<div class="stack" style="gap:10px">`
+`<div class="am-step-row"><span class="am-step-badge">1</span><b style="font-size:12.5px">Pick a wake-up feel</b><button type="button" class="btn btn-sm btn-soft" style="margin-left:auto" data-action="d173">🎛️ Use My Current Beat</button></div>`
+`<div class="am-preset-grid">${ALARM_MAKER_PRESETS.map(p=>`<button type="button" class="am-preset-btn ${_amDraft.presetId===p.id?'active':''}" data-action="d174" data-a0="${esc(p.id)}"><b style="font-size:12.5px">${p.icon} ${esc(p.name)}</b><span style="font-size:11px;color:var(--text-muted)">${esc(p.desc)}</span></button>`).join('')}</div>`
+`<div class="am-step-row"><span class="am-step-badge">2</span><b style="font-size:12.5px">Personalise the sound</b><button type="button" class="btn btn-sm" style="margin-left:auto" data-action="d175">🎲 Try New Melody</button></div>`
+`<div class="qa-form-grid qa-cols-3"><div class="qa-field"><label class="qa-label" for="amVoiceSel">Instrument</label><select id="amVoiceSel" class="select select-sm" data-on-change="d176">${friendlyVoices.map(([k,l])=>`<option value="${k}" ${_amDraft.voice===k?'selected':''}>${l}</option>`).join('')}</select></div><div class="qa-field"><label class="qa-label" for="amScaleSel">Mood</label><select id="amScaleSel" class="select select-sm" data-on-change="d177">${friendlyScales.map(([k,l])=>`<option value="${k}" ${_amDraft.scale===k?'selected':''}>${l}</option>`).join('')}</select></div><div class="qa-field"><label class="qa-label">Wake Pace (${_amDraft.bpm})</label><input type="range" min="64" max="140" step="2" value="${_amDraft.bpm}" data-on-input="d178"></div></div>`
+`<div class="row" style="gap:8px"><label class="qa-check-pill"><input type="checkbox" ${_amDraft.fadeIn?'checked':''} data-on-change="d179"> 🌅 Gentle Fade-In</label><label class="qa-check-pill"><input type="checkbox" ${_amDraft.softBeat?'checked':''} data-on-change="d180"> 🥁 Soft Background Beat</label>${_amDraft.fromBeat?`<span class="badge b-indigo">Using your current studio beat</span>`:''}</div>`
+`<div><div style="font-size:11px;color:var(--text-muted);margin-bottom:5px">Tap any note block to tweak your melody:</div><div class="am-note-strip">${(_amDraft.notes||[]).slice(0,8).map((n,i)=>{const on=typeof n==='number'&&n>=0;return `<button type="button" class="am-note-btn ${on?'on':''} ${_amPreviewPlaying&&(_amPreviewStep%8)===i?'now':''}" data-amstep="${i}" data-action="d181" data-a0="${i}"><span>${on?(sc.labels[n%sc.labels.length]||'♪'):'·'}</span><span style="font-size:9.5px;opacity:.65">${i+1}</span></button>`;}).join('')}</div></div>`
+`<div class="am-step-row"><span class="am-step-badge">3</span><b style="font-size:12.5px">Preview, save &amp; set alarm</b></div>`
+`<div class="qa-form-grid qa-cols-3"><div class="qa-field"><label class="qa-label" for="amNameInp">Alarm Sound Name</label><input id="amNameInp" class="input input-sm" value="${esc(_amDraft.name)}" placeholder="e.g. Peaceful Morning" data-on-input="d182"></div><div class="qa-field"><label class="qa-label" for="amArmTimeInp">Quick Set Alarm Time</label><input id="amArmTimeInp" class="input input-sm mono" type="time" value="${esc(_amArmTime)}" data-on-change="d183"></div><div class="row" style="gap:5px;align-self:end"><button type="button" class="btn btn-sm ${_amPreviewPlaying?'btn-rose':'btn-soft'}" style="flex:1" data-action="d184">${_amPreviewPlaying?'⏹ Stop':'▶ Preview'}</button><button type="button" class="btn btn-sm" data-action="d185" title="Download sound">⬇ Save Audio</button></div></div>`
+`<div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-soft" data-action="d186">🔔 Save to Alarm Sounds</button><button type="button" class="btn btn-sm btn-primary" data-action="d187">⏰ Save &amp; Set Alarm Now</button></div>`
+(savedList.length?`<div class="stack" style="gap:5px;padding-top:8px;border-top:1px solid var(--border)"><div style="font-size:11px;font-weight:800;color:var(--text-muted)">YOUR SAVED ALARM SOUNDS (${savedList.length})</div>${savedList.map(c=>`<div class="am-saved-row"><span style="font-size:12.5px;font-weight:750">${c.icon||'🎵'} ${esc(c.name)}</span><div class="row" style="gap:4px"><button type="button" class="btn btn-sm btn-ghost" data-action="d188" data-a0="${esc(c.id)}" title="Preview">▶</button><button type="button" class="btn btn-sm btn-ghost" data-action="d189" data-a0="${esc(c.id)}" title="Remove">✕</button></div></div>`).join('')}</div>`:'')
+`</div>`:'')
+`</section>`;
}
let _alarmBusIn=null,_alarmBusGain=null,_alarmBusShaper=null,_alarmBusComp=null;
let _alarmBusPresence=null,_alarmBusDrive=null;
function ensureAlarmAmpBus(ctx){
if(!ctx)return null;
if(!_alarmBusIn){
_alarmBusIn=ctx.createGain();
_alarmBusPresence=ctx.createBiquadFilter();
_alarmBusPresence.type='peaking';
_alarmBusPresence.frequency.value=2850;
_alarmBusPresence.Q.value=1.1;
_alarmBusPresence.gain.value=2.0;
_alarmBusDrive=ctx.createGain();
_alarmBusDrive.gain.value=1.0;
_alarmBusShaper=ctx.createWaveShaper();
_alarmBusShaper.curve=makeSoftClipCurve(2.2);
_alarmBusShaper.oversample='4x';
_alarmBusComp=ctx.createDynamicsCompressor();
_alarmBusComp.threshold.value=-3.5;
_alarmBusComp.knee.value=4;
_alarmBusComp.ratio.value=12;
_alarmBusComp.attack.value=0.002;
_alarmBusComp.release.value=0.06;
_alarmBusGain=ctx.createGain();
_alarmBusGain.gain.value=1.0;
_alarmBusIn.connect(_alarmBusPresence);
_alarmBusPresence.connect(_alarmBusDrive);
_alarmBusDrive.connect(_alarmBusShaper);
_alarmBusShaper.connect(_alarmBusComp);
_alarmBusComp.connect(_alarmBusGain);
_alarmBusGain.connect(ctx.destination);
if(analyser){try{_alarmBusGain.connect(analyser);}catch(e){}}
}
return _alarmBusIn;
}
function computeEffectiveAlarmLevels(alVol,alAmpPct,rampScale=1.0){
const v=Math.max(0.08,Math.min(1.0,Number(alVol??0.95)));
const a=Math.max(0.5,Math.min(6.0,(Number(alAmpPct??240))/100));
const mVol=Math.max(0.2,Math.min(1.0,Number(state.alarmPrefs?.masterVol??1.0)));
const mAmp=Math.max(0.5,Math.min(6.0,(Number(state.alarmPrefs?.masterAmpPct??240))/100));
const volCombined=Math.max(0.05,Math.min(1.0,v*mVol*Math.max(0.18,rampScale)));
const ampCombined=Math.max(0.5,Math.min(6.0,Math.sqrt(a*mAmp)));
const ampNorm=Math.max(0,Math.min(1,(ampCombined-0.5)/5.5));
const drive=0.45+ampNorm*3.15;
const presenceDb=ampNorm*6.5;
const postGain=Math.max(0.06,Math.min(1.85,Math.pow(volCombined,1.25)*(0.85+ampNorm*1.0)));
return{volCombined,ampCombined,drive,presenceDb,postGain};
}
function computeEffectiveAlarmGain(alVol,alAmpPct,rampScale=1.0){
const lv=computeEffectiveAlarmLevels(alVol,alAmpPct,rampScale);
return Math.max(0.08,Math.min(6.0,lv.postGain*lv.drive));
}
function applyAlarmBusLevels(ctx,alVol,alAmpPct,rampScale=1.0){
const dest=ensureAlarmAmpBus(ctx);
const lv=computeEffectiveAlarmLevels(alVol,alAmpPct,rampScale);
if(dest&&ctx){
const t=ctx.currentTime;
if(_alarmBusPresence)_alarmBusPresence.gain.setTargetAtTime(lv.presenceDb,t,0.015);
if(_alarmBusDrive)_alarmBusDrive.gain.setTargetAtTime(lv.drive,t,0.015);
if(_alarmBusGain)_alarmBusGain.gain.setTargetAtTime(lv.postGain,t,0.015);
}
return{dest:dest||ctx?.destination,lv};
}
function playAlarmToneBurst(tone='sunrise',volScale=1.0,opts={}){
const ctx=ensureAudio();if(!ctx)return;
const {dest,lv}=applyAlarmBusLevels(ctx,opts.volume??0.9,opts.ampBoost??120,volScale);
const cust=findCustomAlarmTone(tone);
if(cust){playCustomAlarmBurst(cust,Math.max(0.4,Math.min(1.2,0.55+lv.volCombined*0.65)),dest);return;}
const now=ctx.currentTime;
const isHeavy=(ALARM_TONES.find(t=>t.id===tone)?.cat==='heavy');
const baseV=Math.max(0.18,Math.min(1.0,(isHeavy?0.88:0.62)*(0.65+0.35*lv.volCombined)));
const playNote=(freq,start,dur,type='sine',gain=baseV,freqEnd=null,atk=0.015)=>{
const o=ctx.createOscillator(),g=ctx.createGain();
o.type=type;
o.frequency.setValueAtTime(Math.max(40,freq),start);
if(freqEnd&&freqEnd!==freq)o.frequency.exponentialRampToValueAtTime(Math.max(40,freqEnd),start+dur);
g.gain.setValueAtTime(0.0001,start);
g.gain.linearRampToValueAtTime(Math.min(4.2,gain),start+atk);
g.gain.exponentialRampToValueAtTime(0.0001,start+dur);
o.connect(g);g.connect(dest);o.start(start);o.stop(start+dur+0.04);
};
const playNoisePulse=(start,dur,bpFreq,bpQ,gain)=>{
const src=ctx.createBufferSource();src.buffer=getDrumNoiseBuf(ctx);
const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=bpFreq;bp.Q.value=bpQ;
const g=ctx.createGain();g.gain.setValueAtTime(0.0001,start);g.gain.linearRampToValueAtTime(Math.min(3.6,gain),start+0.04);g.gain.exponentialRampToValueAtTime(0.0001,start+dur);
src.connect(bp);bp.connect(g);g.connect(dest);src.start(start);src.stop(start+dur+0.04);
};
if(tone==='chime'){[432,540,648,864].forEach((f,i)=>playNote(f,now+i*0.16,1.05,'sine',baseV*0.82,null,0.03));}
else if(tone==='harp_dawn'){[261.63,293.66,329.63,392,440,523.25,659.25].forEach((f,i)=>playNote(f,now+i*0.12,0.95,'triangle',baseV*0.72,null,0.008));}
else if(tone==='singing_bowl'){playNote(216,now,2.0,'sine',baseV*0.75,null,0.09);playNote(432.6,now+0.04,1.9,'sine',baseV*0.42,null,0.12);playNote(649.5,now+0.08,1.5,'sine',baseV*0.24,null,0.12);}
else if(tone==='music_box'){[523.25,659.25,783.99,1046.5,783.99,659.25].forEach((f,i)=>playNote(f,now+i*0.19,0.75,'sine',baseV*0.62,null,0.004));}
else if(tone==='forest_flute'){[392,440,587.33,523.25].forEach((f,i)=>{playNote(f,now+i*0.32,0.52,'sine',baseV*0.74,f*1.006,0.06);playNote(f*2,now+i*0.32,0.42,'triangle',baseV*0.16,null,0.08);});}
else if(tone==='ocean_swell'){playNoisePulse(now,1.75,420,0.7,baseV*0.58);playNote(396,now+0.35,1.2,'sine',baseV*0.52,null,0.09);playNote(528,now+0.7,1.1,'sine',baseV*0.42,null,0.09);}
else if(tone==='celestial_pad'){[261.63,329.63,392.0,493.88].forEach((f,i)=>playNote(f,now+i*0.05,1.85,'triangle',baseV*0.46,null,0.28));}
else if(tone==='wind_chimes'){[880,1174.66,1318.5,1567.98,1760,2093].forEach((f,i)=>playNote(f,now+i*0.14+(i%2)*0.05,0.85,'sine',baseV*0.48,null,0.005));}
else if(tone==='beacon'){[0,0.24,0.48,0.88,1.12].forEach(off=>playNote(880,now+off,0.16,'triangle',baseV*0.95));}
else if(tone==='classic'){for(let i=0;i<6;i++)playNote(i%2?1046:784,now+i*0.11,0.10,'square',baseV*0.62,null,0.005);}
else if(tone==='marimba_bright'){[329.63,392,523.25,659.25,523.25,659.25,783.99].forEach((f,i)=>playNote(f,now+i*0.14,0.24,'triangle',baseV*0.88,null,0.004));}
else if(tone==='rhodes_wake'){[261.63,329.63,392,493.88].forEach(f=>playNote(f,now,0.95,'triangle',baseV*0.48,null,0.012));[293.66,349.23,440,523.25].forEach(f=>playNote(f,now+0.68,1.05,'triangle',baseV*0.48,null,0.012));}
else if(tone==='morning_birds'){[0,0.28,0.62,0.95,1.32].forEach((off,i)=>{playNote(1850+(i%3)*260,now+off,0.13,'sine',baseV*0.68,2950+(i%2)*420,0.008);playNote(2750,now+off+0.12,0.11,'sine',baseV*0.52,1900,0.006);});}
else if(tone==='radar_soft'){[0,0.34,0.68,1.02].forEach((off,i)=>playNote(660+i*110,now+off,0.26,'sine',baseV*0.88,660+i*110+40,0.008));}
else if(tone==='digital_beep'){[0,0.13,0.26,0.39,0.95,1.08,1.21,1.34].forEach(off=>playNote(2048,now+off,0.085,'square',baseV*0.68,null,0.003));}
else if(tone==='church_bells'){[659.25,523.25,587.33,392.0].forEach((f,i)=>{playNote(f,now+i*0.38,1.1,'triangle',baseV*0.82,null,0.008);playNote(f*2.01,now+i*0.38,0.65,'sine',baseV*0.38,null,0.006);});}
else if(tone==='twin_bell_metal'){for(let i=0;i<14;i++){const st=now+i*0.095;playNote(i%2?2640:1980,st,0.085,'square',baseV*0.95,null,0.002);playNote(i%2?3520:2960,st,0.08,'sawtooth',baseV*0.65,null,0.002);}}
else if(tone==='piezo_piercer'){[0,0.22,0.44,0.66,1.02,1.24,1.46,1.68].forEach(off=>{playNote(3180,now+off,0.16,'sawtooth',baseV*1.12,null,0.002);playNote(2820,now+off,0.16,'square',baseV*0.85,null,0.002);});}
else if(tone==='air_raid_siren'){playNote(480,now,0.95,'sawtooth',baseV*1.1,1680,0.02);playNote(1680,now+0.96,0.95,'sawtooth',baseV*1.1,520,0.01);playNote(960,now,0.95,'square',baseV*0.58,3360,0.02);playNote(3360,now+0.96,0.95,'square',baseV*0.58,1040,0.01);}
else if(tone==='industrial_klaxon'){[0,0.58,1.16].forEach(off=>{playNote(370,now+off,0.44,'sawtooth',baseV*1.15,355,0.005);playNote(495,now+off,0.44,'square',baseV*0.92,475,0.005);playNote(1480,now+off,0.44,'sawtooth',baseV*0.68,null,0.005);});}
else if(tone==='nuclear_alert'){for(let i=0;i<10;i++){const st=now+i*0.18;const f=i%2?3840:2880;playNote(f,st,0.165,'square',baseV*1.1,null,0.002);playNote(f*0.5,st,0.165,'sawtooth',baseV*0.72,null,0.002);}}
else if(tone==='fire_bell'){for(let i=0;i<18;i++){const st=now+i*0.078;playNote(2380+(i%3)*190,st,0.072,'sawtooth',baseV*1.02,null,0.001);playNote(3720,st,0.055,'square',baseV*0.75,null,0.001);}}
else if(tone==='military_bugle'){const seq=[[523.25,0,0.16],[659.25,0.17,0.16],[783.99,0.34,0.16],[1046.5,0.52,0.30],[783.99,0.86,0.16],[1046.5,1.04,0.52]];seq.forEach(([f,off,d])=>{playNote(f,now+off,d,'sawtooth',baseV*0.96,null,0.008);playNote(f*2,now+off,d*0.85,'triangle',baseV*0.42,null,0.01);});}
else if(tone==='foghorn_whistle'){playNote(112,now,1.5,'sawtooth',baseV*1.1,104,0.03);playNote(168,now,1.5,'square',baseV*0.82,158,0.03);[0.08,0.58,1.08].forEach(off=>playNote(3120,now+off,0.32,'square',baseV*0.95,3260,0.004));}
else if(tone==='strobe_buzzer'){for(let i=0;i<12;i++){const st=now+i*0.13;playNote(1420,st,0.085,'square',baseV*1.12,null,0.002);playNote(2840,st,0.085,'sawtooth',baseV*0.92,null,0.002);}}
else if(tone==='supersonic_chirp'){[0,0.52,1.04].forEach(grp=>{[0,0.12,0.24].forEach(off=>{playNote(3520,now+grp+off,0.09,'square',baseV*1.16,4380,0.002);playNote(2640,now+grp+off,0.09,'sawtooth',baseV*0.78,3520,0.002);});});}
else{[261.63,329.63,392.0,523.25,659.25].forEach((f,i)=>playNote(f,now+i*0.16,0.95,'triangle',baseV*0.82));}
}
function stopAlarmRingLoop(){const wasRinging=alarmRinging;alarmRinging=false;if(alarmRingTimer){clearInterval(alarmRingTimer);alarmRingTimer=null;}
if(navigator.vibrate){try{navigator.vibrate(0);}catch(e){}}
stopNativeAndroidAlarm();
if(wasRinging&&activeAlarmTone==='radio'){try{if(typeof stopAllAudio==='function')stopAllAudio();}catch(e){}}activeAlarmTone='';}
async function syncAlarmWakeLock(forceHold=false){if(!('wakeLock'in navigator))return;const hasArmed=(state.alarms||[]).some(a=>a.enabled&&a.keepAwake);const want=forceHold||alarmRinging||(!!state.alarmPrefs?.wakeGuard&&hasArmed);try{if(want&&!_alarmWakeSentinel&&!document.hidden){_alarmWakeSentinel=await navigator.wakeLock.request('screen');_alarmWakeSentinel.addEventListener('release',()=>{_alarmWakeSentinel=null;});}else if(!want&&_alarmWakeSentinel){await _alarmWakeSentinel.release();_alarmWakeSentinel=null;}}catch(e){}}
async function sendAlarmPushNotification(title,sub,opts={}){if(!('Notification'in window)||Notification.permission!=='granted')return false;const alId=opts.alarmId||uid();const tag='morndel-alarm-'+alId;const body=sub||'Tap to wake MORNDEL';const icon=generateMorndelIconPng(192)||undefined;try{if('serviceWorker'in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg&&typeof reg.showNotification==='function'){await reg.showNotification('⏰ '+title,{body,icon,badge:icon,tag,renotify:true,requireInteraction:true,vibrate:opts.vibrate!==false?[300,150,300,150,500]:undefined,actions:[{action:'snooze',title:`Snooze ${opts.snoozeMins||5}m`},{action:'dismiss',title:'Dismiss'}],data:{url:'./?wake_alarm='+encodeURIComponent(alId),alarmId:alId,snoozeMins:opts.snoozeMins||5}});return true;}}
const n=new Notification('⏰ '+title,{body,icon,tag,renotify:true,requireInteraction:true});n.onclick=()=>{try{window.focus();}catch(e){}n.close();navigateTo('calendar',{sub:'alarms'});};return true;}catch(e){return false;}}
async function syncAlarmPushSchedules(){
const nowMs=Date.now();
const armed=(state.alarms||[]).filter(a=>a&&a.enabled);
const schedCountdowns=getUpcomingScheduleCountdownPayloads(45);
const buildNativeItem=al=>{
const{h,m}=parseHHMM(al.time);
const ms=computeAlarmNextFireMs(al,nowMs);
return{
id:al.id,time:al.time,hour:h,minute:m,
days:Array.isArray(al.days)?al.days:[],
date:al.date||'',
label:al.label||'MORNDEL Alarm',
tone:al.tone||'sunrise',
volume:Number(al.volume??0.92),
ampBoost:Number(al.ampBoost??120),
snoozeMins:al.snoozeMins||5,
vibrate:al.vibrate!==false,
nextFireMs:ms,
triggerAtMs:ms
};
};
const nativeAlarms=armed.map(buildNativeItem).filter(x=>Number.isFinite(x.nextFireMs)&&x.nextFireMs>nowMs+500);
const nativeCountdowns=(schedCountdowns||[]).map(c=>Object.assign({},c,{triggerAtMs:c.nextFireMs})).filter(x=>Number.isFinite(x.nextFireMs)&&x.nextFireMs>nowMs+500);
const combinedNative=[...nativeAlarms,...nativeCountdowns];
_v28ClockSync.lastSyncMs=nowMs;
_v28ClockSync.syncedCount=combinedNative.length;
_v28ClockSync.tz=_v28GetDeviceTz();
if(isNativeAndroidApp()){
syncNativeAndroidAlarms(combinedNative);
syncNativeWakeRoutines();
_v28ClockSync.channel='android_clock';
}
if('serviceWorker'in navigator){
try{
const reg=await navigator.serviceWorker.getRegistration();
if(reg){
const target=reg.active||navigator.serviceWorker.controller;
if(target){target.postMessage({type:'SYNC_ALARMS',tz:_v28ClockSync.tz,syncedAt:nowMs,alarms:combinedNative});}
if('periodicSync'in reg&&typeof reg.periodicSync.register==='function'){
try{await reg.periodicSync.register('morndel-alarm-check',{minInterval:15*60*1000});}catch(_){}
}
if(typeof window.TimestampTrigger==='function'&&'Notification'in window&&Notification.permission==='granted'&&typeof reg.getNotifications==='function'){
const prev=await reg.getNotifications({includeTriggered:true});
prev.filter(n=>String(n.tag||'').startsWith('morndel-sched-')).forEach(n=>n.close());
const icon=generateMorndelIconPng(192)||undefined;
for(const al of combinedNative){
if(Number.isFinite(al.nextFireMs)&&al.nextFireMs>Date.now()+2000){
await reg.showNotification('⏰ '+(al.label||'MORNDEL Alarm'),{
body:`Device Clock Alarm (${al.time||''}) · Tap to open MORNDEL`,
icon,tag:'morndel-sched-'+al.id,requireInteraction:true,
showTrigger:new window.TimestampTrigger(al.nextFireMs),
data:{url:'./index.html?wake_alarm='+encodeURIComponent(al.id),alarmId:al.id,snoozeMins:al.snoozeMins||5}
});
}
}
if(!isNativeAndroidApp())_v28ClockSync.channel='browser_trigger';
}
}
}catch(e){}
}
const base=getRelayBaseUrl();
if(base&&!isAppOffline()){
try{await secureEgressFetch(`${base}/alarms`,{kind:'api',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({alarms:nativeAlarms}),timeoutMs:6000});}catch(e){}
}
}
async function enableAlarmPushWake(){tactileTick('tap');if(!('Notification'in window)){showToast('System notifications unavailable in this browser — in-app Wake Guard is active');return;}
try{const perm=Notification.permission==='granted'?'granted':await Notification.requestPermission();if(perm!=='granted'){state.alarmPrefs.pushEnabled=false;saveState();if(state.activeTab==='calendar')renderWorkspace();showToast('Notification permission denied — enable it in browser site settings for Push Wake');return;}
state.alarmPrefs.pushEnabled=true;state.alarmPrefs.wakeGuard=true;if(window.isSecureContext&&'serviceWorker'in navigator){try{await navigator.serviceWorker.register('./sw.js');}catch(e){}}
saveState();await syncAlarmWakeLock();await syncAlarmPushSchedules();if(state.activeTab==='calendar')renderWorkspace();showToast('🔔 Alarm notifications enabled!');}catch(e){showToast('Could not enable Push Wake right now');}}
let activeAlarmTone='';
function triggerAlarm(t,s,opts={}){stopAlarmRingLoop();alarmRinging=true;alarmRingStep=0;activeAlarmId=opts.alarmId||'';activeAlarmTone=opts.tone||'sunrise';activeAlarmSnoozeMins=Math.max(1,Number(opts.snoozeMins)||state.alarmPrefs?.defaultSnooze||5);const tone=opts.tone||'sunrise';const alVol=Math.max(0.08,Math.min(1.0,Number(opts.volume??0.9)));const alAmp=Math.max(50,Math.min(600,Number(opts.ampBoost??240)));const toneObj=getAllAlarmTones().find(x=>x.id===tone);const isHeavy=toneObj&&toneObj.cat==='heavy';const banner=document.getElementById('alarmBanner');document.getElementById('alarmTitle').textContent=t||'MORNDEL Alarm';document.getElementById('alarmSub').textContent=s||'Tap Dismiss or Snooze';const snBtn=document.getElementById('alarmSnoozeBtn');if(snBtn)snBtn.textContent=`Snooze ${activeAlarmSnoozeMins}m`;if(banner){banner.classList.add('open','ringing');}
syncAlarmWakeLock(true);if(isNativeAndroidApp()&&!opts.fromNativeWake)runNativeWakeRoutineNow('alarm_ring');updateLiveAlarmPill();if(tone==='radio'&&!isAppOffline()){setMasterVol(Math.max(_readAudioMasterVol(),alVol));if(alAmp>100)setAmpBoostPct(Math.min(400,Math.max(Number(state.audio.ampBoostPct)||100,alAmp)));playRadioStation(opts.stationId||state.audio.activeStationId);}else{const useGrad=!!state.alarmPrefs?.gradualVolume&&!isHeavy;const startScale=useGrad?0.35:1.0;playAlarmToneBurst(tone==='radio'?'sunrise':tone,startScale,{volume:alVol,ampBoost:alAmp});if(opts.vibrate!==false&&navigator.vibrate){try{navigator.vibrate(isHeavy?[500,120,500,120,650]:[320,160,320,160,480]);}catch(e){}}
alarmRingTimer=setInterval(()=>{if(!alarmRinging)return;alarmRingStep++;const scale=useGrad?Math.min(1.0,0.35+alarmRingStep*0.16):1.0;playAlarmToneBurst(tone==='radio'?'sunrise':tone,scale,{volume:alVol,ampBoost:alAmp});if(opts.vibrate!==false&&navigator.vibrate){try{navigator.vibrate(isHeavy?[480,120,480]:[320,160,320]);}catch(e){}}
if(alarmRingStep>=24)dismissAlarm();},isHeavy?2050:2400);}
if(!opts.skipPush&&(opts.pushWake!==false)){sendAlarmPushNotification(t||'MORNDEL Alarm',s||'',opts);}}
function dismissAlarm(){const wasRinging=alarmRinging;stopAlarmRingLoop();activeAlarmId='';const banner=document.getElementById('alarmBanner');if(banner)banner.classList.remove('open','ringing');syncAlarmWakeLock(false);const wr=ensureWakeRoutinesState();if(wasRinging&&isNativeAndroidApp()&&wr.restoreOnDismiss)restoreNativeWakeAudioAndDnd();updateLiveAlarmPill();if(state.activeTab==='calendar')renderWorkspace();}
function snoozeAlarm(m){const mins=Math.max(1,Number(m)||5);const title=(document.getElementById('alarmTitle')?.textContent||'Alarm').replace(/\s*\(Snoozed\)$/,'');const d=new Date(getAuthoritativeNowMs()+mins*60000);const hhmm=`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;const srcAl=(state.alarms||[]).find(a=>a.id===activeAlarmId);if(typeof recordBehavioralSignal==='function')recordBehavioralSignal('snooze');state.alarms.unshift({id:uid(),time:hhmm,label:`${title} (Snoozed)`,days:[],enabled:true,tone:srcAl?.tone||'sunrise',stationId:srcAl?.stationId||state.audio.activeStationId,snoozeMins:mins,volume:srcAl?.volume??0.9,ampBoost:srcAl?.ampBoost??120,vibrate:srcAl?srcAl.vibrate:true,pushWake:true,keepAwake:true,lastFiredKey:''});saveState();dismissAlarm();syncAlarmWakeLock();syncAlarmPushSchedules();if(state.activeTab==='calendar')renderWorkspace();showToast(`😴 Snoozed until ${hhmm} (Push / Wake armed)`);}
function toggleAlarmFormDay(d){const i=_alarmFormDays.indexOf(d);if(i>=0)_alarmFormDays.splice(i,1);else _alarmFormDays.push(d);renderWorkspace();}
function setAlarmFormDaysPreset(preset){if(preset==='everyday')_alarmFormDays=[0,1,2,3,4,5,6];else if(preset==='weekdays')_alarmFormDays=[1,2,3,4,5];else if(preset==='weekends')_alarmFormDays=[0,6];else _alarmFormDays=[];renderWorkspace();}
function setAlarmToneCatFilter(cat){_alarmToneCatFilter=cat||'all';tactileTick('tap');renderWorkspace();}
function updateAlarmVolume(id,val){const al=(state.alarms||[]).find(x=>x.id===id);if(!al)return;al.volume=Math.max(0.1,Math.min(1.0,Number(val)||0.9));saveState(false);const lbl=document.getElementById('alVolLbl_'+id);if(lbl)lbl.textContent=Math.round(al.volume*100)+'%';}
function updateAlarmAmp(id,val){const al=(state.alarms||[]).find(x=>x.id===id);if(!al)return;al.ampBoost=Math.max(50,Math.min(600,Number(val)||240));saveState(false);const lbl=document.getElementById('alAmpLbl_'+id);if(lbl)lbl.textContent=al.ampBoost+'%';}
function previewSelectedAlarmTone(){const tone=document.getElementById('alToneSel')?.value||'sunrise';const vol=Math.max(0.1,Math.min(1.0,Number(document.getElementById('alVolInp')?.value||_alarmFormVol||0.9)));const amp=Math.max(50,Math.min(600,Number(document.getElementById('alAmpInp')?.value||_alarmFormAmp||240)));tactileTick('tap');if(tone==='radio'){playRadioStation(document.getElementById('alStationSel')?.value||state.audio.activeStationId);return;}playAlarmToneBurst(tone,1.0,{volume:vol,ampBoost:amp});const tm=getAllAlarmTones().find(x=>x.id===tone);showToast(`🔊 Previewing ${tm?tm.name:tone} (${Math.round(vol*100)}% · Amp ${amp}%)`);}
function saveAlarmFromForm(){const timeVal=String(document.getElementById('alTimeInp')?.value||'').trim();if(!timeVal){showToast('Choose an alarm time first');return;}const{h,m}=parseHHMM(timeVal);const cleanTime=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;const dateRaw=String(document.getElementById('alDateInp')?.value||'').trim();const dateIso=clampIsoToPresentOrFuture(dateRaw,false);const label=scrubUserText(document.getElementById('alLabelInp')?.value||'').trim()||'MORNDEL Alarm';const tone=document.getElementById('alToneSel')?.value||'sunrise';const stationId=document.getElementById('alStationSel')?.value||state.audio.activeStationId;const snoozeMins=Math.max(1,Math.min(30,Number(document.getElementById('alSnoozeSel')?.value||5)));const volume=Math.max(0.1,Math.min(1.0,Number(document.getElementById('alVolInp')?.value||_alarmFormVol||0.9)));const ampBoost=Math.max(50,Math.min(600,Number(document.getElementById('alAmpInp')?.value||_alarmFormAmp||240)));const pushWake=!!document.getElementById('alPushChk')?.checked;const vibrate=!!document.getElementById('alVibChk')?.checked;const keepAwake=!!document.getElementById('alWakeChk')?.checked;let savedAl=null;const effDays=dateIso?[]:_alarmFormDays.slice();if(_editingAlarmId){const al=state.alarms.find(x=>x.id===_editingAlarmId);if(al){Object.assign(al,{time:cleanTime,date:dateIso,label,days:effDays,tone,stationId,snoozeMins,volume,ampBoost,pushWake,vibrate,keepAwake,enabled:true,lastFiredKey:''});savedAl=al;}
_editingAlarmId='';}else{savedAl={id:uid(),time:cleanTime,date:dateIso,label,days:effDays,enabled:true,tone,stationId,snoozeMins,volume,ampBoost,vibrate,pushWake,keepAwake,lastFiredKey:''};state.alarms.unshift(savedAl);}if(savedAl&&typeof syncAlarmToNeuralRoot==='function')syncAlarmToNeuralRoot(savedAl);
state.alarms.sort((a,b)=>a.time.localeCompare(b.time));tactileTick('done');saveState();syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();renderWorkspace();if(pushWake&&'Notification'in window&&Notification.permission==='default'){enableAlarmPushWake();}
showToast(`⏰ Alarm armed for ${cleanTime} (${formatAlarmRepeat(_alarmFormDays)} · Vol ${Math.round(volume*100)}% · Amp ${ampBoost}%)`);}
function editAlarmItem(id){const al=(state.alarms||[]).find(x=>x.id===id);if(!al)return;_editingAlarmId=al.id;_alarmFormDays=Array.isArray(al.days)?al.days.slice():[];_alarmFormVol=Number(al.volume??0.9);_alarmFormAmp=Number(al.ampBoost??120);_alarmToneCatFilter='all';renderWorkspace();setTimeout(()=>document.getElementById('alTimeInp')?.focus(),30);}
function toggleAlarmEnabled(id){const al=(state.alarms||[]).find(x=>x.id===id);if(!al)return;al.enabled=!al.enabled;if(al.enabled)al.lastFiredKey='';if(typeof syncAlarmToNeuralRoot==='function')syncAlarmToNeuralRoot(al);tactileTick(al.enabled?'done':'tap');saveState();syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();pulseNeuralRootNetwork('alarm');renderWorkspace();showToast(al.enabled?`⏰ Armed ${al.time} · ${formatAlarmCountdown(computeAlarmNextFireMs(al))}`:`Alarm ${al.time} paused`);}
function deleteAlarmItem(id){const i=(state.alarms||[]).findIndex(x=>x.id===id);if(i<0)return;const rem=state.alarms.splice(i,1)[0];if(_editingAlarmId===id)_editingAlarmId='';if(typeof unlinkAlarmFromNeuralRoot==='function')unlinkAlarmFromNeuralRoot(rem);saveState();syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();pulseNeuralRootNetwork('alarm');renderWorkspace();showToast(`Deleted alarm "${rem.label}" (${rem.time})`,()=>{state.alarms.splice(i,0,rem);if(typeof syncAlarmToNeuralRoot==='function')syncAlarmToNeuralRoot(rem);saveState();syncAlarmWakeLock();syncAlarmPushSchedules();updateLiveAlarmPill();pulseNeuralRootNetwork('alarm');renderWorkspace();});}
function testAlarmNow(id){const al=id?(state.alarms||[]).find(x=>x.id===id):null;const tone=al?al.tone:(document.getElementById('alToneSel')?.value||'sunrise');const volume=al?Number(al.volume??0.9):Number(document.getElementById('alVolInp')?.value||_alarmFormVol||0.9);const ampBoost=al?Number(al.ampBoost??120):Number(document.getElementById('alAmpInp')?.value||_alarmFormAmp||120);triggerAlarm(al?al.label:'Test Alarm',al?`${al.time} · Vol ${Math.round(volume*100)}% · Amp ${ampBoost}%`:`Testing Ring · Vol ${Math.round(volume*100)}% · Amp ${ampBoost}%`,{alarmId:al?al.id:'test_alarm',tone,stationId:al?al.stationId:state.audio.activeStationId,snoozeMins:al?al.snoozeMins:5,volume,ampBoost,vibrate:al?al.vibrate:true,pushWake:true});}
function checkAlarmsTick(now){const nowMs=now.getTime();const iso=todayISO();const curDay=now.getDay();const curMinOfDay=now.getHours()*60+now.getMinutes();for(const al of(state.alarms||[])){if(!al.enabled)continue;if(al.date&&/^\d{4}-\d{2}-\d{2}$/.test(al.date)&&al.date<iso)continue;const{h,m}=parseHHMM(al.time);const targetMin=h*60+m;const days=Array.isArray(al.days)?al.days:[];const dayMatches=al.date?(al.date===iso):(!days.length||days.includes(curDay));const fireKey=`${iso} ${al.time}`;if(dayMatches&&curMinOfDay>=targetMin&&curMinOfDay<=targetMin+5&&al.lastFiredKey!==fireKey){al.lastFiredKey=fireKey;if(!days.length)al.enabled=false;saveState();syncAlarmPushSchedules();const toneMeta=getAllAlarmTones().find(x=>x.id===al.tone)||ALARM_TONES[0];triggerAlarm(al.label||'MORNDEL Alarm',`Alarm · ${al.time} · ${toneMeta.name}`,{alarmId:al.id,tone:al.tone,stationId:al.stationId,snoozeMins:al.snoozeMins||5,volume:al.volume??0.9,ampBoost:al.ampBoost??120,vibrate:al.vibrate,pushWake:al.pushWake});if(state.activeTab==='calendar')renderWorkspace();}}
const wr=ensureWakeRoutinesState();
if(wr.bedtimeEnabled){const bt=parseHHMM(wr.bedtimeTime||'22:30'),bMin=bt.h*60+bt.m,bKey=`${iso} ${wr.bedtimeTime}`;const bOk=!wr.bedtimeDays.length||wr.bedtimeDays.includes(curDay);if(bOk&&curMinOfDay===bMin&&wr.bedtimeLastFiredKey!==bKey){wr.bedtimeLastFiredKey=bKey;executeBedtimeRoutine(false);}}
if(wr.wakeEnabled){const wt=parseHHMM(wr.wakeTime||'07:00'),wMin=wt.h*60+wt.m,wKey=`${iso} ${wr.wakeTime}`;const wOk=!wr.wakeDays.length||wr.wakeDays.includes(curDay);if(wOk&&curMinOfDay===wMin&&wr.wakeLastFiredKey!==wKey){wr.wakeLastFiredKey=wKey;executeMorningWakeRoutine(false);}}
updateLiveAlarmPill();}
function handleBootAlarmWakeParam(){try{const params=new URLSearchParams(window.location.search||'');const wakeId=params.get('wake_alarm');if(!wakeId)return;state.activeTab='calendar';state.calendar.sub='alarms';const al=(state.alarms||[]).find(a=>a.id===wakeId);if(al){triggerAlarm(al.label||'MORNDEL Alarm',`App Woken via Push · ${al.time}`,{alarmId:al.id,tone:al.tone,stationId:al.stationId,snoozeMins:al.snoozeMins||5,vibrate:al.vibrate,skipPush:true});}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncAlarmWakeLock();tickClock();if(radioPlaying&&!isAppOffline()){const curSt=getActiveStation();if(curSt)fetchLiveStationNowPlaying(curSt,_rxStats.lastUrl||curSt.url||'').catch(()=>{});}}});function getGamesProg(){
  if(!state.gamesProg||typeof state.gamesProg!=='object'){
    state.gamesProg={pongDiff:'easy',pongWins:{easy:0,medium:0,hard:0,pro:0},pongBestRally:0,best2048:0,bestTile2048:0,lightsLevel:1,lightsCleared:0,lightsStars:0,echoBest:0,echoSpeed:'classic',sudDiff:'balanced',sudSolved:0};
  }
  const p=state.gamesProg;
  if(!p.pongWins||typeof p.pongWins!=='object')p.pongWins={easy:0,medium:0,hard:0,pro:0};
  if(!['easy','medium','hard','pro'].includes(p.pongDiff))p.pongDiff='easy';
  if(!['chill','classic','turbo'].includes(p.echoSpeed))p.echoSpeed='classic';
  if(!['gentle','balanced','master'].includes(p.sudDiff))p.sudDiff='balanced';
  if(!Number.isFinite(p.lightsLevel)||p.lightsLevel<1)p.lightsLevel=1;
  return p;
}
function _refreshGamesView(){
  if(typeof _wsLastHtml!=='undefined')_wsLastHtml='';
  if(typeof _gamesFsOpen!=='undefined'&&_gamesFsOpen&&typeof renderGamesFullScreenOverlay==='function'){
    renderGamesFullScreenOverlay();
  }else if(typeof _mdOpenModSheets!=='undefined'&&_mdOpenModSheets.has('games')&&typeof renderMultilayerSheet==='function'){
    renderMultilayerSheet('games');
  }else if(state.activeTab==='games'){
    renderWorkspace();
  }
  if(typeof requestMainFrameWake==='function')requestMainFrameWake();
}

/* ==================== 2048 (Natural Game Feel, Undo, Best, Win/Loss) ==================== */
let g2048=[2,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0],g2048Score=0,g2048Moves=0,g2048Prev=null,g2048LastSpawn=-1,g2048Merged=[],g2048Won=false,g2048Over=false;
function _hasMoves2048(){
  for(let i=0;i<16;i++){
    if(g2048[i]===0)return true;
    const r=Math.floor(i/4),c=i%4;
    if(c<3&&g2048[i]===g2048[i+1])return true;
    if(r<3&&g2048[i]===g2048[i+4])return true;
  }
  return false;
}
function reset2048(){
  g2048=Array(16).fill(0);g2048Score=0;g2048Moves=0;g2048Prev=null;g2048LastSpawn=-1;g2048Merged=[];g2048Won=false;g2048Over=false;
  if(isCompetitiveMode()){const gc=getCompState();gc.runScores['2048']=0;gc.runMoves['2048']=0;}
  spawn2048();spawn2048();
  _refreshGamesView();
}
function undo2048(){
  if(!g2048Prev){showToast('Nothing to undo yet');return;}
  g2048=g2048Prev.board.slice();g2048Score=g2048Prev.score;g2048Moves=g2048Prev.moves;
  g2048Prev=null;g2048LastSpawn=-1;g2048Merged=[];g2048Over=false;
  tactileTick('tap');playSynthNote(2,0.1,{source:'game'});
  _refreshGamesView();
}
function spawn2048(){
  const e=g2048.map((v,i)=>v===0?i:-1).filter(i=>i>=0);
  if(e.length){
    const pick=e[Math.floor(Math.random()*e.length)];
    g2048[pick]=Math.random()<0.9?2:4;
    g2048LastSpawn=pick;
  }
}
function slideRow(row){
  let a=row.filter(v=>v);
  const mergedPos=[];
  let merges=0;
  for(let i=0;i<a.length-1;i++){
    if(a[i]===a[i+1]){
      a[i]*=2;g2048Score+=a[i];merges++;
      awardCompetitivePoints('2048',a[i],'Merge '+a[i]);
      a[i+1]=0;mergedPos.push(i);
      playSynthNote(Math.min(7,Math.log2(a[i])),0.16,{source:'game'});
    }
  }
  const out=[];const mOut=[];
  for(let i=0;i<a.length;i++){
    if(a[i]){if(mergedPos.includes(i))mOut.push(out.length);out.push(a[i]);}
  }
  while(out.length<4)out.push(0);
  return {out,mOut,merges};
}
function move2048(dir){
  if(g2048Over)return;
  const prevSnap={board:g2048.slice(),score:g2048Score,moves:g2048Moves};
  const b=g2048.join(',');
  const mergedIdxs=[];let totalMerges=0;
  for(let i=0;i<4;i++){
    let line=[];
    for(let j=0;j<4;j++){const idx=dir==='left'?i*4+j:dir==='right'?i*4+(3-j):dir==='up'?j*4+i:(3-j)*4+i;line.push(g2048[idx]);}
    const {out,mOut,merges}=slideRow(line);
    totalMerges+=merges;
    for(let j=0;j<4;j++){
      const idx=dir==='left'?i*4+j:dir==='right'?i*4+(3-j):dir==='up'?j*4+i:(3-j)*4+i;
      g2048[idx]=out[j];
      if(mOut.includes(j))mergedIdxs.push(idx);
    }
  }
  if(g2048.join(',')!==b){
    g2048Prev=prevSnap;g2048Moves++;g2048Merged=mergedIdxs;
    tactileTick(totalMerges>=2?'milestone':'tap');
    spawn2048();
    const gp=getGamesProg();
    const hi=Math.max(...g2048);
    if(g2048Score>(gp.best2048||0))gp.best2048=g2048Score;
    if(hi>(gp.bestTile2048||0))gp.bestTile2048=hi;
    if(!g2048Won&&hi>=2048){g2048Won=true;playChime();showToast('🏆 2048 Reached! Keep playing for a mega score!');}
    else if(totalMerges>=3){showToast(`⚡ ${totalMerges}× Combo Merge!`);}
    g2048Over=!_hasMoves2048();
    if(g2048Over){showToast(`Board full at ${g2048Score} pts — Undo or start fresh!`);}
    saveState(false);
    _refreshGamesView();
  }
}

/* ==================== LIGHTS OUT (Progressive Levels, Exact Par, Smart Hint) ==================== */
let gLights=Array(25).fill(false),gLightsMoves=0,gLightsPar=4,gLightsSol=new Set(),gLightsHint=-1,gLightsClearedNow=false;
function toggleLightRaw(i){
  const r=Math.floor(i/5),c=i%5;
  [[0,0],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc])=>{
    const nr=r+dr,nc=c+dc;
    if(nr>=0&&nr<5&&nc>=0&&nc<5)gLights[nr*5+nc]=!gLights[nr*5+nc];
  });
}
function resetLights(levelOverride){
  const gp=getGamesProg();
  if(typeof levelOverride==='number'&&levelOverride>=1)gp.lightsLevel=levelOverride;
  const lvl=gp.lightsLevel||1;
  gLights=Array(25).fill(false);gLightsMoves=0;gLightsHint=-1;gLightsClearedNow=false;gLightsSol=new Set();
  const baseFlips=Math.min(11,3+Math.floor((lvl-1)*0.85));
  const flips=isCompetitiveMode()?Math.min(12,baseFlips+(getCompState().tier||1)):baseFlips;
  if(isCompetitiveMode()){const gc=getCompState();gc.runScores.lights=0;gc.runMoves.lights=0;}
  const pool=Array.from({length:25},(_,i)=>i);
  for(let k=pool.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[pool[k],pool[j]]=[pool[j],pool[k]];}
  for(let k=0;k<flips;k++){const idx=pool[k];toggleLightRaw(idx);gLightsSol.add(idx);}
  if(gLights.every(v=>!v)){toggleLightRaw(12);gLightsSol.add(12);}
  gLightsPar=Math.max(1,gLightsSol.size);
  _refreshGamesView();
}
function nextLightsLevel(){
  const gp=getGamesProg();
  gp.lightsLevel=(gp.lightsLevel||1)+1;
  saveState(false);
  resetLights(gp.lightsLevel);
}
function hintLights(){
  if(gLights.every(v=>!v)||!gLightsSol.size){showToast('All lights are already off!');return;}
  const arr=Array.from(gLightsSol);
  gLightsHint=arr[0];
  tactileTick('tap');playSynthNote(5,0.12,{source:'game'});
  _refreshGamesView();
}
function tapLight(i){
  if(gLightsClearedNow)return;
  tactileTick('tap');
  toggleLightRaw(i);
  if(gLightsSol.has(i))gLightsSol.delete(i);else gLightsSol.add(i);
  gLightsMoves++;gLightsHint=-1;
  if(isCompetitiveMode()){
    const litCount=gLights.filter(Boolean).length;
    awardCompetitivePoints('lights',litCount===0?160:25,litCount===0?'Grid Clear':'Pulse Shift');
  }
  playSynthNote(i%8,0.18,{source:'game'});
  if(gLights.every(v=>!v)){
    gLightsClearedNow=true;
    const gp=getGamesProg();
    const stars=gLightsMoves<=gLightsPar?3:(gLightsMoves<=gLightsPar+3?2:1);
    gp.lightsCleared=(gp.lightsCleared||0)+1;
    gp.lightsStars=(gp.lightsStars||0)+stars;
    saveState(false);
    playChime();
    showToast(`✨ Level ${gp.lightsLevel} cleared in ${gLightsMoves} moves (${'★'.repeat(stars)}${'☆'.repeat(3-stars)})!`);
  }
  _refreshGamesView();
}

/* ==================== ECHO MEMORY (3 Hearts, Adaptive Tempo, Phase Feedback) ==================== */
let memSeq=[],memInp=[],memPlaying=false,memRound=0,memLives=3,memPhase='idle',memTimers=[],memWrongPad=-1;
const ECHO_SPEEDS={
  chill:{id:'chill',label:'🌿 Chill',baseMs:620,minMs:420,flashMs:390},
  classic:{id:'classic',label:'🎵 Classic',baseMs:490,minMs:290,flashMs:300},
  turbo:{id:'turbo',label:'⚡ Turbo',baseMs:370,minMs:210,flashMs:220}
};
function _clearMemTimers(){memTimers.forEach(t=>clearTimeout(t));memTimers=[];}
function setEchoSpeed(sp){
  if(!ECHO_SPEEDS[sp])return;
  getGamesProg().echoSpeed=sp;
  saveState(false);tactileTick('tap');
  _refreshGamesView();
}
function startMemoryGame(){
  _clearMemTimers();
  memPlaying=false;
  for(let idx=0;idx<9;idx++){const pe=document.getElementById('mpad_'+idx);if(pe){pe.classList.remove('flash','is-wrong');}}
  memSeq=[Math.floor(Math.random()*9)];memInp=[];memRound=1;memLives=3;memWrongPad=-1;memPhase='watch';
  _refreshGamesView();
  const t0=setTimeout(()=>playMemSeq(),110);
  memTimers.push(t0);
}
function playMemSeq(){
  _clearMemTimers();
  const cfg=ECHO_SPEEDS[getGamesProg().echoSpeed]||ECHO_SPEEDS.classic;
  const stepMs=Math.max(cfg.minMs,cfg.baseMs-(memRound-1)*18);
  memPlaying=true;memInp=[];memPhase='watch';
  const phEl=document.getElementById('echoPhaseLbl');
  if(phEl)phEl.textContent='👀 Watch the pattern...';
  memSeq.forEach((cell,s)=>{
    const t=setTimeout(()=>{
      const el=document.getElementById('mpad_'+cell);
      if(el){el.classList.add('flash');const t2=setTimeout(()=>el.classList.remove('flash'),cfg.flashMs);memTimers.push(t2);}
      playSynthNote(cell%8,0.22,{source:'game'});
      if(s===memSeq.length-1){
        const t3=setTimeout(()=>{
          memPlaying=false;memPhase='play';
          const p2=document.getElementById('echoPhaseLbl');
          if(p2)p2.textContent=`👆 Your turn (0/${memSeq.length})`;
        },cfg.flashMs+60);
        memTimers.push(t3);
      }
    },stepMs*(s+1));
    memTimers.push(t);
  });
}
function tapMemCell(i){
  if(memPlaying||!memSeq.length||memPhase==='over')return;
  tactileTick('tap');
  const el=document.getElementById('mpad_'+i);
  memInp.push(i);
  const k=memInp.length-1;
  if(memInp[k]!==memSeq[k]){
    memLives=Math.max(0,memLives-1);memWrongPad=i;
    if(el){el.classList.add('is-wrong');setTimeout(()=>el.classList.remove('is-wrong'),320);}
    playSynthNote(0,0.28,{source:'game'});
    breakCompetitiveStreak('memory','Echo Miss');
    if(memLives<=0){
      memPhase='over';
      showToast(`Echo Run ended at Round ${memRound} — Best: ${getGamesProg().echoBest||memRound}`);
      _refreshGamesView();
      return;
    }
    showToast(`Slip! ${memLives} ${memLives===1?'heart':'hearts'} left — watch again`);
    _refreshGamesView();
    const t=setTimeout(()=>{memWrongPad=-1;playMemSeq();},720);
    memTimers.push(t);
    return;
  }
  if(el){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),190);}
  playSynthNote(i%8,0.22,{source:'game'});
  const phEl=document.getElementById('echoPhaseLbl');
  if(phEl)phEl.textContent=`👆 Your turn (${memInp.length}/${memSeq.length})`;
  if(memInp.length===memSeq.length){
    const gp=getGamesProg();
    if(memRound>(gp.echoBest||0))gp.echoBest=memRound;
    awardCompetitivePoints('memory',45*memRound,'Round '+memRound);
    memRound++;
    if(memRound%4===1&&memLives<3){memLives++;showToast(`💖 Round ${memRound-1} clean! +1 Heart restored`);}
    else{showToast(`🎵 Round ${memRound-1} cleared!`);}
    memSeq.push(Math.floor(Math.random()*9));
    saveState(false);
    _refreshGamesView();
    const t=setTimeout(playMemSeq,680);
    memTimers.push(t);
  }
}

/* ==================== ZEN SUDOKU (Dynamic Generator, 3 Tiers, Conflict Check, Hint) ==================== */
let SUD_SOL=[1,2,3,4,3,4,1,2,2,1,4,3,4,3,2,1];
let sudFixed=[0,3,5,6,9,10,12,15],sudGrid=SUD_SOL.map((v,i)=>sudFixed.includes(i)?v:0),sudHintIdx=-1,sudSolvedNow=false;
const SUD_DIFFS={
  gentle:{id:'gentle',label:'🌿 Gentle',clues:8},
  balanced:{id:'balanced',label:'⚖️ Balanced',clues:6},
  master:{id:'master',label:'🔥 Master',clues:5}
};
function _genSudoku4x4(diffId){
  const base=[[1,2,3,4],[3,4,1,2],[2,1,4,3],[4,3,2,1]];
  const syms=[1,2,3,4];
  for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[syms[i],syms[j]]=[syms[j],syms[i]];}
  let g=base.map(row=>row.map(v=>syms[v-1]));
  if(Math.random()<0.5)[g[0],g[1]]=[g[1],g[0]];
  if(Math.random()<0.5)[g[2],g[3]]=[g[3],g[2]];
  if(Math.random()<0.5){const t=g.slice(0,2);g=[g[2],g[3],t[0],t[1]];}
  if(Math.random()<0.5)g=g.map(r=>[r[1],r[0],r[2],r[3]]);
  if(Math.random()<0.5)g=g.map(r=>[r[0],r[1],r[3],r[2]]);
  if(Math.random()<0.5)g=g.map(r=>[r[2],r[3],r[0],r[1]]);
  if(Math.random()<0.5)g=[0,1,2,3].map(c=>[0,1,2,3].map(r=>g[r][c]));
  const sol=g.flat();
  const clueCount=(SUD_DIFFS[diffId]||SUD_DIFFS.balanced).clues;
  const idxs=Array.from({length:16},(_,i)=>i);
  for(let i=15;i>0;i--){const j=Math.floor(Math.random()*(i+1));[idxs[i],idxs[j]]=[idxs[j],idxs[i]];}
  const fixed=idxs.slice(0,clueCount).sort((a,b)=>a-b);
  return {sol,fixed};
}
function _sudConflicts(grid){
  const bad=new Set();
  for(let i=0;i<16;i++){
    const v=grid[i];if(!v)continue;
    const r=Math.floor(i/4),c=i%4,br=Math.floor(r/2)*2,bc=Math.floor(c/2)*2;
    for(let k=0;k<4;k++){
      const ri=r*4+k;if(ri!==i&&grid[ri]===v){bad.add(i);bad.add(ri);}
      const ci=k*4+c;if(ci!==i&&grid[ci]===v){bad.add(i);bad.add(ci);}
      const bi=(br+Math.floor(k/2))*4+(bc+(k%2));if(bi!==i&&grid[bi]===v){bad.add(i);bad.add(bi);}
    }
  }
  return bad;
}
function setSudDiff(diffId){
  if(!SUD_DIFFS[diffId])return;
  getGamesProg().sudDiff=diffId;
  saveState(false);tactileTick('tap');
  resetSud();
}
function hintSudoku(){
  const open=sudGrid.map((v,i)=>!sudFixed.includes(i)&&v!==SUD_SOL[i]?i:-1).filter(i=>i>=0);
  if(!open.length){showToast('Grid is already complete!');return;}
  const pick=open[Math.floor(Math.random()*open.length)];
  sudGrid[pick]=SUD_SOL[pick];sudHintIdx=pick;
  tactileTick('tap');playSynthNote(6,0.16,{source:'game'});
  _checkSudWin();
  _refreshGamesView();
}
function _checkSudWin(){
  if(sudGrid.every(v=>v>=1&&v<=4)&&_sudConflicts(sudGrid).size===0){
    sudSolvedNow=true;
    const gp=getGamesProg();
    gp.sudSolved=(gp.sudSolved||0)+1;
    if(isCompetitiveMode())awardCompetitivePoints('sudoku',220,'Grid Solved');
    saveState(false);playChime();
    showToast(`🏆 Zen Sudoku #${gp.sudSolved} solved!`);
  }
}
function tapSudCell(i){
  if(sudFixed.includes(i)||sudSolvedNow)return;
  tactileTick('tap');
  sudGrid[i]=(sudGrid[i]+1)%5;sudHintIdx=-1;
  if(isCompetitiveMode()){
    const matched=sudGrid.filter((v,idx)=>v===SUD_SOL[idx]).length;
    awardCompetitivePoints('sudoku',matched*12,'Cell Sync');
  }
  playSynthNote(sudGrid[i]+2,0.16,{source:'game'});
  _checkSudWin();
  _refreshGamesView();
}
function resetSud(){
  const diff=getGamesProg().sudDiff||'balanced';
  const gen=_genSudoku4x4(diff);
  SUD_SOL=gen.sol;sudFixed=gen.fixed;sudGrid=SUD_SOL.map((v,i)=>sudFixed.includes(i)?v:0);
  sudHintIdx=-1;sudSolvedNow=false;
  _refreshGamesView();
}

/* ==================== PONG PRO ENGINE (Swept Physics, Human-Like Scaled Mistakes, Spin & Multi-Surface Support) ==================== */
const PONG_W=560,PONG_H=270,PONG_BALL_R=7;
const PONG_ORDER=['easy','medium','hard','pro'];
const PONG_LEVELS={
  easy:  {id:'easy',  label:'Easy',  icon:'🟢',winScore:5,pH:70,aH:58,baseSpd:232,maxSpd:340,aiMaxSpd:214,reactDelay:0.205,aimJitter:14, spinAware:0.18,mistakeChance:0.34,maxMistakes:6,aiAimBias:0.20,desc:'First to 5 · Forgiving pace · AI slips frequently'},
  medium:{id:'medium',label:'Medium',icon:'🔵',winScore:7,pH:64,aH:60,baseSpd:266,maxSpd:410,aiMaxSpd:274,reactDelay:0.125,aimJitter:7,  spinAware:0.46,mistakeChance:0.19,maxMistakes:3,aiAimBias:0.48,desc:'First to 7 · Club rallies · Occasional AI misreads'},
  hard:  {id:'hard',  label:'Hard',  icon:'🟠',winScore:7,pH:60,aH:60,baseSpd:300,maxSpd:462,aiMaxSpd:324,reactDelay:0.072,aimJitter:3,  spinAware:0.72,mistakeChance:0.11,maxMistakes:2,aiAimBias:0.72,desc:'First to 7 · Fast rallies · Rare AI slips under pressure'},
  pro:   {id:'pro',   label:'Pro',   icon:'🔴',winScore:7,pH:58,aH:60,baseSpd:332,maxSpd:515,aiMaxSpd:368,reactDelay:0.036,aimJitter:1.5,spinAware:0.86,mistakeChance:0.10,maxMistakes:1,aiAimBias:0.90,desc:'First to 7 · Predictive AI · Max 1 random mistake per match'}
};
let pongState={
  diff:'easy',py:100,pyPrev:100,pyVel:0,ay:105,ayVel:0,
  bx:280,by:135,vx:232,vy:95,spin:0,
  ps:0,as:0,rally:0,bestRally:0,spinHits:0,edgeAces:0,slipsExploited:0,
  status:'serve',serveTimer:0.85,serveDir:1,winner:'',
  aiTargetY:105,aiReactTimer:0,aiMistakesUsed:0,aiMistakeType:'',aiMistakeOffset:0,aiShotPlanned:false,
  hitstop:0,shake:0,pRecoil:0,aRecoil:0,wallFlashTop:0,wallFlashBot:0,goalFlash:0,goalSide:'',
  fxText:'',fxTimer:0,fxColor:'#2dd4bf',
  trail:[],particles:[],keys:{u:false,d:false},ptrId:null
};
function getPongCfg(diffId){return PONG_LEVELS[diffId||pongState.diff||'easy']||PONG_LEVELS.easy;}
function getActivePongRoot(){
  if(typeof _gamesFsOpen!=='undefined'&&_gamesFsOpen){
    const fsHost=document.getElementById('gamesFsHost');
    if(fsHost&&fsHost.querySelector('.pong-canvas'))return fsHost;
  }
  if(typeof _mdOpenModSheets!=='undefined'&&_mdOpenModSheets.has('games')){
    const mlEl=_mdOpenModSheets.get('games');
    if(mlEl&&mlEl.querySelector('.pong-canvas'))return mlEl;
  }
  if(state.activeTab==='games'&&state.gamesPane==='puzzles'&&state.gamesSub==='pong'){
    const ws=document.getElementById('workspaceHost');
    if(ws&&ws.querySelector('.pong-canvas'))return ws;
  }
  return null;
}
function getActivePongCanvas(){
  const root=getActivePongRoot();
  return root?root.querySelector('.pong-canvas'):null;
}
function pausePongIfPlaying(){
  if(typeof pongState!=='object'||!pongState)return;
  if(pongState.keys){pongState.keys.u=false;pongState.keys.d=false;}
  pongState.ptrId=null;
  if(pongState.status==='playing'){
    pongState.status='paused';
    pongState.pyPrev=pongState.py;
    pongState.pyVel=0;
    syncPongHudDom();
  }
}
function pongPredictBallY(bx,by,vx,vy,spin,spinAware){
  if(vx<=5)return PONG_H*0.5;
  const dist=Math.max(0,(PONG_W-24)-bx);
  const t=Math.min(2.5,dist/Math.max(40,vx));
  const effVy=vy+(spin*(spinAware||0)*t*0.5);
  const minY=8,maxY=PONG_H-8,span=maxY-minY;
  let y=by+effVy*t-minY;
  const period=span*2;
  y=((y%period)+period)%period;
  if(y>span)y=period-y;
  return y+minY;
}
function pongPlanAiShot(ps,cfg){
  ps.aiShotPlanned=true;
  ps.aiMistakeType='';
  ps.aiMistakeOffset=0;
  const predY=pongPredictBallY(ps.bx,ps.by,ps.vx,ps.vy,ps.spin,cfg.spinAware);
  const playerCenter=ps.py+cfg.pH*0.5;
  const aimUp=playerCenter>PONG_H*0.5;
  const tacticalOffset=(aimUp?-1:1)*(cfg.aH*0.24)*cfg.aiAimBias*(0.5+Math.random()*0.5);
  const jitter=(Math.random()*2-1)*cfg.aimJitter;
  ps.aiTargetY=Math.max(0,Math.min(PONG_H-cfg.aH,predY-cfg.aH*0.5+tacticalOffset+jitter));
  ps.aiReactTimer=cfg.reactDelay*(0.78+Math.random()*0.44);
  const canMistake=ps.aiMistakesUsed<cfg.maxMistakes;
  const proPressureOk=(cfg.id!=='pro')||(ps.rally>=2||Math.abs(ps.spin)>=85||Math.abs(ps.vy)>=160||(ps.ps+ps.as>=4));
  const shotPressure=Math.min(0.15,(ps.rally*0.018)+(Math.abs(ps.spin)/1350)+(Math.abs(ps.vy)>168?0.045:0));
  if(canMistake&&proPressureOk&&Math.random()<(cfg.mistakeChance+shotPressure)){
    ps.aiMistakesUsed++;
    const roll=Math.random();
    if(roll<0.36){
      ps.aiMistakeType='hesitate';
      ps.aiReactTimer+=(cfg.id==='pro'?0.23:(cfg.id==='hard'?0.26:0.32));
      ps.aiMistakeOffset=(predY>PONG_H*0.5?-1:1)*(cfg.id==='pro'?44:54);
    }else if(roll<0.72){
      ps.aiMistakeType='misread';
      const dir=predY>PONG_H*0.5?-1:1;
      ps.aiMistakeOffset=dir*(56+Math.random()*22);
    }else{
      ps.aiMistakeType='overshoot';
      let dir=ps.vy>=0?1:-1;
      const mag=52+Math.random()*20;
      const clampedTest=Math.max(0,Math.min(PONG_H-cfg.aH,ps.aiTargetY+dir*mag));
      if(Math.abs((clampedTest+cfg.aH*0.5)-predY)<cfg.aH*0.48)dir=-dir;
      ps.aiMistakeOffset=dir*mag;
    }
    syncPongHudDom();
  }
}
function pongSpawnSparks(ps,x,y,col,count=10,dirX=0){
  if(document.body.classList.contains('stillness-mode'))return;
  for(let i=0;i<count;i++){
    const ang=(Math.random()*Math.PI*2);
    const spd=55+Math.random()*175;
    ps.particles.push({x,y,vx:Math.cos(ang)*spd+dirX*65,vy:Math.sin(ang)*spd,life:0.28+Math.random()*0.26,maxLife:0.54,col,r:1.8+Math.random()*2.3});
  }
  if(ps.particles.length>80)ps.particles.splice(0,ps.particles.length-80);
}
function pongQueueServe(dir=1){
  const ps=pongState,cfg=getPongCfg();
  ps.bx=PONG_W*0.5;ps.by=PONG_H*0.5+(Math.random()*56-28);
  const compBoost=isCompetitiveMode()?((getCompState().tier||1)-1)*14:0;
  const spd=cfg.baseSpd+compBoost;
  const ang=(Math.random()*0.58-0.29);
  ps.vx=Math.cos(ang)*spd*(dir>=0?1:-1);
  ps.vy=Math.sin(ang)*spd;
  ps.spin=0;ps.rally=0;ps.status='serve';ps.serveTimer=0.82;ps.serveDir=dir>=0?1:-1;
  ps.pyPrev=ps.py;ps.pyVel=0;
  ps.aiShotPlanned=false;ps.aiMistakeType='';ps.aiMistakeOffset=0;ps.trail=[];
  syncPongHudDom();
}
function resetPongMatch(autoStart=true){
  const gp=getGamesProg();
  const cfg=getPongCfg(gp.pongDiff);
  const ps=pongState;
  ps.diff=cfg.id;ps.ps=0;ps.as=0;ps.rally=0;ps.bestRally=0;ps.spinHits=0;ps.edgeAces=0;ps.slipsExploited=0;
  ps.winner='';ps.aiMistakesUsed=0;ps.aiMistakeType='';ps.aiMistakeOffset=0;ps.aiShotPlanned=false;
  ps.py=(PONG_H-cfg.pH)*0.5;ps.pyPrev=ps.py;ps.pyVel=0;
  ps.ay=(PONG_H-cfg.aH)*0.5;ps.ayVel=0;ps.aiTargetY=ps.ay;
  ps.keys={u:false,d:false};ps.ptrId=null;
  ps.hitstop=0;ps.shake=0;ps.pRecoil=0;ps.aRecoil=0;ps.wallFlashTop=0;ps.wallFlashBot=0;ps.goalFlash=0;
  ps.particles=[];ps.trail=[];ps.fxText=`${cfg.icon} ${cfg.label.toUpperCase()} · FIRST TO ${cfg.winScore}`;ps.fxTimer=1.3;ps.fxColor='#2dd4bf';
  if(isCompetitiveMode()){const gc=getCompState();gc.runScores.pong=0;gc.runMoves.pong=0;}
  pongQueueServe(Math.random()<0.5?1:-1);
  if(!autoStart)ps.status='paused';
  _refreshGamesView();
  bindPongCanvas();
  if(typeof requestMainFrameWake==='function')requestMainFrameWake();
}
function setPongDiff(diffId){
  if(!PONG_LEVELS[diffId])return;
  const gp=getGamesProg();
  gp.pongDiff=diffId;pongState.diff=diffId;
  saveState(false);tactileTick('tap');
  resetPongMatch(true);
}
function togglePongPause(){
  const ps=pongState;
  if(ps.status==='over'){resetPongMatch(true);return;}
  if(ps.status==='serve'){
    ps.serveTimer=0;ps.status='playing';
    ps.pyPrev=ps.py;ps.pyVel=0;
    tactileTick('tap');
    syncPongHudDom();
    if(typeof requestMainFrameWake==='function')requestMainFrameWake();
    return;
  }
  ps.keys={u:false,d:false};
  ps.pyPrev=ps.py;ps.pyVel=0;
  ps.status=(ps.status==='paused')?'playing':'paused';
  tactileTick('tap');
  syncPongHudDom();
  const cv=getActivePongCanvas();
  if(cv)drawPongFrame(cv,performance.now(),0.016,false);
  if(typeof requestMainFrameWake==='function')requestMainFrameWake();
}
function advancePongLevel(){
  const idx=PONG_ORDER.indexOf(pongState.diff||'easy');
  const nextId=PONG_ORDER[Math.min(PONG_ORDER.length-1,idx+1)];
  setPongDiff(nextId);
}
function syncPongHudDom(){
  const ps=pongState,cfg=getPongCfg();
  const gp=getGamesProg();
  const scoreTxt=`You ${ps.ps} — ${ps.as} AI`;
  const rallyTxt=ps.rally>1?`🔥 Rally ×${ps.rally}`:`Best Rally ×${Math.max(ps.bestRally,gp.pongBestRally||0)}`;
  const slipTxt=cfg.id==='pro'?`Pro AI Slips: ${ps.aiMistakesUsed}/1 max`:`AI Slips: ${ps.aiMistakesUsed}/${cfg.maxMistakes}`;
  const btnTxt=ps.status==='over'?'↺ Rematch':(ps.status==='paused'?'▶ Resume':'⏸ Pause');
  const shells=document.querySelectorAll('.pong-stage-shell');
  shells.forEach(sh=>{
    const sc=sh.querySelector('[data-pong-role="score"]');if(sc)sc.textContent=scoreTxt;
    const rl=sh.querySelector('[data-pong-role="rally"]');if(rl)rl.textContent=rallyTxt;
    const ml=sh.querySelector('[data-pong-role="slips"]');if(ml)ml.textContent=slipTxt;
    const pb=sh.querySelector('[data-pong-role="pause"]');if(pb)pb.textContent=btnTxt;
  });
  if(isCompetitiveMode()){
    const gc=getCompState();
    const rEl=document.querySelector('#gamesFsHost [data-fs-comp="run"]');
    const bEl=document.querySelector('#gamesFsHost [data-fs-comp="best"]');
    const sEl=document.querySelector('#gamesFsHost [data-fs-comp="streak"]');
    if(rEl)rEl.textContent=`Run: ${gc.runScores.pong||0}`;
    if(bEl)bEl.textContent=`Best: ${gc.highScores.pong||0}`;
    if(sEl)sEl.textContent=`Streak ×${gc.streak||0}`;
  }
}
function _pongStepPhysics(ps,cfg,compTier,stepDt,tsNow){
  const pw=PONG_W,ph=PONG_H,r=PONG_BALL_R;
  const kSpd=345;
  if(ps.keys&&ps.keys.u)ps.py=Math.max(0,ps.py-kSpd*stepDt);
  if(ps.keys&&ps.keys.d)ps.py=Math.min(ph-cfg.pH,ps.py+kSpd*stepDt);
  ps.py=Math.max(0,Math.min(ph-cfg.pH,ps.py));
  const rawPVel=Math.max(-520,Math.min(520,(ps.py-ps.pyPrev)/Math.max(0.004,stepDt)));
  ps.pyVel=ps.pyVel*0.62+rawPVel*0.38;
  ps.pyPrev=ps.py;
  if(ps.pRecoil>0)ps.pRecoil=Math.max(0,ps.pRecoil-stepDt*28);
  if(ps.aRecoil>0)ps.aRecoil=Math.max(0,ps.aRecoil-stepDt*28);
  if(ps.wallFlashTop>0)ps.wallFlashTop=Math.max(0,ps.wallFlashTop-stepDt*3.5);
  if(ps.wallFlashBot>0)ps.wallFlashBot=Math.max(0,ps.wallFlashBot-stepDt*3.5);
  if(ps.goalFlash>0)ps.goalFlash=Math.max(0,ps.goalFlash-stepDt*2.4);
  if(ps.shake>0)ps.shake=Math.max(0,ps.shake-stepDt*24);
  if(ps.fxTimer>0)ps.fxTimer=Math.max(0,ps.fxTimer-stepDt);
  for(let i=ps.particles.length-1;i>=0;i--){
    const pt=ps.particles[i];pt.x+=pt.vx*stepDt;pt.y+=pt.vy*stepDt;pt.vx*=0.94;pt.vy*=0.94;pt.life-=stepDt;
    if(pt.life<=0)ps.particles.splice(i,1);
  }
  if(ps.status==='serve'){
    ps.serveTimer-=stepDt;
    const homeY=(ph-cfg.aH)*0.5;
    ps.ay+=(homeY-ps.ay)*Math.min(1,stepDt*5);
    if(ps.serveTimer<=0){
      ps.status='playing';
      ps.pyPrev=ps.py;ps.pyVel=0;
      playSynthNote(5,0.1,{source:'game'});
    }
    return;
  }
  if(ps.status!=='playing')return;
  if(ps.hitstop>0){
    ps.hitstop=Math.max(0,ps.hitstop-stepDt);
    return;
  }
  const subCount=stepDt>0.018?2:1;
  const subDt=stepDt/subCount;
  const maxSpdCap=cfg.maxSpd+(compTier?compTier*12:0);
  const pFaceX=21+r,aFaceX=pw-21-r;
  for(let sub=0;sub<subCount;sub++){
    if(ps.status!=='playing'||ps.hitstop>0)break;
    const prevBx=ps.bx,prevBy=ps.by;
    ps.vy+=ps.spin*subDt;
    ps.spin*=Math.pow(0.84,subDt*6);
    const minVx=155;
    if(Math.abs(ps.vx)<minVx)ps.vx=(ps.vx<0?-1:1)*minVx;
    const maxVy=Math.abs(ps.vx)*1.25;
    if(ps.vy>maxVy)ps.vy=maxVy;else if(ps.vy<-maxVy)ps.vy=-maxVy;
    ps.bx+=ps.vx*subDt;ps.by+=ps.vy*subDt;
    if(ps.by<r+1){
      ps.by=(r+1)+((r+1)-ps.by);
      if(ps.by>ph-r-1)ps.by=ph-r-1;
      ps.vy=Math.abs(ps.vy);ps.spin*=0.72;ps.wallFlashTop=1;
      pongSpawnSparks(ps,ps.bx,r+1,'#38bdf8',6,0);
      playSynthNote(4,0.09,{source:'game'});
    }else if(ps.by>ph-r-1){
      ps.by=(ph-r-1)-(ps.by-(ph-r-1));
      if(ps.by<r+1)ps.by=r+1;
      ps.vy=-Math.abs(ps.vy);ps.spin*=0.72;ps.wallFlashBot=1;
      pongSpawnSparks(ps,ps.bx,ph-r-1,'#38bdf8',6,0);
      playSynthNote(4,0.09,{source:'game'});
    }
    if(ps.vx>0){
      if(!ps.aiShotPlanned)pongPlanAiShot(ps,cfg);
      if(ps.aiReactTimer>0){
        ps.aiReactTimer-=subDt;
        ps.ayVel=0;
      }else{
        const lateRecover=ps.aiMistakeType&&ps.bx>pw*0.82;
        const aimY=lateRecover?(ps.by-cfg.aH*0.5):(ps.aiTargetY+(ps.aiMistakeOffset||0));
        const clampedAim=Math.max(0,Math.min(ph-cfg.aH,aimY));
        const diffY=clampedAim-ps.ay;
        const capSpd=cfg.aiMaxSpd+(compTier?compTier*10:0);
        const step=Math.sign(diffY)*Math.min(Math.abs(diffY),capSpd*subDt);
        ps.ayVel=step/Math.max(0.004,subDt);
        ps.ay=Math.max(0,Math.min(ph-cfg.aH,ps.ay+step));
      }
    }else{
      ps.aiShotPlanned=false;
      const homeY=(ph-cfg.aH)*0.5+Math.sin(tsNow*0.0018)*12;
      const diffY=homeY-ps.ay;
      const step=Math.sign(diffY)*Math.min(Math.abs(diffY),cfg.aiMaxSpd*0.48*subDt);
      ps.ayVel=step/Math.max(0.004,subDt);
      ps.ay=Math.max(0,Math.min(ph-cfg.aH,ps.ay+step));
    }
    if(ps.vx<0&&prevBx>=10&&ps.bx<=pFaceX){
      const dx=ps.bx-prevBx;
      const u=dx!==0?Math.max(0,Math.min(1,(pFaceX-prevBx)/dx)):0;
      const hitY=prevBy+(ps.by-prevBy)*u;
      if(hitY>=ps.py-r&&hitY<=ps.py+cfg.pH+r){
        const rel=Math.max(-1,Math.min(1,((hitY-(ps.py+cfg.pH*0.5))/(cfg.pH*0.5))));
        const curSpd=Math.hypot(ps.vx,ps.vy);
        const isEdge=Math.abs(rel)>0.68;
        const nextSpd=Math.min(maxSpdCap,curSpd*(isEdge?1.065:1.042)+6);
        const ang=rel*1.02;
        ps.bx=pFaceX+0.5;
        ps.by=Math.max(r+1,Math.min(ph-r-1,hitY));
        ps.vx=Math.max(minVx,Math.cos(ang)*nextSpd);
        ps.vy=Math.sin(ang)*nextSpd+Math.max(-110,Math.min(110,ps.pyVel*0.18));
        ps.spin=Math.max(-255,Math.min(255,ps.pyVel*0.48+rel*65));
        ps.rally++;
        if(ps.rally>ps.bestRally){ps.bestRally=ps.rally;const gp=getGamesProg();if(ps.bestRally>(gp.pongBestRally||0))gp.pongBestRally=ps.bestRally;}
        ps.pRecoil=5.5;ps.hitstop=isEdge?0.028:0.016;
        if(Math.abs(ps.spin)>125){ps.spinHits++;ps.fxText='🌀 CURVE SPIN!';ps.fxTimer=0.75;ps.fxColor='#a78bfa';}
        else if(isEdge){ps.edgeAces++;ps.fxText='⚡ EDGE CUT!';ps.fxTimer=0.7;ps.fxColor='#fbbf24';}
        else if(ps.rally>=5&&ps.rally%3===0){ps.fxText=`🔥 RALLY ×${ps.rally}!`;ps.fxTimer=0.8;ps.fxColor='#2dd4bf';}
        pongSpawnSparks(ps,24,ps.by,isEdge?'#fbbf24':'#2dd4bf',isEdge?14:9,1);
        ps.aiShotPlanned=false;
        tactileTick(isEdge?'milestone':'tap');
        playSynthNote(Math.min(7,3+Math.floor(ps.rally/2)),0.16,{source:'game'});
        if(compTier)awardCompetitivePoints('pong',isEdge?40:25,isEdge?'Edge Cut':'Rally Save');
        syncPongHudDom();
      }
    }else if(ps.vx>0&&prevBx<=pw-10&&ps.bx>=aFaceX){
      const dx=ps.bx-prevBx;
      const u=dx!==0?Math.max(0,Math.min(1,(aFaceX-prevBx)/dx)):0;
      const hitY=prevBy+(ps.by-prevBy)*u;
      if(hitY>=ps.ay-r&&hitY<=ps.ay+cfg.aH+r){
        const rel=Math.max(-1,Math.min(1,((hitY-(ps.ay+cfg.aH*0.5))/(cfg.aH*0.5))));
        const curSpd=Math.hypot(ps.vx,ps.vy);
        const nextSpd=Math.min(maxSpdCap,curSpd*1.032+4);
        const ang=rel*0.96;
        ps.bx=aFaceX-0.5;
        ps.by=Math.max(r+1,Math.min(ph-r-1,hitY));
        ps.vx=-Math.max(minVx,Math.cos(ang)*nextSpd);
        ps.vy=Math.sin(ang)*nextSpd+Math.max(-90,Math.min(90,ps.ayVel*0.12));
        ps.spin=Math.max(-210,Math.min(210,ps.ayVel*0.32));
        ps.rally++;
        if(ps.rally>ps.bestRally){ps.bestRally=ps.rally;const gp=getGamesProg();if(ps.bestRally>(gp.pongBestRally||0))gp.pongBestRally=ps.bestRally;}
        ps.aRecoil=5;ps.hitstop=0.015;ps.aiMistakeType='';ps.aiMistakeOffset=0;
        pongSpawnSparks(ps,pw-24,ps.by,'#fb7185',9,-1);
        playSynthNote(2,0.14,{source:'game'});
        syncPongHudDom();
      }
    }
    if(ps.bx<-10){
      ps.as++;ps.goalFlash=1;ps.goalSide='left';ps.shake=document.body.classList.contains('stillness-mode')?0:5;
      pongSpawnSparks(ps,8,ps.by,'#fb7185',18,1);
      playSynthNote(0,0.22,{source:'game'});
      if(compTier)breakCompetitiveStreak('pong','Rival Point');
      if(ps.as>=cfg.winScore){
        ps.status='over';ps.winner='ai';ps.fxText=`AI WINS ${ps.as}–${ps.ps}`;ps.fxTimer=3;ps.fxColor='#fb7185';
        saveState(false);_refreshGamesView();
      }else{
        ps.fxText=ps.as===cfg.winScore-1?'⚠️ AI MATCH POINT':'AI POINT';ps.fxTimer=0.95;ps.fxColor='#fb7185';
        pongQueueServe(1);
      }
      break;
    }
    if(ps.bx>pw+10){
      ps.ps++;ps.goalFlash=1;ps.goalSide='right';ps.shake=document.body.classList.contains('stillness-mode')?0:6;
      const exploited=!!ps.aiMistakeType;
      if(exploited)ps.slipsExploited++;
      pongSpawnSparks(ps,pw-8,ps.by,'#2dd4bf',22,-1);
      playChime();tactileTick('milestone');
      if(compTier)awardCompetitivePoints('pong',cfg.id==='pro'?220:(cfg.id==='hard'?170:120),'Pong Goal');
      if(ps.ps>=cfg.winScore){
        ps.status='over';ps.winner='you';
        const gp=getGamesProg();
        gp.pongWins[cfg.id]=(gp.pongWins[cfg.id]||0)+1;
        ps.fxText=`🏆 YOU BEAT ${cfg.label.toUpperCase()}!`;ps.fxTimer=3.5;ps.fxColor='#2dd4bf';
        saveState(false);_refreshGamesView();
      }else{
        ps.fxText=ps.ps===cfg.winScore-1?'🔥 MATCH POINT!':(exploited?'⚡ EXPLOITED AI SLIP!':'🎯 POINT!');
        ps.fxTimer=1.05;ps.fxColor=exploited?'#fbbf24':'#2dd4bf';
        pongQueueServe(-1);
      }
      break;
    }
  }
  if(ps.status==='playing'){
    ps.trail.push({x:ps.bx,y:ps.by,spin:Math.abs(ps.spin),rally:ps.rally});
    if(ps.trail.length>14)ps.trail.shift();
  }
}
function drawPongFrame(pCv,ts,dt,shouldStep=true){
  if(!pCv)return;
  const pdpr=getOptimalDpr(2),pw=PONG_W,ph=PONG_H;
  const rw=Math.round(pw*pdpr),rh=Math.round(ph*pdpr);
  if(pCv.width!==rw||pCv.height!==rh){pCv.width=rw;pCv.height=rh;}
  const pc=pCv.getContext('2d');
  if(!pc)return;
  pc.setTransform(pdpr,0,0,pdpr,0,0);
  const ps=pongState,cfg=getPongCfg(),compTier=isCompetitiveMode()?(getCompState().tier||1):0;
  const stepDt=Math.min(0.04,Math.max(0.004,dt||0.016));
  const tsNow=Number.isFinite(ts)?ts:performance.now();
  if(shouldStep)_pongStepPhysics(ps,cfg,compTier,stepDt,tsNow);
  const world=getWorld(),[pr,pg,pb]=world.rgb;
  pc.save();
  if(ps.shake>0.2){pc.translate((Math.random()*2-1)*ps.shake,(Math.random()*2-1)*ps.shake);}
  const bgGrad=pc.createRadialGradient(pw*0.5,ph*0.5,24,pw*0.5,ph*0.5,pw*0.62);
  bgGrad.addColorStop(0,'#091b2b');bgGrad.addColorStop(1,'#030a12');
  pc.fillStyle=bgGrad;pc.fillRect(0,0,pw,ph);
  pc.fillStyle=ps.wallFlashTop>0?`rgba(56,189,248,${0.3+ps.wallFlashTop*0.7})`:'rgba(148,163,184,0.18)';
  pc.fillRect(0,0,pw,2.5);
  pc.fillStyle=ps.wallFlashBot>0?`rgba(56,189,248,${0.3+ps.wallFlashBot*0.7})`:'rgba(148,163,184,0.18)';
  pc.fillRect(0,ph-2.5,pw,2.5);
  if(ps.goalFlash>0){
    const gx=ps.goalSide==='left'?0:pw*0.5;
    pc.fillStyle=ps.goalSide==='left'?`rgba(251,113,133,${ps.goalFlash*0.24})`:`rgba(45,212,191,${ps.goalFlash*0.24})`;
    pc.fillRect(gx,0,pw*0.5,ph);
  }
  pc.strokeStyle='rgba(148,163,184,0.16)';pc.lineWidth=2;pc.setLineDash([6,8]);
  pc.beginPath();pc.moveTo(pw*0.5,6);pc.lineTo(pw*0.5,ph-6);pc.stroke();pc.setLineDash([]);
  pc.beginPath();pc.arc(pw*0.5,ph*0.5,34,0,Math.PI*2);pc.stroke();
  pc.fillStyle='rgba(255,255,255,0.08)';pc.font='900 44px ui-monospace,Menlo,monospace';pc.textAlign='center';pc.textBaseline='middle';
  pc.fillText(String(ps.ps),pw*0.28,ph*0.5);
  pc.fillText(String(ps.as),pw*0.72,ph*0.5);
  for(let i=0;i<ps.trail.length;i++){
    const tr=ps.trail[i],frac=(i+1)/ps.trail.length;
    const col=tr.spin>120?`rgba(167,139,250,${frac*0.42})`:(tr.rally>=5?`rgba(251,191,36,${frac*0.42})`:`rgba(45,212,191,${frac*0.36})`);
    pc.fillStyle=col;pc.beginPath();pc.arc(tr.x,tr.y,2.2+frac*4.6,0,Math.PI*2);pc.fill();
  }
  const px=10-ps.pRecoil;
  pc.fillStyle=`rgba(${pr},${pg},${pb},0.96)`;
  pc.beginPath();if(pc.roundRect)pc.roundRect(px,ps.py,11,cfg.pH,5);else pc.rect(px,ps.py,11,cfg.pH);pc.fill();
  pc.fillStyle='rgba(255,255,255,0.45)';
  pc.fillRect(px+2,ps.py+4,7,5);pc.fillRect(px+2,ps.py+cfg.pH-9,7,5);
  const ax=pw-21+ps.aRecoil;
  const aiCol=cfg.id==='pro'?'#fb7185':(cfg.id==='hard'?'#fb923c':(cfg.id==='medium'?'#38bdf8':'#34d399'));
  pc.fillStyle=aiCol;
  pc.beginPath();if(pc.roundRect)pc.roundRect(ax,ps.ay,11,cfg.aH,5);else pc.rect(ax,ps.ay,11,cfg.aH);pc.fill();
  for(let i=0;i<ps.particles.length;i++){
    const pt=ps.particles[i];
    pc.globalAlpha=Math.max(0,pt.life/pt.maxLife);
    pc.fillStyle=pt.col;pc.beginPath();pc.arc(pt.x,pt.y,pt.r,0,Math.PI*2);pc.fill();
  }
  pc.globalAlpha=1;
  if(ps.status!=='over'){
    if(Math.abs(ps.spin)>90){
      pc.strokeStyle='rgba(167,139,250,0.72)';pc.lineWidth=2;
      pc.beginPath();pc.arc(ps.bx,ps.by,10.5,0,Math.PI*2);pc.stroke();
    }
    if(ps.status==='serve'){
      pc.strokeStyle='rgba(45,212,191,0.62)';pc.lineWidth=2;pc.setLineDash([4,4]);
      pc.beginPath();pc.moveTo(ps.bx,ps.by);pc.lineTo(ps.bx+ps.vx*0.18,ps.by+ps.vy*0.18);pc.stroke();pc.setLineDash([]);
    }
    pc.fillStyle='#ffffff';pc.beginPath();pc.arc(ps.bx,ps.by,PONG_BALL_R,0,Math.PI*2);pc.fill();
  }
  if(ps.fxTimer>0&&ps.fxText){
    pc.save();
    pc.globalAlpha=Math.min(1,ps.fxTimer*1.8);
    pc.font='900 16px Inter,system-ui,sans-serif';pc.textAlign='center';pc.textBaseline='middle';
    pc.fillStyle=ps.fxColor||'#2dd4bf';
    pc.fillText(ps.fxText,pw*0.5,32);
    pc.restore();
  }
  if(ps.status==='paused'||ps.status==='over'){
    pc.fillStyle='rgba(3,10,18,0.68)';pc.fillRect(0,0,pw,ph);
    pc.fillStyle='#f8fafc';pc.font='900 24px Inter,system-ui,sans-serif';pc.textAlign='center';pc.textBaseline='middle';
    pc.fillText(ps.status==='paused'?'⏸ PAUSED':(ps.winner==='you'?`🏆 YOU BEAT ${cfg.label.toUpperCase()} AI!`:'MATCH COMPLETE'),pw*0.5,ph*0.43);
    pc.fillStyle='#cbd5e1';pc.font='700 13px Inter,system-ui,sans-serif';
    pc.fillText(ps.status==='paused'?'Tap court or press Space to resume':`Final ${ps.ps} – ${ps.as} · Best Rally ×${ps.bestRally} · Tap court for rematch`,pw*0.5,ph*0.59);
  }
  pc.restore();
}
function renderPongStageHtml(isFs=false){
  const gp=getGamesProg();
  if(pongState.diff!==gp.pongDiff&&pongState.ps===0&&pongState.as===0){
    pongState.diff=gp.pongDiff;
    const syncCfg=getPongCfg(gp.pongDiff);
    pongState.py=(PONG_H-syncCfg.pH)*0.5;pongState.pyPrev=pongState.py;pongState.pyVel=0;
    pongState.ay=(PONG_H-syncCfg.aH)*0.5;pongState.ayVel=0;pongState.aiTargetY=pongState.ay;
    pongQueueServe(pongState.serveDir||1);
  }
  const ps=pongState,cfg=getPongCfg();
  const nextIdx=PONG_ORDER.indexOf(cfg.id)+1;
  const nextCfg=nextIdx<PONG_ORDER.length?PONG_LEVELS[PONG_ORDER[nextIdx]]:null;
  const winBanner=ps.status==='over'
    ?`<div class="game-banner-pill ${ps.winner==='you'?'is-win':'is-over'}">`
      +`<span>${ps.winner==='you'?`🏆 You beat ${cfg.label} AI (${ps.ps}–${ps.as})!`:`Match finished (${ps.ps}–${ps.as})`} · Longest Rally ×${ps.bestRally}${ps.spinHits?` · ${ps.spinHits} Spin Shots`:''}</span>`
      +`<div class="row" style="gap:6px">`
      +(ps.winner==='you'&&nextCfg?`<button type="button" class="btn btn-sm btn-primary" data-action="d1107">⬆ Play ${nextCfg.icon} ${nextCfg.label}</button>`:'')
      +`<button type="button" class="btn btn-sm" data-action="d1105">↺ Rematch</button>`
      +`</div></div>`
    :'';
  return `<div class="pong-stage-shell" data-no-swipe="1">`
    +`<div class="pong-top-bar">`
    +`<div class="game-pill-seg" role="group" aria-label="Pong AI Difficulty">`
    +PONG_ORDER.map(id=>{
      const d=PONG_LEVELS[id];
      const wins=Number(gp.pongWins&&gp.pongWins[id])||0;
      return `<button type="button" class="game-pill-btn d-${id} ${cfg.id===id?'active':''}" data-action="d1104" data-a0="${id}" title="${esc(d.desc)}">${d.icon} ${d.label}${wins>0?' ★':''}</button>`;
    }).join('')
    +`</div>`
    +`<div class="row" style="gap:5px">`
    +`<button type="button" class="btn btn-sm btn-primary" id="pongPauseBtn" data-pong-role="pause" data-action="d1106">${ps.status==='over'?'↺ Rematch':(ps.status==='paused'?'▶ Resume':'⏸ Pause')}</button>`
    +`<button type="button" class="btn btn-sm" data-action="d1105">↺ Reset</button>`
    +`</div></div>`
    +`<div class="pong-hud-strip">`
    +`<span class="badge b-accent mono pong-score-main" id="pongScoreLbl" data-pong-role="score">You ${ps.ps} — ${ps.as} AI</span>`
    +`<span class="badge b-indigo mono">First to ${cfg.winScore}</span>`
    +`<span class="badge b-warm mono" id="pongRallyLbl" data-pong-role="rally">${ps.rally>1?`🔥 Rally ×${ps.rally}`:`Best Rally ×${Math.max(ps.bestRally,gp.pongBestRally||0)}`}</span>`
    +`<span class="badge b-muted mono" id="pongMistakeLbl" data-pong-role="slips">${cfg.id==='pro'?`Pro AI Slips: ${ps.aiMistakesUsed}/1 max`:`AI Slips: ${ps.aiMistakesUsed}/${cfg.maxMistakes}`}</span>`
    +`</div>`
    +winBanner
    +`<canvas id="pongCanvas" class="pong-canvas" width="560" height="270"></canvas>`
    +`<div class="pong-tip-bar"><span>${esc(cfg.desc)}</span><span>Move while striking to curve spin · ↑↓ / W S or glide pointer</span></div>`
    +`</div>`;
}
function renderPuzzleGameBodyHtml(g,isFs=false){
  const gp=getGamesProg();
  const tileBg=v=>({0:'var(--soft)',2:'#14532d',4:'#166534',8:'#0f766e',16:'#0369a1',32:'#4338ca',64:'#7c3aed',128:'#b45309',256:'#d97706',512:'#e11d48',1024:'#be123c',2048:'#059669'}[v]||'#0f766e');
  if(g==='comet')return renderCometArcadeHtml(isLiteMode());
  if(g==='pong')return renderPongStageHtml(isFs);
  if(g==='2048'){
    const best=Math.max(g2048Score,gp.best2048||0);
    const statusBanner=g2048Over
      ?`<div class="game-banner-pill is-over"><span>No moves left · Score ${g2048Score} (Best ${best})</span><div class="row" style="gap:5px">${g2048Prev?`<button type="button" class="btn btn-sm" data-action="d1108">↶ Undo</button>`:''}<button type="button" class="btn btn-sm btn-primary" data-action="d469">↺ New Game</button></div></div>`
      :(g2048Won?`<div class="game-banner-pill is-win"><span>🏆 2048 Unlocked! Keep chasing a new personal record.</span></div>`:'');
    return `<div class="game-meta-bar">`
      +`<div class="row" style="gap:5px"><span class="badge b-accent mono">Score: ${g2048Score}</span><span class="badge b-warm mono">Best: ${best}</span><span class="badge b-muted mono">${g2048Moves} moves</span></div>`
      +`<div class="row" style="gap:5px"><button type="button" class="btn btn-sm" data-action="d1108" ${g2048Prev?'':'disabled'}>↶ Undo</button><button type="button" class="btn btn-sm btn-primary" data-action="d469">↺ New</button></div></div>`
      +statusBanner
      +`<div id="${isFs?'gamesFs2048Board':'inline2048Board'}" class="board-2048 ${isFs?'games-fs-board-2048':''}" data-no-i18n="1">${g2048.map((v,idx)=>`<div class="tile-2048 mono ${idx===g2048LastSpawn?'is-new':(g2048Merged.includes(idx)?'is-merged':'')}" style="background:${tileBg(v)};color:${v?'#fff':'transparent'};">${v||0}</div>`).join('')}</div>`
      +`<div class="${isFs?'games-fs-dpad':'row mt-10'}" style="justify-content:center" data-no-i18n="1"><button type="button" class="btn ${isFs?'':'btn-sm'}" data-action="d470" aria-label="Move left">◀</button><button type="button" class="btn ${isFs?'':'btn-sm'}" data-action="d471" aria-label="Move up">▲</button><button type="button" class="btn ${isFs?'':'btn-sm'}" data-action="d472" aria-label="Move down">▼</button><button type="button" class="btn ${isFs?'':'btn-sm'}" data-action="d473" aria-label="Move right">▶</button></div>`;
  }
  if(g==='lights'){
    const clearBanner=gLightsClearedNow
      ?`<div class="game-banner-pill is-win"><span>✨ Level ${gp.lightsLevel} Harmonized in ${gLightsMoves} moves (Par ${gLightsPar})!</span><button type="button" class="btn btn-sm btn-primary" data-action="d1110">Next Level ${gp.lightsLevel+1} ▸</button></div>`
      :'';
    return `<div class="game-meta-bar">`
      +`<div class="row" style="gap:5px"><span class="badge b-indigo mono">Lv ${gp.lightsLevel}</span><span class="badge b-accent mono">Moves: ${gLightsMoves} / Par ${gLightsPar}</span><span class="badge b-warm mono">★ ${gp.lightsStars||0}</span></div>`
      +`<div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" data-action="d1109" title="Highlight one optimal tile">💡 Hint</button><button type="button" class="btn btn-sm" data-action="d474">↺ Shuffle</button></div></div>`
      +clearBanner
      +`<div class="board-5x5 ${isFs?'games-fs-board-5x5':''}">${gLights.map((lit,i)=>`<button type="button" class="cell-light ${lit?'lit':''} ${gLightsHint===i?'is-hint':''}" data-action="d475" data-a0="${i}" aria-label="Toggle light ${i+1}"></button>`).join('')}</div>`;
  }
  if(g==='memory'){
    const hearts='❤️'.repeat(memLives)+'🖤'.repeat(Math.max(0,3-memLives));
    const phaseTxt=memPhase==='watch'?'👀 Watch the pattern...':(memPhase==='play'?`👆 Your turn (${memInp.length}/${memSeq.length})`:(memPhase==='over'?`Run ended at Round ${memRound} — tap Start to beat your best!`:'Tap Start to hear & repeat the synth sequence'));
    return `<div class="game-meta-bar" style="max-width:520px">`
      +`<div class="row" style="gap:5px"><span class="badge b-indigo mono">Round: ${memRound}</span><span class="badge b-warm mono">Best: ${Math.max(memRound,gp.echoBest||0)}</span><span class="badge b-muted" data-no-i18n="1">${hearts}</span></div>`
      +`<div class="game-pill-seg" role="group" aria-label="Echo Speed">`
      +Object.values(ECHO_SPEEDS).map(s=>`<button type="button" class="game-pill-btn ${gp.echoSpeed===s.id?'active':''}" data-action="d1111" data-a0="${s.id}">${s.label}</button>`).join('')
      +`</div>`
      +`<button type="button" class="btn btn-sm btn-primary" data-action="d476">${memRound>0&&memPhase!=='over'?'↺ Restart':'▶ Start'}</button></div>`
      +`<div class="badge b-accent mb-10" id="echoPhaseLbl">${esc(phaseTxt)}</div>`
      +`<div class="board-3x3 ${isFs?'games-fs-board-3x3':''}" data-no-i18n="1">${Array.from({length:9},(_,i)=>`<button type="button" class="mem-pad ${memWrongPad===i?'is-wrong':''}" id="mpad_${i}" data-action="d477" data-a0="${i}">${i+1}</button>`).join('')}</div>`;
  }
  const bad=_sudConflicts(sudGrid);
  const solvedBanner=sudSolvedNow
    ?`<div class="game-banner-pill is-win"><span>🏆 Zen Sudoku Solved! (${gp.sudSolved||1} total clears)</span><button type="button" class="btn btn-sm btn-primary" data-action="d478">New Puzzle ▸</button></div>`
    :'';
  return `<div class="game-meta-bar" style="max-width:520px">`
    +`<div class="game-pill-seg" role="group" aria-label="Sudoku Difficulty">`
    +Object.values(SUD_DIFFS).map(d=>`<button type="button" class="game-pill-btn ${gp.sudDiff===d.id?'active':''}" data-action="d1112" data-a0="${d.id}">${d.label}</button>`).join('')
    +`</div>`
    +`<div class="row" style="gap:5px"><span class="badge b-green mono">Solved: ${gp.sudSolved||0}</span><button type="button" class="btn btn-sm btn-soft" data-action="d1113">💡 Hint</button><button type="button" class="btn btn-sm" data-action="d478">↺ New</button></div></div>`
    +solvedBanner
    +`<div class="board-4x4 ${isFs?'games-fs-board-4x4':''}" data-no-i18n="1">${sudGrid.map((v,i)=>`<button type="button" class="sud-cell mono ${sudFixed.includes(i)?'fixed':''} ${bad.has(i)?'conflict':''} ${sudHintIdx===i?'is-hint':''}" data-action="d479" data-a0="${i}">${v||''}</button>`).join('')}</div>`;
}


const COMET_ARC_W=760,COMET_ARC_H=440;
const COMET_DIFF_CFG={
  rookie:{id:'rookie',label:'Rookie',icon:'🟢',lives:3,spd:0.84,gap:1.18,mineRate:0.22,mult:1.0,desc:'3 lives · forgiving gates'},
  arcade:{id:'arcade',label:'Arcade',icon:'🔵',lives:3,spd:1.05,gap:1.00,mineRate:0.44,mult:1.5,desc:'3 lives · classic escalation'},
  ace:{id:'ace',label:'Ace',icon:'🟠',lives:3,spd:1.28,gap:0.88,mineRate:0.68,mult:2.2,desc:'3 lives · kinetic hazards'},
  insane:{id:'insane',label:'Insane',icon:'🔴',lives:2,spd:1.52,gap:0.78,mineRate:0.88,mult:3.2,desc:'2 lives · lethal overdrive'}
};
const COMET_SECTORS=[
  {name:'Ion Drift',c1:'#00f5c8',c2:'#38bdf8',bg1:'#030a18',bg2:'#06182c'},
  {name:'Plasma Chicanes',c1:'#a78bfa',c2:'#38bdf8',bg1:'#08061a',bg2:'#140f33'},
  {name:'Solar Gauntlet',c1:'#ffc53d',c2:'#ff6b35',bg1:'#140904',bg2:'#241108'},
  {name:'Gravity Shear',c1:'#ff2e63',c2:'#e879f9',bg1:'#160410',bg2:'#26091c'},
  {name:'Supernova Core',c1:'#1ff2a2',c2:'#ffc53d',bg1:'#031410',bg2:'#0a241c'},
  {name:'Abyssal Hyperlane',c1:'#00f5c8',c2:'#ff2e63',bg1:'#05040f',bg2:'#180820'}
];
let _cometArc={
  status:'ready',diff:'arcade',expanded:false,
  x:COMET_ARC_W*0.5,y:COMET_ARC_H*0.78,tx:COMET_ARC_W*0.5,ty:COMET_ARC_H*0.78,
  vx:0,vy:0,roll:0,
  score:0,best:0,lives:3,maxLives:5,next1Up:5000,
  level:1,gatesCleared:0,combo:0,bestCombo:0,mult:1,
  perfects:0,grazes:0,shatters:0,
  boost:35,boostActive:0,overdrive:0,shield:false,magnet:0,invuln:0,
  shake:0,flash:0,flashCol:'#ff2e63',lvlBanner:0,blitzLeft:0,
  spawnT:0.35,mineT:1.8,pickupT:5.2,gateSeq:0,
  gates:[],mines:[],pickups:[],stars:[],particles:[],popups:[],trail:[],bgStars:[],
  keys:{l:false,r:false,u:false,d:false},pointerDown:false,lastTapMs:0,gridOff:0,hudSyncT:0
};
function _ensureCometArcStars(){
  if(_cometArc.bgStars.length)return;
  for(let i=0;i<92;i++){
    const layer=(i%3)+1;
    _cometArc.bgStars.push({
      x:Math.random()*COMET_ARC_W,y:Math.random()*COMET_ARC_H,
      layer,size:layer===1?1.1:(layer===2?1.8:2.6),
      spd:layer===1?46:(layer===2?115:230),alpha:0.25+layer*0.24
    });
  }
}
function _cometGetBestScore(){
  const gc=getCompState();
  const saved=Number(gc?.highScores?.comet)||0;
  const local=Number(state.cometBest)||0;
  return Math.max(saved,local,_cometArc.best||0);
}
function _cometGrade(score,level,bestCombo){
  const idx=score+(level*260)+(bestCombo*70);
  if(idx>=16000)return 'SSS';
  if(idx>=10000)return 'SS';
  if(idx>=6000)return 'S';
  if(idx>=3200)return 'A';
  if(idx>=1500)return 'B';
  return 'C';
}
function playCometArcadeSfx(kind,pitchBoost=0){
  if(isQuietNightMode())return;
  try{
    const ctx=ensureAudio();
    if(!ctx||ctx.state==='suspended'){if(ctx)ctx.resume().catch(()=>{});return;}
    const now=ctx.currentTime;
    const mk=(type,f0,f1,dur,vol,delay=0)=>{
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type=type;
      o.frequency.setValueAtTime(Math.max(55,f0),now+delay);
      if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(45,f1),now+delay+dur);
      g.gain.setValueAtTime(0.0001,now+delay);
      g.gain.linearRampToValueAtTime(vol,now+delay+0.012);
      g.gain.exponentialRampToValueAtTime(0.0001,now+delay+dur);
      o.connect(g);g.connect(ctx.destination);
      o.start(now+delay);o.stop(now+delay+dur+0.02);
    };
    const scale=[261.6,293.7,329.6,392.0,440.0,523.3,587.3,659.3,784.0,880.0];
    const baseF=scale[Math.min(scale.length-1,Math.max(0,pitchBoost|0))];
    if(kind==='gate'){mk('triangle',baseF,baseF*1.5,0.13,0.11);mk('sine',baseF*2,baseF*2.2,0.09,0.05,0.02);}
    else if(kind==='perfect'){mk('triangle',baseF*1.25,baseF*2,0.15,0.13);mk('sine',baseF*2.5,baseF*3,0.14,0.09,0.05);}
    else if(kind==='graze'){mk('sawtooth',720+pitchBoost*30,1320,0.075,0.075);}
    else if(kind==='star'){mk('sine',660+pitchBoost*22,990+pitchBoost*26,0.10,0.09);}
    else if(kind==='gem'){mk('triangle',880,1568,0.16,0.12);mk('sine',1318,1760,0.14,0.08,0.05);}
    else if(kind==='boost'){mk('sawtooth',160,640,0.22,0.12);mk('triangle',320,960,0.24,0.08,0.03);}
    else if(kind==='overdrive'){[440,554,659,880,1108].forEach((f,i)=>mk('triangle',f,f*1.12,0.18,0.10,i*0.045));}
    else if(kind==='shatter'){mk('square',240,70,0.16,0.12);mk('sawtooth',520,140,0.12,0.08,0.02);}
    else if(kind==='shield'){mk('sine',420,840,0.20,0.11);mk('triangle',630,1260,0.18,0.08,0.06);}
    else if(kind==='shield_break'){mk('sawtooth',520,110,0.26,0.14);mk('triangle',260,90,0.22,0.10,0.04);}
    else if(kind==='hit'){mk('sawtooth',155,46,0.32,0.16);mk('square',92,38,0.28,0.12,0.02);}
    else if(kind==='levelup'){[523,659,784,1046].forEach((f,i)=>mk('triangle',f,f*1.04,0.16,0.11,i*0.06));}
    else if(kind==='oneup'){[587,740,880,1174,1480].forEach((f,i)=>mk('sine',f,f,0.12,0.11,i*0.055));}
    else if(kind==='gameover'){[392,349,311,261,196].forEach((f,i)=>mk('sawtooth',f,f*0.92,0.19,0.10,i*0.085));}
  }catch(_){}
}
function _cometSpawnParticles(x,y,col,n=12,spd=210){
  if(state.stillness)n=Math.min(4,n);
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2,v=(0.3+Math.random()*0.9)*spd;
    _cometArc.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:0.35+Math.random()*0.45,maxLife:0.8,r:1.8+Math.random()*3.2,col});
  }
  if(_cometArc.particles.length>220)_cometArc.particles.splice(0,_cometArc.particles.length-220);
}
function _cometSpawnPopup(x,y,txt,col='#00f5c8',big=false){
  _cometArc.popups.push({x:Math.max(54,Math.min(COMET_ARC_W-54,x)),y:Math.max(36,y),txt,col,big,life:0.95,maxLife:0.95});
  if(_cometArc.popups.length>20)_cometArc.popups.shift();
}
function resetCometArcade(autoStart=true){
  const dc=COMET_DIFF_CFG[_cometArc.diff]||COMET_DIFF_CFG.arcade;
  _ensureCometArcStars();
  _cometArc.status=autoStart?'playing':'ready';
  _cometArc.x=COMET_ARC_W*0.5;_cometArc.y=COMET_ARC_H*0.78;
  _cometArc.tx=_cometArc.x;_cometArc.ty=_cometArc.y;
  _cometArc.vx=0;_cometArc.vy=0;_cometArc.roll=0;
  _cometArc.score=0;_cometArc.best=_cometGetBestScore();
  _cometArc.lives=dc.lives;_cometArc.next1Up=5000;
  _cometArc.level=1;_cometArc.gatesCleared=0;_cometArc.combo=0;_cometArc.bestCombo=0;_cometArc.mult=1;
  _cometArc.perfects=0;_cometArc.grazes=0;_cometArc.shatters=0;
  _cometArc.boost=40;_cometArc.boostActive=0;_cometArc.overdrive=0;_cometArc.shield=false;_cometArc.magnet=0;_cometArc.invuln=autoStart?1.2:0;
  _cometArc.shake=0;_cometArc.flash=0;_cometArc.lvlBanner=autoStart?1.5:0;_cometArc.blitzLeft=0;
  _cometArc.spawnT=0.45;_cometArc.mineT=2.2;_cometArc.pickupT=5.5;_cometArc.gateSeq=0;
  _cometArc.gates=[];_cometArc.mines=[];_cometArc.pickups=[];_cometArc.stars=[];
  _cometArc.particles=[];_cometArc.popups=[];_cometArc.trail=[];
  _cometArc.keys={l:false,r:false,u:false,d:false};_cometArc.pointerDown=false;
  const gc=getCompState();
  gc.runScores.comet=0;gc.runMoves.comet=0;
  if(autoStart){playCometArcadeSfx('boost');tactileTick('focus');}
  _syncCometArcadeHudDom(true);
  const _cCv=(typeof getActiveCometCanvas==='function'?getActiveCometCanvas():null)||document.getElementById('cometCanvas');if(_cCv)drawCometArcade(_cCv);
  if(typeof requestMainFrameWake==='function')requestMainFrameWake();
}
function startCometArcade(){
  if(_cometArc.status==='paused'){_cometArc.status='playing';tactileTick('tap');_syncCometArcadeHudDom(true);requestMainFrameWake();return;}
  resetCometArcade(true);
}
function toggleCometArcadePause(){
  if(_cometArc.status==='playing'){_cometArc.status='paused';tactileTick('tap');}
  else if(_cometArc.status==='paused'){_cometArc.status='playing';tactileTick('tap');requestMainFrameWake();}
  else{resetCometArcade(true);}
  _syncCometArcadeHudDom(true);
}
function setCometArcadeDiff(diffId){
  if(!COMET_DIFF_CFG[diffId])return;
  _cometArc.diff=diffId;
  tactileTick('tap');
  resetCometArcade(_cometArc.status==='playing');
  if(typeof _gamesFsOpen!=='undefined'&&_gamesFsOpen){renderGamesFullScreenOverlay();}else if(state.activeTab==='games'&&state.gamesPane==='puzzles'&&state.gamesSub==='comet')renderWorkspace();
}
function toggleCometArcadeExpand(){
  _cometArc.expanded=!_cometArc.expanded;
  tactileTick('tap');
  const cab=document.getElementById('cometArcadeCab');
  if(cab)cab.classList.toggle('is-expanded',_cometArc.expanded);
}
function triggerCometPhaseBoost(){
  if(_cometArc.status==='ready'||_cometArc.status==='gameover'){resetCometArcade(true);return;}
  if(_cometArc.status!=='playing')return;
  if(_cometArc.boostActive>0||_cometArc.overdrive>0)return;
  if(_cometArc.boost<25){showToast('⚡ Charge Boost to 25%+ via Gates, Stars & Grazes');return;}
  const dur=1.45+(_cometArc.boost/100)*1.35;
  _cometArc.boost=Math.max(0,_cometArc.boost-35);
  _cometArc.boostActive=dur;
  _cometArc.invuln=Math.max(_cometArc.invuln,dur+0.25);
  _cometArc.shake=Math.max(_cometArc.shake,5);
  _cometSpawnParticles(_cometArc.x,_cometArc.y+12,'#00f5c8',22,280);
  _cometSpawnPopup(_cometArc.x,_cometArc.y-28,'⚡ PHASE BOOST!','#00f5c8',true);
  playCometArcadeSfx('boost');
  tactileTick('milestone');
  _syncCometArcadeHudDom(true);
}
function _cometAddScore(basePts,label,x,y,col='#00f5c8',big=false){
  const dc=COMET_DIFF_CFG[_cometArc.diff]||COMET_DIFF_CFG.arcade;
  const feverMult=_cometArc.overdrive>0?2.0:(_cometArc.boostActive>0?1.5:1.0);
  const mult=Math.min(12,1+Math.floor(_cometArc.combo/3));
  _cometArc.mult=mult;
  const pts=Math.max(10,Math.round(basePts*mult*dc.mult*feverMult));
  _cometArc.score+=pts;
  if(_cometArc.score>_cometArc.best){
    _cometArc.best=_cometArc.score;
    state.cometBest=_cometArc.best;
    const gc=getCompState();
    if(_cometArc.best>(gc.highScores.comet||0))gc.highScores.comet=_cometArc.best;
  }
  if(_cometArc.score>=_cometArc.next1Up){
    _cometArc.next1Up+=5000;
    if(_cometArc.lives<_cometArc.maxLives){
      _cometArc.lives++;
      _cometSpawnPopup(_cometArc.x,_cometArc.y-42,'❤️ EXTRA LIFE 1-UP!','#1ff2a2',true);
      playCometArcadeSfx('oneup');
      tactileTick('milestone');
    }else{
      _cometArc.score+=500;
      _cometSpawnPopup(_cometArc.x,_cometArc.y-42,'★ MAX HULL +500!','#ffc53d',true);
    }
  }
  if(isCompetitiveMode()){
    awardCompetitivePoints('comet',Math.max(15,Math.round(basePts*0.7)),label);
  }
  if(label)_cometSpawnPopup(x,y,`${label} +${pts}`,col,big);
  return pts;
}
function _cometChargeBoost(amount){
  if(_cometArc.overdrive>0)return;
  _cometArc.boost=Math.min(100,_cometArc.boost+amount);
  if(_cometArc.boost>=100){
    _cometArc.overdrive=5.2;
    _cometArc.boost=100;
    _cometArc.invuln=Math.max(_cometArc.invuln,5.4);
    _cometArc.shake=Math.max(_cometArc.shake,8);
    _cometArc.flash=0.45;_cometArc.flashCol='#ffc53d';
    _cometSpawnParticles(_cometArc.x,_cometArc.y,'#ffc53d',32,340);
    _cometSpawnPopup(COMET_ARC_W*0.5,COMET_ARC_H*0.36,'🔥 FEVER OVERDRIVE · 2× INVINCIBLE!','#ffc53d',true);
    playCometArcadeSfx('overdrive');
    tactileTick('milestone');
  }
}
function _cometTakeDamage(reason){
  const ca=_cometArc;
  if(ca.invuln>0||ca.boostActive>0||ca.overdrive>0)return;
  if(ca.shield){
    ca.shield=false;
    ca.invuln=1.35;
    ca.shake=9;ca.flash=0.42;ca.flashCol='#38bdf8';
    _cometSpawnParticles(ca.x,ca.y,'#38bdf8',28,300);
    _cometSpawnPopup(ca.x,ca.y-24,'🛡️ SHIELD SAVED!','#38bdf8',true);
    playCometArcadeSfx('shield_break');
    tactileTick('warn');
    _syncCometArcadeHudDom(true);
    return;
  }
  ca.lives=Math.max(0,ca.lives-1);
  ca.combo=0;ca.mult=1;
  ca.boost=Math.max(0,ca.boost-22);
  ca.invuln=1.85;
  ca.shake=14;ca.flash=0.55;ca.flashCol='#ff2e63';
  _cometSpawnParticles(ca.x,ca.y,'#ff2e63',34,340);
  _cometSpawnPopup(ca.x,ca.y-26,`💥 ${reason}!`,'#ff2e63',true);
  if(isCompetitiveMode())breakCompetitiveStreak('comet',reason);
  if(ca.lives<=0){
    ca.status='gameover';
    const arc=ensureLoungeArcadeState();
    const xpGain=Math.max(15,Math.round(ca.score/45)+ca.level*12);
    arc.xp=(arc.xp||0)+xpGain;
    arc.bestScore=Math.max(arc.bestScore||0,ca.score);
    const gc=getCompState();
    gc.xp=(gc.xp||0)+xpGain;
    gc.highScores.comet=Math.max(gc.highScores.comet||0,ca.score);
    state.cometBest=Math.max(Number(state.cometBest)||0,ca.score);
    state.cometBestSector=Math.max(Number(state.cometBestSector)||1,ca.level);
    saveState(false);
    playCometArcadeSfx('gameover');
    tactileTick('warn');
    _syncCometArcadeHudDom(true);
    if(isCompetitiveMode()&&state.activeTab==='games'&&state.gamesPane==='puzzles'&&state.gamesSub==='comet'){
      setTimeout(()=>{try{renderWorkspace();}catch(_){}},120);
    }
  }else{
    playCometArcadeSfx('hit');
    tactileTick('warn');
    _syncCometArcadeHudDom(true);
  }
}
function _cometSpawnGate(){
  const ca=_cometArc,dc=COMET_DIFF_CFG[ca.diff]||COMET_DIFF_CFG.arcade;
  ca.gateSeq++;
  const lvl=ca.level;
  const baseGap=Math.max(88,(162-(lvl-1)*7.5)*dc.gap);
  let kind='standard';
  if(ca.blitzLeft>0){kind='blitz';ca.blitzLeft--;}
  else if(lvl>=3&&ca.gateSeq%5===0){kind='split';}
  else if(lvl>=4&&ca.gateSeq%4===0){kind='pinch';}
  else if(lvl>=2&&ca.gateSeq%2===0){kind='moving';}
  const margin=baseGap*0.58+24;
  const gx=margin+Math.random()*Math.max(60,COMET_ARC_W-margin*2);
  let gate={y:-28,gx,baseGx:gx,gapW:baseGap,baseGap,kind,passed:false,grazed:false,shattered:false,phase:Math.random()*Math.PI*2,moveAmp:0,moveSpd:0,riskGx:0,riskW:0};
  if(kind==='moving'){
    gate.moveAmp=Math.min(130,52+lvl*12);
    gate.moveSpd=1.45+lvl*0.18;
  }else if(kind==='pinch'){
    gate.moveSpd=2.2+lvl*0.2;
  }else if(kind==='split'){
    const safeLeft=Math.random()<0.5;
    gate.gapW=Math.max(96,baseGap*0.92);
    gate.riskW=Math.max(68,baseGap*0.58);
    gate.gx=safeLeft?COMET_ARC_W*0.28:COMET_ARC_W*0.72;
    gate.riskGx=safeLeft?COMET_ARC_W*0.75:COMET_ARC_W*0.25;
  }else if(kind==='blitz'){
    gate.gapW=Math.max(94,baseGap*0.90);
    const waveX=COMET_ARC_W*0.5+Math.sin(ca.gateSeq*1.15)*(COMET_ARC_W*0.28);
    gate.gx=Math.max(margin,Math.min(COMET_ARC_W-margin,waveX));
  }
  ca.gates.push(gate);
  // Spawn star or risk gem aligned with gate
  if(kind==='split'){
    ca.stars.push({x:gate.gx,y:-28,r:10,gem:false,hex:'#ffc53d'});
    ca.stars.push({x:gate.riskGx,y:-28,r:12,gem:true,hex:'#ff2e63'});
  }else{
    const off=(Math.random()-0.5)*gate.gapW*0.58;
    const isGem=Math.random()<0.26;
    ca.stars.push({x:gate.gx+off,y:-28,r:isGem?11.5:9.5,gem:isGem,hex:isGem?'#e879f9':'#ffc53d'});
  }
}
function _cometSpawnMine(){
  const ca=_cometArc,lvl=ca.level;
  const r=14+Math.random()*9;
  const x=42+Math.random()*(COMET_ARC_W-84);
  const drift=(Math.random()-0.5)*(lvl>=3?95:40);
  ca.mines.push({x,y:-30,vx:drift,r,rot:Math.random()*6.28,rotSpd:(Math.random()-0.5)*4.2,grazed:false,kind:lvl>=4&&Math.random()<0.4?'plasma':'asteroid'});
}
function _cometSpawnPickup(){
  const ca=_cometArc;
  const pool=['boost','magnet','shield'];
  if(ca.lives<ca.maxLives&&Math.random()<0.34)pool.push('oneup');
  const kind=pool[Math.floor(Math.random()*pool.length)];
  const meta={shield:{ico:'🛡️',col:'#38bdf8'},boost:{ico:'⚡',col:'#00f5c8'},magnet:{ico:'🧲',col:'#a78bfa'},oneup:{ico:'❤️',col:'#1ff2a2'}}[kind];
  ca.pickups.push({x:56+Math.random()*(COMET_ARC_W-112),y:-26,r:16,kind,ico:meta.ico,col:meta.col,t:0});
}
function stepCometArcade(dt){
  const ca=_cometArc;
  _ensureCometArcStars();
  const cdt=Math.min(0.05,Math.max(0.004,dt));
  const dc=COMET_DIFF_CFG[ca.diff]||COMET_DIFF_CFG.arcade;
  const speedMult=(ca.overdrive>0?1.45:(ca.boostActive>0?1.35:1.0));
  const baseFall=(188+(ca.level-1)*24)*dc.spd*speedMult;
  // Animate starfield even on Ready/GameOver screens for console polish
  const bgSpdScale=ca.status==='playing'?speedMult*(1+(ca.level-1)*0.11):0.45;
  for(const s of ca.bgStars){
    s.y+=s.spd*bgSpdScale*cdt;
    if(s.y>COMET_ARC_H+6){s.y=-6;s.x=Math.random()*COMET_ARC_W;}
  }
  ca.gridOff=(ca.gridOff+baseFall*(ca.status==='playing'?0.65:0.18)*cdt)%44;
  if(ca.shake>0)ca.shake=Math.max(0,ca.shake-26*cdt);
  if(ca.flash>0)ca.flash=Math.max(0,ca.flash-1.8*cdt);
  if(ca.lvlBanner>0)ca.lvlBanner=Math.max(0,ca.lvlBanner-cdt);
  // Particles & popups
  for(let i=ca.particles.length-1;i>=0;i--){
    const p=ca.particles[i];
    p.x+=p.vx*cdt;p.y+=p.vy*cdt;p.vx*=0.96;p.vy*=0.96;p.life-=cdt;
    if(p.life<=0)ca.particles.splice(i,1);
  }
  for(let i=ca.popups.length-1;i>=0;i--){
    const pp=ca.popups[i];pp.y-=48*cdt;pp.life-=cdt;
    if(pp.life<=0)ca.popups.splice(i,1);
  }
  if(ca.status!=='playing')return;
  if(ca.invuln>0)ca.invuln=Math.max(0,ca.invuln-cdt);
  if(ca.magnet>0)ca.magnet=Math.max(0,ca.magnet-cdt);
  if(ca.boostActive>0)ca.boostActive=Math.max(0,ca.boostActive-cdt);
  if(ca.overdrive>0){
    ca.overdrive=Math.max(0,ca.overdrive-cdt);
    ca.boost=Math.max(0,(ca.overdrive/5.2)*100);
  }
  // Keyboard steering overrides target smoothly
  const kSpd=460;
  if(ca.keys.l)ca.tx-=kSpd*cdt;
  if(ca.keys.r)ca.tx+=kSpd*cdt;
  if(ca.keys.u)ca.ty-=kSpd*0.85*cdt;
  if(ca.keys.d)ca.ty+=kSpd*0.85*cdt;
  ca.tx=Math.max(24,Math.min(COMET_ARC_W-24,ca.tx));
  ca.ty=Math.max(COMET_ARC_H*0.24,Math.min(COMET_ARC_H-34,ca.ty));
  const prevX=ca.x;
  const follow=Math.min(1,16.5*cdt);
  ca.x+=(ca.tx-ca.x)*follow;
  ca.y+=(ca.ty-ca.y)*follow;
  ca.vx=(ca.x-prevX)/cdt;
  const tgtRoll=Math.max(-0.55,Math.min(0.55,ca.vx*0.0014));
  ca.roll+=(tgtRoll-ca.roll)*Math.min(1,12*cdt);
  ca.trail.push({x:ca.x,y:ca.y+12,a:1,od:ca.overdrive>0||ca.boostActive>0});
  if(ca.trail.length>22)ca.trail.shift();
  for(const tr of ca.trail){tr.y+=baseFall*0.35*cdt;tr.a-=2.6*cdt;}
  // Spawners
  ca.spawnT-=cdt;
  if(ca.spawnT<=0){
    _cometSpawnGate();
    const blitzGap=ca.blitzLeft>0?0.62:1.0;
    ca.spawnT=Math.max(0.52,(1.42/(dc.spd*(1+(ca.level-1)*0.11)))*blitzGap);
  }
  if(ca.level>=2||ca.diff==='ace'||ca.diff==='insane'){
    ca.mineT-=cdt;
    if(ca.mineT<=0){
      _cometSpawnMine();
      ca.mineT=Math.max(0.65,(2.55/dc.mineRate)/(1+(ca.level-1)*0.15));
    }
  }
  ca.pickupT-=cdt;
  if(ca.pickupT<=0){
    _cometSpawnPickup();
    ca.pickupT=6.5+Math.random()*4.2;
  }
  const shipR=12;
  // Update Gates
  for(let i=ca.gates.length-1;i>=0;i--){
    const g=ca.gates[i];
    g.y+=baseFall*cdt;
    g.phase+=g.moveSpd*cdt;
    if(g.kind==='moving'){
      g.gx=Math.max(g.gapW*0.5+20,Math.min(COMET_ARC_W-g.gapW*0.5-20,g.baseGx+Math.sin(g.phase)*g.moveAmp));
    }else if(g.kind==='pinch'){
      g.gapW=Math.max(76,g.baseGap*(0.76+0.26*Math.sin(g.phase)));
    }
    if(!g.passed&&Math.abs(g.y-ca.y)<18){
      const inMain=Math.abs(ca.x-g.gx)<=(g.gapW*0.5-shipR*0.45);
      const inRisk=(g.kind==='split')&&(Math.abs(ca.x-g.riskGx)<=(g.riskW*0.5-shipR*0.45));
      if(inMain||inRisk){
        g.passed=true;
        ca.gatesCleared++;ca.combo++;
        ca.bestCombo=Math.max(ca.bestCombo,ca.combo);
        const centerDist=inRisk?Math.abs(ca.x-g.riskGx):Math.abs(ca.x-g.gx);
        const halfW=(inRisk?g.riskW:g.gapW)*0.5;
        const isPerfect=centerDist<=halfW*0.24;
        const isGraze=!isPerfect&&(halfW-centerDist)<=24;
        if(inRisk){
          _cometAddScore(110,'🔥 RISK LANE 3×',g.riskGx,g.y-16,'#ff2e63',true);
          _cometChargeBoost(26);
          playCometArcadeSfx('perfect',ca.combo);
          _cometSpawnParticles(ca.x,ca.y,'#ff2e63',16,240);
        }else if(isPerfect){
          ca.perfects++;
          _cometAddScore(75,'🎯 BULLSEYE',g.gx,g.y-16,'#00f5c8',true);
          _cometChargeBoost(16);
          playCometArcadeSfx('perfect',ca.combo);
          _cometSpawnParticles(ca.x,ca.y,'#00f5c8',14,220);
        }else if(isGraze){
          ca.grazes++;
          _cometAddScore(65,'⚡ GRAZE',ca.x,g.y-16,'#ffc53d',false);
          _cometChargeBoost(20);
          playCometArcadeSfx('graze',ca.combo);
          _cometSpawnParticles(ca.x,ca.y,'#ffc53d',12,260);
        }else{
          _cometAddScore(40,'☄️ GATE',g.gx,g.y-14,'#38bdf8',false);
          _cometChargeBoost(10);
          playCometArcadeSfx('gate',ca.combo);
        }
        // Level Up every 6 gates
        if(ca.gatesCleared>0&&ca.gatesCleared%6===0){
          ca.level++;
          ca.lvlBanner=2.1;
          const secBonus=ca.level*250;
          ca.score+=secBonus;
          if(ca.score>ca.best){ca.best=ca.score;state.cometBest=ca.best;}
          const secMeta=COMET_SECTORS[(ca.level-1)%COMET_SECTORS.length];
          _cometSpawnPopup(COMET_ARC_W*0.5,COMET_ARC_H*0.28,`▲ SECTOR ${ca.level}: ${secMeta.name.toUpperCase()} +${secBonus}`,secMeta.c1,true);
          playCometArcadeSfx('levelup');
          tactileTick('milestone');
          if(ca.level%3===0){ca.blitzLeft=4;_cometSpawnPopup(COMET_ARC_W*0.5,COMET_ARC_H*0.42,'⚡ HYPER BLITZ WAVE!','#ff9f1c',true);}
        }
      }else if(ca.boostActive>0||ca.overdrive>0){
        g.passed=true;g.shattered=true;ca.shatters++;ca.combo++;ca.bestCombo=Math.max(ca.bestCombo,ca.combo);
        ca.shake=Math.max(ca.shake,7);
        _cometAddScore(95,'💥 GATE SHATTER',ca.x,g.y-16,'#ffc53d',true);
        _cometSpawnParticles(ca.x,g.y,'#00f5c8',24,320);
        playCometArcadeSfx('shatter');
      }else{
        g.passed=true;
        _cometTakeDamage('BARRIER IMPACT');
      }
    }
    if(g.y>COMET_ARC_H+42)ca.gates.splice(i,1);
  }
  // Update Mines / Asteroids
  for(let i=ca.mines.length-1;i>=0;i--){
    const m=ca.mines[i];
    m.y+=baseFall*1.08*cdt;
    m.x+=m.vx*cdt;
    m.rot+=m.rotSpd*cdt;
    if(m.x<22||m.x>COMET_ARC_W-22)m.vx*=-1;
    const d=Math.hypot(m.x-ca.x,m.y-ca.y);
    if(d<m.r+shipR){
      if(ca.boostActive>0||ca.overdrive>0){
        ca.shatters++;ca.combo++;ca.bestCombo=Math.max(ca.bestCombo,ca.combo);
        ca.shake=Math.max(ca.shake,6);
        _cometAddScore(110,'💥 ASTEROID SMASH',m.x,m.y-12,'#ff9f1c',true);
        _cometSpawnParticles(m.x,m.y,'#ff9f1c',22,300);
        playCometArcadeSfx('shatter');
        ca.mines.splice(i,1);continue;
      }else{
        _cometTakeDamage(m.kind==='plasma'?'PLASMA MINE':'ASTEROID HIT');
        ca.mines.splice(i,1);continue;
      }
    }else if(!m.grazed&&d<m.r+shipR+24){
      m.grazed=true;ca.grazes++;ca.combo++;ca.bestCombo=Math.max(ca.bestCombo,ca.combo);
      _cometAddScore(55,'⚡ CLOSE GRAZE',m.x,m.y-14,'#ffc53d',false);
      _cometChargeBoost(18);
      _cometSpawnParticles(ca.x,ca.y,'#ffc53d',10,220);
      playCometArcadeSfx('graze',ca.combo);
    }
    if(m.y>COMET_ARC_H+40)ca.mines.splice(i,1);
  }
  // Update Stars & Gems
  for(let i=ca.stars.length-1;i>=0;i--){
    const st=ca.stars[i];
    st.y+=baseFall*cdt;
    if(ca.magnet>0||ca.overdrive>0){
      const dx=ca.x-st.x,dy=ca.y-st.y,dd=Math.hypot(dx,dy);
      if(dd<220&&dd>1){st.x+=(dx/dd)*420*cdt;st.y+=(dy/dd)*420*cdt;}
    }
    if(Math.hypot(st.x-ca.x,st.y-ca.y)<st.r+22){
      ca.combo++;ca.bestCombo=Math.max(ca.bestCombo,ca.combo);
      _cometAddScore(st.gem?70:30,st.gem?'💎 GEM':'★',st.x,st.y-10,st.hex,st.gem);
      _cometChargeBoost(st.gem?16:8);
      _cometSpawnParticles(st.x,st.y,st.hex,st.gem?14:8,200);
      playCometArcadeSfx(st.gem?'gem':'star',ca.combo);
      ca.stars.splice(i,1);continue;
    }
    if(st.y>COMET_ARC_H+30)ca.stars.splice(i,1);
  }
  // Update Pickups
  for(let i=ca.pickups.length-1;i>=0;i--){
    const pk=ca.pickups[i];
    pk.y+=baseFall*0.86*cdt;pk.t+=cdt;
    if(Math.hypot(pk.x-ca.x,pk.y-ca.y)<pk.r+20){
      if(pk.kind==='shield'){ca.shield=true;_cometSpawnPopup(pk.x,pk.y-16,'🛡️ AEGIS SHIELD ON','#38bdf8',true);playCometArcadeSfx('shield');}
      else if(pk.kind==='boost'){_cometChargeBoost(42);_cometSpawnPopup(pk.x,pk.y-16,'⚡ BOOST +42%','#00f5c8',true);playCometArcadeSfx('boost');}
      else if(pk.kind==='magnet'){ca.magnet=8.5;_cometSpawnPopup(pk.x,pk.y-16,'🧲 STAR MAGNET 8s','#a78bfa',true);playCometArcadeSfx('shield');}
      else if(pk.kind==='oneup'){if(ca.lives<ca.maxLives){ca.lives++;_cometSpawnPopup(pk.x,pk.y-16,'❤️ +1 LIFE!','#1ff2a2',true);}else{_cometAddScore(200,'❤️ FULL HULL',pk.x,pk.y-16,'#1ff2a2',true);}playCometArcadeSfx('oneup');}
      _cometSpawnParticles(pk.x,pk.y,pk.col,18,260);
      tactileTick('milestone');
      ca.pickups.splice(i,1);continue;
    }
    if(pk.y>COMET_ARC_H+34)ca.pickups.splice(i,1);
  }
  ca.hudSyncT+=cdt;
  if(ca.hudSyncT>=0.12){ca.hudSyncT=0;_syncCometArcadeHudDom(false);}
}
function _syncCometArcadeHudDom(force=false){
  const ca=_cometArc;
  const set=(id,val)=>{const el=document.getElementById(id);if(el&&el.textContent!==val)el.textContent=val;};
  set('cometHudScore',String(ca.score));
  set('cometHudBest',String(_cometGetBestScore()));
  set('cometHudLives',ca.lives>0?('♥'.repeat(ca.lives)+(ca.shield?' 🛡️':'')):'💀 0');
  const sec=COMET_SECTORS[(ca.level-1)%COMET_SECTORS.length];
  set('cometHudLvl',`S${ca.level} · ${sec.name}`);
  set('cometHudMult',ca.overdrive>0?`🔥 ×${ca.mult*2}`:`×${ca.mult} (${ca.combo})`);
  set('cometHudBoost',ca.overdrive>0?`FEVER ${ca.overdrive.toFixed(1)}s`:`${Math.round(ca.boost)}%`);
  const fill=document.getElementById('cometBoostFill');
  if(fill)fill.style.width=`${Math.max(0,Math.min(100,ca.boost))}%`;
  const bBtn=document.getElementById('cometBoostBtn');
  if(bBtn){
    bBtn.classList.toggle('is-ready',ca.boost>=25&&ca.boostActive<=0&&ca.overdrive<=0);
    bBtn.classList.toggle('is-active',ca.boostActive>0||ca.overdrive>0);
  }
  const bCell=document.getElementById('cometBoostCell');
  if(bCell){
    bCell.classList.toggle('is-hot',ca.boost>=25&&ca.overdrive<=0);
    bCell.classList.toggle('is-overdrive',ca.overdrive>0||ca.boostActive>0);
  }
  const pBtn=document.getElementById('cometPauseBtn');
  if(pBtn&&force){pBtn.textContent=ca.status==='paused'?'▶ Resume':(ca.status==='playing'?'⏸ Pause':'▶ Launch');}
}
function drawCometArcade(cv){
  if(!cv)return;
  const ca=_cometArc,W=COMET_ARC_W,H=COMET_ARC_H;
  const dpr=getOptimalDpr(2);
  const tw=Math.round(W*dpr),th=Math.round(H*dpr);
  if(cv.width!==tw||cv.height!==th){cv.width=tw;cv.height=th;}
  const ctx=cv.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const sec=COMET_SECTORS[(ca.level-1)%COMET_SECTORS.length];
  ctx.save();
  if(ca.shake>0.2&&!state.stillness){
    ctx.translate((Math.random()-0.5)*ca.shake,(Math.random()-0.5)*ca.shake);
  }
  // 1. Deep space nebula gradient
  const bg=ctx.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,sec.bg1);bg.addColorStop(1,sec.bg2);
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const neb=ctx.createRadialGradient(W*0.5,H*0.22,20,W*0.5,H*0.38,W*0.65);
  neb.addColorStop(0,ca.overdrive>0?'rgba(255,197,61,0.22)':`${sec.c1}24`);
  neb.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);
  // 2. Perspective hyperlane grid
  ctx.strokeStyle=ca.overdrive>0?'rgba(255,197,61,0.16)':'rgba(56,189,248,0.09)';
  ctx.lineWidth=1;
  for(let gx=-4;gx<=4;gx++){
    ctx.beginPath();ctx.moveTo(W*0.5+gx*28,0);ctx.lineTo(W*0.5+gx*145,H);ctx.stroke();
  }
  for(let gy=ca.gridOff;gy<H;gy+=44){
    ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(W,gy);ctx.stroke();
  }
  // 3. 3-Layer parallax starfield + warp speedlines
  for(const s of ca.bgStars){
    ctx.fillStyle=`rgba(230,245,255,${s.alpha})`;
    if(ca.boostActive>0||ca.overdrive>0){
      ctx.fillRect(s.x,s.y-s.layer*9,s.size*0.9,s.layer*14);
    }else{
      ctx.fillRect(s.x,s.y,s.size,s.size*(1+ca.level*0.18));
    }
  }
  // 4. Gates
  for(const g of ca.gates){
    if(g.shattered)continue;
    const isRiskSplit=g.kind==='split';
    const barCol=g.kind==='pinch'?'#ff2e63':(g.kind==='moving'?'#a78bfa':(g.kind==='blitz'?'#ff9f1c':sec.c2));
    const drawSeg=(x0,x1,col)=>{
      if(x1-x0<=2)return;
      ctx.fillStyle=`${col}38`;ctx.fillRect(x0,g.y-7,x1-x0,14);
      ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.strokeRect(x0,g.y-7,x1-x0,14);
      ctx.fillStyle='#ffffff';ctx.fillRect(x0,g.y-1.5,x1-x0,3);
    };
    const drawPylon=(px,col)=>{
      ctx.fillStyle=col;ctx.beginPath();ctx.arc(px,g.y,6.5,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#ffffff';ctx.lineWidth=1.6;ctx.stroke();
    };
    if(isRiskSplit){
      const gaps=[{x:g.gx,w:g.gapW,col:sec.c1,lbl:'SAFE'},{x:g.riskGx,w:g.riskW,col:'#ff2e63',lbl:'3× RISK'}].sort((a,b)=>a.x-b.x);
      drawSeg(0,gaps[0].x-gaps[0].w*0.5,barCol);
      drawSeg(gaps[0].x+gaps[0].w*0.5,gaps[1].x-gaps[1].w*0.5,'#ff2e63');
      drawSeg(gaps[1].x+gaps[1].w*0.5,W,barCol);
      for(const gp of gaps){
        drawPylon(gp.x-gp.w*0.5,gp.col);drawPylon(gp.x+gp.w*0.5,gp.col);
        ctx.fillStyle=gp.col;ctx.font='900 10px ui-monospace,monospace';ctx.textAlign='center';
        ctx.fillText(gp.lbl,gp.x,g.y-12);
      }
    }else{
      const lx=Math.max(0,g.gx-g.gapW*0.5),rx=Math.min(W,g.gx+g.gapW*0.5);
      drawSeg(0,lx,barCol);drawSeg(rx,W,barCol);
      drawPylon(lx,barCol);drawPylon(rx,barCol);
      // Center bullseye pip
      ctx.fillStyle='rgba(0,245,200,0.45)';ctx.beginPath();ctx.arc(g.gx,g.y,3.5,0,Math.PI*2);ctx.fill();
    }
  }
  // 5. Mines / Asteroids
  for(const m of ca.mines){
    ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.rot);
    const col=m.kind==='plasma'?'#ff2e63':'#ff9f1c';
    ctx.fillStyle=`${col}30`;ctx.strokeStyle=col;ctx.lineWidth=2.2;
    ctx.beginPath();
    const pts=m.kind==='plasma'?8:7;
    for(let k=0;k<pts;k++){
      const ang=(k/pts)*Math.PI*2;
      const rr=m.r*(k%2===0?1.08:0.72);
      if(k===0)ctx.moveTo(Math.cos(ang)*rr,Math.sin(ang)*rr);
      else ctx.lineTo(Math.cos(ang)*rr,Math.sin(ang)*rr);
    }
    ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(0,0,3.2,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  // 6. Stars & Gems
  for(const st of ca.stars){
    ctx.save();ctx.translate(st.x,st.y);
    ctx.fillStyle=st.hex;ctx.strokeStyle='#ffffff';ctx.lineWidth=1.8;
    ctx.beginPath();
    if(st.gem){
      ctx.moveTo(0,-st.r*1.25);ctx.lineTo(st.r*0.95,0);ctx.lineTo(0,st.r*1.25);ctx.lineTo(-st.r*0.95,0);ctx.closePath();
    }else{
      ctx.arc(0,0,st.r,0,Math.PI*2);
    }
    ctx.fill();ctx.stroke();ctx.restore();
  }
  // 7. Pickups
  for(const pk of ca.pickups){
    ctx.save();ctx.translate(pk.x,pk.y);
    const pulse=1+0.12*Math.sin(pk.t*6);
    ctx.scale(pulse,pulse);
    ctx.fillStyle=`${pk.col}34`;ctx.strokeStyle=pk.col;ctx.lineWidth=2.4;
    ctx.beginPath();ctx.arc(0,0,pk.r,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.font='14px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(pk.ico,0,1);
    ctx.restore();
  }
  // 8. Ship trail ribbon
  for(let i=1;i<ca.trail.length;i++){
    const a=ca.trail[i-1],b=ca.trail[i];
    if(b.a<=0)continue;
    ctx.strokeStyle=b.od?`rgba(255,197,61,${b.a*0.75})`:`rgba(0,245,200,${b.a*0.62})`;
    ctx.lineWidth=(i/ca.trail.length)*(b.od?11:7);
    ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  // 9. Interceptor Starfighter Ship
  const blinkSkip=ca.invuln>0&&ca.boostActive<=0&&ca.overdrive<=0&&(Math.floor(ca.invuln*14)%2===0);
  if(!blinkSkip&&ca.status!=='gameover'){
    ctx.save();ctx.translate(ca.x,ca.y);ctx.rotate(ca.roll);
    // Twin ion flames
    const flLen=(ca.boostActive>0||ca.overdrive>0?28:14)+Math.random()*9;
    ctx.fillStyle=ca.overdrive>0?'#ffc53d':'#38bdf8';
    ctx.beginPath();ctx.moveTo(-7,13);ctx.lineTo(-4,13+flLen);ctx.lineTo(-1,13);ctx.fill();
    ctx.beginPath();ctx.moveTo(1,13);ctx.lineTo(4,13+flLen);ctx.lineTo(7,13);ctx.fill();
    // Delta fuselage
    ctx.fillStyle=ca.overdrive>0?'#ffc53d':(ca.boostActive>0?'#ffffff':'#00f5c8');
    ctx.strokeStyle='#ffffff';ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(0,-20);ctx.lineTo(18,14);ctx.lineTo(7,10);ctx.lineTo(0,15);ctx.lineTo(-7,10);ctx.lineTo(-18,14);
    ctx.closePath();ctx.fill();ctx.stroke();
    // Cockpit canopy
    ctx.fillStyle='#041322';ctx.beginPath();ctx.ellipse(0,-3,3.6,7,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#38bdf8';ctx.beginPath();ctx.ellipse(0,-5,1.8,3.2,0,0,Math.PI*2);ctx.fill();
    // Shield / Overdrive rings
    if(ca.shield){
      ctx.strokeStyle='#38bdf8';ctx.lineWidth=2.4;
      ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.stroke();
    }
    if(ca.overdrive>0||ca.boostActive>0){
      ctx.strokeStyle=ca.overdrive>0?'#ffc53d':'#00f5c8';ctx.lineWidth=2.8;
      ctx.beginPath();ctx.arc(0,0,30,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
  // 10. Particles & Popups
  for(const p of ca.particles){
    ctx.globalAlpha=Math.max(0,p.life/p.maxLife);
    ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
  for(const pp of ca.popups){
    ctx.globalAlpha=Math.max(0,pp.life/pp.maxLife);
    ctx.font=pp.big?'900 15px Inter,sans-serif':'800 12px ui-monospace,monospace';
    ctx.textAlign='center';ctx.fillStyle=pp.col;
    ctx.fillText(pp.txt,pp.x,pp.y);
  }
  ctx.globalAlpha=1;
  // 11. Impact / Overdrive edge flash (safe brief fade)
  if(ca.flash>0.02&&!state.stillness){
    ctx.fillStyle=ca.flashCol;ctx.globalAlpha=ca.flash*0.26;
    ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
  }
  // 12. Ready / Paused / Game Over Console Overlays
  if(ca.status!=='playing'){
    ctx.fillStyle='rgba(3,8,20,0.72)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';
    if(ca.status==='ready'){
      ctx.fillStyle='#00f5c8';ctx.font='900 28px Inter,sans-serif';
      ctx.fillText('☄️ COMET DRIFT GATES: OVERDRIVE',W*0.5,H*0.36);
      ctx.fillStyle='#e2e8f0';ctx.font='700 14px Inter,sans-serif';
      ctx.fillText('Thread laser gates · Graze edges for Boost · Smash barriers in Phase-Boost',W*0.5,H*0.47);
      ctx.fillStyle='#ffc53d';ctx.font='800 13px ui-monospace,monospace';
      ctx.fillText('DRAG / ARROWS / WASD to steer  ·  SPACE / SHIFT / DOUBLE-TAP for PHASE BOOST',W*0.5,H*0.56);
      ctx.fillStyle='#00f5c8';ctx.font='900 16px Inter,sans-serif';
      ctx.fillText('▶ TAP CANVAS OR PRESS LAUNCH TO START',W*0.5,H*0.70);
    }else if(ca.status==='paused'){
      ctx.fillStyle='#38bdf8';ctx.font='900 30px Inter,sans-serif';
      ctx.fillText('⏸ PAUSED',W*0.5,H*0.46);
      ctx.fillStyle='#cbd5e1';ctx.font='700 14px Inter,sans-serif';
      ctx.fillText('Tap canvas or press P / Resume to continue flight',W*0.5,H*0.56);
    }else if(ca.status==='gameover'){
      const gr=_cometGrade(ca.score,ca.level,ca.bestCombo);
      ctx.fillStyle='#ff2e63';ctx.font='900 30px Inter,sans-serif';
      ctx.fillText('HULL BREACHED · GAME OVER',W*0.5,H*0.28);
      ctx.fillStyle='#ffc53d';ctx.font='900 44px ui-monospace,monospace';
      ctx.fillText(`GRADE ${gr}`,W*0.5,H*0.43);
      ctx.fillStyle='#ffffff';ctx.font='800 16px ui-monospace,monospace';
      ctx.fillText(`SCORE ${ca.score}   ·   BEST ${ca.best}   ·   SECTOR ${ca.level}`,W*0.5,H*0.55);
      ctx.fillStyle='#99f6e4';ctx.font='700 13px ui-monospace,monospace';
      ctx.fillText(`PEAK STREAK ×${ca.bestCombo}  ·  BULLSEYES ${ca.perfects}  ·  GRAZES ${ca.grazes}  ·  SHATTERS ${ca.shatters}`,W*0.5,H*0.64);
      ctx.fillStyle='#00f5c8';ctx.font='900 16px Inter,sans-serif';
      ctx.fillText('▶ TAP CANVAS OR PRESS PLAY AGAIN',W*0.5,H*0.78);
    }
  }
  ctx.restore();
}
function getActiveCometCanvas(){
  if(typeof _gamesFsOpen!=='undefined'&&_gamesFsOpen){
    const fsHost=document.getElementById('gamesFsHost');
    const c=fsHost&&fsHost.querySelector('.comet-canvas');
    if(c)return c;
  }
  if(typeof _mdOpenModSheets!=='undefined'&&_mdOpenModSheets.has('games')){
    const mlEl=_mdOpenModSheets.get('games');
    const c=mlEl&&mlEl.querySelector('.comet-canvas');
    if(c)return c;
  }
  if(state.activeTab==='games'&&state.gamesPane==='puzzles'&&state.gamesSub==='comet'){
    const ws=document.getElementById('workspaceHost');
    const c=ws&&ws.querySelector('.comet-canvas');
    if(c)return c;
  }
  return null;
}
function tickAndDrawCometArcade(dt){
  const cv=getActiveCometCanvas()||document.getElementById('cometCanvas');
  if(!cv)return;
  stepCometArcade(dt);
  drawCometArcade(cv);
}
function bindCometArcadeCanvas(){
  const cv=getActiveCometCanvas()||document.getElementById('cometCanvas');
  if(!cv)return;
  const setFromPtr=(e)=>{
    const r=cv.getBoundingClientRect();
    if(!r.width||!r.height)return;
    _cometArc.tx=((e.clientX-r.left)/r.width)*COMET_ARC_W;
    _cometArc.ty=((e.clientY-r.top)/r.height)*COMET_ARC_H;
  };
  cv.onpointerdown=e=>{
    if(e.preventDefault)e.preventDefault();
    const now=Date.now();
    if(_cometArc.status==='ready'||_cometArc.status==='gameover'){resetCometArcade(true);setFromPtr(e);return;}
    if(_cometArc.status==='paused'){_cometArc.status='playing';_syncCometArcadeHudDom(true);requestMainFrameWake();return;}
    if(now-_cometArc.lastTapMs<280&&_cometArc.boost>=25){triggerCometPhaseBoost();}
    _cometArc.lastTapMs=now;
    _cometArc.pointerDown=true;
    setFromPtr(e);
    try{cv.setPointerCapture(e.pointerId);}catch(_){}
  };
  cv.onpointermove=e=>{
    if(!_cometArc.pointerDown&&e.pointerType==='touch')return;
    setFromPtr(e);
  };
  cv.onpointerup=()=>{_cometArc.pointerDown=false;};
  cv.onpointercancel=()=>{_cometArc.pointerDown=false;};
  _syncCometArcadeHudDom(true);
  drawCometArcade(cv);
  if(typeof requestMainFrameWake==='function')requestMainFrameWake();
}
function renderCometArcadeHtml(forLite=false){
  const ca=_cometArc,sec=COMET_SECTORS[(ca.level-1)%COMET_SECTORS.length];
  const best=_cometGetBestScore();
  return `<div class="comet-cab ${ca.expanded?'is-expanded':''}" id="cometArcadeCab" data-no-swipe="1">`
    +`<div class="comet-diff-bar">`
    +`<div class="comet-diff-seg" role="group" aria-label="Comet Drift Difficulty">`
    +Object.values(COMET_DIFF_CFG).map(dc=>`<button type="button" class="comet-diff-btn d-${dc.id} ${ca.diff===dc.id?'active':''}" data-action="d1095" data-a0="${dc.id}" title="${esc(dc.desc)}">${dc.icon} ${dc.label} (${dc.mult}×)</button>`).join('')
    +`</div>`
    +`<div class="row" style="gap:5px">`
    +`<button type="button" class="btn btn-sm btn-primary" id="cometPauseBtn" data-action="d1093">${ca.status==='playing'?'⏸ Pause':(ca.status==='paused'?'▶ Resume':'▶ Launch')}</button>`
    +`<button type="button" class="btn btn-sm" data-action="d1094" title="Restart run">↺ Restart</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1099" title="Launch Full-Screen Arcade Stage">⛶ ${_gamesFsOpen?'OS Full':'Full Screen'}</button>`
    +`</div></div>`
    +`<div class="comet-cab-hud">`
    +`<div class="comet-hud-cell"><span class="comet-hud-lbl">Score</span><span class="comet-hud-val" id="cometHudScore">${ca.score}</span></div>`
    +`<div class="comet-hud-cell"><span class="comet-hud-lbl">Best</span><span class="comet-hud-val" id="cometHudBest">${best}</span></div>`
    +`<div class="comet-hud-cell"><span class="comet-hud-lbl">Hull Lives</span><span class="comet-hud-val" id="cometHudLives">${ca.lives>0?('♥'.repeat(ca.lives)+(ca.shield?' 🛡️':'')):'💀 0'}</span></div>`
    +`<div class="comet-hud-cell"><span class="comet-hud-lbl">Sector</span><span class="comet-hud-val" id="cometHudLvl">S${ca.level} · ${esc(sec.name)}</span></div>`
    +`<div class="comet-hud-cell"><span class="comet-hud-lbl">Combo</span><span class="comet-hud-val" id="cometHudMult">×${ca.mult} (${ca.combo})</span></div>`
    +`<div class="comet-hud-cell" id="cometBoostCell"><span class="comet-hud-lbl">Overdrive</span><span class="comet-hud-val" id="cometHudBoost">${Math.round(ca.boost)}%</span><div class="comet-boost-track"><div class="comet-boost-fill" id="cometBoostFill" style="width:${Math.round(ca.boost)}%"></div></div></div>`
    +`</div>`
    +`<div class="comet-stage-frame"><canvas id="cometCanvas" class="comet-canvas" width="${COMET_ARC_W}" height="${COMET_ARC_H}" aria-label="Comet Drift Gates Overdrive Arcade Canvas"></canvas></div>`
    +`<div class="comet-ctrl-dock">`
    +`<button type="button" class="comet-pad-btn" data-on-pointerdown="d1097" data-pd0="l" data-on-pointerup="d1098" data-pu0="l" data-on-pointercancel="d1098" data-pc0="l" data-on-pointerleave="d1098" data-pl0="l" aria-label="Steer Left">◀ LEFT</button>`
    +`<button type="button" class="comet-pad-btn comet-boost-btn ${ca.boost>=25?'is-ready':''}" id="cometBoostBtn" data-action="d1096">⚡ PHASE BOOST (SPACE)</button>`
    +`<button type="button" class="comet-pad-btn" data-on-pointerdown="d1097" data-pd0="r" data-on-pointerup="d1098" data-pu0="r" data-on-pointercancel="d1098" data-pc0="r" data-on-pointerleave="d1098" data-pl0="r" aria-label="Steer Right">RIGHT ▶</button>`
    +`</div>`
    +`<div class="comet-legend"><span>🎯 <b>Bullseye</b> 2×</span><span>⚡ <b>Graze</b> +Boost</span><span>🔥 <b>Risk Lane</b> 3×</span><span>💥 <b>Phase-Boost</b> Smash Barriers</span><span>🛡️ Shield · 🧲 Magnet · ❤️ 1-UP @ 5k</span></div>`
    +`</div>`;
}


let _gamesFsOpen=false;
const GAMES_FS_TABS=[
  {id:'comet',lbl:'☄️ Comet Drift'},
  {id:'2048',lbl:'🔢 2048'},
  {id:'lights',lbl:'💡 Lights'},
  {id:'memory',lbl:'🎵 Echo'},
  {id:'sudoku',lbl:'🧩 Sudoku'},
  {id:'pong',lbl:'🏓 Pong'}
];
function toggleNativeBrowserFullscreen(){
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement){
      if(document.exitFullscreen)document.exitFullscreen().catch(()=>{});
      else if(document.webkitExitFullscreen)document.webkitExitFullscreen();
    }else{
      const el=document.getElementById('gamesFsOverlay')||document.documentElement;
      if(el.requestFullscreen)el.requestFullscreen().catch(()=>{});
      else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen();
    }
    tactileTick('tap');
  }catch(_){}
}
function bind2048SwipeOn(el){
  if(!el||el._mdSwipeBound)return;
  el._mdSwipeBound=true;
  let sx=0,sy=0,active=false;
  el.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;active=true;},{passive:true});
  el.addEventListener('pointerup',e=>{
    if(!active)return;active=false;
    const dx=e.clientX-sx,dy=e.clientY-sy;
    if(Math.max(Math.abs(dx),Math.abs(dy))<26)return;
    if(Math.abs(dx)>Math.abs(dy))move2048(dx>0?'right':'left');
    else move2048(dy>0?'down':'up');
  },{passive:true});
  el.addEventListener('pointercancel',()=>{active=false;},{passive:true});
}
function toggleGamesFullScreen(force,gameOpt=''){
  const ov=document.getElementById('gamesFsOverlay');
  if(gameOpt&&['2048','lights','memory','sudoku','pong','comet'].includes(gameOpt)){
    state.gamesPane='puzzles';
    state.gamesSub=gameOpt;
  }
  const next=typeof force==='boolean'?force:!_gamesFsOpen;
  if(next===_gamesFsOpen&&(!next||(ov&&ov.classList.contains('open')))){
    if(next)renderGamesFullScreenOverlay();
    return;
  }
  _gamesFsOpen=next;
  if(ov)ov.classList.toggle('open',_gamesFsOpen);
  if(typeof mdLayerSync==='function')mdLayerSync('gamesFs',_gamesFsOpen,'🎮 Full-Screen Games','gamesFsOverlay',()=>toggleGamesFullScreen(false));
  if(typeof _syncBodyModalLock==='function')_syncBodyModalLock();
  if(typeof syncOverlayInertState==='function')syncOverlayInertState();
  tactileTick('tap');
  if(_gamesFsOpen){
    if(state.activeTab==='games')renderWorkspace();
    renderGamesFullScreenOverlay();
    if(typeof requestMainFrameWake==='function')requestMainFrameWake();
    announceSr('Opened Full-Screen Games Stage');
  }else{
    try{
      if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});
      else if(document.webkitFullscreenElement&&document.webkitExitFullscreen)document.webkitExitFullscreen();
    }catch(_){}
    _clearMemTimers();memPlaying=false;
    pongState.keys={u:false,d:false};_cometArc.keys={l:false,r:false,u:false,d:false};
    const host=document.getElementById('gamesFsHost');
    if(host)host.innerHTML='';
    if(typeof _wsLastHtml!=='undefined')_wsLastHtml='';
    saveState(false);
    renderWorkspace();
    if(typeof requestMainFrameWake==='function')requestMainFrameWake();
    announceSr('Exited Full-Screen Games Stage');
  }
}
function switchGamesFsTab(gameId){
  _clearMemTimers();memPlaying=false;
  if(gameId!=='pong')pausePongIfPlaying();else if(pongState.keys){pongState.keys={u:false,d:false};}
  _cometArc.keys={l:false,r:false,u:false,d:false};
  if(gameId==='lounge'){
    toggleGamesFullScreen(false);
    toggleLounge(true);
    return;
  }
  if(!['2048','lights','memory','sudoku','pong','comet'].includes(gameId))return;
  state.gamesPane='puzzles';
  state.gamesSub=gameId;
  tactileTick('tap');
  saveState(false);
  renderGamesFullScreenOverlay();
  if(typeof requestMainFrameWake==='function')requestMainFrameWake();
}
function renderGamesFullScreenOverlay(){
  const host=document.getElementById('gamesFsHost');
  if(!host||!_gamesFsOpen)return;
  const g=['2048','lights','memory','sudoku','pong','comet'].includes(state.gamesSub)?state.gamesSub:'comet';
  const gc=getCompState();
  const isComp=isCompetitiveMode();
  const compStrip=`<div class="games-fs-comp-strip">`
    +`<div class="row" style="gap:6px">`
    +`<button type="button" class="btn btn-sm ${!isComp?'btn-primary':''}" data-action="d456">Normal</button>`
    +`<button type="button" class="btn btn-sm ${isComp?'btn-warm':''}" data-action="d457">🏆 Competitive</button>`
    +(isComp?`<span class="badge b-accent mono" data-fs-comp="run">Run: ${gc.runScores[g]||0}</span><span class="badge b-warm mono" data-fs-comp="best">Best: ${gc.highScores[g]||0}</span><span class="badge b-green mono" data-fs-comp="streak">Streak ×${gc.streak||0}</span>`:`<span style="font-size:11.6px;color:var(--text-muted)">Switch to Competitive for live score multipliers &amp; streak leaderboards</span>`)
    +`</div>`
    +`<div class="row" style="gap:5px">`
    +(isComp?`<span class="badge b-indigo mono">Tier ${gc.tier||1}</span>`:'')
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1102" data-a0="lounge" title="Open Full-Screen AV Detox Lounge">🌌 AV Lounge</button>`
    +`</div></div>`;
  const bodyHtml=(g==='pong'?`<div class="games-fs-pong-wrap">${renderPuzzleGameBodyHtml('pong',true)}</div>`:renderPuzzleGameBodyHtml(g,true));
  const natFs=!!(document.fullscreenElement||document.webkitFullscreenElement);
  host.innerHTML=`<div class="games-fs-bar">`
    +`<div class="games-fs-tabs" role="tablist" aria-label="Full-Screen Game Selector">`
    +GAMES_FS_TABS.map(t=>`<button type="button" role="tab" aria-selected="${g===t.id?'true':'false'}" class="games-fs-tab ${g===t.id?'active':''}" data-action="d1102" data-a0="${t.id}">${t.lbl}</button>`).join('')
    +`</div>`
    +`<div class="games-fs-acts">`
    +`<button type="button" data-qn-btn="full" class="btn btn-sm qn-toggle-btn ${isQuietNightMode()?'is-on':''}" aria-pressed="${isQuietNightMode()?'true':'false'}" data-action="d11" title="Quiet / Night Mode">${isQuietNightMode()?'🌙 Quiet ON':'🌙 Quiet'}</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1103" title="Toggle native OS/browser fullscreen">${natFs?'🗗 Windowed':'⛶ OS Full'}</button>`
    +`<button type="button" class="btn btn-sm btn-rose" data-action="d1101">✕ Exit</button>`
    +`</div></div>`
    +`<div class="games-fs-body"><div class="games-fs-stage">${compStrip}${bodyHtml}</div></div>`;
  if(g==='comet'){bindCometArcadeCanvas();}
  else if(g==='pong'){bindPongCanvas();}
  else if(g==='2048'){bind2048SwipeOn(document.getElementById('gamesFs2048Board'));}
}

function bindPongCanvas(){
  const cv=getActivePongCanvas()||document.getElementById('pongCanvas');
  if(!cv)return;
  const movePaddle=e=>{
    const r=cv.getBoundingClientRect();
    if(!r.height)return;
    const cfg=getPongCfg();
    const ny=Math.max(0,Math.min(PONG_H-cfg.pH,((e.clientY-r.top)/r.height)*PONG_H-cfg.pH*0.5));
    pongState.py=ny;
  };
  cv.onpointerdown=e=>{
    if(e.preventDefault)e.preventDefault();
    if(pongState.status==='over'){resetPongMatch(true);return;}
    movePaddle(e);
    pongState.pyPrev=pongState.py;pongState.pyVel=0;
    pongState.ptrId=e.pointerId;
    try{if(cv.setPointerCapture)cv.setPointerCapture(e.pointerId);}catch(_){}
    if(pongState.status==='paused'){togglePongPause();}
    else if(pongState.status==='serve'){pongState.serveTimer=0;pongState.status='playing';syncPongHudDom();}
    if(typeof requestMainFrameWake==='function')requestMainFrameWake();
  };
  cv.onpointermove=e=>{
    if(pongState.status==='paused'||pongState.status==='over')return;
    if(e.pointerType==='touch'&&pongState.ptrId!==null&&e.pointerId!==pongState.ptrId)return;
    if(e.pointerType==='touch'&&pongState.ptrId===null)return;
    movePaddle(e);
  };
  const endPtr=e=>{
    if(pongState.ptrId===e.pointerId){
      pongState.ptrId=null;
      try{if(cv.releasePointerCapture)cv.releasePointerCapture(e.pointerId);}catch(_){}
    }
  };
  cv.onpointerup=endPtr;
  cv.onpointercancel=endPtr;
  syncPongHudDom();
  drawPongFrame(cv,performance.now(),0.016,false);
  if(typeof requestMainFrameWake==='function')requestMainFrameWake();
}
const CARTO_COORDS={orbit:{x:380,y:76,icon:'🧭',short:'Focus'},today:{x:380,y:175,icon:'☀️',short:'Today'},calendar:{x:155,y:88,icon:'📅',short:'Calendar'},money:{x:135,y:268,icon:'💷',short:'Wealth'},studio:{x:605,y:88,icon:'🎨',short:'Notes & Art'},games:{x:635,y:268,icon:'🎮',short:'Games'},audio:{x:380,y:302,icon:'📻',short:'Audio'}};const CARTO_LINKS=[['today','calendar'],['today','money'],['today','studio'],['today','games'],['today','audio'],['calendar','money'],['studio','games'],['games','audio']];let carto=(()=>{const base={minimapOpen:false,heat:{today:1,calendar:0,money:0,studio:0,games:0,audio:0},edges:{},trail:['today'],history:[{tab:'today',sub:''}],histIdx:0,activities:[{ts:Date.now(),tab:'today',label:'Entered MORNDEL'}],totalInteractions:1,activeLandmark:'Overview'};try{const p=JSON.parse(localStorage.getItem(CARTO_KEY)||'null');if(p&&p.heat)return Object.assign(base,p);}catch(e){}
return base;})();function saveCarto(){try{localStorage.setItem(CARTO_KEY,JSON.stringify(carto));}catch(e){}}
function getActiveSubLabel(t){if(t==='today')return({desk:`Today Desk (${state.wmCount}/9)`,pacts:'Habit Pacts',pulse:'Pulse Feed',body:'Body & Mind'})[state.todaySub||'desk']||`Today Desk (${state.wmCount}/9)`;if(t==='money')return({cashflow:'Cash Flow',tickers:'Live Rates',debt:'Debt Planner',invest:'Investing',pie:'Portfolio Pie',pardner:'Pardner Circle'})[state.moneySub]||'Cash Flow & Wealth';if(t==='studio')return({notepad:'Notepad',mindmap:'Visual Mind Map',sketch:'Sketch Studio'})[state.studioSub]||'Notepad';if(t==='games')return (state.gamesPane==='puzzles')?(({'2048':'2048',lights:'Lights',memory:'Echo Memory',sudoku:'Sudoku',pong:'Pong',comet:'Comet Drift: Overdrive'})[state.gamesSub]||'Quick Games'):'Detox Lounge & Optics';if(t==='audio')return({radio:'Radio',search:'Search',local:'My Music',comms:'Emergency / Family & Community Comms',synth:'Pro Synth & Alarms',eq:'Sound & EQ'})[state.audioSub]||state.audioSub;if(t==='calendar')return state.calendar.sub==='alarms'?'Alarms':`Month View · ${state.calendar.horizon}d`;return `Quick Notes (${state.wmCount}/9)`;}
function logCartoActivity(label,tabOverride){const t=tabOverride||state.activeTab;carto.heat[t]=(carto.heat[t]||0)+1;carto.totalInteractions=(carto.totalInteractions||0)+1;carto.activities.unshift({ts:Date.now(),tab:t,label:String(label||'Action')});carto.activities=carto.activities.slice(0,18);saveCarto();renderSpatialCompass();if(carto.minimapOpen)renderCartoMinimap();}
function navigateTo(tabId,opts={}){_captureActiveScrollPosition();collapseGreetingBox();const prev=state.activeTab,oldI=SPACES.findIndex(s=>s.id===prev),newI=SPACES.findIndex(s=>s.id===tabId);if(newI<0)return;if(typeof closeGentleHelp==='function')closeGentleHelp();tactileTick('nav');if(tabId!=='today'||(opts.sub&&opts.sub!=='body'))stopBodyMindTimers();if(typeof pausePongIfPlaying==='function'&&(tabId!=='games'||(opts.sub&&opts.sub!=='pong'&&opts.sub!=='puzzles')))pausePongIfPlaying();if(opts.sub){if(tabId==='today'){state.todaySub=opts.sub;if(opts.sub==='pulse')_pulseViewOpenedAt=Date.now();}if(tabId==='money')state.moneySub=opts.sub;if(tabId==='studio')state.studioSub=opts.sub;if(tabId==='games'){if(opts.sub==='lounge'||opts.sub==='puzzles')state.gamesPane=opts.sub;else if(['2048','lights','memory','sudoku','pong','comet'].includes(opts.sub)){state.gamesPane='puzzles';state.gamesSub=opts.sub;}}if(tabId==='audio')state.audioSub=opts.sub;if(tabId==='calendar')state.calendar.sub=opts.sub;}
state.activeTab=tabId;if(prev&&prev!==tabId){const k=[prev,tabId].sort().join('--');carto.edges[k]=(carto.edges[k]||0)+1;}
if(!opts.skipHistory){const entry={tab:tabId,sub:opts.sub||''};carto.history=carto.history.slice(0,carto.histIdx+1);const last=carto.history[carto.history.length-1];if(!last||last.tab!==entry.tab||last.sub!==entry.sub){carto.history.push(entry);if(carto.history.length>30)carto.history.shift();carto.histIdx=carto.history.length-1;}}
carto.trail.push(tabId);carto.trail=carto.trail.slice(-10);logCartoActivity(`Entered ${SPACES[newI].label}`,tabId);saveState();if(typeof MD_REACTIVE==='object')MD_REACTIVE.activeTab(tabId);if(!state.stillness&&!isEcoPowerActive()&&prev!==tabId&&typeof document.startViewTransition==='function'){try{document.startViewTransition(()=>renderAll());}catch(_){renderAll();}}else{renderAll();}const host=document.getElementById('workspaceHost');if(host&&!state.stillness&&prev!==tabId){const dirCls=(opts.dir||(newI>oldI?'r':'l'))==='r'?'stage-slide-r':'stage-slide-l';host.classList.remove('stage-slide-l','stage-slide-r');requestAnimationFrame(()=>host.classList.add(dirCls));}
if(tabId==='audio'&&(state.audioSub||'radio')==='radio'&&_radioLastWindowScrollY>0){window.scrollTo(0,_radioLastWindowScrollY);}else{window.scrollTo({top:0,behavior:state.stillness?'auto':'smooth'});}}
const COCKPIT_HUBS=[{id:'orbit',label:'🧭 Focus'},{id:'sound',label:'🎧 Audio'},{id:'today',label:'🧠 Plan'},{id:'studio',label:'🎨 Studio'},{id:'reset',label:'🌿 Reset'},{id:'games',label:'🎮 Games'},{id:'money',label:'💷 Money'}];
function getActiveCockpitHubs(){const hid=Array.isArray(state.hiddenHubs)?state.hiddenHubs:[];return COCKPIT_HUBS.filter(h=>h.id==='today'||h.id==='sound'||!hid.includes(h.id));}
function stepSpace(d){const vis=getActiveCockpitHubs();if(vis.length<=1)return;const cur=getActiveCalmHub();const i=vis.findIndex(h=>h.id===cur);const next=vis[((i<0?0:i)+(Number(d)||1)+vis.length)%vis.length];if(next)navigateToCalmHub(next.id);}
function navHistoryStep(d){const t=carto.histIdx+d;if(t<0||t>=carto.history.length)return;carto.histIdx=t;navigateTo(carto.history[t].tab,{sub:carto.history[t].sub,skipHistory:true,dir:d>0?'r':'l'});}
function initSwipeEngine(){let sx=0,sy=0,st=0,locked=false,active=false;const wL=document.getElementById('swipeWingLeft'),wR=document.getElementById('swipeWingRight');const isScrollableHoriz=el=>{let cur=el;while(cur&&cur!==document.body&&cur!==document.documentElement){if(cur.scrollWidth>cur.clientWidth+4)return true;cur=cur.parentElement;}return false;};const ignore=el=>!!(el&&el.closest&&(el.closest('canvas, input, textarea, select, label, button, a, summary, details, .table-wrap, .qa-table-wrap, .cf-ledger, .cf-entry, .cf-toolbar, .db-list, .db-card, .db-controls, .cal-grid, .daw-track-list, .daw-steps-grid, .mindmap-stage, .board-2048, .board-5x5, .board-3x3, .board-4x4, .modal, #timerToolDock, #loungeOverlay, #studioFsOverlay, .roll-viewport, [data-no-swipe]')||isScrollableHoriz(el)));document.addEventListener('touchstart',e=>{if(e.touches.length!==1||ignore(e.target)){active=false;return;}const t0=e.touches[0];const vw=window.innerWidth||360,vh=window.innerHeight||640;if(t0.clientX<36||t0.clientX>vw-36||t0.clientY<32||t0.clientY>vh-36){active=false;return;}sx=t0.clientX;sy=t0.clientY;st=performance.now();locked=false;active=true;const visH=getActiveCockpitHubs(),curH=getActiveCalmHub(),i=Math.max(0,visH.findIndex(h=>h.id===curH));const lLbl=document.getElementById('swipeWingLeftLbl'),rLbl=document.getElementById('swipeWingRightLbl');if(lLbl)lLbl.textContent=visH[(i-1+visH.length)%visH.length].label;if(rLbl)rLbl.textContent=visH[(i+1)%visH.length].label;},{passive:true});document.addEventListener('touchmove',e=>{if(!active||e.touches.length!==1)return;const dx=e.touches[0].clientX-sx,dy=e.touches[0].clientY-sy;if(!locked){if(Math.abs(dy)>12&&Math.abs(dy)*1.2>=Math.abs(dx)){active=false;return;}if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)*2.1)locked=true;else return;}const armed=Math.abs(dx)>=96;if(dx>0){wL.classList.add('visible');wL.classList.toggle('armed',armed);wR.classList.remove('visible','armed');}else{wR.classList.add('visible');wR.classList.toggle('armed',armed);wL.classList.remove('visible','armed');}},{passive:true});document.addEventListener('touchend',e=>{wL.classList.remove('visible','armed');wR.classList.remove('visible','armed');if(!active||!locked){active=false;return;}const dx=(e.changedTouches[0]?.clientX??sx)-sx,vel=Math.abs(dx)/Math.max(1,performance.now()-st);active=false;locked=false;if(Math.abs(dx)>=96||(Math.abs(dx)>=68&&vel>0.65))stepSpace(dx<0?1:-1);},{passive:true});}
function buildCartographicSvg(compact){const cf=computeCashflowMetrics(),maxH=Math.max(1,...Object.values(carto.heat));const meta={today:`Notes ${state.wmCount}/9`,calendar:`${getSyncedCalendarEntries().length} synced`,money:`Health ${cf.healthScore} · ${state.displayCurrency}`,studio:`${state.notes.length} notes · ${state.mindMap.nodes.length} nodes`,games:`5+5 playable`,audio:isAnyAudioLive()?'LIVE':'Standby'};const edges=CARTO_LINKS.map(([a,b])=>{const p1=CARTO_COORDS[a],p2=CARTO_COORDS[b],w=carto.edges[[a,b].sort().join('--')]||0,mx=(p1.x+p2.x)/2,my=(p1.y+p2.y)/2-14;return `<path d="M${p1.x},${p1.y} Q${mx},${my} ${p2.x},${p2.y}" fill="none" stroke="${w>0?'var(--accent)':'var(--text-soft)'}" stroke-opacity="${w>0?Math.min(0.9,0.38+w*0.14):0.2}" stroke-width="${Math.min(6,1.5+w*0.9)}" ${w===0?'stroke-dasharray="4 4"':''}/>`;}).join('');const nodes=Object.entries(CARTO_COORDS).map(([id,p])=>{const here=state.activeTab===id,hr=(carto.heat[id]||0)/maxH,r=compact?(here?26:21):(here?32:25);return `<g class="carto-node" data-action="d190" data-a0="${esc(id)}"><circle cx="${p.x}" cy="${p.y}" r="${(30+hr*26).toFixed(1)}" fill="var(--accent)" fill-opacity="${(0.06+hr*0.2).toFixed(2)}"/>${here?`<circle class="carto-pulse" cx="${p.x}" cy="${p.y}" r="${r}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>`:''}<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${here?'var(--accent)':'var(--elev)'}" stroke="${here?'#fff':'var(--accent)'}" stroke-width="${here?2.8:1.8}"/><text x="${p.x}" y="${p.y+6}" text-anchor="middle" font-size="19">${p.icon}</text>${!compact?`<text x="${p.x}" y="${p.y+r+17}" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="800">${p.short}</text><text x="${p.x}" y="${p.y+r+32}" text-anchor="middle" fill="var(--accent)" font-size="10.5" font-weight="700">${esc(meta[id])}</text>`:''}</g>`;}).join('');return `<svg class="carto-svg" viewBox="0 0 760 360" role="img" aria-label="MORNDEL App Map">${edges}${nodes}</svg>`;}
function toggleCartoMinimap(force){carto.minimapOpen=typeof force==='boolean'?force:!carto.minimapOpen;saveCarto();document.getElementById('cartoMinimapDock').classList.toggle('open',carto.minimapOpen);if(carto.minimapOpen)renderCartoMinimap();renderSpatialCompass();}
function renderCartoMinimap(){document.getElementById('cartoMinimapSvgHost').innerHTML=buildCartographicSvg(true);document.getElementById('minimapPosText').textContent=CARTO_COORDS[state.activeTab]?.short||state.activeTab;document.getElementById('minimapActText').textContent=`${carto.totalInteractions} acts`;}
function openCartographicAtlas(){openModal(`<div class="between mb-10"><div><div class="card-title">🧭 App Map</div><div class="card-sub">Your entire workspace in one view — tap any space node to jump directly.</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" data-action="d191">🗺 ${carto.minimapOpen?'Hide':'Pin'} Radar</button><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div></div>${buildCartographicSvg(false)}<div class="row mt-10 mb-10" style="font-size:12px"><b style="color:var(--text-muted)">Trail:</b> ${carto.trail.slice(-6).map(id=>`<span class="badge b-muted">${CARTO_COORDS[id]?.icon||''} ${CARTO_COORDS[id]?.short||id}</span>`).join(' → ')}</div><div class="between mb-10"><span style="font-size:11.5px;font-weight:800;color:var(--text-muted);text-transform:uppercase">Recent Activity</span><button type="button" class="btn btn-sm btn-ghost" data-action="d192">↺ Reset</button></div><div class="stack" style="gap:5px;max-height:140px;overflow-y:auto">${carto.activities.slice(0,10).map(a=>`<div class="item-row" style="padding:6px 10px;font-size:12px"><span>${CARTO_COORDS[a.tab]?.icon||'•'} ${esc(a.label)}</span><span class="mono" style="font-size:10.5px;color:var(--text-muted)">${new Date(a.ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</span></div>`).join('')}</div>`);}
function getActiveCalmHub(){
const t=state.activeTab||'today';
if(t==='orbit')return 'orbit';
if(t==='audio')return 'sound';
if(t==='today'&&(state.todaySub==='body'||state.todaySub==='pulse'||state.todaySub==='lounge'))return 'reset';
if(t==='today'||t==='calendar')return 'today';
if(t==='studio')return 'studio';
if(t==='games')return 'games';
if(t==='money')return 'money';
return 'today';
}
let _focusPrevView=null;
function _captureNormalViewForFocus(){
const tab=(state.activeTab&&state.activeTab!=='orbit')?state.activeTab:'today';
let sub='';
if(tab==='today')sub=state.todaySub||'desk';
else if(tab==='calendar')sub=state.calendar?.sub||'calendar';
else if(tab==='audio')sub=state.audioSub||'radio';
else if(tab==='studio')sub=state.studioSub||'notepad';
else if(tab==='games')sub=state.gamesPane==='puzzles'?(state.gamesSub||'2048'):'lounge';
else if(tab==='money')sub=state.moneySub||'cashflow';
return{tab,sub};
}
function toggleFocusModeHub(){
if(state.activeTab==='orbit'){
const prev=(_focusPrevView&&_focusPrevView.tab&&_focusPrevView.tab!=='orbit')?_focusPrevView:((state._focusPrevView&&state._focusPrevView.tab&&state._focusPrevView.tab!=='orbit')?state._focusPrevView:{tab:'today',sub:'desk'});
navigateTo(prev.tab,prev.sub?{sub:prev.sub}:{});
showToast('✓ Normal Mode');
return;
}
_focusPrevView=_captureNormalViewForFocus();
state._focusPrevView=_focusPrevView;
state.v29OrbitOpen=true;
navigateTo('orbit');
showToast('🧭 Focus Mode ON — tap Focus again for Normal Mode');
}
function navigateToCalmHub(hubId){
if(hubId==='you'){openYouSanctuaryModal();return;}
if(hubId==='orbit'){toggleFocusModeHub();return;}
if(hubId==='sound'){navigateTo('audio');return;}
if(hubId==='today'){
if(state.activeTab==='today'&&(state.todaySub==='body'||state.todaySub==='pulse'||state.todaySub==='lounge')){state.todaySub='desk';}
navigateTo('today',{sub:'desk'});return;
}
if(hubId==='studio'||hubId==='mind'){navigateTo('studio',{sub:state.studioSub||'notepad'});return;}
if(hubId==='reset'){
const curReset=(state.activeTab==='today'&&(state.todaySub==='body'||state.todaySub==='pulse'||state.todaySub==='lounge'))?state.todaySub:'body';
navigateTo('today',{sub:curReset});return;
}
if(hubId==='games'){navigateTo('games',{sub:state.gamesPane==='puzzles'?(state.gamesSub||'2048'):'lounge'});return;}
if(hubId==='money'||hubId==='vault'){navigateTo('money',{sub:state.moneySub||'cashflow'});return;}
navigateTo('audio');
}
function getCalmHubSubTabs(hubId){
const t=state.activeTab||'audio',inLite=isLiteMode();
if(hubId==='sound'){
const cur=state.audioSub||'radio';
return{cur,items:inLite?[
{id:'radio',tab:'audio',sub:'radio',label:'📻 Radio'},
{id:'lounge',tab:'audio',sub:'lounge',label:'🌌 Lounge'},
{id:'search',tab:'audio',sub:'search',label:'🔍 Search'},
{id:'local',tab:'audio',sub:'local',label:`🎵 Music${localTracks.length?` (${localTracks.length})`:''}`},
{id:'comms',tab:'audio',sub:'comms',label:'📡 Comms'}
]:[
{id:'radio',tab:'audio',sub:'radio',label:'📻 Radio'},
{id:'lounge',tab:'audio',sub:'lounge',label:'🌌 Detox Lounge'},
{id:'search',tab:'audio',sub:'search',label:'🔍 Search'},
{id:'local',tab:'audio',sub:'local',label:`🎵 Music${localTracks.length?` (${localTracks.length})`:''}`},
{id:'synth',tab:'audio',sub:'synth',label:'🎹 AI Studio'},
{id:'eq',tab:'audio',sub:'eq',label:'🎛️ Sound EQ'},
{id:'comms',tab:'audio',sub:'comms',label:'📡 Comms'}
]};
}
if(hubId==='today'){
const cur=(t==='calendar')?(state.calendar.sub==='alarms'?'alarms':'calendar'):(state.todaySub==='pacts'?'pacts':'desk');
const alCnt=(state.alarms||[]).filter(a=>a&&a.enabled&&(!a.date||a.date>=todayISO())).length;
return{cur,items:inLite?[
{id:'desk',tab:'today',sub:'desk',label:'🧠 Memory & Plan'},
{id:'calendar',tab:'calendar',sub:'calendar',label:'📅 Calendar'},
{id:'alarms',tab:'calendar',sub:'alarms',label:`⏰ Alarms${alCnt?` (${alCnt})`:''}`}
]:[
{id:'desk',tab:'today',sub:'desk',label:'🧠 Memory & Plan'},
{id:'calendar',tab:'calendar',sub:'calendar',label:'📅 Calendar'},
{id:'alarms',tab:'calendar',sub:'alarms',label:`⏰ Alarms${alCnt?` (${alCnt})`:''}`},
{id:'pacts',tab:'today',sub:'pacts',label:'🤝 Habits'}
]};
}
if(hubId==='studio'||hubId==='mind'){
const cur=state.studioSub||'notepad';
return{cur,items:[
{id:'notepad',tab:'studio',sub:'notepad',label:'📝 Notes'},
{id:'mindmap',tab:'studio',sub:'mindmap',label:'🕸 Ideas'},
{id:'sketch',tab:'studio',sub:'sketch',label:'✏️ Draw'}
]};
}
if(hubId==='reset'){
const cur=['body','pulse','lounge'].includes(state.todaySub)?state.todaySub:'body';
return{cur,items:[
{id:'body',tab:'today',sub:'body',label:'🧘 Body'},
{id:'pulse',tab:'today',sub:'pulse',label:'🫂 Check-In'},
{id:'lounge',tab:'today',sub:'lounge',label:'🌌 Relax'}
]};
}
if(hubId==='games'){
const cur=(state.gamesPane==='puzzles')?(state.gamesSub||'2048'):'lounge';
return{cur,items:[
{id:'lounge',tab:'games',sub:'lounge',label:'🌌 AV Lounge'},
{id:'2048',tab:'games',sub:'2048',label:'🔢 2048'},
{id:'lights',tab:'games',sub:'lights',label:'💡 Lights'},
{id:'memory',tab:'games',sub:'memory',label:'🎵 Echo'},
{id:'sudoku',tab:'games',sub:'sudoku',label:'🧩 Sudoku'},
{id:'pong',tab:'games',sub:'pong',label:'🏓 Pong'},
{id:'comet',tab:'games',sub:'comet',label:'☄️ Comet Drift'}
]};
}
if(hubId==='money'||hubId==='vault'){
const cur=state.moneySub||'cashflow';
return{cur,items:inLite?[
{id:'cashflow',tab:'money',sub:'cashflow',label:'💷 Daily Money'},
{id:'tickers',tab:'money',sub:'tickers',label:'📊 Rates'},
{id:'pardner',tab:'money',sub:'pardner',label:'🤝 Pardner'}
]:[
{id:'cashflow',tab:'money',sub:'cashflow',label:'💷 Daily Money'},
{id:'debt',tab:'money',sub:'debt',label:'🛡️ Debt'},
{id:'pardner',tab:'money',sub:'pardner',label:'🤝 Pardner'},
{id:'tickers',tab:'money',sub:'tickers',label:'📊 Rates'},
{id:'invest',tab:'money',sub:'invest',label:'📈 Savings'},
{id:'pie',tab:'money',sub:'pie',label:'🥧 Budget'}
]};
}
return null;
}
function renderNavs(){
try{if(typeof reconcilePriorityNowAutoSync==='function'&&!_pnowBootSynced){_pnowBootSynced=true;reconcilePriorityNowAutoSync({silent:true});}}catch(e){}
try{if(typeof syncPriorityNowTopBtn==='function')syncPriorityNowTopBtn();}catch(e){}
const activeHub=getActiveCalmHub();
const _inFocusMode=(activeHub==='orbit');
document.documentElement.setAttribute('data-space',activeHub==='reset'?'reset':(state.activeTab||'today'));
document.body.classList.toggle('focus-mode-active',_inFocusMode);
const cf=computeCashflowMetrics(),intel=computeApexIntelligence();
const nxtAl=getNextArmedAlarm(),audLive=isAnyAudioLive();
const _hiddenHubs=Array.isArray(state.hiddenHubs)?state.hiddenHubs:[];
const hubs=[
{id:'orbit',icon:'🧭',label:'Focus',pill:_inFocusMode?'ON':'OFF',light:_inFocusMode?'live':'idle',isToggle:true},
{id:'sound',icon:'🎧',label:'Audio',pill:audLive?'LIVE':(loungeOpen?'AV':''),light:audLive?'live':(loungeOpen?'active':'idle')},
{id:'today',icon:'🧠',label:'Plan',pill:intel.openCount>0?`${intel.openCount}`:'',light:alarmRinging?'alert':(intel.openCount>0?'active':'live')},
{id:'studio',icon:'🎨',label:'Studio',pill:state.notes.length>0?`${state.notes.length}`:'',light:'idle'},
{id:'reset',icon:'🌿',label:'Reset',pill:'',light:loungeOpen?'active':'live'},
{id:'games',icon:'🎮',label:'Games',pill:loungeOpen?'AV':'',light:loungeOpen?'active':'idle'},
{id:'money',icon:'💷',label:'Money',pill:(cf.netThisMonth<0||intel.dueCount>0)?'!':`${cf.healthScore}`,light:(cf.netThisMonth<0||intel.dueCount>0)?'alert':(intel.alertCount>0?'heads-up':'live')}
].filter(h=>h.id==='today'||h.id==='sound'||!_hiddenHubs.includes(h.id)||activeHub===h.id);
const _focBtn=document.getElementById('focusTabToggleBtn');
if(_focBtn){_focBtn.setAttribute('aria-pressed',_inFocusMode?'true':'false');const _fDot=document.getElementById('focusTabDot'),_fLbl=document.getElementById('focusTabToggleLbl');if(_fDot)_fDot.className=`sig-light ${_inFocusMode?'live':'idle'}`;if(_fLbl)_fLbl.textContent=_inFocusMode?'🧭 Focus: On':'🧭 Focus: Off';}
const _inLite=isLiteMode();
const dn=document.getElementById('dockNav');
if(dn){
setTranslatedHtml(dn,hubs.map(h=>{
const isAct=activeHub===h.id;
const btnTitle=h.isToggle?(isAct?'Focus Mode ON — Click to return to Normal Mode':'Focus Mode OFF — Click to enter Focus Mode'):h.label;
const ariaAttr=h.isToggle?`aria-pressed="${isAct?'true':'false'}"`:(isAct?'aria-current="page"':'');
if(_inLite){
return `<button type="button" class="v7-rail-btn ${isAct?'active':''}" ${ariaAttr} data-action="d969" data-a0="${h.id}" title="${btnTitle}"><span class="row" style="gap:12px;flex-wrap:nowrap;min-width:0"><span style="font-size:22px">${h.icon}</span><span class="v20-rail-lbl" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${h.label}</span></span>${h.isToggle?`<span class="v36-focus-pill ${isAct?'on':''}" data-no-i18n="1">${isAct?'ON':'OFF'}</span>`:''}</button>`;
}
if(h.isToggle){
return `<button type="button" class="v7-rail-btn ${isAct?'active':''}" ${ariaAttr} data-action="d969" data-a0="${h.id}" title="${btnTitle}"><span class="row" style="gap:9px;flex-wrap:nowrap;min-width:0"><span>${h.icon}</span><span class="v20-rail-lbl" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${h.label}</span></span><span class="row v20-rail-meta" style="gap:5px;flex-shrink:0"><span class="v36-focus-pill ${isAct?'on':''}" data-no-i18n="1">${isAct?'ON':'OFF'}</span></span></button>`;
}
return `<button type="button" class="v7-rail-btn ${isAct?'active':''}" ${ariaAttr} data-action="d969" data-a0="${h.id}" title="${btnTitle}"><span class="row" style="gap:9px;flex-wrap:nowrap;min-width:0"><span>${h.icon}</span><span class="v20-rail-lbl" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${h.label}</span></span><span class="row v20-rail-meta" style="gap:5px;flex-shrink:0"><span class="sig-light ${h.light}" aria-hidden="true"></span>${h.pill?`<span class="dock-pill mono">${h.pill}</span>`:''}</span></button>`;
}).join(''));
}
const mb=document.getElementById('mobileBar');
if(mb){
mb.style.gridTemplateColumns=`repeat(${hubs.length},minmax(0,1fr))`;
setTranslatedHtml(mb,hubs.map(h=>{
const isAct=activeHub===h.id;
const ariaAttr=h.isToggle?`aria-pressed="${isAct?'true':'false'}"`:(isAct?'aria-current="page"':'');
return `<button type="button" class="mb-btn ${isAct?'active':''}" ${ariaAttr} data-action="d969" data-a0="${h.id}"><span style="font-size:${_inLite?'21px':'17px'}">${h.icon}</span><span>${h.label}</span></button>`;
}).join(''));
}
}
function renderSpatialCompass(){
const host=document.getElementById('spatialCompassBar');
if(!host)return;
const hub=getActiveCalmHub();
const cfg=getCalmHubSubTabs(hub);
const layerCnt=typeof _mdLayerStack!=='undefined'?_mdLayerStack.length:0;
if(!cfg){host.style.display='none';return;}
host.style.display='';
const subsHtml=`<div class="v7-orient-subs" role="tablist" aria-label="Section views">${cfg.items.map(it=>`<button type="button" role="tab" aria-selected="${cfg.cur===it.id?'true':'false'}" class="v7-sub-chip ${cfg.cur===it.id?'active':''}" data-action="d194" data-a0="${esc(it.tab)}" data-a1="${esc(it.sub)}">${it.label}</button>`).join('')}</div>`;
const tier2Html=cfg.tier2?`<div class="gl-tier2-wrap"><div class="gl-tier2-bar" role="tablist" aria-label="Quick Games selector">${cfg.tier2.items.map(([k,l])=>`<button type="button" role="tab" aria-selected="${cfg.tier2.cur===k?'true':'false'}" class="v7-sub-chip ${cfg.tier2.cur===k?'active':''}" data-action="d194" data-a0="games" data-a1="${esc(k)}">${l}</button>`).join('')}</div></div>`:'';
const toolsHtml=isLiteMode()?'':`<div class="v7-orient-tools"><button type="button" class="v7-sub-chip v7-cmd-chip" data-action="d195" title="Search &amp; Quick Actions">🔍</button></div>`;
setTranslatedHtml(host,`${subsHtml}${toolsHtml}${tier2Html}<div class="hairline"><div class="hairline-fill" id="scrollHairlineFill"></div></div>`);
}
function updateScrollSpy(){const bar=document.getElementById('scrollHairlineFill');const needLm=!!(carto&&carto.minimapOpen);if(!bar&&!needLm){_mdPerfStats.spySkipped++;return;}if(bar){const max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);const pct=Math.min(100,Math.max(0,(window.scrollY/max)*100)).toFixed(1)+'%';if(pct!==_lastScrollPct){_lastScrollPct=pct;bar.style.width=pct;}}if(needLm){const titles=document.querySelectorAll('#workspaceHost .card-title');let lm='Overview';for(let i=0;i<titles.length;i++){if(titles[i].getBoundingClientRect().top<=230)lm=titles[i].textContent.replace(/^[^\w]+/,'').trim().slice(0,24);}if(lm!==carto.activeLandmark){carto.activeLandmark=lm;}}}
window.addEventListener('scroll',()=>{if(_scrollRafPending)return;_scrollRafPending=true;requestAnimationFrame(()=>{_scrollRafPending=false;updateScrollSpy();});},{passive:true});function renderMantraInSituHtml(forLite=false){const rCls=state.stillness?'':'active';const mTxt=String(state.mantraText||'').trim();if(state.mantraVisible){return `<div id="cfActiveMemoScrollBar" class="v7-mantra-slim" role="region" aria-label="Memo/Mantra/Memorise"><span class="roll-tag" style="background:var(--space-wash);color:var(--space-tint)">Mantra</span><div class="roll-viewport" role="button" tabindex="0" aria-label="Pause or resume rolling text" style="cursor:pointer" data-action="d196" title="Tap to pause or resume drift"><span class="roll-track ${rCls}">${esc(mTxt||'Memo/Mantra/Memorise')}</span></div><div class="row" style="gap:3px;flex-shrink:0"><button type="button" class="btn btn-icon btn-ghost" data-action="d197" title="Edit Mantra" aria-label="Edit Mantra">✎</button><button type="button" class="btn btn-sm btn-ghost" style="min-height:${forLite?'38px':'28px'};padding:2px 8px;font-size:${forLite?'13px':'11.2px'}" data-action="d816" aria-expanded="true" title="Collapse Mantra in place">▴ Hide</button></div></div>`;}return `<div id="cfCollapsedMantraBar" class="mantra-collapsed-bar" role="region" aria-label="Collapsed Mantra"><button type="button" class="mantra-expand-btn" data-action="d817" aria-expanded="false" title="Expand Mantra scrolling bar in place"><span class="roll-tag" style="background:var(--space-wash);color:var(--space-tint)">✨ Mantra</span><span>Expand ▾</span>${mTxt?`<span class="mantra-expand-preview" data-user-content="1">· ${esc(mTxt)}</span>`:''}</button><button type="button" class="btn btn-icon btn-ghost" data-action="d197" title="Edit Mantra" aria-label="Edit Mantra">✎</button></div>`;}
function renderTopStrips(){const mh=document.getElementById('mantraHost');if(mh){setTranslatedHtml(mh,renderMantraInSituHtml(isLiteMode()));}}
const MD_WALKIE_MESH_KEY='morndel_walkie_mesh_v8';
const MD_PACTS_MESH_KEY='morndel_pacts_mesh_v8';
const MD_PULSE_MESH_KEY='morndel_pulse_mesh_v8';
function _mdUtf8ToB64(str){
try{
const bytes=new TextEncoder().encode(String(str||''));
let bin='';
for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);
return btoa(bin);
}catch(e){return '';}
}
function _mdB64ToUtf8(b64){
const bin=atob(String(b64||'').trim());
const bytes=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
return new TextDecoder().decode(bytes);
}
function _mdMergeByIdCrdt(localArr,incomingArr){
const map=new Map();
for(const item of(Array.isArray(localArr)?localArr:[])){if(item&&item.id)map.set(item.id,item);}
for(const item of(Array.isArray(incomingArr)?incomingArr:[])){
if(!item||!item.id)continue;
const prev=map.get(item.id);
if(!prev||(Number(item.updatedTs||item.ts||0)>Number(prev.updatedTs||prev.ts||0)))map.set(item.id,item);
}
return Array.from(map.values());
}
function _mdCopySafe(text,toastMsg){
const s=String(text||'');
if(!s)return;
if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
navigator.clipboard.writeText(s).then(()=>{if(toastMsg)showToast(toastMsg);}).catch(()=>{
try{const ta=document.createElement('textarea');ta.value=s;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);if(toastMsg)showToast(toastMsg);}catch(e){}
});
}else{
try{const ta=document.createElement('textarea');ta.value=s;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);if(toastMsg)showToast(toastMsg);}catch(e){}
}
}
function ensureCommsProfile(){
if(!state.commsProfile||!Array.isArray(state.commsProfile.accounts)||!state.commsProfile.accounts.length){
const nm=scrubUserText(state.userName||'');
state.commsProfile={activeId:'acc_me',accounts:[{id:'acc_me',displayName:nm,handle:nm?'@'+(nm.toLowerCase().replace(/[^a-z0-9]/g,'')||'me')+'.local':'',avatar:'🧭',statusTag:''}]};
}
if(!state.commsProfile.accounts.some(a=>a.id===state.commsProfile.activeId))state.commsProfile.activeId=state.commsProfile.accounts[0].id;
return state.commsProfile;
}
function getActiveCommsAccount(){
const cp=ensureCommsProfile();
return cp.accounts.find(a=>a.id===cp.activeId)||cp.accounts[0];
}
function switchCommsAccount(accId){
const cp=ensureCommsProfile();
if(!cp.accounts.some(a=>a.id===accId))return;
cp.activeId=accId;
const cur=getActiveCommsAccount();
tactileTick('tap');saveState();renderWorkspace();
showToast(`Switched callsign to ${cur.avatar} ${cur.displayName} (${cur.handle})`);
}
function openCommsCallsignModal(){
const cp=ensureCommsProfile(),cur=getActiveCommsAccount();
openModal(`<div class="between mb-10"><div class="card-title">👤 Household Callsigns &amp; Profiles</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>
  <div class="stack mb-10" style="gap:6px">${cp.accounts.map(a=>`<div class="item-row"><span>${esc(a.avatar)} <b>${esc(a.displayName)}</b> <span class="mono" style="font-size:11px;color:var(--text-muted)">${esc(a.handle)}</span></span><div class="row" style="gap:4px">${a.id===cur.id?`<span class="badge b-green">Active</span>`:`<button type="button" class="btn btn-sm btn-primary" data-action="d199" data-a0="${esc(a.id)}">Switch</button>`}${cp.accounts.length>1?`<button type="button" class="btn btn-sm btn-ghost" data-action="d200" data-a0="${esc(a.id)}" aria-label="Delete profile">✕</button>`:''}</div></div>`).join('')}</div>
  <form class="stack" style="gap:8px;padding-top:10px;border-top:1px solid var(--border)" data-on-submit="d201">
    <div style="font-size:12px;font-weight:800">Add Local Family / Household Callsign</div>
    <div class="qa-form-grid qa-cols-3">
      <div class="qa-field"><label class="qa-label" for="csNameInp">Name</label><input id="csNameInp" class="input" placeholder="Enter name"></div>
      <div class="qa-field"><label class="qa-label" for="csAvSel">Icon</label><select id="csAvSel" class="select">${['🧭','🌿','☀️','🌊','🕊️','🦊','🌸','🎧','🛡️','⭐'].map(ic=>`<option value="${ic}">${ic}</option>`).join('')}</select></div>
      <div class="qa-field"><label class="qa-label" for="csTagInp">Status</label><input id="csTagInp" class="input" placeholder="Optional status"></div>
    </div>
    <button type="submit" class="btn btn-primary">+ Add &amp; Switch Callsign</button>
  </form>`);
}
function addCommsAccount(){
const nm=scrubUserText(document.getElementById('csNameInp')?.value||'').trim();
const av=document.getElementById('csAvSel')?.value||'🌿';
const tag=scrubUserText(document.getElementById('csTagInp')?.value||'').trim();
if(!nm){showToast('Enter a name for this callsign');return;}
const cp=ensureCommsProfile();
const id='acc_'+uid();
const handle='@'+(nm.toLowerCase().replace(/[^a-z0-9]/g,'')||'member')+'.local';
cp.accounts.push({id,displayName:nm,handle,avatar:av,statusTag:tag});
cp.activeId=id;
tactileTick('done');saveState();openCommsCallsignModal();renderWorkspace();
showToast(`Added callsign ${av} ${nm}`);
}
function deleteCommsAccount(accId){
const cp=ensureCommsProfile();
if(cp.accounts.length<=1)return;
cp.accounts=cp.accounts.filter(a=>a.id!==accId);
if(cp.activeId===accId)cp.activeId=cp.accounts[0].id;
saveState();openCommsCallsignModal();renderWorkspace();
}
function ensureHabitPactsState(){
if(!state.habitPacts||typeof state.habitPacts!=='object')state.habitPacts={kudosGiven:0,lastSyncAt:'',items:[]};
if(!Array.isArray(state.habitPacts.items))state.habitPacts.items=[];
if(typeof state.habitPacts.kudosGiven!=='number')state.habitPacts.kudosGiven=0;
return state.habitPacts;
}
function pushHabitPactsMesh(){
try{
const hp=ensureHabitPactsState();
let prev=[];try{const r=JSON.parse(localStorage.getItem(MD_PACTS_MESH_KEY)||'[]');if(Array.isArray(r))prev=r;}catch(e){}
const merged=_mdMergeByIdCrdt(prev,hp.items).slice(0,50);
localStorage.setItem(MD_PACTS_MESH_KEY,JSON.stringify(merged));
if(syncChannel)syncChannel.postMessage({type:'pact_sync',sender:_mdTabInstanceId,ts:Date.now()});
}catch(e){}
}
function pullHabitPactsMesh(silent=true){
try{
const hp=ensureHabitPactsState();
const raw=localStorage.getItem(MD_PACTS_MESH_KEY);if(!raw)return false;
const arr=JSON.parse(raw);if(!Array.isArray(arr))return false;
hp.items=_mdMergeByIdCrdt(hp.items,arr).slice(0,50);
if(!silent)renderWorkspace();
return true;
}catch(e){return false;}
}
function openAddHabitPactModal(){
openModal(`<div class="between mb-10"><div class="card-title">🤝 Create Co-Op Habit Pact</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>
  <form class="stack" style="gap:10px" data-on-submit="d202">
    <div class="qa-field"><label class="qa-label" for="hpTitleInp">Habit Pact Title</label><input id="hpTitleInp" class="input" placeholder="Pact title" required></div>
    <div class="qa-form-grid qa-cols-2">
      <div class="qa-field"><label class="qa-label" for="hpPartInp">Partner / Family / Group</label><input id="hpPartInp" class="input" placeholder="Partner or group name"></div>
      <div class="qa-field"><label class="qa-label" for="hpDaysInp">Target Days</label><input id="hpDaysInp" type="number" min="1" max="365" class="input" placeholder="Days" required></div>
    </div>
    <button type="submit" class="btn btn-primary">🤝 Launch Habit Pact</button>
  </form>`);
}
function createHabitPact(){
const title=scrubUserText(document.getElementById('hpTitleInp')?.value||'').trim();
const partner=scrubUserText(document.getElementById('hpPartInp')?.value||'').trim();
const rawDays=Number(document.getElementById('hpDaysInp')?.value||0);
if(!title||rawDays<1){showToast('Enter a pact title and target days');return;}
const targetDays=Math.max(1,Math.min(365,Math.round(rawDays)));
const hp=ensureHabitPactsState();
hp.items.unshift({id:'hp_'+uid(),title,partner,myDays:0,partnerDays:0,targetDays,active:true,updatedTs:Date.now()});
pushHabitPactsMesh();tactileTick('done');saveState();closeModal();renderAll();
showToast(`🤝 Launched Habit Pact: ${title}`);
}
function checkInHabitPact(id){
const hp=ensureHabitPactsState(),c=hp.items.find(x=>x.id===id);
if(!c)return;
c.myDays=Math.min(c.targetDays,(Number(c.myDays)||0)+1);
c.updatedTs=Date.now();
pushHabitPactsMesh();tactileTick(c.myDays>=c.targetDays?'milestone':'done');saveState();renderAll();
showToast(c.myDays>=c.targetDays?`🏆 Completed "${c.title}" (${c.myDays}/${c.targetDays}d)!`:`✅ Checked in: ${c.title} (${c.myDays}/${c.targetDays}d)`);
}
function sendHabitPactKudos(id){
const hp=ensureHabitPactsState(),c=hp.items.find(x=>x.id===id);
if(!c)return;
hp.kudosGiven=(Number(hp.kudosGiven)||0)+1;
c.partnerDays=Math.min(c.targetDays,(Number(c.partnerDays)||0)+1);
c.updatedTs=Date.now();
pushHabitPactsMesh();triggerOrganicResonance('pact_lift','Steady encouragement shared on a Habit Pact');saveState();renderAll();
showToast(`👏 Sent encouragement to ${c.partner} on "${c.title}"`);
}
function deleteHabitPact(id){
const hp=ensureHabitPactsState(),idx=hp.items.findIndex(x=>x.id===id);
if(idx<0)return;
const rem=hp.items.splice(idx,1)[0];
pushHabitPactsMesh();saveState();renderAll();
showToast(`Removed pact "${rem.title}"`,()=>{hp.items.splice(idx,0,rem);pushHabitPactsMesh();saveState();renderAll();});
}
async function shareHabitPactInvite(id){
const c=ensureHabitPactsState().items.find(x=>x.id===id);
if(!c)return;
const txt=`🤝 Join my "${c.title}" Co-Op Habit Pact in MORNDEL! I'm at ${c.myDays}/${c.targetDays} days. Zero pressure, steady consistency together.`;
if(navigator.share){try{await navigator.share({title:c.title,text:txt});return;}catch(e){}}
_mdCopySafe(txt,'📋 Habit Pact invite copied to clipboard!');
}
function buildHabitPactSyncCode(){
const hp=ensureHabitPactsState(),acct=getActiveCommsAccount();
const pkt={mdComm:1,version:'8.5.0',ts:Date.now(),account:acct,pacts:hp.items.slice(0,25)};
return 'MD-COMM://'+_mdUtf8ToB64(JSON.stringify(pkt));
}
function ingestHabitPactSyncCode(rawInput){
const raw=String(rawInput||'').trim();
if(!raw){showToast('Paste a peer sync code first');return false;}
try{
let jsonStr=raw;
if(raw.startsWith('MD-COMM://'))jsonStr=_mdB64ToUtf8(raw.slice(10));
else if(raw.startsWith('CF-COMM://'))jsonStr=_mdB64ToUtf8(raw.slice(10));
const pkt=deepSanitizeObject(JSON.parse(jsonStr));
if(!pkt||!Array.isArray(pkt.pacts)){showToast('Invalid Habit Pact sync code');return false;}
const hp=ensureHabitPactsState();
const peerName=scrubUserText(pkt.account?.displayName||'Peer');
let mergedCount=0;
for(const rp of pkt.pacts){
const title=scrubUserText(rp.title||'Shared Habit Pact');
const existing=hp.items.find(c=>c.title.toLowerCase()===title.toLowerCase());
if(existing){
existing.partnerDays=Math.max(Number(existing.partnerDays)||0,Number(rp.myDays)||0);
existing.updatedTs=Date.now();
}else{
hp.items.unshift({id:rp.id||('hp_'+uid()),title,partner:peerName,myDays:0,partnerDays:Number(rp.myDays)||0,targetDays:Math.max(1,Number(rp.targetDays)||7),active:true,updatedTs:Date.now()});
}
mergedCount++;
}
hp.lastSyncAt=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
pushHabitPactsMesh();tactileTick('done');saveState();closeModal();renderAll();
showToast(`🔄 Synced ${mergedCount} Habit Pact(s) with ${peerName}`);
return true;
}catch(e){showToast('Could not decode sync packet');return false;}
}
function openHabitPactSyncModal(){
const code=buildHabitPactSyncCode();
openModal(`<div class="between mb-10"><div class="card-title">🔄 Private Peer Habit Pact Sync</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>
  <div class="stack" style="gap:11px">
    <div style="font-size:12px;color:var(--text-soft)">Share co-op Habit Pact progress directly between devices with zero cloud servers or tracking.</div>
    <div class="kpi" style="gap:7px">
      <div class="between"><b style="font-size:12.5px">1. Share Your Sync Code</b><button type="button" class="btn btn-sm btn-primary" data-action="d203">📋 Copy Code</button></div>
      <textarea id="mdPactOutCode" class="textarea mono" style="min-height:68px;font-size:11px" readonly>${esc(code)}</textarea>
    </div>
    <div class="kpi" style="gap:7px">
      <b style="font-size:12.5px">2. Import Peer Sync Code</b>
      <textarea id="mdPactInCode" class="textarea mono" style="min-height:68px;font-size:11px" placeholder="Paste MD-COMM://... code here..."></textarea>
      <button type="button" class="btn btn-primary" data-action="d204">✨ Merge Peer Pacts</button>
    </div>
  </div>`);
}
function renderHabitPactsView(){
pullHabitPactsMesh(true);
const hp=ensureHabitPactsState(),items=hp.items||[];
const doneCount=items.filter(c=>(Number(c.myDays)||0)>=(Number(c.targetDays)||1)).length;
return `<div class="stack" style="gap:14px">
    <section class="card" style="background:linear-gradient(125deg,var(--card) 58%,var(--green-soft))">
      <div class="between">
        <div>
          <div class="card-title">🤝 Co-Op Habit Pacts${gentleHelpBtn('habit_pacts')}</div>
          <div class="card-sub">Turn small daily promises into lasting momentum with people you trust — warm accountability, zero pressure.</div>
        </div>
        <div class="row" style="gap:6px">
          <span class="badge b-green mono">${items.length} Active · ${doneCount} Completed</span>
          <span class="badge b-accent mono">👏 ${hp.kudosGiven||0} Kudos</span>
          <button type="button" class="btn btn-sm btn-soft" data-action="d205">🔄 Peer Sync</button>
          <button type="button" class="btn btn-sm btn-primary" data-action="d206">+ New Pact</button>
        </div>
      </div>
    </section>
    ${items.length?`<div class="grid-2">${items.map(c=>{
const pct=Math.max(0,Math.min(100,Math.round(((Number(c.myDays)||0)/Math.max(1,Number(c.targetDays)||1))*100)));
const peerPct=Math.max(0,Math.min(100,Math.round(((Number(c.partnerDays)||0)/Math.max(1,Number(c.targetDays)||1))*100)));
return `<div class="pact-card">
        <div class="between">
          <div style="font-weight:850;font-size:14px">${esc(c.title)}</div>
          <span class="badge ${pct>=100?'b-green':'b-accent'} mono">${c.myDays}/${c.targetDays}d</span>
        </div>
        <div style="font-size:12px;color:var(--text-soft)">With <b>${esc(c.partner)}</b> · Partner progress: <span class="mono">${c.partnerDays}/${c.targetDays}d (${peerPct}%)</span></div>
        <div class="track"><div class="fill" style="width:${pct}%"></div></div>
        <div class="between" style="padding-top:2px">
          <div class="row" style="gap:5px">
            <button type="button" class="btn btn-sm btn-primary" data-action="d207" data-a0="${esc(c.id)}">+1d Check-In</button>
            <button type="button" class="btn btn-sm btn-soft" data-action="d208" data-a0="${esc(c.id)}">👏 Kudos</button>
            <button type="button" class="btn btn-sm" data-action="d209" data-a0="${esc(c.id)}" title="Share invite">📤 Invite</button>
          </div>
          <button type="button" class="btn btn-icon btn-ghost" data-action="d210" data-a0="${esc(c.id)}" title="Remove pact">✕</button>
        </div>
      </div>`;
}).join('')}</div>`:`<section class="card" style="text-align:center;padding:24px;color:var(--text-muted)">No active Habit Pacts yet. Tap <b>+ New Pact</b> to start a shared consistency streak.</section>`}
    <section class="card">
      <div class="between">
        <span style="font-size:12.5px;color:var(--text-soft)">Need a quick check-in with your partner or family?</span>
        <div class="row" style="gap:6px">
          <button type="button" class="btn btn-sm btn-soft" data-action="d211">🫂 Open Pulse Feed</button>
          <button type="button" class="btn btn-sm btn-primary" data-action="d212">🚨 Emergency &amp; Comms</button>
        </div>
      </div>
    </section>
  </div>`;
}
const MD_WALKIE_CHANNELS=[
{id:'ch_emergency',num:'00',name:'Emergency / SOS',desc:'Priority safety check-ins, urgent family calls & UK crisis signposts',sos:true},
{id:'ch_household',num:'01',name:'Household & Family',desc:'Private channel for family & household profiles'},
{id:'ch_focus',num:'02',name:'Focus & Study Buddy',desc:'Quick accountability check-ins & sprint countdowns'},
{id:'ch_support',num:'03',name:'Calm & Uplift Check',desc:'Gentle encouragement & low-pressure voice check-ins'},
{id:'ch_open',num:'04',name:'Community Mesh',desc:'General peer-to-peer community channel'}
];
let _wtMediaRecorder=null,_wtMediaStream=null,_wtAudioChunks=[],_wtTransmitting=false,_wtTxStartTs=0,_wtVuTimer=null,_wtAnalyser=null;
let _wtRtcPc=null,_wtRtcLocalStream=null,_wtRtcRemoteAudio=null,_wtRtcState='idle',_wtDuckedRadio=false;
function ensureWalkieState(){
if(!state.walkie||typeof state.walkie!=='object')state.walkie={channelId:'ch_household',customChannel:'',rxMuted:false,autoPlayRx:true,rogerBeep:true,messages:[]};
const w=state.walkie;
if(!w.channelId)w.channelId='ch_household';
if(typeof w.customChannel!=='string')w.customChannel='';
if(typeof w.rxMuted!=='boolean')w.rxMuted=false;
if(typeof w.autoPlayRx!=='boolean')w.autoPlayRx=true;
if(typeof w.rogerBeep!=='boolean')w.rogerBeep=true;
if(!Array.isArray(w.messages))w.messages=[];
return w;
}
function getActiveWalkieChannelLabel(){
const w=ensureWalkieState();
if(w.customChannel&&w.customChannel.trim())return 'Private · '+w.customChannel.trim();
const ch=MD_WALKIE_CHANNELS.find(c=>c.id===w.channelId)||MD_WALKIE_CHANNELS[1];
return `Ch ${ch.num} · ${ch.name}`;
}
function getActiveWalkieChannelKey(){
const w=ensureWalkieState();
return(w.customChannel&&w.customChannel.trim())?'custom:'+w.customChannel.trim().toLowerCase():(w.channelId||'ch_household');
}
function setWalkieChannel(chId){
const w=ensureWalkieState();
w.channelId=chId;w.customChannel='';
playWalkieChirp('key');tactileTick('tap');saveState();renderWorkspace();
}
function setWalkieCustomChannel(val){
const w=ensureWalkieState();
w.customChannel=scrubUserText(val||'').trim().slice(0,32);
saveState();renderWorkspace();
}
function playWalkieChirp(kind='roger'){
const w=ensureWalkieState();
if(!w.rogerBeep||w.rxMuted)return;
try{
const ctx=ensureAudio();if(!ctx)return;
const now=ctx.currentTime,osc=ctx.createOscillator(),g=ctx.createGain();
osc.connect(g);g.connect(masterLimiter||ctx.destination);
if(kind==='key'){
osc.type='sine';osc.frequency.setValueAtTime(980,now);osc.frequency.exponentialRampToValueAtTime(1320,now+0.055);
g.gain.setValueAtTime(0.001,now);g.gain.exponentialRampToValueAtTime(0.08,now+0.01);g.gain.exponentialRampToValueAtTime(0.0008,now+0.07);
osc.start(now);osc.stop(now+0.075);
}else if(kind==='sos'){
osc.type='triangle';osc.frequency.setValueAtTime(880,now);osc.frequency.setValueAtTime(1174.7,now+0.09);osc.frequency.setValueAtTime(880,now+0.18);
g.gain.setValueAtTime(0.001,now);g.gain.exponentialRampToValueAtTime(0.11,now+0.015);g.gain.exponentialRampToValueAtTime(0.0008,now+0.28);
osc.start(now);osc.stop(now+0.29);
}else{
osc.type='sine';osc.frequency.setValueAtTime(1046.5,now);osc.frequency.setValueAtTime(1318.5,now+0.075);
g.gain.setValueAtTime(0.001,now);g.gain.exponentialRampToValueAtTime(0.09,now+0.015);g.gain.exponentialRampToValueAtTime(0.0008,now+0.17);
osc.start(now);osc.stop(now+0.18);
}
}catch(e){}
}
function pushWalkieMesh(){
try{
const w=ensureWalkieState();
let mesh=[];try{const prev=JSON.parse(localStorage.getItem(MD_WALKIE_MESH_KEY)||'[]');if(Array.isArray(prev))mesh=prev;}catch(e){}
const merged=_mdMergeByIdCrdt(mesh,w.messages).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,60);
localStorage.setItem(MD_WALKIE_MESH_KEY,JSON.stringify(merged));
}catch(e){}
}
function pullWalkieMesh(){
try{
const w=ensureWalkieState(),raw=localStorage.getItem(MD_WALKIE_MESH_KEY);
if(!raw)return false;
const mesh=JSON.parse(raw);if(!Array.isArray(mesh))return false;
w.messages=_mdMergeByIdCrdt(w.messages,mesh).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,60);
return true;
}catch(e){return false;}
}
function handleIncomingWalkieBroadcast(pkt){
if(!pkt||!pkt.id)return;
const w=ensureWalkieState(),acct=getActiveCommsAccount();
if(w.messages.some(m=>m.id===pkt.id))return;
w.messages.unshift(pkt);
if(w.messages.length>60)w.messages.length=60;
saveState(false);
const sameChan=pkt.channelKey===getActiveWalkieChannelKey()||pkt.channelKey==='ch_emergency';
if(!w.rxMuted&&sameChan&&pkt.senderId!==acct.id){
playWalkieChirp(pkt.channelKey==='ch_emergency'?'sos':'roger');
showToast(`🎙️ ${pkt.senderName} (${pkt.channelLabel}): ${pkt.text||'Voice transmission'}`);
if(pkt.audioDataUrl&&w.autoPlayRx)playWalkieClipById(pkt.id);
}
if(state.activeTab==='audio'&&state.audioSub==='comms')renderWorkspace();
}
function dispatchWalkieTransmission(textMsg,audioDataUrl='',durationSec=0,priority=false){
const w=ensureWalkieState(),acct=getActiveCommsAccount();
const clean=scrubUserText(textMsg||'').trim().slice(0,240);
if(!clean&&!audioDataUrl)return;
const pkt={
id:'wt_'+uid(),ts:Date.now(),updatedTs:Date.now(),
channelKey:getActiveWalkieChannelKey(),channelLabel:getActiveWalkieChannelLabel(),
senderId:acct.id,senderName:acct.displayName,senderHandle:acct.handle,senderAvatar:acct.avatar,
text:clean||(audioDataUrl?`Voice burst (${Number(durationSec||0).toFixed(1)}s)`:''),
audioDataUrl:audioDataUrl||'',durationSec:Number(durationSec)||0,voiceLang:getActiveLangCode(),priority:!!priority||getActiveWalkieChannelKey()==='ch_emergency'
};
w.messages.unshift(pkt);
if(w.messages.length>60)w.messages.length=60;
pushWalkieMesh();saveState(false);
try{if(syncChannel)syncChannel.postMessage({type:'walkie_ptt',sender:_mdTabInstanceId,packet:pkt,ts:Date.now()});}catch(e){}
playWalkieChirp(pkt.priority?'sos':'roger');
if(state.activeTab==='audio'&&state.audioSub==='comms')renderWorkspace();
}
function _duckAudioForWalkie(on){
const rEl=getActiveRadioEl(),lEl=document.getElementById('localAudioEl');
if(on){
if(radioPlaying&&rEl&&!rEl.paused){_wtDuckedRadio=true;try{rEl.pause();}catch(e){}}
if(lEl&&!lEl.paused){try{lEl.pause();}catch(e){}}
}else if(_wtDuckedRadio){
_wtDuckedRadio=false;
if(rEl&&radioPlaying)rEl.play().catch(()=>{});
}
}
async function startWalkiePttTransmit(){
if(_wtTransmitting)return;
_wtTransmitting=true;_wtTxStartTs=Date.now();_wtAudioChunks=[];
_duckAudioForWalkie(true);
playWalkieChirp('key');tactileTick('focus');
const btn=document.getElementById('wtPttHoldBtn'),box=document.getElementById('wtConsoleBox'),stLbl=document.getElementById('wtTxStatusLbl');
if(btn){btn.classList.add('transmitting');btn.textContent='🔴 '+tText('TRANSMITTING — Release to Send');}
if(box)box.classList.add('tx-active');
if(stLbl)stLbl.textContent='TX ON AIR';
if(_wtRtcLocalStream)_wtRtcLocalStream.getAudioTracks().forEach(t=>{t.enabled=true;});
try{
if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){
_wtMediaStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
try{
const ctx=ensureAudio();
if(ctx){
const srcNode=ctx.createMediaStreamSource(_wtMediaStream);
_wtAnalyser=ctx.createAnalyser();_wtAnalyser.fftSize=64;
srcNode.connect(_wtAnalyser);
const buf=new Uint8Array(_wtAnalyser.frequencyBinCount);
if(_wtVuTimer){clearInterval(_wtVuTimer);_wtVuTimer=null;}
_wtVuTimer=setInterval(()=>{
if(!_wtAnalyser||!_wtTransmitting){clearInterval(_wtVuTimer);_wtVuTimer=null;return;}
_wtAnalyser.getByteFrequencyData(buf);
let sum=0;for(let i=0;i<buf.length;i++)sum+=buf[i];
const avg=sum/Math.max(1,buf.length);
const fill=document.getElementById('wtVuFill');
if(fill)fill.style.width=Math.max(6,Math.min(100,Math.round((avg/130)*100)))+'%';
},70);
}
}catch(e){}
if(typeof MediaRecorder!=='undefined'){
const mime=MediaRecorder.isTypeSupported('audio/webm;codecs=opus')?'audio/webm;codecs=opus':(MediaRecorder.isTypeSupported('audio/mp4')?'audio/mp4':'');
_wtMediaRecorder=mime?new MediaRecorder(_wtMediaStream,{mimeType:mime,audioBitsPerSecond:64000}):new MediaRecorder(_wtMediaStream);
_wtMediaRecorder.ondataavailable=ev=>{if(ev.data&&ev.data.size>0)_wtAudioChunks.push(ev.data);};
_wtMediaRecorder.start();
}
}
}catch(e){}
}
function stopWalkiePttTransmit(){
if(!_wtTransmitting)return;
_wtTransmitting=false;
const durSec=Math.max(0.3,(Date.now()-_wtTxStartTs)/1000);
if(_wtVuTimer){clearInterval(_wtVuTimer);_wtVuTimer=null;}
_wtAnalyser=null;
const fill=document.getElementById('wtVuFill');if(fill)fill.style.width='0%';
if(_wtRtcLocalStream)_wtRtcLocalStream.getAudioTracks().forEach(t=>{t.enabled=false;});
const cleanup=()=>{if(_wtMediaStream){_wtMediaStream.getTracks().forEach(t=>{try{t.stop();}catch(e){}});_wtMediaStream=null;}};
if(_wtMediaRecorder&&_wtMediaRecorder.state!=='inactive'){
const rec=_wtMediaRecorder;_wtMediaRecorder=null;
rec.onstop=()=>{
cleanup();
const blob=new Blob(_wtAudioChunks,{type:rec.mimeType||'audio/webm'});
_wtAudioChunks=[];
const inp=document.getElementById('wtQuickTextInp'),noteTxt=(inp?.value||'').trim();
if(blob.size>350&&blob.size<=480000){
const rdr=new FileReader();
rdr.onload=()=>{if(inp)inp.value='';dispatchWalkieTransmission(noteTxt,String(rdr.result||''),durSec);_duckAudioForWalkie(false);};
rdr.readAsDataURL(blob);
}else{
if(noteTxt){if(inp)inp.value='';dispatchWalkieTransmission(noteTxt,'',0);}else{playWalkieChirp('roger');renderWorkspace();}
_duckAudioForWalkie(false);
}
};
try{rec.stop();}catch(e){cleanup();_duckAudioForWalkie(false);renderWorkspace();}
}else{
cleanup();
const inp=document.getElementById('wtQuickTextInp'),noteTxt=(inp?.value||'').trim();
if(noteTxt){if(inp)inp.value='';dispatchWalkieTransmission(noteTxt,'',0);}else{playWalkieChirp('roger');renderWorkspace();}
_duckAudioForWalkie(false);
}
}
function sendWalkieTextRadio(presetTxt=null){
const inp=document.getElementById('wtQuickTextInp');
const txt=scrubUserText(presetTxt!==null?presetTxt:(inp?.value||'')).trim();
if(!txt){showToast('Type a short radio call or hold Push-to-Talk');return;}
if(presetTxt===null&&inp)inp.value='';
dispatchWalkieTransmission(txt,'',0,getActiveWalkieChannelKey()==='ch_emergency');
}
function playWalkieClipById(msgId){
const msg=ensureWalkieState().messages.find(m=>m.id===msgId);
if(!msg)return;
if(msg.audioDataUrl){
try{
_duckAudioForWalkie(true);
const el=new Audio(msg.audioDataUrl);
el.onended=()=>{playWalkieChirp('roger');_duckAudioForWalkie(false);};
el.onerror=()=>{_duckAudioForWalkie(false);};
el.play().catch(()=>{_duckAudioForWalkie(false);showToast('Tap Play again to listen to voice clip');});
return;
}catch(e){}
}
}
function exportWalkiePacketCode(msgId){
const w=ensureWalkieState(),msg=msgId?w.messages.find(m=>m.id===msgId):w.messages[0];
if(!msg){showToast('Record or send a comms transmission first');return;}
const pkt={mdWalkiePacket:1,version:'8.5.0',message:msg,checksum:fnv1aHash(JSON.stringify(msg))};
const code='MD-PTT://'+_mdUtf8ToB64(JSON.stringify(pkt));
_mdCopySafe(code,'🎙️ Portable MD-PTT:// packet copied! Send to any MORNDEL peer.');
}
function ingestWalkiePacket(rawInput){
const raw=String(rawInput||'').trim();if(!raw)return false;
try{
let jsonTxt=raw;
if(raw.startsWith('MD-PTT://'))jsonTxt=_mdB64ToUtf8(raw.slice(9));
else if(raw.startsWith('CF-PTT://'))jsonTxt=_mdB64ToUtf8(raw.slice(9));
const pkt=deepSanitizeObject(JSON.parse(jsonTxt));
if(!pkt||!(pkt.mdWalkiePacket||pkt.cfWalkiePacket)||!pkt.message){showToast('Invalid Walkie-Talkie packet');return false;}
handleIncomingWalkieBroadcast(pkt.message);
showToast(`📡 Received transmission from ${pkt.message.senderName||'Peer'}`);
return true;
}catch(e){showToast('Could not decode Walkie-Talkie packet');return false;}
}
async function startWalkieWebRtcOffer(){
if(typeof RTCPeerConnection==='undefined'){showToast('Direct WebRTC voice is unavailable on this browser');return;}
try{
if(_wtRtcPc){try{_wtRtcPc.close();}catch(e){}}
_wtRtcPc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
_wtRtcLocalStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
_wtRtcLocalStream.getAudioTracks().forEach(t=>{t.enabled=false;_wtRtcPc.addTrack(t,_wtRtcLocalStream);});
_wtRtcPc.ontrack=ev=>{
if(!_wtRtcRemoteAudio)_wtRtcRemoteAudio=new Audio();
_wtRtcRemoteAudio.srcObject=ev.streams[0];_wtRtcRemoteAudio.play().catch(()=>{});
_wtRtcState='connected';showToast('🟢 Live WebRTC Peer Voice Link Connected!');renderWorkspace();
};
_wtRtcPc.onconnectionstatechange=()=>{if(_wtRtcPc&&_wtRtcPc.connectionState==='connected'){_wtRtcState='connected';renderWorkspace();}};
const offer=await _wtRtcPc.createOffer();
await _wtRtcPc.setLocalDescription(offer);
await new Promise(res=>{
if(_wtRtcPc.iceGatheringState==='complete')res();
else{const chk=()=>{if(_wtRtcPc.iceGatheringState==='complete'){_wtRtcPc.removeEventListener('icegatheringstatechange',chk);res();}};_wtRtcPc.addEventListener('icegatheringstatechange',chk);setTimeout(res,1800);}
});
_wtRtcState='offering';
const token='MD-WT-OFFER://'+btoa(JSON.stringify(_wtRtcPc.localDescription));
const box=document.getElementById('wtRtcLocalToken');if(box)box.value=token;
_mdCopySafe(token,'📡 Live WebRTC Offer code copied! Send to your peer.');
}catch(e){showToast('Microphone access needed to start live WebRTC link');}
}
async function processWalkieWebRtcRemoteToken(){
const raw=(document.getElementById('wtRtcRemoteToken')?.value||'').trim();
if(!raw){showToast('Paste an Offer, Answer, or MD-PTT:// packet first');return;}
if(raw.startsWith('MD-PTT://')||raw.startsWith('CF-PTT://')){ingestWalkiePacket(raw);return;}
try{
const isOffer=raw.startsWith('MD-WT-OFFER://')||raw.startsWith('CF-WT-OFFER://');
const isAns=raw.startsWith('MD-WT-ANSWER://')||raw.startsWith('CF-WT-ANSWER://');
const payload=raw.replace(/^(?:MD|CF)-WT-(?:OFFER|ANSWER):\/\//,'');
if(isOffer){
const desc=JSON.parse(atob(payload));
if(_wtRtcPc){try{_wtRtcPc.close();}catch(e){}}
_wtRtcPc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
_wtRtcLocalStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
_wtRtcLocalStream.getAudioTracks().forEach(t=>{t.enabled=false;_wtRtcPc.addTrack(t,_wtRtcLocalStream);});
_wtRtcPc.ontrack=ev=>{
if(!_wtRtcRemoteAudio)_wtRtcRemoteAudio=new Audio();
_wtRtcRemoteAudio.srcObject=ev.streams[0];_wtRtcRemoteAudio.play().catch(()=>{});
_wtRtcState='connected';showToast('🟢 Live WebRTC Peer Voice Link Connected!');renderWorkspace();
};
await _wtRtcPc.setRemoteDescription(desc);
const ans=await _wtRtcPc.createAnswer();
await _wtRtcPc.setLocalDescription(ans);
await new Promise(res=>{
if(_wtRtcPc.iceGatheringState==='complete')res();
else{const chk=()=>{if(_wtRtcPc.iceGatheringState==='complete'){_wtRtcPc.removeEventListener('icegatheringstatechange',chk);res();}};_wtRtcPc.addEventListener('icegatheringstatechange',chk);setTimeout(res,1800);}
});
_wtRtcState='answering';
const ansToken='MD-WT-ANSWER://'+btoa(JSON.stringify(_wtRtcPc.localDescription));
const box=document.getElementById('wtRtcLocalToken');if(box)box.value=ansToken;
_mdCopySafe(ansToken,'📡 Answer code copied! Send back to caller to complete live link.');
}else if(isAns&&_wtRtcPc){
const desc=JSON.parse(atob(payload));
await _wtRtcPc.setRemoteDescription(desc);
_wtRtcState='connected';showToast('🟢 Live WebRTC Peer Voice Connected! Hold PTT to speak.');renderWorkspace();
}else{showToast('Unrecognized handshake or packet code');}
}catch(e){showToast('Could not complete WebRTC handshake — verify code & mic permission');}
}
function closeWalkieWebRtcLink(){
if(_wtRtcPc){try{_wtRtcPc.close();}catch(e){}_wtRtcPc=null;}
if(_wtRtcLocalStream){_wtRtcLocalStream.getTracks().forEach(t=>{try{t.stop();}catch(e){}});_wtRtcLocalStream=null;}
if(_wtRtcRemoteAudio){try{_wtRtcRemoteAudio.pause();}catch(e){}_wtRtcRemoteAudio=null;}
_wtRtcState='idle';renderWorkspace();showToast('Direct P2P voice link closed');
}
function renderEmergencyCommsSubView(){
pullWalkieMesh();
const w=ensureWalkieState(),acct=getActiveCommsAccount(),curKey=getActiveWalkieChannelKey();
const isSos=curKey==='ch_emergency';
const chanMsgs=(w.messages||[]).filter(m=>m.channelKey===curKey);
return `<div class="stack" style="gap:13px">
    <div class="between">
      <div>
        <div class="card-title">🚨 Emergency, Family &amp; Community Comms</div>
        <div class="card-sub">Direct private Push-to-Talk voice for family, household, and emergency check-ins.</div>
      </div>
      <div class="row" style="gap:6px">
        <button type="button" class="btn btn-sm btn-soft" data-action="d213">${esc(acct.avatar)} ${esc(acct.displayName)} (${esc(acct.handle)})</button>
      </div>
    </div>
    ${isSos?`<div class="we-callout rose" style="margin:0"><div class="between"><span>${getLocalizedCrisisHtml(false)}</span><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-primary" data-action="d214">✅ Safe Check-In</button><button type="button" class="btn btn-sm btn-warm" data-action="d215">📍 Request Check-In</button><button type="button" class="btn btn-sm btn-rose" data-action="d216">🚨 Need Call Now</button></div></div></div>`:''}
    <div class="split">
      <div class="wt-console ${isSos?'sos-chan':''}" id="wtConsoleBox">
        <div class="between">
          <div>
            <div style="font-weight:850;font-size:14px">🎙️ ${esc(getActiveWalkieChannelLabel())}${gentleHelpBtn('walkie_ptt')}</div>
            <div style="font-size:11.2px;color:var(--text-muted)">Callsign: <b>${esc(acct.avatar)} ${esc(acct.displayName)}</b> · Auto-ducks radio on TX/RX</div>
          </div>
          <span class="badge ${_wtRtcState==='connected'?'b-green':'b-accent'} mono" id="wtTxStatusLbl">${_wtRtcState==='connected'?'LIVE':'STANDBY'}</span>
        </div>
        <div class="row" style="gap:5px">
          ${MD_WALKIE_CHANNELS.map(ch=>`<button type="button" class="btn btn-sm ${(!w.customChannel&&w.channelId===ch.id)?(ch.sos?'btn-rose':'btn-primary'):''}" style="min-height:27px;padding:2px 8px;font-size:11.2px" data-action="d217" data-a0="${esc(ch.id)}" title="${esc(ch.desc)}">${ch.sos?'🚨 ':''}Ch ${ch.num} · ${esc(ch.name.split(' ')[0])}</button>`).join('')}
          <input class="input input-sm" style="width:136px" value="${esc(w.customChannel||'')}" placeholder="Private channel..." data-on-change="d218">
        </div>
        <button type="button" id="wtPttHoldBtn" class="wt-ptt-btn"
          data-on-pointerdown="d219"
          data-on-pointerup="d220"
          data-on-pointerleave="d221"
          data-on-pointercancel="d221"
          data-on-keydown="d222"
          data-on-keyup="d223">
          <span>🎙️ HOLD TO TALK (PTT · Spacebar)</span>
        </button>
        <div class="wt-vu-bar" aria-label="Transmit audio level"><div class="wt-vu-fill" id="wtVuFill"></div></div>
        <form class="qa-inline-bar" data-on-submit="d224">
          <input id="wtQuickTextInp" class="input input-sm" placeholder="Send a crisp instant check-in or caption alongside Push-to-Talk...">
          <button type="submit" class="btn btn-sm btn-primary" style="min-height:32px">📡 Send Call</button>
        </form>
        <div class="between" style="padding-top:8px;border-top:1px solid var(--border);font-size:11.5px">
          <div class="row" style="gap:9px">
            <label class="row" style="gap:4px;cursor:pointer"><input type="checkbox" ${!w.rxMuted?'checked':''} data-on-change="d225"> Speaker</label>
            <label class="row" style="gap:4px;cursor:pointer"><input type="checkbox" ${w.autoPlayRx?'checked':''} data-on-change="d226"> Auto-Play</label>
            <label class="row" style="gap:4px;cursor:pointer"><input type="checkbox" ${w.rogerBeep?'checked':''} data-on-change="d227"> Roger Beep</label>
          </div>
          <button type="button" class="btn btn-sm btn-soft" data-action="d228">📤 Copy Voice Code</button>
        </div>
      </div>
      <div class="stack" style="gap:11px">
        <div class="kpi" style="gap:8px">
          <div class="between"><span class="card-title">📻 Channel Traffic (${chanMsgs.length})</span><button type="button" class="btn btn-sm btn-ghost" data-action="d229">Clear</button></div>
          <div class="stack" style="gap:6px;max-height:240px;overflow-y:auto">${chanMsgs.length?chanMsgs.slice(0,18).map(m=>{const tStr=new Date(m.ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});return `<div class="item-row" style="${m.priority?'border-color:var(--rose);background:var(--rose-soft);':''}"><div style="min-width:0;flex:1"><div class="row" style="gap:5px"><span>${esc(m.senderAvatar||'🎙️')}</span><b style="font-size:12.2px">${esc(m.senderName)}</b><span class="mono" style="font-size:10.5px;color:var(--text-muted)">${tStr}</span>${m.audioDataUrl?`<span class="badge b-green mono" style="font-size:10px">🎙️ ${m.durationSec?m.durationSec.toFixed(1)+'s':'Voice'}</span>`:''}</div><div style="font-size:12px;color:var(--text-soft);margin-top:2px">${esc(m.text)}</div></div><div class="row" style="gap:4px;flex-shrink:0"><button type="button" class="btn btn-sm btn-primary" data-action="d230" data-a0="${esc(m.id)}">▶ Play</button><button type="button" class="btn btn-sm" data-action="d231" data-a0="${esc(m.id)}" title="Copy voice message code">📤</button></div></div>`;}).join(''):`<div style="font-size:12px;color:var(--text-muted);padding:10px 4px">Channel clear. Hold Push-to-Talk or send a quick radio call across family profiles, open tabs, or connected peers.</div>`}</div>
        </div>
        <div class="kpi" style="gap:8px">
          <div class="between"><span class="card-title">🔗 Direct Live Voice Link</span>${_wtRtcState!=='idle'?`<button type="button" class="btn btn-sm btn-rose" data-action="d232">Disconnect</button>`:''}</div>
          <div class="row" style="gap:6px">
            <button type="button" class="btn btn-sm btn-primary" data-action="d233">1. Create Invite Code</button>
            <button type="button" class="btn btn-sm btn-soft" data-action="d234">2. Connect / Import Code</button>
          </div>
          <div class="grid-2" style="gap:7px">
            <div><div style="font-size:10.5px;color:var(--text-muted);margin-bottom:3px">Your Share Code</div><textarea id="wtRtcLocalToken" class="textarea mono" style="min-height:54px;font-size:10.5px" readonly placeholder="Tap Create Invite Code..."></textarea></div>
            <div><div style="font-size:10.5px;color:var(--text-muted);margin-bottom:3px">Paste Invite or Voice Code</div><textarea id="wtRtcRemoteToken" class="textarea mono" style="min-height:54px;font-size:10.5px" placeholder="Paste the code shared with you..."></textarea></div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}
const MD_EMOTIONS_70=[
{id:'really_excited',e:'🤩',l:'Really Excited',cat:'Radiant & Excited',z:'radiant',ns:'regulated'},{id:'energised',e:'✨',l:'Energised',cat:'Radiant & Excited',z:'radiant',ns:'regulated'},{id:'joyful',e:'😄',l:'Joyful',cat:'Radiant & Excited',z:'radiant',ns:'regulated'},{id:'inspired',e:'💡',l:'Inspired',cat:'Radiant & Excited',z:'radiant',ns:'regulated'},{id:'proud',e:'🏆',l:'Proud',cat:'Radiant & Excited',z:'radiant',ns:'regulated'},{id:'playful',e:'🎉',l:'Playful',cat:'Radiant & Excited',z:'radiant',ns:'regulated'},{id:'hopeful',e:'🌤️',l:'Hopeful',cat:'Radiant & Excited',z:'radiant',ns:'regulated'},{id:'euphoric',e:'🌟',l:'Buzzing / Elated',cat:'Radiant & Excited',z:'radiant',ns:'hyper'},{id:'ecstatic',e:'🎆',l:'Ecstatic',cat:'Radiant & Excited',z:'radiant',ns:'regulated'},
{id:'love',e:'❤️',l:'Love / Affection',cat:'Love & Warmth',z:'love',ns:'regulated'},{id:'loved',e:'💛',l:'Feeling Loved',cat:'Love & Warmth',z:'love',ns:'regulated'},{id:'grateful',e:'🙏',l:'Grateful',cat:'Love & Warmth',z:'love',ns:'regulated'},{id:'connected',e:'🤝',l:'Connected',cat:'Love & Warmth',z:'love',ns:'regulated'},{id:'compassionate',e:'🫶',l:'Compassionate',cat:'Love & Warmth',z:'love',ns:'regulated'},{id:'appreciated',e:'🌸',l:'Appreciated',cat:'Love & Warmth',z:'love',ns:'regulated'},{id:'safe',e:'🏡',l:'Safe / Held',cat:'Love & Warmth',z:'love',ns:'regulated'},{id:'nostalgic',e:'🌅',l:'Nostalgic',cat:'Love & Warmth',z:'love',ns:'regulated'},{id:'cherished',e:'💞',l:'Cherished',cat:'Love & Warmth',z:'love',ns:'regulated'},
{id:'calm',e:'🌿',l:'Calm',cat:'Calm & Grounded',z:'calm',ns:'regulated'},{id:'peaceful',e:'🕊️',l:'Peaceful',cat:'Calm & Grounded',z:'calm',ns:'regulated'},{id:'content',e:'🙂',l:'Content',cat:'Calm & Grounded',z:'calm',ns:'regulated'},{id:'cozy',e:'☕',l:'Cozy / Rested',cat:'Calm & Grounded',z:'calm',ns:'regulated'},{id:'relieved',e:'😮‍💨',l:'Relieved',cat:'Calm & Grounded',z:'calm',ns:'regulated'},{id:'clear',e:'💧',l:'Clear-Headed',cat:'Calm & Grounded',z:'calm',ns:'regulated'},{id:'balanced',e:'⚖️',l:'Balanced',cat:'Calm & Grounded',z:'calm',ns:'regulated'},{id:'gentle',e:'🍃',l:'Gentle',cat:'Calm & Grounded',z:'calm',ns:'regulated'},
{id:'focused',e:'🎯',l:'Focused',cat:'Focused & Reflective',z:'focused',ns:'regulated'},{id:'determined',e:'💪',l:'Determined',cat:'Focused & Reflective',z:'focused',ns:'regulated'},{id:'curious',e:'🧭',l:'Curious',cat:'Focused & Reflective',z:'focused',ns:'regulated'},{id:'neutral',e:'😐',l:'Steady / Neutral',cat:'Focused & Reflective',z:'focused',ns:'regulated'},{id:'reflective',e:'🪞',l:'Reflective',cat:'Focused & Reflective',z:'focused',ns:'regulated'},{id:'creative',e:'🎨',l:'Creative',cat:'Focused & Reflective',z:'focused',ns:'regulated'},{id:'patient',e:'🕰️',l:'Patient',cat:'Focused & Reflective',z:'focused',ns:'regulated'},{id:'meh',e:'😶',l:'Flat / Meh',cat:'Focused & Reflective',z:'focused',ns:'hypo'},
{id:'anxious',e:'😟',l:'Anxious',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},{id:'panicked',e:'💓',l:'Panicked / Racing',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},{id:'overwhelmed',e:'🌊',l:'Overwhelmed',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},{id:'stretched',e:'🌪️',l:'Stressed',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},{id:'restless',e:'⚡',l:'Restless',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},{id:'on_edge',e:'👁️',l:'On Edge',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},{id:'scattered',e:'🌀',l:'Scattered',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},{id:'pressured',e:'⏳',l:'Pressured',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},{id:'self_doubt',e:'🌫️',l:'Self-Doubt',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},{id:'overstimulated',e:'🔊',l:'Overstimulated',cat:'Anxious & Wired',z:'anxious',ns:'hyper'},
{id:'angry',e:'😠',l:'Angry',cat:'Angry & Fierce',z:'angry',ns:'hyper'},{id:'furious',e:'🔥',l:'Furious',cat:'Angry & Fierce',z:'angry',ns:'hyper'},{id:'frustrated',e:'😤',l:'Frustrated',cat:'Angry & Fierce',z:'angry',ns:'hyper'},{id:'irritated',e:'😒',l:'Irritated',cat:'Angry & Fierce',z:'angry',ns:'hyper'},{id:'resentful',e:'🧱',l:'Resentful',cat:'Angry & Fierce',z:'angry',ns:'hyper'},{id:'hurt',e:'💔',l:'Hurt / Betrayed',cat:'Angry & Fierce',z:'angry',ns:'grief'},{id:'defensive',e:'🛡️',l:'Defensive',cat:'Angry & Fierce',z:'angry',ns:'hyper'},{id:'fed_up',e:'🗯️',l:'Fed Up',cat:'Angry & Fierce',z:'angry',ns:'hyper'},
{id:'depressed',e:'🌧️',l:'Depressed',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'down',e:'☁️',l:'Down',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'low',e:'🪫',l:'Low Battery',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'heavy',e:'😔',l:'Heavy',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'hopeless',e:'🌫️',l:'Stuck / Heavy',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'sad',e:'😢',l:'Sad / Tearful',cat:'Down, Low & Tender',z:'low',ns:'grief'},{id:'grief',e:'🕯️',l:'Grief / Missing',cat:'Down, Low & Tender',z:'low',ns:'grief'},{id:'numb',e:'🪨',l:'Numb / Flat',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'lonely',e:'🌌',l:'Lonely',cat:'Down, Low & Tender',z:'low',ns:'grief'},{id:'ashamed',e:'🫂',l:'Self-Critical',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'drained',e:'😴',l:'Exhausted',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'tired',e:'🥱',l:'Tired',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'tender',e:'🤍',l:'Need Care',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'down_low',e:'🌧️',l:'Down Low',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'heartbroken',e:'🥀',l:'Heartbroken',cat:'Down, Low & Tender',z:'low',ns:'grief'},{id:'burnout',e:'🕯️',l:'Burned Out',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'frozen',e:'🧊',l:'Frozen / Shutdown',cat:'Down, Low & Tender',z:'low',ns:'hypo'},{id:'guilty',e:'⚖️',l:'Regretful',cat:'Down, Low & Tender',z:'low',ns:'hypo'}
];
const MD_INTENSITIES=[
{lvl:1,label:'Slight',dot:'·',desc:'Quiet background whisper'},
{lvl:2,label:'Moderate',dot:'••',desc:'Clear & present right now'},
{lvl:3,label:'Intense',dot:'•••',desc:'High magnitude — extra gentleness'}
];
const MD_COREG_FAMILIES=[
{id:'somatic',name:'Somatic & Autonomic Pacing',tag:'Polyvagal · DBT TIPP'},
{id:'witness',name:'Pure Witnessing & Attunement',tag:'Gestalt · Rogers · DBT L1–L4'},
{id:'reanchor',name:'Hypoarousal & Gentle Re-Anchoring',tag:'Trauma-Informed · Neuro-Care'},
{id:'compassion',name:'Compassion, Dignity & De-Shaming',tag:'CFT · ACT · Self-Compassion'},
{id:'grief',name:'Grief, Rupture & Restorative Ethics',tag:'Grief Literacy · Restorative'},
{id:'joy',name:'Active-Constructive Joy',tag:'Positive Psych ACR'},
{id:'solidarity',name:'Sociological Solidarity & Mutual Aid',tag:'Ubuntu · Care Ethics'},
{id:'boundary',name:'Boundary Protection & Safe Exit',tag:'Digital Autonomy · Consent'}
];
const MD_COREG_48=[
{id:'cg_br46',f:'somatic',e:'🌬️',l:'Breathe 4–6 with me'},{id:'cg_feet',f:'somatic',e:'🦶',l:'Feet on floor together'},{id:'cg_water',f:'somatic',e:'💧',l:'Sip water alongside you'},{id:'cg_shld',f:'somatic',e:'🫧',l:'Drop shoulders slowly'},{id:'cg_pulse',f:'somatic',e:'🫀',l:'Slow pulse with you'},{id:'cg_cool',f:'somatic',e:'🌡️',l:'Cool splash / reset'},
{id:'cg_sit',f:'witness',e:'🫂',l:'Sitting beside you'},{id:'cg_wit',f:'witness',e:'👁️',l:'I witness this'},{id:'cg_hold',f:'witness',e:'🕯️',l:'Holding quiet space'},{id:'cg_wave',f:'witness',e:'🌊',l:'I feel the weight of this'},{id:'cg_nowd',f:'witness',e:'🤍',l:'No words needed'},{id:'cg_sens',f:'witness',e:'🪞',l:'Makes complete sense'},
{id:'cg_soft',f:'reanchor',e:'☀️',l:'Soft light, zero rush'},{id:'cg_tiny',f:'reanchor',e:'🪶',l:'Tiny warmth, no reply needed'},{id:'cg_wrap',f:'reanchor',e:'🧣',l:'Wrapped in calm'},{id:'cg_lowd',f:'reanchor',e:'🍃',l:'Low-demand check-in'},{id:'cg_pace',f:'reanchor',e:'⏳',l:'Move at your own pace'},{id:'cg_grnd',f:'reanchor',e:'🪨',l:'Steady ground beneath you'},
{id:'cg_nosh',f:'compassion',e:'🫶',l:'Zero shame here'},{id:'cg_hum',f:'compassion',e:'🌿',l:'Human & imperfect'},{id:'cg_bnd',f:'compassion',e:'🛡️',l:'Your boundary is valid'},{id:'cg_gent',f:'compassion',e:'🕊️',l:'Gentleness over perfection'},{id:'cg_engh',f:'compassion',e:'⚖️',l:'You did enough today'},{id:'cg_wrth',f:'compassion',e:'🌱',l:'Still worthy on low days'},
{id:'cg_loss',f:'grief',e:'🥀',l:'Honouring your loss'},{id:'cg_rain',f:'grief',e:'🌧️',l:'Staying in the rain with you'},{id:'cg_mem',f:'grief',e:'🕊️',l:'Peace for heavy memories'},{id:'cg_rep',f:'grief',e:'🤝',l:'Open to calm repair'},{id:'cg_lstn',f:'grief',e:'🧭',l:'Listening without agenda'},{id:'cg_trth',f:'grief',e:'📜',l:'Respecting your truth'},
{id:'cg_cel',f:'joy',e:'✨',l:'Celebrating this deeply'},{id:'cg_prd',f:'joy',e:'🏆',l:'Proud of your effort'},{id:'cg_sav',f:'joy',e:'🌻',l:'Savouring this with you'},{id:'cg_dnc',f:'joy',e:'🎶',l:'Dancing in your corner'},{id:'cg_lgt',f:'joy',e:'🌟',l:'Your light lifts the room'},{id:'cg_mom',f:'joy',e:'🚀',l:'Cheering your momentum'},
{id:'cg_bel',f:'solidarity',e:'🏡',l:'You belong here'},{id:'cg_mile',f:'solidarity',e:'🤝',l:'Walking the mile with you'},{id:'cg_care',f:'solidarity',e:'🍲',l:'Practical care on standby'},{id:'cg_call',f:'solidarity',e:'📞',l:'Free for a calm check-in'},{id:'cg_lamp',f:'solidarity',e:'🔦',l:'Carrying a lamp beside you'},{id:'cg_tog',f:'solidarity',e:'🌍',l:'We carry this together'},
{id:'cg_rest',f:'boundary',e:'🌙',l:'Rest easy, log off safe'},{id:'cg_qui',f:'boundary',e:'🔕',l:'Protecting your quiet'},{id:'cg_spc',f:'boundary',e:'🚧',l:'Respecting your space'},{id:'cg_rch',f:'boundary',e:'🔋',l:'Recharge guilt-free'},{id:'cg_ret',f:'boundary',e:'🧭',l:'Here when you return'},{id:'cg_harb',f:'boundary',e:'🛟',l:'Safe harbour open'}
];
let _pulseRec={active:false,targetPulseId:'',maxSec:20,elapsed:0,meter:0,sharpFrames:0,totalFrames:0,blocked:false,cooldownSec:0,draftUrl:'',draftDur:0,recorder:null,stream:null,analyser:null,vuTimer:null,coolTimer:null,chunks:[]};
let _pulseOpenDrawerId='',_pulseCoBreatheId='',_pulseCoBreathePhase='inhale',_pulseCoBreatheTimer=null,_pulseCoBreatheCycles=0;
let _pulseViewOpenedAt=Date.now(),_resHoldTimer=null,_resHoldEl=null,_resHoldFired=false,_resBloomUntil=0;
const MD_RELIEF_ECHO_KEY='morndel_relief_echo_v8';
const MD_RELIEF_PHRASES={
breathe:{icon:'🤍',btn:'Helped me breathe easier',echo:'Someone you sat beside just breathed a little easier.'},
heard:{icon:'🌿',btn:'Felt genuinely heard',echo:'Someone you held space for felt genuinely heard without pressure.'},
lighter:{icon:'✨',btn:'Lifted my load',echo:'A quiet ripple returned: your presence made a heavy moment lighter.'}
};
function ensureResonanceState(){
if(!state.resonance||typeof state.resonance!=='object'){
state.resonance={warmthLevel:22,lastUpdatedTs:Date.now(),soundOn:true,petals:[],recentActionTs:[],unseenEchoes:[],fatigueShieldUntil:0};
}
const r=state.resonance;
if(!Array.isArray(r.petals))r.petals=[];
if(!Array.isArray(r.recentActionTs))r.recentActionTs=[];
if(!Array.isArray(r.unseenEchoes))r.unseenEchoes=[];
if(typeof r.soundOn!=='boolean')r.soundOn=true;
const now=Date.now(),elapsedHrs=Math.max(0,(now-(Number(r.lastUpdatedTs)||now))/3600000);
if(elapsedHrs>0.25){
const target=18;
const cur=Number(r.warmthLevel)||22;
r.warmthLevel=Math.round((target+(cur-target)*Math.exp(-elapsedHrs/28))*10)/10;
r.lastUpdatedTs=now;
}
r.recentActionTs=r.recentActionTs.filter(ts=>(now-ts)<3600000);
return r;
}
function playResonanceChord(tier='attuned'){
const r=ensureResonanceState();
if(!r.soundOn||state.stillness)return;
try{
const ctx=ensureAudio();if(!ctx)return;
const now=ctx.currentTime,dest=masterLimiter||ctx.destination;
const notes=tier==='echo'
?[{f:324,d:0,v:0.048,rel:2.2},{f:432,d:0.11,v:0.062,rel:2.4},{f:540,d:0.22,v:0.055,rel:2.5},{f:648,d:0.34,v:0.058,rel:2.7},{f:864,d:0.48,v:0.036,rel:2.8}]
:(tier==='deep'
?[{f:432,d:0,v:0.055,rel:1.9},{f:540,d:0.09,v:0.046,rel:2.0},{f:648,d:0.18,v:0.052,rel:2.2}]
:[{f:432,d:0,v:0.046,rel:1.45},{f:648,d:0.08,v:0.040,rel:1.65}]);
notes.forEach(n=>{
const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
o.type=tier==='echo'?'sine':'triangle';
o.frequency.value=n.f;
lp.type='lowpass';lp.frequency.value=1650;
g.gain.setValueAtTime(0.0001,now+n.d);
g.gain.linearRampToValueAtTime(n.v,now+n.d+0.055);
g.gain.exponentialRampToValueAtTime(0.0001,now+n.d+n.rel);
o.connect(lp);lp.connect(g);g.connect(dest);
o.start(now+n.d);o.stop(now+n.d+n.rel+0.05);
});
}catch(e){}
}
function triggerOrganicResonance(kind='attuned',privateNote='',opts={}){
const r=ensureResonanceState(),now=Date.now();
const burstCount=r.recentActionTs.filter(ts=>(now-ts)<8000).length;
if(kind!=='relief_echo'&&burstCount>=2){
showToast('🌿 Pause a breath — genuine care lands when you stay present with one person');
return{bloomed:false,reason:'velocity_guard'};
}
if(kind!=='relief_echo'&&r.recentActionTs.length>=5){
r.fatigueShieldUntil=now+900000;
saveState(false);
showToast('🛡️ Your empathy has been generous this hour — rest and nourish your own battery too');
return{bloomed:false,reason:'fatigue_shield'};
}
const dwellSec=(now-_pulseViewOpenedAt)/1000;
const mindfulBonus=(opts.mindfulHold||dwellSec>=4||kind==='cobreathe'||kind==='whisper'||kind==='relief_echo');
const gain=kind==='relief_echo'?18:(kind==='cobreathe'||kind==='whisper'?14:(opts.mindfulHold?11:(opts.highAttunement?9:6)));
r.warmthLevel=Math.min(100,Math.round((Number(r.warmthLevel)||18)+gain));
r.lastUpdatedTs=now;
if(kind!=='relief_echo')r.recentActionTs.push(now);
const hueMap={attuned:168,cobreathe:204,whisper:258,relief_echo:42,pact_lift:145};
r.petals.unshift({id:'pt_'+uid(),ts:now,kind,hue:hueMap[kind]||168,mindful:!!mindfulBonus,note:scrubUserText(privateNote||'')});
if(r.petals.length>14)r.petals.length=14;
_resBloomUntil=now+3200;
if(kind==='relief_echo'){
playResonanceChord('echo');
tactileTick('echo');
}else if(kind==='cobreathe'||kind==='whisper'||opts.mindfulHold){
playResonanceChord('deep');
tactileTick('resonance');
}else if(mindfulBonus){
playResonanceChord('attuned');
tactileTick('breathe');
}else{
tactileTick('tap');
}
saveState(false);
return{bloomed:true,mindful:mindfulBonus};
}
function sendPulseReliefEcho(pulseId,reliefKey='breathe'){
const p=ensurePulseState(),en=p.entries.find(x=>x.id===pulseId),acct=getActiveCommsAccount();
const meta=MD_RELIEF_PHRASES[reliefKey]||MD_RELIEF_PHRASES.breathe;
if(!en||en.authorId!==acct.id)return;
if(en.reliefSentKey===reliefKey){showToast('Quiet echo already shared');return;}
en.reliefSentKey=reliefKey;
en.updatedTs=Date.now();
const supporterIds=new Set();
(en.sentBy||[]).forEach(k=>{const sid=String(k||'').split(':')[0];if(sid&&sid!==acct.id)supporterIds.add(sid);});
(en.whispers||[]).forEach(w=>{if(w&&w.senderId&&w.senderId!==acct.id)supporterIds.add(w.senderId);});
const echoPkt={
id:'ec_'+uid(),ts:Date.now(),reliefKey,icon:meta.icon,
phrase:meta.echo,targetIds:Array.from(supporterIds)
};
try{
let list=[];try{const prev=JSON.parse(localStorage.getItem(MD_RELIEF_ECHO_KEY)||'[]');if(Array.isArray(prev))list=prev;}catch(e){}
list.unshift(echoPkt);
localStorage.setItem(MD_RELIEF_ECHO_KEY,JSON.stringify(list.slice(0,24)));
if(syncChannel)syncChannel.postMessage({type:'pulse_relief_echo',sender:_mdTabInstanceId,echo:echoPkt});
}catch(e){}
pushPulseMesh();tactileTick('breathe');saveState();renderWorkspace();
showToast(`${meta.icon} Sent a quiet, anonymous echo of relief to everyone who held space`);
}
function handleIncomingReliefEcho(echoPkt){
if(!echoPkt||!echoPkt.id)return;
const acct=getActiveCommsAccount(),r=ensureResonanceState();
if(Array.isArray(echoPkt.targetIds)&&echoPkt.targetIds.length&&!echoPkt.targetIds.includes(acct.id))return;
if(r.unseenEchoes.some(x=>x.id===echoPkt.id)||r.petals.some(x=>x.echoId===echoPkt.id))return;
setTimeout(()=>{
const rr=ensureResonanceState();
if(rr.unseenEchoes.some(x=>x.id===echoPkt.id))return;
rr.unseenEchoes.unshift({id:echoPkt.id,ts:Date.now(),icon:echoPkt.icon||'🤍',phrase:scrubUserText(echoPkt.phrase||'Someone you held space for just breathed a little easier.')});
if(rr.unseenEchoes.length>4)rr.unseenEchoes.length=4;
rr.lastEchoTs=Date.now();
triggerOrganicResonance('relief_echo',echoPkt.phrase);
if(rr.petals[0])rr.petals[0].echoId=echoPkt.id;
saveState(false);
if(state.activeTab==='today'&&state.todaySub==='pulse')renderWorkspace();
showToast(`${echoPkt.icon||'🤍'} ${echoPkt.phrase}`);
},1800);
}
function pullPendingReliefEchoes(){
try{
const raw=localStorage.getItem(MD_RELIEF_ECHO_KEY);if(!raw)return;
const list=JSON.parse(raw);if(!Array.isArray(list))return;
const acct=getActiveCommsAccount(),r=ensureResonanceState();
for(const ec of list.slice(0,8)){
if(!ec||!ec.id)continue;
if(Array.isArray(ec.targetIds)&&ec.targetIds.length&&!ec.targetIds.includes(acct.id))continue;
if(r.unseenEchoes.some(x=>x.id===ec.id)||r.petals.some(x=>x.echoId===ec.id))continue;
r.unseenEchoes.unshift({id:ec.id,ts:ec.ts||Date.now(),icon:ec.icon||'🤍',phrase:scrubUserText(ec.phrase||'Someone you held space for just breathed a little easier.')});
r.petals.unshift({id:'pt_'+uid(),echoId:ec.id,ts:Date.now(),kind:'relief_echo',hue:42,mindful:true,note:scrubUserText(ec.phrase||'')});
r.warmthLevel=Math.min(100,(Number(r.warmthLevel)||18)+16);
playResonanceChord('echo');tactileTick('echo');
}
if(r.unseenEchoes.length>4)r.unseenEchoes.length=4;
if(r.petals.length>14)r.petals.length=14;
}catch(e){}
}
function acknowledgeReliefEcho(echoId){
const r=ensureResonanceState();
r.unseenEchoes=r.unseenEchoes.filter(x=>x.id!==echoId);
tactileTick('breathe');saveState(false);renderWorkspace();
}
function beginGestureMindfulHold(el,pulseId,gestureId){
cancelGestureMindfulHold();
_resHoldFired=false;_resHoldEl=el;
_resHoldTimer=setTimeout(()=>{
_resHoldFired=true;
if(_resHoldEl)_resHoldEl.classList.add('attuned-hold');
sendCoRegGesture(pulseId,gestureId,{mindfulHold:true});
},700);
}
function cancelGestureMindfulHold(){
if(_resHoldTimer){clearTimeout(_resHoldTimer);_resHoldTimer=null;}
if(_resHoldEl){_resHoldEl.classList.remove('attuned-hold');_resHoldEl=null;}
}
function onGestureClick(pulseId,gestureId){
if(_resHoldFired){_resHoldFired=false;return;}
cancelGestureMindfulHold();
sendCoRegGesture(pulseId,gestureId,{mindfulHold:false});
}
function renderPrivateResonanceSanctuaryHtml(){
pullPendingReliefEchoes();
const r=ensureResonanceState(),now=Date.now();
const isBlooming=now<_resBloomUntil;
const warmth=Math.max(10,Math.min(100,Number(r.warmthLevel)||18));
const petalCount=Math.max(4,Math.min(12,4+Math.round((warmth/100)*8)));
const isFatigueGuarded=r.recentActionTs.length>=5||now<(Number(r.fatigueShieldUntil)||0);
const stateLabel=isFatigueGuarded?'Rest Your Own Battery (Empathy Full)':(warmth>=70?'Deep Warm Resonance':(warmth>=42?'Steady Quiet Warmth':'Calm & Grounded Presence'));
const petalsSvg=Array.from({length:petalCount},(_,i)=>{
const ang=(360/petalCount)*i;
const pt=r.petals[i];
const hue=pt?pt.hue:(162+(i*14)%65);
const scale=(0.68+(warmth/100)*0.34).toFixed(2);
const op=(0.35+(warmth/100)*0.55).toFixed(2);
return `<ellipse class="res-petal" cx="32" cy="17" rx="5.2" ry="11.5" fill="hsla(${hue},68%,54%,${op})" transform="rotate(${ang} 32 32) scale(${scale})"/>`;
}).join('');
return `<div class="stack" style="gap:8px">
    ${r.unseenEchoes.map(ec=>`<div class="res-echo-banner"><span>${esc(ec.icon)} <b>Quiet Echo of Relief:</b> ${esc(ec.phrase)}</span><button type="button" class="btn btn-sm btn-soft" data-action="d235" data-a0="${esc(ec.id)}">🤍 Hold Warmth</button></div>`).join('')}
    <section class="res-sanctuary ${isBlooming?'blooming':''}" aria-label="Private Compassion Resonance Sanctuary">
      <div class="res-sanctuary-lead">
        <div class="res-lotus-wrap" aria-hidden="true">
          <svg class="res-lotus-svg" viewBox="0 0 64 64">${petalsSvg}<circle cx="32" cy="32" r="6.5" fill="var(--accent)" opacity="0.9"/><circle cx="32" cy="32" r="2.8" fill="#fef08a"/></svg>
        </div>
        <div class="res-sanctuary-copy">
          <div class="res-sanctuary-head">
            <span class="res-sanctuary-title">🌱 Private Compassion Resonance</span>
            <span class="badge ${isFatigueGuarded?'b-warm':'b-green'}">${esc(stateLabel)}</span>
          </div>
          <div class="res-sanctuary-sub">100% private to your nervous system · Zero public scores, ranks, or reciprocity ledgers · Hold any gesture gently (~0.7s) or Co-Breathe together for warm harmonic resonance.</div>
        </div>
      </div>
      <div class="res-sanctuary-actions">
        <button type="button" class="btn btn-sm ${r.soundOn?'btn-soft':''}" data-action="d236" title="Toggle soft 432Hz harmonic resonance chimes">${r.soundOn?'🔔 Harmonics ON':'🔕 Harmonics OFF'}</button>
        <button type="button" class="btn btn-sm btn-ghost" data-action="d237" title="How this non-toxic dopamine loop works">🧠 Ethics</button>
      </div>
    </section>
  </div>`;
}
function openResonanceEthicsModal(){
openModal(`<div class="between mb-10"><div class="card-title">🧠 Organic Non-Toxic Dopamine &amp; Anti-Manipulation Charter</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>
  <div class="stack" style="gap:9px;font-size:12.6px;color:var(--text-soft)">
    <div class="kpi" style="gap:3px"><b>1. Private Inner Resonance Only (Zero Clout)</b><span>No public helper scores, leaderboards, karma counts, or shareable badges exist. Your living bloom is visible only to you, removing every incentive to perform care for status.</span></div>
    <div class="kpi" style="gap:3px"><b>2. Recipient-Triggered Anonymous Echo of Relief</b><span>Authentic dopamine fires from genuine prosocial impact—when someone you supported optionally taps <i>"Helped me breathe easier"</i>, an anonymous warm ripple returns with zero names attached, eliminating reciprocity debt or manipulation.</span></div>
    <div class="kpi" style="gap:3px"><b>3. Presence Velocity Guard &amp; Mindful Hold</b><span>Rapid spam-clicking across cards gets zero harmonic or visual reward. Pausing, holding a gesture gently (~0.7s), completing a synced 4–6 Co-Breathe, or speaking a calm 10s voice whisper unlocks warm 432Hz harmonic &amp; somatic heartbeat feedback.</span></div>
    <div class="kpi" style="gap:3px"><b>4. Compassion Fatigue Shield</b><span>After 5 deep resonance moments in an hour, rewards softly taper and invite you to rest—protecting against compulsive over-giving and caregiver burnout.</span></div>
  </div>`);
}
function ensurePulseState(){
if(!state.pulse||typeof state.pulse!=='object')state.pulse={viewMode:'live',livePaused:false,historyLimit:24,selectedEmoId:'calm',intensity:2,consent:'gestures',zoneFilter:'all',geoZone:'local',autoTranslate:true,searchQ:'',shieldedIds:[],shieldedSenders:[],entries:[]};
const p=state.pulse;
if(!Array.isArray(p.entries))p.entries=[];
if(!Array.isArray(p.shieldedIds))p.shieldedIds=[];
if(!Array.isArray(p.shieldedSenders))p.shieldedSenders=[];
if(!['live','1h','today','history'].includes(p.viewMode))p.viewMode='live';
if(!p.selectedEmoId)p.selectedEmoId='calm';
if(![1,2,3].includes(Number(p.intensity)))p.intensity=2;
if(!['silent','gestures','whispers'].includes(p.consent))p.consent='gestures';
if(!MD_GEO_ZONES.some(z=>z.id===p.geoZone))p.geoZone='local';
if(typeof p.autoTranslate!=='boolean')p.autoTranslate=true;
p.entries=p.entries.filter(e=>!_isLegacySeedPulseEntry(e));
return p;
}
function setPulseGeoZone(zoneId){
const p=ensurePulseState();
const z=getGeoZoneMeta(zoneId);
p.geoZone=z.id;
tactileTick('tap');saveState();renderWorkspace();
showToast(`${z.icon} Pulse Zone: ${z.label} — ${z.desc}`);
}
function _isLegacySeedPulseEntry(e){
if(!e||typeof e!=='object')return true;
const id=String(e.id||''),aid=String(e.authorId||'');
if(/^pl_seed/i.test(id)||/^acc_seed/i.test(aid))return true;
if(typeof _isLegacySeedAuthorHash==='function'&&_isLegacySeedAuthorHash(e.authorName)&&(!aid||/^acc_seed/i.test(aid)||!e.authorHandle))return true;
return false;
}
function getEmotionById(id){return MD_EMOTIONS_70.find(x=>x.id===id)||MD_EMOTIONS_70.find(x=>x.id==='calm');}
function getDynamicGesturesForPulse(entry){
const emo=getEmotionById(entry.emoId);
const famPick=(fams)=>fams.flatMap(f=>MD_COREG_48.filter(g=>g.f===f).slice(0,2)).slice(0,6);
if(emo.ns==='grief')return{primary:famPick(['grief','witness','solidarity']),allowedFamilies:['grief','witness','compassion','reanchor','solidarity','boundary']};
if(emo.z==='anxious'||emo.z==='angry'||emo.ns==='hyper')return{primary:famPick(['somatic','witness','boundary']),allowedFamilies:['somatic','witness','compassion','grief','solidarity','boundary']};
if(emo.z==='low'||emo.ns==='hypo')return{primary:famPick(['reanchor','compassion','solidarity']),allowedFamilies:['reanchor','compassion','witness','grief','solidarity','boundary']};
if(emo.z==='radiant'||emo.z==='love')return{primary:famPick(['joy','solidarity','compassion']),allowedFamilies:['joy','solidarity','compassion','witness','boundary']};
return{primary:famPick(['witness','solidarity','boundary']),allowedFamilies:['witness','solidarity','compassion','somatic','joy','boundary']};
}
function pushPulseMesh(){
try{
const p=ensurePulseState();
let prev=[];try{const r=JSON.parse(localStorage.getItem(MD_PULSE_MESH_KEY)||'[]');if(Array.isArray(r))prev=r;}catch(e){}
const merged=_mdMergeByIdCrdt(prev,p.entries).filter(e=>!_isLegacySeedPulseEntry(e)).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,120);
localStorage.setItem(MD_PULSE_MESH_KEY,JSON.stringify(merged));
}catch(e){}
}
function pullPulseMesh(){
try{
const p=ensurePulseState(),raw=localStorage.getItem(MD_PULSE_MESH_KEY);if(!raw)return false;
const arr=JSON.parse(raw);if(!Array.isArray(arr))return false;
p.entries=_mdMergeByIdCrdt(p.entries,arr).filter(e=>!_isLegacySeedPulseEntry(e)).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,120);
return true;
}catch(e){return false;}
}
function handleIncomingPulseBroadcast(entry){
if(!entry||!entry.id||_isLegacySeedPulseEntry(entry))return;
const p=ensurePulseState();
if(p.entries.some(x=>x.id===entry.id))return;
p.entries.unshift(entry);
if(p.entries.length>120)p.entries.length=120;
saveState(false);
if(state.activeTab==='today'&&state.todaySub==='pulse')renderWorkspace();
}
function handleIncomingPulseGesture(msg){
const p=ensurePulseState(),en=p.entries.find(x=>x.id===msg.pulseId);
if(!en||!msg.gestureId)return;
en.gestures=en.gestures||{};
en.gestures[msg.gestureId]=(Number(en.gestures[msg.gestureId])||0)+1;
en.updatedTs=Date.now();
saveState(false);
if(state.activeTab==='today'&&state.todaySub==='pulse')renderWorkspace();
}
function formatPulseRelTime(ts){
const diff=Math.max(0,Math.floor((Date.now()-Number(ts||0))/1000));
const loc=typeof getActiveLangCode==='function'?getActiveLangCode():'en-GB';
try{
if(typeof Intl!=='undefined'&&typeof Intl.RelativeTimeFormat==='function'){
const rtf=new Intl.RelativeTimeFormat(loc,{numeric:'auto',style:'narrow'});
if(diff<5)return rtf.format(0,'second');
if(diff<60)return rtf.format(-diff,'second');
if(diff<3600)return rtf.format(-Math.floor(diff/60),'minute');
if(diff<86400)return rtf.format(-Math.floor(diff/3600),'hour');
}
}catch(e){}
if(diff<5)return tText('just now');
if(diff<60)return `${diff}s`;
if(diff<3600)return `${Math.floor(diff/60)}m`;
if(diff<86400)return `${Math.floor(diff/3600)}h`;
return new Date(ts).toLocaleDateString(loc,{day:'numeric',month:'short'});
}
function tickLivePulseClock(){
if(state.activeTab!=='today'||state.todaySub!=='pulse')return;
const p=ensurePulseState();
if(p.viewMode!=='live'||p.livePaused)return;
document.querySelectorAll('[data-pulse-ts]').forEach(el=>{
const ts=Number(el.getAttribute('data-pulse-ts')||0);
if(ts)el.textContent=formatPulseRelTime(ts);
});
}
function selectPulseEmotion(id){
const p=ensurePulseState();
p.selectedEmoId=id;
tactileTick('tap');saveState(false);renderWorkspace();
}
function setPulseIntensity(lvl){
const p=ensurePulseState();
p.intensity=Math.max(1,Math.min(3,Number(lvl)||2));
tactileTick('tap');saveState(false);renderWorkspace();
}
function setPulseConsent(mode){
const p=ensurePulseState();
p.consent=['silent','gestures','whispers'].includes(mode)?mode:'gestures';
tactileTick('tap');saveState(false);renderWorkspace();
}
function setPulseViewMode(mode){
const p=ensurePulseState();
p.viewMode=['live','1h','today','history'].includes(mode)?mode:'live';
if(mode==='history'&&(!p.historyLimit||p.historyLimit<24))p.historyLimit=24;
tactileTick('tap');saveState(false);renderWorkspace();
}
function resetPulseVoiceDraft(){
if(_pulseRec.vuTimer){clearInterval(_pulseRec.vuTimer);_pulseRec.vuTimer=null;}
if(_pulseRec.coolTimer){clearInterval(_pulseRec.coolTimer);_pulseRec.coolTimer=null;}
if(_pulseRec.stream){_pulseRec.stream.getTracks().forEach(t=>{try{t.stop();}catch(e){}});_pulseRec.stream=null;}
_pulseRec={active:false,targetPulseId:'',maxSec:20,elapsed:0,meter:0,sharpFrames:0,totalFrames:0,blocked:false,cooldownSec:0,draftUrl:'',draftDur:0,recorder:null,stream:null,analyser:null,vuTimer:null,coolTimer:null,chunks:[]};
if(state.activeTab==='today'&&state.todaySub==='pulse')renderWorkspace();
}
async function startPulseLiveVoice(targetPulseId=''){
if(_pulseRec.active){stopPulseLiveVoice();return;}
if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof MediaRecorder==='undefined'){
showToast('Live microphone recording is unavailable on this browser');return;
}
resetPulseVoiceDraft();
const maxSec=targetPulseId?10:20;
_pulseRec.active=true;_pulseRec.targetPulseId=targetPulseId;_pulseRec.maxSec=maxSec;_pulseRec.elapsed=0;_pulseRec.sharpFrames=0;_pulseRec.totalFrames=0;_pulseRec.blocked=false;
const started=Date.now();
_duckAudioForWalkie(true);
renderWorkspace();
try{
const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false}});
_pulseRec.stream=stream;
const ctx=ensureAudio();
if(ctx){
const src=ctx.createMediaStreamSource(stream);
const an=ctx.createAnalyser();an.fftSize=512;
src.connect(an);_pulseRec.analyser=an;
const td=new Float32Array(an.fftSize);
_pulseRec.vuTimer=setInterval(()=>{
if(!_pulseRec.active||!_pulseRec.analyser)return;
_pulseRec.elapsed=Math.min(maxSec,(Date.now()-started)/1000);
_pulseRec.analyser.getFloatTimeDomainData(td);
let sumSq=0,peak=0;
for(let i=0;i<td.length;i++){const v=Math.abs(td[i]);sumSq+=v*v;if(v>peak)peak=v;}
const rms=Math.sqrt(sumSq/td.length);
_pulseRec.meter=Math.min(100,Math.round(rms*260));
_pulseRec.totalFrames++;
if(rms>0.36||peak>0.94)_pulseRec.sharpFrames++;
const vf=document.getElementById('pulseVoiceVuFill'),elLbl=document.getElementById('pulseVoiceElapsed');
if(vf)vf.style.width=_pulseRec.meter+'%';
if(elLbl)elLbl.textContent=`${_pulseRec.elapsed.toFixed(1)}s / ${maxSec}s`;
if(_pulseRec.elapsed>=maxSec)stopPulseLiveVoice();
},90);
}
const mime=MediaRecorder.isTypeSupported('audio/webm;codecs=opus')?'audio/webm;codecs=opus':(MediaRecorder.isTypeSupported('audio/mp4')?'audio/mp4':'');
const mr=mime?new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:64000}):new MediaRecorder(stream);
_pulseRec.recorder=mr;_pulseRec.chunks=[];
mr.ondataavailable=ev=>{if(ev.data&&ev.data.size>0)_pulseRec.chunks.push(ev.data);};
mr.onstop=()=>{
if(_pulseRec.vuTimer){clearInterval(_pulseRec.vuTimer);_pulseRec.vuTimer=null;}
if(_pulseRec.stream){_pulseRec.stream.getTracks().forEach(t=>{try{t.stop();}catch(e){}});_pulseRec.stream=null;}
_duckAudioForWalkie(false);
const sharpRatio=_pulseRec.totalFrames?(_pulseRec.sharpFrames/_pulseRec.totalFrames):0;
const blob=new Blob(_pulseRec.chunks,{type:mr.mimeType||'audio/webm'});
_pulseRec.active=false;
if(sharpRatio>0.26){
_pulseRec.blocked=true;_pulseRec.draftUrl='';
showToast('🛡️ Voice level was sharp or shouted — take a slow breath and record softly');
renderWorkspace();return;
}
if(blob.size<400){showToast('Recording too brief — hold mic for at least 1 second');renderWorkspace();return;}
const rdr=new FileReader();
rdr.onload=()=>{
_pulseRec.draftUrl=String(rdr.result||'');
_pulseRec.draftDur=Math.max(1,Math.round(_pulseRec.elapsed*10)/10);
_pulseRec.cooldownSec=3;
renderWorkspace();
_pulseRec.coolTimer=setInterval(()=>{
_pulseRec.cooldownSec=Math.max(0,_pulseRec.cooldownSec-1);
const cb=document.getElementById('pulseCoolSendBtn');
if(cb){
cb.disabled=_pulseRec.cooldownSec>0;
cb.textContent=_pulseRec.cooldownSec>0?`🌬️ Settle Breath (${_pulseRec.cooldownSec}s)...`:(_pulseRec.targetPulseId?'🕊️ Send Gentle Whisper':'✨ Share Pulse + Voice');
}
if(_pulseRec.cooldownSec<=0){clearInterval(_pulseRec.coolTimer);_pulseRec.coolTimer=null;}
},1000);
};
rdr.readAsDataURL(blob);
};
mr.start();
}catch(e){
_pulseRec.active=false;_duckAudioForWalkie(false);
showToast('Microphone permission required for live voice notes');renderWorkspace();
}
}
function stopPulseLiveVoice(){
if(!_pulseRec.active)return;
if(_pulseRec.recorder&&_pulseRec.recorder.state!=='inactive'){try{_pulseRec.recorder.stop();}catch(e){}}
else resetPulseVoiceDraft();
}
function playPulseAudioUrl(url){
if(!url)return;
try{
_duckAudioForWalkie(true);
const a=new Audio(url);
a.onended=()=>_duckAudioForWalkie(false);
a.onerror=()=>_duckAudioForWalkie(false);
a.play().catch(()=>_duckAudioForWalkie(false));
}catch(e){}
}
function publishHumanPulse(withVoice=false){
if(withVoice&&_pulseRec.cooldownSec>0){showToast('Take a calm breath until the 3s settle buffer finishes');return;}
const p=ensurePulseState(),acct=getActiveCommsAccount(),emo=getEmotionById(p.selectedEmoId);
const zoneId=p.geoZone||'local';
const entry={
id:'pl_'+uid(),ts:Date.now(),updatedTs:Date.now(),
authorId:acct.id,authorName:acct.displayName||state.userName||'Member',authorAvatar:acct.avatar,
authorLang:getActiveLangCode(),authorLocation:inferUserGeoTag(zoneId),geoZone:zoneId,
emoId:emo.id,intensity:p.intensity||2,consent:p.consent||'gestures',
voiceUrl:(withVoice&&!_pulseRec.targetPulseId)?_pulseRec.draftUrl:'',voiceLang:getActiveLangCode(),
voiceDur:(withVoice&&!_pulseRec.targetPulseId)?_pulseRec.draftDur:0,
gestures:{},sentBy:[],whispers:[]
};
p.entries.unshift(entry);
if(p.entries.length>120)p.entries.length=120;
if(withVoice)resetPulseVoiceDraft();
pushPulseMesh();tactileTick('done');saveState();
try{if(syncChannel)syncChannel.postMessage({type:'pulse_post',sender:_mdTabInstanceId,entry,ts:Date.now()});}catch(e){}
renderWorkspace();
showToast(`${emo.e} Shared "${emo.l}" (${MD_INTENSITIES[(entry.intensity||2)-1].label})`);
}
function sendPulseWhisper(){
if(!_pulseRec.targetPulseId||!_pulseRec.draftUrl||_pulseRec.cooldownSec>0)return;
const p=ensurePulseState(),en=p.entries.find(x=>x.id===_pulseRec.targetPulseId),acct=getActiveCommsAccount();
if(!en)return;
en.whispers=en.whispers||[];
en.whispers.push({id:'wh_'+uid(),ts:Date.now(),senderId:acct.id,senderName:acct.displayName,senderAvatar:acct.avatar,voiceUrl:_pulseRec.draftUrl,voiceDur:_pulseRec.draftDur});
en.updatedTs=Date.now();
resetPulseVoiceDraft();pushPulseMesh();
triggerOrganicResonance('whisper','Shared a calm acoustic-guarded voice whisper',{highAttunement:true});
saveState();renderWorkspace();
showToast('🕊️ Gentle voice whisper delivered with calm resonance');
}
function sendCoRegGesture(pulseId,gestureId,opts={}){
const p=ensurePulseState(),en=p.entries.find(x=>x.id===pulseId),acct=getActiveCommsAccount();
const g=MD_COREG_48.find(x=>x.id===gestureId);
if(!en||!g)return;
en.gestures=en.gestures||{};en.sentBy=en.sentBy||[];
const key=`${acct.id}:${gestureId}`;
if(en.sentBy.includes(key)){
en.sentBy=en.sentBy.filter(k=>k!==key);
en.gestures[gestureId]=Math.max(0,(Number(en.gestures[gestureId])||1)-1);
}else{
en.sentBy.push(key);
en.gestures[gestureId]=(Number(en.gestures[gestureId])||0)+1;
const dyn=getDynamicGesturesForPulse(en);
const highAtt=dyn.primary.some(x=>x.id===gestureId);
const isSupportingOther=en.authorId!==acct.id;
let res={bloomed:false};
if(isSupportingOther){
res=triggerOrganicResonance('attuned',`${g.e} ${g.l}`,{mindfulHold:!!opts.mindfulHold,highAttunement:highAtt});
}else{
tactileTick('breathe');
}
if(gestureId==='cg_br46')togglePulseCoBreathe(pulseId);
try{if(syncChannel)syncChannel.postMessage({type:'pulse_gesture',sender:_mdTabInstanceId,pulseId,gestureId});}catch(e){}
if(res.reason!=='velocity_guard'&&res.reason!=='fatigue_shield'){
showToast(opts.mindfulHold?`${g.e} Mindful warmth sent: "${g.l}"`:`${g.e} Sent "${g.l}"`);
}
}
en.updatedTs=Date.now();pushPulseMesh();saveState();renderWorkspace();
}
function togglePulseCoBreathe(pulseId){
if(_pulseCoBreatheTimer){clearInterval(_pulseCoBreatheTimer);_pulseCoBreatheTimer=null;}
if(_pulseCoBreatheId===pulseId){_pulseCoBreatheId='';_pulseCoBreatheCycles=0;renderWorkspace();return;}
_pulseCoBreatheId=pulseId;_pulseCoBreathePhase='inhale';_pulseCoBreatheCycles=0;renderWorkspace();
const step=()=>{
_pulseCoBreathePhase=_pulseCoBreathePhase==='inhale'?'exhale':'inhale';
const orb=document.getElementById('pulseCoOrb_'+pulseId),lbl=document.getElementById('pulseCoLbl_'+pulseId);
if(orb){orb.classList.toggle('inhale',_pulseCoBreathePhase==='inhale');orb.classList.toggle('exhale',_pulseCoBreathePhase==='exhale');}
if(lbl)lbl.textContent=_pulseCoBreathePhase==='inhale'?'Breathe in slowly (4s)...':'Exhale softly (6s)...';
if(_pulseCoBreathePhase==='exhale'){
_pulseCoBreatheCycles++;
if(_pulseCoBreatheCycles===2){
const en=ensurePulseState().entries.find(x=>x.id===pulseId);
if(en&&en.authorId!==getActiveCommsAccount().id){
triggerOrganicResonance('cobreathe','Completed synced 4–6 Co-Breathe beside someone',{highAttunement:true});
showToast('🌬️ Completed 2 calm Co-Breathe cycles together — somatic resonance bloomed');
if(state.activeTab==='today'&&state.todaySub==='pulse')renderWorkspace();
}
}
}
};
_pulseCoBreatheTimer=setInterval(step,5000);
}
function shieldPulseEntry(pulseId,muteSender=false){
const p=ensurePulseState(),en=p.entries.find(x=>x.id===pulseId);
if(!en)return;
if(!p.shieldedIds.includes(pulseId))p.shieldedIds.push(pulseId);
if(muteSender&&en.authorId&&!p.shieldedSenders.includes(en.authorId))p.shieldedSenders.push(en.authorId);
saveState();renderWorkspace();
showToast(muteSender?'🛡️ Quietly shielded sender on this device':'🛡️ Quietly tucked away from your feed');
}
function exportPulseCirclePacket(){
const p=ensurePulseState(),acct=getActiveCommsAccount();
const pkt={mdPulse:1,version:'8.5.0',ts:Date.now(),account:acct,entries:p.entries.slice(0,25).map(e=>Object.assign({},e,{voiceUrl:''}))};
_mdCopySafe('MD-PULSE://'+_mdUtf8ToB64(JSON.stringify(pkt)),'🫂 Copied MD-PULSE:// circle snapshot!');
}
function openPulseImportModal(){
openModal(`<div class="between mb-10"><div class="card-title">🔄 Sync Private Pulse Circle</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div>
  <div class="stack" style="gap:10px">
    <button type="button" class="btn btn-soft" data-action="d238">📤 Copy My MD-PULSE:// Circle Code</button>
    <textarea id="mdPulseInCode" class="textarea mono" style="min-height:70px;font-size:11px" placeholder="Paste peer MD-PULSE://... code to merge..."></textarea>
    <button type="button" class="btn btn-primary" data-action="d239">✨ Merge Peer Pulses</button>
  </div>`);
}
function ingestPulseCirclePacket(raw){
const s=String(raw||'').trim();if(!s)return;
try{
const jsonTxt=s.startsWith('MD-PULSE://')?_mdB64ToUtf8(s.slice(11)):s;
const pkt=deepSanitizeObject(JSON.parse(jsonTxt));
if(!pkt||!Array.isArray(pkt.entries)){showToast('Invalid MD-PULSE:// code');return;}
const p=ensurePulseState();
const cleanEntries=pkt.entries.filter(e=>e&&e.id&&!_isLegacySeedPulseEntry(e)).map(e=>({
id:scrubUserText(e.id),ts:Number(e.ts)||Date.now(),updatedTs:Number(e.updatedTs||e.ts)||Date.now(),
authorId:scrubUserText(e.authorId||'peer'),authorName:scrubUserText(e.authorName||'Member').slice(0,48),authorAvatar:scrubUserText(e.authorAvatar||'🧭').slice(0,8),
authorLang:scrubUserText(e.authorLang||'en-GB').slice(0,12),authorLocation:scrubUserText(e.authorLocation||'').slice(0,48),
geoZone:MD_GEO_ZONES.some(z=>z.id===e.geoZone)?e.geoZone:'local',
emoId:scrubUserText(e.emoId||'calm'),intensity:Math.max(1,Math.min(3,Number(e.intensity)||2)),consent:['silent','gestures','whispers'].includes(e.consent)?e.consent:'gestures',
voiceUrl:'',voiceDur:0,gestures:(e.gestures&&typeof e.gestures==='object')?e.gestures:{},sentBy:Array.isArray(e.sentBy)?e.sentBy.slice(0,60):[],whispers:Array.isArray(e.whispers)?e.whispers.slice(0,12):[]
}));
p.entries=_mdMergeByIdCrdt(p.entries,cleanEntries).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,120);
pushPulseMesh();saveState();closeModal();renderWorkspace();
showToast(`🫂 Merged ${pkt.entries.length} pulse check-in(s)`);
}catch(e){showToast('Could not decode MD-PULSE:// packet');}
}
function renderPulseFeedView(){
pullPulseMesh();
const p=ensurePulseState(),acct=getActiveCommsAccount(),selEmo=getEmotionById(p.selectedEmoId);
const now=Date.now(),todayStart=new Date().setHours(0,0,0,0);
const activeGeoZone=p.geoZone||'local',activeGeoTier=getGeoZoneTier(activeGeoZone);
const visibleAll=(p.entries||[]).filter(e=>!p.shieldedIds.includes(e.id)&&!p.shieldedSenders.includes(e.authorId));
const pulseZoneCounts={};
visibleAll.forEach(e=>{const z=e.geoZone||'local';pulseZoneCounts[z]=(pulseZoneCounts[z]||0)+1;});
const filtered=visibleAll.filter(e=>{
if(getGeoZoneTier(e.geoZone||'local')>activeGeoTier)return false;
if(p.viewMode==='1h')return(now-e.ts)<=3600000;
if(p.viewMode==='today')return e.ts>=todayStart;
return true;
});
const shown=p.viewMode==='history'?filtered.slice(0,p.historyLimit||24):filtered.slice(0,30);
const zCounts={radiant:0,love:0,calm:0,focused:0,anxious:0,angry:0,low:0};
filtered.forEach(e=>{const em=getEmotionById(e.emoId);zCounts[em.z]=(zCounts[em.z]||0)+1;});
const totalZ=Math.max(1,filtered.length);
const weatherSegs=[['radiant','var(--green)'],['love','var(--rose)'],['calm','var(--accent)'],['focused','var(--accent-2)'],['anxious','var(--warm)'],['angry','var(--rose)'],['low','var(--indigo)']];
const emoCats=[...new Set(MD_EMOTIONS_70.map(x=>x.cat))];
const q=String(p.searchQ||'').trim().toLowerCase();
const emoMatches=MD_EMOTIONS_70.filter(x=>(p.zoneFilter==='all'||x.cat===p.zoneFilter)&&(!q||x.l.toLowerCase().includes(q)||x.cat.toLowerCase().includes(q)));
const needsSupportBanner=(selEmo.z==='low'||selEmo.z==='anxious'||selEmo.z==='angry')&&p.intensity===3;
return `<div class="stack" style="gap:14px">
    ${renderPrivateResonanceSanctuaryHtml()}
    <section class="card" style="background:linear-gradient(125deg,var(--card) 55%,var(--indigo-soft))">
      <div class="pulse-head-row mb-10">
        <div class="pulse-head-copy">
          <div class="card-title">🫂 Human State Pulse &amp; Co-Regulation Feed${gentleHelpBtn('pulse_feed')}</div>
          <div class="card-sub">Be understood without explaining — 70-emotion spectrum, 48 calm co-regulation gestures &amp; acoustic-guarded voice across 5 barrier-free zones.</div>
        </div>
        <div class="pulse-head-actions">
          <button type="button" class="btn btn-sm btn-soft" data-action="d213">${esc(acct.avatar)} ${esc(acct.displayName)}</button>
          <button type="button" class="btn btn-sm" data-action="d240">🔄 Circle Sync</button>
        </div>
      </div>
      <div class="pulse-pace-bar">
        <div class="pulse-pace-tabs">
          <span class="pulse-pace-lbl" style="font-size:11px;font-weight:800;color:var(--text-muted)">FEED PACE:</span>
          ${[['live','⚡ Live (1s)'],['1h','🕐 1 Hour'],['today','📅 Today'],['history','∞ Infinite History']].map(([k,lbl])=>`<button type="button" class="btn btn-sm ${p.viewMode===k?'btn-primary':''}" style="min-height:27px;padding:2px 9px;font-size:11.4px" data-action="d241" data-a0="${esc(k)}">${lbl}</button>`).join('')}
          ${p.viewMode==='live'?`<button type="button" class="btn btn-sm ${p.livePaused?'btn-warm':'btn-soft'}" style="min-height:27px;padding:2px 8px;font-size:11.2px" data-action="d242">${p.livePaused?'▶ Resume 1s':'⏸ Pause 1s'}</button>`:''}
        </div>
        <span class="badge b-muted mono" style="white-space:nowrap">${filtered.length} human state(s) in view</span>
      </div>
      ${renderGeoZoneSelectorHtml('pulse',activeGeoZone,pulseZoneCounts)}
      <div style="margin-top:9px">
        <div class="between" style="font-size:11px;color:var(--text-muted);margin-bottom:4px"><span><b>Collective Human Weather</b> (honest reflection — zero algorithmic distortion)</span><span>${zCounts.calm+zCounts.radiant+zCounts.love} steady/warm · ${zCounts.anxious+zCounts.angry+zCounts.low} carrying weight</span></div>
        <div class="pulse-weather-bar">${weatherSegs.map(([z,col])=>zCounts[z]?`<div style="width:${(zCounts[z]/totalZ)*100}%;background:${col}" title="${z}: ${zCounts[z]}"></div>`:'').join('')}</div>
      </div>
    </section>

    <section class="card">
      <div class="pulse-head-row mb-10">
        <div class="pulse-head-copy">
          <div class="card-title">🎨 Express Without Words — Full 70-Emotion Spectrum</div>
          <div class="card-sub">Selected: <b>${selEmo.e} ${esc(selEmo.l)}</b> · ${MD_INTENSITIES[(p.intensity||2)-1].label} (${MD_INTENSITIES[(p.intensity||2)-1].desc})</div>
        </div>
        <div class="pulse-filter-row">
          <input class="input input-sm" value="${esc(p.searchQ||'')}" placeholder="Filter emotions..." data-on-input="d243">
          <select class="select select-sm" data-on-change="d244">
            <option value="all" ${p.zoneFilter==='all'?'selected':''}>All 7 Zones (70)</option>
            ${emoCats.map(c=>`<option value="${esc(c)}" ${p.zoneFilter===c?'selected':''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="pulse-emo-grid mb-10" style="max-height:208px;overflow-y:auto;padding-right:2px">
        ${emoMatches.map(em=>`<button type="button" class="pulse-emo-btn ${p.selectedEmoId===em.id?'active':''}" data-action="d245" data-a0="${esc(em.id)}"><span style="font-size:16px;flex-shrink:0">${em.e}</span><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(em.l)}</span></button>`).join('')}
      </div>
      <div class="grid-2 mb-10" style="gap:10px">
        <div class="kpi" style="gap:6px">
          <span class="kpi-lbl">1. Fine-Tune Intensity</span>
          <div class="pulse-seg-3">${MD_INTENSITIES.map(it=>`<button type="button" class="pulse-int-pill ${p.intensity===it.lvl?'active':''}" data-action="d246" data-a0="${it.lvl}">${it.dot} ${it.label}</button>`).join('')}</div>
        </div>
        <div class="kpi" style="gap:6px">
          <span class="kpi-lbl">2. Your Consent Boundary</span>
          <div class="pulse-seg-3">${[['silent','👁️ Silent'],['gestures','🫶 Gestures'],['whispers','🎙️ + Whispers']].map(([k,l])=>`<button type="button" class="pulse-int-pill ${p.consent===k?'active':''}" data-action="d247" data-a0="${esc(k)}" title="${k==='silent'?'Silent Witness Only':(k==='gestures'?'Co-Regulation Gestures Only':'Gestures + 10s Gentle Voice Whispers')}">${l}</button>`).join('')}</div>
        </div>
      </div>
      <div class="voice-guard-box mb-10">
        <div class="voice-guard-head">
          <div class="voice-guard-copy"><b>🎙️ Optional Live Voice Note (Max 20s)</b> <span style="color:var(--text-muted)">· Live mic only · Acoustic shouting guard · 3s cool-breath settle</span></div>
          <div class="row" style="gap:5px;flex-shrink:0">
            <button type="button" class="btn btn-sm ${_pulseRec.active&&!_pulseRec.targetPulseId?'btn-rose':'btn-soft'}" data-action="d248">${_pulseRec.active&&!_pulseRec.targetPulseId?'⏹ Stop Mic':'🎙️ Record Live Voice'}</button>
            ${_pulseRec.draftUrl&&!_pulseRec.targetPulseId?`<button type="button" class="btn btn-sm" data-action="d249">▶ Replay (${_pulseRec.draftDur}s)</button><button type="button" class="btn btn-sm btn-ghost" data-action="d250">✕ Discard</button>`:''}
          </div>
        </div>
        ${_pulseRec.active&&!_pulseRec.targetPulseId?`<div class="between" style="font-size:11.5px"><span class="mono" id="pulseVoiceElapsed">0.0s / 20s</span><span style="color:var(--green)">🛡️ Acoustic Calm Guard Active</span></div><div class="wt-vu-bar"><div class="wt-vu-fill" id="pulseVoiceVuFill" style="width:${_pulseRec.meter}%"></div></div>`:''}
        ${_pulseRec.blocked?`<div style="font-size:11.8px;color:var(--warm)">🛡️ Voice level crossed the calm prosody threshold. Take one slow breath and speak gently to record again.</div>`:''}
      </div>
      ${needsSupportBanner?`<div class="we-callout warm mb-10" style="margin-top:0"><b>🤍 High Intensity Checked In:</b> You are carrying a lot right now. ${getLocalizedCrisisHtml(true)} · or open <b>🌌 Relax Room</b> for calm breathing.</div>`:''}
      <div class="pulse-footer-row">
        <span class="pulse-footer-note">Zero free-text comments · Zero public likes/ratios · Safe co-regulation only</span>
        <div class="row" style="gap:6px;flex-shrink:0">
          ${_pulseRec.draftUrl&&!_pulseRec.targetPulseId?`<button type="button" id="pulseCoolSendBtn" class="btn btn-primary" ${_pulseRec.cooldownSec>0?'disabled':''} data-action="d251">${_pulseRec.cooldownSec>0?`🌬️ Settle Breath (${_pulseRec.cooldownSec}s)...`:'✨ Share Pulse + Voice'}</button>`:''}
          <button type="button" class="btn btn-primary" data-action="d252">${selEmo.e} Share Wordless Pulse</button>
        </div>
      </div>
    </section>

    <div class="stack" style="gap:10px">
      ${shown.length?shown.map(en=>{
const em=getEmotionById(en.emoId),intMeta=MD_INTENSITIES[(Number(en.intensity)||2)-1]||MD_INTENSITIES[1];
const dyn=getDynamicGesturesForPulse(en),isMine=en.authorId===acct.id;
const showBreathe=em.z==='anxious'||em.z==='angry'||(em.z==='low'&&en.intensity>=2);
const totalWarmth=Object.values(en.gestures||{}).reduce((s,v)=>s+(Number(v)||0),0);
const isDrawerOpen=_pulseOpenDrawerId===en.id;
const isWhispRec=_pulseRec.active&&_pulseRec.targetPulseId===en.id;
const hasWhispDraft=!!_pulseRec.draftUrl&&_pulseRec.targetPulseId===en.id;
return `<article class="pulse-card zone-${em.z}">
          <div class="pulse-card-top">
            <div class="pulse-card-author">
              <span style="font-size:26px;line-height:1;flex-shrink:0">${em.e}</span>
              <div class="pulse-card-meta">
                ${(()=>{const zm=getGeoZoneMeta(en.geoZone||'local');const foreignLang=en.authorLang&&en.authorLang!==getActiveLangCode();return `<div class="pulse-card-titleline"><b data-user-content="1">${esc(en.authorName)}</b><span class="badge b-accent">${esc(em.l)}</span><span class="badge ${en.intensity===3?'b-rose':(en.intensity===2?'b-warm':'b-muted')} mono">${intMeta.dot} ${intMeta.label}</span><span class="badge b-muted">${zm.icon} ${esc(zm.label)}${en.authorLocation?` · ${esc(en.authorLocation)}`:''}</span>${foreignLang?`<span class="badge b-green" title="Auto-translated from ${esc(en.authorLang)}">🌐 Auto-Translated</span>`:''}</div>`;})()}
                <div style="font-size:11.4px;color:var(--text-muted);line-height:1.35">${esc(em.cat)} · <span class="mono" data-pulse-ts="${en.ts}">${formatPulseRelTime(en.ts)}</span>${isMine&&totalWarmth?` · 🤍 ${totalWarmth} quiet warmth received (private to you)`:''}</div>
              </div>
            </div>
            <div class="row" style="gap:4px;flex-shrink:0">
              ${en.voiceUrl?`<button type="button" class="btn btn-sm btn-soft" data-action="d253" data-a0="${esc(en.id)}">🎙️ Listen (${en.voiceDur||'5'}s)</button>`:''}
              ${!isMine?`<button type="button" class="btn btn-sm btn-ghost" data-action="d254" data-a0="${esc(en.id)}" title="Quietly tuck away">🛡️ Shield</button>`:''}
            </div>
          </div>
          ${showBreathe?`<div class="pulse-cobreathe"><div class="pulse-cobreathe-copy"><div class="pulse-orb-sm ${_pulseCoBreatheId===en.id?_pulseCoBreathePhase:''}" id="pulseCoOrb_${esc(en.id)}"></div><span style="font-size:12px;line-height:1.35" id="pulseCoLbl_${esc(en.id)}">${_pulseCoBreatheId===en.id?'Co-Breathing together (4s in · 6s out)...':'Synced Co-Regulation: breathe 4s in · 6s out together'}</span></div><button type="button" class="btn btn-sm ${_pulseCoBreatheId===en.id?'btn-indigo':'btn-soft'}" data-action="d255" data-a0="${esc(en.id)}">${_pulseCoBreatheId===en.id?'⏹ Stop Pacer':'🌬️ Co-Breathe 4–6'}</button></div>`:''}
          ${en.consent==='silent'?`<div style="font-size:11.5px;color:var(--text-muted)">👁️ Author requested <b>Silent Witness Only</b> — hold quiet empathy without replying.</div>`:`
            <div class="coreg-grid">
              ${dyn.primary.map(g=>{const isSent=Array.isArray(en.sentBy)&&en.sentBy.includes(`${acct.id}:${g.id}`);return `<button type="button" class="coreg-btn ${isSent?'sent':''}" data-on-pointerdown="d256" data-pd0="${esc(en.id)}" data-pd1="${esc(g.id)}" data-on-pointerup="d257" data-on-pointerleave="d257" data-on-pointercancel="d257" data-action="d258" data-a0="${esc(en.id)}" data-a1="${esc(g.id)}" title="Tap to send, or hold gently (~0.7s) for deep mindful warmth">${g.e} ${esc(g.l)}</button>`;}).join('')}
              <button type="button" class="coreg-btn" data-action="d259" data-a0="${esc(en.id)}" data-a1="${esc(en.id)}">${isDrawerOpen?'▴ Close Gestures':'▾ More Gestures (48)'}</button>
              ${en.consent==='whispers'?`<button type="button" class="coreg-btn ${isWhispRec?'sent':''}" data-action="d260" data-a0="${esc(en.id)}">${isWhispRec?'⏹ Stop Whisper':'🎙️ 10s Gentle Whisper'}</button>`:''}
            </div>
            ${isWhispRec?`<div class="wt-vu-bar"><div class="wt-vu-fill" id="pulseVoiceVuFill" style="width:${_pulseRec.meter}%"></div></div>`:''}
            ${hasWhispDraft?`<div class="between" style="padding:7px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--border)"><button type="button" class="btn btn-sm" data-action="d249">▶ Replay (${_pulseRec.draftDur}s)</button><div class="row" style="gap:5px"><button type="button" id="pulseCoolSendBtn" class="btn btn-sm btn-primary" ${_pulseRec.cooldownSec>0?'disabled':''} data-action="d261">${_pulseRec.cooldownSec>0?`🌬️ Settle (${_pulseRec.cooldownSec}s)...`:'🕊️ Send Gentle Whisper'}</button><button type="button" class="btn btn-sm btn-ghost" data-action="d250" aria-label="Discard voice draft">✕</button></div></div>`:''}
            ${isDrawerOpen?`<div class="coreg-drawer">${MD_COREG_FAMILIES.filter(f=>dyn.allowedFamilies.includes(f.id)).map(fam=>`<div><div style="font-size:10.8px;font-weight:800;color:var(--text-muted);margin-bottom:4px">${esc(fam.name)} <span style="opacity:.7">· ${esc(fam.tag)}</span></div><div class="coreg-grid">${MD_COREG_48.filter(g=>g.f===fam.id).map(g=>{const isSent=Array.isArray(en.sentBy)&&en.sentBy.includes(`${acct.id}:${g.id}`);return `<button type="button" class="coreg-btn ${isSent?'sent':''}" data-action="d262" data-a0="${esc(en.id)}" data-a1="${esc(g.id)}">${g.e} ${esc(g.l)}</button>`;}).join('')}</div></div>`).join('')}</div>`:''}
            ${(en.whispers&&en.whispers.length)?`<div class="stack" style="gap:4px;padding-top:4px;border-top:1px solid var(--border)">${en.whispers.map(wh=>`<div class="between" style="font-size:11.5px;padding:4px 8px;border-radius:8px;background:var(--bg)"><span>${esc(wh.senderAvatar||'🕊️')} <b>${esc(wh.senderName)}</b> left a gentle voice whisper (${wh.voiceDur||4}s)</span><button type="button" class="btn btn-sm btn-soft" style="min-height:24px;padding:1px 8px" data-action="d263" data-a0="${esc(en.id)}" data-a1="${esc(wh.id)}">▶ Play</button></div>`).join('')}</div>`:''}
          `}
          ${isMine&&(totalWarmth>0||(en.whispers&&en.whispers.length>0))?`<div class="relief-row"><span class="relief-row-copy"><b>Optional Quiet Echo:</b> Did someone's care help? Send an anonymous ripple (zero names, zero obligation):</span><div class="row" style="gap:4px">${Object.entries(MD_RELIEF_PHRASES).map(([rk,rm])=>`<button type="button" class="btn btn-sm ${en.reliefSentKey===rk?'btn-primary':'btn-soft'}" style="min-height:25px;padding:1px 8px;font-size:11px" data-action="d264" data-a0="${esc(en.id)}" data-a1="${esc(rk)}">${rm.icon} ${esc(rm.btn)}</button>`).join('')}</div></div>`:''}
        </article>`;
}).join(''):`<div class="card" style="text-align:center;color:var(--text-muted);font-size:13px;padding:18px">No pulse check-ins yet — share how you feel above whenever you wish.</div>`}
      ${p.viewMode==='history'&&filtered.length>shown.length?`<button type="button" class="btn btn-soft" data-action="d265">Load Older History (${filtered.length-shown.length} more)</button>`:''}
    </div>
  </div>`;
}
const BM_CHARACTERS=[
{id:'frame_1',name:'Slender & Tall',groupLabel:'Young Adult, Slender & Tall',note:'Lighter frame, long limbs — steady ground contact & tall, easy breathing',seated:false,scaleX:0.9,scaleY:1.05,shoulderW:40,waistW:26,hipW:36,headR:16.5,bodyNote:'With longer legs and a slender frame, take time to feel three steady foot points and a soft, springy knee rather than locking tall.'},
{id:'frame_2',name:'Muscular & Athletic',groupLabel:'Young Adult, Muscular & Athletic',note:'Strong build — smooth joint spring, controlled glide & unhurried breath',seated:false,scaleX:1.12,scaleY:1.02,shoulderW:54,waistW:34,hipW:42,headR:17.5,bodyNote:'Strong muscles love smooth, unhurried control. Pair steady strength with long, easy exhales so your shoulders and jaw stay relaxed.'},
{id:'frame_3',name:'Curved & Plus-Size',groupLabel:'Middle-Aged, Curved & Plus-Size',note:'Warm, grounded frame — comfortable seat-to-stand transitions & relaxed shoulders',seated:false,scaleX:1.18,scaleY:0.96,shoulderW:48,waistW:46,hipW:52,headR:17,bodyNote:'Widen your stance comfortably and let your breath expand softly into your sides and lower ribs without lifting your shoulders.'},
{id:'frame_4',name:'Desk & Commute',groupLabel:'Middle-Aged, Desk & Commute Build',note:'Long sitting hours — hip unlocking, ribcage opening & easy neck release',seated:false,scaleX:1.02,scaleY:0.99,shoulderW:46,waistW:36,hipW:40,headR:17,bodyNote:'After sitting or driving, gently hinge from your hip creases, widen your side ribs, and glide your chin softly back.'},
{id:'frame_5',name:'Older Adult · Gentle',groupLabel:'Older Adult, Gentle Pace',note:'Steady golden years — sure-footed balance, comfortable reach & calm confidence',seated:false,scaleX:0.88,scaleY:0.92,shoulderW:37,waistW:33,hipW:38,headR:16,bodyNote:'Keep a sturdy chair or counter nearby for light fingertip support, and enjoy calm, unhurried movements that feel steady and sure.'},
{id:'frame_6',name:'Older Adult · Sturdy',groupLabel:'Older Adult, Sturdy Frame',note:'Broad, seasoned build — smooth step-through, steady knees & easy chest breath',seated:false,scaleX:1.08,scaleY:0.96,shoulderW:48,waistW:41,hipW:42,headR:17,bodyNote:'Take your time stepping and turning in small arcs; let your low ribs and belly move easily on every calm nose breath.'},
{id:'frame_7',name:'Growing Frame',groupLabel:'Teen / Young Man, Growing Frame',note:'Fast-growing frame — tall head balance, relaxed jaw & steady footing',seated:false,scaleX:0.92,scaleY:1.06,shoulderW:42,waistW:28,hipW:34,headR:17,bodyNote:'Growing limbs can feel a little gangly — ground your feet evenly, soften your jaw, and float the top of your head gently upward.'},
{id:'frame_8',name:'Active & Flexible',groupLabel:'Young Woman, Active & Flexible',note:'Supple joints — active joint control, steady middle & smooth exhale',seated:false,scaleX:0.95,scaleY:1.0,shoulderW:41,waistW:27,hipW:38,headR:16.5,bodyNote:'Flexible joints feel happiest with gentle, steady control — stop just shy of your furthest stretch and keep a soft cushion around your waist.'},
{id:'frame_9',name:'Seated / Wheelchair',groupLabel:'Seated / Wheelchair User',note:'Seated or lower-limb difference — firm seat-bone & footplate base, tall spine & strong upper-body reach',seated:true,scaleX:1.0,scaleY:1.0,shoulderW:42,waistW:34,hipW:40,headR:17,bodyNote:'Your sitting bones and footplates are your steady anchor. Grow tall through your spine, keep shoulders relaxed, and enjoy arm, grip, and breath work.'},
{id:'frame_10',name:'Returning & Rebuilding',groupLabel:'Middle-Aged, Returning & Rebuilding',note:'Fresh start — gentle, unhurried steps, zero pressure & everyday wins',seated:false,scaleX:1.0,scaleY:0.99,shoulderW:44,waistW:35,hipW:39,headR:17,bodyNote:'Starting fresh is a strength in itself. Even one slow breath or one gentle foot-grounding pause counts as a real win today.'}
];
const BM_HOTSPOTS=[
{id:1,title:'Feet & Ground Contact',seatedTitle:'Footplates, Seat Base & Ground Contact',focus:'Heel, ball of big toe, ball of little toe, soft toe spread',seatedFocus:'Firm footplate or floor contact, steady seat base, soft toes',posStanding:{x:150,y:458},posSeated:{x:202,y:394},steps:{gentle:['Set your feet comfortably on the floor or your footplates, about hip-width apart.','Lift your toes gently, fan them softly, and rest them down without curling or gripping.','Notice three calm contact points: your heel, the pad under your big toe, and the pad under your little toe.'],everyday:['Stand tall with weight shared evenly across your left and right feet.','Press gently through your heel, big-toe pad, and little-toe pad while keeping your toes long and relaxed.','Sway a tiny inch forward and back to feel how smoothly the ground supports you.'],active:['Root through all three foot points and imagine gently drawing the floor slightly inward between heel and ball of foot.','Shift weight smoothly onto one foot for 5 calm seconds to challenge ankle steadiness, then switch sides.','Step softly and quietly, letting your foot roll smoothly from heel to mid-foot.']},tryTogether:'Spread your toes softly for 2 calm breaths and feel the floor or footplate rise up to meet you.',safety:'Keep toes relaxed and long — avoid clenching them tightly into a fist.'},
{id:2,title:'Knees & Lower-Leg Spring',seatedTitle:'Knees, Calves & Gentle Leg Spring',focus:'Soft knees, gentle bend, smooth glide',seatedFocus:'Comfortable knee angle, gentle leg warmth, smooth glide',posStanding:{x:150,y:374},posSeated:{x:186,y:318},steps:{gentle:['If seated, keep your knees pointing straight ahead rather than falling inward or wide.','Place a soft cushion or your hands lightly between your knees and give a gentle 10% inward press for 4 seconds.','Relax completely and breathe easily.'],everyday:['Keep a soft, easy unlock in your knees — never snap or jam them straight back.','Guide your kneecaps smoothly over the middle of your feet as you do 3 tiny, gentle mini-bends.','Feel your lower legs and thighs act like calm, springy shock absorbers.'],active:['With feet grounded, ease into a smooth quarter-bend for 2 seconds to give your leg muscles and bones gentle, steady work.','Press evenly through the ground to stand tall with controlled, springy ease.','Repeat 4 slow, rhythmic bends while keeping your knees tracking cleanly.']},tryTogether:'Do 2 tiny, smooth knee bends and notice your legs feeling light and springy rather than locked.',safety:'Keep knees tracking in line with your middle toes — never let them cave inward.'},
{id:3,title:'Hips & Seat Pivot',seatedTitle:'Hips & Seat-Bone Pivot',focus:'Hip crease fold, glute support, level hips',seatedFocus:'Even sitting bones, gentle hip ease, level pelvis',posStanding:{x:150,y:288},posSeated:{x:132,y:282},steps:{gentle:['Settle evenly onto both sitting bones in your chair, easing out any slouch or twist.','Gently tilt your hips slightly forward and back in a tiny, pain-free rocking motion.','Give your seat muscles a gentle, friendly squeeze for 3 seconds, then let them soften.'],everyday:['Place your hands lightly into the creases where your thighs meet your hips.','Keep your spine long and glide your hips smoothly backward as if nudging a drawer shut behind you.','Drive gently through your hips and seat muscles to return upright.'],active:['Perform 5 slow hip hinges with a tall, steady back — feeling your hips and seat muscles share the work.','Keep your shins mostly upright so your hips do the main folding motion.','Finish tall and balanced with steady, level hips.']},tryTogether:'Fold gently at the hip crease for one slow breath, then rise tall through your hips.',safety:'Pivot from the hips with a long, comfortable back — avoid rounding or jerking.'},
{id:4,title:'Belly & Lower-Back Support',seatedTitle:'Waist Cushion & Lower-Back Ease',focus:'Around-the-waist gentle brace, soft belly & back',seatedFocus:'Around-the-waist gentle support, soft belly & back',posStanding:{x:150,y:234},posSeated:{x:136,y:238},steps:{gentle:['Rest your hands lightly around your lower ribs and waist.','Breathe in softly through your nose so your belly, sides, and lower back widen gently like a soft cushion.','Breathe out smoothly and let any tightness in your lower back melt.'],everyday:['Imagine a supportive, flexible belt wrapping all the way around your waist and lower back.','Gently widen into that belt on a nose inhale, keeping about a 15% calm, steady firmness around your middle.','Keep talking and breathing naturally while your middle stays supported.'],active:['Set a steady, all-around waist cushion before lifting or reaching.','Reach one arm slowly forward and up while keeping your waist and lower back calm and still.','Switch arms smoothly without letting your lower back arch or slump.']},tryTogether:'Take one soft breath that widens your waist front, sides, and back together.',safety:'Keep breathing smoothly — never hold your breath hard or pull your stomach in tightly.'},
{id:5,title:'Ribs & Easy Breath',seatedTitle:'Ribs, Shoulders & Flowing Breath',focus:'Low rib expansion, calm nose breath, unhurried sigh',seatedFocus:'Low rib expansion, calm nose breath, unhurried sigh',posStanding:{x:150,y:184},posSeated:{x:140,y:188},steps:{gentle:['Let your shoulders drop softly down and let your lower ribs settle easily over your middle.','Breathe in quietly through your nose for 4 counts, feeling your side ribs expand.','Breathe out gently for 5 or 6 counts, like a calm, unhurried sigh.'],everyday:['As you breathe in through your nose, float your hands gently upward to chest height.','As you breathe out slowly, float your hands back down and let your whole body settle.','Repeat 3 times with a smooth, flowing rhythm.'],active:['Pair a gentle knee-and-hip bend with a wide, sweeping arm breath.','Breathe in smoothly as your arms open; breathe out slowly as you gather calm balance back to centre.','Keep your upper chest quiet while your lower ribs expand freely.']},tryTogether:'Try one 4-count nose inhale and 6-count gentle exhale right now.',safety:'Keep your breath easy and unforced — shorten the counts anytime if you want a quicker breath.'},
{id:6,title:'Jaw, Tongue & Neck Ease',seatedTitle:'Jaw, Tongue & Neck Ease',focus:'Soft lips, tongue resting lightly on roof of mouth, chin level, long back of neck',seatedFocus:'Soft lips, tongue resting lightly on roof of mouth, chin level, long back of neck',posStanding:{x:150,y:112},posSeated:{x:142,y:114},steps:{gentle:['Let your lips rest softly closed, with a tiny, comfortable space between your upper and lower teeth.','Rest the broad middle of your tongue gently against the roof of your mouth.','Let your jaw unhinge and soften — no clenching or pressing.'],everyday:['With soft lips and a gentle tongue rest, glide your chin back half an inch so your neck feels long behind.','Keep your chin level rather than jutting forward or tucking sharply.','Take 2 calm nose breaths and notice how much easier your neck and shoulders feel.'],active:['Set your soft jaw and light tongue rest before doing a gentle grip squeeze or shoulder roll.','Notice how a relaxed jaw helps strength travel smoothly without tension spiking into your face or neck.']},tryTogether:'Part your back teeth by a hair, rest your tongue softly on the roof of your mouth, and exhale.',safety:'Never bite or clench your teeth — a soft, unforced jaw is the goal.'},
{id:7,title:'Crown & Head Balance',seatedTitle:'Crown, Head Balance & Shoulder Ease',focus:'Crown floating gently upward, eyes level, shoulders dropped',seatedFocus:'Crown floating gently upward, eyes level, shoulders dropped',posStanding:{x:150,y:68},posSeated:{x:142,y:74},steps:{gentle:['Rest your eyes softly on a point straight ahead at eye level.','Imagine a light, friendly lift at the very crown of your head, lengthening your spine gently.','Roll your shoulders gently back and let them drop away from your ears.'],everyday:['Balance your head lightly over your body like a calm lantern — not pushed forward and not stiff.','Do 3 slow, smooth shoulder rolls and 2 gentle hand-grip squeezes to strengthen forearms and hands.','Let your arms hang or rest with quiet, steady ease.'],active:['Combine gentle forearm/grip strength (like a 5-second soft towel or fist squeeze) with a tall, floating crown.','Turn your head slowly left and right within a comfortable range, keeping your eyes level.','Feel clear-headed, upright, and steady.']},tryTogether:'Float the top of your head gently upward for 2 breaths while your shoulders drop soft and low.',safety:'Lift gently from the crown — avoid stiffening your back or forcing your chin down.'},
{id:8,title:'Whole-Body Flow & Calm',seatedTitle:'Whole-Body Flow & Steady Calm',focus:'Smooth whole-body link, steady pulse, quiet mind',seatedFocus:'Smooth whole-body link, steady pulse, quiet mind',posStanding:{x:150,y:148},posSeated:{x:158,y:158},steps:{gentle:['Check in from toes (or seat) to crown in one gentle sweep: steady base, soft middle, easy breath, quiet jaw, tall head.','Take 2 slow, unhurried breaths and let your mind settle into a calm, steady rhythm.','Appreciate whatever small step you took today.'],everyday:['Connect your ground contact, supple hips, calm waist cushion, flowing breath, and balanced head in one smooth movement.','Sway gently or open and close your hands softly to feel your whole body working as one connected team.','Carry this steady, unhurried calm into your next everyday task.'],active:['Move through a smooth, flowing sequence connecting foot grounding, hip spring, waist support, shoulder/arm reach, and calm breath.','Pause tall and still for 10 seconds at the end, feeling grounded strength and quiet mental clarity.']},tryTogether:'Take one calm breath from ground to crown and smile softly — you just showed up for yourself.',safety:'Finish smoothly and unhurriedly; take a moment before standing up or moving briskly.'}
];
const BM_GROUP_PROGRAMMES=[
{id:'morning_wakeup',title:'Morning Wake-Up Circle',duration:'8 min',summary:'Gentle toe-to-tip awakening, easy breathing & steady balance.',steps:[{title:'Step 1 of 4: Grounding & Soft Toes',sec:90,cue:'Settle your feet or seat base softly. Fan your toes wide and breathe in through your nose.'},{title:'Step 2 of 4: Gentle Knees, Hips & Waist',sec:120,cue:'Unlock your knees softly, hinge gently at the hips (or rock your seat bones), and widen your waist cushion.'},{title:'Step 3 of 4: Shoulders, Forearms & Grip',sec:120,cue:'Roll your shoulders smoothly, squeeze and release your hands gently, and let your elbows feel free.'},{title:'Step 4 of 4: Jaw Ease, Tall Crown & Calm',sec:150,cue:'Soften your jaw, rest your tongue lightly on the roof of your mouth, float your crown tall, and breathe easily together.'}]},
{id:'desk_commute',title:'Desk & Commute Reset',duration:'6 min',summary:'Undo long sitting with hip unlocking, rib opening, jaw ease & neck release.',steps:[{title:'Step 1 of 3: Hip & Seat Unwind',sec:120,cue:'Sit tall near the front of your chair or stand with soft knees; gently ease hip stiffness with small, pain-free moves.'},{title:'Step 2 of 3: Ribcage & Forearm Release',sec:120,cue:'Breathe into your side ribs, circle your wrists gently, and drop your shoulders away from your ears.'},{title:'Step 3 of 3: Jaw, Chin & Head Balance',sec:120,cue:'Let your teeth hover softly apart, glide your chin gently back, and take 3 unhurried nose breaths.'}]},
{id:'balance_strength',title:'Steady Balance & Strength',duration:'10 min',summary:'Bone-friendly gentle loading, leg/hip steadiness, grip & whole-body coordination.',steps:[{title:'Step 1 of 4: Three-Point Foot & Seat Base',sec:120,cue:'Anchor your heel, big-toe pad, and little-toe pad (or firm seated base) with calm, steady focus.'},{title:'Step 2 of 4: Kind Knees & Hip Hinge',sec:180,cue:'Move through slow, controlled mini-bends or hip hinges with a calm waist cushion — never rushing.'},{title:'Step 3 of 4: Grip, Shoulder & Hip Flow',sec:180,cue:'Wake up your grip and forearms gently, roll your shoulders, and shift weight smoothly side to side.'},{title:'Step 4 of 4: Tall Crown & Steady Cool-Down',sec:120,cue:'Stand or sit tall with quiet breathing and let your heart rate and mind settle smoothly.'}]},
{id:'evening_unwind',title:'Evening Unwind & Calm',duration:'7 min',summary:'Slow breathing, jaw & neck release, and gentle full-body letting go.',steps:[{title:'Step 1 of 3: Softening Shoulders & Grip',sec:140,cue:'Open your hands wide, shake out any tension gently, and let your shoulders drop like heavy coats coming off.'},{title:'Step 2 of 3: Melting Jaw & Long Neck',sec:140,cue:'Let your lips rest softly closed, unclench your jaw, and lengthen the back of your neck without strain.'},{title:'Step 3 of 3: Slow Sighs & Quiet Mind',sec:140,cue:'Take slow nose breaths and long, gentle exhales — letting your whole body feel safe, supported, and at ease.'}]}
];
const BM_CIRCLE_MEMBERS=[
{name:'You',pace:'Everyday',charId:'frame_1',isUser:true}
];
const BM_MICRO_WINS=[
{id:'mw_feet',label:'Feet grounded while waiting (in a queue, at the sink, or by a counter)'},
{id:'mw_jaw',label:'Soft jaw & easy breath on a call, screen, or busy moment'},
{id:'mw_hinge',label:'Smooth hip hinge lifting a bag, box, or everyday item'},
{id:'mw_hand',label:'Gentle forearm, hand & grip stretch or shoulder roll'},
{id:'mw_crown',label:'Tall, easy head balance with chin level and neck long'},
{id:'mw_unwind',label:'Calm evening wind-down with slow, unhurried breaths'}
];
const BM_MILESTONE_BADGES=[
{id:'first_step',icon:'🌱',title:'First Step Taken',desc:'Completed at least 1 body-map point today'},
{id:'ground_to_crown',icon:'🌟',title:'Ground to Crown',desc:'Completed all 8 toe-to-tip points today'},
{id:'gentle_consistency',icon:'🌿',title:'Gentle Consistency',desc:'Checked off 3 or more everyday micro-wins today'},
{id:'kind_supporter',icon:'🤝',title:'Kind Circle Supporter',desc:'Sent encouragement in the Group Circle'},
{id:'everyday_mover',icon:'✨',title:'Everyday Mover',desc:'Recorded a personal feeling check-in'}
];
const BM_SCIENCE_CARDS=[
{title:'Smooth Joint Lubrication',cls:'var(--green)',body:'Joints stay comfortable when you move them gently through a comfortable range. Slow, unhurried bends and circles keep joint fluid gliding smoothly without jarring wear.'},
{title:'Smart Load Sharing',cls:'var(--accent-2)',body:'Sharing everyday effort across your feet, hips, waist, and breathing takes pressure off any single spot — especially your lower back, knees, and neck.'},
{title:'Bone & Muscle Care',cls:'var(--warm)',body:'Gentle, regular weight-bearing — like pressing your feet into the floor, standing smoothly, or squeezing a soft hand towel — helps keep muscles and bones sturdy across every stage of life.'},
{title:'Grip, Forearms, Shoulders & Hips',cls:'var(--green)',body:'Steady hand grip, forearm strength, easy shoulder rolls, and supple hips work together in daily tasks — from carrying groceries to reaching high shelves and stepping over kerbs.'},
{title:'Warm-Up, Gradual Pace & Cool-Down',cls:'var(--accent-2)',body:'Every routine starts gently, builds a little at a time, and finishes with slow nose breathing. Gradual steps build confidence and lasting stamina far better than forcing hard effort.'},
{title:'Fall Prevention, Seated Safety & Inclusion',cls:'var(--warm)',body:'Keep a sturdy chair, table, or wall nearby if balance feels wobbly. Every cue has a seated option, plain everyday words, high-contrast and comfort toggles, and private on-device saving.'}
];
let _bmPacerTimer=null,_bmPacerPreset=30,_bmPacerRemaining=30,_bmGroupTimer=null,_bmGroupSec=90;
function defaultBodyMindState(){
return{view:'choose',groupSub:'session',selectedCharId:'frame_1',activeHotspotId:1,flowMode:'guided',abilityTier:'everyday',completedHotspots:[],microWins:[],cheersSent:0,checkIns:[],groupProgId:'morning_wakeup',groupStepIdx:0,groupHarmony:0,stream:[],chimeEnabled:false,bannerDismissed:false,activeDays:0,lastActiveDate:''};
}
function ensureBodyMindState(){
if(!state.bodyMind||typeof state.bodyMind!=='object')state.bodyMind=defaultBodyMindState();
const b=state.bodyMind;
if(!['choose','bodymap','group','wins'].includes(b.view))b.view='choose';
if(!['session','science'].includes(b.groupSub))b.groupSub='session';
if(!BM_CHARACTERS.some(c=>c.id===b.selectedCharId))b.selectedCharId='frame_1';
if(!(Number(b.activeHotspotId)>=1&&Number(b.activeHotspotId)<=8))b.activeHotspotId=1;
if(!['guided','free'].includes(b.flowMode))b.flowMode='guided';
if(!['gentle','everyday','active'].includes(b.abilityTier))b.abilityTier='everyday';
if(!Array.isArray(b.completedHotspots))b.completedHotspots=[];
if(!Array.isArray(b.microWins))b.microWins=[];
if(!Array.isArray(b.checkIns))b.checkIns=[];
if(!Array.isArray(b.stream))b.stream=defaultBodyMindState().stream;
if(!BM_GROUP_PROGRAMMES.some(p=>p.id===b.groupProgId))b.groupProgId='morning_wakeup';
if(typeof b.groupHarmony!=='number')b.groupHarmony=0;
const today=todayISO();
if(b.lastActiveDate&&b.lastActiveDate!==today){b.lastActiveDate=today;b.activeDays=(Number(b.activeDays)||0)+1;}
return b;
}
function stopBodyMindTimers(){
if(_bmPacerTimer){clearInterval(_bmPacerTimer);_bmPacerTimer=null;}
if(_bmGroupTimer){clearInterval(_bmGroupTimer);_bmGroupTimer=null;}
}
function bmGetSelectedChar(){const b=ensureBodyMindState();return BM_CHARACTERS.find(c=>c.id===b.selectedCharId)||BM_CHARACTERS[0];}
function bmGetActiveHotspot(){const b=ensureBodyMindState();return BM_HOTSPOTS.find(h=>h.id===b.activeHotspotId)||BM_HOTSPOTS[0];}
function bmGetActiveProgramme(){const b=ensureBodyMindState();return BM_GROUP_PROGRAMMES.find(p=>p.id===b.groupProgId)||BM_GROUP_PROGRAMMES[0];}
function bmPlayChime(freq=587.33){
const b=ensureBodyMindState();
if(!b.chimeEnabled)return;
const ctx=ensureAudio();
if(!ctx)return;
try{
const now=ctx.currentTime,osc=ctx.createOscillator(),g=ctx.createGain();
osc.type='sine';osc.frequency.setValueAtTime(freq,now);
g.gain.setValueAtTime(0.001,now);g.gain.exponentialRampToValueAtTime(0.055,now+0.04);g.gain.exponentialRampToValueAtTime(0.0001,now+0.55);
osc.connect(g);g.connect(masterLimiter||ctx.destination);osc.start(now);osc.stop(now+0.58);
}catch(e){}
}
function bmSpawnSparkle(ev){
if(state.stillness||isEcoPowerActive())return;
const x=ev&&ev.clientX?ev.clientX:window.innerWidth/2;
const y=ev&&ev.clientY?ev.clientY:window.innerHeight/2;
const syms=['✨','🌟','💚','✦'];
for(let i=0;i<6;i++){
const sp=document.createElement('span');
sp.textContent=syms[i%syms.length];sp.className='bm-sparkle';
sp.style.left=x+'px';sp.style.top=y+'px';sp.style.setProperty('--dx',((i-2.5)*22)+'px');
document.body.appendChild(sp);setTimeout(()=>sp.remove(),880);
}
}
function bmRenderSilhouetteSVG(ch,opts={}){
const b=ensureBodyMindState(),interactive=!!opts.interactive,compact=!!opts.compact;
const cx=150,sw=ch.shoulderW,ww=ch.waistW,hw=ch.hipW,hr=ch.headR;
let bodyShape='';
if(ch.seated){
bodyShape=`<g aria-hidden="true"><ellipse cx="162" cy="414" rx="88" ry="11" fill="var(--green)" fill-opacity="0.16" stroke="var(--green)" stroke-opacity="0.45" stroke-width="1.5"/><g fill="none" stroke="var(--text-muted)" stroke-linecap="round" stroke-linejoin="round"><circle cx="118" cy="348" r="58" stroke-width="4.5"/><circle cx="118" cy="348" r="44" stroke="var(--border-strong)" stroke-width="2" stroke-dasharray="5 6"/><circle cx="118" cy="348" r="7" fill="var(--text-muted)"/><path d="M92 184 L104 300 L188 300 L206 382 L226 382" stroke-width="5"/><circle cx="208" cy="400" r="12" stroke-width="3.5"/></g><g fill="var(--text-soft)" fill-opacity="0.28" stroke="var(--text-soft)" stroke-width="2.2"><circle cx="142" cy="94" r="${hr}"/><rect x="135" y="110" width="14" height="17" rx="6"/><path d="M122 128 Q142 122 162 134 L158 266 Q142 282 118 272 Z"/><path d="M154 144 Q180 174 178 214 Q176 232 196 240" fill="none" stroke="var(--text-soft)" stroke-width="13" stroke-linecap="round"/><path d="M154 144 Q180 174 178 214 Q176 232 196 240" fill="none" stroke="var(--bg)" stroke-width="8" stroke-linecap="round" stroke-opacity="0.6"/><path d="M124 268 L196 286 Q210 292 206 314 L198 386 L180 386 L186 314 L120 296 Z"/><ellipse cx="202" cy="390" rx="16" ry="6.5"/></g></g>`;
}else{
bodyShape=`<g aria-hidden="true"><ellipse cx="${cx}" cy="466" rx="84" ry="11" fill="var(--green)" fill-opacity="0.16" stroke="var(--green)" stroke-opacity="0.45" stroke-width="1.5"/><g transform="translate(${cx},250) scale(${ch.scaleX},${ch.scaleY}) translate(${-cx},-250)" fill="var(--text-soft)" fill-opacity="0.28" stroke="var(--text-soft)" stroke-width="2.1"><circle cx="${cx}" cy="82" r="${hr}"/><rect x="${cx-7}" y="98" width="14" height="18" rx="5"/><path d="M ${cx-sw} 128 Q ${cx} 114 ${cx+sw} 128 L ${cx+ww} 236 Q ${cx+hw} 264 ${cx+hw-4} 294 L ${cx-hw+4} 294 Q ${cx-hw} 264 ${cx-ww} 236 Z"/><path d="M ${cx-sw+2} 134 Q ${cx-sw-16} 194 ${cx-sw-10} 266" fill="none" stroke="var(--text-soft)" stroke-width="14" stroke-linecap="round"/><path d="M ${cx-sw+2} 134 Q ${cx-sw-16} 194 ${cx-sw-10} 266" fill="none" stroke="var(--bg)" stroke-width="9" stroke-linecap="round" stroke-opacity="0.6"/><path d="M ${cx+sw-2} 134 Q ${cx+sw+16} 194 ${cx+sw+10} 266" fill="none" stroke="var(--text-soft)" stroke-width="14" stroke-linecap="round"/><path d="M ${cx+sw-2} 134 Q ${cx+sw+16} 194 ${cx+sw+10} 266" fill="none" stroke="var(--bg)" stroke-width="9" stroke-linecap="round" stroke-opacity="0.6"/><path d="M ${cx-hw+8} 290 L ${cx-18} 452 L ${cx-34} 452 L ${cx-hw+2} 368 Z"/><path d="M ${cx+hw-8} 290 L ${cx+18} 452 L ${cx+34} 452 L ${cx+hw-2} 368 Z"/><ellipse cx="${cx-28}" cy="458" rx="18" ry="7"/><ellipse cx="${cx+28}" cy="458" rx="18" ry="7"/></g></g>`;
}
let inter='';
if(interactive){
const lx=ch.seated?142:150,by=ch.seated?412:464;
inter+=`<line x1="${lx}" y1="32" x2="${lx}" y2="${by}" stroke="var(--accent-2)" stroke-width="2" stroke-dasharray="6 6" opacity="0.55" aria-hidden="true"/>`;
const doneSorted=[...b.completedHotspots].sort((a,c)=>a-c);
if(doneSorted.length>1){
const pts=doneSorted.map(id=>{const hs=BM_HOTSPOTS.find(h=>h.id===id);const pt=ch.seated?hs.posSeated:hs.posStanding;return `${pt.x},${pt.y}`;}).join(' ');
inter+=`<polyline points="${pts}" fill="none" stroke="var(--green)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.88" aria-hidden="true"/>`;
}
BM_HOTSPOTS.forEach(hs=>{
const pt=ch.seated?hs.posSeated:hs.posStanding;
const isAct=b.activeHotspotId===hs.id,isDone=b.completedHotspots.includes(hs.id);
const col=isAct?'var(--accent-2)':(isDone?'var(--green)':'var(--warm)');
const lbl=ch.seated?hs.seatedTitle:hs.title;
inter+=`<g role="button" tabindex="0" style="cursor:pointer" aria-label="Point ${hs.id}: ${esc(lbl)}${isDone?', completed':''}${isAct?', selected':''}" data-action="d266" data-a0="${hs.id}" data-on-keydown="d267" data-kd0="${hs.id}">${isAct?`<circle cx="${pt.x}" cy="${pt.y}" r="18" fill="none" stroke="${col}" stroke-width="2.5" class="bm-hotspot-pulse"/>`:''}<circle cx="${pt.x}" cy="${pt.y}" r="${isAct?14:11.5}" fill="${col}" stroke="var(--elev)" stroke-width="2.5"/><text x="${pt.x}" y="${pt.y+4}" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800" pointer-events="none">${hs.id}</text></g>`;
});
}
return `<svg viewBox="0 0 300 500" style="width:100%;height:100%;${compact?'max-height:126px':''}" role="${interactive?'img':'presentation'}" ${interactive?`aria-label="${esc(ch.name)} interactive body map"`:'aria-hidden="true"'}>${bodyShape}${inter}</svg>`;
}
function bmSwitchView(v){const b=ensureBodyMindState();b.view=v;tactileTick('tap');saveState();renderWorkspace();}
function bmSwitchGroupSub(sub){const b=ensureBodyMindState();b.groupSub=sub==='science'?'science':'session';tactileTick('tap');saveState();renderWorkspace();}
function bmSelectChar(charId){
const b=ensureBodyMindState();
if(!BM_CHARACTERS.some(c=>c.id===charId))return;
b.selectedCharId=charId;
const ch=bmGetSelectedChar();
if(BM_CIRCLE_MEMBERS[0]&&BM_CIRCLE_MEMBERS[0].isUser)BM_CIRCLE_MEMBERS[0].charId=ch.id;
if(ch.seated)b.abilityTier='gentle';
b.view='bodymap';
bmRestartPacer(true);
tactileTick('done');saveState();renderWorkspace();
announceSr(`Selected ${ch.name}. Opening Body Map.`);
showToast(`Selected ${ch.name} (${ch.groupLabel}) — opening Body Map`);
}
function bmSetFlowMode(mode){const b=ensureBodyMindState();b.flowMode=mode==='free'?'free':'guided';tactileTick('tap');saveState();renderWorkspace();showToast(b.flowMode==='guided'?'Guided Toe-to-Tip mode active':'Free Explore mode active — tap any of the 8 points');}
function bmSetTier(tier){const b=ensureBodyMindState();b.abilityTier=['gentle','everyday','active'].includes(tier)?tier:'everyday';tactileTick('tap');saveState();renderWorkspace();}
function bmSelectHotspot(id){
const b=ensureBodyMindState();
if(b.flowMode==='guided'&&id>b.activeHotspotId+1&&!b.completedHotspots.includes(id-1)){
showToast('In Guided Toe-to-Tip mode, steps flow 1 to 8 — or switch to Free Explore anytime.');
}
b.activeHotspotId=Math.max(1,Math.min(8,Number(id)||1));
bmRestartPacer(true);tactileTick('tap');saveState();renderWorkspace();
}
function bmStepHotspot(delta){const b=ensureBodyMindState();let t=b.activeHotspotId+delta;if(t<1)t=8;if(t>8)t=1;bmSelectHotspot(t);}
function bmResetToToes(){const b=ensureBodyMindState();b.activeHotspotId=1;bmRestartPacer(true);tactileTick('tap');saveState();renderWorkspace();showToast('Returned to Point 1: Feet & Ground Contact');}
function bmCompleteAndAdvance(ev){
const b=ensureBodyMindState(),curId=b.activeHotspotId;
if(!b.completedHotspots.includes(curId)){
b.completedHotspots.push(curId);
if(state.apexMomentum)state.apexMomentum.completedToday=(Number(state.apexMomentum.completedToday)||0)+1;
}
bmSpawnSparkle(ev);bmPlayChime(523.25);tactileTick('done');
if(curId<8){
b.activeHotspotId=curId+1;bmRestartPacer(true);saveState();renderWorkspace();
showToast(`Point ${curId} completed! Moving up to Point ${b.activeHotspotId}.`);
}else{
saveState();renderWorkspace();
showToast('All 8 points in your chain are lit up! Wonderful work.');
}
}
function bmToggleChime(){const b=ensureBodyMindState();b.chimeEnabled=!b.chimeEnabled;saveState();if(b.chimeEnabled)bmPlayChime(659.25);renderWorkspace();}
function bmSetTimerPreset(sec){
if(_bmPacerTimer){clearInterval(_bmPacerTimer);_bmPacerTimer=null;}
_bmPacerPreset=sec;_bmPacerRemaining=sec;tactileTick('tap');bmUpdatePacerDom(true);
}
function bmRestartPacer(silent=false){
if(_bmPacerTimer){clearInterval(_bmPacerTimer);_bmPacerTimer=null;}
_bmPacerRemaining=_bmPacerPreset;
if(!silent)bmUpdatePacerDom(true);
}
function bmTogglePacer(){
const btn=document.getElementById('bmPacerToggleBtn');
if(_bmPacerTimer){
clearInterval(_bmPacerTimer);_bmPacerTimer=null;
if(btn)btn.textContent='▶ Resume';
const ph=document.getElementById('bmPacerPhase'),cu=document.getElementById('bmPacerCue');
if(ph)ph.textContent='Paused — take your time';
if(cu)cu.textContent='Press Resume whenever you feel ready.';
return;
}
if(_bmPacerRemaining<=0)_bmPacerRemaining=_bmPacerPreset;
if(btn)btn.textContent='⏸ Pause';
bmPlayChime(523.25);bmUpdatePacerDom(false);
_bmPacerTimer=setInterval(()=>{
_bmPacerRemaining--;
bmUpdatePacerDom(false);
if(_bmPacerRemaining<=0){
clearInterval(_bmPacerTimer);_bmPacerTimer=null;
const bEl=document.getElementById('bmPacerToggleBtn');if(bEl)bEl.textContent='▶ Start Again';
const ph=document.getElementById('bmPacerPhase'),cu=document.getElementById('bmPacerCue');
if(ph)ph.textContent='Well done! ✨';
if(cu)cu.textContent='Take one easy breath before your next step.';
bmPlayChime(783.99);tactileTick('breathe');showToast('Guided pacer complete — steady and calm!');
}
},1000);
}
function bmUpdatePacerDom(idle){
const secEl=document.getElementById('bmPacerSec'),arcEl=document.getElementById('bmPacerArc'),cirEl=document.getElementById('bmPacerBreath'),phEl=document.getElementById('bmPacerPhase'),cuEl=document.getElementById('bmPacerCue'),btn=document.getElementById('bmPacerToggleBtn');
if(!secEl)return;
secEl.textContent=`${_bmPacerRemaining}s`;
const circ=263.89;
if(arcEl)arcEl.style.strokeDashoffset=circ*(1-_bmPacerRemaining/_bmPacerPreset);
if(idle){
if(btn)btn.textContent='▶ Start';
if(phEl)phEl.textContent='Ready when you are';
if(cuEl)cuEl.textContent='Press Start to move at a calm, steady breath rhythm.';
if(cirEl)cirEl.style.transform='scale(1)';
return;
}
const elapsed=_bmPacerPreset-_bmPacerRemaining;
if((elapsed%8)<4){
if(phEl)phEl.textContent='Breathe In Gently (Nose)';
if(cuEl)cuEl.textContent='Let your side ribs and waist widen softly.';
if(cirEl)cirEl.style.transform='scale(1.34)';
}else{
if(phEl)phEl.textContent='Breathe Out & Soften';
if(cuEl)cuEl.textContent='Drop your shoulders, unclench your jaw, and stay steady.';
if(cirEl)cirEl.style.transform='scale(0.84)';
}
}
function bmSelectProgramme(id){
const b=ensureBodyMindState();
if(_bmGroupTimer){clearInterval(_bmGroupTimer);_bmGroupTimer=null;}
b.groupProgId=id;b.groupStepIdx=0;
const pr=bmGetActiveProgramme();_bmGroupSec=pr.steps[0].sec;
tactileTick('tap');saveState();renderWorkspace();
}
function bmToggleGroupClock(){
const btn=document.getElementById('bmGroupPlayBtn');
if(_bmGroupTimer){clearInterval(_bmGroupTimer);_bmGroupTimer=null;if(btn)btn.textContent='▶ Resume Group Step';return;}
if(btn)btn.textContent='⏸ Pause Group Step';
bmPlayChime(523.25);
_bmGroupTimer=setInterval(()=>{
_bmGroupSec--;
const el=document.getElementById('bmGroupClock');
if(el)el.textContent=`${String(Math.floor(Math.max(0,_bmGroupSec)/60)).padStart(2,'0')}:${String(Math.max(0,_bmGroupSec)%60).padStart(2,'0')}`;
if(_bmGroupSec<=0)bmCompleteGroupStep(null);
},1000);
}
function bmCompleteGroupStep(ev){
const b=ensureBodyMindState(),pr=bmGetActiveProgramme();
if(_bmGroupTimer){clearInterval(_bmGroupTimer);_bmGroupTimer=null;}
b.groupStepIdx=(b.groupStepIdx+1)%pr.steps.length;
_bmGroupSec=pr.steps[b.groupStepIdx].sec;
b.groupHarmony=Math.min(100,(Number(b.groupHarmony)||72)+7);
if(ev)bmSpawnSparkle(ev);
bmPlayChime(659.25);tactileTick('done');saveState();renderWorkspace();
showToast('Shared step complete — Group Chain Harmony grew!');
}
function bmSendReaction(phrase){
const b=ensureBodyMindState(),ch=bmGetSelectedChar();
b.stream.unshift({sender:`${ch.name} (You)`,text:`${phrase} — cheering on our circle!`,time:'Just now'});
if(b.stream.length>24)b.stream.length=24;
b.cheersSent=(Number(b.cheersSent)||0)+1;
b.groupHarmony=Math.min(100,(Number(b.groupHarmony)||72)+4);
bmPlayChime(587.33);tactileTick('resonance');saveState();renderWorkspace();
showToast(`Sent "${phrase}" to the Group Circle`);
}
function bmSubmitNote(ev){
if(ev)ev.preventDefault();
const inp=document.getElementById('bmCircleNoteInp');
const msg=scrubUserText(inp?.value||'').trim().slice(0,120);
if(!msg)return;
const b=ensureBodyMindState(),ch=bmGetSelectedChar();
b.stream.unshift({sender:`${ch.name} (You)`,text:msg,time:'Just now'});
if(b.stream.length>24)b.stream.length=24;
b.cheersSent=(Number(b.cheersSent)||0)+1;
b.groupHarmony=Math.min(100,(Number(b.groupHarmony)||72)+4);
if(inp)inp.value='';
tactileTick('done');saveState();renderWorkspace();
showToast('Kind note shared with the circle');
}
function bmToggleMicroWin(id,ev){
const b=ensureBodyMindState();
if(b.microWins.includes(id)){b.microWins=b.microWins.filter(x=>x!==id);}
else{
b.microWins.push(id);bmSpawnSparkle(ev);bmPlayChime(587.33);tactileTick('done');
if(state.apexMomentum)state.apexMomentum.completedToday=(Number(state.apexMomentum.completedToday)||0)+1;
showToast('Everyday Micro-Win checked off! Small moments build up.');
}
saveState();renderWorkspace();
}
function bmUpdateMetricLbl(k){const el=document.getElementById('bmMetric_'+k),lb=document.getElementById('bmMetricVal_'+k);if(el&&lb)lb.textContent=`${el.value} / 10`;}
function bmRecordCheckIn(ev){
const b=ensureBodyMindState();
const entry={ease:Number(document.getElementById('bmMetric_ease')?.value||6),balance:Number(document.getElementById('bmMetric_balance')?.value||6),calm:Number(document.getElementById('bmMetric_calm')?.value||6),confidence:Number(document.getElementById('bmMetric_confidence')?.value||6),time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})};
b.checkIns.unshift(entry);if(b.checkIns.length>6)b.checkIns.pop();
bmSpawnSparkle(ev);bmPlayChime(659.25);tactileTick('done');saveState();renderWorkspace();
showToast('Private feeling check-in saved on-device');
}
function bmComputeEarnedBadges(b){
const out=[];
if(b.completedHotspots.length>=1)out.push('first_step');
if(b.completedHotspots.length>=8)out.push('ground_to_crown');
if(b.microWins.length>=3)out.push('gentle_consistency');
if((b.cheersSent||0)>=1)out.push('kind_supporter');
if(b.checkIns.length>=1)out.push('everyday_mover');
return out;
}
function openBodyMindSafetyModal(){
openModal(`<div class="between mb-10"><div class="card-title">🛡️ Safety, Comfort &amp; Everyday Standards</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div class="stack" style="gap:11px;font-size:13px"><div class="we-callout"><b>Educational &amp; Movement Coaching Notice:</b> Body &amp; Mind inside MORNDEL is designed for everyday physical comfort, gentle strength, balance, coordination, breathing, and peace of mind. It is educational guidance rather than medical care or physical therapy — please check with a doctor or qualified therapist if you have an injury, recent surgery, or ongoing medical condition.</div><div><div style="font-size:12px;font-weight:850;margin-bottom:6px">Green / Amber / Red Comfort Guide</div><div class="grid-3"><div class="kpi" style="border-left:3.5px solid var(--green)"><b style="color:var(--green);font-size:12.5px">🟢 Green — Easy &amp; Steady</b><span style="font-size:11.8px;color:var(--text-soft)">Gentle warmth, mild stretch, smooth breathing, and comfortable control. Great place to stay.</span></div><div class="kpi" style="border-left:3.5px solid var(--warm)"><b style="color:var(--warm);font-size:12.5px">🟡 Amber — Ease Back</b><span style="font-size:11.8px;color:var(--text-soft)">Wobbly balance, held breath, or tired muscles. Shrink the movement or pick <em>Gentle / Seated</em>.</span></div><div class="kpi" style="border-left:3.5px solid var(--rose)"><b style="color:var(--rose);font-size:12.5px">🔴 Red — Stop Right Away</b><span style="font-size:11.8px;color:var(--text-soft)">Sharp, stabbing, pinching, dizzy, or tingling sensations. Pause immediately and rest.</span></div></div></div><div class="item-row" style="font-size:12.4px"><span><b>Seated, Balance &amp; Everyday Safety:</b> Keep a sturdy chair, counter, or wall within easy reach when standing. When seated or using a wheelchair, keep your feet or footplates supported and your sitting bones evenly settled.</span></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-primary" data-action="d39">Done</button></div></div>`);
}
function renderBodyMindView(){
const b=ensureBodyMindState(),ch=bmGetSelectedChar(),hs=bmGetActiveHotspot(),pr=bmGetActiveProgramme();
const topHeader=`<section class="bm-head-bar"><div><div class="card-title">🧘 Body &amp; Mind — Everyday Posture, Balance &amp; Calm</div><div class="card-sub">Honour your body on your own terms — Choose from 10 inclusive silhouettes, guided 8-point body map, seated or standing flows, group circle, and zero judgement.</div></div><div class="row" style="gap:6px"><div class="bm-subtabs">${[['choose','1. Choose Body'],['bodymap','2. My Body Map'],['group','3. Group Circle'],['wins','4. My Wins & Clarity']].map(([id,lbl])=>`<button type="button" class="btn btn-sm ${b.view===id?'btn-primary':''}" data-action="d268" data-a0="${esc(id)}">${lbl}</button>`).join('')}</div><button type="button" class="btn btn-sm btn-warm" data-action="d269">🛡️ Safety Guide</button></div></section>`;
const noticeBar=b.bannerDismissed?'':`<div class="bm-notice"><span><strong style="color:var(--green)">● Educational &amp; Movement Guidance Only:</strong> Gentle everyday movement, balance, and breath coaching — not medical advice. Stop right away if you feel sharp, pinching, or unusual pain.</span><button type="button" class="btn btn-icon btn-ghost" style="flex-shrink:0" data-action="d270" aria-label="Dismiss notice">✕</button></div>`;
let bodyHtml='';
if(b.view==='choose'){
bodyHtml=`<section class="card stack" style="gap:11px">`
+`<div class="between"><div class="row" style="gap:10px;align-items:center"><div class="bm-char-thumb-sm">${bmRenderSilhouetteSVG(ch,{compact:true})}</div><div><div class="card-title">🧍 Choose Your Body Silhouette${gentleHelpBtn('body_choose')}</div><div class="card-sub">Pick the frame that feels closest to yours today — standing or seated/wheelchair. Your Body Map, coaching cues, ability tier, and Group Circle adapt automatically.</div></div></div><button type="button" class="btn btn-primary" data-action="d271">Continue to My Body Map →</button></div>`
+`<div class="item-row" style="background:var(--accent-soft);border-color:var(--accent)"><div class="row" style="gap:8px;min-width:0;flex:1"><span class="badge b-green">✓ Active Body</span><b>${esc(ch.name)}</b><span class="badge b-accent">${esc(ch.groupLabel)}</span>${ch.seated?'<span class="badge b-indigo">♿ Seated / Wheelchair Mode</span>':''}</div><span style="font-size:12px;color:var(--text-soft)">${esc(ch.bodyNote)}</span></div>`
+`<div class="bm-char-grid">${BM_CHARACTERS.map(c=>{
const isAct=c.id===b.selectedCharId;
return `<article class="bm-char-card ${isAct?'active':''}">`
+`<div class="stack" style="gap:8px">`
+`<div class="bm-char-meta-row"><span class="badge ${c.seated?'b-indigo':'b-muted'}">${c.seated?'♿ Seated / Wheelchair':'🧍 Standing'}</span>${isAct?'<span class="badge b-green">✓ Selected</span>':''}</div>`
+`<div class="bm-sil-box" role="button" tabindex="0" style="cursor:pointer" data-action="d272" data-a0="${esc(c.id)}" aria-label="Select ${esc(c.name)}">${bmRenderSilhouetteSVG(c,{interactive:false,compact:true})}</div>`
+`<div><div style="font-size:14.2px;font-weight:850;line-height:1.25">${esc(c.name)}</div><div style="font-size:11.2px;font-weight:750;color:var(--accent);margin-top:1px">${esc(c.groupLabel)}</div></div>`
+`<div class="bm-char-note">${esc(c.note)}</div>`
+`<div class="bm-char-bodynote">${esc(c.bodyNote)}</div>`
+`</div>`
+`<button type="button" class="btn btn-sm ${isAct?'btn-primary':'btn-soft'}" style="width:100%" data-action="d272" data-a0="${esc(c.id)}">${isAct?'✓ Selected · Open Body Map →':'Choose This Body →'}</button>`
+`</article>`;
}).join('')}</div>`
+`</section>`;
}else if(b.view==='bodymap'){
const done=b.completedHotspots.includes(hs.id),stepsArr=hs.steps[b.abilityTier]||hs.steps.everyday;
const circ=263.89,dashOff=circ*(1-_bmPacerRemaining/_bmPacerPreset);
bodyHtml=`<section class="card" style="padding:12px 15px"><div class="between"><div class="row" style="gap:10px;align-items:center"><div class="bm-char-thumb-sm" role="button" tabindex="0" style="cursor:pointer" data-action="d273" title="Change body silhouette">${bmRenderSilhouetteSVG(ch,{compact:true})}</div><div><div class="row" style="gap:6px"><b style="font-size:14.5px">${esc(ch.name)}</b><span class="badge b-accent">${esc(ch.groupLabel)}</span>${ch.seated?'<span class="badge b-indigo">♿ Seated</span>':''}</div><div style="font-size:11.5px;color:var(--text-muted)">${esc(ch.note)}</div></div></div><div class="row" style="gap:5px;flex-wrap:wrap"><button type="button" class="btn btn-sm btn-soft" data-action="d273" title="Switch to another standing or seated body silhouette">🔄 Change Body</button><span style="font-size:11.5px;font-weight:750;color:var(--text-muted)">Flow:</span><button type="button" class="btn btn-sm ${b.flowMode==='guided'?'btn-primary':''}" data-action="d274">Guided Toe-to-Tip</button><button type="button" class="btn btn-sm ${b.flowMode==='free'?'btn-primary':''}" data-action="d275">Free Explore</button></div></div></section>`
+`<div class="bm-map-split"><section class="bm-canvas-card"><div class="between" style="font-size:11.5px;color:var(--text-soft)"><div class="row" style="gap:9px"><span><b style="color:var(--warm)">●</b> Chain</span><span><b style="color:var(--accent-2)">●</b> Active</span><span><b style="color:var(--green)">●</b> Done</span></div><span class="badge b-green mono">${b.completedHotspots.length} / 8 Done</span></div><div class="bm-svg-stage">${bmRenderSilhouetteSVG(ch,{interactive:true})}</div><div class="stack" style="gap:8px"><div class="between"><button type="button" class="btn btn-sm" data-action="d276">← Previous</button><button type="button" class="btn btn-sm btn-ghost" data-action="d277">↺ Reset to Toes</button><button type="button" class="btn btn-sm btn-primary" data-action="d278">${hs.id<8?'Next / Complete Step →':'Complete Point 8 ✨'}</button></div><div class="bm-jump-strip">${BM_HOTSPOTS.map(it=>{const isCur=it.id===hs.id,isDn=b.completedHotspots.includes(it.id);return `<button type="button" class="bm-jump-btn ${isDn?'done':''} ${isCur?'active':''}" data-action="d266" data-a0="${it.id}" title="Point ${it.id}: ${esc(ch.seated?it.seatedTitle:it.title)}">${it.id}${isDn?' ✓':''}</button>`;}).join('')}</div></div></section>`
+`<section class="card stack" style="gap:12px;justify-content:space-between"><div class="stack" style="gap:11px"><div><div class="row" style="gap:6px;margin-bottom:4px"><span class="badge b-accent">Point ${hs.id} of 8</span><span class="badge ${done?'b-green':'b-muted'}">${done?'✓ Completed Today':'Ready to Explore'}</span></div><div class="card-title" style="font-size:17px">${esc(ch.seated?hs.seatedTitle:hs.title)}</div><div class="card-sub">${esc(ch.seated?hs.seatedFocus:hs.focus)}</div></div><div><div class="qa-label" style="margin-bottom:5px">Choose Your Pace &amp; Ability Tier</div><div class="bm-tier-grid">${[['gentle','Gentle / Seated'],['everyday','Everyday Standing'],['active','Active Conditioning']].map(([id,lbl])=>`<button type="button" class="btn btn-sm ${b.abilityTier===id?'btn-primary':''}" data-action="d279" data-a0="${esc(id)}">${lbl}</button>`).join('')}</div></div><div class="item-row" style="flex-direction:column;align-items:stretch;gap:6px"><div class="qa-label" style="color:var(--green)">Everyday Step-by-Step Coaching</div><ol class="bm-step-list">${stepsArr.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></div><div class="grid-2" style="gap:9px"><div class="kpi"><span class="kpi-lbl" style="color:var(--accent-2)">Tailored for ${esc(ch.name)}</span><span style="font-size:12px;color:var(--text-soft);line-height:1.45">${esc(ch.bodyNote)}</span></div><div class="kpi" style="border-left:3px solid var(--green)"><span class="kpi-lbl" style="color:var(--green)">Try This Together</span><span style="font-size:12px;color:var(--text-soft);line-height:1.45">${esc(hs.tryTogether)}</span></div></div><div class="bm-pacer-box"><div class="between"><span class="qa-label" style="color:var(--accent-2)">Guided Breath &amp; Movement Pacer</span><div class="row" style="gap:4px">${[20,30,45].map(s=>`<button type="button" class="btn btn-sm ${_bmPacerPreset===s?'btn-soft':''}" style="min-height:26px;padding:1px 8px" data-action="d280" data-a0="${s}">${s}s</button>`).join('')}<button type="button" class="btn btn-sm ${b.chimeEnabled?'btn-soft':''}" style="min-height:26px;padding:1px 8px" data-action="d281">${b.chimeEnabled?'🔔 Chime On':'🔇 Chime Off'}</button></div></div><div class="bm-pacer-row"><div class="bm-pacer-dial"><svg viewBox="0 0 100 100" style="width:100%;height:100%" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--soft)" stroke-width="7"/><circle id="bmPacerArc" cx="50" cy="50" r="42" fill="none" stroke="var(--accent-2)" stroke-width="7" stroke-linecap="round" transform="rotate(-90 50 50)" stroke-dasharray="263.89" stroke-dashoffset="${dashOff.toFixed(2)}"/><circle id="bmPacerBreath" cx="50" cy="50" r="22" fill="var(--green)" fill-opacity="0.22" stroke="var(--green)" stroke-width="2" class="bm-breath-ring"/></svg><span id="bmPacerSec" class="mono" style="position:absolute;font-size:15px;font-weight:850">${_bmPacerRemaining}s</span></div><div style="flex:1;min-width:170px"><div id="bmPacerPhase" style="font-size:13.5px;font-weight:850;color:var(--green)">${_bmPacerTimer?'Moving in steady rhythm...':'Ready when you are'}</div><div id="bmPacerCue" style="font-size:12px;color:var(--text-soft);margin:3px 0 8px">Press Start to move at a calm, steady breath rhythm.</div><div class="row" style="gap:6px"><button id="bmPacerToggleBtn" type="button" class="btn btn-sm btn-primary" data-action="d282">${_bmPacerTimer?'⏸ Pause':'▶ Start'}</button><button type="button" class="btn btn-sm" data-action="d283">↺ Restart</button></div></div></div></div></div><div class="we-callout warm" style="margin:0"><b>Comfort Check:</b> ${esc(hs.safety)} If anything feels awkward, shrink the movement or switch to <em>Gentle / Seated</em>.</div></section></div>`;
}else if(b.view==='group'){
const step=pr.steps[b.groupStepIdx]||pr.steps[0];
if(!_bmGroupTimer)_bmGroupSec=step.sec;
const clkTxt=`${String(Math.floor(Math.max(0,_bmGroupSec)/60)).padStart(2,'0')}:${String(Math.max(0,_bmGroupSec)%60).padStart(2,'0')}`;
const youName=(typeof getActiveCommsAccount==='function'?getActiveCommsAccount().displayName:state.userName)||'You';
const subBar=`<div class="between"><div class="row" style="gap:6px"><span class="badge b-green">Cooperative · Zero Rankings</span><span class="card-sub">Shared calm, individual rhythm — move together while honouring your own comfortable pace.</span></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm ${b.groupSub==='session'?'btn-primary':''}" data-action="d284">Live Group Session</button><button type="button" class="btn btn-sm ${b.groupSub==='science'?'btn-primary':''}" data-action="d285">Sports Science &amp; Standards</button></div></div>`;
if(b.groupSub==='science'){
bodyHtml=`<section class="card stack" style="gap:12px">${subBar}<div class="grid-3">${BM_SCIENCE_CARDS.map(c=>`<article class="kpi" style="border-top:3px solid ${c.cls};gap:6px"><div style="font-size:13.8px;font-weight:850;color:${c.cls}">${esc(c.title)}</div><div style="font-size:12.4px;color:var(--text-soft);line-height:1.5">${esc(c.body)}</div></article>`).join('')}</div></section>`;
}else{
bodyHtml=`<div class="stack" style="gap:13px"><section class="card stack" style="gap:11px">${subBar}<div class="bm-prog-grid">${BM_GROUP_PROGRAMMES.map(p=>{const act=p.id===b.groupProgId;return `<button type="button" class="bm-prog-card ${act?'active':''}" data-action="d286" data-a0="${esc(p.id)}"><div class="between"><span class="badge b-warm mono">${esc(p.duration)}</span>${act?'<span class="badge b-green">Selected</span>':''}</div><b style="font-size:13.5px">${esc(p.title)}</b><span style="font-size:11.6px;color:var(--text-muted);line-height:1.4">${esc(p.summary)}</span></button>`;}).join('')}</div></section>`
+`<div class="split"><section class="card stack" style="gap:12px"><div class="between"><div><div class="qa-label" style="color:var(--accent-2)">Shared Circle Routine</div><div class="card-title">${esc(pr.title)} (${esc(pr.duration)})</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-ghost" data-action="d273" title="Switch your body silhouette">🔄 ${esc(ch.name)}</button><span class="badge b-green">● ${BM_CIRCLE_MEMBERS.length===1?'Solo Circle':BM_CIRCLE_MEMBERS.length+' Moving Together'}</span></div></div><div class="kpi"><div class="between" style="font-size:12px;font-weight:800"><span>Group Chain Harmony</span><span class="mono" style="color:var(--green)">${b.groupHarmony}%</span></div><div class="track" style="margin:5px 0"><div class="fill" style="width:${b.groupHarmony}%"></div></div><span style="font-size:11.4px;color:var(--text-muted)">Every step completed or warm cheer sent lifts our shared circle together.</span></div><div class="bm-member-grid">${BM_CIRCLE_MEMBERS.map(m=>{const cObj=m.isUser?ch:(BM_CHARACTERS.find(x=>x.id===m.charId)||BM_CHARACTERS[0]);const paceLbl=m.isUser?(b.abilityTier.charAt(0).toUpperCase()+b.abilityTier.slice(1)):m.pace;return `<div class="bm-member-card ${m.isUser?'you':''}"><div style="width:36px;height:44px;flex-shrink:0">${bmRenderSilhouetteSVG(cObj,{compact:true})}</div><div style="min-width:0"><div style="font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.isUser?youName+' (You)':m.name)}</div><span class="badge b-muted" style="font-size:10px;margin-top:2px">${esc(paceLbl)} pace</span></div></div>`;}).join('')}</div><div class="bm-pacer-box" style="border-color:var(--green)"><div class="between"><b style="font-size:13px;color:var(--green)">${esc(step.title)}</b><span id="bmGroupClock" class="mono" style="font-size:17px;font-weight:900">${clkTxt}</span></div><div style="font-size:13px;color:var(--text-soft);line-height:1.48">${esc(step.cue)}</div><div class="row" style="gap:6px"><button id="bmGroupPlayBtn" type="button" class="btn btn-sm btn-primary" data-action="d287">${_bmGroupTimer?'⏸ Pause Group Step':'▶ Start Group Step'}</button><button type="button" class="btn btn-sm btn-soft" data-action="d288">✓ Complete Shared Step (+Harmony)</button></div></div></section>`
+`<section class="card stack" style="gap:11px;justify-content:space-between"><div class="stack" style="gap:10px"><div><div class="card-title">1-Tap Encouragement</div><div class="card-sub">Lift the room with one tap — send quiet encouragement across your circle with zero social noise.</div></div><div class="grid-2" style="gap:7px"><button type="button" class="btn btn-sm btn-soft" style="justify-content:flex-start" data-action="d289">💪 Steady &amp; Strong!</button><button type="button" class="btn btn-sm btn-soft" style="justify-content:flex-start" data-action="d290">🌬️ Nice Breath!</button><button type="button" class="btn btn-sm btn-warm" style="justify-content:flex-start" data-action="d291">⭐ Great Pace!</button><button type="button" class="btn btn-sm btn-indigo" style="justify-content:flex-start" data-action="d292">🙌 Cheer From Circle</button></div><div><div class="qa-label" style="margin-bottom:5px">Supportive Circle Stream</div><div class="bm-stream">${b.stream.length?b.stream.slice(0,15).map(it=>`<div class="item-row" style="flex-direction:column;align-items:stretch;gap:2px;padding:7px 10px"><div class="between" style="font-size:11px"><b style="color:var(--green)">${esc(it.sender)}</b><span style="color:var(--text-muted)">${esc(it.time)}</span></div><div style="font-size:12.2px;color:var(--text-soft)">${esc(it.text)}</div></div>`).join(''):`<div style="font-size:12px;color:var(--text-muted);padding:10px 4px;text-align:center">No circle messages yet — send a cheer or kind note below.</div>`}</div></div></div><form class="qa-inline-bar" data-on-submit="d293"><input id="bmCircleNoteInp" class="input" maxlength="120" placeholder="Share a quiet win or warm word to lift the circle..."><button type="submit" class="btn btn-sm btn-primary">Send</button></form></section></div></div>`;
}
}else{
const doneCnt=b.completedHotspots.length,circ=314.16,ringOff=circ*(1-doneCnt/8);
const recNote=(doneCnt===0&&b.microWins.length===0)?'Missed a day or starting fresh? Zero penalty here — even one gentle breath or micro-win is a welcoming start.':(doneCnt<8?`You have lit up ${doneCnt} of 8 points and ${b.microWins.length} micro-win${b.microWins.length===1?'':'s'} today. Move at your own easy pace.`:'Full 8-point chain completed today! Enjoy how grounded, balanced, and clear your body feels.');
const lat=b.checkIns[0]||{ease:6,balance:6,calm:6,confidence:6},prev=b.checkIns[1]||null;
const fmtD=d=>d>0?`<b style="color:var(--green)">(+${d})</b>`:(d<0?`<b style="color:var(--warm)">(${d})</b>`:'<span style="color:var(--text-muted)">(0)</span>');
const cmpHtml=b.checkIns.length===0?'Slide above and save a check-in to see your personal shift over time.':(!prev?`<b style="color:var(--green)">First Check-In (${esc(lat.time)}):</b> Ease <b>${lat.ease}/10</b> · Balance <b>${lat.balance}/10</b> · Calm <b>${lat.calm}/10</b> · Confidence <b>${lat.confidence}/10</b>`:`<div style="font-weight:800;color:var(--accent-2);margin-bottom:4px">Latest (${esc(lat.time)}) vs Previous (${esc(prev.time)})</div><div class="grid-2" style="gap:4px"><span>Body Ease: <b>${lat.ease}/10</b> ${fmtD(lat.ease-prev.ease)}</span><span>Balance: <b>${lat.balance}/10</b> ${fmtD(lat.balance-prev.balance)}</span><span>Calm &amp; Focus: <b>${lat.calm}/10</b> ${fmtD(lat.calm-prev.calm)}</span><span>Confidence: <b>${lat.confidence}/10</b> ${fmtD(lat.confidence-prev.confidence)}</span></div>`);
const earned=bmComputeEarnedBadges(b);
bodyHtml=`<div class="split"><section class="card stack" style="gap:11px;text-align:center"><div class="card-title">Today’s Chain Ring</div><div class="bm-ring-wrap"><svg viewBox="0 0 120 120" style="width:100%;height:100%" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="var(--soft)" stroke-width="11"/><circle cx="60" cy="60" r="50" fill="none" stroke="var(--green)" stroke-width="11" stroke-linecap="round" transform="rotate(-90 60 60)" stroke-dasharray="314.16" stroke-dashoffset="${ringOff.toFixed(2)}"/></svg><div style="position:absolute"><div class="mono" style="font-size:25px;font-weight:900">${doneCnt} / 8</div><div style="font-size:11px;font-weight:750;color:var(--green)">Points Today</div></div></div><div class="grid-2" style="gap:8px;text-align:left"><div class="kpi"><span class="kpi-lbl">Active Days</span><span class="kpi-val mono" style="font-size:17px;color:var(--accent-2)">${b.activeDays||1} Day${(b.activeDays||1)===1?'':'s'}</span></div><div class="kpi"><span class="kpi-lbl">Micro-Wins</span><span class="kpi-val mono" style="font-size:17px;color:var(--warm)">${b.microWins.length} / ${BM_MICRO_WINS.length}</span></div></div><div style="font-size:12.4px;color:var(--text-soft);line-height:1.48">${esc(recNote)}</div><div class="row" style="gap:7px;justify-content:center;width:100%"><button type="button" class="btn btn-soft" data-action="d273">🔄 Change Body (${esc(ch.name)})</button><button type="button" class="btn btn-primary" data-action="d271">Go to My Body Map</button></div></section>`
+`<section class="card stack" style="gap:10px"><div><div class="card-title">Quick Everyday Micro-Wins</div><div class="card-sub">Notice the quiet victories that compound — tap any micro-win you practised naturally today.</div></div><div class="bm-mw-grid">${BM_MICRO_WINS.map(mw=>{const on=b.microWins.includes(mw.id);return `<button type="button" class="bm-mw-btn ${on?'on':''}" aria-pressed="${on}" data-action="d294" data-a0="${esc(mw.id)}"><span class="check-box ${on?'on':''}">${on?'✓':''}</span><span style="font-size:12.4px;line-height:1.38">${esc(mw.label)}</span></button>`;}).join('')}</div></section></div>`
+`<div class="grid-2"><section class="card stack" style="gap:10px"><div><div class="card-title">How I Feel Right Now (Private Check-In)</div><div class="card-sub">100% private on your device — spot subtle gains in energy, ease, and clarity over time.</div></div>${[['ease','Body Ease','var(--green)'],['balance','Steady Balance','var(--accent-2)'],['calm','Calm & Focus','var(--warm)'],['confidence','Everyday Confidence','var(--indigo)']].map(([k,lbl,col])=>`<div><div class="between" style="font-size:12px;font-weight:750;margin-bottom:4px"><label for="bmMetric_${k}">${lbl}</label><span id="bmMetricVal_${k}" class="mono" style="color:${col}">${lat[k]} / 10</span></div><input id="bmMetric_${k}" type="range" min="1" max="10" value="${lat[k]}" data-on-input="d295" data-in0="${esc(k)}"></div>`).join('')}<button type="button" class="btn btn-primary" data-action="d296">Save Check-In &amp; Compare</button><div class="kpi" style="font-size:12px;color:var(--text-soft);line-height:1.45">${cmpHtml}</div></section>`
+`<section class="card stack" style="gap:10px"><div><div class="card-title">Inclusive Milestone Badges</div><div class="card-sub">Quiet proof of your consistency — honouring real, sustainable progress over perfection.</div></div><div class="bm-badge-grid">${BM_MILESTONE_BADGES.map(bg=>{const ok=earned.includes(bg.id);return `<div class="bm-badge-card ${ok?'earned':''}"><span style="font-size:21px;flex-shrink:0" aria-hidden="true">${bg.icon}</span><div><div style="font-size:12.5px;font-weight:850">${esc(bg.title)}</div><div style="font-size:11.3px;color:var(--text-muted);line-height:1.35;margin-top:2px">${esc(bg.desc)}</div></div></div>`;}).join('')}</div></section></div>`
+`<section class="card stack" style="gap:9px"><div class="between"><div><div class="card-title">💪 Active Conditioning &amp; Effort Log (Optional RPE 1–10)${gentleHelpBtn('body_rpe')}</div><div class="card-sub">Listen to your body’s real signal — log private RPE 1–10 effort for strength, mobility, or recovery days.</div></div><span class="badge b-muted mono">${(b.rpeLog||[]).length} logged</span></div><div class="qa-inline-bar"><input id="bmRpeNoteInp" class="input input-sm" placeholder="Session note (e.g., Upper Mobility, Squat Warmup, 20m Walk)..."></div><div class="v91-rpe-grid">${[1,2,3,4,5,6,7,8,9,10].map(r=>`<button type="button" class="v91-rpe-btn" data-action="d297" data-a0="${r}" title="Log RPE ${r}/10">RPE ${r}</button>`).join('')}</div>${(b.rpeLog||[]).length?`<div class="stack" style="gap:5px">${b.rpeLog.slice(0,4).map(it=>`<div class="item-row" style="font-size:12px"><span><b>${esc(it.note)}</b> · <span class="mono" style="color:var(--text-muted)">${esc(fmtShortDate(it.date))}</span></span><span class="badge ${it.rpe>=8?'b-warm':'b-green'} mono">RPE ${it.rpe}/10</span></div>`).join('')}</div>`:''}</section>`;
}
return `<div class="stack" style="gap:13px">${topHeader}${noticeBar}${bodyHtml}</div>`;
}
const TODAY_TIMESCOPES=[
{id:'today',label:'Today',title:'📌 Today’s Schedule',days:0},
{id:'week',label:'Week',title:'📅 Week Schedule',days:6},
{id:'fortnight',label:'2 Weeks',title:'📅 14-Day Schedule',days:13},
{id:'month',label:'Month',title:'📅 Month Schedule',days:30},
{id:'quarter',label:'Quarter',title:'📅 Quarter Schedule',days:91},
{id:'half',label:'Half-Year',title:'📅 Half-Year Schedule',days:182},
{id:'year',label:'Year',title:'📅 Year Schedule',days:365}
];
function setTodayScheduleScope(scopeId){
if(!TODAY_TIMESCOPES.some(s=>s.id===scopeId))return;
state.todayScope=scopeId;
tactileTick('tap');saveState();renderWorkspace();
}
function _isoToDateObj(iso){const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?new Date(Number(m[1]),Number(m[2])-1,Number(m[3])):null;}
function _dateObjToIso(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function getTodayScheduleEntries(scopeId='today'){
const sc=TODAY_TIMESCOPES.find(s=>s.id===scopeId)||TODAY_TIMESCOPES[0];
const startISO=todayISO(),endISO=offsetISO(sc.days);
const startD=_isoToDateObj(startISO),endD=_isoToDateObj(endISO);
const out=[],seen=new Set();
const pushE=e=>{const k=`${e.source}|${e.id}|${e.date}`;if(seen.has(k))return;seen.add(k);out.push(e);};
(state.events||[]).forEach(e=>{if(e&&e.date>=startISO&&e.date<=endISO)pushE({...e,source:'user'});});
if(state.cashflow&&state.cashflow.syncToCalendar){
(state.cashflow.items||[]).forEach(it=>{
if(!it||!it.syncCal||!it.dueDate)return;
const baseD=_isoToDateObj(it.dueDate);if(!baseD)return;
const ccyTag=(it.currency&&it.currency!==(state.displayCurrency||'GBP'))?` [${fmtNative(it.amount,it.currency)}]`:'';
const title=`${it.kind==='income'?'+':'-'}${money(flowAmountGbp(it))} ${it.name}${ccyTag}`;
const tm=it.kind==='income'?'08:00':'09:00';
const freq=it.freq||'monthly';
if(freq==='one_off'){
if(it.dueDate>=startISO&&it.dueDate<=endISO)pushE({id:'cfcal_'+it.id,date:it.dueDate,time:tm,type:'cashflow',title,alarm:false,done:false,source:'cashflow'});
}else if(freq==='monthly'){
const dayWanted=baseD.getDate();
let cur=new Date(startD.getFullYear(),startD.getMonth(),1);
for(let m=0;m<14;m++){
const dim=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();
const cand=new Date(cur.getFullYear(),cur.getMonth(),Math.min(dim,dayWanted));
const cIso=_dateObjToIso(cand);
if(cIso>=startISO&&cIso<=endISO&&cIso>=it.dueDate)pushE({id:'cfcal_'+it.id,date:cIso,time:tm,type:'cashflow',title,alarm:false,done:false,source:'cashflow'});
if(cand>endD)break;
cur=new Date(cur.getFullYear(),cur.getMonth()+1,1);
}
}else if(freq==='weekly'||freq==='4weekly'){
const stepDays=freq==='weekly'?7:28;
let cur=new Date(baseD.getTime());
if(cur<startD){const diff=Math.floor((startD-cur)/(86400000*stepDays));cur.setDate(cur.getDate()+diff*stepDays);}
for(let k=0;k<60;k++){
const cIso=_dateObjToIso(cur);
if(cIso>endISO)break;
if(cIso>=startISO)pushE({id:'cfcal_'+it.id,date:cIso,time:tm,type:'cashflow',title,alarm:false,done:false,source:'cashflow'});
cur.setDate(cur.getDate()+stepDays);
}
}else if(freq==='yearly'){
for(let yr=startD.getFullYear();yr<=endD.getFullYear();yr++){
const dim=new Date(yr,baseD.getMonth()+1,0).getDate();
const cIso=_dateObjToIso(new Date(yr,baseD.getMonth(),Math.min(dim,baseD.getDate())));
if(cIso>=startISO&&cIso<=endISO)pushE({id:'cfcal_'+it.id,date:cIso,time:tm,type:'cashflow',title,alarm:false,done:false,source:'cashflow'});
}
}else if(freq==='daily'){
const cap=Math.min(sc.days,6);
for(let d=0;d<=cap;d++){
const cIso=offsetISO(d);
if(cIso>=it.dueDate)pushE({id:'cfcal_'+it.id,date:cIso,time:tm,type:'cashflow',title,alarm:false,done:false,source:'cashflow'});
}
}
});
}
(state.wealth?.debts||[]).forEach(db=>{
if(!db||Number(db.balance)<=0)return;
const dayWanted=Math.max(1,Math.min(28,Number(db.dueDay)||15));
let cur=new Date(startD.getFullYear(),startD.getMonth(),1);
for(let m=0;m<14;m++){
const dim=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();
const cand=new Date(cur.getFullYear(),cur.getMonth(),Math.min(dim,dayWanted));
const cIso=_dateObjToIso(cand);
if(cIso>=startISO&&cIso<=endISO)pushE({id:'dbcal_'+db.id,date:cIso,time:'10:00',type:'debt',title:`Debt Min (${money(db.minPay)}): ${db.name}`,alarm:false,done:false,source:'debt'});
if(cand>endD)break;
cur=new Date(cur.getFullYear(),cur.getMonth()+1,1);
}
});
(state.pardner?.circles||[]).forEach(c=>{
if(c&&c.syncCal&&c.nextDrawDate&&c.nextDrawDate>=startISO&&c.nextDrawDate<=endISO){
const pot=c.handAmount*c.members.length,rec=c.members.find(m=>m.drawOrder===c.currentCycle)||c.members[0];
pushE({id:'pdcal_'+c.id,date:c.nextDrawDate,time:'18:00',type:'pardner',title:`Pardner Draw (${money(pot)}) → ${rec?rec.name:'Member'}`,alarm:true,done:false,source:'pardner'});
}
});
Object.entries(getActiveCultureHolidays()).forEach(([dIso,hTitle])=>{
if(dIso>=startISO&&dIso<=endISO)pushE({id:'hol_'+dIso,date:dIso,time:'All Day',type:'holiday',title:hTitle,alarm:false,done:false,source:'holiday'});
});
out.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
return{scope:sc,startISO,endISO,entries:out};
}
function _formatScheduleDayBanner(iso,todayStr){
if(iso===todayStr)return `Today · ${fmtShortDate(iso,true)}`;
if(iso===offsetISO(1))return `Tomorrow · ${fmtShortDate(iso,true)}`;
const d0=_isoToDateObj(todayStr),d1=_isoToDateObj(iso);
const diff=(d0&&d1)?Math.round((d1-d0)/86400000):0;
return `${fmtShortDate(iso,true)}${diff>1?` · in ${diff}d`:''}`;
}
function getTodayDeskPane(){
return state.todayDeskPane==='schedule'?'schedule':'memory';
}
function setTodayDeskPane(pane){
const next=(pane==='schedule')?'schedule':'memory';
if(getTodayDeskPane()===next)return;
state.todayDeskPane=next;
tactileTick('tap');
saveState(false);
renderWorkspace();
announceSr(next==='schedule'?'Switched to Schedule sub-desk':'Switched to Working Memory sub-desk');
}
function renderTodaySubDeskSwitchHtml(wmCount,schedCount,forLite=false){
const pane=getTodayDeskPane();
const isSched=(pane==='schedule');
return `<div class="td-subdesk-bar" role="tablist" aria-label="Today Desk Pages">`
+`<div class="td-subdesk-switch ${isSched?'is-schedule':''}">`
+`<span class="td-subdesk-thumb" aria-hidden="true"></span>`
+`<button type="button" role="tab" aria-selected="${!isSched?'true':'false'}" class="td-subdesk-btn ${!isSched?'active':''}" data-action="d789" data-a0="memory"><span>🧠 Thoughts</span><span class="td-subdesk-cnt" data-no-i18n="1">${Number(wmCount)||0}</span></button>`
+`<button type="button" role="tab" aria-selected="${isSched?'true':'false'}" class="td-subdesk-btn ${isSched?'active':''}" data-action="d789" data-a0="schedule"><span>📅 Today’s Plan</span><span class="td-subdesk-cnt" data-no-i18n="1">${Number(schedCount)||0}</span></button>`
+`</div>`
+`</div>`;
}
function renderTodayTab(){if(state.todaySub==='pacts')return renderHabitPactsView();if(state.todaySub==='pulse')return renderPulseFeedView();if(state.todaySub==='body')return renderBodyMindView();if(state.todaySub==='lounge'){const _p=state.gamesPane;state.gamesPane='lounge';const _h=renderGamesTab();state.gamesPane=_p;return _h;}const today=todayISO(),curScopeId=TODAY_TIMESCOPES.some(s=>s.id===state.todayScope)?state.todayScope:'today';const sched=getTodayScheduleEntries(curScopeId);const visibleEvents=(state.mood==='gentle'&&curScopeId==='today')?sched.entries.filter(e=>!e.done).slice(0,1):sched.entries;const remCount=visibleEvents.filter(e=>!e.done).length;const scopeSub=curScopeId==='today'?`${remCount} remaining today`:`${fmtShortDate(sched.startISO)} – ${fmtShortDate(sched.endISO)} · ${visibleEvents.length} item${visibleEvents.length===1?'':'s'} (${remCount} open)`;const renderSchedRow=e=>{const et=EVENT_TYPES.find(x=>x.id===e.type)||EVENT_TYPES[0];const isU=e.source==='user';const cdCnt=isU&&e.alarm&&Array.isArray(e.countdownAlarms)?e.countdownAlarms.filter(isCountdownAlertActive).length:0;const _proxHtml=!e.done?renderProximityCounterHtml({dateIso:e.date,timeStr:e.time||'09:00',action:isU?'d153':'',a0:e.date,a1:e.id,title:'Live countdown proximity to now — tap to edit'}):'';const _rollHtml=renderRollingDetailFieldHtml(buildSchedEntryRollSummary(e),false);const _schMatch=isEventClosestAnchor(getClosestUpcomingAnchor(),e);return `<div class="qa-list-row ${e.done?'done':''} ${isU?'sched-entry-pressable':''} ${_schMatch?`v356-beacon-card ${_schMatch.cls}`:''}" ${_schMatch?`data-beacon-target-ms="${_schMatch.targetMs}"`:''} ${isU?`role="button" tabindex="0" data-action="d153" data-a0="${esc(e.date)}" data-a1="${esc(e.id)}" title="Tap anywhere to edit entry details"`:''}>${_schMatch?`<div style="flex:1 0 100%;display:flex;align-items:center;gap:6px;margin-bottom:2px">${renderClosestBeaconBadgeHtml(_schMatch,false)}</div>`:''}<div class="row" style="gap:7px;flex-wrap:nowrap">${isU?`<button type="button" class="check-box ${e.done?'on':''}" data-action="d298" data-a0="${esc(e.id)}" aria-label="Mark done">${e.done?'✓':''}</button>`:`<span class="badge ${et.color}">${et.icon}</span>`}<span class="qa-time-col" style="min-width:48px">${esc(e.time)}</span></div><div style="min-width:0"><div class="item-txt" style="font-weight:700;font-size:13.2px">${esc(e.title)} ${e.wmLinkId?'<span class="sched-link-badge" title="Auto-synced with Day Working Memory Matrix">🧠 Matrix</span>':''}</div>${cdCnt?`<div style="font-size:10.4px;color:var(--text-muted)">⏳ ${cdCnt} reminder${cdCnt===1?'':'s'}</div>`:''}</div>${isU?`<div class="row" style="gap:4px;flex-shrink:0">${_proxHtml}<button type="button" class="btn btn-icon btn-ghost" data-action="d153" data-a0="${esc(e.date)}" data-a1="${esc(e.id)}" title="Edit details">✎</button><button type="button" class="btn btn-icon btn-ghost" data-action="d299" data-a0="${esc(e.id)}" title="Toggle alarm">${e.alarm?'🔔':'🔕'}</button><button type="button" class="btn btn-icon btn-ghost" data-action="d300" data-a0="${esc(e.id)}" title="Remove">✕</button></div>`:`<div class="row" style="gap:5px;flex-shrink:0">${_proxHtml}<span class="badge ${et.color}">${et.label}</span></div>`}${_rollHtml}</div>`;};const renderSchedDayHeader=(dIso,count)=>`<div class="sched-day-head is-interactive ${dIso===today?'is-today':''}" role="button" tabindex="0" data-action="d820" data-a0="${esc(dIso)}" title="Press day to add a schedule entry or open its Working Memory Matrix"><span class="row" style="gap:6px;min-width:0"><span>${esc(_formatScheduleDayBanner(dIso,today))}</span><span class="sched-day-abbr">${esc(getDayAbbr(dIso))}</span><span class="mono" style="opacity:.75;font-size:10.5px">${count}</span></span><span class="sched-day-head-acts"><button type="button" class="sched-day-mini-btn" data-action="d820" data-a0="${esc(dIso)}" title="Add entry for ${esc(fmtShortDate(dIso,true))}">+ Entry</button><button type="button" class="sched-day-mini-btn" data-action="d821" data-a0="${esc(dIso)}" title="Open or add Working Memory Matrix for ${esc(fmtShortDate(dIso,true))}">🧠 Matrix</button></span></div>`;let schedBodyHtml='';if(visibleEvents.length){if(curScopeId==='today'){schedBodyHtml=renderSchedDayHeader(today,visibleEvents.length)+visibleEvents.map(renderSchedRow).join('');}else{const groups=[];const byDate=new Map();visibleEvents.forEach(e=>{if(!byDate.has(e.date)){const arr=[];byDate.set(e.date,arr);groups.push([e.date,arr]);}byDate.get(e.date).push(e);});schedBodyHtml=groups.map(([dIso,arr])=>`${renderSchedDayHeader(dIso,arr.length)}${arr.map(renderSchedRow).join('')}`).join('');}}else{schedBodyHtml=`<div class="wm-gentle-start"><div><div class="wm-gentle-prompt">Your schedule is clear for ${esc(sched.scope.label.toLowerCase())}</div><div class="wm-gentle-hint">Add one simple plan below whenever you are ready — or open today's <b>🧠 Working Memory Matrix</b> or <b>⛶ Full Screen</b> view.</div></div><form class="wm-quick-form" data-on-submit="d788"><input id="todayQuickSchedInp" class="input" autocomplete="off" placeholder="Write one plan for today..." aria-label="Write one plan for today"><input id="todayQuickSchedTime" class="cal-fs-time-inp" style="width:96px;min-height:46px;font-size:13.5px" type="time" value="09:00" aria-label="Time"><button type="submit" class="btn btn-primary">✓ Add</button></form><div class="wm-starter-row"><button type="button" class="wm-starter-chip" data-action="d781" data-a0="💊 Take medication" data-a1="09:00">💊 Meds</button><button type="button" class="wm-starter-chip" data-action="d781" data-a0="📞 Call family or friend" data-a1="14:00">📞 Call</button><button type="button" class="wm-starter-chip" data-action="d781" data-a0="🍽️ Meal &amp; rest" data-a1="13:00">🍽️ Meal</button><button type="button" class="wm-starter-chip" data-action="d781" data-a0="🩺 Appointment" data-a1="11:00">🩺 Appointment</button><button type="button" class="wm-starter-chip" data-action="d821" data-a0="${esc(today)}">🧠 Today Matrix</button></div></div>`;}const wmCount=state.wmCount,visibleWm=state.wmSlots.slice(0,wmCount);const wmLbl=wmCount<=2?'Light & Calm (1–2)':(wmCount<=5?'Balanced Focus (3–5)':'Full List (6–9)');const mantraHtml=`<div id="mantraHost">${renderMantraInSituHtml(false)}</div>`;const deskPane=getTodayDeskPane();const wmActiveTotal=countAllWmNetworkThoughts();const schedOpenTotal=sched.entries.filter(e=>!e.done).length;const schedInlineFoot=visibleEvents.length?`<div class="wm-guided-next mt-10"><form class="wm-quick-form" data-on-submit="d788"><input id="todayQuickSchedInp" class="input" autocomplete="off" placeholder="Add another plan to Today..." aria-label="Add another plan to Today"><input id="todayQuickSchedTime" class="cal-fs-time-inp" style="width:96px;min-height:46px;font-size:13.5px" type="time" value="09:00" aria-label="Time"><button type="submit" class="btn btn-primary">+ Add</button></form></div>`:'';const schedCardHtml=`<section class="card" data-no-swipe="1"><div class="card-head" style="margin-bottom:9px"><div><div class="card-title">${(state.mood==='gentle'&&curScopeId==='today')?'🫧 Top Priority':sched.scope.title}${gentleHelpBtn('timescope')}</div><div class="card-sub">${esc(scopeSub)} · Press any scheduled day to add an entry or Working Memory Matrix</div></div><div class="row" style="gap:5px;flex-wrap:wrap"><button type="button" class="btn btn-sm btn-ghost" data-action="d983" data-a0="history" title="Past-day plans &amp; History archive">🗂️ History${(state.pastHistory||[]).length?` (${state.pastHistory.length})`:''}</button><button type="button" class="btn btn-sm btn-soft" data-action="d771" data-a0="schedule" title="Open structural full-screen Schedule across all 7 time dimensions">⛶ Full Screen</button>${typeof window.speechSynthesis!=='undefined'?`<button type="button" class="btn btn-sm ${_calFsSpeaking?'btn-warm':'btn-ghost'}" data-action="d786" data-a0="${esc(today)}" title="Read today's schedule aloud">${_calFsSpeaking?'⏹ Stop':'🔊 Read'}</button>`:''}</div></div><div class="sched-scope-bar" role="tablist" aria-label="Schedule timescope">${TODAY_TIMESCOPES.map(s=>`<button type="button" role="tab" aria-selected="${curScopeId===s.id?'true':'false'}" class="sched-scope-btn ${curScopeId===s.id?'active':''}" data-action="d313" data-a0="${esc(s.id)}">${esc(s.label)}</button>`).join('')}</div><div class="dual-scroll-head" style="margin-bottom:4px"><span style="font-size:11px;color:var(--text-muted)">Tap any day to add · Tap any entry to edit</span>${renderDualScrollSwitcherHtml()}</div>${renderDualScrollContainerHtml('todaySchedBox','sched-scroll-view',schedBodyHtml,'Schedule list')}${schedInlineFoot}</section>`;const activeDeskHtml=deskPane==='schedule'?schedCardHtml:renderWorkingMemoryCardHtml(false);return `<div class="stack" style="gap:11px">${renderV20CockpitHeroHtml(false)}${renderClosestImminentSpotlightHtml(false,false)}${renderV31CompanionPulseHtml(false)}${renderPastDayPromptBannerHtml(false)}${renderTodaySubDeskSwitchHtml(wmActiveTotal,schedOpenTotal,false)}<div class="td-subdesk-stage" role="tabpanel">${activeDeskHtml}</div>${mantraHtml}</div>`;}
function renderWakeRoutinesCardHtml(){
const wr=ensureWakeRoutinesState(),nat=isNativeAndroidApp(),st=nat?getNativeWakeAutomationStatus():null;
const open=!!wr.panelOpen;
const permItems=nat&&st?[
['dnd','🔕 Do Not Disturb',!!st.dndAccess],
['exact_alarm','⏰ Exact Alarms',!!st.exactAlarms],
['battery','🔋 Background Power',!!st.batteryUnrestricted],
['notifications','🔔 Notifications',!!st.notifications],
['fullscreen','📱 Lock-Screen Wake',!!st.fullScreenIntent]
]:[];
const readyCnt=permItems.filter(p=>p[2]).length;
const summaryBadge=nat
?(readyCnt===permItems.length?`<span class="badge b-green">✓ Ready (${readyCnt}/${permItems.length})</span>`:`<span class="badge b-warm">⚠ Setup (${readyCnt}/${permItems.length})</span>`)
:'';
if(!open){
return `<section class="wr-card" aria-label="Wake and Routines"><div class="between"><div style="min-width:0"><div class="row" style="gap:6px"><b style="font-size:13.2px">⚡ Wake &amp; Daily Routines${gentleHelpBtn('wake_routines')}</b>${summaryBadge}${wr.bedtimeEnabled?`<span class="badge b-indigo mono">🌙 ${esc(wr.bedtimeTime)}</span>`:''}${wr.wakeEnabled?`<span class="badge b-accent mono">☀️ ${esc(wr.wakeTime)}</span>`:''}</div><div style="font-size:11.4px;color:var(--text-soft);margin-top:2px">Gentle wake volume ramp, Do Not Disturb override, and automatic Bedtime &amp; Morning routines.</div></div><button type="button" class="btn btn-sm btn-indigo" data-action="d314">Configure ▾</button></div></section>`;
}
const permsHtml=nat
?`<div class="wr-routine-box"><div class="between"><span class="qa-label">Device Permissions (Tap any ⚠ to allow)</span><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 7px;font-size:10.8px" data-action="d315">↻ Refresh</button></div><div class="wr-perm-grid">${permItems.map(([k,lbl,ok])=>`<button type="button" class="wr-perm-btn ${ok?'ok':'warn'}" data-action="d316" data-a0="${esc(k)}">${ok?'✓':'⚠'} ${lbl}</button>`).join('')}</div></div>`
:'';
return `<section class="wr-card" aria-label="Wake and Routines">`
+`<div class="between"><div><div class="row" style="gap:6px"><b style="font-size:13.6px">⚡ Wake &amp; Daily Routines</b>${summaryBadge}</div><div style="font-size:11.5px;color:var(--text-soft);margin-top:2px">Automatically manages Do Not Disturb, gentle alarm volume ramp, and evening/morning transitions.</div></div><button type="button" class="btn btn-sm btn-ghost" data-action="d314">Collapse ▴</button></div>`
+permsHtml
+`<div class="wr-routine-box"><span class="qa-label">Alarm Wake Protection</span>`
+`<div class="row" style="gap:6px">`
+`<button type="button" class="btn btn-sm ${wr.dndOverrideOnWake?'btn-primary':''}" data-action="d317">🔕 Do Not Disturb Override: ${wr.dndOverrideOnWake?'ON':'OFF'}</button>`
+`<button type="button" class="btn btn-sm ${wr.forceSystemVol?'btn-primary':''}" data-action="d318">🔊 Gentle Volume Ramp: ${wr.forceSystemVol?'ON':'OFF'}</button>`
+`<button type="button" class="btn btn-sm ${wr.oemWakeLock?'btn-primary':''}" data-action="d319">📱 Keep Screen Awake: ${wr.oemWakeLock?'ON':'OFF'}</button>`
+`<button type="button" class="btn btn-sm ${wr.restoreOnDismiss?'btn-soft':''}" data-action="d320">↩ Restore on Dismiss: ${wr.restoreOnDismiss?'ON':'OFF'}</button>`
+`<button type="button" class="btn btn-sm ${wr.chargerKeepAwake?'btn-soft':''}" data-action="d321">🔌 Stay Awake on Charger: ${wr.chargerKeepAwake?'ON':'OFF'}</button>`
+`</div>`
+`<div class="grid-3" style="gap:10px">`
+`<div><div class="between" style="font-size:11px;margin-bottom:2px"><span>Alarm Volume</span><b class="mono" id="wrAlVolLbl">${wr.wakeAlarmVolPct}%</b></div><input type="range" min="20" max="100" step="5" value="${wr.wakeAlarmVolPct}" data-on-input="d322"></div>`
+`<div><div class="between" style="font-size:11px;margin-bottom:2px"><span>Media Volume</span><b class="mono" id="wrMedVolLbl">${wr.wakeMediaVolPct}%</b></div><input type="range" min="20" max="100" step="5" value="${wr.wakeMediaVolPct}" data-on-input="d323"></div>`
+`<div><div class="between" style="font-size:11px;margin-bottom:2px"><span>Volume Ramp Time</span><b class="mono" id="wrRampLbl">${wr.systemVolRampSec}s</b></div><input type="range" min="0" max="30" step="3" value="${wr.systemVolRampSec}" data-on-input="d324"></div>`
+`</div></div>`
+`<div class="grid-2" style="gap:10px">`
+`<div class="wr-routine-box"><div class="between"><b style="font-size:12.6px">🌙 Bedtime Wind-Down Routine</b><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-ghost" data-action="d325" title="Run Bedtime Routine now">▶ Test</button><button type="button" class="alarm-switch ${wr.bedtimeEnabled?'on':''}" data-action="d326" aria-label="Toggle Bedtime Routine"></button></div></div>`
+`<div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label">Bedtime</label><input type="time" class="input input-sm mono" value="${esc(wr.bedtimeTime)}" data-on-change="d327"></div><div class="qa-field"><label class="qa-label">Do Not Disturb</label><select class="select select-sm" data-on-change="d328"><option value="alarms" ${wr.bedtimeDndMode==='alarms'?'selected':''}>Alarms Only</option><option value="priority" ${wr.bedtimeDndMode==='priority'?'selected':''}>Priority Only</option><option value="off" ${wr.bedtimeDndMode==='off'?'selected':''}>Don't Change</option></select></div></div>`
+`<div class="row" style="gap:4px">${ALARM_DAY_ORDER.map(d=>`<button type="button" class="alarm-day-btn ${wr.bedtimeDays.includes(d)?'on':''}" style="min-width:28px;height:26px;font-size:10.5px" data-action="d329" data-a0="${d}">${ALARM_DAY_NAMES[d].slice(0,2)}</button>`).join('')}</div>`
+`<div class="row" style="gap:6px"><button type="button" class="btn btn-sm ${wr.bedtimeWarmVeil?'btn-warm':''}" style="min-height:26px;font-size:11px" data-action="d330">🌅 Warm Veil</button><select class="select select-sm" style="width:auto;min-height:26px;font-size:11px" data-on-change="d331"><option value="obsidian" ${wr.bedtimeTheme==='obsidian'?'selected':''}>Dark Theme</option><option value="slate" ${wr.bedtimeTheme==='slate'?'selected':''}>Slate Theme</option><option value="" ${!wr.bedtimeTheme?'selected':''}>Keep Theme</option></select></div></div>`
+`<div class="wr-routine-box"><div class="between"><b style="font-size:12.6px">☀️ Morning Wake Routine</b><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-ghost" data-action="d332" title="Run Morning Wake Routine now">▶ Test</button><button type="button" class="alarm-switch ${wr.wakeEnabled?'on':''}" data-action="d333" aria-label="Toggle Morning Wake Routine"></button></div></div>`
+`<div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label">Wake Time</label><input type="time" class="input input-sm mono" value="${esc(wr.wakeTime)}" data-on-change="d334"></div><div class="qa-field"><label class="qa-label">On Wake Open</label><select class="select select-sm" data-on-change="d335"><option value="today" ${wr.wakeAction==='today'?'selected':''}>☀️ Today Desk</option><option value="radio" ${wr.wakeAction==='radio'?'selected':''}>📻 Live Radio</option><option value="alarms" ${wr.wakeAction==='alarms'?'selected':''}>⏰ Alarms View</option></select></div></div>`
+`<div class="row" style="gap:4px">${ALARM_DAY_ORDER.map(d=>`<button type="button" class="alarm-day-btn ${wr.wakeDays.includes(d)?'on':''}" style="min-width:28px;height:26px;font-size:10.5px" data-action="d336" data-a0="${d}">${ALARM_DAY_NAMES[d].slice(0,2)}</button>`).join('')}</div>`
+`<div style="font-size:11px;color:var(--text-muted)">Clears Do Not Disturb, ramps volume gently, lifts Warm Veil, and opens your chosen morning screen.</div></div>`
+`</div></section>`;
}
function renderScheduleCountdownAlarmsPanelHtml(){
const today=todayISO();
const evs=(state.events||[]).filter(e=>e&&!e.done&&(e.date>=today||e.alarm)).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
return `<section class="card" style="padding:13px 16px"><div class="between mb-10"><div><div style="font-size:13.6px;font-weight:850">⏳ Auto-Synced Schedule &amp; Matrix Alarms (${evs.filter(e=>e.alarm).length} Armed)</div><div style="font-size:11.4px;color:var(--text-soft)">Every armed Schedule &amp; Day Matrix plan appears here automatically — skip or set any countdown reminders (minutes, hours, days, months).</div></div><button type="button" class="btn btn-sm btn-primary" data-action="d337" data-a0="${esc(state.calendar.selectedISO||today)}">+ Schedule Event &amp; Alerts</button></div>`
+(evs.length?`<div class="stack" style="gap:8px">${evs.slice(0,10).map(ev=>{
const alerts=ev.alarm?ensureEventCountdownAlarms(ev):[];
const nxt=getNextEventCountdownAlert(ev);
const et=EVENT_TYPES.find(t=>t.id===ev.type)||EVENT_TYPES[0];
const _upMatch=isEventClosestAnchor(getClosestUpcomingAnchor(),ev);return `<div class="up-date-box sched-entry-pressable ${ev.date===today?'is-today':''} ${_upMatch?`v356-beacon-card ${_upMatch.cls}`:''}" ${_upMatch?`data-beacon-target-ms="${_upMatch.targetMs}"`:''} role="button" tabindex="0" data-action="d153" data-a0="${esc(ev.date)}" data-a1="${esc(ev.id)}" title="Tap anywhere to edit this schedule entry">${_upMatch?`<div style="margin-bottom:4px">${renderClosestBeaconBadgeHtml(_upMatch,false)}</div>`:''}<span class="up-day-abbr" role="button" tabindex="0" style="cursor:pointer" data-action="d820" data-a0="${esc(ev.date)}" title="Press day badge to add another entry or Working Memory Matrix">${esc(getDayAbbr(ev.date))}</span><div class="between" style="padding-right:42px"><div class="row" style="gap:7px"><b>${et.icon} ${esc(ev.title)}</b><span class="badge b-muted mono">${esc(fmtShortDate(ev.date))} · ${esc(ev.time||'09:00')}</span></div><div class="row" style="gap:4px"><button type="button" class="sched-edit-pill" data-action="d153" data-a0="${esc(ev.date)}" data-a1="${esc(ev.id)}">✎ Edit${alerts.length?` (${alerts.length})`:''}</button><button type="button" class="btn btn-sm btn-soft" style="min-height:25px;padding:1px 8px;font-size:11px" data-action="d821" data-a0="${esc(ev.date)}" title="Open Working Memory Matrix for this day">🧠 Matrix</button><button type="button" class="btn btn-icon btn-ghost" style="width:26px;height:26px;min-height:26px" data-action="d299" data-a0="${esc(ev.id)}" title="Toggle schedule alarms">${ev.alarm?'🔔':'🔕'}</button></div></div>`
+(ev.alarm?`<div class="row" style="gap:5px">${alerts.map((ca,idx)=>`<span class="badge b-accent mono" style="font-size:10.4px">#${idx+1} · ${esc(formatCountdownLead(ca))}</span>`).join('')}${nxt?`<span class="badge b-green" style="font-size:10.4px">Next: ${esc(formatAlarmCountdown(nxt.fireMs))}</span>`:''}</div>`:`<div style="font-size:11.2px;color:var(--text-muted)">Schedule alarms muted — tap 🔔 or Edit Alerts to arm 3+ countdowns.</div>`)+`</div>`;
}).join('')}</div>`:`<div style="padding:12px;text-align:center;font-size:12px;color:var(--text-muted);border:1.5px dashed var(--border-strong);border-radius:11px">No upcoming scheduled events yet — tap <b>+ Schedule Event &amp; Alerts</b> or long-press any date on the Calendar.</div>`)
+`</section>`;
}
function renderCalendarTab(){clampCalendarViewToPresent(state);const y=state.calendar.year,m0=state.calendar.month,cul=getActiveCulture(),monthName=new Date(y,m0,1).toLocaleString(cul.lang||'en-GB',{month:'long',year:'numeric'});const rawFirst=new Date(y,m0,1).getDay(),firstWd=cul.weekStart===0?rawFirst:((rawFirst+6)%7),dim=new Date(y,m0+1,0).getDate(),today=todayISO(),sel=clampIsoToPresentOrFuture(state.calendar.selectedISO,true),atMinMonth=isCalendarMonthAtPresentMin(y,m0);const allEntries=getSyncedCalendarEntries(),cells=[];for(let i=0;i<firstWd;i++)cells.push(`<div class="cal-cell other"></div>`);for(let d=1;d<=dim;d++){const iso=`${y}-${String(m0+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,isPastDay=iso<today,dow=new Date(y,m0,d).getDay(),isWknd=(cul.weekendDays||[6,0]).includes(dow),_holMap=getActiveCultureHolidays(),hol=isPastDay?'':_holMap[iso],evs=isPastDay?[]:allEntries.filter(e=>e.date===iso);const dayAbbr=getDayAbbr(iso);if(isPastDay){cells.push(`<div class="cal-cell cal-past" aria-disabled="true" title="Past date — archived or cleared"><div class="cal-cell-head"><span>${d}</span><span class="cal-day-abbr">${esc(dayAbbr)}</span></div></div>`);continue;}const _calDayMatch=isDateClosestAnchor(getClosestUpcomingAnchor(),iso);cells.push(`<div class="cal-cell ${isWknd?'weekend':''} ${iso===today?'today':''} ${iso===sel?'selected':''} ${_calDayMatch?`v356-beacon-date ${_calDayMatch.cls}`:''}" data-cal-iso="${iso}" role="button" tabindex="0" aria-label="Select ${dayAbbr} ${iso}${_calDayMatch?' — closest upcoming date':''} — hold to add entry" title="Tap to select · Long-press to open ${dayAbbr} ${iso} for entry" data-action="d338" data-a0="${esc(iso)}"><div class="cal-cell-head"><span>${d}${evs.some(x=>x.alarm)?' 🔔':''}</span><span class="cal-day-abbr">${esc(dayAbbr)}</span></div>${_calDayMatch?`<span class="v356-date-flag">● ${esc(_calDayMatch.tag==='CLOSEST NEXT'?'NEXT':_calDayMatch.tag)}</span>`:''}${hol?`<div class="cal-pill" style="background:var(--indigo-soft);color:var(--indigo)">${cul.flag} ${esc(hol)}</div>`:''} ${evs.slice(0,2).map(e=>{const et=EVENT_TYPES.find(t=>t.id===e.type)||EVENT_TYPES[0];const bg=e.type==='cashflow'?'var(--green-soft)':(e.type==='pardner'?'var(--warm-soft)':(e.type==='debt'?'var(--rose-soft)':'var(--accent-soft)'));const fg=e.type==='cashflow'?'var(--green)':(e.type==='pardner'?'var(--warm)':(e.type==='debt'?'var(--rose)':'var(--accent)'));return `<div class="cal-pill" style="background:${bg};color:${fg};">${et.icon} ${esc(e.title)}</div>`;}).join('')}${evs.length>2?`<div style="font-size:9.5px;font-weight:750;color:var(--text-muted);padding-left:3px">+${evs.length-2} more</div>`:''}</div>`);}
const selEvs=allEntries.filter(e=>e.date===sel),selHol=getActiveCultureHolidays()[sel],endISO=offsetISO(Number(state.calendar.horizon)||14);const upcoming=[...allEntries.filter(e=>e.date>=today&&e.date<=endISO),...Object.entries(getActiveCultureHolidays()).filter(([d])=>d>=today&&d<=endISO).map(([date,title])=>({id:'h_'+date,date,time:'All Day',type:'holiday',title}))].sort((a,b)=>a.date.localeCompare(b.date));const calSub=state.calendar.sub||'calendar';const armedAlarms=(state.alarms||[]).filter(a=>a.enabled);const nxtAl=getNextArmedAlarm();const notifPerm=('Notification'in window)?Notification.permission:'unsupported';const pushReady=notifPerm==='granted';const swReady=('serviceWorker'in navigator)&&window.isSecureContext;const wakeCapable=('wakeLock'in navigator);const relayReady=!!getRelayBaseUrl();const editAl=_editingAlarmId?(state.alarms||[]).find(x=>x.id===_editingAlarmId):null;const formTime=editAl?editAl.time:'';const formLabel=editAl?editAl.label:'';const formTone=editAl?editAl.tone:'sunrise';const formStation=editAl?(editAl.stationId||state.audio.activeStationId):state.audio.activeStationId;const formSnooze=editAl?(editAl.snoozeMins||5):5;const formVol=editAl?Number(editAl.volume??0.9):Number(_alarmFormVol??0.9);const formAmp=editAl?Number(editAl.ampBoost??120):Number(_alarmFormAmp??120);const formPush=editAl?!!editAl.pushWake:true;const formVib=editAl?!!editAl.vibrate:true;const formWake=editAl?!!editAl.keepAwake:true;const mAlVol=Number(state.alarmPrefs?.masterVol??0.95),mAlAmp=Number(state.alarmPrefs?.masterAmpPct??140);const allTonesList=getAllAlarmTones();if(calSub==='alarms'){const activeAlarmsList=(state.alarms||[]).filter(a=>a&&(!a.date||a.date>=today));return `<div class="stack" style="gap:12px">${renderPastDayPromptBannerHtml(false)}<section class="card" style="padding:13px 16px"><div class="al-amp-box ${mAlAmp>=250?'piercing':''}"><div class="between"><div><div style="font-size:13.2px;font-weight:850">🔊 Master Alarm Volume &amp; High-dB Amplification${gentleHelpBtn('alarm_amp')}</div><div style="font-size:11.4px;color:var(--text-soft)">Dedicated alarm bus bypasses low music volume — dial gentle sunrise waking or extra-loud high-dB broadcast boost up to 600% (+18 dB) for heavy sleepers.</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm ${mAlAmp<=120?'btn-soft':''}" data-action="d339">🌿 Gentle</button><button type="button" class="btn btn-sm ${mAlAmp>120&&mAlAmp<260?'btn-warm':''}" data-action="d340">☀️ Strong</button><button type="button" class="btn btn-sm ${mAlAmp>=260&&mAlAmp<480?'btn-rose':''}" data-action="d341">🚨 High-dB (450%)</button><button type="button" class="btn btn-sm ${mAlAmp>=480?'btn-rose':''}" data-action="d808">📢 MAX +18dB (600%)</button></div></div><div class="grid-2" style="gap:12px"><div><div class="between" style="font-size:11.5px;margin-bottom:3px"><span>Master Alarm Volume</span><b class="mono" id="masterAlVolLbl">${Math.round(mAlVol*100)}%</b></div><input type="range" min="0.2" max="1" step="0.05" value="${mAlVol}" data-on-input="d342"></div><div><div class="between" style="font-size:11.5px;margin-bottom:3px"><span>Alarm Amplification Boost</span><b class="mono" id="masterAlAmpLbl" style="color:${mAlAmp>=250?'var(--rose)':'var(--accent)'}">${mAlAmp}%</b></div><input type="range" min="50" max="600" step="10" value="${mAlAmp}" data-on-input="d343"></div></div><div id="masterAlAmpWarn" style="display:${mAlAmp>=220?'block':'none'};font-size:11px;color:var(--warm);font-weight:700">🎧 High-dB Amplification Active (<span id="masterAlAmpWarnPct">${mAlAmp}</span>%) — use device speakers rather than in-ear headphones for safe loud waking.</div></div></section>${renderV28DeviceClockSyncCardHtml(false)}${renderWakeRoutinesCardHtml()}${renderScheduleCountdownAlarmsPanelHtml()}<div class="split"><section class="card"><div class="card-head"><div><div class="card-title">⏰ Armed &amp; Saved Alarms (${(state.alarms||[]).length})</div><div class="card-sub">Adjust volume and amplification on every alarm independently — from whisper-soft chimes to piercing high-dB sirens.</div></div><div class="row" style="gap:5px"><label class="row" style="font-size:11.6px;cursor:pointer"><input type="checkbox" ${state.alarmPrefs.gradualVolume?'checked':''} data-on-change="d344"> Sunrise ramp</label><button type="button" class="btn btn-sm ${pushReady?'btn-soft':''}" data-action="d345">${pushReady?'🔔 Alerts On':'🔔 Alerts'}</button><button type="button" class="btn btn-sm btn-soft" data-action="d346">🔊 Test</button></div></div><div class="stack" style="gap:9px">${activeAlarmsList.length?activeAlarmsList.map(al=>{const toneMeta=allTonesList.find(t=>t.id===al.tone)||ALARM_TONES[0];const nxtMs=computeAlarmNextFireMs(al);const alV=Math.round(Number(al.volume??0.9)*100);const alA=Math.round(Number(al.ampBoost??120));const isHeavy=toneMeta.cat==='heavy';return `<div class="alarm-card ${al.enabled?'':'off'}" style="${isHeavy&&al.enabled?'border-left-color:var(--rose);':''}"><div class="between"><div class="row" style="gap:10px;align-items:baseline"><span class="alarm-time-big mono">${esc(al.time)}</span><div style="min-width:0"><div style="font-weight:800;font-size:14px">${esc(al.label)}</div><div style="font-size:11.5px;color:var(--text-muted)">${esc(formatAlarmRepeat(al.days))}${al.enabled?` · <b style="color:var(--accent)">${formatAlarmCountdown(nxtMs)}</b>`:' · Paused'}</div></div></div><button type="button" class="alarm-switch ${al.enabled?'on':''}" data-action="d347" data-a0="${esc(al.id)}" aria-label="Toggle alarm ${esc(al.time)}"></button></div><div class="al-vol-strip"><span>🔊 Vol <b class="mono" id="alVolLbl_${al.id}">${alV}%</b></span><input type="range" min="0.1" max="1" step="0.05" value="${Number(al.volume??0.9)}" data-on-input="d348" data-in0="${esc(al.id)}" aria-label="Volume for ${esc(al.label)}"><span>⚡ Amp <b class="mono" id="alAmpLbl_${al.id}">${alA}%</b></span><input type="range" min="50" max="600" step="10" value="${alA}" data-on-input="d349" data-in0="${esc(al.id)}" aria-label="Amplification for ${esc(al.label)}"></div><div class="between" style="padding-top:4px;border-top:1px solid var(--border)"><div class="row" style="gap:5px"><span class="badge ${isHeavy?'b-rose':'b-muted'}">${toneMeta.icon} ${esc(toneMeta.name)}</span>${al.pushWake?'<span class="badge b-accent">🔔 Alert</span>':''} ${al.keepAwake?'<span class="badge b-green">☀️ Keep Awake</span>':''}<span class="badge b-muted">😴 ${al.snoozeMins||5}m</span></div><div class="row" style="gap:4px"><button type="button" class="btn btn-sm btn-ghost" data-action="d1024" data-a0="${esc(al.id)}" title="Push this alarm to your device clock or calendar so it rings even when browser is closed">📲</button><button type="button" class="btn btn-sm btn-ghost" data-action="d350" data-a0="${esc(al.id)}" title="Test alarm at this volume &amp; amp">🔊</button><button type="button" class="btn btn-sm btn-ghost" data-action="d351" data-a0="${esc(al.id)}" title="Edit alarm">✎</button><button type="button" class="btn btn-sm btn-ghost" data-action="d352" data-a0="${esc(al.id)}" title="Delete alarm">✕</button></div></div></div>`;}).join(''):`<div style="padding:18px;text-align:center;color:var(--text-muted);border:1.5px dashed var(--border-strong);border-radius:12px">Your mornings are yours to shape — pick from 28 gentle, melodic, high-dB heavy-sleeper, or Wake-to-Radio alarms on the right.</div>`}</div></section><section class="card"><div class="card-head"><div><div class="card-title">${editAl?'✎ Edit Alarm':'+ New Alarm'}</div><div class="card-sub">${allTonesList.length} wake sounds — from light gentle sleepers to loud piercing high-dB alarms, with independent volume &amp; amplification.</div></div>${editAl?`<button type="button" class="btn btn-sm" data-action="d353">Cancel</button>`:''}</div><form class="stack" data-on-submit="d354"><div class="qa-form-grid qa-cols-3"><div class="qa-field"><label class="qa-label" for="alTimeInp">Alarm Time</label><input id="alTimeInp" class="input mono" type="time" value="${esc(formTime)}" required style="font-size:17px;font-weight:850"></div><div class="qa-field"><label class="qa-label" for="alDateInp">Date (Optional · Syncs All)</label><input id="alDateInp" class="input mono" type="date" min="${todayISO()}" value="${esc(clampIsoToPresentOrFuture(editAl?.date||'',false))}"></div><div class="qa-field"><label class="qa-label" for="alLabelInp">Alarm Label</label><input id="alLabelInp" class="input" value="${esc(formLabel)}" placeholder="Alarm label"></div></div><div class="qa-field"><div class="between"><span class="qa-label">Repeat Schedule</span><div class="row" style="gap:4px"><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 7px;font-size:11px" data-action="d355">Once</button><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 7px;font-size:11px" data-action="d356">Weekdays</button><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:1px 7px;font-size:11px" data-action="d357">Daily</button></div></div><div class="row" style="gap:5px;margin-top:2px">${ALARM_DAY_ORDER.map(d=>`<button type="button" class="alarm-day-btn ${_alarmFormDays.includes(d)?'on':''}" data-action="d358" data-a0="${d}">${ALARM_DAY_NAMES[d].slice(0,2)}</button>`).join('')}</div></div><div class="qa-field"><div class="between"><label class="qa-label" for="alToneSel">Wake Sound Library (${allTonesList.length})</label><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:0 5px;font-size:10.5px;color:var(--accent)" data-action="d359">+ Create Sound</button></div><div class="al-cat-bar">${[['all','All'],['gentle','🌿 Gentle (9)'],['balanced','☀️ Balanced (8)'],['heavy','🚨 Heavy / High-dB (10)'],['radio','📻 Radio']].map(([k,l])=>`<button type="button" class="btn btn-sm ${_alarmToneCatFilter===k?'btn-primary':''}" style="min-height:24px;padding:1px 8px;font-size:10.8px" data-action="d360" data-a0="${esc(k)}">${l}</button>`).join('')}</div><div class="row" style="gap:6px;flex-wrap:nowrap"><select id="alToneSel" class="select" style="flex:1;min-width:0" data-on-change="d361">${buildAlarmToneOptionsHtml(formTone,_alarmToneCatFilter)}</select><button type="button" class="btn btn-sm btn-soft" style="flex-shrink:0;min-height:38px" data-action="d362" title="Preview selected alarm sound">▶ Preview</button></div></div><div class="qa-form-grid qa-cols-3"><div class="qa-field"><div class="between"><label class="qa-label" for="alVolInp">Alarm Volume</label><b class="mono" style="font-size:11px" id="alFormVolLbl">${Math.round(formVol*100)}%</b></div><input id="alVolInp" type="range" min="0.1" max="1" step="0.05" value="${formVol}" data-on-input="d363"></div><div class="qa-field"><div class="between"><label class="qa-label" for="alAmpInp">Amplification</label><b class="mono" style="font-size:11px;color:var(--accent)" id="alFormAmpLbl">${formAmp}%</b></div><input id="alAmpInp" type="range" min="50" max="600" step="10" value="${formAmp}" data-on-input="d364"></div><div class="qa-field"><label class="qa-label" for="alSnoozeSel">Snooze</label><select id="alSnoozeSel" class="select">${[5,9,10,15].map(m=>`<option value="${m}" ${formSnooze===m?'selected':''}>${m} min</option>`).join('')}</select></div></div><div class="qa-field" id="alStationRow" style="display:${formTone==='radio'?'flex':'none'};"><label class="qa-label" for="alStationSel">Wake-to-Radio Station</label><select id="alStationSel" class="select">${getAllStations().slice(0,40).map(s=>`<option value="${esc(s.id)}" ${formStation===s.id?'selected':''}>${esc(s.name||s.station)}</option>`).join('')}</select></div><div class="row" style="gap:8px"><label class="qa-check-pill"><input type="checkbox" id="alPushChk" ${formPush?'checked':''}> 🔔 Send Notification</label><label class="qa-check-pill"><input type="checkbox" id="alWakeChk" ${formWake?'checked':''}> ☀️ Keep Screen On</label><label class="qa-check-pill"><input type="checkbox" id="alVibChk" ${formVib?'checked':''}> 📳 Vibrate</label></div><button type="submit" class="btn btn-primary">${editAl?'Save Changes':'⏰ Save Alarm'}</button></form></section></div></div>`;}
return `<div class="stack" style="gap:12px">${renderPastDayPromptBannerHtml(false)}<div class="split"><section class="card"><div class="card-head"><div><div class="card-title">📅 ${monthName}${gentleHelpBtn('cal_longpress')}</div><div class="card-sub">Present day &amp; future only · Tap a date or <b>long-press</b> to add entry &amp; alerts.</div></div><div class="row" style="gap:4px"><button type="button" class="btn btn-sm" data-action="d365" aria-label="Previous month" ${atMinMonth?'disabled style="opacity:.38;cursor:not-allowed"':''}>◀</button><button type="button" class="btn btn-sm btn-soft" data-action="d771" data-a0="month" title="Open calm full-screen Calendar &amp; Schedule planner">⛶ Full Screen</button><button type="button" class="btn btn-sm btn-soft" data-action="d366">Today</button><button type="button" class="btn btn-sm" data-action="d367" aria-label="Next month">▶</button><button type="button" class="btn btn-sm btn-ghost" data-action="d983" data-a0="history" title="View archived past plans &amp; past-day rules">🗂️ History (${(state.pastHistory||[]).length})</button><button type="button" class="btn btn-sm btn-soft" data-action="d368">⬇ Export</button><label class="btn btn-sm" style="cursor:pointer;margin:0">⬆ Import<input type="file" accept=".ics" style="display:none" data-on-change="d369"></label></div></div>${renderClosestImminentSpotlightHtml(false,true)}<div class="cal-grid" data-no-swipe="1" style="margin-top:8px">${(cul.weekStart===0?['Sun','Mon','Tue','Wed','Thu','Fri','Sat']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun']).map(w=>`<div class="cal-head">${w}</div>`).join('')}${cells.join('')}</div></section><div class="stack"><section class="card"><div class="card-head" style="margin-bottom:10px"><div><div class="card-title">${esc(fmtShortDate(sel,true))}</div><div class="card-sub">${selEvs.length} synced item${selEvs.length===1?'':'s'} · Auto-linked with Schedule &amp; Matrix</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-soft" data-action="d821" data-a0="${esc(sel)}" title="Zoom into 9⁹ Working Memory Matrix for this day">🧠 Matrix</button><button type="button" class="btn btn-sm btn-soft" data-action="d771" data-a0="day" data-a1="${esc(sel)}" title="Open full-screen view">⛶ Full</button><button type="button" class="btn btn-sm" data-action="d337" data-a0="${esc(sel)}" title="Full options (category, note, countdowns)">⚙</button></div></div><form class="qa-inline-bar mb-10" data-on-submit="d886" data-su0="${esc(sel)}"><input id="calInlineAddInp" class="input" autocomplete="off" placeholder="Add plan for ${esc(getDayAbbr(sel))} (auto-syncs all)..." aria-label="Add plan"><input id="calInlineAddTime" class="input mono" type="time" value="09:00" style="width:98px;flex:0 0 auto" aria-label="Time"><button type="submit" class="btn btn-primary btn-sm">+ Add</button></form>${selHol?`<div class="qa-list-row mb-10" style="border-color:var(--indigo)"><span class="qa-time-col" style="color:var(--indigo)">All Day</span><div style="font-weight:750">🇬🇧 ${esc(selHol)}</div><span class="badge b-indigo">Public Holiday</span></div>`:''}<div class="stack" style="gap:7px">${selEvs.length?selEvs.map(e=>{const et=EVENT_TYPES.find(t=>t.id===e.type)||EVENT_TYPES[0];const isU=e.source==='user';const cdCnt=isU&&e.alarm&&Array.isArray(e.countdownAlarms)?e.countdownAlarms.filter(isCountdownAlertActive).length:0;const _selMatch=isEventClosestAnchor(getClosestUpcomingAnchor(),e);return `<div class="qa-list-row ${e.done?'done':''} ${isU?'sched-entry-pressable':''} ${_selMatch?`v356-beacon-card ${_selMatch.cls}`:''}" ${_selMatch?`data-beacon-target-ms="${_selMatch.targetMs}"`:''} ${isU?`role="button" tabindex="0" data-action="d153" data-a0="${esc(sel)}" data-a1="${esc(e.id)}" title="Tap to edit"`:''}>${_selMatch?`<div style="flex:1 0 100%;display:flex;align-items:center;gap:6px;margin-bottom:2px">${renderClosestBeaconBadgeHtml(_selMatch,false)}</div>`:''}<div class="row" style="gap:7px;flex-wrap:nowrap">${isU?`<button type="button" class="check-box ${e.done?'on':''}" data-action="d298" data-a0="${esc(e.id)}" aria-label="Mark done">${e.done?'✓':''}</button>`:`<span class="badge ${et.color}">${et.icon}</span>`}<span class="qa-time-col" style="min-width:46px">${esc(e.time)}</span></div><div style="min-width:0"><div class="item-txt" style="font-weight:700;font-size:13.2px">${esc(e.title)}${cdCnt?` <span class="badge b-warm mono" style="font-size:9.6px">⏳${cdCnt}</span>`:''}</div></div>${isU?`<div class="row" style="gap:3px;flex-shrink:0">${!e.done?renderProximityCounterHtml({dateIso:e.date||sel,timeStr:e.time||'09:00',compact:true,action:'d153',a0:sel,a1:e.id}):''}<button type="button" class="btn btn-icon btn-ghost" data-action="d153" data-a0="${esc(sel)}" data-a1="${esc(e.id)}" title="Edit details">✎</button><button type="button" class="btn btn-icon btn-ghost" data-action="d299" data-a0="${esc(e.id)}" title="Toggle alarm">${e.alarm?'🔔':'🔕'}</button><button type="button" class="btn btn-icon btn-ghost" data-action="d300" data-a0="${esc(e.id)}" title="Delete">✕</button></div>`:`<div class="row" style="gap:4px;flex-shrink:0">${!e.done?renderProximityCounterHtml({dateIso:e.date||sel,timeStr:e.time||'09:00',compact:true}):''}<span class="badge ${et.color}">${et.label}</span></div>`}${renderRollingDetailFieldHtml(buildSchedEntryRollSummary(e),true)}</div>`;}).join(''):`<div style="padding:10px 2px;font-size:12.4px;color:var(--text-muted)">Clear day — type above to add a synced entry in 1 tap.</div>`}</div></section></div></div></div>`;}
function shiftCal(d){const now=new Date(getAuthoritativeNowMs()),minY=now.getFullYear(),minM=now.getMonth();let m=state.calendar.month+d,y=state.calendar.year;if(m<0){m=11;y--;}if(m>11){m=0;y++;}if(y<minY||(y===minY&&m<minM)){state.calendar.year=minY;state.calendar.month=minM;showToast('📅 Calendar starts from the present day — past plans are in History');saveState();renderWorkspace();return;}state.calendar.month=m;state.calendar.year=y;saveState();renderWorkspace();}
function jumpCalToday(){const n=new Date();state.calendar.year=n.getFullYear();state.calendar.month=n.getMonth();state.calendar.selectedISO=todayISO();saveState();renderWorkspace();}
function focusCashflowShieldInput(){
tactileTick('tap');
const go=()=>{
const el=document.getElementById('cfEmergencySavingsInp');
if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.focus();el.select&&el.select();}
};
if(state.activeTab!=='money'||state.moneySub!=='cashflow'){
navigateTo('money',{sub:'cashflow'});
setTimeout(go,80);
}else if(isLiteMode()){
liteOpenMoneyEntryModal('income');
}else{
go();
}
}
function renderCashflowAlertsStripHtml(isLite=false){
const intel=computeApexIntelligence();
const list=intel.cashflowActions||[];
if(!list.length)return'';
if(isLite){
const cls=list.length>=2?'lite-grid-2':'lite-stack';
return `<section class="${cls}" aria-label="Cashflow and Rate Alerts">`
+list.map(a=>`<button type="button" class="lite-tile-btn" ${_mdActAttrs(a.act)}><span class="lite-tile-icon">${a.icon}</span><span class="lite-tile-title">${esc(a.title)}</span><span class="lite-tile-sub">${esc(a.sub)}</span></button>`).join('')
+`</section>`;
}
return `<section class="apex-action-grid" aria-label="Cashflow and Rate Alerts">`
+list.map(a=>`<button type="button" class="apex-action-chip" ${_mdActAttrs(a.act)}><span style="min-width:0"><div style="font-weight:800">${a.icon} ${esc(a.title)}</div><div style="font-size:11px;color:var(--text-muted);font-weight:600">${esc(a.sub)}</div></span><span style="color:var(--accent);font-weight:850;flex-shrink:0">→</span></button>`).join('')
+`</section>`;
}
function renderMoneyTab(){const sub=(!state.moneySub||state.moneySub==='university')?'cashflow':state.moneySub,cf=computeCashflowMetrics(),pc=getActiveCircle(),disp=state.displayCurrency||'GBP',dispSym=WE_CURRENCIES[disp]?.symbol||'£';const orderedTickers=getOrderedRegulatedTickers(),activeAlerts=orderedTickers.filter(t=>t.triggered);const tabs=[['cashflow','💷 Cash Flow'],['tickers','📊 Live Rates'],['debt','⚡ Debt Planner'],['invest','📈 Investing'],['pie','🥧 Portfolio Pie'],['pardner','🤝 Pardner Circle']];let bodyHtml='';if(sub==='cashflow'){const ccyList=Object.keys(cf.ccyExposure);const shieldPct=Math.min(100,Math.round((state.cashflow.openingSavings/Math.max(1,cf.shieldTarget6m))*100));const horizonLbl=CASH_FREQS.find(f=>f.id===cf.horizon)?.label||'Monthly';bodyHtml=`<section class="health-hero"><div style="display:flex;justify-content:center">${svgHealthRing(cf.healthScore)}</div><div class="stack" style="gap:6px"><div class="row"><span class="badge b-accent">YOUR MONEY · ${disp}</span><span class="badge b-green" title="All balances, bank imports, and Pardner records stay 100% on your device">🛡️ 100% Private</span>${gentleHelpBtn('cashflow_health')}<span class="badge b-green">${cf.healthBand}</span><span class="badge b-muted mono">Safe/Day ${moneyHtml(cf.safeDaily,2)}</span></div><div style="font-size:18px;font-weight:850">Left Over (${horizonLbl}): <span style="color:${cf.netH>=0?'var(--accent)':'var(--rose)'}">${moneyHtml(cf.netH,2,true)}</span> · Time Saved: <span style="color:var(--green)">${cf.hrsReclaimedMo} hrs/mo</span></div><div style="font-size:12.4px;color:var(--text-soft)">Saved: <b>${cf.savingsRate}%</b> · Safety Cushion: <b class="mono">${cf.runwayMonths}m</b> (${shieldPct}% of 6m) · Freedom Goal: <b>${moneyHtml(cf.escape30x)}</b> · In 5 Years: <b style="color:var(--green)">${moneyHtml(cf.end5y)}</b></div><div class="row" style="gap:6px;margin-top:4px">${CASH_FREQS.map(f=>`<button type="button" class="btn btn-sm ${cf.horizon===f.id?'btn-primary':''}" style="min-height:26px;padding:2px 8px;font-size:11px" data-action="d371" data-a0="${esc(f.id)}">${f.label}</button>`).join('')}</div></div><div><div class="between" style="font-size:11px;font-weight:800;color:var(--text-muted);margin-bottom:4px"><span>12-MONTH OUTLOOK (${disp})</span><span class="mono">${money(state.cashflow.openingSavings)} → ${money(cf.end12m)}</span></div>${svgProjectionChart(cf.proj12)}</div></section><div class="grid-4"><div class="kpi"><span class="kpi-lbl">${horizonLbl} Money In</span><span class="kpi-val" style="color:var(--green)">${moneyHtml(cf.incH,2)}</span><span class="kpi-sub">One-off: ${moneyHtml(cf.oneOffInc)}</span></div><div class="kpi"><span class="kpi-lbl">${horizonLbl} Money Out</span><span class="kpi-val" style="color:var(--rose)">${moneyHtml(cf.expH,2)}</span><span class="kpi-sub">Core Bills: ${moneyHtml(cf.burnRate)}/mo</span></div><div class="kpi"><span class="kpi-lbl">Emergency Savings (${disp})${gentleHelpBtn('emergency_savings')}</span><div class="row mt-10" style="gap:6px;flex-wrap:nowrap"><input id="cfEmergencySavingsInp" type="number" class="input input-sm input-num" style="flex:1;min-width:0" value="${state.cashflow.openingSavings>0?Math.round(convertCurrency(state.cashflow.openingSavings,'GBP',disp)):''}" placeholder="0" data-on-change="d372" data-ch0="${esc(disp)}" aria-label="Liquid Shield"><span class="badge b-accent mono">${cf.runwayMonths}m</span></div></div><div class="kpi"><span class="kpi-lbl">Hourly Rate (${dispSym.trim()}/hr)${gentleHelpBtn('hourly_rate')}</span><div class="row mt-10" style="gap:6px;flex-wrap:nowrap"><input type="number" step="0.5" class="input input-sm input-num" style="flex:1;min-width:0" value="${state.cashflow.netHourlyWage>0?convertCurrency(state.cashflow.netHourlyWage,'GBP',disp).toFixed(2):''}" placeholder="0.00" data-on-change="d373" data-ch0="${esc(disp)}" aria-label="Net Hourly Wage"><span class="badge b-muted">${ccyList.join(' · ')}</span></div></div></div>${renderV19QuickSpendBarHtml(disp,dispSym)}${renderV22CashTrough90dHtml(disp,false)}${renderCashflowMentorHtml(cf)}<section class="card"><div class="between mb-10"><div><div class="card-title">📥 Import Bank Statement</div><div class="card-sub">Turn any bank statement into a clear budget — drop a CSV, OFX, or QIF file from banks worldwide with full preview.</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm" data-action="d374">📋 Paste Text</button><button type="button" class="btn btn-sm" data-action="d375">⬇ Export</button></div></div><div class="we-dropzone" data-on-dragover="d376" data-on-dragleave="d377" data-on-drop="d378"><div class="row" style="justify-content:center;gap:10px"><span style="font-size:12.5px"><b>Drop your bank statement here</b> or choose a file:</span><label class="btn btn-sm btn-primary" style="cursor:pointer;margin:0">⬆ Choose File<input type="file" accept=".csv,.tsv,.txt" style="display:none" data-on-change="d379"></label></div></div></section><section class="card" data-no-swipe="1"><div class="card-head"><div><div class="card-title">Cashflow Ledger</div><div class="card-sub">All entries in ${disp} · tap ✎ to edit any entry</div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm ${_cfColsOpen?'btn-soft':''}" data-action="d380">⊞ Fields (${(state.cashflow.customFields||[]).length})</button><button type="button" class="btn btn-sm ${state.cashflow.syncToCalendar?'btn-soft':''}" data-action="d381">📅 Calendar: ${state.cashflow.syncToCalendar?'ON':'OFF'}</button><button type="button" class="btn btn-sm btn-primary" data-action="d382">${_cfAddOpen?'✕ Close Form':'+ Add Entry'}</button></div></div>${_cfAddOpen?`<form class="stack mb-10" style="padding:13px 14px;border-radius:13px;background:var(--soft);border:1px solid var(--border)" data-on-submit="d383"><div class="qa-form-grid qa-cols-cf1"><div class="qa-field"><label class="qa-label" for="cfName">Entry Name</label><input id="cfName" class="input" placeholder="Entry name"></div><div class="qa-field"><label class="qa-label" for="cfAmt">Amount</label><input id="cfAmt" class="input input-num" type="number" step="0.01" placeholder="0.00"></div><div class="qa-field"><label class="qa-label" for="cfCcy">Currency</label><select id="cfCcy" class="select">${Object.values(WE_CURRENCIES).map(c=>`<option value="${c.code}" ${c.code===disp?'selected':''}>${c.code}</option>`).join('')}</select></div><div class="qa-field"><label class="qa-label" for="cfKind">Type</label><select id="cfKind" class="select"><option value="expense">Expense</option><option value="income">Income</option></select></div><div class="qa-field"><label class="qa-label" for="cfScope">Scope</label><select id="cfScope" class="select"><option value="household">🏠 Household</option><option value="personal">👤 Personal</option></select></div><div class="qa-field"><label class="qa-label" for="cfFreq">Frequency</label><select id="cfFreq" class="select">${CASH_FREQS.map(f=>`<option value="${f.id}" ${f.id==='monthly'?'selected':''}>${f.label}</option>`).join('')}</select></div><div class="qa-field"><label class="qa-label" for="cfDueDate">Due Date</label><input id="cfDueDate" class="input mono" type="date"></div></div><div class="qa-form-grid qa-cols-cf2">${(state.cashflow.customFields||[]).map((f,i)=>`<div class="qa-field"><label class="qa-label" for="cfCust_${i}">${esc(f)}</label><input id="cfCust_${i}" class="input" placeholder="${esc(f)}..."></div>`).join('')}</div><div class="qa-action-row"><div class="row" style="gap:8px"><label class="qa-check-pill"><input type="checkbox" id="cfEss" checked> Essential Bill</label><label class="qa-check-pill"><input type="checkbox" id="cfSyncCal" checked> Sync to Calendar</label></div><button type="submit" class="btn btn-primary">+ Save Entry</button></div></form>`:``}${_cfColsOpen?`<div class="between mb-10" style="padding:10px 12px;border-radius:11px;background:var(--bg);border:1px solid var(--border)"><div class="row" style="gap:6px"><span class="qa-label">Custom Fields:</span>${(state.cashflow.customFields||[]).map((f,i)=>`<span class="badge b-indigo">${esc(f)} <button type="button" style="border:none;background:transparent;color:inherit;padding:0 2px;font-weight:800" data-action="d384" data-a0="${i}" aria-label="Remove ${esc(f)}">×</button></span>`).join('')}</div><form class="row" style="gap:6px;flex-wrap:nowrap" data-on-submit="d385"><input id="newCustFieldInp" class="input input-sm" placeholder="New field name..." style="width:165px"><button type="submit" class="btn btn-sm btn-soft">+ Add Field</button></form></div>`:``}<div class="cf-toolbar"><div class="row" style="gap:4px">${[['all','All'],['income','Inflows'],['expense','Outflows'],['essential','Essential']].map(([k,l])=>`<button type="button" class="btn btn-sm ${_cfKindFilter===k?'btn-primary':''}" data-action="d386" data-a0="${esc(k)}">${l}</button>`).join('')}<span style="opacity:.25;padding:0 2px">|</span>${[['all','All Scopes'],['household','🏠 Household'],['personal','👤 Personal']].map(([k,l])=>`<button type="button" class="btn btn-sm ${state.cashflow.viewScope===k?'btn-soft':'btn-ghost'}" data-action="d387" data-a0="${esc(k)}">${l}</button>`).join('')}</div><div class="cf-search-wrap"><input id="cfSearchInp" class="input input-sm" style="flex:1;min-width:120px" value="${esc(_cfSearchQuery)}" placeholder="Filter by entry, account, or note..." data-on-input="d388"><select class="select select-sm" style="width:128px;flex-shrink:0" data-on-change="d389" aria-label="Sort entries"><option value="default" ${_cfSortBy==='default'?'selected':''}>Default Order</option><option value="due_asc" ${_cfSortBy==='due_asc'?'selected':''}>Due Soonest</option><option value="amount_desc" ${_cfSortBy==='amount_desc'?'selected':''}>Largest First</option><option value="name_asc" ${_cfSortBy==='name_asc'?'selected':''}>A – Z</option></select><button type="button" class="btn btn-sm btn-soft" data-action="d938" title="Import UK/International Bank Statement CSV, OFX, or QIF completely offline">📄 Import CSV/OFX</button><button type="button" class="btn btn-sm btn-indigo" data-action="d939" title="Auto-link recurring bills to Calendar countdown alarms and Priority Now">🔔 Sync Bills → Alarms</button></div></div>${(()=>{const visibleItems=getFilteredSortedCashItems(cf.items);return `<div class="cf-ledger" data-no-swipe="1">${visibleItems.length?visibleItems.map(it=>{const fo=CASH_FREQS.find(x=>x.id===it.freq)||CASH_FREQS[4],gbp=flowAmountGbp(it),fCcy=it.currency||'GBP';const hrs=state.cashflow.netHourlyWage>0?(gbp/state.cashflow.netHourlyWage).toFixed(1):'';const isInc=it.kind==='income';const scopeLbl=it.scope==='household'?'🏠 Household':'👤 Personal';return `<article class="cf-entry ${isInc?'income':'expense'}"><div class="cf-entry-top"><div class="cf-entry-id"><div class="cf-entry-title">${esc(it.name)}</div><div class="cf-entry-badges"><span class="badge ${isInc?'b-green':'b-rose'}">${fo.label}</span>${it.essential?'<span class="badge b-warm">Essential</span>':''}${fCcy!==disp?`<span class="badge b-indigo">${fCcy}</span>`:''}<span class="badge b-muted">${scopeLbl}</span></div></div><div class="cf-entry-right"><div class="cf-entry-money"><div class="cf-entry-amt ${isInc?'pos':'neg'}">${moneyHtml(isInc?gbp:-gbp,2,true)}</div>${fCcy!==disp?`<div class="cf-entry-native">${fmtNative(it.amount,fCcy)}</div>`:`<div class="cf-entry-native">${hrs?hrs+'h of work':'—'}</div>`}</div><div class="cf-entry-actions"><button type="button" class="cf-cal-chip ${it.syncCal?'on':''}" data-action="d390" data-a0="${esc(it.id)}" title="${it.syncCal?'Synced to Calendar — tap to unlink':'Not synced — tap to sync'}">${it.syncCal?'📅 Synced':'○ Off'}</button><button type="button" class="btn btn-icon btn-ghost" data-action="d391" data-a0="${esc(it.id)}" title="Edit entry">✎</button><button type="button" class="btn btn-icon btn-ghost" data-action="d392" data-a0="${esc(it.id)}" title="Remove entry">✕</button></div></div></div><div class="cf-entry-meta"><div class="cf-meta-cell"><span class="cf-meta-lbl">Due Date</span><span class="cf-meta-val mono">${esc(fmtShortDate(it.dueDate))}</span></div><div class="cf-meta-cell"><span class="cf-meta-lbl">Hours</span><span class="cf-meta-val mono">${hrs}h</span></div>${(state.cashflow.customFields||[]).map(f=>`<div class="cf-meta-cell"><span class="cf-meta-lbl">${esc(f)}</span><span class="cf-meta-val">${esc((it.custom&&it.custom[f])||'—')}</span></div>`).join('')}</div></article>`;}).join(''):`<div style="padding:18px;text-align:center;color:var(--text-muted);border:1.5px dashed var(--border-strong);border-radius:12px">No entries match this filter.</div>`}</div><div class="cf-summary-bar mt-10"><span>Showing <b>${visibleItems.length}</b> of ${cf.items.length} entries</span><span class="mono">Net ${horizonLbl}: <b>${moneyHtml(cf.netH,2,true)}</b></span></div>`;})()}</section>`;}else if(sub==='tickers'){bodyHtml=`<section class="health-hero" style="grid-template-columns:1fr auto"><div class="stack" style="gap:4px"><div style="font-size:20px;font-weight:850">Key Economic Indicators${gentleHelpBtn('econ_indicators')}</div><div style="font-size:12.5px;color:var(--text-soft)">Bank of England rates, inflation, savings protections, allowances, and currencies — updated automatically.</div></div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-primary" data-action="d393">↻ Refresh</button><button type="button" class="btn btn-sm btn-soft" data-action="d394">↺ Reset</button></div></section>${renderCashflowAlertsStripHtml(false)}<div class="grid-2">${orderedTickers.map(t=>`<div class="ticker-card ${t.triggered?'alerted':''} ${t.muted?'muted-tk':''}"><div class="between"><div class="row" style="gap:5px"><span class="badge ${getEpistemicFreshness(t).cls}">${esc(getEpistemicFreshness(t).label)}</span>${t.triggered?`<span class="badge b-warm">🔔 Alert</span>`:''}</div><div class="row" style="gap:3px"><button type="button" class="btn btn-icon btn-ghost" data-action="d395" data-a0="${esc(t.id)}" title="${t.pinned?'Unpin':'Pin to top'}">${t.pinned?'📌':'📍'}</button><button type="button" class="btn btn-icon btn-ghost" data-action="d396" data-a0="${esc(t.id)}" title="${t.muted?'Unmute':'Mute'}">${t.muted?'🔕':'🔔'}</button><button type="button" class="btn btn-icon btn-ghost" data-action="d397" data-a0="${esc(t.id)}" title="Remove">✕</button></div></div><div class="between"><div><div style="font-size:15.5px;font-weight:850">${esc(t.symbol)}</div><div style="font-size:11.5px;color:var(--text-muted)">${esc(t.outlet)}</div></div><div class="mono" style="font-size:21px;font-weight:850;color:${t.triggered?'var(--warm)':'var(--accent)'};">${esc(fmtTickerVal(t))}</div></div><div class="ticker-chain"><b>Impact:</b> ${esc(t.trickleChain)}</div><div class="between" style="font-size:11.5px;color:var(--text-muted)"><span>${esc(t.note||'')}</span><button type="button" class="source-chip" style="padding:2px 8px;font-size:11px" data-action="d398" data-a0="${esc(t.url)}" data-a1="${esc(t.outlet)}">🏛 Source ↗</button></div><div class="qa-form-grid qa-cols-tk" style="padding-top:8px;border-top:1px solid var(--border)"><div class="qa-field"><span class="qa-label">Value</span><input type="number" step="0.01" class="input input-sm input-num" value="${t.value}" data-on-change="d399" data-ch0="${esc(t.id)}"></div><div class="qa-field"><span class="qa-label">Alert</span><select class="select select-sm" data-on-change="d400" data-ch0="${esc(t.id)}"><option value="above" ${t.alertDir==='above'?'selected':''}>&gt;=</option><option value="below" ${t.alertDir==='below'?'selected':''}>&lt;=</option></select></div><div class="qa-field"><span class="qa-label">Target</span><input type="number" step="0.01" class="input input-sm input-num" value="${t.threshold}" data-on-change="d401" data-ch0="${esc(t.id)}"></div><div class="qa-field"><span class="qa-label">Priority</span><select class="select select-sm" data-on-change="d402" data-ch0="${esc(t.id)}"><option value="0" ${t.priority===0?'selected':''}>Normal</option><option value="1" ${t.priority===1?'selected':''}>Important</option><option value="2" ${t.priority===2?'selected':''}>High Priority</option></select></div></div></div>`).join('')}</div><section class="card"><div class="card-title mb-10">+ Add Indicator</div><form class="stack" data-on-submit="d403"><div class="qa-form-grid qa-cols-3"><div class="qa-field"><label class="qa-label" for="tkSym">Indicator Name</label><input id="tkSym" class="input" placeholder="e.g. UK 2Y Swap Rate"></div><div class="qa-field"><label class="qa-label" for="tkOut">Official Source</label><input id="tkOut" class="input" placeholder="e.g. Bank of England"></div><div class="qa-field"><label class="qa-label" for="tkUrl">Source Link</label><input id="tkUrl" class="input" placeholder="https://..."></div></div><div class="qa-form-grid qa-cols-4"><div class="qa-field"><label class="qa-label" for="tkVal">Current Value</label><input id="tkVal" class="input input-num" type="number" step="0.01" placeholder="0.00"></div><div class="qa-field"><label class="qa-label" for="tkUnit">Unit</label><input id="tkUnit" class="input" placeholder="% / £ / pts" value="%"></div><div class="qa-field"><label class="qa-label" for="tkTier">Category</label><select id="tkTier" class="select"><option value="1">Central Bank &amp; Inflation</option><option value="2" selected>Protections &amp; Allowances</option><option value="3">Rates &amp; Yields</option><option value="4">Markets &amp; Currencies</option></select></div><div class="qa-field"><label class="qa-label" for="tkDir">Alert Condition</label><div class="row" style="gap:6px;flex-wrap:nowrap"><select id="tkDir" class="select" style="width:82px;flex-shrink:0"><option value="above">&gt;=</option><option value="below">&lt;=</option></select><input id="tkThr" class="input input-num" type="number" step="0.01" placeholder="Target"></div></div></div><div class="qa-inline-bar"><input id="tkChain" class="input" placeholder="Household impact note..."><button type="submit" class="btn btn-primary">+ Add Indicator</button></div></form></section>`;}else if(sub==='debt'){const debts=state.wealth.debts||[],activeDebts=debts.filter(d=>Number(d.balance)>0);const totalDebt=activeDebts.reduce((s,d)=>s+(Number(d.balance)||0),0);const totalMin=activeDebts.reduce((s,d)=>s+(Number(d.minPay)||0),0);const totalBudget=totalMin+Math.max(0,Number(state.wealth.debtExtraMonthly)||0);const av=simulateDebt(activeDebts,state.wealth.debtExtraMonthly,'avalanche');const sn=simulateDebt(activeDebts,state.wealth.debtExtraMonthly,'snowball');const isSnow=state.wealth.debtStrategy==='snowball';const active=isSnow?sn:av;const orderedDebts=debts.slice().sort((a,b)=>isSnow?(a.balance-b.balance):(b.apr-a.apr));const topTarget=activeDebts.slice().sort((a,b)=>isSnow?(a.balance-b.balance):(b.apr-a.apr))[0];const altDiff=Math.round(Math.abs(sn.totalInterest-av.totalInterest)*100)/100;const extraDisp=Math.round(convertCurrency(state.wealth.debtExtraMonthly,'GBP',disp));bodyHtml=`<section class="db-controls"><div class="db-ctrl-group"><span class="db-ctrl-lbl">Payoff Method${gentleHelpBtn('debt_method')}</span><div class="row" style="gap:5px"><button type="button" class="btn btn-sm ${!isSnow?'btn-primary':''}" data-action="d404">Lowest Cost</button><button type="button" class="btn btn-sm ${isSnow?'btn-primary':''}" data-action="d405">Quick Wins</button></div></div><div class="db-ctrl-group"><span class="db-ctrl-lbl">Extra Monthly Payment (${disp})</span><div class="db-extra-row"><select id="dbStratSel" style="display:none" data-on-change="d406"><option value="avalanche" ${!isSnow?'selected':''}>avalanche</option><option value="snowball" ${isSnow?'selected':''}>snowball</option></select><input id="dbExtraInp" class="input input-sm input-num" style="width:96px" type="number" min="0" value="${extraDisp>0?extraDisp:''}" placeholder="0" data-on-change="d406" aria-label="Extra Monthly Payment"></div></div><div class="row" style="gap:6px;margin-left:auto"><button type="button" class="btn btn-sm btn-primary" data-action="d407">${_dbAddOpen?'✕ Close Form':'+ Add Account'}</button></div></section>${_dbAddOpen?`<section class="card"><div class="card-head"><div><div class="card-title">+ Add Account</div><div class="card-sub">See every balance shrink in ${disp} — compare Lowest Cost vs Quick Wins to claim your fastest debt-free date.</div></div></div><form class="stack" data-on-submit="d408"><div class="qa-form-grid qa-cols-2"><div class="qa-field"><label class="qa-label" for="dbName">Account Name</label><input id="dbName" class="input" placeholder="Debt name" required></div><div class="qa-field"><label class="qa-label" for="dbBal">Balance (${dispSym.trim()})</label><input id="dbBal" class="input input-num" type="number" step="0.01" placeholder="0.00" required></div></div><div class="qa-form-grid qa-cols-3"><div class="qa-field"><label class="qa-label" for="dbApr">Interest Rate %</label><input id="dbApr" class="input input-num" type="number" step="0.1" placeholder="0.0"></div><div class="qa-field"><label class="qa-label" for="dbMin">Minimum / Mo (${dispSym.trim()})</label><input id="dbMin" class="input input-num" type="number" step="0.01" placeholder="0.00"></div><div class="qa-field"><label class="qa-label" for="dbDay">Due Day (1–28)</label><input id="dbDay" class="input input-num" type="number" min="1" max="28" placeholder="1–28"></div></div><div class="qa-action-row"><span></span><button type="submit" class="btn btn-primary">Save Account</button></div></form></section>`:''}<div class="grid-3"><div class="kpi"><span class="kpi-lbl">Total Balance</span><span class="kpi-val" style="color:${totalDebt>0?'var(--rose)':'var(--green)'}">${moneyHtml(totalDebt)}</span><span class="kpi-sub">Monthly budget: ${moneyHtml(totalBudget)} (${money(totalMin)} min + ${money(state.wealth.debtExtraMonthly)} extra)</span></div><div class="kpi"><span class="kpi-lbl">Estimated Interest</span><span class="kpi-val" style="color:var(--accent)">${moneyHtml(active.totalInterest,2)}</span><span class="kpi-sub">${altDiff>0.5?(isSnow?`Lowest Cost saves ${money(altDiff,2)}`:`Saves ${money(altDiff,2)} vs Quick Wins`):'Same interest on both methods'}</span></div><div class="kpi"><span class="kpi-lbl">#1 Focus Account</span><span class="kpi-val" style="font-size:16px">${topTarget?esc(topTarget.name):'All Clear!'}</span><span class="kpi-sub">${topTarget?`${money(topTarget.minPay+state.wealth.debtExtraMonthly)}/mo · ${topTarget.apr}% rate`:'No active balances'}</span></div></div><section class="card" data-no-swipe="1"><div class="card-head"><div><div class="card-title">Payoff Order (${isSnow?'Quick Wins':'Lowest Cost'})</div><div class="card-sub">${topTarget?`Pay minimums on all accounts, then direct ${money(topTarget.minPay+state.wealth.debtExtraMonthly)}/mo to ${esc(topTarget.name)}.`:'All balances cleared — channel surplus into savings or investments.'}</div></div><span class="badge b-muted">${activeDebts.length} active account${activeDebts.length===1?'':'s'}</span></div><div class="db-list" data-no-swipe="1">${orderedDebts.length?orderedDebts.map((d,i)=>{const hit=active.order.find(x=>x.id===d.id);const isPaid=Number(d.balance)<=0;const isFocus=!isPaid&&topTarget&&topTarget.id===d.id;const sharePct=totalDebt>0?Math.max(4,Math.round((Number(d.balance)/totalDebt)*100)):0;const monthlyPay=isPaid?0:(isFocus?(d.minPay+state.wealth.debtExtraMonthly):d.minPay);return `<article class="db-card ${isFocus?'focus':''}" style="${isPaid?'opacity:.58;':''}"><div class="db-card-top"><div class="stack" style="gap:4px"><div class="row" style="gap:6px"><span class="badge ${isPaid?'b-green':(isFocus?'b-rose':'b-indigo')}">${isPaid?'✓ Cleared':(isFocus?'#1 Focus':'#'+(i+1))}</span><span class="db-card-title">${esc(d.name)}</span></div><div class="row" style="gap:5px"><span class="badge b-rose">${d.apr}% interest</span><span class="badge b-muted">Due day ${d.dueDay}</span>${!isPaid&&hit?`<span class="badge b-green">Est. ${esc(fmtPayoffMonth(hit.clearedMonth))}</span>`:''}</div></div><div class="row" style="gap:8px;align-items:center;justify-content:space-between"><div class="db-card-bal">${moneyHtml(d.balance,2)}</div><div class="row" style="gap:4px">${!isPaid?`<button type="button" class="btn btn-sm btn-soft" data-action="d409" data-a0="${esc(d.id)}">💳 Pay</button>`:''}<button type="button" class="btn btn-icon btn-ghost" data-action="d410" data-a0="${esc(d.id)}" title="Edit account">✎</button><button type="button" class="btn btn-icon btn-ghost" data-action="d411" data-a0="${esc(d.id)}" title="Remove account">✕</button></div></div></div>${!isPaid?`<div class="db-bar-track"><div class="db-bar-fill" style="width:${sharePct}%;"></div></div>`:''}<div class="db-card-meta"><div class="cf-meta-cell"><span class="cf-meta-lbl">Minimum / Mo</span><span class="cf-meta-val mono">${money(d.minPay,2)}</span></div><div class="cf-meta-cell"><span class="cf-meta-lbl">Planned / Mo</span><span class="cf-meta-val mono" style="color:${isFocus?'var(--rose)':'var(--text)'}">${money(monthlyPay,2)}</span></div><div class="cf-meta-cell"><span class="cf-meta-lbl">Share of Total</span><span class="cf-meta-val mono">${isPaid?'0%':sharePct+'%'}</span></div><div class="cf-meta-cell"><span class="cf-meta-lbl">Target Payoff</span><span class="cf-meta-val mono">${isPaid?'Paid off':(hit?esc(fmtPayoffMonth(hit.clearedMonth)):'—')}</span></div></div></article>`;}).join(''):`<div style="padding:18px;text-align:center;color:var(--text-muted);border:1.5px dashed var(--border-strong);border-radius:12px">Ready whenever you are — tap <b>+ Add Account</b> above to map balances and unlock your fastest debt-free timeline.</div>`}</div></section>`;}else if(sub==='invest'){const inv=state.wealth.invest,proj=projectCompounding(inv.currentPortfolio,inv.monthlyContrib,inv.nominalReturnPct,inv.inflationPct,inv.years);const passiveMoReal=Math.round((proj.endReal*0.0333)/12),escapePct=Math.min(100,Math.round((inv.currentPortfolio/Math.max(1,cf.escape30x))*100));const isaPct=Math.round((inv.isaUsed/20000)*100),sippPct=Math.round((inv.sippUsed/60000)*100),lisaPct=Math.round((inv.lisaUsed/4000)*100);const highDebt=(state.wealth.debts||[]).filter(d=>d.apr>=8).reduce((s,d)=>s+d.balance,0);bodyHtml=`<section class="health-hero" style="grid-template-columns:auto 1fr"><div>${svgHealthRing(escapePct,'GOAL')}</div><div class="stack" style="gap:6px"><div class="row"><span class="badge b-accent">SAVINGS &amp; GROWTH PLANNER (${disp})</span><span class="badge b-indigo">After Inflation: ${proj.realRatePct}%/yr</span></div><div style="font-size:21px;font-weight:850">Estimated Value in ${inv.years} Years (Today’s Money): <span style="color:var(--accent)">${moneyHtml(proj.endReal)}</span></div><div style="font-size:12.5px;color:var(--text-soft)">Est. Monthly Income: <b style="color:var(--green)">${moneyHtml(passiveMoReal)}/mo</b> (vs ${moneyHtml(cf.burnRate)}/mo Core Bills) · Target: <b>${moneyHtml(cf.escape30x)}</b></div></div></section><div class="we-callout ${highDebt>0?'warm':''}"><b>Suggested Next Step:</b> ${cf.runwayMonths<3?`1) Build your 3–6 month emergency savings first (currently ${cf.runwayMonths}m).`:(highDebt>0?`1) Emergency savings ready (${cf.runwayMonths}m). 2) Pay down ${money(highDebt)} in high-interest debt. 3) Use your £20k UK ISA allowance (${fmtNative(20000-inv.isaUsed,'GBP')} remaining).`:`Emergency savings (${cf.runwayMonths}m) and high-rate debt are in great shape! You still have ${fmtNative(20000-inv.isaUsed,'GBP')} of tax-free ISA allowance left this year.`)}</div><div class="grid-2"><section class="card"><div class="card-title mb-10">🛡️ UK Tax-Free Savings Allowances (2026/27)${gentleHelpBtn('tax_wrappers')}</div><div class="stack mb-10" style="gap:9px"><div><div class="between" style="font-size:12.5px"><b>${getActiveCultureWrappers().w1}</b><span class="mono">${fmtNative(inv.isaUsed,'GBP')} / £20,000 (${isaPct}%)</span></div><div class="track mt-10"><div class="fill" style="width:${isaPct}%;"></div></div></div><div><div class="between" style="font-size:12.5px"><b>${getActiveCultureWrappers().w2}</b><span class="mono">${fmtNative(inv.sippUsed,'GBP')} / £60,000 (${sippPct}%)</span></div><div class="track mt-10"><div class="fill" style="width:${sippPct}%;"></div></div></div><div><div class="between" style="font-size:12.5px"><b>${getActiveCultureWrappers().w3}</b><span class="mono">${fmtNative(inv.lisaUsed,'GBP')} / £4,000 (${lisaPct}%)</span></div><div class="track mt-10"><div class="fill" style="width:${lisaPct}%;background:var(--warm);"></div></div></div></div><div class="qa-form-grid qa-cols-4"><div class="qa-field"><label class="qa-label" for="invPort">Portfolio (${dispSym.trim()})</label><input id="invPort" class="input input-num" type="number" value="${inv.currentPortfolio>0?Math.round(convertCurrency(inv.currentPortfolio,'GBP',disp)):''}" placeholder="0" data-on-change="d412"></div><div class="qa-field"><label class="qa-label" for="invMon">Monthly (${dispSym.trim()})</label><input id="invMon" class="input input-num" type="number" value="${inv.monthlyContrib>0?Math.round(convertCurrency(inv.monthlyContrib,'GBP',disp)):''}" placeholder="0" data-on-change="d412"></div><div class="qa-field"><label class="qa-label" for="invYrs">Years</label><input id="invYrs" class="input input-num" type="number" min="0" max="45" value="${inv.years>0?inv.years:''}" placeholder="0" data-on-change="d412"></div><div class="qa-field"><label class="qa-label" for="invRet">Expected %</label><input id="invRet" class="input input-num" type="number" step="0.2" value="${inv.nominalReturnPct>0?inv.nominalReturnPct:''}" placeholder="0.0" data-on-change="d412"></div><div class="qa-field"><label class="qa-label" for="invInf">Inflation %</label><input id="invInf" class="input input-num" type="number" step="0.1" value="${inv.inflationPct>0?inv.inflationPct:''}" placeholder="0.0" data-on-change="d412"></div><div class="qa-field"><label class="qa-label" for="invIsa">ISA Used (£)</label><input id="invIsa" class="input input-num" type="number" value="${inv.isaUsed>0?inv.isaUsed:''}" placeholder="0" data-on-change="d412"></div><div class="qa-field"><label class="qa-label" for="invSipp">SIPP Used (£)</label><input id="invSipp" class="input input-num" type="number" value="${inv.sippUsed>0?inv.sippUsed:''}" placeholder="0" data-on-change="d412"></div><div class="qa-field"><label class="qa-label" for="invLisa">LISA Used (£)</label><input id="invLisa" class="input input-num" type="number" value="${inv.lisaUsed>0?inv.lisaUsed:''}" placeholder="0" data-on-change="d412"></div></div></section><section class="card"><div class="card-title">Projected Growth vs Today’s Money (${disp})${gentleHelpBtn('real_growth')}</div><div class="card-sub mb-10">Teal = Total Value · Indigo = Today’s Buying Power · Dashed = Total Paid In</div>${buildCompoundingSvg(proj.points)}<div class="grid-3 mt-10"><div class="kpi"><span class="kpi-lbl">Contributed</span><span class="kpi-val" style="font-size:16px">${moneyHtml(proj.totalContrib)}</span></div><div class="kpi"><span class="kpi-lbl">Real Growth</span><span class="kpi-val" style="font-size:16px;color:var(--indigo)">${moneyHtml(proj.endReal-proj.totalContrib)}</span></div><div class="kpi"><span class="kpi-lbl">Total Value</span><span class="kpi-val" style="font-size:16px;color:var(--accent)">${moneyHtml(proj.endNom)}</span></div></div></section></div>`;}else if(sub==='pie'){const pie=computePieAnalysis(state.wealth.pieSlices),inv=state.wealth.invest;const pieProj=projectCompounding(pie.totalVal,inv.monthlyContrib,pie.weightedReturn,inv.inflationPct,inv.years);const milestones=[5,10,20,30].map(y=>{const p=projectCompounding(pie.totalVal,inv.monthlyContrib,pie.weightedReturn,inv.inflationPct,y);return{y,nom:p.endNom,real:p.endReal,swrMo:Math.round((p.endReal*0.0333)/12)};});bodyHtml=`<div class="grid-2"><section class="card"><div class="card-head"><div><div class="card-title">🥧 Portfolio Pie Planner (${disp})${gentleHelpBtn('portfolio_pie')}</div><div class="card-sub">Blended Return: <b>${pie.weightedReturn}%/yr</b> · Total: <b>${moneyHtml(pie.totalVal)}</b></div></div><span class="badge ${Math.abs(pie.targetSum-100)<0.1?'b-green':'b-warm'}">Target Sum: ${pie.targetSum}%</span></div><div class="row mb-10" style="justify-content:space-around">${buildPieSvg(pie.rows)}<div class="stack" style="flex:1 1 160px;min-width:0;gap:5px">${pie.rows.map(r=>`<div class="between" style="font-size:12px"><span class="row" style="gap:5px"><span style="width:9px;height:9px;border-radius:3px;background:${r.color};display:inline-block;"></span><b>${esc(r.name)}</b></span><span class="mono">${r.normTarget}% <span style="color:var(--text-muted)">(Act ${r.actualPct}%)</span></span></div>`).join('')}</div></div><div class="qa-table-wrap mb-10"><table class="qa-table"><thead><tr><th>Asset Slice</th><th class="col-num">Target %</th><th class="col-num">Value (${dispSym.trim()})</th><th class="col-num">Return %</th><th class="col-center">Rebalance</th><th class="col-act"></th></tr></thead><tbody>${pie.rows.map(r=>`<tr><td><div class="cell-primary">${esc(r.name)}</div></td><td class="col-num"><input class="input input-sm input-num" style="width:68px" type="number" value="${r.targetPct}" data-on-change="d413" data-ch0="${esc(r.id)}"></td><td class="col-num"><input class="input input-sm input-num" style="width:94px" type="number" value="${Math.round(convertCurrency(r.currentVal,'GBP',disp))}" data-on-change="d414" data-ch0="${esc(r.id)}"></td><td class="col-num"><input class="input input-sm input-num" style="width:66px" type="number" step="0.2" value="${r.expectedReturn}" data-on-change="d415" data-ch0="${esc(r.id)}"></td><td class="col-center"><span class="badge ${r.deltaVal>=0?'b-green':'b-warm'}">${r.deltaVal>=0?'Buy ':'Trim '}${money(Math.abs(r.deltaVal))}</span></td><td class="col-act"><button type="button" class="btn btn-icon btn-ghost" data-action="d416" data-a0="${esc(r.id)}" aria-label="Delete portfolio slice">✕</button></td></tr>`).join('')}</tbody></table></div><form class="stack" data-on-submit="d417"><div class="qa-form-grid qa-cols-4"><div class="qa-field"><label class="qa-label" for="pieNewName">New Slice</label><input id="pieNewName" class="input" placeholder="Asset name"></div><div class="qa-field"><label class="qa-label" for="pieNewPct">Target %</label><input id="pieNewPct" class="input input-num" type="number" placeholder="0"></div><div class="qa-field"><label class="qa-label" for="pieNewVal">Value (${dispSym.trim()})</label><input id="pieNewVal" class="input input-num" type="number" placeholder="0"></div><div class="qa-field"><label class="qa-label" for="pieNewRet">Return %</label><input id="pieNewRet" class="input input-num" type="number" step="0.5" placeholder="0.0"></div></div><div class="qa-action-row"><span></span><button type="submit" class="btn btn-primary btn-sm">+ Add Slice</button></div></form></section><section class="card"><div class="card-title">📊 Long-Term Growth Forecast (5 / 10 / 20 / 30 Years · ${disp})</div><div class="card-sub mb-10">Based on ${pie.weightedReturn}%/yr average return, ${money(inv.monthlyContrib)}/mo added &amp; ${inv.inflationPct}% inflation.</div>${buildCompoundingSvg(pieProj.points)}<div class="qa-table-wrap mt-10"><table class="qa-table"><thead><tr><th>Timeline</th><th class="col-num">Est. Value</th><th class="col-num">Today’s Value</th><th class="col-num">Est. Monthly</th></tr></thead><tbody>${milestones.map(m=>`<tr><td><div class="cell-primary">Year ${m.y}</div></td><td class="col-num">${moneyHtml(m.nom)}</td><td class="col-num" style="font-weight:800;color:var(--indigo)">${moneyHtml(m.real)}</td><td class="col-num" style="font-weight:800;color:var(--green)">${moneyHtml(m.swrMo)}/mo</td></tr>`).join('')}</tbody></table></div></section></div>`;}else if(sub==='pardner'){const c=getActiveCircle(),a=state.pardner.ais;const pot=c?c.handAmount*c.members.length:0,coveredCnt=c?c.members.filter(m=>m.paidThisCycle||m.shielded).length:0;const pct=c?Math.round((coveredCnt/Math.max(1,c.members.length))*100):0,rec=c?(c.members.find(m=>m.drawOrder===c.currentCycle)||c.members[0]):null;const fva=c?evalPardnerFairValue(Math.round(c.handAmount*100),Math.max(4,c.members.length),c.mySlot||c.currentCycle,c.feePence??150,c.bufferMult||1):null;const ais=evalPardnerAffordability(a);bodyHtml=c?`<section class="health-hero" style="grid-template-columns:1fr auto"><div class="stack" style="gap:6px"><div class="row"><span class="badge b-accent">🤝 COMMUNITY PARDNER CIRCLE</span><span class="badge ${fva.pass?'b-green':'b-rose'}">${fva.pass?'Low Fee Checked':'High Fee Warning'} (${fva.pct}%)</span><span class="badge b-indigo">Cycle ${c.currentCycle}/${c.members.length}</span></div><div style="font-size:21px;font-weight:850">${esc(c.name)} — ${moneyHtml(pot)} Pot</div><div style="font-size:12.5px;color:var(--text-soft)">Banker: <b>${esc(c.banker)}</b> · Next Draw: <b class="mono">${esc(fmtShortDate(c.nextDrawDate))}</b> → <b>${rec?esc(rec.name):'—'}</b> · Safety Buffer: <b class="mono" style="color:var(--indigo)">${penceMoney(c.shieldVaultPence||0)}</b></div><div class="row mt-10" style="gap:6px"><select class="select" style="width:auto" data-on-change="d418">${state.pardner.circles.map(x=>`<option value="${x.id}" ${x.id===c.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select><button type="button" class="btn btn-sm btn-primary" data-action="d419">🧾 Statement Receipt</button><button type="button" class="btn btn-sm btn-soft" data-action="d134">💬 WhatsApp</button><button type="button" class="btn btn-sm" data-action="d135">📱 SMS</button><button type="button" class="btn btn-sm btn-soft" data-action="d963" title="Create a private 1-tap invite link for friends to join this Pardner circle">🤝 Invite Link</button><button type="button" class="btn btn-sm btn-soft" data-action="d420">💷 Sync Cal</button><button type="button" class="btn btn-sm" data-action="d421">+ Circle</button></div></div><div>${svgHealthRing(pct,'COVERED')}</div></section><div class="grid-2"><section class="card"><div class="card-head"><div><div class="card-title">Members &amp; Safety Buffer${gentleHelpBtn('pardner_circle')}</div><div class="card-sub">Run transparent, stress-free circles — tap ✓ to confirm paid hands or 🛡️ to protect the draw seamlessly from the group buffer.</div></div><button type="button" class="btn btn-sm btn-primary" data-action="d422">✓ Release Draw</button></div><div class="stack mb-10" style="gap:7px">${c.members.map(m=>`<div class="item-row" style="${m.drawOrder===c.currentCycle?'border-color:var(--accent);background:var(--accent-soft);':''}"><div class="row"><button type="button" class="check-box ${m.paidThisCycle?'on':''}" data-action="d423" data-a0="${esc(m.id)}">${m.paidThisCycle?'✓':''}</button><span class="badge b-muted mono">#${m.drawOrder}</span><b>${esc(m.name)}</b>${m.drawOrder===c.currentCycle?'<span class="badge b-warm">★ Drawing</span>':''}${m.receivedDraw?'<span class="badge b-green">Drawn</span>':''}</div><div class="row" style="gap:4px">${!m.paidThisCycle&&!m.shielded?`<button type="button" class="btn btn-sm btn-indigo" style="min-height:24px;padding:2px 7px;font-size:11px" data-action="d424" data-a0="${esc(m.id)}">🛡️ Shield</button>`:''}<span class="badge ${m.shielded?'b-indigo':(m.paidThisCycle?'b-green':'b-rose')}">${m.shielded?'Shielded':(m.paidThisCycle?'Paid':'Pending')}</span></div></div>`).join('')}</div><form class="qa-inline-bar" data-on-submit="d425"><input id="newPmName" class="input" placeholder="Add trusted member..."><button type="submit" class="btn btn-soft">+ Add Member</button></form></section><div class="stack"><section class="card"><div class="card-head"><div><div class="card-title">🛡️ Safe Affordability Check${gentleHelpBtn('pardner_ais')}</div><div class="card-sub">Protect your peace of mind before committing — verify comfortable margin and reserve coverage in seconds.</div></div><span class="badge ${ais.ok?'b-green':'b-rose'}">${esc(ais.decision)}</span></div><div class="grid-3 mb-10" style="gap:7px"><div class="kpi" style="padding:9px"><span class="kpi-lbl">Monthly Income</span><span class="kpi-val" style="font-size:15px">${penceMoney(ais.verified)}</span></div><div class="kpi" style="padding:9px"><span class="kpi-lbl">Disposable</span><span class="kpi-val" style="font-size:15px">${penceMoney(ais.disp)}</span></div><div class="kpi" style="padding:9px"><span class="kpi-lbl">Safe Cap</span><span class="kpi-val" style="font-size:15px;color:var(--green)">${penceMoney(ais.cap)}</span></div></div><div class="qa-form-grid qa-cols-4 mb-10"><div class="qa-field"><label class="qa-label" for="paM1">Month 1 Net (£)</label><input id="paM1" class="input input-sm input-num" type="number" value="${a.m1>0?(a.m1/100).toFixed(0):''}" placeholder="0"></div><div class="qa-field"><label class="qa-label" for="paM2">Month 2 Net (£)</label><input id="paM2" class="input input-sm input-num" type="number" value="${a.m2>0?(a.m2/100).toFixed(0):''}" placeholder="0"></div><div class="qa-field"><label class="qa-label" for="paM3">Month 3 Net (£)</label><input id="paM3" class="input input-sm input-num" type="number" value="${a.m3>0?(a.m3/100).toFixed(0):''}" placeholder="0"></div><div class="qa-field"><label class="qa-label" for="paHouse">Housing (£)</label><input id="paHouse" class="input input-sm input-num" type="number" value="${a.housing>0?(a.housing/100).toFixed(0):''}" placeholder="0"></div><div class="qa-field"><label class="qa-label" for="paNon">Core Living (£)</label><input id="paNon" class="input input-sm input-num" type="number" value="${a.nonHousing>0?(a.nonHousing/100).toFixed(0):''}" placeholder="0"></div><div class="qa-field"><label class="qa-label" for="paCash">Cleared Cash (£)</label><input id="paCash" class="input input-sm input-num" type="number" value="${a.clearedCash>0?(a.clearedCash/100).toFixed(0):''}" placeholder="0"></div><div class="qa-field"><label class="qa-label" for="paReq">Hand Stake (£)</label><input id="paReq" class="input input-sm input-num" type="number" value="${a.reqCommit>0?(a.reqCommit/100).toFixed(0):''}" placeholder="0"></div></div><div class="qa-action-row"><label class="qa-check-pill"><input type="checkbox" id="paDca" ${a.dca?'checked':''}> Managing overdue debts</label><button type="button" class="btn btn-sm btn-primary" data-action="d426">Run Check</button></div></section><section class="card"><div class="card-title mb-10">📜 Community Trust Ledger</div><div class="stack" style="gap:6px;max-height:190px;overflow-y:auto">${c.ledger.slice(0,12).map(l=>`<div class="item-row" style="font-size:12px"><span><b class="mono" style="color:var(--accent)">${esc(l.date)}</b> · ${esc(l.note)}</span></div>`).join('')}</div></section></div></div>`:`<section class="card" style="text-align:center;padding:24px 18px"><div class="card-title mb-10">🤝 Community ${esc(getActiveCulture().savingsTerm)} Circles${gentleHelpBtn('pardner_circle')}</div><div class="card-sub mb-10">No savings circles created yet. Start your own circle with custom hand amounts, schedules, and transparent member receipts.</div><button type="button" class="btn btn-primary" data-action="d421">+ Create First Circle</button></section>`;}
return `<div class="stack" style="gap:12px"><div class="syn-util-bar"><div class="row" style="gap:6px"><span style="font-size:12px;font-weight:800;color:var(--text-soft)">${(tabs.find(t=>t[0]===sub)||tabs[0])[1]}</span>${activeAlerts.length?`<button type="button" class="badge b-warm" style="border:none;cursor:pointer" data-action="d427">🔔 ${activeAlerts.length} Rate Alert${activeAlerts.length===1?'':'s'}</button>`:''}</div><div class="row" style="gap:5px"><select class="select" style="width:94px;min-height:29px;padding:2px 7px;font-size:11.8px" aria-label="Display Currency" data-on-change="d428">${Object.values(WE_CURRENCIES).map(c=>`<option value="${c.code}" ${c.code===disp?'selected':''}>${c.code} (${c.symbol.trim()})</option>`).join('')}</select><button type="button" class="btn btn-sm" data-action="d47" title="Privacy Blur (Alt+B)">${state.privacyBlur?'👁':'🙈'}</button><button type="button" class="btn btn-sm btn-soft" data-action="d429">🪄 Criteria Assistant</button></div></div>${bodyHtml}<div class="v91-legal-foot"><span>⚖️ <b>Educational &amp; Personal Planning Notice:</b> Calculations, projections, and community savings ledgers are for personal organisation only — not regulated financial, tax, or investment advice.${sub==='pardner'?` Community ${esc(getActiveCulture().savingsTerm)} circles are private trust arrangements and are <b>not</b> covered by statutory bank deposit insurance (${getActiveCultureWrappers().depositGuard}).`:''}</span><span class="badge b-muted">${getActiveCulture().flag} ${esc(getActiveCulture().name)}</span></div></div>`;}
function renderStudioTab(){const sub=state.studioSub||'notepad',selNode=state.mindMap.nodes.find(n=>n.id===state.mindMap.selectedId)||state.mindMap.nodes[0];const activeNote=getActiveNote(),nq=(state.noteSearch||'').trim().toLowerCase();const filteredNotes=(state.notes||[]).filter(n=>!nq||(n.title||'').toLowerCase().includes(nq)||(n.body||'').toLowerCase().includes(nq));const words=activeNote&&(activeNote.body||'').trim()?activeNote.body.trim().split(/\s+/).length:0;return `<section class="card">${sub==='sketch'?`<div class="sketch-clean-head"><div class="row" style="gap:6px"><span class="card-title">✏️ Draw</span>${gentleHelpBtn('studio_sketch')}</div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm ${_sketchToolsOpen?'btn-primary':'btn-soft'}" data-action="d1031" aria-expanded="${_sketchToolsOpen?'true':'false'}">${_sketchToolsOpen?'✕ Hide Tools':'🛠️ Tools'}</button><button type="button" class="btn btn-sm" data-action="d450" title="Undo">↶</button><button type="button" class="btn btn-sm" data-action="d451" title="Redo">↷</button><button type="button" class="btn btn-sm btn-rose" data-action="d452">Clear</button><button type="button" class="btn btn-sm btn-primary" data-action="d453">⬇ Save</button></div></div>`:`<div class="card-head"><div><div class="card-title">${sub==='notepad'?'📝 Notes':'🕸 Ideas Map'}${gentleHelpBtn(sub==='mindmap'?'studio_mindmap':'studio_notepad')}</div><div class="card-sub">${sub==='notepad'?'Capture clear thinking privately on-device — auto-saved and ready to promote straight to Today.':'Drag, branch, import, drop or paste (Ctrl+V) images, PDFs, docs, audio, video, notes &amp; links.'}</div></div></div>`}${sub==='notepad'?`<div class="notepad-layout"><div class="stack" style="gap:7px"><div class="row" style="gap:5px"><input class="input" style="flex:1;min-height:32px;padding:4px 9px;font-size:12.5px" placeholder="Search notes..." value="${esc(state.noteSearch||'')}" data-on-input="d430"><button type="button" class="btn btn-sm btn-primary" data-action="d431">+ New</button></div><div class="stack" style="gap:6px;max-height:380px;overflow-y:auto">${filteredNotes.map(n=>`<button type="button" id="noteBtn_${n.id}" class="note-list-item ${activeNote&&n.id===activeNote.id?'active':''}" data-action="d432" data-a0="${esc(n.id)}"><b style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(n.title||'Untitled Note')}</b><span style="font-size:11px;color:var(--text-muted)">${esc(n.updatedAt||todayISO())} · ${(n.body||'').length} chars</span></button>`).join('')}</div></div>${activeNote?`<div class="stack" style="gap:8px"><input id="noteTitleInp" class="input" style="font-size:16px;font-weight:800" value="${esc(activeNote.title||'')}" placeholder="Note title..." data-on-input="d433"><textarea class="textarea" style="min-height:300px;font-size:14px;line-height:1.6" placeholder="Think freely in total privacy — every word saves automatically on your device..." data-on-input="d434">${esc(activeNote.body||'')}</textarea><div class="between"><span class="mono" id="noteWordCount" style="font-size:11.5px;color:var(--text-muted)">${words} words · ${(activeNote.body||'').length} chars</span><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-indigo" data-action="d435">✨ → Daily Note</button><button type="button" class="btn btn-sm btn-soft" data-action="d436">🧠 → Working Memory</button><button type="button" class="btn btn-sm btn-soft" data-action="d437">📌 → Today</button><button type="button" class="btn btn-sm" data-action="d438">📋 Copy</button><button type="button" class="btn btn-sm" data-action="d439">⬇ Save File</button><button type="button" class="btn btn-sm btn-rose" data-action="d440">✕ Delete</button></div></div></div>`:`<div class="stack" style="align-items:center;justify-content:center;padding:36px 16px;text-align:center;border:1px dashed var(--border-strong);border-radius:12px"><div style="font-weight:800;font-size:14px">No notes yet</div><div style="font-size:12.4px;color:var(--text-muted)">Capture your first clear thought — stored privately on your device, auto-saved as you write, and linkable straight to Today.</div><button type="button" class="btn btn-primary btn-sm" data-action="d431">+ New Note</button></div>`}</div>`:sub==='mindmap'?renderMindMapWorkspaceHtml(false):`${_sketchToolsOpen?`<div class="sketch-toolbar"><div class="row" style="gap:4px">${[['pen','✏️ Pen'],['highlighter','🖍️ Marker'],['line','╱ Line'],['rect','▭ Box'],['circle','◯ Circle'],['text','🔤 Text'],['eraser','🧹 Eraser']].map(([k,l])=>`<button type="button" class="btn btn-sm ${sketchTool===k?'btn-primary':''}" data-action="d444" data-a0="${esc(k)}">${l}</button>`).join('')}</div><div class="row" style="gap:5px">${['#0d7a66','#111827','#2563eb','#d97706','#e11d48','#7c3aed','#059669','#0284c7'].map(c=>`<button type="button" style="width:24px;height:24px;border-radius:50%;background:${c};border:2.5px solid ${sketchTool!=='eraser'&&sketchColor===c?'var(--text)':'transparent'};" data-action="d445" data-a0="${esc(c)}" aria-label="Select ink colour ${c}"></button>`).join('')}<input type="color" value="${sketchColor}" style="width:28px;height:26px;border:none;background:transparent;cursor:pointer" data-on-change="d446" title="Custom Colour"></div></div><div class="sketch-toolbar" style="padding:7px 11px"><div class="row" style="gap:10px"><label class="row" style="font-size:11.5px;color:var(--text-muted)">Size <input type="range" min="1" max="28" value="${sketchSize}" style="width:82px" data-on-input="d447"></label><label class="row" style="font-size:11.5px;color:var(--text-muted)">Opacity <input type="range" min="0.15" max="1" step="0.05" value="${sketchAlpha}" style="width:78px" data-on-input="d448"></label><select class="select" style="width:110px;min-height:28px;padding:2px 7px;font-size:11.8px" data-on-change="d449" title="Paper Style">${[['blank','Blank Paper'],['dotted','Dot Grid'],['ruled','Ruled Lines'],['grid','Square Grid']].map(([k,l])=>`<option value="${k}" ${(state.sketchBg||'blank')===k?'selected':''}>${l}</option>`).join('')}</select></div></div>`:''}<div class="sketch-stage-wrap"><canvas id="sketchCanvas" class="sketch-canvas is-clean"></canvas></div>`}</section>`;}
const COMP_EXTRA_LEVELS=[{id:'lv_neon_core',name:'Neon Core Surge',game:'2048',target:1024,mult:1.5,movesLimit:38},{id:'lv_grid_pulse',name:'Overdrive Grid',game:'lights',target:1,mult:1.4,movesLimit:14},{id:'lv_echo_rush',name:'Hyper Echo Chain',game:'memory',target:6,mult:1.6,movesLimit:24},{id:'lv_quad_lock',name:'Chrono Quad Lock',game:'sudoku',target:1,mult:1.5,movesLimit:20},{id:'lv_turbo_rally',name:'Turbo Arcade Rally',game:'pong',target:7,mult:1.45,movesLimit:90},{id:'lv_comet_overdrive',name:'Comet Overdrive Sector 5',game:'comet',target:4500,mult:1.75,movesLimit:180}];
function getCompState(){
if(!state.gamesComp||typeof state.gamesComp!=='object'){
state.gamesComp={mode:'normal',geoZone:'local',tier:1,xp:0,streak:0,bestStreak:0,activeTourneyId:'',activeLevelId:'',tournaments:[],customLevels:[],peerScores:[],highScores:{'2048':0,lights:0,memory:0,sudoku:0,pong:0,comet:0},runScores:{'2048':0,lights:0,memory:0,sudoku:0,pong:0,comet:0},runMoves:{'2048':0,lights:0,memory:0,sudoku:0,pong:0,comet:0},lastReward:''};
}
if(!MD_GEO_ZONES.some(z=>z.id===state.gamesComp.geoZone))state.gamesComp.geoZone='local';
if(!state.gamesComp.highScores)state.gamesComp.highScores={'2048':0,lights:0,memory:0,sudoku:0,pong:0,comet:0};
if(!state.gamesComp.runScores)state.gamesComp.runScores={'2048':0,lights:0,memory:0,sudoku:0,pong:0,comet:0};
if(!state.gamesComp.runMoves)state.gamesComp.runMoves={'2048':0,lights:0,memory:0,sudoku:0,pong:0,comet:0};
if(typeof state.gamesComp.highScores.comet!=='number')state.gamesComp.highScores.comet=0;
if(typeof state.gamesComp.runScores.comet!=='number')state.gamesComp.runScores.comet=0;
if(typeof state.gamesComp.runMoves.comet!=='number')state.gamesComp.runMoves.comet=0;
if(!Array.isArray(state.gamesComp.tournaments))state.gamesComp.tournaments=[];
if(!Array.isArray(state.gamesComp.customLevels))state.gamesComp.customLevels=[];
if(!Array.isArray(state.gamesComp.peerScores))state.gamesComp.peerScores=[];
return state.gamesComp;
}
function setCompGeoZone(zoneId){
const gc=getCompState(),z=getGeoZoneMeta(zoneId);
gc.geoZone=z.id;
tactileTick('tap');saveState();renderWorkspace();
showToast(`${z.icon} Competitive Zone: ${z.label} — ${z.desc}`);
}
function pushCompMesh(entry){
try{
let prev=[];try{const r=JSON.parse(localStorage.getItem(MD_COMP_MESH_KEY)||'[]');if(Array.isArray(r))prev=r;}catch(e){}
const merged=_mdMergeByIdCrdt(prev,entry?[entry]:[]).sort((a,b)=>(b.score||0)-(a.score||0)).slice(0,80);
localStorage.setItem(MD_COMP_MESH_KEY,JSON.stringify(merged));
if(entry&&syncChannel)syncChannel.postMessage({type:'comp_score',sender:_mdTabInstanceId,entry,ts:Date.now()});
}catch(e){}
}
function handleIncomingCompBroadcast(entry){
if(!entry||!entry.id)return;
const gc=getCompState();
const clean={id:scrubUserText(entry.id),name:scrubUserText(entry.name||'Player').slice(0,48),game:scrubUserText(entry.game||'2048'),score:Math.max(0,Math.round(Number(entry.score)||0)),tier:Math.max(1,Math.min(5,Number(entry.tier)||1)),geoZone:MD_GEO_ZONES.some(z=>z.id===entry.geoZone)?entry.geoZone:'local',playerLang:scrubUserText(entry.playerLang||'en-GB').slice(0,12),playerRegion:scrubUserText(entry.playerRegion||'').slice(0,48),ts:Number(entry.ts)||Date.now()};
gc.peerScores=_mdMergeByIdCrdt(gc.peerScores,[clean]).sort((a,b)=>(b.score||0)-(a.score||0)).slice(0,80);
saveState(false);
if(state.activeTab==='games')renderWorkspace();
}
function exportCompArenaPacket(){
const gc=getCompState(),g=state.gamesSub||'2048',zone=gc.geoZone||'local';
const myName=scrubUserText(state.userName||'Player')||'Player';
const myScores=Object.entries(gc.highScores||{}).filter(([,s])=>s>0).map(([game,score])=>({id:`cs_${_SOV_ANCHOR.shortHash}_${game}`,name:myName,game,score,tier:gc.tier||1,geoZone:zone,playerLang:getActiveLangCode(),playerRegion:inferUserGeoTag(zone),ts:Date.now()}));
const pkt={mdComp:1,v:'10.2.1',ts:Date.now(),geoZone:zone,lang:getActiveLangCode(),scores:myScores,tournaments:gc.tournaments.slice(0,12)};
_mdCopySafe('MD-COMP://'+_mdUtf8ToB64(JSON.stringify(pkt)),'🏆 Copied MD-COMP:// Arena packet!');
}
function openCompSyncModal(){
openModal(`<div class="between mb-10"><div class="card-title">🔄 Sync Competitive Arena</div><button type="button" class="btn btn-sm" data-action="d39" aria-label="Close">✕</button></div><div class="stack" style="gap:10px"><div style="font-size:12px;color:var(--text-soft)">Share scores &amp; tournaments across any language or location with zero barrier. Your personal settings remain cryptographically air-gapped.</div><button type="button" class="btn btn-soft" data-action="d454">📤 Copy My MD-COMP:// Scorecard</button><textarea id="mdCompInCode" class="textarea mono" style="min-height:70px;font-size:11px" placeholder="Paste peer MD-COMP://... code to merge..."></textarea><button type="button" class="btn btn-primary" data-action="d455">🏆 Merge Arena Packet</button></div>`);
}
function ingestCompArenaPacket(raw){
const s=String(raw||'').trim();if(!s)return;
try{
const txt=s.startsWith('MD-COMP://')?_mdB64ToUtf8(s.slice(10)):s;
const pkt=deepSanitizeObject(JSON.parse(txt));
if(!pkt||(!Array.isArray(pkt.scores)&&!Array.isArray(pkt.tournaments))){showToast('Invalid MD-COMP:// code');return;}
const gc=getCompState();
let added=0;
if(Array.isArray(pkt.scores)){
const cleanSc=pkt.scores.filter(x=>x&&x.id&&Number(x.score)>0).map(x=>({id:scrubUserText(x.id),name:scrubUserText(x.name||'Challenger').slice(0,48),game:scrubUserText(x.game||'2048'),score:Math.round(Number(x.score)||0),tier:Math.max(1,Math.min(5,Number(x.tier)||1)),geoZone:MD_GEO_ZONES.some(z=>z.id===x.geoZone)?x.geoZone:'local',playerLang:scrubUserText(x.playerLang||'en-GB').slice(0,12),playerRegion:scrubUserText(x.playerRegion||'').slice(0,48),ts:Number(x.ts)||Date.now()}));
gc.peerScores=_mdMergeByIdCrdt(gc.peerScores,cleanSc).sort((a,b)=>(b.score||0)-(a.score||0)).slice(0,80);
added+=cleanSc.length;
}
if(Array.isArray(pkt.tournaments)){
const cleanTr=pkt.tournaments.filter(t=>t&&t.id&&t.name).map(t=>({id:scrubUserText(t.id),name:scrubUserText(t.name).slice(0,56),game:scrubUserText(t.game||'2048'),target:Math.max(1,Math.round(Number(t.target)||300)),prizeXp:Math.max(50,Math.round(Number(t.prizeXp)||200)),geoZone:MD_GEO_ZONES.some(z=>z.id===t.geoZone)?t.geoZone:'local',joined:false,completed:false}));
gc.tournaments=_mdMergeByIdCrdt(gc.tournaments,cleanTr).slice(0,30);
}
saveState();closeModal();renderWorkspace();
showToast(`🏆 Merged ${added} competitive score(s) across zones`);
}catch(e){showToast('Could not decode MD-COMP:// packet');}
}
function isCompetitiveMode(){return getCompState().mode==='competitive';}
function getActiveCompLevel(gameKey){
const gc=getCompState();
const all=[...COMP_EXTRA_LEVELS,...gc.customLevels];
return all.find(l=>l.id===gc.activeLevelId&&l.game===gameKey)||null;
}
function setGamesMode(mode){
const gc=getCompState();
gc.mode=mode==='competitive'?'competitive':'normal';
tactileTick(gc.mode==='competitive'?'focus':'tap');
saveState();renderAll();
showToast(gc.mode==='competitive'?'🏆 Competitive Arena ON — tiers, rivals, streaks & tournaments active':'🎮 Normal Mode — classic unhurried play');
}
function setCompTier(t){
const gc=getCompState();
gc.tier=Math.max(1,Math.min(5,Number(t)||1));
tactileTick('tap');
if(state.gamesSub==='lights')resetLights();
saveState();renderWorkspace();
}
function selectCompLevel(lvlId){
const gc=getCompState();
const all=[...COMP_EXTRA_LEVELS,...gc.customLevels];
const lvl=all.find(x=>x.id===lvlId);
if(!lvl){gc.activeLevelId='';saveState();renderWorkspace();return;}
gc.activeLevelId=(gc.activeLevelId===lvl.id)?'':lvl.id;
if(gc.activeLevelId){
state.gamesPane='puzzles';state.gamesSub=lvl.game;
gc.runScores[lvl.game]=0;
gc.runMoves[lvl.game]=0;
showToast(`⚡ Challenge Active: ${lvl.name} (${lvl.mult}x)`);
}
tactileTick('focus');
saveState();renderAll();
}
function awardCompetitivePoints(gameKey,basePts,label='Combo Hit'){
const gc=getCompState();
if(gc.mode!=='competitive')return 0;
const tierMult=1+((gc.tier||1)-1)*0.25;
const streakMult=1+Math.min(1.5,(gc.streak||0)*0.12);
const actLvl=getActiveCompLevel(gameKey);
const lvlMult=actLvl?(Number(actLvl.mult)||1.25):1;
const pts=Math.max(10,Math.round((Number(basePts)||20)*tierMult*streakMult*lvlMult));
gc.runScores[gameKey]=(gc.runScores[gameKey]||0)+pts;
gc.runMoves[gameKey]=(gc.runMoves[gameKey]||0)+1;
gc.xp=(gc.xp||0)+Math.max(5,Math.round(pts*0.35));
gc.streak=(gc.streak||0)+1;
gc.bestStreak=Math.max(gc.bestStreak||0,gc.streak);
if(gc.runScores[gameKey]>(gc.highScores[gameKey]||0)){
gc.highScores[gameKey]=gc.runScores[gameKey];
gc.lastReward=`★ NEW HIGH SCORE (${gc.highScores[gameKey]}) · Streak x${gc.streak}`;
tactileTick('milestone');
playChime();
}else{
gc.lastReward=`+${pts} PTS · ${label} (Streak x${gc.streak})`;
}
checkTournamentProgress(gameKey,gc.runScores[gameKey]);
saveState(false);
return pts;
}
function breakCompetitiveStreak(gameKey,reason='Streak Reset'){
const gc=getCompState();
if(gc.mode!=='competitive')return;
gc.streak=0;
gc.lastReward=reason;
saveState(false);
}
function checkTournamentProgress(gameKey,scoreVal){
const gc=getCompState();
for(const tr of gc.tournaments){
if(tr.joined&&!tr.completed&&tr.game===gameKey&&scoreVal>=(Number(tr.target)||300)){
tr.completed=true;
gc.xp=(gc.xp||0)+(Number(tr.prizeXp)||200);
gc.lastReward=`🏆 Tournament Won: ${tr.name} (+${tr.prizeXp||200} XP)`;
playChime();
tactileTick('milestone');
showToast(`🏆 Won "${tr.name}"! +${tr.prizeXp||200} XP`);
}
}
}
function joinOrCreateTournament(){
const gc=getCompState();
const name=scrubUserText(document.getElementById('trNameInp')?.value||'').trim();
const game=document.getElementById('trGameSel')?.value||'2048';
const rawTarget=Number(document.getElementById('trTargetInp')?.value||0);
if(!name||rawTarget<1){showToast('Enter a tournament name and target score');return;}
const target=Math.round(rawTarget);
const id='tr_'+uid();
gc.tournaments.unshift({id,name,game,target,prizeXp:250,geoZone:gc.geoZone||'local',createdLang:getActiveLangCode(),joined:true,completed:false});
gc.activeTourneyId=id;
state.gamesPane='puzzles';state.gamesSub=game;
tactileTick('done');
saveState();renderAll();
showToast(`🏆 Created & joined "${name}"`);
}
function toggleJoinTournament(id){
const gc=getCompState();
const tr=gc.tournaments.find(x=>x.id===id);
if(!tr)return;
tr.joined=!tr.joined;
gc.activeTourneyId=tr.id;
tactileTick('tap');
saveState();renderWorkspace();
}
function addCustomCompetitiveLevel(){
const gc=getCompState();
const name=scrubUserText(document.getElementById('clNameInp')?.value||'').trim();
const game=document.getElementById('clGameSel')?.value||'2048';
const rawMult=Number(document.getElementById('clMultInp')?.value||0);
if(!name||rawMult<1){showToast('Enter a level name and multiplier (1.0–3.0)');return;}
const mult=Math.max(1.0,Math.min(3.0,rawMult));
const lvl={id:'cl_'+uid(),name,game,mult,movesLimit:25};
gc.customLevels.unshift(lvl);
gc.activeLevelId=lvl.id;
gc.tier=Math.min(5,(gc.tier||1)+1);
state.gamesPane='puzzles';state.gamesSub=game;
tactileTick('done');
saveState();renderAll();
showToast(`⚡ Added custom level "${name}" (${mult}x)`);
}
function renderCompetitiveArenaHtml(activeGame){
const gc=getCompState();
if(gc.mode!=='competitive'){
return `<div class="gm-mode-banner"><div class="row" style="gap:8px"><span class="badge b-accent">Normal Mode</span><span style="font-size:12.2px;color:var(--text-soft)">Classic puzzle &amp; arcade play. Switch to <b>Competitive</b> for ascending tiers, zero-barrier zones, tournaments &amp; score streaks.</span></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-primary" data-action="d456">Normal</button><button type="button" class="btn btn-sm btn-warm" data-action="d457">🏆 Competitive</button></div></div>`;
}
const tier=gc.tier||1,curScore=gc.runScores[activeGame]||0,highScore=gc.highScores[activeGame]||0;
const activeGeoZone=gc.geoZone||'local',activeGeoTier=getGeoZoneTier(activeGeoZone),zmCur=getGeoZoneMeta(activeGeoZone);
const rankTitle=['Bronze I','Silver II','Gold III','Platinum IV','Grandmaster V'][tier-1]||'Bronze I';
const allLevels=[...COMP_EXTRA_LEVELS,...gc.customLevels];
const gameLevels=allLevels.filter(l=>l.game===activeGame);
const playerLbl=state.userName?('You ('+state.userName+')'):'You';
const peerCounts={};
(gc.peerScores||[]).filter(ps=>ps.game===activeGame).forEach(ps=>{const z=ps.geoZone||'local';peerCounts[z]=(peerCounts[z]||0)+1;});
const peersInZone=(gc.peerScores||[]).filter(ps=>ps.game===activeGame&&getGeoZoneTier(ps.geoZone||'local')<=activeGeoTier).map(ps=>{
const pzm=getGeoZoneMeta(ps.geoZone||'local');
return {name:ps.name,score:ps.score,tag:`${pzm.icon} ${pzm.label} · Lv.${ps.tier||1}`,you:false,foreign:!!(ps.playerLang&&ps.playerLang!==getActiveLangCode()),region:ps.playerRegion||''};
});
const ownRows=(curScore>0||highScore>0)?[{name:playerLbl+' · Current Run',score:curScore,tag:`${zmCur.icon} Lv.${tier}`,you:true},{name:playerLbl+' · Personal Best',score:highScore,tag:rankTitle,you:true}]:[];
const board=[...ownRows,...peersInZone].sort((a,b)=>b.score-a.score);
const zoneTourneys=(gc.tournaments||[]).filter(tr=>getGeoZoneTier(tr.geoZone||'local')<=activeGeoTier);
return `<div class="stack" style="gap:9px;margin-bottom:12px"><div class="gm-mode-banner" style="margin-bottom:0"><div class="row" style="gap:7px"><span class="badge b-rose">🏆 Competitive</span><span class="badge b-indigo mono">Tier ${tier}/5 · ${rankTitle}</span><span class="badge b-accent">${zmCur.icon} ${zmCur.label}</span>${gc.lastReward?`<span class="badge b-warm mono">${esc(gc.lastReward)}</span>`:''}</div><div class="row" style="gap:4px">${[1,2,3,4,5].map(t=>`<button type="button" class="btn btn-sm ${tier===t?'btn-primary':''}" style="min-height:26px;padding:1px 7px;font-size:11px" data-action="d458" data-a0="${t}">Lv.${t}</button>`).join('')}<button type="button" class="btn btn-sm btn-soft" data-action="d459">🔄 Arena Sync</button><button type="button" class="btn btn-sm" data-action="d456">Normal</button></div></div>${renderGeoZoneSelectorHtml('comp',activeGeoZone,peerCounts)}<div class="gm-hud-strip"><div class="gm-stat-box"><span class="gm-stat-lbl">Current Score</span><span class="gm-stat-val" style="color:var(--accent)">${curScore}</span></div><div class="gm-stat-box"><span class="gm-stat-lbl">High Score</span><span class="gm-stat-val" style="color:var(--warm)">${highScore}</span></div><div class="gm-stat-box"><span class="gm-stat-lbl">Streak Multiplier</span><span class="gm-stat-val" style="color:var(--indigo)">x${(1+Math.min(1.5,(gc.streak||0)*0.12)).toFixed(2)}</span></div><div class="gm-stat-box"><span class="gm-stat-lbl">Best Streak</span><span class="gm-stat-val">${gc.bestStreak||0}</span></div><div class="gm-stat-box"><span class="gm-stat-lbl">Arena XP</span><span class="gm-stat-val" style="color:var(--green)">${gc.xp||0}</span></div></div>${gameLevels.length?`<div class="row" style="gap:5px"><span style="font-size:11px;font-weight:800;color:var(--text-muted)">EXTRA LEVELS:</span>${gameLevels.map(lv=>`<button type="button" class="gm-lvl-chip ${gc.activeLevelId===lv.id?'active':''}" data-action="d460" data-a0="${esc(lv.id)}">⚡ ${esc(lv.name)} (${lv.mult}x)</button>`).join('')}</div>`:''}<div class="grid-2" style="gap:9px"><div class="kpi" style="gap:6px"><div class="between"><span class="card-title" style="font-size:13px">🏅 Zone Standings (${zmCur.icon} ${zmCur.label})</span><span class="badge b-muted mono">${activeGame.toUpperCase()}</span></div><div class="stack" style="gap:5px">${board.length?board.map((b,i)=>`<div class="gm-rival-row ${b.you?'you':''}"><span><b class="mono">#${i+1}</b> <span ${b.you?'':'data-user-content="1"'}>${esc(b.name)}</span>${b.region?` <span style="font-size:10.5px;color:var(--text-muted)">(${esc(b.region)})</span>`:''}</span><span class="row" style="gap:5px">${b.foreign?`<span class="badge b-green" style="font-size:10px">🌐</span>`:''}<span class="badge b-accent">${esc(b.tag)}</span><b class="mono">${b.score}</b></span></div>`).join(''):`<div style="font-size:12px;color:var(--text-muted);padding:8px 2px">No scores recorded in ${zmCur.label} yet — play a round or expand your zone scope above.</div>`}</div></div><div class="kpi" style="gap:7px"><div class="between"><span class="card-title" style="font-size:13px">🏅 Tournaments &amp; Custom Levels</span><span class="badge b-warm mono">${zoneTourneys.filter(x=>x.joined).length} Active</span></div><div class="stack" style="gap:5px;max-height:112px;overflow-y:auto">${zoneTourneys.length?zoneTourneys.map(tr=>{const tzm=getGeoZoneMeta(tr.geoZone||'local');return `<div class="gm-rival-row"><span><b>${esc(tr.name)}</b> <span class="mono" style="font-size:10.5px;color:var(--text-muted)">(${tzm.icon} ${tr.game} · ${tr.target}pts)</span></span><button type="button" class="btn btn-sm ${tr.completed?'b-green':(tr.joined?'btn-soft':'btn-primary')}" style="min-height:24px;padding:1px 7px;font-size:11px" data-action="d461" data-a0="${esc(tr.id)}">${tr.completed?'✓ Won':(tr.joined?'Joined':'Join')}</button></div>`;}).join(''):`<div style="font-size:11.5px;color:var(--text-muted);padding:4px 2px">Create a ${zmCur.label} cup below or expand your zone scope.</div>`}</div><form class="row" style="gap:5px" data-on-submit="d462"><input id="trNameInp" class="input input-sm" style="flex:1;min-width:110px" placeholder="New tournament name..."><select id="trGameSel" class="select select-sm" style="width:82px"><option value="2048" ${activeGame==='2048'?'selected':''}>2048</option><option value="lights" ${activeGame==='lights'?'selected':''}>Lights</option><option value="memory" ${activeGame==='memory'?'selected':''}>Echo</option><option value="sudoku" ${activeGame==='sudoku'?'selected':''}>Sudoku</option><option value="pong" ${activeGame==='pong'?'selected':''}>Pong</option><option value="comet" ${activeGame==='comet'?'selected':''}>☄️ Comet Drift</option></select><input id="trTargetInp" class="input input-sm input-num" style="width:74px" type="number" min="1" placeholder="Target"><button type="submit" class="btn btn-sm btn-primary">+ Cup</button></form><form class="row" style="gap:5px" data-on-submit="d463"><input id="clNameInp" class="input input-sm" style="flex:1;min-width:110px" placeholder="Add custom level..."><select id="clGameSel" class="select select-sm" style="width:82px"><option value="2048" ${activeGame==='2048'?'selected':''}>2048</option><option value="lights" ${activeGame==='lights'?'selected':''}>Lights</option><option value="memory" ${activeGame==='memory'?'selected':''}>Echo</option><option value="sudoku" ${activeGame==='sudoku'?'selected':''}>Sudoku</option><option value="pong" ${activeGame==='pong'?'selected':''}>Pong</option><option value="comet" ${activeGame==='comet'?'selected':''}>☄️ Comet Drift</option></select><input id="clMultInp" class="input input-sm input-num" style="width:74px" type="number" step="0.1" min="1" max="3" placeholder="1.0–3.0"><button type="submit" class="btn btn-sm btn-soft">+ Level (${allLevels.length})</button></form></div></div></div>`;
}
function renderGamesTab(){const pane=(state.gamesPane==='puzzles')?'puzzles':'lounge';const g=state.gamesSub||'2048';const curMode=LOUNGE_AV_GAMES.find(m=>m.id===state.audio.loungeMode)||LOUNGE_AV_GAMES[0];const curViz=VIZ_MODES.find(v=>v.id===state.audio.vizMode)||VIZ_MODES[0];const curWorld=getWorld();const gameGuide={'2048':'Slide tiles to merge matching numbers toward 2048.',lights:'Tap any square to flip it and its neighbours — turn all lights off.',memory:'Watch the glowing pattern, then repeat it in order.',sudoku:'Tap empty cells to cycle 1–4 so every row, column, and box has 1–4.',pong:'Glide your pointer or finger up and down to rally against AI.',comet:'Console-grade hyper-arcade! Thread moving & split risk gates, graze edges for Boost, smash barriers in Phase-Boost & survive ascending Sectors.'}[g]||'';
const tileBg=v=>({0:'var(--soft)',2:'#14532d',4:'#166534',8:'#0f766e',16:'#0369a1',32:'#4338ca',64:'#7c3aed',128:'#b45309',256:'#d97706',512:'#e11d48',1024:'#be123c',2048:'#059669'}[v]||'#0f766e');
if(pane==='lounge'){const _arc=ensureLoungeArcadeState(),_rk=getV30ArcadeRank(_arc.xp||0),_cat=_v30LoungeHubCat||'all';const _filteredGames=LOUNGE_AV_GAMES.filter(m=>_cat==='all'||m.cat===_cat||(_cat==='calm'&&(m.cat==='calm'||m.cat==='senses')));const _dailyTasks=[{lbl:'Score 250+ Flow today',cur:_arc.daily.score||0,tgt:250,done:(_arc.daily.score||0)>=250},{lbl:'Reach a 6× Streak',cur:_arc.daily.combos||0,tgt:6,done:(_arc.daily.combos||0)>=6},{lbl:'Explore 3 AV activities',cur:(_arc.daily.modes||[]).length,tgt:3,done:(_arc.daily.modes||[]).length>=3}];return `<div class="stack"><section class="card lg-hero"><div class="between"><div><div class="card-title">🌌 AV Detox Lounge &amp; Arcade${gentleHelpBtn('detox_lounge')}</div><div class="card-sub">${LOUNGE_AV_GAMES.length} interactive arcade &amp; sensory activities · ${VIZ_MODES.length} live optics · ${WORLDS.length} colour worlds · Safe Glow (&lt;3Hz) always protected.</div></div><div class="row" style="gap:6px"><button type="button" data-qn-btn="full" class="btn btn-sm qn-toggle-btn ${isQuietNightMode()?'is-on':''}" aria-pressed="${isQuietNightMode()?'true':'false'}" data-action="d11" title="Quiet / Night Mode — silent play &amp; dimmed night visuals">${isQuietNightMode()?'🌙 Quiet / Night ON':'🌙 Quiet / Night'}</button><button type="button" class="btn btn-sm ${_loungeCustomOpen?'btn-soft':''}" data-action="d464">${_loungeCustomOpen?'✕ Hide Options':'⚙️ Customise'}</button><button type="button" class="btn btn-sm btn-primary" data-action="d33">🛋️ Enter Lounge</button></div></div>${renderV351AvAudioStripHtml(isLiteMode())}<div class="v30-arcade-bar"><div class="row" style="gap:8px"><span class="v30-rank-badge">${_rk.cur.icon} ${esc(_rk.cur.name)} · ${Math.round(_arc.xp||0)} XP</span><span style="font-size:11.6px;color:var(--text-soft)">${_rk.nxt?`${_rk.pct}% to ${_rk.nxt.name}`:'Max Mastery Reached'}</span></div><div class="v30-tier-seg" role="group" aria-label="Arcade Intensity">${Object.values(V30_TIER_CFG).map(tc=>`<button type="button" class="v30-tier-btn ${_v30LoungeTier===tc.id?'active':''}" data-action="d1042" data-a0="${tc.id}" title="${esc(tc.hint)}">${tc.icon} ${tc.label} (${tc.mult}×)</button>`).join('')}</div></div><div class="v30-daily-grid">${_dailyTasks.map(dt=>`<div class="v30-daily-card ${dt.done?'done':''}"><div class="between" style="font-size:11.6px;font-weight:800"><span>${dt.done?'✅':'🎯'} ${esc(dt.lbl)}</span><span class="mono" style="color:var(--accent)">${Math.min(dt.cur,dt.tgt)}/${dt.tgt}</span></div><div class="track"><div class="fill" style="width:${Math.min(100,Math.round((dt.cur/Math.max(1,dt.tgt))*100))}%"></div></div></div>`).join('')}</div><div class="v30-act-cat-bar" role="tablist" aria-label="Activity Categories">${[['all',`All (${LOUNGE_AV_GAMES.length})`],['arcade','🕹️ Arcade (8)'],['motor','⚡ Motor (5)'],['focus','🧠 Focus (3)'],['calm','🌿 Calm & Senses (6)']].map(([ck,cl])=>`<button type="button" role="tab" aria-selected="${_cat===ck?'true':'false'}" class="v7-sub-chip ${_cat===ck?'active':''}" data-action="d1043" data-a0="${ck}">${cl}</button>`).join('')}</div><div class="v30-act-grid">${_filteredGames.map(m=>{const isAct=state.audio.loungeMode===m.id;const best=_arc.best[m.id]||0;return `<button type="button" class="v30-act-card ${isAct?'active':''}" style="border-left-color:${m.accent||'var(--accent)'}" data-action="d1044" data-a0="${esc(m.id)}"><div><div class="between" style="gap:6px"><span style="font-size:13.2px;font-weight:900">${m.icon} ${esc(m.name)}</span>${best?`<span class="badge b-warm mono">★ ${best}</span>`:(m.cat==='arcade'?'<span class="badge b-indigo">ARCADE</span>':'')}</div><div style="font-size:11.2px;color:var(--text-soft);margin-top:3px;line-height:1.35">${esc(m.hint)}</div></div><div class="v30-act-meta"><span>${esc(m.feel)}</span><span>▶ Launch</span></div></button>`;}).join('')}</div>${_loungeCustomOpen?`<div class="lg-custom-bar"><div class="qa-form-grid qa-cols-3"><div class="qa-field"><label class="qa-label" for="lgModeSel">Activity (${LOUNGE_AV_GAMES.length})</label><select id="lgModeSel" class="select select-sm" data-on-change="d466">${LOUNGE_AV_GAMES.map(m=>`<option value="${m.id}" ${state.audio.loungeMode===m.id?'selected':''}>${m.icon} ${esc(m.name)}</option>`).join('')}</select></div><div class="qa-field"><label class="qa-label" for="lgVizSel">Visual Style (${VIZ_MODES.length})</label><select id="lgVizSel" class="select select-sm" data-on-change="d467">${VIZ_MODES.map(v=>`<option value="${v.id}" ${state.audio.vizMode===v.id?'selected':''}>${v.icon} ${esc(v.name)}</option>`).join('')}</select></div><div class="qa-field"><label class="qa-label" for="lgWorldSel">Ambient World (${WORLDS.length})</label><select id="lgWorldSel" class="select select-sm" data-on-change="d468">${WORLDS.map(w=>`<option value="${w.id}" ${state.audio.worldId===w.id?'selected':''}>${w.icon} ${esc(w.name)}</option>`).join('')}</select></div></div><div class="between"><span style="font-size:11.8px;color:var(--text-muted)">${curMode.icon} ${esc(curMode.hint||'')}</span><button type="button" class="btn btn-sm btn-primary" data-action="d33">Launch Custom Scene →</button></div></div>`:''}</section></div>`;}
if(_gamesFsOpen){return `<div class="stack"><section class="card" style="text-align:center;padding:28px 18px"><div class="card-title mb-10">🎮 Full-Screen Arcade Active</div><div class="card-sub mb-10">Your active game is running in the full-screen stage.</div><button type="button" class="btn btn-primary" data-action="d1100" data-a0="${esc(g)}">⛶ Return to Full Screen</button></section></div>`;}return `<div class="stack"><section class="card" data-no-swipe="1">${renderCompetitiveArenaHtml(g)}<div class="card-head"><div><div class="card-title">🧩 Quick Games &amp; Puzzles${gentleHelpBtn('games_puzzles')}</div><div class="card-sub">${esc(gameGuide)}</div></div><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-primary" data-action="d1100" data-a0="${esc(g)}" title="Play in Full-Screen Mode (F)">⛶ Full Screen</button><button type="button" data-qn-btn="full" class="btn btn-sm qn-toggle-btn ${isQuietNightMode()?'is-on':''}" aria-pressed="${isQuietNightMode()?'true':'false'}" data-action="d11" title="Quiet / Night Mode — silent play &amp; dimmed night visuals">${isQuietNightMode()?'🌙 Quiet / Night ON':'🌙 Quiet / Night'}</button></div></div>${renderPuzzleGameBodyHtml(g,false)}</section></div>`;}

const V29_STAGE_VIZ=[
{id:'log_rta',icon:'📊',label:'Bars'},
{id:'radial_rta',icon:'🎯',label:'Halo'},
{id:'aurora',icon:'🌌',label:'Aurora'},
{id:'cymatics',icon:'❄️',label:'Cymatics'},
{id:'dual_scope',icon:'〰️',label:'Wave'},
{id:'laser_grid',icon:'⚡',label:'Laser'}
];
function setV29StageViz(vizId){
if(!V29_STAGE_VIZ.some(v=>v.id===vizId))return;
state.audio.vizMode=vizId;
tactileTick('tap');
saveState();
requestMainFrameWake();
renderWorkspace();
}
function toggleV29OrbitDeck(){
state.v29OrbitOpen=(state.v29OrbitOpen===false);
tactileTick('tap');
saveState();
renderWorkspace();
}
function quickAddV29OrbitThought(ev){
if(ev)ev.preventDefault();
const inp=document.getElementById('v29OrbitWmInp');
const txt=(inp?inp.value:'').trim();
if(!txt)return;
ensureWmTreeState();
const node=getWmLayerNode([],false);
let slotIdx=node.slots.findIndex(s=>!String(s?.text||'').trim());
if(slotIdx<0)slotIdx=node.slots.findIndex(s=>s&&s.done);
if(slotIdx<0){
showToast('🧠 All 9 main thoughts are active — open Matrix to drill deeper');
navigateTo('today',{sub:'desk'});
return;
}
node.slots[slotIdx]={...(node.slots[slotIdx]||{id:uid(),rolling:false}),text:txt,done:false};
if(typeof syncRootWmTreeToLegacySlots==='function')syncRootWmTreeToLegacySlots();
if(inp)inp.value='';
tactileTick('tap');
saveState();
renderAll();
showToast(`🧠 Added thought: ${txt.slice(0,40)}`);
}
function toggleV29OrbitWmDone(idx){
ensureWmTreeState();
const node=getWmLayerNode([],false);
const s=node.slots[idx];
if(!s||!String(s.text||'').trim())return;
s.done=!s.done;
if(typeof syncRootWmTreeToLegacySlots==='function')syncRootWmTreeToLegacySlots();
if(s.done&&typeof recordMomentumEvent==='function')recordMomentumEvent('task');
tactileTick(s.done?'milestone':'tap');
saveState();
renderAll();
}
function renderV351AvAudioStripHtml(forLite=false){
const snap=typeof getActiveAudioOutputSnapshot==='function'?getActiveAudioOutputSnapshot():{live:false,tag:'READY',title:'Audio Ready',sub:'Tap Play to start audio',outText:'🔊 Speaker',outLabel:'Device Speaker',volPct:72};
const btnCls=forLite?'btn':'btn btn-sm';
return `<div class="v351-av-strip ${snap.live?'is-live':''}" data-av-hub-strip="1" role="region" aria-label="Now Playing and Active Audio Output">`
+`<div class="v351-av-main">`
+`<span class="v351-av-dot ${snap.live?'on':''}" data-av-hub-dot="1" aria-hidden="true"></span>`
+`<div class="v351-av-meta">`
+`<div class="v351-av-top">`
+`<span class="badge mono ${snap.live?'b-accent':'b-muted'}" data-av-hub-tag="1" data-no-i18n="1">${esc(snap.tag)}</span>`
+`<span class="v351-av-title" data-av-hub-title="1" data-no-i18n="1" title="${esc(snap.title)}">${esc(snap.title)}</span>`
+`</div>`
+`<div class="v351-av-sub" data-av-hub-sub="1" data-no-i18n="1">${esc(snap.sub)}</div>`
+`</div>`
+`</div>`
+`<div class="v351-av-ctrls">`
+`<span class="v351-out-pill mono" data-av-hub-out="1" data-no-i18n="1" title="Current Output: ${esc(snap.outLabel)} (${snap.volPct}%)">${esc(snap.outText)}</span>`
+`<button type="button" class="${btnCls}" data-action="d5" aria-label="Previous" title="Previous station or track">⏮</button>`
+`<button type="button" class="${btnCls} ${snap.live?'btn-rose':'btn-primary'}" data-av-hub-play="${forLite?'lite':'full'}" data-action="d6" title="Play or Pause active audio">${snap.live?'⏸ Pause':'▶ Play'}</button>`
+`<button type="button" class="${btnCls}" data-action="d7" aria-label="Next" title="Next station or track">⏭</button>`
+`<button type="button" class="${btnCls} btn-soft" data-action="d31" title="Open Audio &amp; Radio controls">📻 Audio</button>`
+`</div>`
+`</div>`;
}
function renderV29AudioLoungeStageHtml(isLive,bf,forLite=false){
const world=getWorld();
const curViz=V29_STAGE_VIZ.some(v=>v.id===state.audio.vizMode)?state.audio.vizMode:'radial_rta';
const snap=typeof getActiveAudioOutputSnapshot==='function'?getActiveAudioOutputSnapshot():{live:!!isLive,tag:isLive?'● LIVE':'READY',shortTitle:bf?.song?(bf.artist?`${bf.song} — ${bf.artist}`:bf.song):(bf?.station||'MORNDEL Sonic Core'),sub:'',outText:'🔊 Speaker',outLabel:'Device Speaker',volPct:72};
const liveNow=snap.live;
const exp=!!_v29StageExpanded;
const quickAv=LOUNGE_QUICK_STARTS.slice(0,exp?5:3);
const transportBtns=exp
?`<button type="button" class="btn btn-sm" data-action="d5" aria-label="Previous" title="Previous">⏮</button>`
+`<button type="button" class="btn btn-sm btn-primary" data-av-stage-play="1" data-action="d6" title="Play or Pause Audio">${liveNow?'⏸ Pause':'▶ Play'}</button>`
+`<button type="button" class="btn btn-sm" data-action="d7" aria-label="Next" title="Next">⏭</button>`
:'';
return `<section class="v29-lounge-console ${exp?'is-expanded':''}" aria-label="Integrated Detox Lounge and Audio Console">`
+`<div class="v29-console-head">`
+`<div class="v29-console-id-wrap">`
+`<div class="v29-stage-id" title="${esc(snap.sub?`${snap.shortTitle} · ${snap.sub}`:snap.shortTitle)}"><span class="v29-live-dot ${liveNow?'on':''}" data-av-stage-dot="1" aria-hidden="true"></span><span class="mono" data-av-stage-tag="1" data-no-i18n="1" style="font-size:10px;color:#00f5d4;flex-shrink:0">${esc(snap.tag)}</span><span data-av-stage-title="1" data-no-i18n="1" style="overflow:hidden;text-overflow:ellipsis">${esc(snap.shortTitle)}</span></div>`
+`<span class="v29-stage-out mono hide-xs" data-av-stage-out="1" data-no-i18n="1" title="Active Audio Output: ${esc(snap.outLabel)} (${snap.volPct}%)">${esc(snap.outText)}</span>`
+`</div>`
+`<div class="v29-console-acts">`
+transportBtns
+`<button type="button" class="btn btn-sm ${exp?'btn-primary':''}" data-action="d1032" aria-expanded="${exp?'true':'false'}" title="${exp?'Return AV Detox window to compact size':'Expand AV Detox window with playback controls'}">${exp?'⤡ Compact':'⤢ Expand'}</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d480" title="Enter Full-Screen AV Detox Lounge">⛶ Full Screen</button>`
+`</div>`
+`</div>`
+`<div class="v29-stage-wrap">`
+`<canvas id="studioSpecCanvas" class="v29-stage-canvas" width="960" height="${exp?360:210}" role="button" tabindex="0" aria-label="Open Full-Screen Detox Lounge" data-action="d480" title="Tap canvas to enter Full-Screen Detox Lounge"></canvas>`
+`</div>`
+`<div class="v29-console-bar">`
+`<div class="v29-viz-strip" role="tablist" aria-label="Detox Visual Style">${V29_STAGE_VIZ.map(v=>`<button type="button" role="tab" aria-selected="${curViz===v.id?'true':'false'}" class="v29-viz-pill ${curViz===v.id?'active':''}" data-action="d1026" data-a0="${v.id}">${v.icon} ${v.label}</button>`).join('')}</div>`
+`<div class="v29-console-tools">`
+`<button type="button" class="btn btn-sm" data-action="d1027" title="Cycle Detox Lounge Colour World">${world.icon} ${esc(world.name)}</button>`
+`<button type="button" class="btn btn-sm qn-toggle-btn ${isQuietNightMode()?'is-on':''}" data-action="d11" aria-pressed="${isQuietNightMode()?'true':'false'}" title="Quiet / Night Mode">🌙</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d1074" title="Open Full-Screen Studio Jam Pad to play along with synths &amp; drum kits">🎹 Jam</button>`
+`</div>`
+`</div>`
+`<div class="v29-quick-strip" aria-label="Detox Lounge Interactive Modes">`
+quickAv.map(q=>`<button type="button" class="v29-av-chip ${state.audio.loungeMode===q.mode?'active':''}" data-action="d465" data-a0="${esc(q.id)}" title="${esc(q.sub)}">${q.icon} ${esc(q.name)}</button>`).join('')
+`<button type="button" class="v29-av-chip" data-action="d194" data-a0="games" data-a1="2048" title="Open Arcade &amp; Focus Games">🎮 Arcade →</button>`
+`</div>`
+`</section>`;
}
function renderV29AudioOrbitHtml(forLite=false,portalMode=false){
const today=todayISO();
ensureWmTreeState();
const rootNode=getWmLayerNode([],false);
const filledWm=[];
(rootNode.slots||[]).forEach((s,idx)=>{if(s&&String(s.text||'').trim())filledWm.push({idx,slot:s,text:s.text,done:!!s.done});});
const openWmCnt=filledWm.filter(x=>!x.done).length;
const sched=getTodayScheduleEntries('today');
const openSched=(sched.entries||[]).filter(e=>!e.done);
const nxtAl=getNextArmedAlarm();
const isOpen=(state.v29OrbitOpen!==false);
const weekDays=Array.from({length:7},(_,i)=>{
const iso=offsetISO(i);
const dObj=_isoToDateObj(iso)||new Date();
const hasEv=(state.events||[]).some(e=>e&&e.date===iso&&!e.done);
return{iso,abbr:getDayAbbr(iso),num:dObj.getDate(),isToday:i===0,hasEv};
});
const _orbAnc=getClosestUpcomingAnchor();
return `<section class="v29-orbit-card" aria-label="Working Memory, Schedule and Calendar Focus">`
+`<div class="between" style="gap:8px">`
+`<div class="row" style="gap:7px">`
+`<span style="font-weight:900;font-size:13.2px">🧠 Focus</span>`
+`<span class="badge b-accent mono">${openWmCnt} thoughts</span>`
+`<span class="badge b-indigo mono">${openSched.length} today</span>`
+(nxtAl?`<span class="badge b-warm mono">⏰ ${esc(nxtAl.time)}</span>`:'')
+`</div>`
+`<div class="row" style="gap:5px">`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d194" data-a0="today" data-a1="desk">🧠 Matrix</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d194" data-a0="calendar" data-a1="calendar">📅 Calendar</button>`
+`<button type="button" class="btn btn-sm btn-soft" data-action="d194" data-a0="calendar" data-a1="alarms">⏰ Alarms</button>`
+`<button type="button" class="btn btn-sm ${isOpen?'btn-soft':'btn-ghost'}" data-action="d1028" aria-pressed="${isOpen?'true':'false'}" aria-expanded="${isOpen?'true':'false'}" title="Toggle Focus panel on or off">${isOpen?'● On':'○ Off'}</button>`+(portalMode?`<button type="button" class="btn btn-sm btn-primary" data-action="d887">🎯 Deep focus</button>`:'')
+`</div>`
+`</div>`
+renderClosestImminentSpotlightHtml(false,true)
+(isOpen?`<div class="v29-orbit-grid">`
+`<div class="v29-orbit-pane">`
+`<div class="v29-orbit-head"><span class="v29-orbit-kicker">🧠 Working Memory</span><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:2px 7px;font-size:11px" data-action="d780">⛶ Full Matrix</button></div>`
+`<div class="v29-orbit-list">${filledWm.length?filledWm.slice(0,4).map(it=>{const _oDt=resolveWmSlotTargetDateTime([],it.idx,it.slot);const _oSub=collectWmSubtreeActiveSteps([it.idx],4);const _oProx=!it.done?renderProximityCounterHtml({targetMs:_oDt.targetMs,dateIso:_oDt.dateIso,timeStr:_oDt.timeStr,doneSteps:_oSub.doneCount,totalSteps:_oSub.totalCount,compact:true,action:'d194',a0:'today',a1:'desk'}):'';const _oRoll=renderRollingDetailFieldHtml(buildWmSlotRollSummary([],it.idx,it.slot),true);const _oWmM=isWmSlotClosestAnchor(_orbAnc,[],it.idx,it.slot);return `<div class="v29-orbit-row ${it.done?'done':''} ${_oWmM?`v356-beacon-card ${_oWmM.cls}`:''}" ${_oWmM?`data-beacon-target-ms="${_oWmM.targetMs}"`:''}>${_oWmM?renderClosestBeaconBadgeHtml(_oWmM,true):''}<button type="button" class="check-box ${it.done?'on':''}" style="width:19px;height:19px" data-action="d1029" data-a0="${it.idx}" aria-label="Toggle thought done">${it.done?'✓':''}</button><span class="v29-orbit-txt" title="${esc(it.text)}">${esc(it.text)}</span>${_oProx}${_oRoll}</div>`;}).join(''):`<div style="font-size:12px;color:var(--text-muted);padding:6px 2px">Mind clear — drop a quick thought below anytime.</div>`}</div>`
+`<form class="v29-orbit-form" data-on-submit="d1030"><input type="text" id="v29OrbitWmInp" class="input" placeholder="Capture thought into Working Memory…" maxlength="120" autocomplete="off"><button type="submit" class="btn btn-sm btn-primary">+ Hold</button></form>`
+`</div>`
+`<div class="v29-orbit-pane">`
+`<div class="v29-orbit-head"><span class="v29-orbit-kicker">📅 Schedule &amp; 7-Day Calendar</span><button type="button" class="btn btn-sm btn-ghost" style="min-height:24px;padding:2px 7px;font-size:11px" data-action="d30">+ Add</button></div>`
+`<div class="v29-day-strip">${weekDays.map(d=>{const _dm=isDateClosestAnchor(_orbAnc,d.iso);return `<button type="button" class="v29-day-pill ${d.isToday?'today':''} ${d.hasEv?'has-ev':''} ${_dm?`v356-beacon-date ${_dm.cls}`:''}" data-action="d820" data-a0="${esc(d.iso)}" title="Open ${esc(fmtShortDate(d.iso,true))}${_dm?' (Closest Upcoming)':''}"><span>${esc(d.abbr)}</span><span class="v29-day-num">${d.num}</span></button>`;}).join('')}</div>`
+`<div class="v29-orbit-list">${openSched.length?openSched.slice(0,3).map(e=>{const _oEvM=isEventClosestAnchor(_orbAnc,e);return `<div class="v29-orbit-row ${_oEvM?`v356-beacon-card ${_oEvM.cls}`:''}" ${_oEvM?`data-beacon-target-ms="${_oEvM.targetMs}"`:''}>${_oEvM?renderClosestBeaconBadgeHtml(_oEvM,true):''}${e.source==='user'?`<button type="button" class="check-box" style="width:19px;height:19px" data-action="d298" data-a0="${esc(e.id)}" aria-label="Complete event"></button>`:`<span class="badge b-accent" style="font-size:9.5px">●</span>`}<span class="mono" style="font-size:11px;font-weight:850;color:var(--accent);flex-shrink:0">${esc(e.time||'--:--')}</span><span class="v29-orbit-txt" title="${esc(e.title)}">${esc(e.title)}</span>${renderProximityCounterHtml({dateIso:e.date||today,timeStr:e.time||'09:00',compact:true,action:e.source==='user'?'d153':'',a0:e.date||today,a1:e.id})}${renderRollingDetailFieldHtml(buildSchedEntryRollSummary(e),true)}</div>`;}).join(''):`<div style="font-size:12px;color:var(--text-muted);padding:6px 2px">No open items today — tap any day above to schedule.</div>`}</div>`
+`</div>`
+`</div>`:'')
+`</section>`;
}


function renderOrbitPortalTab(forLite=false){
  const st=getActiveStation(),rEl=getActiveRadioEl(),lEl=document.getElementById('localAudioEl');
  const isRadLive=radioPlaying||!!(typeof _pureHlsState!=='undefined'&&_pureHlsState.active)||(rEl&&!rEl.paused);
  const isLocLive=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused))&&!!localTracks[activeLocalIdx];
  const audLive=isRadLive||isLocLive;
  const bf=resolveBroadcastFields(st,isLocLive?localTracks[activeLocalIdx]:null);
  const audHeadline=isLocLive?(bf.song||localTracks[activeLocalIdx].name||'My Music'):(bf.song?bf.song:(bf.station||'Live Radio'));
  const audSub=isLocLive?(bf.artist||'Local library'):([bf.artist,bf.station,bf.frequency].filter(Boolean).join(' · ')||'Radio, Search & Detox Lounge');
  const volPct=Math.round((typeof _readAudioMasterVol==='function'?_readAudioMasterVol():(Number(state.audio?.vol)||0.72))*100);

  ensureWmTreeState();
  const rootNode=getWmLayerNode([],false);
  const openThoughts=(rootNode.slots||[]).filter(s=>s&&String(s.text||'').trim()&&!s.done).length;
  const todaySched=getTodayScheduleEntries('today');
  const openEvents=(todaySched.entries||[]).filter(e=>!e.done);
  const nxtAl=getNextArmedAlarm();

  const notesArr=Array.isArray(state.notes)?state.notes:[];
  const topNote=notesArr[0];
  const mmNodes=(state.mindMap&&Array.isArray(state.mindMap.nodes))?state.mindMap.nodes.length:0;

  const intel=computeApexIntelligence();
  const nState=ensureNeuroState();
  const bm=state.bodyMind||{completedHotspots:[]};
  const bmDone=Array.isArray(bm.completedHotspots)?bm.completedHotspots.length:0;

  const gp=typeof getGamesProg==='function'?getGamesProg():{pongDiff:'easy',pongWins:{},best2048:0,lightsLevel:1,echoBest:0,sudSolved:0};
  const pongTierStars=Object.values(gp.pongWins||{}).filter(v=>Number(v)>0).length;
  const cometBest=typeof _cometGetBestScore==='function'?_cometGetBestScore():0;

  const cf=computeCashflowMetrics();
  const hideNum=shouldBlurMoney();
  const moneyNetStr=hideNum?'••••':fmtMoney(cf.netThisMonth);
  const pardnerCnt=(state.pardner&&Array.isArray(state.pardner.circles))?state.pardner.circles.length:0;
  const debtCnt=(state.debts&&Array.isArray(state.debts))?state.debts.length:0;

  const faceAudio=`<article class="orbit-face-card f-audio" role="button" tabindex="0" data-action="d969" data-a0="sound" aria-label="Open Audio">`
    +`<div class="orbit-face-head">`
    +`<div class="orbit-face-id"><span class="orbit-face-orb">🎧</span><div class="orbit-face-titles"><span class="orbit-face-title">Audio</span><span class="orbit-face-sub">${esc(audHeadline)} · ${esc(audSub)}</span></div></div>`
    +`<span class="badge ${audLive?'b-green':'b-accent'}">${audLive?'● LIVE':'Ready'}</span>`
    +`</div>`
    +`<div class="orbit-face-metrics">`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Now Playing</span><span class="orbit-face-stat-val">${esc(audHeadline)}</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Saved Tracks</span><span class="orbit-face-stat-val mono">${(localTracks||[]).length} local</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Volume</span><span class="orbit-face-stat-val mono">${volPct}%</span></div>`
    +`</div>`
    +`<div class="orbit-face-foot">`
    +`<div class="orbit-face-pills">`
    +`<button type="button" class="btn btn-sm btn-primary" data-action="d1114">${audLive?'⏸ Pause':'▶ Play'}</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="audio" data-a1="radio">📻 Radio</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="audio" data-a1="search">🎵 Music</button>`
    +`<button type="button" class="btn btn-sm" data-action="d1116">🌌 Detox Lounge</button>`
    +`</div><span class="orbit-face-go">Open Audio →</span></div>`
    +`</article>`;

  const facePlan=`<article class="orbit-face-card f-plan" role="button" tabindex="0" data-action="d969" data-a0="today" aria-label="Open Plan">`
    +`<div class="orbit-face-head">`
    +`<div class="orbit-face-id"><span class="orbit-face-orb">🧠</span><div class="orbit-face-titles"><span class="orbit-face-title">Plan</span><span class="orbit-face-sub">Working Memory Matrix, Today’s Schedule, Calendar &amp; Alarms</span></div></div>`
    +`<span class="badge ${openEvents.length?'b-indigo':'b-green'} mono">${openThoughts} thoughts · ${openEvents.length} today</span>`
    +`</div>`
    +`<div class="orbit-face-metrics">`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Working Memory</span><span class="orbit-face-stat-val">${openThoughts} open</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Next Up</span><span class="orbit-face-stat-val">${openEvents[0]?esc((openEvents[0].time?openEvents[0].time+' ':'')+openEvents[0].title):'Day clear'}</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Next Alarm</span><span class="orbit-face-stat-val mono">${nxtAl?esc(nxtAl.time):'None armed'}</span></div>`
    +`</div>`
    +`<div class="orbit-face-foot">`
    +`<div class="orbit-face-pills">`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="today" data-a1="desk">🧠 Matrix</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="calendar" data-a1="calendar">📅 Calendar</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="calendar" data-a1="alarms">⏰ Alarms</button>`
    +`</div><span class="orbit-face-go">Open Plan →</span></div>`
    +`</article>`;

  const faceStudio=`<article class="orbit-face-card f-studio" role="button" tabindex="0" data-action="d969" data-a0="studio" aria-label="Open Studio">`
    +`<div class="orbit-face-head">`
    +`<div class="orbit-face-id"><span class="orbit-face-orb">🎨</span><div class="orbit-face-titles"><span class="orbit-face-title">Studio</span><span class="orbit-face-sub">${topNote?esc(topNote.title||'Untitled note'):'Private notes, visual mind map &amp; freehand sketchpad'}</span></div></div>`
    +`<span class="badge b-indigo mono">${notesArr.length} notes</span>`
    +`</div>`
    +`<div class="orbit-face-metrics">`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Notes</span><span class="orbit-face-stat-val mono">${notesArr.length} saved</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Ideas Map</span><span class="orbit-face-stat-val mono">${mmNodes} nodes</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Sketchpad</span><span class="orbit-face-stat-val">Ready to draw</span></div>`
    +`</div>`
    +`<div class="orbit-face-foot">`
    +`<div class="orbit-face-pills">`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="studio" data-a1="notepad">📝 Notes</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="studio" data-a1="mindmap">🕸️ Ideas</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="studio" data-a1="sketch">✏️ Draw</button>`
    +`</div><span class="orbit-face-go">Open Studio →</span></div>`
    +`</article>`;

  const faceReset=`<article class="orbit-face-card f-reset" role="button" tabindex="0" data-action="d969" data-a0="reset" aria-label="Open Reset">`
    +`<div class="orbit-face-head">`
    +`<div class="orbit-face-id"><span class="orbit-face-orb">🌿</span><div class="orbit-face-titles"><span class="orbit-face-title">Reset</span><span class="orbit-face-sub">Body release, gentle breathing, check-in &amp; sensory calm</span></div></div>`
    +`<span class="badge b-green">${esc(intel.auraMeta.label)}</span>`
    +`</div>`
    +`<div class="orbit-face-metrics">`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Body Map</span><span class="orbit-face-stat-val mono">${bmDone} zones</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Day Pace</span><span class="orbit-face-stat-val">${esc((nState.depth||'flow').toUpperCase())}</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Rhythm Score</span><span class="orbit-face-stat-val mono">${intel.coherence}%</span></div>`
    +`</div>`
    +`<div class="orbit-face-foot">`
    +`<div class="orbit-face-pills">`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="today" data-a1="body">🧘 Body</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="today" data-a1="pulse">🫂 Check-In</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="today" data-a1="lounge">🌌 Relax</button>`
    +`</div><span class="orbit-face-go">Open Reset →</span></div>`
    +`</article>`;

  const faceGames=`<article class="orbit-face-card f-games" role="button" tabindex="0" data-action="d969" data-a0="games" aria-label="Open Games">`
    +`<div class="orbit-face-head">`
    +`<div class="orbit-face-id"><span class="orbit-face-orb">🎮</span><div class="orbit-face-titles"><span class="orbit-face-title">Games</span><span class="orbit-face-sub">Pong Pro, Comet Drift, 2048, Lights Out, Echo Memory, Sudoku &amp; AV Lounge</span></div></div>`
    +`<span class="badge b-indigo mono">Pong ★ ${pongTierStars}/4</span>`
    +`</div>`
    +`<div class="orbit-face-metrics">`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Comet Best</span><span class="orbit-face-stat-val mono">${cometBest}</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">2048 Best</span><span class="orbit-face-stat-val mono">${Math.max(g2048Score,gp.best2048||0)}</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Lights / Sudoku</span><span class="orbit-face-stat-val mono">Lv ${gp.lightsLevel||1} · ${gp.sudSolved||0} solved</span></div>`
    +`</div>`
    +`<div class="orbit-face-foot">`
    +`<div class="orbit-face-pills">`
    +`<button type="button" class="btn btn-sm btn-primary" data-action="d1117" data-a0="pong">🏓 Play Pong</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1117" data-a0="comet">☄️ Comet</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1117" data-a0="2048">🔢 2048</button>`
    +`<button type="button" class="btn btn-sm" data-action="d1116">🌌 AV Lounge</button>`
    +`</div><span class="orbit-face-go">Open Games →</span></div>`
    +`</article>`;

  const faceMoney=`<article class="orbit-face-card f-money" role="button" tabindex="0" data-action="d969" data-a0="money" aria-label="Open Money">`
    +`<div class="orbit-face-head">`
    +`<div class="orbit-face-id"><span class="orbit-face-orb">💷</span><div class="orbit-face-titles"><span class="orbit-face-title">Money</span><span class="orbit-face-sub">Private cashflow, savings, debt planner, Pardner circles &amp; live rates</span></div></div>`
    +`<span class="badge ${cf.netThisMonth<0?'b-rose':'b-green'} mono">Score ${cf.healthScore}</span>`
    +`</div>`
    +`<div class="orbit-face-metrics">`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">This Month Net</span><span class="orbit-face-stat-val mono ${hideNum?'blur-num':''}">${esc(moneyNetStr)}</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Pardner Circles</span><span class="orbit-face-stat-val mono">${pardnerCnt} active</span></div>`
    +`<div class="orbit-face-stat"><span class="orbit-face-stat-lbl">Tracked Debts</span><span class="orbit-face-stat-val mono">${debtCnt}</span></div>`
    +`</div>`
    +`<div class="orbit-face-foot">`
    +`<div class="orbit-face-pills">`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="money" data-a1="cashflow">💷 Daily Money</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="money" data-a1="pardner">🤝 Pardner</button>`
    +`<button type="button" class="btn btn-sm btn-soft" data-action="d1115" data-a0="money" data-a1="tickers">📊 Rates</button>`
    +`</div><span class="orbit-face-go">Open Money →</span></div>`
    +`</article>`;

  return `<div class="orbit-portal-stack">`
    +renderV29AudioOrbitHtml(forLite,true)
    +`<div class="orbit-portal-section-head"><span class="orbit-portal-kicker">All Spaces — Tap Any Card to Enter</span><div class="row" style="gap:6px"><span class="badge b-muted">6 modules</span><button type="button" class="btn btn-sm btn-soft" data-action="d969" data-a0="orbit" title="Return to Normal Mode">← Normal Mode</button></div></div>`
    +`<div class="orbit-portal-list">${faceAudio}${facePlan}${faceStudio}${faceReset}${faceGames}${faceMoney}</div>`
    +`</div>`;
}

function renderAudioTab(){const st=getActiveStation(),rEl=getActiveRadioEl(),lEl=document.getElementById('localAudioEl');const isRadLive=radioPlaying||(rEl&&!rEl.paused),isLocLive=activeLocalIdx>=0&&(localPlayingIntent||(lEl&&!lEl.paused));const bf=resolveBroadcastFields(st,isLocLive?localTracks[activeLocalIdx]:null);const sc=SCALES[state.audio.scaleId]||SCALES.pentatonic;const _selAud=normalizeRadioBandSelection();const bandFilter=_selAud.band;const rec=ensureReceptionPrefs(),rxCfg=getSensitivityCfg();const rawBandStations=getAllStations().filter(s=>stationMatchesBand(s,bandFilter));const deadBandCount=rawBandStations.filter(s=>getStationSignalInfo(s).status==='no_signal').length;const stations=rec.showNoSignal?rawBandStations:rawBandStations.filter(s=>getStationSignalInfo(s).status!=='no_signal');const bwProf=BANDWIDTH_PROFILES[state.audio.bandwidth]||BANDWIDTH_PROFILES.ultrawide;const ampPctVisual=Math.min(100,Math.round((((Number(state.audio.preampDb)||0)+12)/30)*50+((Number(state.audio.ampBoostPct)||100)/400)*50));const codecList=detectAllAudioCodecs();const readyCodecs=codecList.filter(c=>c.supported).length;const hwRateKhz=actx?((actx.sampleRate||48000)/1000).toFixed(1):'48.0';if(state.audioSub==='lounge'){const _prevPane=state.gamesPane;state.gamesPane='lounge';const _lgHtml=renderGamesTab();state.gamesPane=_prevPane;return `<div class="stack" style="gap:14px">${renderV29AudioLoungeStageHtml(isRadLive||isLocLive,bf,false)}${_lgHtml}</div>`;}
return `<div class="stack" style="gap:14px">${renderV29AudioLoungeStageHtml(isRadLive||isLocLive,bf,false)}<section class="card"><div class="between mb-10" style="padding-bottom:8px;border-bottom:1px solid var(--border)"><span style="font-size:13px;font-weight:850">${({radio:`📻 Live Radio (${getAllStations().length})`,lounge:'🌌 Detox Lounge',search:'🔍 Music &amp; Radio Search',local:`🎵 My Music (${localTracks.length})`,comms:'🚨 Emergency &amp; Comms',synth:'🎹 Pro Synth &amp; Alarms',eq:'🔊 Sound &amp; Mastering EQ'})[state.audioSub||'radio']||'📻 Live Radio'}${gentleHelpBtn(({radio:'radio_bands',lounge:'detox_lounge',search:'radio_bands',local:'radio_bands',comms:'walkie_ptt',synth:'synth_daw',eq:'audio_eq10'})[state.audioSub||'radio']||'radio_bands')}</span><div class="row" style="gap:7px"><button type="button" class="btn btn-sm btn-soft" data-action="d799" data-a0="${esc(state.audioSub||'radio')}" title="Open calm full-screen Audio Sanctuary">⛶ Full Screen</button><span style="font-size:11px;color:var(--text-muted)">Vol <b class="mono" data-master-vol-lbl="1">${Math.round(_readAudioMasterVol()*100)}%</b></span><input type="range" data-master-vol-slider="1" min="0" max="1" step="0.02" value="${_readAudioMasterVol()}" style="width:86px" data-on-input="d481" aria-label="Master Volume" title="Master Volume"></div></div>${state.audioSub==='radio'?(()=>{const allSt=getAllStations();const liveBands=getConsolidatedRadioBands(allSt);const deckTitle=bf.song?(bf.artist?`${bf.song} — ${bf.artist}`:bf.song):bf.station;const deckSub=bf.song?bf.station:(bf.show||st.desc||'');return `${isAppOffline()?`<div class="item-row mb-10" style="border-color:var(--warm);background:var(--warm-soft);font-size:12.5px"><span>🔒 <b>Offline:</b> Live radio needs an internet connection.</span><button type="button" class="btn btn-sm btn-primary" data-action="d482">Go Online</button></div>`:''}<div id="radioDeckHost">${renderFullRadioDeckHtml()}</div>${renderFmScannerTunerHtml(false)}<form class="qa-inline-bar mb-10" data-on-submit="d485"><input id="rbSearchInp" class="input" value="${esc(_rbLastQuery)}" placeholder="Search radio by station, city, country, or genre..." data-on-input="d884" data-in0="rbSearchClearBtn"><button type="submit" class="btn btn-primary">${_rbSearching?'Searching...':'🔍 Find'}</button><button type="button" id="rbSearchClearBtn" class="btn search-clear-btn" style="${(_rbLastQuery||_rbSearchResults.length||_rbSearching)?'':'display:none'}" data-action="d882" data-a0="rbSearchInp" aria-label="Clear radio search" title="Clear radio search &amp; results">✕ Clear</button><button type="button" class="btn btn-soft" data-action="d486" title="Find local stations near your location">📍 Local</button></form>${_rbSearchResults.length?`<div class="mb-10" style="padding:10px;border-radius:12px;background:var(--accent-soft);border:1px solid var(--accent)">${_rbSearching?`<div class="audio-search-status mb-10" role="status">⏳ Searching “${esc(_rbLastQuery)}” — keeping current stations steady...</div>`:''}<div class="between mb-10"><span class="badge b-accent">🌍 ${_rbSearchResults.length} station${_rbSearchResults.length===1?'':'s'} found${_rbLastQuery?' for “'+esc(_rbLastQuery)+'”':''}</span><button type="button" class="btn btn-sm search-clear-btn" data-action="d882" data-a0="rbSearchInp" title="Clear search results when ready">✕ Clear Search</button></div><div class="station-grid">${_rbSearchResults.map((s,idx)=>{const isF=state.audio.favIds.includes(s.id);const isP=!localPlayingIntent&&radioPlaying&&state.audio.activeStationId===s.id;return `<div class="station-btn ${isP?'playing':''}" data-st-id="${esc(s.id)}" role="button" tabindex="0" data-action="d487" data-a0="${idx}"><div class="between" style="flex-wrap:nowrap;gap:6px"><b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🌍 ${esc(s.name)}</b><div class="row" style="gap:4px;flex-shrink:0"><span class="badge b-accent mono">${esc(s.band)}</span><button type="button" class="btn btn-icon btn-ghost fav-star-btn ${isF?'is-fav':''}" data-action="d835" data-a0="rb" data-a1="${idx}" aria-label="Favourite station" title="Add station to Favourites">${isF?'★':'☆'}</button></div></div><div style="font-size:11px;color:var(--text-soft)">${esc(s.desc||s.mux||'')}</div></div>`;}).join('')}</div></div>`:''}<div class="row mb-10" style="gap:5px;justify-content:center">${liveBands.map(b=>`<button type="button" class="btn btn-sm ${b==='GENRE'?'v353-band-genre-btn ':''}${bandFilter===b?'btn-primary':''}" style="min-height:28px;padding:2px 10px;font-size:11.5px" data-action="d488" data-a0="${esc(b)}">${esc(formatRadioBandButtonLabel(b,false))}</button>`).join('')}</div>${renderRadioGenreDrawerHtml(allSt,{forFs:false})}<div class="dual-scroll-head"><div class="row" style="gap:6px;flex:1 1 200px"><input id="radioPresetFilterInp" class="input input-sm" style="flex:1 1 160px" value="${esc(_radioPresetFilter)}" placeholder="Filter FM / DAB / Global presets instantly..." data-on-input="d747"><button type="button" id="radioPresetClearBtn" class="btn btn-sm search-clear-btn" style="${_radioPresetFilter?'':'display:none'}" data-action="d883" aria-label="Clear preset filter" title="Clear station filter">✕ Clear</button><span id="radioPresetCountLbl" class="badge b-muted mono">${stations.length} stations</span></div>${renderDualScrollSwitcherHtml()}</div>${renderDualScrollContainerHtml('radioPresetGrid','station-grid mb-10',stations.map(s=>{const sbf=resolveBroadcastFields(s);const isFav=state.audio.favIds.includes(s.id);const hay=String((s.name||s.station||'')+' '+(s.band||'')+' '+(s.mux||'')+' '+(s.desc||'')).toLowerCase();const hide=_radioPresetFilter.trim()&&!hay.includes(_radioPresetFilter.trim().toLowerCase());return `<div class="station-btn ${state.audio.activeStationId===s.id?'playing':''}" style="${hide?'display:none;':''}" data-st-id="${esc(s.id)}" data-st-hay="${esc(hay)}" role="button" tabindex="0" data-action="d489" data-a0="${esc(s.id)}"><div class="between" style="flex-wrap:nowrap;gap:6px"><b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.name||s.station)}</b><div class="row" style="gap:4px;flex-shrink:0"><span class="badge b-muted mono" style="font-size:9.8px;padding:1.5px 6px">${esc(stationBandGroup(s))}</span><button type="button" class="btn btn-icon btn-ghost fav-star-btn ${isFav?'is-fav':''}" data-fav-id="${esc(s.id)}" data-action="d490" data-a0="${esc(s.id)}" aria-label="Favourite">${isFav?'★':'☆'}</button></div></div><div id="stMeta_${esc(s.id)}" style="font-size:11.2px;color:var(--text-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(sbf.song?(sbf.artist?`🎵 ${sbf.song} · ${sbf.artist}`:`🎵 ${sbf.song}`):(sbf.show?`🎙️ ${sbf.show}`:(s.desc||'Live Radio')))}</div></div>`;}).join(''),'Radio stations')}<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-sm btn-ghost" data-action="d491">${_liteCustomStreamOpen?'− Hide Custom Stream':'+ Add Custom Stream'}</button></div>${_liteCustomStreamOpen?`<form class="qa-form-grid qa-cols-3 mt-10" data-on-submit="d492"><div class="qa-field"><label class="qa-label" for="custRadName">Station Name</label><input id="custRadName" class="input" placeholder="Station name..."></div><div class="qa-field"><label class="qa-label" for="custRadUrl">Stream Address</label><input id="custRadUrl" class="input" placeholder="https://..."></div><button type="submit" class="btn btn-soft" style="min-height:38px">+ Save Stream</button></form>`:''}`;})():state.audioSub==='search'?`<div class="stack" style="gap:12px"><form class="omni-music-bar" data-on-submit="d493"><input id="musicSearchInp" class="input" value="${esc(_musicQuery)}" placeholder="Search any song, artist, lyric, mood, or era..."><button type="submit" class="btn btn-primary">${_musicSearching?'Searching...':'🔍 Search'}</button>${(_musicQuery||_musicTrackResults.length||_musicPredictiveTracks.length||_musicRadioResults.length||_musicSearchDone)?`<button type="button" class="btn search-clear-btn" data-action="d851" data-a0="musicSearchInp" aria-label="Clear previous search" title="Clear previous search in one touch">✕ Clear</button>`:''}<button type="button" class="btn btn-indigo" data-action="d842" title="Instant Song Identifier — listen via microphone, lyrics, or live radio">🎙️ Song ID</button>${_musicTrackResults.length?`<button type="button" class="btn btn-soft" data-action="d849" title="Queue top matches into a continuous mix">📻 Play Mix</button>`:''}</form>${renderOmniMoodStripHtml()}${_musicSearching?`<div class="audio-search-status" role="status">⏳ ${esc(_musicSearchStage||('Searching “'+_musicQuery+'”...'))}</div>`:''}${_getActiveQueueSummaryText()?`<div class="row" style="gap:6px"><span class="audio-queue-pill" data-queue-badge="1">🔁 Skipping: ${esc(_getActiveQueueSummaryText())}</span></div>`:`<span class="audio-queue-pill" data-queue-badge="1" style="display:none"></span>`}${renderMusicContextCardHtml(false)}${_musicPredictiveTerms.length?`<div class="row" style="gap:5px"><span style="font-size:11px;font-weight:800;color:var(--text-muted)">✨ Quick Picks:</span>${_musicPredictiveTerms.map(term=>`<button type="button" class="btn btn-sm btn-soft" style="min-height:25px;padding:1.5px 9px;font-size:11.2px" data-action="d494" data-a0="${esc(term)}">${esc(term)}</button>`).join('')}</div>`:''}${_musicTrackResults.length?`<div><div class="between mb-10"><span style="font-size:12px;font-weight:800">🎵 Tracks (${_musicTrackResults.length})</span>${_musicTrackResults.length>24?`<button type="button" class="btn btn-sm btn-ghost" data-action="d495">${_musicShowAllPrimary?'Show Top 24':'Show All '+_musicTrackResults.length}</button>`:''}</div><div class="track-res-grid">${(_musicShowAllPrimary?_musicTrackResults:_musicTrackResults.slice(0,24)).map((tr,i)=>renderTrackCardHtml(tr,i,'main')).join('')}</div></div>`:''}
 ${_musicPredictiveTracks.length?`<div class="stack" style="gap:9px;padding-top:6px;border-top:1px solid var(--border)"><div class="between"><span style="font-size:12px;font-weight:800;color:var(--text-soft)">✨ Deep Cuts &amp; Suggestions (${_musicPredictiveTracks.length})</span></div><div class="track-res-grid">${_musicPredictiveTracks.map((tr,i)=>renderTrackCardHtml(tr,i,'pred')).join('')}</div></div>`:''}
 ${_musicRadioResults.length?`<div style="padding-top:6px;border-top:1px solid var(--border)"><div class="between mb-10"><span style="font-size:12px;font-weight:800">📡 Live Radio (${_musicRadioResults.length})</span></div><div class="station-grid">${_musicRadioResults.map((s,i)=>{const sid=s.localPresetId||s.id;const isF=state.audio.favIds.includes(sid);const isP=!localPlayingIntent&&radioPlaying&&state.audio.activeStationId===sid;return `<div class="station-btn ${isP?'playing':''}" data-st-id="${esc(sid)}" role="button" tabindex="0" data-action="d496" data-a0="${i}"><div class="between" style="flex-wrap:nowrap;gap:6px"><b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">📡 ${esc(s.name)}</b><div class="row" style="gap:4px;flex-shrink:0"><span class="badge b-accent mono">${esc(s.band)}</span><button type="button" class="btn btn-icon btn-ghost fav-star-btn ${isF?'is-fav':''}" data-action="d835" data-a0="mr" data-a1="${i}" aria-label="Favourite station">${isF?'★':'☆'}</button></div></div><div style="font-size:11px;color:var(--text-soft)">${esc(s.mux)}${s.desc?' · '+esc(s.desc):''}</div></div>`;}).join('')}</div></div>`:''}
 ${_musicSearching?((_musicTrackResults.length||_musicPredictiveTracks.length||_musicRadioResults.length)?'':`<div class="skel-grid" aria-label="Loading search results">${Array.from({length:6},()=>`<div class="skel-card"><div class="skel-line" style="width:68%;height:14px"></div><div class="skel-line" style="width:45%"></div><div class="skel-line" style="width:90%;height:26px"></div></div>`).join('')}</div>`):(!(_musicTrackResults.length||_musicPredictiveTracks.length||_musicRadioResults.length)?`<div style="padding:20px;text-align:center;color:var(--text-muted);border:1.5px dashed var(--border-strong);border-radius:12px">${_musicSearchDone?'No results found. Try a lyric fragment, artist alias, or different spelling.':'Enter an artist, song, remembered lyric, or era and press Search.'}</div>`:'')}</div>`:state.audioSub==='local'?(()=>{const mg=ensureMusicGrabberState(),filtTracks=getFilteredLocalTracks(),folderNames=[...new Set(localTracks.map(t=>t.folder||t.rootName||'Local'))].sort();return `<div class="stack" style="gap:10px"><div class="between"><div class="card-sub">Own your entire library offline — batch-scan whole folders, play radio tunes saved via Grab Now, and sculpt every track with 10-band EQ.</div><div class="row" style="gap:6px"><button type="button" class="btn btn-primary btn-sm" data-action="d497">📂 Scan Folder (Batch Grab)</button><label class="btn btn-soft btn-sm" style="cursor:pointer">📁 Load Files<input type="file" accept="audio/*" multiple style="display:none" data-on-change="d498"></label><button type="button" class="btn btn-sm" data-action="d54" title="Choose default Music folder where grabbed &amp; downloaded tunes save">💾 Save To: ${esc(getMusicSaveFolderLabel())}</button><input id="musicFolderFallbackInp" type="file" webkitdirectory directory multiple accept="audio/*" style="display:none" data-on-change="d499">${mg.folders.length?`<button type="button" class="btn btn-sm" data-action="d500" title="Rescan all connected folders">↻ Rescan</button>`:''}${localTracks.length?`<button type="button" class="btn btn-sm" data-action="d501">🔀 Shuffle</button><button type="button" class="btn btn-sm btn-ghost" data-action="d502">Clear</button>`:''}</div></div>${_musicScanActive?`<div class="item-row" style="border-color:var(--accent);background:var(--accent-soft);font-size:12px"><span id="musicScanStatusTxt">${esc(_musicScanStatus||'Scanning folder for music...')}</span><span class="badge b-accent mono">${_musicScanFound} tracks</span></div>`:''}${mg.folders.length?`<div class="row" style="gap:6px"><span style="font-size:11px;font-weight:800;color:var(--text-muted)">SCANNED FOLDERS:</span>${mg.folders.map(f=>`<span class="music-folder-chip">📂 ${esc(f.name)} <span class="mono" style="color:var(--accent)">${f.trackCount||0}</span><button type="button" class="btn btn-icon btn-ghost" style="width:24px;height:24px;min-height:24px;font-size:10px" data-action="d503" data-a0="${esc(f.id)}" title="Remove folder">✕</button></span>`).join('')}</div>`:''}<div class="music-dropzone" data-on-dragover="d504" data-on-dragleave="d505" data-on-drop="d506"><div style="font-size:12.2px;font-weight:750">Drop entire music folders or audio files here for instant Batch Grab</div><div style="font-size:11px;color:var(--text-muted)">Supports MP3, FLAC, WAV, M4A, AAC, OGG &amp; Opus · Subfolders scanned automatically</div></div>${localTracks.length?`<div class="row" style="gap:6px"><input class="input input-sm" style="flex:1 1 180px" value="${esc(mg.filterQ||'')}" placeholder="Filter ${localTracks.length} tracks by title, artist, folder, or format..." data-on-input="d507">${folderNames.length>1?`<select class="select select-sm" style="width:155px" data-on-change="d508"><option value="all" ${mg.filterFolder==='all'?'selected':''}>All Folders (${folderNames.length})</option><option value="__favs__" ${mg.filterFolder==='__favs__'?'selected':''}>★ Favourite Tracks (${ensureFavTrackIds().length})</option>${folderNames.map(fn=>`<option value="${esc(fn)}" ${mg.filterFolder===fn?'selected':''}>${esc(fn)}</option>`).join('')}</select>`:''}<select class="select select-sm" style="width:120px" data-on-change="d509"><option value="recent" ${mg.sortBy==='recent'?'selected':''}>Recent</option><option value="name" ${mg.sortBy==='name'?'selected':''}>Title A–Z</option><option value="artist" ${mg.sortBy==='artist'?'selected':''}>Artist A–Z</option><option value="folder" ${mg.sortBy==='folder'?'selected':''}>Folder</option></select></div><div class="dual-scroll-head" style="margin-bottom:4px"><button type="button" class="btn btn-sm ${mg.filterFolder==='__favs__'?'btn-warm':'btn-soft'}" data-action="d840">★ Favourite Songs (${ensureFavTrackIds().length})</button>${renderDualScrollSwitcherHtml()}</div><div class="dual-scroll-shell ${getDualScrollMode()==='page'?'mode-page':'mode-window'}" data-dual-scroll="1"><div class="dual-scroll-vp"><div class="music-list-scroll dual-scroll-box">${filtTracks.length?filtTracks.slice(0,250).map(({t,idx})=>{const isFav=ensureFavTrackIds().includes(t.id);const isPlay=idx===activeLocalIdx&&localPlayingIntent;const isExp=_expandedMusicTrackIds.has(t.id);return `<div class="track-row-wrap ${idx===activeLocalIdx?'is-playing':''} ${isExp?'is-expanded':''}" data-tr-id="${esc(t.id)}"><div class="track-row-head" role="button" tabindex="0" data-action="d510" data-a0="${idx}"><div style="min-width:0;flex:1"><div style="font-weight:750;font-size:12.8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${idx===activeLocalIdx?'▶ ':''}${t.grabbed?'📻 ':''}${esc(t.name)}</div><div style="font-size:11px;color:var(--text-muted)">${esc(t.folder||'Local')}${t.ext?' · '+esc(String(t.ext).toUpperCase()):''}${t.hasBlob?' · 💾 Offline':(t.remote?' · ☁️ Stream':(t.needsReconnect?' · Rescan needed':''))}</div></div><div class="row" style="gap:4px;flex-shrink:0"><span class="mono badge b-muted">${esc(t.sizeMB||'Audio')}</span><button type="button" class="track-exp-btn" aria-expanded="${isExp?'true':'false'}" data-action="d852" data-a0="${esc(t.id)}" title="${isExp?'Collapse song details':'Expand full song details'}">${isExp?'▴ Less':'▾ Details'}</button><button type="button" class="btn btn-icon btn-ghost fav-star-btn ${isFav?'is-fav':''}" data-action="d748" data-a0="${esc(t.id)}" title="Favourite track" aria-label="Favourite track">${isFav?'★':'☆'}</button></div></div>${isExp?renderLocalTrackDetailDrawerHtml(t,idx,isPlay,isFav):''}</div>`;}).join(''):`<div style="padding:14px;text-align:center;color:var(--text-muted)">No tracks match your filter.</div>`}</div><div class="dual-scroll-prog" aria-hidden="true"><div class="dual-scroll-thumb"></div></div></div><div class="dual-page-gutter" title="Glide here to scroll the outer page smoothly" aria-hidden="true"><span>⇕</span></div></div>`:`<div style="padding:14px;text-align:center;color:var(--text-muted)">Tap <b>📂 Scan Folder (Batch Grab)</b> to load an entire music folder, or use <b>🔍 Search</b> / <b>⬇ Grab Now</b> on Radio.</div>`}</div>`;})():state.audioSub==='comms'?renderEmergencyCommsSubView():state.audioSub==='synth'?`<div class="stack" style="gap:13px">${renderV24AiMusicMakerHtml(false)}${renderAlarmMakerPanelHtml()}<div class="daw-transport"><div class="row" style="gap:6px"><button type="button" data-daw-play-btn="emb" class="btn btn-sm ${seqPlaying?'btn-rose':'btn-primary'}" data-action="d81">${seqPlaying?'⏹ Stop Loop':'▶ Play Multi-Track'}</button><button type="button" class="btn btn-sm ${_studioRecording?'btn-rose':'btn-soft'}" data-action="d82">${_studioRecording?'⏹ Stop & Save':'⏺ Rec &amp; Download'}</button><button type="button" class="btn btn-sm daw-overdub-btn ${getSeqState().overdub?'btn-rose':''}" data-action="d83" title="Record live pad taps into active track">🔴 Record Live</button><button type="button" class="btn btn-sm ${getStudioMixer().open?'btn-primary':'btn-soft'}" data-action="d84" title="Open Studio Mixer — balance individual synth voices, tracks &amp; buses">🎚️ Mixer</button><button type="button" data-midi-pill="1" class="v12-midi-pill ${_studioMidiActive?'live':''}" data-action="d85" title="Connect a USB or Bluetooth MIDI keyboard controller">${_studioMidiActive?`🎹 MIDI (${_studioMidiInputs.length})`:'🎹 MIDI'}</button><button type="button" class="btn btn-sm btn-indigo" data-action="d512">🖥️ Full-Screen Studio (${getSeqState().tracks.length} Tracks)</button></div><div class="row" style="gap:6px"><span class="badge b-warm mono daw-bpm-lbl">${getSeqState().bpm} BPM</span>${gentleHelpBtn('synth_daw')}<input type="range" class="daw-bpm-slider" min="40" max="200" step="1" value="${getSeqState().bpm}" style="width:84px" data-on-input="d86"><button type="button" class="btn btn-sm" data-action="d87">Tap</button><span class="mono daw-swing-lbl" style="font-size:11px">Swing ${getSeqState().swing||0}%</span><input type="range" class="daw-swing-slider" min="0" max="60" step="2" value="${getSeqState().swing||0}" style="width:58px" data-on-input="d88">${[8,16,32].map(n=>`<button type="button" class="btn btn-sm ${(getSeqState().length||16)===n?'btn-primary':''}" style="min-height:26px;padding:1px 7px" data-action="d513" data-a0="${n}">${n}</button>`).join('')} ${['A','B','C','D'].map(b=>`<button type="button" class="btn btn-sm ${(getSeqState().bank||'A')===b?'btn-indigo':''}" style="min-height:26px;padding:1px 7px" data-action="d90" data-a0="${esc(b)}">${b}</button>`).join('')}</div></div><div class="between"><div class="row" style="gap:4px"><span style="font-size:11px;font-weight:800;color:var(--text-muted)">GROOVES:</span>${[['house','⚡ House 909'],['drill','🔥 UK Drill/Trap'],['afrobeats','🌍 Afrobeats'],['boombap','🎙️ Boom-Bap'],['dnb','🚀 Liquid DnB'],['synthwave','📼 Synthwave 80s']].map(([id,lbl])=>`<button type="button" class="btn btn-sm" style="min-height:25px;padding:1px 8px;font-size:11px" data-action="d514" data-a0="${esc(id)}">${lbl}</button>`).join('')}</div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm btn-warm" data-action="d92">+ Drum Track</button><button type="button" class="btn btn-sm btn-soft" data-action="d93">+ Synth Track</button><button type="button" class="btn btn-sm" data-action="d94">🎲 Randomize</button></div></div>${buildStudioMixerHtml(false)}${buildMultiTrackGridHtml(false)}<div class="grid-2"><div class="kpi" style="gap:9px"><div class="between"><span class="card-title">🥁 Pro Drum Machine (${Object.keys(DRUM_KITS).length} Studio Kits)</span><select class="select" style="width:180px;min-height:28px;padding:2px 8px;font-size:12px" data-on-change="d515">${Object.values(DRUM_KITS).map(k=>`<option value="${k.id}" ${state.audio.drumKitId===k.id?'selected':''}>${k.icon} ${k.name}</option>`).join('')}</select></div><div class="drum-pad-grid">${DRUM_PIECES.map(p=>`<button type="button" class="drum-pad" data-dpad="${p.id}" data-on-pointerdown="d98" data-pd0="${esc(p.id)}"><span>${p.icon} ${p.name}</span><span class="mono" style="font-size:10px;opacity:.65">${p.short}</span></button>`).join('')}</div></div><div class="kpi" style="gap:9px"><div class="between"><span class="card-title">🎹 Pro Synth Rack (${Object.keys(SYNTH_VOICES).length} Instruments)</span><div class="row" style="gap:4px"><select class="select" style="width:128px;min-height:28px;padding:2px 6px;font-size:11.5px" data-on-change="d516">${Object.entries(SCALES).map(([k,v])=>`<option value="${k}" ${state.audio.scaleId===k?'selected':''}>${v.name}</option>`).join('')}</select><select class="select" style="width:76px;min-height:28px;padding:2px 5px;font-size:11.5px" data-on-change="d517"><option value="single" ${(state.audio.chordMode||'single')==='single'?'selected':''}>Single</option><option value="triad" ${state.audio.chordMode==='triad'?'selected':''}>Chord</option><option value="seventh" ${state.audio.chordMode==='seventh'?'selected':''}>Rich Chord</option></select></div></div><div class="row" style="gap:4px;max-height:76px;overflow-y:auto">${Object.entries(SYNTH_VOICES).map(([k,v])=>`<button type="button" class="btn btn-sm ${state.audio.voiceId===k?'btn-primary':''}" style="min-height:25px;padding:1px 7px;font-size:11px" data-action="d518" data-a0="${esc(k)}" data-a1="${esc(k)}">${v.name}</button>`).join('')}</div><div class="pad-grid">${sc.labels.map((l,i)=>`<button type="button" class="synth-pad" data-spad="${i}" data-on-pointerdown="d102" data-pd0="${i}"><span>${l}</span><span class="mono" style="font-size:10px;opacity:.65">${'ASDFGHJK'[i]}</span></button>`).join('')}</div><div class="grid-4" style="gap:8px;font-size:11px"><div><div class="between"><span>Voice Vol</span><b class="mono" data-active-synth-vol-lbl="1" data-vvol-lbl="${state.audio.voiceId||'rhodes'}">${Math.round(getSynthVoiceVol(state.audio.voiceId||'rhodes')*100)}%</b></div><input type="range" data-active-synth-vol-slider="1" data-vvol-slider="${state.audio.voiceId||'rhodes'}" min="0" max="1.5" step="0.02" value="${getSynthVoiceVol(state.audio.voiceId||'rhodes')}" data-on-input="d101" title="Individual volume for ${(SYNTH_VOICES[state.audio.voiceId]||SYNTH_VOICES.rhodes).name}"></div><div><div class="between"><span>Octave</span><b class="mono">${(state.audio.synthOctave||0)>=0?'+'+(state.audio.synthOctave||0):state.audio.synthOctave}</b></div><input type="range" min="-2" max="2" step="1" value="${state.audio.synthOctave||0}" data-on-input="d519"></div><div><div class="between"><span>Filter</span><b class="mono">${state.audio.synthCutPct||100}%</b></div><input type="range" min="30" max="150" step="5" value="${state.audio.synthCutPct||100}" data-on-input="d520"></div><div><div class="between"><span>Space Delay</span><b class="mono">${state.audio.synthSpacePct||28}%</b></div><input type="range" min="0" max="100" step="5" value="${state.audio.synthSpacePct||28}" data-on-input="d521"></div></div></div></div><details style="padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--border)"><summary style="cursor:pointer;font-size:12px;font-weight:800">🌿 Optional Manual Soundscapes (Off by Default — Move Sliders to Layer)</summary><div class="grid-3 mt-10" style="gap:9px">${MIX_LAYERS.map(ml=>{const v=state.audio.mix[ml.id]||0;return `<div class="item-row" style="flex-direction:column;align-items:stretch;gap:7px;${v>0.01?'border-color:var(--accent);background:var(--accent-soft);':''}"><div class="between" style="font-size:12.5px;font-weight:700"><span>${ml.icon} ${ml.name}</span><span class="mono" data-mix-lbl="${esc(ml.id)}" style="font-size:11px">${Math.round(v*100)}%</span></div><input type="range" data-mix-slider="${esc(ml.id)}" min="0" max="1" step="0.05" value="${v}" data-on-input="d522" data-in0="${esc(ml.id)}"></div>`;}).join('')}</div></details></div>`:`<div class="stack" style="gap:15px"><div class="grid-2"><div class="kpi" style="gap:10px"><div class="between"><span class="card-title">🔊 Volume Boost &amp; Clarity${gentleHelpBtn('audio_boost')}</span><span class="badge b-green">Sound Protection ON</span></div><div><div class="between" style="font-size:12px;margin-bottom:4px"><span>Input Level</span><b class="mono" id="preampLbl">${(state.audio.preampDb>=0?'+':'')+state.audio.preampDb} dB</b></div><input type="range" data-preamp-slider="1" min="-12" max="18" step="1" value="${state.audio.preampDb}" data-on-input="d523"></div><div><div class="between" style="font-size:12px;margin-bottom:4px"><span>Volume Boost (up to 400%)</span><b class="mono" id="ampBoostLbl">${state.audio.ampBoostPct}%</b></div><input type="range" data-amp-boost-slider="1" min="50" max="400" step="10" value="${state.audio.ampBoostPct}" data-on-input="d524"></div><div><div class="between" style="font-size:11px;color:var(--text-muted);margin-bottom:3px"><span>Output Level</span><span class="mono" data-total-gain-lbl="1">${state.audio.ampBoostPct}% (${getTotalAudioGainDb()>=0?'+':''}${getTotalAudioGainDb()} dB)</span></div><div class="amp-meter-bar"><div class="amp-meter-fill" id="ampMeterFill" style="width:${ampPctVisual}%;"></div></div><div id="audioSplWarnBox" class="v91-spl-warn mt-10" style="display:${getTotalAudioGainDb()>6?'flex':'none'};"><span>🎧 Safe Listening Notice: Total boost is <b data-spl-db="1">+${getTotalAudioGainDb()} dB</b> — lower headphone volume to protect hearing (WHO/ITU guidance).</span><button type="button" class="btn btn-sm" data-action="d525">Reset Safe 0 dB</button></div></div><div class="between" style="font-size:11.8px"><span>Extra Headroom</span><div class="row" style="gap:4px">${[0,2,4,6].map(db=>`<button type="button" class="btn btn-sm ${(Number(state.audio.widebandDb)||0)===db?'btn-primary':''}" style="min-height:24px;padding:1px 7px;font-size:10.8px" data-action="d526" data-a0="${db}">+${db}dB</button>`).join('')}</div></div><div class="grid-3" style="gap:8px;font-size:11.2px"><div><div class="between"><span>Vocal Clarity</span><b class="mono" id="presLbl">${(Number(state.audio.presenceDb)||0)>=0?'+':''}${(Number(state.audio.presenceDb)||0).toFixed(1)} dB</b></div><input type="range" min="-6" max="9" step="0.5" value="${Number(state.audio.presenceDb)||0}" data-on-input="d527"></div><div><div class="between"><span>Brightness</span><b class="mono" id="clarLbl">${Number(state.audio.clarityPct)||0}%</b></div><input type="range" min="0" max="100" step="5" value="${Number(state.audio.clarityPct)||0}" data-on-input="d528"></div><div><div class="between"><span>Sound Width</span><b class="mono" id="widthLbl">${Number(state.audio.stereoWidth)||100}%</b></div><input type="range" min="50" max="160" step="5" value="${Number(state.audio.stereoWidth)||100}" data-on-input="d529"></div></div><div class="row" style="gap:5px"><button type="button" class="btn btn-sm ${state.audio.loudness?'btn-primary':''}" data-action="d530">✨ Rich Sound: ${state.audio.loudness?'ON':'OFF'}</button><button type="button" class="btn btn-sm ${state.audio.agcEnabled!==false?'btn-indigo':''}" data-action="d531" title="Smoothly lifts weak & distant broadcasts while preventing harsh peaks">📡 Auto Level: ${state.audio.agcEnabled!==false?'ON':'OFF'}</button><button type="button" class="btn btn-sm ${state.audio.limiter?'btn-soft':''}" data-action="d532">🛡️ Distortion Guard: ${state.audio.limiter?'ON':'OFF'}</button></div></div><div class="kpi" style="gap:10px"><div class="between"><span class="card-title">🎵 Listening Clarity Profile${gentleHelpBtn('audio_clarity')}</span><span class="badge b-accent">Active</span></div><div class="stack" style="gap:5px">${Object.values(BANDWIDTH_PROFILES).map(bp=>`<button type="button" class="item-row" style="width:100%;padding:7px 10px;text-align:left;${state.audio.bandwidth===bp.id?'border-color:var(--accent);background:var(--accent-soft);':''}" data-action="d533" data-a0="${esc(bp.id)}"><span style="font-size:12px"><b>${esc(bp.label)}</b><div style="font-size:10.8px;color:var(--text-muted)">${esc(bp.desc)}</div></span><span class="badge ${state.audio.bandwidth===bp.id?'b-accent':'b-muted'}">${state.audio.bandwidth===bp.id?'Active':'Select'}</span></button>`).join('')}</div></div></div><div class="kpi" style="gap:10px"><div class="between"><div><div class="card-title">🎛️ 10-Band Equaliser${gentleHelpBtn('audio_eq10')}</div><div class="card-sub">Studio-grade mastering at your fingertips — tailor deep bass, vocal presence, stereo width, and air to your exact ears.</div></div><div class="row" style="gap:4px">${Object.entries(EQ10_PRESETS).map(([k,p])=>`<button type="button" class="btn btn-sm ${state.audio.eqPreset===k?'btn-primary':''}" style="min-height:26px;padding:2px 8px;font-size:11px" data-action="d534" data-a0="${esc(k)}">${p.name}</button>`).join('')}</div></div><div class="eq10-grid">${EQ10_LABELS.map((lbl,i)=>{const v=(state.audio.eq10&&state.audio.eq10[i])||0;return `<div class="eq10-col"><span class="mono" id="eq10Lbl_${i}" style="font-size:10.5px;font-weight:800;color:var(--accent)">${(v>0?'+':'')+v}</span><input type="range" min="-12" max="12" step="1" value="${v}" data-on-input="d535" data-in0="${i}" aria-label="${lbl}"><span class="mono" style="font-size:10px;color:var(--text-muted)">${lbl}</span></div>`;}).join('')}</div><div class="grid-3" style="gap:10px"><div><div class="between" style="font-size:11.5px"><span>Deep Bass</span><b class="mono">${(state.audio.subGain>0?'+':'')+(state.audio.subGain||0)}</b></div><input type="range" min="-12" max="12" step="1" value="${state.audio.subGain||0}" data-on-input="d536"></div><div><div class="between" style="font-size:11.5px"><span>Crisp Treble</span><b class="mono">${(state.audio.airGain>0?'+':'')+(state.audio.airGain||0)}</b></div><input type="range" min="-12" max="12" step="1" value="${state.audio.airGain||0}" data-on-input="d537"></div><div><div class="between" style="font-size:11.5px"><span>Left / Right Balance</span><b class="mono">${state.audio.balance||0}</b></div><input type="range" min="-100" max="100" step="5" value="${state.audio.balance||0}" data-on-input="d538"></div></div></div></div>`}</section></div>`;}
let _lastRenderedTab='';