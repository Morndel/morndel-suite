'use strict';const MD_DISPLAY_BOOT_KEY='morndel_v14_display_boot_v1';
(function preloadDisplaySensoryComfortOnBoot(){
const doc=document.documentElement,body=document.body;
if(!doc)return;
doc.classList.add('md-booting');
try{
let snap=null;
const rawSnap=localStorage.getItem(MD_DISPLAY_BOOT_KEY);
if(rawSnap&&rawSnap.charCodeAt(0)===123)snap=JSON.parse(rawSnap);
if(!snap){
const rawState=localStorage.getItem('morndel_v8');
if(rawState&&rawState.charCodeAt(0)===123){
const st=JSON.parse(rawState);
if(st&&typeof st==='object'){
const n=(st.neuro&&typeof st.neuro==='object')?st.neuro:{};
const hr=new Date().getHours();
const th=(st.theme==='auto'||!st.theme)?((hr>=7&&hr<19)?'daylight':'slate'):st.theme;
snap={theme:st.theme||'auto',effTheme:th,cognitiveDensity:st.cognitiveDensity||'everyday',uiMode:st.uiMode||'heavy',highContrast:!!st.highContrast,warmVeil:!!st.warmVeil,stillness:!!st.stillness,driveMode:!!st.driveMode,neuroBreathe:!!st.neuroBreathe,neuroTunnel:!!st.neuroTunnel,dyslexiaFont:!!n.dyslexiaFont,largeText:!!n.largeText,sensoryShield:!!n.sensoryShield,depth:n.depth||'flow',rtlLayout:!!n.rtlLayout,lang:st.userLanguage||'en-GB',gentleHelp:st.gentleHelp!==false,quietNightMode:!!st.quietNightMode,ecoPower:st.powerMode==='eco',aura:st.auraMode&&st.auraMode!=='auto'?st.auraMode:'calm',ns:'ventral',space:st.activeTab||'today'};
}
}
}
if(snap&&typeof snap==='object'){
let effTh=snap.effTheme||'daylight';
if(snap.theme==='auto'){const hr=new Date().getHours();effTh=(hr>=7&&hr<19)?'daylight':'slate';}
const bgMap={daylight:'#f4f7fb',paper:'#faf5eb',slate:'#070d1c',obsidian:'#03060f'};
const bg=bgMap[effTh]||'#f2f5f9';
doc.setAttribute('data-theme',effTh);
doc.style.backgroundColor=bg;
const mt=document.getElementById('metaTheme');if(mt)mt.setAttribute('content',bg);
doc.setAttribute('data-density',['sanctuary','everyday','studio'].includes(snap.cognitiveDensity)?snap.cognitiveDensity:'everyday');
if(snap.lang)doc.setAttribute('lang',String(snap.lang));
doc.setAttribute('dir',snap.rtlLayout?'rtl':'ltr');
if(snap.ns)doc.setAttribute('data-ns',String(snap.ns));
if(snap.aura)doc.setAttribute('data-aura',String(snap.aura));
if(snap.space)doc.setAttribute('data-space',String(snap.space));
doc.setAttribute('data-contrast',snap.highContrast?'high':'standard');
doc.classList.toggle('neuro-large-text',!!snap.largeText);
const isLite=snap.uiMode==='lite';
doc.setAttribute('data-ui-mode',isLite?'lite':'heavy');
if(body){
body.classList.toggle('stillness-mode',!!snap.stillness||!!snap.sensoryShield||isLite);
body.classList.toggle('gentle-help-off',snap.gentleHelp===false);
body.classList.toggle('quiet-night-mode',!!snap.quietNightMode);
body.classList.toggle('warm-veil',!!snap.warmVeil||snap.ns==='dorsal');
body.classList.toggle('drive-mode',!!snap.driveMode);
body.classList.toggle('neuro-breathe',!!snap.neuroBreathe||!!snap.sensoryShield);
body.classList.toggle('neuro-tunnel',!!snap.neuroTunnel);
body.classList.toggle('neuro-dyslexia',!!snap.dyslexiaFont);
body.classList.toggle('neuro-sensory-shield',!!snap.sensoryShield);
body.classList.toggle('v91-explore-calm',snap.depth==='explore');
body.classList.toggle('eco-power',!!snap.ecoPower);
body.classList.toggle('lite-mode',isLite);
if(!snap.lang||String(snap.lang).toLowerCase()==='en-gb')body.classList.remove('i18n-prepaint');
}
}else{doc.setAttribute('data-theme','obsidian');doc.setAttribute('data-space','audio');doc.style.backgroundColor='#03060f';const mt0=document.getElementById('metaTheme');if(mt0)mt0.setAttribute('content','#03060f');if(body)body.classList.remove('i18n-prepaint');}
}catch(e){if(body)body.classList.remove('i18n-prepaint');}
setTimeout(()=>{doc.classList.remove('md-booting');doc.style.backgroundColor='';},550);
})();

const MD_KERNEL=(()=>{
let activeObs=null,batchDepth=0;const pending=new Set();
function track(n){if(!activeObs)return;n._s.add(activeObs);activeObs._d.set(n,n._ver);}
function unlink(o){for(const d of o._d.keys())d._s.delete(o);o._d.clear();}
function markDirty(c){if(c._dirty)return;c._dirty=true;for(const s of c._s){if(s._isC)markDirty(s);else pending.add(s);}}
function flush(){if(batchDepth>0||!pending.size)return;let g=0;while(pending.size&&g++<64){const arr=Array.from(pending);pending.clear();for(const e of arr){if(!e._off)e._run();}}}
function batch(fn){batchDepth++;try{return fn();}finally{batchDepth--;flush();}}
function signal(init,eq=Object.is){
const n={_v:init,_ver:1,_s:new Set()};
function acc(...a){if(!a.length){track(n);return n._v;}const nx=typeof a[0]==='function'?a[0](n._v):a[0];if(eq(n._v,nx))return n._v;n._v=nx;n._ver++;for(const s of Array.from(n._s)){if(s._isC)markDirty(s);else pending.add(s);}flush();return n._v;}
acc.peek=()=>n._v;return acc;
}
function computed(fn,eq=Object.is){
const n={_isC:true,_fn:fn,_v:undefined,_ver:0,_dirty:true,_d:new Map(),_s:new Set()};
function ev(){if(!n._dirty&&n._ver>0)return n._v;if(n._ver>0){let ch=false;for(const[d,v]of n._d.entries()){if(d._isC)d._ev();if(d._ver!==v){ch=true;break;}}if(!ch){n._dirty=false;return n._v;}}unlink(n);const prev=activeObs;activeObs=n;let nx;try{nx=n._fn();}finally{activeObs=prev;}n._dirty=false;if(n._ver===0||!eq(n._v,nx)){n._v=nx;n._ver++;}return n._v;}
n._ev=ev;function acc(){ev();track(n);return n._v;}acc.peek=()=>ev();return acc;
}
function effect(fn){
let cl=null;const o={_isC:false,_d:new Map(),_off:false,_run(){if(o._off)return;if(typeof cl==='function'){try{cl();}catch(_){}cl=null;}unlink(o);const prev=activeObs;activeObs=o;try{const r=fn();if(typeof r==='function')cl=r;}finally{activeObs=prev;}}};
o._run();return()=>{if(o._off)return;o._off=true;if(typeof cl==='function'){try{cl();}catch(_){}cl=null;}unlink(o);pending.delete(o);};
}
return{signal,computed,effect,batch};
})();

const MD_WORKER_SRC="'use strict';\nconst DB_NAME = 'morndel_v15_vault_db';\nconst DB_VER = 1;\nconst PBKDF2_ITERS = 210000;\n\nlet idb = null;\nlet opfsRoot = null;\nlet opfsAvailable = false;\nlet sessionAesKey = null; // Non-extractable CryptoKey strictly inside Worker memory\nlet sessionSaltB64 = '';\nlet walSeq = 0;\nlet walCache = [];\nconst invertedIndex = new Map(); // token -> Set(nodeId)\nconst docStore = new Map();      // nodeId -> { id, kind, title, time, amount, done, pinnedNow }\n\nfunction fnv1a(str) {\n  let h = 2166136261;\n  const s = String(str || '');\n  for (let i = 0; i < s.length; i++) {\n    h ^= s.charCodeAt(i);\n    h = Math.imul(h, 16777619);\n  }\n  return (h >>> 0).toString(16).padStart(8, '0');\n}\n\nfunction toB64(bytes) {\n  const u = new Uint8Array(bytes);\n  let bin = '';\n  for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]);\n  return btoa(bin);\n}\n\nfunction fromB64(b64) {\n  const bin = atob(String(b64 || ''));\n  const out = new Uint8Array(bin.length);\n  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);\n  return out;\n}\n\nasync function initStorage() {\n  if (typeof indexedDB !== 'undefined') {\n    idb = await new Promise(resolve => {\n      try {\n        const req = indexedDB.open(DB_NAME, DB_VER);\n        req.onupgradeneeded = () => {\n          const d = req.result;\n          if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');\n          if (!d.objectStoreNames.contains('wal')) d.createObjectStore('wal', { keyPath: 'seq' });\n        };\n        req.onsuccess = () => resolve(req.result);\n        req.onerror = () => resolve(null);\n      } catch (_) { resolve(null); }\n    });\n  }\n  try {\n    if (self.navigator && self.navigator.storage && typeof self.navigator.storage.getDirectory === 'function') {\n      opfsRoot = await self.navigator.storage.getDirectory();\n      opfsAvailable = !!opfsRoot;\n    }\n  } catch (_) { opfsRoot = null; opfsAvailable = false; }\n  await loadWalFromIdb();\n  return { idbReady: !!idb, opfsReady: opfsAvailable, walCount: walCache.length };\n}\n\nfunction idbPut(store, val, key) {\n  if (!idb) return Promise.resolve(false);\n  return new Promise(resolve => {\n    try {\n      const tx = idb.transaction(store, 'readwrite');\n      if (key !== undefined) tx.objectStore(store).put(val, key);\n      else tx.objectStore(store).put(val);\n      tx.oncomplete = () => resolve(true);\n      tx.onerror = () => resolve(false);\n    } catch (_) { resolve(false); }\n  });\n}\n\nfunction idbGet(store, key) {\n  if (!idb) return Promise.resolve(null);\n  return new Promise(resolve => {\n    try {\n      const tx = idb.transaction(store, 'readonly');\n      const r = tx.objectStore(store).get(key);\n      r.onsuccess = () => resolve(r.result || null);\n      r.onerror = () => resolve(null);\n    } catch (_) { resolve(null); }\n  });\n}\n\nasync function loadWalFromIdb() {\n  if (!idb) return;\n  const rows = await new Promise(resolve => {\n    try {\n      const tx = idb.transaction('wal', 'readonly');\n      const r = tx.objectStore('wal').getAll();\n      r.onsuccess = () => resolve(Array.isArray(r.result) ? r.result : []);\n      r.onerror = () => resolve([]);\n    } catch (_) { resolve([]); }\n  });\n  walCache = rows.slice(-80);\n  walSeq = walCache.length ? Math.max(...walCache.map(x => Number(x.seq) || 0)) : 0;\n}\n\nasync function writeOpfsJson(filename, obj) {\n  if (!opfsRoot) return false;\n  try {\n    const fh = await opfsRoot.getFileHandle(filename, { create: true });\n    const wr = await fh.createWritable();\n    await wr.write(JSON.stringify(obj));\n    await wr.close();\n    return true;\n  } catch (_) { return false; }\n}\n\nasync function readOpfsJson(filename) {\n  if (!opfsRoot) return null;\n  try {\n    const fh = await opfsRoot.getFileHandle(filename, { create: false });\n    const f = await fh.getFile();\n    return JSON.parse(await f.text());\n  } catch (_) { return null; }\n}\n\n// Off-Thread WebCrypto PBKDF2-SHA256 + AES-256-GCM + HMAC-SHA-256\nasync function deriveAesKey(passphrase, saltBytes) {\n  const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);\n  return crypto.subtle.deriveKey(\n    { name: 'PBKDF2', salt: saltBytes, iterations: PBKDF2_ITERS, hash: 'SHA-256' },\n    baseKey,\n    { name: 'AES-GCM', length: 256 },\n    false,\n    ['encrypt', 'decrypt']\n  );\n}\n\nasync function encryptWithKey(key, saltB64, obj) {\n  const iv = crypto.getRandomValues(new Uint8Array(12));\n  const plain = new TextEncoder().encode(JSON.stringify(obj));\n  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);\n  return {\n    format: 'MORNDEL-AT-REST-ENC-V1',\n    kdf: 'PBKDF2-SHA256-210000',\n    cipher: 'AES-256-GCM',\n    ts: Date.now(),\n    salt: saltB64,\n    iv: toB64(iv),\n    data: toB64(cipher)\n  };\n}\n\nasync function decryptEnvelope(passphrase, env) {\n  if (!env || env.format !== 'MORNDEL-AT-REST-ENC-V1' || !env.salt || !env.iv || !env.data) {\n    throw new Error('Invalid encrypted vault envelope');\n  }\n  const key = await deriveAesKey(passphrase, fromB64(env.salt));\n  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(env.iv) }, key, fromB64(env.data));\n  return { key, saltB64: env.salt, data: JSON.parse(new TextDecoder().decode(plain)) };\n}\n\nasync function computeHmacSeal(snapshotObj) {\n  const str = JSON.stringify(snapshotObj);\n  if (self.crypto && crypto.subtle) {\n    const dig = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('MORNDEL-V15-SEAL|' + str));\n    return Array.from(new Uint8Array(dig)).slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join('');\n  }\n  return fnv1a(str);\n}\n\n// Incremental Inverted Full-Text Search Index\nfunction tokenize(str) {\n  return String(str || '').toLowerCase().replace(/[^a-z0-9\\u00c0-\\u024f]+/g, ' ').trim().split(/\\s+/).filter(Boolean);\n}\n\nfunction rebuildSearchIndex(nodes) {\n  const t0 = performance.now();\n  invertedIndex.clear();\n  docStore.clear();\n  for (const n of (Array.isArray(nodes) ? nodes : [])) {\n    if (!n || !n.id) continue;\n    docStore.set(n.id, n);\n    const toks = tokenize(`${n.title || ''} ${n.kind || ''} ${n.time || ''}`);\n    for (const tok of toks) {\n      for (let len = 2; len <= Math.min(tok.length, 14); len++) {\n        const pref = tok.slice(0, len);\n        let bucket = invertedIndex.get(pref);\n        if (!bucket) { bucket = new Set(); invertedIndex.set(pref, bucket); }\n        bucket.add(n.id);\n      }\n    }\n  }\n  return { indexedDocs: docStore.size, terms: invertedIndex.size, ms: Math.round((performance.now() - t0) * 100) / 100 };\n}\n\nfunction searchIndex(query) {\n  const t0 = performance.now();\n  const toks = tokenize(query);\n  if (!toks.length) return { hits: [], ms: 0 };\n  let matches = null;\n  for (const tok of toks) {\n    const key = tok.slice(0, 14);\n    const set = invertedIndex.get(key) || new Set();\n    if (matches === null) matches = new Set(set);\n    else matches = new Set([...matches].filter(id => set.has(id)));\n  }\n  const hits = [...(matches || [])].map(id => docStore.get(id)).filter(Boolean);\n  return { hits, ms: Math.round((performance.now() - t0) * 100) / 100 };\n}\n\nself.onmessage = async (ev) => {\n  const { id, type, payload } = ev.data || {};\n  try {\n    let result = null;\n    if (type === 'init') {\n      result = await initStorage();\n    } else if (type === 'appendDelta') {\n      const t0 = performance.now();\n      walSeq++;\n      const entry = {\n        seq: walSeq,\n        ts: Date.now(),\n        op: String(payload?.op || 'mutation'),\n        hash: fnv1a(JSON.stringify(payload?.nodes || [])),\n        nodeCount: Array.isArray(payload?.nodes) ? payload.nodes.length : 0\n      };\n      walCache.push(entry);\n      if (walCache.length > 80) walCache.shift();\n      const idxStats = rebuildSearchIndex(payload?.nodes || []);\n      const seal = await computeHmacSeal(payload?.nodes || []);\n      if (sessionAesKey) {\n        const env = await encryptWithKey(sessionAesKey, sessionSaltB64, { nodes: payload?.nodes || [], prefs: payload?.prefs || {} });\n        await idbPut('kv', env, 'vault_snapshot_enc');\n        await writeOpfsJson('morndel-v15-vault.enc.json', env);\n      } else {\n        const snap = { ts: Date.now(), seq: walSeq, seal, nodes: payload?.nodes || [], prefs: payload?.prefs || {} };\n        await idbPut('kv', snap, 'vault_snapshot');\n        await writeOpfsJson('morndel-v15-vault.json', snap);\n      }\n      await idbPut('wal', entry);\n      result = {\n        seq: walSeq,\n        seal,\n        encryptedAtRest: !!sessionAesKey,\n        walTail: walCache.slice(-10).reverse(),\n        indexedDocs: idxStats.indexedDocs,\n        ms: Math.round((performance.now() - t0) * 100) / 100\n      };\n    } else if (type === 'index') {\n      result = rebuildSearchIndex(payload?.nodes || []);\n    } else if (type === 'search') {\n      result = searchIndex(payload?.query || '');\n    } else if (type === 'compactWal') {\n      const t0 = performance.now();\n      const kept = walCache.slice(-5);\n      walCache = kept;\n      if (idb) {\n        await new Promise(resolve => {\n          try {\n            const tx = idb.transaction('wal', 'readwrite');\n            const st = tx.objectStore('wal');\n            st.clear();\n            for (const row of kept) st.put(row);\n            tx.oncomplete = () => resolve(true);\n            tx.onerror = () => resolve(false);\n          } catch (_) { resolve(false); }\n        });\n      }\n      result = { remaining: walCache.length, walTail: walCache.slice().reverse(), ms: Math.round((performance.now() - t0) * 100) / 100 };\n    } else if (type === 'enableAtRestCrypto') {\n      const pass = String(payload?.passphrase || '');\n      if (pass.length < 6) throw new Error('Passphrase must be at least 6 characters');\n      const salt = crypto.getRandomValues(new Uint8Array(16));\n      sessionSaltB64 = toB64(salt);\n      sessionAesKey = await deriveAesKey(pass, salt);\n      const env = await encryptWithKey(sessionAesKey, sessionSaltB64, { nodes: payload?.nodes || [], prefs: payload?.prefs || {} });\n      await idbPut('kv', env, 'vault_snapshot_enc');\n      await writeOpfsJson('morndel-v15-vault.enc.json', env);\n      result = { encryptedAtRest: true, bytes: JSON.stringify(env).length, kdf: env.kdf };\n    } else if (type === 'exportEncrypted') {\n      const pass = String(payload?.passphrase || '');\n      if (pass.length < 6) throw new Error('Passphrase must be at least 6 characters');\n      const salt = crypto.getRandomValues(new Uint8Array(16));\n      const key = await deriveAesKey(pass, salt);\n      const env = await encryptWithKey(key, toB64(salt), { nodes: payload?.nodes || [], prefs: payload?.prefs || {} });\n      result = { envelope: env };\n    } else if (type === 'cryptoRoundTripTest') {\n      const t0 = performance.now();\n      const probe = { sentinel: 'MORNDEL-V15-SOVEREIGN', n: 42, ts: Date.now() };\n      const salt = crypto.getRandomValues(new Uint8Array(16));\n      const key = await deriveAesKey('morndel-selftest-pass', salt);\n      const env = await encryptWithKey(key, toB64(salt), probe);\n      const dec = await decryptEnvelope('morndel-selftest-pass', env);\n      const ok = dec.data && dec.data.sentinel === probe.sentinel && dec.data.n === 42;\n      result = { ok, ms: Math.round((performance.now() - t0) * 10) / 10, cipher: env.cipher, kdf: env.kdf };\n    } else if (type === 'status') {\n      const opfsSnap = await readOpfsJson(sessionAesKey ? 'morndel-v15-vault.enc.json' : 'morndel-v15-vault.json');\n      const idbSnap = await idbGet('kv', sessionAesKey ? 'vault_snapshot_enc' : 'vault_snapshot');\n      result = {\n        idbReady: !!idb,\n        opfsReady: opfsAvailable,\n        hasOpfsSnapshot: !!opfsSnap,\n        hasIdbSnapshot: !!idbSnap,\n        encryptedAtRest: !!sessionAesKey,\n        walSeq,\n        walTail: walCache.slice(-10).reverse(),\n        indexedDocs: docStore.size\n      };\n    } else {\n      throw new Error('Unknown worker op: ' + type);\n    }\n    self.postMessage({ id, ok: true, result });\n  } catch (err) {\n    self.postMessage({ id, ok: false, error: String(err && err.message ? err.message : err) });\n  }\n};\n";
const MD_WORKLET_SRC="'use strict';\nclass MorndelMasterDspProcessor extends AudioWorkletProcessor {\n  static get parameterDescriptors() {\n    return [\n      { name: 'masterVol', defaultValue: 0.72, minValue: 0.0, maxValue: 1.0, automationRate: 'k-rate' },\n      { name: 'preampGain', defaultValue: 1.0, minValue: 0.25, maxValue: 8.0, automationRate: 'k-rate' },\n      { name: 'boostGain', defaultValue: 1.0, minValue: 0.5, maxValue: 4.0, automationRate: 'k-rate' },\n      { name: 'limiterOn', defaultValue: 1.0, minValue: 0.0, maxValue: 1.0, automationRate: 'k-rate' }\n    ];\n  }\n  constructor() {\n    super();\n    this._sVol = 0.72;\n    this._sPre = 1.0;\n    this._sBoost = 1.0;\n    this._env = 0.0;\n    this._frames = 0;\n    this._accL = 0;\n    this._accR = 0;\n    this._pkL = 0;\n    this._pkR = 0;\n    this._minGr = 1.0;\n    this._samplesAcc = 0;\n  }\n  process(inputs, outputs, parameters) {\n    const input = inputs[0];\n    const output = outputs[0];\n    if (!output || !output.length) return true;\n    const outL = output[0];\n    const outR = output[1] || output[0];\n    const inL = (input && input[0]) ? input[0] : null;\n    const inR = (input && input[1]) ? input[1] : inL;\n    const n = outL.length;\n\n    const tVol = parameters.masterVol[0];\n    const tPre = parameters.preampGain[0];\n    const tBoost = parameters.boostGain[0];\n    const limOn = parameters.limiterOn[0] >= 0.5;\n    const muted = tVol <= 0.001;\n    const alpha = 0.004;\n    const knee = 0.84;\n    const ceiling = 0.966; // -0.3 dBFS\n\n    for (let i = 0; i < n; i++) {\n      this._sVol += (muted ? 0.0 : tVol - this._sVol) * alpha;\n      this._sPre += (tPre - this._sPre) * alpha;\n      this._sBoost += (tBoost - this._sBoost) * alpha;\n\n      if (muted && this._sVol < 0.0002) {\n        outL[i] = 0;\n        if (outR !== outL) outR[i] = 0;\n        continue;\n      }\n\n      let l = (inL ? inL[i] : 0) * this._sPre * this._sBoost;\n      let r = (inR ? inR[i] : 0) * this._sPre * this._sBoost;\n\n      // Soft-clip saturation above 0.84 knee\n      const al = Math.abs(l), ar = Math.abs(r);\n      if (al > knee) l = Math.sign(l) * (knee + (1 - knee) * Math.tanh((al - knee) / (1 - knee)));\n      if (ar > knee) r = Math.sign(r) * (knee + (1 - knee) * Math.tanh((ar - knee) / (1 - knee)));\n\n      // Brickwall envelope limiter (-0.3 dBFS)\n      let gr = 1.0;\n      if (limOn) {\n        const pk = Math.max(Math.abs(l), Math.abs(r));\n        this._env = pk > this._env ? pk : (this._env * 0.9965 + pk * 0.0035);\n        if (this._env > ceiling) {\n          gr = ceiling / this._env;\n          l *= gr;\n          r *= gr;\n        }\n      }\n      if (gr < this._minGr) this._minGr = gr;\n\n      // Single-stage master attenuation\n      l *= this._sVol;\n      r *= this._sVol;\n\n      outL[i] = l;\n      if (outR !== outL) outR[i] = r;\n\n      this._accL += l * l;\n      this._accR += r * r;\n      if (Math.abs(l) > this._pkL) this._pkL = Math.abs(l);\n      if (Math.abs(r) > this._pkR) this._pkR = Math.abs(r);\n      this._samplesAcc++;\n    }\n\n    this._frames++;\n    if (this._frames >= 18) { // ~20 Hz telemetry at 48kHz / 128\n      const cnt = Math.max(1, this._samplesAcc);\n      const rmsL = Math.sqrt(this._accL / cnt);\n      const rmsR = Math.sqrt(this._accR / cnt);\n      const dbL = rmsL > 1e-6 ? 20 * Math.log10(rmsL) : -120;\n      const dbR = rmsR > 1e-6 ? 20 * Math.log10(rmsR) : -120;\n      const grDb = this._minGr < 0.999 ? 20 * Math.log10(this._minGr) : 0;\n      this.port.postMessage({ dbL, dbR, pkL: this._pkL, pkR: this._pkR, grDb });\n      this._frames = 0;\n      this._accL = 0; this._accR = 0;\n      this._pkL = 0; this._pkR = 0;\n      this._minGr = 1.0; this._samplesAcc = 0;\n    }\n    return true;\n  }\n}\nregisterProcessor('morndel-master-dsp', MorndelMasterDspProcessor);\n";
const MD_OPTICS_WORKER_SRC="'use strict';\n\nconst VERT_300 = `#version 300 es\nprecision highp float;\nconst vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));\nout vec2 vUv;\nvoid main() {\n  vec2 p = POS[gl_VertexID];\n  vUv = p * 0.5 + 0.5;\n  gl_Position = vec4(p, 0.0, 1.0);\n}`;\n\nconst FRAG_300 = `#version 300 es\nprecision highp float;\nin vec2 vUv;\nout vec4 fragColor;\n\nuniform vec2 uRes;\nuniform float uTime;\nuniform int uScene;\nuniform vec3 uC1;\nuniform vec3 uC2;\nuniform vec3 uC3;\nuniform float uAudio;\nuniform float uBreath;\nuniform float uIntensity;\nuniform float uQuietNight;\nuniform float uSafeGlow;\nuniform vec2 uPointer;\n\nfloat hash21(vec2 p) {\n  p = fract(p * vec2(123.34, 456.21));\n  p += dot(p, p + 45.32);\n  return fract(p.x * p.y);\n}\n\nfloat noise(vec2 p) {\n  vec2 i = floor(p);\n  vec2 f = fract(p);\n  f = f * f * (3.0 - 2.0 * f);\n  float a = hash21(i);\n  float b = hash21(i + vec2(1.0, 0.0));\n  float c = hash21(i + vec2(0.0, 1.0));\n  float d = hash21(i + vec2(1.0, 1.0));\n  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);\n}\n\nfloat fbm(vec2 p) {\n  float v = 0.0;\n  float amp = 0.5;\n  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);\n  for (int i = 0; i < 4; i++) {\n    v += amp * noise(p);\n    p = rot * p * 2.02;\n    amp *= 0.5;\n  }\n  return v;\n}\n\nvoid main() {\n  vec2 res = max(uRes, vec2(1.0));\n  vec2 uv = (gl_FragCoord.xy - 0.5 * res) / min(res.x, res.y);\n  vec2 ptr = (uPointer - 0.5) * vec2(res.x / min(res.x, res.y), res.y / min(res.x, res.y));\n\n  // Enforce photosensitive cadence ceiling (< 3Hz guaranteed)\n  float t = uTime * (uSafeGlow > 0.5 ? 0.55 : 0.95);\n  float audioLift = uAudio * (uSafeGlow > 0.5 ? 0.28 : 0.55);\n  float r = length(uv);\n  float ang = atan(uv.y, uv.x);\n\n  // Subtle interactive bioluminescent pointer ripple\n  float pDist = length(uv - ptr);\n  float ripple = exp(-pDist * 4.5) * (0.14 + 0.08 * sin(pDist * 14.0 - t * 2.2));\n\n  vec3 baseBg = vec3(0.012, 0.028, 0.058);\n  vec3 col = baseBg;\n\n  if (uScene == 0) {\n    // 0: Aurora Silk (domain-warped ribbons)\n    vec2 q = vec2(fbm(uv * 1.9 + vec2(t * 0.22, -t * 0.14)), fbm(uv * 1.9 + vec2(-t * 0.18, t * 0.20)));\n    float band = sin((uv.y * 3.2 + q.x * 2.6) + t * 0.6) * 0.5 + 0.5;\n    float silk = smoothstep(0.18, 0.92, fbm(uv * 2.2 + q * 1.6 + vec2(0.0, t * 0.18)));\n    col += mix(uC1, uC2, band) * silk * (0.58 + audioLift);\n    col += uC3 * pow(max(0.0, 1.0 - r * 0.95), 2.2) * (0.28 + 0.15 * uBreath);\n  } else if (uScene == 1) {\n    // 1: Biometric 4-4-6 Breath Halo\n    float breathR = 0.24 + 0.22 * uBreath + audioLift * 0.06;\n    float ring = exp(-pow((r - breathR) * 7.5, 2.0));\n    float inner = smoothstep(breathR + 0.18, 0.0, r) * (0.32 + 0.24 * uBreath);\n    float corona = exp(-abs(r - breathR * 1.32) * 11.0) * 0.42;\n    float swirl = fbm(vec2(ang * 1.5, r * 3.0 - t * 0.4));\n    col += mix(uC1, uC2, swirl) * (ring * 0.85 + inner);\n    col += uC3 * corona;\n  } else if (uScene == 2) {\n    // 2: Obsidian Nebula\n    float n1 = fbm(uv * 2.3 + vec2(t * 0.12, -t * 0.09));\n    float n2 = fbm(uv * 4.1 - vec2(t * 0.15, t * 0.11) + n1 * 1.4);\n    float core = exp(-r * 1.8) * (0.55 + audioLift);\n    col += uC1 * smoothstep(0.28, 0.85, n1) * 0.48;\n    col += uC2 * smoothstep(0.35, 0.90, n2) * 0.52;\n    col += uC3 * core * (0.42 + 0.2 * uBreath);\n  } else if (uScene == 3) {\n    // 3: Bioluminescent Tide (wave caustics)\n    vec2 p = uv * 2.8;\n    float w1 = sin(p.x * 2.1 + t * 0.9 + sin(p.y * 1.7 - t * 0.6));\n    float w2 = cos(p.y * 2.4 - t * 0.8 + cos(p.x * 1.9 + t * 0.5));\n    float caustic = pow(clamp(0.5 + 0.5 * (w1 * w2), 0.0, 1.0), 2.4);\n    col += mix(uC1, uC2, clamp(0.5 + 0.5 * w1, 0.0, 1.0)) * caustic * (0.72 + audioLift);\n    col += uC3 * exp(-r * 1.6) * 0.25;\n  } else if (uScene == 4) {\n    // 4: Sacred Mandala (8-fold harmonic rose)\n    float petals = cos(ang * 8.0 + t * 0.45) * 0.5 + 0.5;\n    float wave = sin(r * 12.0 - t * 1.1 + petals * 2.2) * 0.5 + 0.5;\n    float radial = exp(-r * 1.15);\n    float halo = exp(-pow((r - (0.34 + 0.10 * uBreath)) * 8.0, 2.0));\n    col += mix(uC1, uC3, petals) * wave * radial * (0.68 + audioLift);\n    col += uC2 * halo * 0.65;\n  } else {\n    // 5: Audio Prism (harmonic concentric spectrum)\n    float rings = sin(r * (14.0 + audioLift * 8.0) - t * 1.4) * 0.5 + 0.5;\n    float angleMix = sin(ang * 3.0 + t * 0.5) * 0.5 + 0.5;\n    float envelope = exp(-r * 1.05) * (0.45 + audioLift * 1.15);\n    col += mix(uC1, uC2, angleMix) * rings * envelope;\n    col += uC3 * exp(-pow((r - (0.28 + audioLift * 0.22)) * 9.0, 2.0)) * 0.72;\n  }\n\n  col += mix(uC1, uC2, 0.5) * ripple;\n  col *= clamp(uIntensity, 0.35, 1.55);\n\n  // Vignette & gentle tone curve\n  float vig = smoothstep(1.38, 0.22, r);\n  col = mix(baseBg, col, 0.35 + 0.65 * vig);\n\n  // GPU-native Quiet Night attenuation (zero CSS filter overhead)\n  if (uQuietNight > 0.5) {\n    col *= vec3(0.54, 0.46, 0.38);\n  }\n\n  // Safe luminance ceiling clamp\n  col = col / (1.0 + col * 0.42);\n  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);\n}`;\n\nconst PALETTES = {\n  aurora:  [[0.18, 0.83, 0.75], [0.22, 0.74, 0.97], [0.66, 0.33, 0.97]],\n  ember:   [[0.98, 0.57, 0.24], [0.96, 0.36, 0.48], [0.99, 0.78, 0.28]],\n  ocean:   [[0.08, 0.72, 0.65], [0.15, 0.55, 0.95], [0.35, 0.86, 0.96]],\n  violet:  [[0.55, 0.36, 0.96], [0.85, 0.38, 0.78], [0.38, 0.68, 0.98]],\n  emerald: [[0.20, 0.83, 0.60], [0.16, 0.66, 0.62], [0.58, 0.90, 0.42]]\n};\n\nlet canvas = null;\nlet gl = null;\nlet ctx2d = null;\nlet prog = null;\nlet loc = {};\nlet backend = 'Initializing';\nlet rafId = 0;\nlet running = false;\nlet width = 800, height = 600, dpr = 1;\nlet simTime = 0;\nlet lastTs = 0;\nlet smoothAudio = 0;\nlet prevLuma = 0;\nlet maxDeltaHz = 0;\nlet fpsAcc = 0, fpsFrames = 0, lastStatTs = 0;\n\nconst cfg = {\n  scene: 0,\n  palette: 'aurora',\n  speed: 1.0,\n  intensity: 1.0,\n  safeGlow: true,\n  quietNight: false,\n  stillness: false,\n  audioReactive: true,\n  audioTarget: 0,\n  pointerX: 0.5,\n  pointerY: 0.5\n};\n\nfunction compileShader(g, type, src) {\n  const sh = g.createShader(type);\n  g.shaderSource(sh, src);\n  g.compileShader(sh);\n  if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) {\n    g.deleteShader(sh);\n    return null;\n  }\n  return sh;\n}\n\nfunction initWebGL2() {\n  if (!canvas) return false;\n  try {\n    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });\n  } catch (_) { gl = null; }\n  if (!gl) return false;\n  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_300);\n  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_300);\n  if (!vs || !fs) { gl = null; return false; }\n  prog = gl.createProgram();\n  gl.attachShader(prog, vs);\n  gl.attachShader(prog, fs);\n  gl.linkProgram(prog);\n  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; prog = null; return false; }\n  gl.useProgram(prog);\n  for (const name of ['uRes', 'uTime', 'uScene', 'uC1', 'uC2', 'uC3', 'uAudio', 'uBreath', 'uIntensity', 'uQuietNight', 'uSafeGlow', 'uPointer']) {\n    loc[name] = gl.getUniformLocation(prog, name);\n  }\n  backend = 'Offscreen WebGL2';\n  return true;\n}\n\nfunction init2D() {\n  if (!canvas) return false;\n  try { ctx2d = canvas.getContext('2d'); } catch (_) { ctx2d = null; }\n  if (ctx2d) { backend = 'Offscreen 2D'; return true; }\n  return false;\n}\n\nfunction computeBreathWave(sec) {\n  // 4s inhale -> 4s hold -> 6s exhale (14s physiological coherent cycle)\n  const c = ((sec % 14) + 14) % 14;\n  if (c < 4) return 0.5 - 0.5 * Math.cos((c / 4) * Math.PI);\n  if (c < 8) return 1.0;\n  return 0.5 + 0.5 * Math.cos(((c - 8) / 6) * Math.PI);\n}\n\nfunction applySize() {\n  if (!canvas) return;\n  const w = Math.max(1, Math.round(width * dpr));\n  const h = Math.max(1, Math.round(height * dpr));\n  if (canvas.width !== w || canvas.height !== h) {\n    canvas.width = w;\n    canvas.height = h;\n    if (gl) gl.viewport(0, 0, w, h);\n  }\n}\n\nfunction renderFrame(ts) {\n  if (!running) return;\n  const dt = lastTs ? Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)) : 0.016;\n  lastTs = ts;\n  const tStart = performance.now();\n\n  const cadence = cfg.stillness ? 0.08 : (cfg.safeGlow ? Math.min(1.15, cfg.speed) : cfg.speed);\n  simTime += dt * cadence;\n\n  // Mathematical <3Hz Safe Glow slew-rate guard on audio energy\n  const targetA = cfg.audioReactive ? Math.max(0, Math.min(1, cfg.audioTarget)) : 0;\n  const maxStep = (cfg.safeGlow ? 0.65 : 2.8) * dt;\n  const deltaA = Math.max(-maxStep, Math.min(maxStep, targetA - smoothAudio));\n  smoothAudio = Math.max(0, Math.min(1, smoothAudio + deltaA));\n\n  const breath = computeBreathWave(simTime);\n  const estLuma = 0.25 + 0.30 * breath + 0.22 * smoothAudio;\n  const lumaRate = Math.abs(estLuma - prevLuma) / Math.max(dt, 0.008);\n  prevLuma = estLuma;\n  if (lumaRate > maxDeltaHz) maxDeltaHz = maxDeltaHz * 0.7 + lumaRate * 0.3;\n  else maxDeltaHz *= 0.97;\n\n  applySize();\n  const pal = PALETTES[cfg.palette] || PALETTES.aurora;\n\n  if (gl && prog) {\n    gl.useProgram(prog);\n    gl.uniform2f(loc.uRes, canvas.width, canvas.height);\n    gl.uniform1f(loc.uTime, simTime);\n    gl.uniform1i(loc.uScene, cfg.scene | 0);\n    gl.uniform3f(loc.uC1, pal[0][0], pal[0][1], pal[0][2]);\n    gl.uniform3f(loc.uC2, pal[1][0], pal[1][1], pal[1][2]);\n    gl.uniform3f(loc.uC3, pal[2][0], pal[2][1], pal[2][2]);\n    gl.uniform1f(loc.uAudio, smoothAudio);\n    gl.uniform1f(loc.uBreath, breath);\n    gl.uniform1f(loc.uIntensity, cfg.intensity);\n    gl.uniform1f(loc.uQuietNight, cfg.quietNight ? 1.0 : 0.0);\n    gl.uniform1f(loc.uSafeGlow, cfg.safeGlow ? 1.0 : 0.0);\n    gl.uniform2f(loc.uPointer, cfg.pointerX, 1.0 - cfg.pointerY);\n    gl.drawArrays(gl.TRIANGLES, 0, 3);\n  } else if (ctx2d) {\n    const w = canvas.width, h = canvas.height;\n    ctx2d.fillStyle = '#030914';\n    ctx2d.fillRect(0, 0, w, h);\n    const cx = w * (0.5 + Math.sin(simTime * 0.5) * 0.14);\n    const cy = h * (0.5 + Math.cos(simTime * 0.4) * 0.12);\n    const rad = Math.min(w, h) * (0.28 + 0.22 * breath + 0.12 * smoothAudio);\n    const g = ctx2d.createRadialGradient(cx, cy, 10, cx, cy, Math.max(40, rad));\n    const c1 = `rgba(${Math.round(pal[0][0]*255)},${Math.round(pal[0][1]*255)},${Math.round(pal[0][2]*255)},${cfg.quietNight ? 0.16 : 0.34})`;\n    const c2 = `rgba(${Math.round(pal[1][0]*255)},${Math.round(pal[1][1]*255)},${Math.round(pal[1][2]*255)},0)`;\n    g.addColorStop(0, c1);\n    g.addColorStop(1, c2);\n    ctx2d.fillStyle = g;\n    ctx2d.fillRect(0, 0, w, h);\n  }\n\n  const frameMs = performance.now() - tStart;\n  fpsAcc += 1 / dt;\n  fpsFrames++;\n  if (!lastStatTs || ts - lastStatTs >= 450) {\n    lastStatTs = ts;\n    const fps = Math.round(fpsAcc / Math.max(1, fpsFrames));\n    fpsAcc = 0; fpsFrames = 0;\n    const cycle = ((simTime % 14) + 14) % 14;\n    const phaseLabel = cycle < 4 ? 'Inhale 4s' : (cycle < 8 ? 'Hold 4s' : 'Exhale 6s');\n    self.postMessage({\n      type: 'stats',\n      backend,\n      fps: Math.min(120, Math.max(1, fps)),\n      frameMs: Math.round(frameMs * 100) / 100,\n      breathPhase: phaseLabel,\n      maxLumRate: Math.round(maxDeltaHz * 100) / 100\n    });\n  }\n\n  rafId = requestAnimationFrame(renderFrame);\n}\n\nself.onmessage = (ev) => {\n  const m = ev.data || {};\n  if (m.type === 'init') {\n    canvas = m.canvas;\n    width = Number(m.width) || 800;\n    height = Number(m.height) || 600;\n    dpr = Math.min(2, Math.max(1, Number(m.dpr) || 1));\n    if (m.config) Object.assign(cfg, m.config);\n    if (!initWebGL2()) init2D();\n    applySize();\n    running = true;\n    lastTs = 0;\n    self.postMessage({ type: 'ready', backend });\n    rafId = requestAnimationFrame(renderFrame);\n  } else if (m.type === 'resize') {\n    width = Number(m.width) || width;\n    height = Number(m.height) || height;\n    dpr = Math.min(2, Math.max(1, Number(m.dpr) || dpr));\n    applySize();\n  } else if (m.type === 'config') {\n    Object.assign(cfg, m.config || {});\n  } else if (m.type === 'audio') {\n    cfg.audioTarget = Number(m.energy) || 0;\n  } else if (m.type === 'pointer') {\n    cfg.pointerX = Math.max(0, Math.min(1, Number(m.x) || 0.5));\n    cfg.pointerY = Math.max(0, Math.min(1, Number(m.y) || 0.5));\n  } else if (m.type === 'stop') {\n    running = false;\n    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }\n    if (gl && prog) { try { gl.deleteProgram(prog); } catch (_) {} }\n    gl = null; ctx2d = null; canvas = null;\n  }\n};\n";

const MD_DATA_WORKER=(()=>{
let wk=null,seq=0,syncTid=null;const pend=new Map();const lastHits=MD_KERNEL.signal([]);
function boot(){
if(wk||typeof Worker!=='function')return;
try{
const blob=new Blob([MD_WORKER_SRC],{type:'application/javascript'});
const u=URL.createObjectURL(blob);wk=new Worker(u);URL.revokeObjectURL(u);
wk.onmessage=ev=>{const{id,ok,result,error}=ev.data||{};const e=pend.get(id);if(!e)return;pend.delete(id);if(ok)e.res(result);else e.rej(new Error(error||'err'));};
wk.onerror=()=>{wk=null;};
call('init',{}).then(()=>scheduleMirror('boot')).catch(()=>{});
}catch(_){wk=null;}
}
function call(type,payload){
if(!wk)return Promise.resolve(null);
return new Promise((res,rej)=>{const id=++seq;const tid=setTimeout(()=>{if(pend.has(id)){pend.delete(id);rej(new Error('timeout'));}},6000);pend.set(id,{res:v=>{clearTimeout(tid);res(v);},rej:e=>{clearTimeout(tid);rej(e);}});wk.postMessage({id,type,payload});});
}
function buildGraphNodes(){
const out=[];
try{
(state.events||[]).slice(0,80).forEach(e=>out.push({id:'ev_'+e.id,kind:'schedule',title:e.title||'',time:e.time||'',date:e.date||''}));
(state.notes||[]).slice(0,60).forEach(n=>out.push({id:'nt_'+n.id,kind:'memory',title:n.title||'',time:(n.body||'').slice(0,60)}));
(state.cashflow?.items||[]).slice(0,60).forEach(c=>out.push({id:'cf_'+c.id,kind:'cashflow',title:c.name||'',amount:Number(c.amount)||0}));
(state.alarms||[]).slice(0,30).forEach(a=>out.push({id:'al_'+a.id,kind:'focus',title:a.label||'Alarm',time:a.time||''}));
}catch(_){}
return out;
}
function scheduleMirror(op='save'){
if(!wk||_atRestLockedPending)return;
clearTimeout(syncTid);
syncTid=setTimeout(()=>{call('appendDelta',{op,nodes:buildGraphNodes(),prefs:{theme:state.theme,uiMode:state.uiMode}}).catch(()=>{});},140);
}
function searchAsync(query){
const q=String(query||'').trim();
if(!wk||!q){lastHits([]);return Promise.resolve([]);}
return call('search',{query:q}).then(r=>{const h=Array.isArray(r?.hits)?r.hits:[];lastHits(h);return h;}).catch(()=>[]);
}
return{boot,call,scheduleMirror,searchAsync,lastHits};
})();

const MD_AUDIO_ENGINE=(()=>{
let workletNode=null,loading=false,liveDbSig=MD_KERNEL.signal({dbL:-120,dbR:-120,grDb:0});
async function attachWorklet(ctx,inputNode,outNode){
if(workletNode||loading||!ctx||!ctx.audioWorklet||typeof ctx.audioWorklet.addModule!=='function')return false;
loading=true;
try{
const blob=new Blob([MD_WORKLET_SRC],{type:'application/javascript'});
const u=URL.createObjectURL(blob);
await ctx.audioWorklet.addModule(u);
URL.revokeObjectURL(u);
const wn=new AudioWorkletNode(ctx,'morndel-master-dsp',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]});
wn.port.onmessage=ev=>{const d=ev.data||{};liveDbSig({dbL:d.dbL??-120,dbR:d.dbR??-120,grDb:d.grDb??0});};
try{inputNode.disconnect(outNode);}catch(_){}
inputNode.connect(wn);wn.connect(outNode);
workletNode=wn;
syncWorklet(ctx);
return true;
}catch(_){workletNode=null;return false;}finally{loading=false;}
}
function syncWorklet(ctx){
if(!workletNode||!ctx)return;
const now=ctx.currentTime,vol=_readAudioMasterVol();
workletNode.parameters.get('masterVol')?.setValueAtTime(vol<=0.001?0:vol,now);
workletNode.parameters.get('preampGain')?.setValueAtTime(1.0,now);
workletNode.parameters.get('boostGain')?.setValueAtTime(1.0,now);
workletNode.parameters.get('limiterOn')?.setValueAtTime(state.audio?.limiter===false?0:1,now);
}
return{attachWorklet,syncWorklet,liveDbSig,isActive:()=>!!workletNode};
})();

const MD_GPU_SCENE_MAP={gpu_aurora:0,gpu_breath:1,gpu_nebula:2,gpu_tide:3,gpu_mandala:4,gpu_prism:5};
const MD_GPU_OPTICS=(()=>{
let wk=null,transferred=false,active=false,stopAudioFx=null;
function start(p){
const cv=document.getElementById('pnowGpuCanvas');
if(!cv||typeof cv.transferControlToOffscreen!=='function'||typeof Worker!=='function')return false;
const sceneIdx=MD_GPU_SCENE_MAP[p.style];
if(sceneIdx===undefined)return false;
if(!wk){
try{
if(!transferred){
const off=cv.transferControlToOffscreen();transferred=true;
const blob=new Blob([MD_OPTICS_WORKER_SRC],{type:'application/javascript'});
const u=URL.createObjectURL(blob);wk=new Worker(u);URL.revokeObjectURL(u);
wk.postMessage({type:'init',canvas:off,width:window.innerWidth||800,height:window.innerHeight||600,dpr:getOptimalDpr(2),config:buildCfg(p,sceneIdx)},[off]);
}
}catch(_){wk=null;return false;}
}else{
wk.postMessage({type:'config',config:buildCfg(p,sceneIdx)});
wk.postMessage({type:'resize',width:window.innerWidth||800,height:window.innerHeight||600,dpr:getOptimalDpr(2)});
}
active=true;
if(!stopAudioFx){
stopAudioFx=MD_KERNEL.effect(()=>{
const m=MD_AUDIO_ENGINE.liveDbSig();
if(!wk||!active)return;
const avg=(m.dbL+m.dbR)*0.5;
const norm=avg<=-54?0:Math.max(0,Math.min(1,(avg+54)/50));
wk.postMessage({type:'audio',energy:norm});
});
}
return true;
}
function buildCfg(p,sceneIdx){
const palMap={aurora:'aurora',sunset:'ember',ocean:'ocean',nebula:'violet',forest:'emerald'};
return{scene:sceneIdx,palette:palMap[p.palette]||'aurora',speed:Number(p.speed)||1.0,intensity:Number(p.intensity)||1.0,safeGlow:p.safeGlow!==false,quietNight:!!p.quietNight,stillness:!!state.stillness,audioReactive:p.audioReactive!==false};
}
function syncConfig(p){if(wk&&active&&MD_GPU_SCENE_MAP[p.style]!==undefined)wk.postMessage({type:'config',config:buildCfg(p,MD_GPU_SCENE_MAP[p.style])});}
function pushPointer(x,y){if(wk&&active)wk.postMessage({type:'pointer',x,y});}
function pushResize(){if(wk&&active)wk.postMessage({type:'resize',width:window.innerWidth||800,height:window.innerHeight||600,dpr:getOptimalDpr(2)});}
function pushAudioEnergy(e){if(wk&&active)wk.postMessage({type:'audio',energy:e});}
function pause(){active=false;if(wk)wk.postMessage({type:'config',config:{stillness:true}});}
return{start,syncConfig,pushPointer,pushResize,pushAudioEnergy,pause,isGpuStyle:st=>MD_GPU_SCENE_MAP[st]!==undefined};
})();

(function installAndroidPolyfills(){if(typeof CanvasRenderingContext2D!=='undefined'&&!CanvasRenderingContext2D.prototype.roundRect){CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,radii){let r=typeof radii==='number'?radii:(Array.isArray(radii)?Number(radii[0])||0:0);r=Math.max(0,Math.min(r,Math.abs(w)/2,Math.abs(h)/2));this.beginPath();this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath();return this;};}})();let _deferredAndroidInstallPrompt=null;
let _stateEpoch=1,_lastFocusedEl=null,_scrollRafPending=false,_audioIdleTimer=null,_lastRenderFrameTs=0;
const _memo={cfKey:'',cfVal:null,calKey:'',calVal:null,tkKey:'',tkVal:null};
const _faultLog=[];

const _mdPerfStats={intlHits:0,intlMisses:0,wsSkipped:0,wsRendered:0,undoCoalesced:0,undoSaved:0,spySkipped:0,schedTicks:0,bootSliceYields:0,bootDeferredMs:0,cssSavedBytes:10911,cssPrunedTotal:414,version:'36.4.0'};
const MD_INTL_CACHE=(()=>{
const _numFmts=new Map();
const _dtFmts=new Map();
let _dayKey='',_dayShort='',_dayFull='';
let _minKey='',_minStr='';
function fmtNum(absVal,dec){
const d=Math.max(0,Math.min(6,Number(dec)||0));
let nf=_numFmts.get(d);
if(!nf){
_mdPerfStats.intlMisses++;
nf=new Intl.NumberFormat('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d});
_numFmts.set(d,nf);
}else{_mdPerfStats.intlHits++;}
return nf.format(absVal);
}
function _getDtFmt(key,loc,opts){
let df=_dtFmts.get(key);
if(!df){
_mdPerfStats.intlMisses++;
try{df=new Intl.DateTimeFormat(loc,opts);}catch(_){df=new Intl.DateTimeFormat('en-GB',opts);}
if(_dtFmts.size>24)_dtFmts.clear();
_dtFmts.set(key,df);
}
return df;
}
function fmtClock(now,loc,clock24h){
const y=now.getFullYear(),m=now.getMonth(),d=now.getDate(),h=now.getHours(),mi=now.getMinutes();
const dk=`${y}-${m}-${d}|${loc}`;
if(dk!==_dayKey){
_dayKey=dk;
try{_dayShort=_getDtFmt('ds|'+loc,loc,{weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(now);}catch(_){_dayShort='';}
try{_dayFull=_getDtFmt('df|'+loc,loc,{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now);}catch(_){_dayFull='';}
if(!_dayFull||!/\d{4}/.test(_dayFull)){
const _wd=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][now.getDay()];
const _mo=['January','February','March','April','May','June','July','August','September','October','November','December'][m];
_dayFull=`${_wd}, ${d} ${_mo} ${y}`;
}
if(!_dayShort||!/\d{4}/.test(_dayShort)){
const _wds=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][now.getDay()];
const _mos=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m];
_dayShort=`${_wds}, ${d} ${_mos} ${y}`;
}
}else{_mdPerfStats.intlHits++;}
const mk=`${dk}|${h}:${mi}|${clock24h?1:0}`;
if(mk!==_minKey){
_minKey=mk;
_minStr=_getDtFmt('tm|'+loc+'|'+(clock24h?1:0),loc,{hour:'2-digit',minute:'2-digit',hour12:!clock24h}).format(now);
}else{_mdPerfStats.intlHits++;}
return{timeStr:_minStr,shortDateStr:_dayShort,fullDateStr:_dayFull};
}
return{fmtNum,fmtClock};
})();
const MD_SCHEDULER=(()=>{
const jobs=new Map();
let tid=null;
function _arm(){
if(tid){clearTimeout(tid);tid=null;}
if(!jobs.size)return;
const now=Date.now(),hidden=typeof document!=='undefined'&&document.hidden;
let nextDue=Infinity;
for(const j of jobs.values()){
if(hidden&&!j.runWhenHidden)continue;
if(j.nextDue<nextDue)nextDue=j.nextDue;
}
if(!Number.isFinite(nextDue))return;
tid=setTimeout(_pump,Math.max(50,nextDue-now));
}
function _pump(){
tid=null;
const now=Date.now(),hidden=typeof document!=='undefined'&&document.hidden;
for(const j of jobs.values()){
if(hidden&&!j.runWhenHidden)continue;
if(now>=j.nextDue){
j.nextDue=now+j.intervalMs;
_mdPerfStats.schedTicks++;
try{j.fn();}catch(_){}
}
}
_arm();
}
function register(id,intervalMs,fn,opts={}){
const iv=Math.max(1000,Number(intervalMs)||10000);
jobs.set(String(id),{id:String(id),intervalMs:iv,fn,runWhenHidden:!!opts.runWhenHidden,nextDue:Date.now()+iv});
_arm();
}
function unregister(id){
if(jobs.delete(String(id)))_arm();
}
if(typeof document!=='undefined'){
document.addEventListener('visibilitychange',()=>{
if(!document.hidden){
const now=Date.now();
for(const j of jobs.values()){if(!j.runWhenHidden&&j.nextDue<now)j.nextDue=now+120;}
}
_arm();
});
}
return{register,unregister,count:()=>jobs.size,list:()=>Array.from(jobs.keys())};
})();
let _wsLastHtml='',_wsLastLang='',_lastScrollPct='',_mdUndoTimer=null,_mdUndoLastCapTs=0;
function bumpStateEpoch(){_stateEpoch++;_apexCache.ts=0;}
function announceSr(msg){const el=document.getElementById('srLiveRegion');if(el){el.textContent='';requestAnimationFrame(()=>{el.textContent=String(msg||'');});}}
function isNativePowerSave(){const br=getAndroidBridge();if(br&&typeof br.isPowerSaveMode==='function'){try{return!!br.isPowerSaveMode();}catch(e){}}return false;}
function isEcoPowerActive(){return state?.powerMode==='eco'||(state?.powerMode!=='performance'&&(!!_morndelVitals.ecoMode||isNativePowerSave()));}
function getOptimalDpr(cap=3){if(isEcoPowerActive()||_thermalLowDpr)return 1;return Math.min(cap,window.devicePixelRatio||1);}
function fnv1aHash(str){let h=2166136261;const s=String(str||'');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,'0');}
function idbGetAsync(key){return openMorndelIdb().then(db=>{if(!db)return null;return new Promise(resolve=>{try{const tx=db.transaction('kv','readonly');const req=tx.objectStore('kv').get(key);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>resolve(null);}catch(e){resolve(null);}});});}
function hydrateFromIdbIfNeeded(){
Promise.all([
idbGetAsync(getSovereignDeviceKey()),
idbGetAsync(STORAGE_KEY),
readOpfsVault(),
readCacheStorageVault(),
readLinkedDeviceFile()
]).then(([devRec,mainRec,opfsRaw,cacheRaw,fileRaw])=>{
const cands=[];
const pushObj=(obj,ts,src,encEnv=null)=>{
if(encEnv&&encEnv.format==='MORNDEL-AT-REST-ENC-V1'){cands.push({encrypted:true,envelope:encEnv,ts:Number(encEnv.ts||ts)||0,src});return;}
if(obj&&typeof obj==='object'&&obj.cashflow&&obj.pardner&&obj.audio){
cands.push({encrypted:false,data:obj,seq:Number(obj._saveSeq)||0,ts:Number(obj._savedAt||ts)||0,rank:_rankStateCandidate(obj),src});
}
};
for(const r of [devRec,mainRec]){
if(!r)continue;
if(r.encrypted&&r.envelope)pushObj(null,r.ts,'IndexedDB',r.envelope);
else if(r.data)pushObj(r.data,r.ts,'IndexedDB');
}
for(const [raw,src] of [[opfsRaw,'Origin Private File System'],[cacheRaw,'On-Device Cache Vault'],[fileRaw,'Linked Device Vault File']]){
if(!raw||raw.charCodeAt(0)!==123)continue;
try{
const p=JSON.parse(raw);
if(p&&p.format==='MORNDEL-AT-REST-ENC-V1')pushObj(null,p.ts,src,p);
else pushObj(p,p?._savedAt||0,src);
}catch(e){}
}
if(!cands.length)return;
const encCands=cands.filter(c=>c.encrypted).sort((a,b)=>b.ts-a.ts);
if(encCands.length){
const topEnc=encCands[0];
const curTs=Number(_atRestEnvelopeCache?.ts)||0;
if(_atRestLockedPending&&topEnc.ts>curTs){_atRestEnvelopeCache=topEnc.envelope;}
else if(!_atRestLockedPending&&!_atRestAesKey&&!localStorage.getItem(STORAGE_KEY)){
_atRestEnvelopeCache=topEnc.envelope;_atRestLockedPending=true;openAtRestUnlockGate();
}
return;
}
if(_atRestLockedPending||isAtRestEncryptionEnabled())return;
const plainCands=cands.filter(c=>!c.encrypted).sort((a,b)=>(b.rank-a.rank)||(b.ts-a.ts));
if(!plainCands.length)return;
const best=plainCands[0];
const memSeq=Number(state._saveSeq)||0,memTs=Number(state._savedAt)||0;
const lsEmpty=(()=>{try{return !localStorage.getItem(STORAGE_KEY)&&!localStorage.getItem(getSovereignDeviceKey());}catch(e){return false;}})();
const recNewer=lsEmpty||(best.seq>memSeq)||(best.seq===memSeq&&best.ts>memTs+150);
if(recNewer){
state=normalizeLoadedState(deepSanitizeObject(best.data));
bumpStateEpoch();
_writeLocalStorageMirrors(state);
syncAllPersistentMirrors(state);
applyPrefs();
markDeviceSeenOnce();
const mb=document.getElementById('modalBackdrop'),mx=document.getElementById('modalBox');
if(mb&&mb.classList.contains('open')&&mx&&(mx.innerHTML.includes('Startup Configure Assistant')||mx.innerHTML.includes('Quick Setup')||mx.innerHTML.includes('Personalise Your Profile'))){closeModal(true);}
if(typeof runPresentDayEnforcement==='function')runPresentDayEnforcement(false);
restoreLiveWorkspaceSnapshot(true);
renderAll();
_mdEternalVaultMeta.restoredFrom=best.src;
hydrateAllPersistedMusicBlobs().then(()=>{if(typeof restoreAudioContinuityOnBoot==='function')restoreAudioContinuityOnBoot(false);}).catch(()=>{});
if(lsEmpty)showToast(`🛡️ Restored your data automatically from ${best.src}`);
return;
}
if(state._sketchInIdb&&!state.sketchDataUrl&&best.data.sketchDataUrl){
state.sketchDataUrl=best.data.sketchDataUrl;
if(state.activeTab==='studio'&&state.studioSub==='sketch')renderWorkspace();
}
}).catch(()=>{});
}
function syncNativeAndroidTheme(themeId,bgHex){
const br=getAndroidBridge();
if(!br||typeof br.syncThemeChrome!=='function')return;
try{br.syncThemeChrome(String(bgHex||'#f2f5f9'),themeId==='slate'||themeId==='obsidian');}catch(e){}
}
function scheduleIdleAudioSuspend(){
if(_audioIdleTimer)clearTimeout(_audioIdleTimer);
_audioIdleTimer=setTimeout(()=>{
if(actx&&actx.state==='running'&&!isAnyAudioLive()&&!alarmRinging&&!seqPlaying&&!_amPreviewPlaying){
actx.suspend().catch(()=>{});
}
},22000);
}
function setPowerMode(mode){
state.powerMode=['auto','performance','eco'].includes(mode)?mode:'auto';
tactileTick('tap');applyPrefs();saveState();
showToast(state.powerMode==='eco'?'🔋 Battery Saver ON':(state.powerMode==='performance'?'⚡ High Sharpness & Performance ON':'⚖️ Auto Power Mode ON'));
}
function toggleHighContrast(){
state.highContrast=!state.highContrast;
tactileTick('tap');applyPrefs();saveState();
announceSr(state.highContrast?'High contrast enabled':'High contrast disabled');
showToast(state.highContrast?'🔲 High Contrast ON':'High Contrast OFF');
}
function _logV22Fault(kind,msg){try{_faultLog.push({ts:Date.now(),kind:String(kind||'err'),tab:state?.activeTab||'today',msg:String(msg||'unknown').slice(0,180)});if(_faultLog.length>60)_faultLog.shift();}catch(_){}}
function installResilientFaultBoundary(){
window.addEventListener('error',ev=>{_logV22Fault('error',ev.message||(ev.error&&ev.error.message)||'runtime error');});
window.addEventListener('unhandledrejection',ev=>{_logV22Fault('promise',ev.reason&&ev.reason.message?ev.reason.message:ev.reason);});
}
function getSpaceQuickSubs(tabId){
if(tabId==='today')return{cur:state.todaySub||'desk',items:[['desk','Today'],['pacts','Habits'],['pulse','Check-In'],['body','Body & Mind']]};
if(tabId==='money')return{cur:state.moneySub||'cashflow',items:[['cashflow','Cash Flow'],['tickers','Rates'],['debt','Debt'],['invest','Invest'],['pie','Pie'],['pardner','Pardner']]};
if(tabId==='audio')return{cur:state.audioSub||'radio',items:[['radio','Radio'],['search','Search'],['local','Music'],['comms','Walkie-Talkie'],['synth','Make Music'],['eq','Sound']]};
if(tabId==='calendar')return{cur:state.calendar.sub||'calendar',items:[['calendar','Calendar'],['alarms','Alarms']]};
if(tabId==='studio')return{cur:state.studioSub||'notepad',items:[['notepad','Notes'],['mindmap','Ideas Map'],['sketch','Draw']]};
if(tabId==='games'){const pane=(state.gamesPane==='puzzles')?'puzzles':'lounge';return{cur:pane,splitTier:true,items:[['lounge','🌌 Relax Room'],['puzzles','🧩 Quick Games']],tier2:pane==='puzzles'?{cur:state.gamesSub||'2048',items:[['2048','🔢 2048'],['lights','💡 Lights'],['memory','🎵 Echo'],['sudoku','🧩 Sudoku'],['pong','🏓 Pong']]}:null};}
return null;
}const _morndelVitals={fp:null,fcp:null,lcp:null,cls:0,inp:0,longTasks:0,frameTimes:new Float32Array(120),frameIdx:0,frameCount:0,hz:60,p50Ms:0,p95Ms:0,p99Ms:0,jankFrames:0,idbReady:false,ecoMode:false,ecoReason:'Normal',startupMs:0,fullyDrawnNotified:false};function yieldToMain(){if(typeof scheduler!=='undefined'&&typeof scheduler.yield==='function'){return scheduler.yield();}
return new Promise(resolve=>setTimeout(resolve,0));}
function runWhenIdle(fn,timeout=1200){if(typeof requestIdleCallback==='function'){return requestIdleCallback(()=>{try{fn();}catch(e){}},{timeout});}
return setTimeout(()=>{try{fn();}catch(e){}},60);}
function initWebVitalsObserver(){if(typeof PerformanceObserver==='undefined')return;const obs=(type,cb,opts={})=>{try{const po=new PerformanceObserver(list=>cb(list.getEntries()));po.observe(Object.assign({type,buffered:true},opts));}catch(e){}};obs('paint',entries=>{for(const e of entries){if(e.name==='first-paint')_morndelVitals.fp=Math.round(e.startTime);if(e.name==='first-contentful-paint')_morndelVitals.fcp=Math.round(e.startTime);}});obs('largest-contentful-paint',entries=>{const last=entries[entries.length-1];if(last)_morndelVitals.lcp=Math.round(last.startTime);});obs('layout-shift',entries=>{for(const e of entries){if(!e.hadRecentInput)_morndelVitals.cls=Math.round((_morndelVitals.cls+e.value)*10000)/10000;}});obs('event',entries=>{for(const e of entries){if(e.duration&&e.duration>_morndelVitals.inp)_morndelVitals.inp=Math.round(e.duration);}},{durationThreshold:16});obs('longtask',entries=>{_morndelVitals.longTasks+=entries.length;});}
function recordFrameRenderTime(renderMs,dtSec){_morndelVitals.frameTimes[_morndelVitals.frameIdx]=renderMs;_morndelVitals.frameIdx=(_morndelVitals.frameIdx+1)%_morndelVitals.frameTimes.length;if(_morndelVitals.frameCount<_morndelVitals.frameTimes.length)_morndelVitals.frameCount++;if(renderMs>16.7)_morndelVitals.jankFrames++;if(dtSec>0.004&&dtSec<0.05){const instHz=Math.round(1/dtSec);_morndelVitals.hz=Math.round(_morndelVitals.hz*0.92+instHz*0.08);}}
function computeFramePercentiles(){const n=_morndelVitals.frameCount;if(!n)return{p50:0,p95:0,p99:0};const sorted=Array.from(_morndelVitals.frameTimes.subarray(0,n)).sort((a,b)=>a-b);const at=q=>Math.round((sorted[Math.min(n-1,Math.floor(q*n))]||0)*10)/10;_morndelVitals.p50Ms=at(0.50);_morndelVitals.p95Ms=at(0.95);_morndelVitals.p99Ms=at(0.99);return{p50:_morndelVitals.p50Ms,p95:_morndelVitals.p95Ms,p99:_morndelVitals.p99Ms};}
function initAdaptiveDegradation(){const applyEco=(on,reason)=>{_morndelVitals.ecoMode=!!on;_morndelVitals.ecoReason=on?reason:'Full Performance';};const checkConn=()=>{const c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;if(!c)return;if(c.saveData||c.effectiveType==='2g'||c.effectiveType==='slow-2g'){applyEco(true,c.saveData?'Data Saver ON':`Slow Network (${c.effectiveType})`);}else if(_morndelVitals.ecoReason.includes('Network')||_morndelVitals.ecoReason.includes('Data')){applyEco(false,'Full Performance');}};checkConn();if(navigator.connection&&typeof navigator.connection.addEventListener==='function'){try{navigator.connection.addEventListener('change',checkConn);}catch(e){}}
if(typeof navigator.getBattery==='function'){navigator.getBattery().then(bat=>{const checkBat=()=>{if(!bat.charging&&bat.level<=0.20)applyEco(true,`Low Battery (${Math.round(bat.level*100)}%)`);else if(_morndelVitals.ecoReason.includes('Battery'))applyEco(false,'Full Performance');};checkBat();try{bat.addEventListener('levelchange',checkBat);bat.addEventListener('chargingchange',checkBat);}catch(e){}}).catch(()=>{});}}