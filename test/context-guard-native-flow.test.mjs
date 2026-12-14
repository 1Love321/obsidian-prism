import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { assertCssHygiene, assertFileHygiene } from './helpers/mini-dom.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CG_FILES = ['vendor/context-guard/context-guard-i18n.js', 'vendor/context-guard/context-guard-ui.js', 'vendor/context-guard/context-guard-shield.js', 'vendor/context-guard/context-guard-client.js'];
const [I18N_SRC, UI_SRC, SHIELD_SRC, CLIENT_SRC] = CG_FILES.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8'));
const MODE_KEY = 'ag-prism:context-guard:prefs.v1', PENDING_KEY = 'agPrism.pendingCleanRestart.v1';
const CID_1 = '11111111-1111-4111-8111-111111111111', CID_2 = '22222222-2222-4222-8222-222222222222';
const PILL_SEL = '[data-testid="ag-prism-context-guard-pill"]', CD_SEL = '[data-testid="ag-prism-context-guard-countdown"]', DRW_SEL = '[data-testid="ag-prism-cg-brief-drawer"]';
const eq = assert.equal, ok = assert.ok, dbg = (c) => c.getDebugState(), st = (c) => dbg(c).pillState, rsn = (c) => dbg(c).pillReason, ga = (e, k) => e.getAttribute(k), run = (c) => c.evaluateNow();
const has = (s, ...xs) => xs.forEach((x) => ok(s.includes(x), `missing ${x}`));
const noHas = (s, ...xs) => xs.forEach((x) => eq(s.includes(x), false, `unexpected ${x}`));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flush = async (n = 6) => { for (let i = 0; i < n; i++) await Promise.resolve(); };
const snapFn = (f) => ({ cascadeId }) => ({ cascadeId, usedFraction: typeof f === 'function' ? f(cascadeId) : f, compactedCount: 0 });
const setBridge = (e, getM) => { e.win.__agPrismMetricsBridge = { getMetrics: () => Promise.resolve(typeof getM === 'function' ? getM() : getM) }; };
const withTimers = async (t, fn) => { t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] }); try { return await fn(); } finally { t.mock.timers.reset(); } };
const tickSteps = (t, total, step = 35) => { for (let n = 0; n < total; n += step) t.mock.timers.tick(step); };

function loadCg(win, doc) {
  const ctx = vm.createContext({
    globalThis: null, window: win, document: doc, navigator: win.navigator, location: win.location,
    sessionStorage: win.sessionStorage, localStorage: win.localStorage, setTimeout, clearTimeout, setInterval, clearInterval, Date, URL, encodeURIComponent, decodeURIComponent,
  });
  ctx.globalThis = win.globalThis = ctx;
  for (const [s, n] of [[I18N_SRC, 'i18n'], [UI_SRC, 'ui'], [SHIELD_SRC, 'shield'], [CLIENT_SRC, 'client']]) vm.runInContext(s, ctx, { filename: `context-guard-${n}.js` });
  return { i18n: ctx.__agPrismContextGuardI18n, ui: ctx.__agPrismContextGuardUi, shield: ctx.__agPrismContextGuardShield, client: ctx.__agPrismContextGuardFactory };
}

function splitTop(s,sep){
 const out=[];
 for(let i=0,c='',b=0,q='';i<=s.length;i++){
  const ch=s[i];if(i===s.length){if(c.trim())out.push(c.trim());break}
  if(q){c+=ch;if(ch===q&&s[i-1]!=='\\')q=''}else if(ch==='"'||ch==="'"){q=ch;c+=ch}else if(!b&&ch===sep){if(c.trim())out.push(c.trim());c=''}else{if(ch==='[')b++;else if(ch===']'&&b)b--;c+=ch}
 }
 return out;
}
function matchSimple(el,sel){
 let r=sel.trim(),m;if(!r||el?.nodeType!==1)return false;
 if((m=/^[a-zA-Z0-9_-]+/.exec(r))){if(el.tagName!==m[0].toUpperCase())return false;r=r.slice(m[0].length)}
 while(r){
  if(r[0]==='#'&&(m=/^#([a-zA-Z0-9_-]+)/.exec(r))){if(el.id!==m[1])return false}
  else if(r[0]==='.'&&(m=/^\.((?:\\.|[a-zA-Z0-9_-])+)/.exec(r))){if(!String(el.className||'').split(/\s+/).includes(m[1].replace(/\\(.)/g,'$1')))return false}
  else if(r[0]==='['&&(m=/^\[([a-zA-Z0-9_-]+)(?:([*^]?=)(?:"([^"]*)"|'([^']*)'))?(?:\s+(i))?\]/.exec(r))){
   if(!el.hasAttribute(m[1]))return false;
   if(m[2]){const w=m[3]??m[4]??'',raw=String(ga(el,m[1])||''),a=m[5]?raw.toLowerCase():raw,b=m[5]?w.toLowerCase():w;if((m[2]==='='&&a!==b)||(m[2]==='*='&&!a.includes(b))||(m[2]==='^='&&!a.startsWith(b)))return false}
  }else return false;
  r=r.slice(m[0].length);
 }
 return true;
}
const matchSel=(el,list)=>splitTop(String(list||''),',').some((sel)=>{
 const p=splitTop(sel,' ');if(!p.length||!matchSimple(el,p[p.length-1]))return false;let cur=el.parentNode;
 for(let i=p.length-2;i>=0;i--){while(cur&&!matchSimple(cur,p[i]))cur=cur.parentNode;if(!cur)return false;cur=cur.parentNode}return true;
});
function createEnv({cid=CID_1,lang='en',pulse=true,lexical=false,strictFocus=false,sendBtn=true,consumeSend=true}={}){
 const doc={documentElement:null,head:null,body:null,hidden:false,title:'Antigravity',activeElement:null,createElement:(t)=>makeEl(t),getElementById:(id)=>doc.documentElement.querySelector(`#${id}`)};
 for(const m of['querySelector','querySelectorAll','addEventListener','removeEventListener','dispatchEvent'])doc[m]=(...a)=>doc.documentElement[m](...a);
 function makeEl(tag='div'){
  const attrs=new Map(),handlers=new Map(),children=[],setP=(c,p)=>{c.parentNode=c.parentElement=p};
  const el={
   tagName:String(tag).toUpperCase(),nodeType:1,id:'',_cls:'',children,parentNode:null,parentElement:null,hidden:false,disabled:false,value:'',shadowRoot:null,host:null,_text:'',offsetHeight:42,_strictFocus:false,_focusCalls:0,style:{},
   get className(){return el._cls},set className(v){el._cls=String(v||'')},classList:{contains:(c)=>el._cls.split(/\s+/).includes(c)},
   get isConnected(){for(let p=el;p;p=p.parentNode||p.host)if(p===doc.documentElement)return true;return false},
   get firstChild(){return children[0]||null},get textContent(){return children.length?el._text+children.map((c)=>c.textContent).join(''):el._text},
   set textContent(v){el._text=String(v??'');for(const c of children)setP(c,null);children.length=0},
   setAttribute(k,v){const key=String(k),val=String(v);attrs.set(key,val);if(key==='id')el.id=val;if(key==='class')el._cls=val},
   getAttribute:(k)=>attrs.has(String(k))?attrs.get(String(k)):null,hasAttribute:(k)=>attrs.has(String(k)),removeAttribute(k){attrs.delete(String(k));if(k==='id')el.id=''},
   appendChild(c){if(!c)return c;if(c.parentNode)c.remove();setP(c,el);children.push(c);return c},append(...ns){for(const n of ns)el.appendChild(n)},
   removeChild(c){const i=children.indexOf(c);if(i>=0){children.splice(i,1);setP(c,null)}return c},
   insertBefore(n,ref){if(n.parentNode)n.remove();setP(n,el);const i=children.indexOf(ref);if(i>=0)children.splice(i,0,n);else children.push(n);return n},
   remove(){el.parentNode?.removeChild?.(el)},
   cloneNode(deep){const cp=makeEl(el.tagName);cp._cls=el._cls;cp.id=el.id;cp.value=el.value;cp._text=el._text;for(const[k,v]of attrs)cp.setAttribute(k,v);if(deep)for(const c of children)cp.appendChild(c.cloneNode(true));return cp},
   contains:(n)=>n===el||children.some((c)=>c===n||c.contains?.(n)),matches:(s)=>matchSel(el,s),closest(s){for(let c=el;c;c=c.parentNode)if(c.matches?.(s))return c;return null},
   querySelectorAll(s){const out=[];const w=(n)=>{for(const c of n.children||[]){if(c.matches?.(s))out.push(c);w(c)}};w(el);return out},querySelector:(s)=>el.querySelectorAll(s)[0]||null,
   getBoundingClientRect:()=>({left:120,top:560,right:680,bottom:630,width:560,height:70}),
   addEventListener(ev,fn,o){if(!handlers.has(ev))handlers.set(ev,[]);handlers.get(ev).push({fn,o})},removeEventListener(ev,fn){const a=handlers.get(ev),i=a?a.findIndex((x)=>x.fn===fn):-1;if(i>=0)a.splice(i,1)},
   dispatchEvent(ev){const evt=typeof ev==='object'?{...ev}:{type:String(ev)};let stop=false;evt.target=evt.target||el;evt.preventDefault=evt.preventDefault||(()=>{});evt.stopPropagation=evt.stopImmediatePropagation=()=>{stop=true};for(let cur=el;cur&&!stop;cur=evt.bubbles===false?null:cur.parentNode)for(const h of[...(cur._handlers?.(evt.type)||[])])h.fn(evt);return true},
   _handlers:(t)=>handlers.get(t)||[],click(){if(!el.disabled&&ga(el,'aria-disabled')!=='true')el.dispatchEvent({type:'click',target:el,bubbles:true})},
   focus(){el._focusCalls+=1;if(!el._strictFocus)doc.activeElement=el},blur(){if(doc.activeElement===el)doc.activeElement=doc.body},
  };
  return el;
 }
 const mk=(tag,attrs,parent,text)=>{const e=makeEl(tag);for(const[k,v]of Object.entries(attrs||{}))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;parent?.appendChild(e);return e};
 doc.documentElement=mk('html',{'data-ag-cs-lang':lang});doc.head=mk('head',null,doc.documentElement);doc.body=doc.activeElement=mk('body',null,doc.documentElement);
 const cv=mk('div',{'data-testid':'conversation-view',...(cid?{'data-cascade-id':cid}:{})},doc.body),vp=mk('div',{'data-testid':'autoscroll-viewport'},cv),box=mk('div',{'data-testid':'agent-input-box'},cv);
 const ed=mk(lexical?'div':'textarea',lexical?{'data-lexical-editor':'true',contenteditable:'true'}:{'data-testid':'composer-editor-input'},box);ed._strictFocus=strictFocus;
 const sBtn=sendBtn?mk('button',{'data-testid':'input-send-button'},box):null;if(sBtn&&consumeSend)sBtn.addEventListener('click',()=>{ed.textContent='';ed.value=''});
 let ctxCard=null;if(pulse){const host=mk('div',{id:'ag-prism-pulse-bar'},doc.body),sr=makeEl('shadow-root');sr.host=host;sr.getElementById=(id)=>sr.querySelector(`#${id}`);ctxCard=mk('div',{id:'context-card'},sr);mk('div',{id:'context-note'},ctxCard);host.shadowRoot=sr}
 const ssMap=new Map(),lsMap=new Map(),clip=[],store=(m)=>({getItem:(k)=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:(k)=>m.delete(k)});
 const Ev=class{constructor(t,i={}){Object.assign(this,i,{type:t})}},nav=(_s,_t,u)=>{if(u){win.location.pathname=String(u).split('?')[0];win.location.href=`https://127.0.0.1${u}`}};
 const win={document:doc,location:{protocol:'https:',pathname:`/c/${cid||''}`,href:`https://127.0.0.1/c/${cid||''}?project=p1`,search:'?project=p1',hash:''},history:{pushState:nav,replaceState:nav},navigator:{language:lang,clipboard:{writeText:async(t)=>{clip.push(String(t));return true}}},sessionStorage:store(ssMap),localStorage:store(lsMap),Event:Ev,KeyboardEvent:Ev,ClipboardEvent:Ev,InputEvent:Ev,DataTransfer:class{constructor(){this.m={}}setData(k,v){this.m[k]=String(v)}getData(k){return this.m[k]||''}},__agPrismDomBus:{subscribe:()=>()=>{}},addEventListener(){},removeEventListener(){}};
 win.top=win.self=win;const loaded=loadCg(win,doc),mkCtrl=(opts={})=>loaded.client.createContextGuardController({win,doc,autoPoll:false,lang,...opts}),lexCtrl=(opts={})=>mkCtrl({slashPollMs:5,slashSubmitDelayMs:0,...opts});
 const addSlash=(label='compact')=>{const lb=mk('div',{role:'listbox'},doc.body),opt=mk('div',{id:'typeahead-item-0',role:'option'},lb);mk('span',{'data-testid':'menu-option-label'},opt,label);return opt};
 const q=(s,r=doc)=>r.querySelector(s),qa=(s,r=doc)=>r.querySelectorAll(s),pill=(s)=>q(s?`${PILL_SEL}[data-state="${s}"]`:PILL_SEL),go=(id)=>{cv.setAttribute('data-cascade-id',id);win.history.pushState({},'',`/c/${id}`)};
 const tid=(tag,id,p=cv,ex)=>mk(tag,{'data-testid':id,...ex},p),addMsg=(id,text)=>mk('div',{'data-testid':id},cv,text),act=(r,a)=>q(`[data-ag-pcg-act="${a}"]`,r),txt=()=>loaded.shield.readEditorText(ed);
 const wr=(t='/compact')=>loaded.shield.writeComposerSafe({doc,win,readDraft:txt,findComposer:()=>ed},t),ev=(tg,type,ex)=>(tg===doc?doc:tg).dispatchEvent({type,target:tg,bubbles:true,...ex});
 return{...loaded,win,doc,cv,vp,box,ed,ctxCard,makeEl,mk,tid,sBtn,addSlash,mkCtrl,lexCtrl,lsMap,ssMap,clip,q,qa,pill,go,addMsg,act,txt,wr,ev};
}

test('Scenario 1: 3 trigger modes, localStorage persistence, schema priority & storage fault resilience', async (t) => {
  await t.test('1.1 default mode is auto', () => {
    const c = createEnv().mkCtrl(); eq(dbg(c).mode, 'auto'); c.destroy();
  });

  await t.test('1.2 setMode(confirm/notify) persists to localStorage and restores on recreate', () => {
    const e1 = createEnv(), c1 = e1.mkCtrl(), r1 = c1.setMode('confirm');
    eq(r1.ok, true); eq(r1.mode, 'confirm'); eq(JSON.parse(e1.lsMap.get(MODE_KEY)).mode, 'confirm'); c1.destroy();
    const e2 = createEnv(); e2.lsMap.set(MODE_KEY, e1.lsMap.get(MODE_KEY));
    const c2 = e2.mkCtrl(); eq(dbg(c2).mode, 'confirm'); c2.setMode('notify'); c2.destroy();
    const e3 = createEnv(); e3.lsMap.set(MODE_KEY, e2.lsMap.get(MODE_KEY));
    const c3 = e3.mkCtrl(); eq(dbg(c3).mode, 'notify'); c3.destroy();
  });

  await t.test('1.3 confirm & notify show quiet confirm pill without countdown or /compact', async () => {
    for (const mode of ['confirm', 'notify']) {
      let compactCalls = 0;
      const env = createEnv(), c = env.mkCtrl({ compactThreshold: '80', countdownMs: 0, getContextSnapshot: snapFn(0.89), onSubmitCompact: () => { compactCalls += 1; } });
      c.setMode(mode); await run(c);
      eq(dbg(c).countdownActive, false); eq(st(c), 'confirm'); eq(compactCalls, 0); ok(env.pill('confirm')); c.destroy();
    }
  });

  await t.test('1.4 options.mode and cfg.contextGuardMode override stored localStorage preference', () => {
    const env = createEnv(); env.lsMap.set(MODE_KEY, JSON.stringify({ mode: 'confirm' }));
    const cMode = env.mkCtrl({ mode: 'notify' }); eq(dbg(cMode).mode, 'notify'); cMode.destroy();
    const cSchema = env.mkCtrl({ contextGuardMode: 'notify' }); eq(dbg(cSchema).mode, 'notify', 'cfg.contextGuardMode must override localStorage'); cSchema.destroy();
  });

  await t.test('1.5 missing localStorage or throwing setItem does not crash', () => {
    const env = createEnv(), cNull = env.mkCtrl({ localStorage: null });
    eq(cNull.setMode('confirm').mode, 'confirm'); cNull.destroy();
    const cThrow = env.mkCtrl({ localStorage: { getItem() { throw new Error('denied'); }, setItem() { throw new Error('QuotaExceeded'); } } });
    eq(dbg(cThrow).mode, 'auto'); eq(cThrow.setMode('notify').mode, 'notify'); cThrow.destroy();
  });
});

test('Scenario 2: Auto queueing, extended busy gates, ghost-text & collapsed indicator handling', async (t) => {
  let now = 10000, compactCalls = 0;
  const env = createEnv({ lexical: true });
  const c = env.mkCtrl({ compactThreshold: '80', countdownMs: 8000, now: () => now, getContextSnapshot: snapFn(0.91), onSubmitCompact: () => { compactCalls += 1; } });

  await t.test('2.1 streaming & pending approval force queued state', async () => {
    for (const [id, reason] of [['cancel-button', 'streaming'], ['run-command-confirm-button', 'pending-approval']]) {
      const b = env.tid('button', id);
      await run(c); eq(dbg(c).blockedReason, reason); eq(st(c), 'queued'); eq(compactCalls, 0); b.remove();
    }
  });

  await t.test('2.2 attachment, voice-live (.bg-red-600) & queued-messages-card force queued state', async () => {
    for (const [name, id, cls] of [['attachment', 'attached-context-pill', ''], ['voice-live', 'voice-live-pill', 'bg-red-600'], ['queued-card', 'queued-messages-card', '']]) {
      const node = env.tid('div', id, env.cv, cls ? { class: cls } : null);
      await run(c); eq(dbg(c).blockedReason, 'composer-busy', `${name} must block evaluateNow()`);
      eq(st(c), 'queued', `${name} must enter queued`); node.remove();
    }
  });

  await t.test('2.3 recent typing (<1500ms) and active IME compositionstart hold queued state', async () => {
    env.ev(env.ed, 'input'); now += 900; await run(c); eq(dbg(c).blockedReason, 'composer-busy'); eq(st(c), 'queued');
    env.ev(env.ed, 'compositionstart'); now += 2000; await run(c); eq(dbg(c).blockedReason, 'composer-busy');
    env.ev(env.ed, 'compositionend'); now += 1600;
  });

  await t.test('2.4 ghost-text & collapsed .grid-rows-[0fr] do not block; clearing enters countdown', async () => {
    env.mk('span', { 'data-lexical-ghost-text': 'true' }, env.ed, 'ghost');
    env.mk('span', { class: 'lexical-ghost-text' }, env.ed, 'tail');
    const col = env.mk('div', { class: 'grid-rows-[0fr]' }, env.cv); env.tid('button', 'cancel-button', col);
    await run(c); eq(dbg(c).blockedReason, ''); eq(dbg(c).countdownActive, true); ok(env.q(`${CD_SEL}[data-state="countdown"]`)); eq(compactCalls, 0);
  });
  c.destroy();
});

test('Scenario 3: 3-tier strictInputFocus-resilient composer write + Enter submit fallback', () => {
  const e1 = createEnv({ lexical: true, strictFocus: true }), tok = Symbol('INSERT');
  let cmdArgs = null;
  e1.ed.__lexicalEditor = { _commands: new Map([['CONTROLLED_TEXT_INSERTION_COMMAND', tok]]), dispatchCommand(cmd, p) { if (cmd !== tok) return false; cmdArgs = p; e1.ed.textContent = p.text; return true; } };
  const r1 = e1.wr(); eq(r1.ok, true); eq(r1.method, 'lexical'); eq(e1.ed._focusCalls, 0); eq(cmdArgs?.text, '/compact');

  const e2 = createEnv({ lexical: true, strictFocus: true });
  e2.ed.addEventListener('paste', (ev) => { e2.ed.textContent = ev.clipboardData?.getData('text/plain') || ''; });
  const r2 = e2.wr(); eq(r2.ok, true); eq(r2.method, 'paste'); eq(e2.ed._focusCalls, 0); eq(e2.txt(), '/compact');
  assert.strictEqual(e2.shield.writeComposer({ doc: e2.doc, win: e2.win, readDraft: e2.txt, findComposer: () => e2.ed }, '/compact'), false);
  e2.ed.textContent = '';
  assert.strictEqual(e2.shield.writeComposer({ doc: e2.doc, win: e2.win, readDraft: e2.txt, findComposer: () => e2.ed }, '/compact'), true);

  const e3 = createEnv({ lexical: true, sendBtn: false }), keys = [];
  for (const k of ['keydown', 'keypress', 'keyup']) e3.ed.addEventListener(k, (ev) => { keys.push(`${ev.type}:${ev.key}`); if (ev.type === 'keyup' && ev.key === 'Enter') e3.ed.textContent = ''; });
  e3.addSlash('compact'); const c3 = e3.lexCtrl();
  eq(c3.triggerSilentCompact().ok, true); assert.deepEqual(keys, ['keydown:Enter', 'keypress:Enter', 'keyup:Enter']);
  eq(st(c3), 'compacting'); c3.destroy();
});

test('Scenario 4: Amber silent fallback across all 4 error paths, details, copy & retry', async (t) => {
  await t.test('4.1 slash-timeout rolls back composer, avoids modals/duplicates, supports why & copy', async () => {
    let now = 10000, alerts = 0;
    const env = createEnv({ lexical: true }); env.win.alert = () => { alerts += 1; };
    const c = env.lexCtrl({ now: () => now }); c.triggerSilentCompact(); await sleep(70);
    eq(alerts, 0); eq(env.qa('[role="dialog"]').length, 0); eq(env.txt(), ''); eq(st(c), 'fallback'); eq(rsn(c), 'slash-timeout');

    const pill = env.pill('fallback'), acts = env.qa('.ag-pcg-pill-acts button', pill).map((b) => ga(b, 'data-ag-pcg-act'));
    eq(new Set(acts).size, acts.length);
    env.act(pill, 'why').click(); eq(ga(pill, 'data-why'), '1');
    has(env.q('.ag-pcg-pill-why', pill).textContent, 'Menu timed out', 'Chat untouched');

    await c.copyCompactCommand(); await flush(); assert.deepEqual(env.clip, ['/compact']);
    now += 1600; env.addSlash('compact'); eq(c.retryCompact().ok, true); await flush(); eq(st(c), 'compacting'); c.destroy();
  });

  await t.test('4.2 immediate retryCompact after rollback is not blocked by own synthetic input events', async () => {
    const env = createEnv({ lexical: true }), c = env.lexCtrl();
    c.triggerSilentCompact(); await sleep(70); env.addSlash('compact');
    const res = c.retryCompact(); eq(res.ok, true, `immediate retry after rollback failed: ${res.reason}`); c.destroy();
  });

  await t.test('4.3 no-send-btn on textarea rolls back composer and enters fallback', () => {
    const env = createEnv({ sendBtn: false }), c = env.mkCtrl(), res = c.triggerSilentCompact();
    eq(res.ok, false); eq(res.reason, 'no-send-btn'); eq(env.ed.value, ''); eq(st(c), 'fallback'); eq(rsn(c), 'no-send-btn'); c.destroy();
  });

  await t.test('4.4 focus-blocked enters fallback with focus-blocked reason', () => {
    const env = createEnv({ lexical: true, strictFocus: true });
    Object.defineProperty(env.ed, 'textContent', { configurable: true, get: () => '', set: () => {} });
    const c = env.mkCtrl(), res = c.triggerSilentCompact();
    eq(res.ok, false); eq(res.reason, 'focus-blocked');
    eq(st(c), 'fallback', 'triggerSilentCompact on focus-blocked must enter fallback'); eq(rsn(c), 'focus-blocked'); c.destroy();
  });

  await t.test('4.5 onSubmitCompact returning false rolls back /compact and enters fallback', () => {
    const env = createEnv(), c = env.mkCtrl({ onSubmitCompact: () => false }), res = c.triggerSilentCompact();
    eq(res.ok, false); eq(st(c), 'fallback'); ok(rsn(c).length > 0);
    eq(env.ed.value, '', 'onSubmitCompact returning false must roll back /compact from editor'); c.destroy();
  });
});

test('Scenario 5: Native /compact observation, 86%->34% freed 52% receipt & verify-timeout', (t) => withTimers(t, async () => {
  const env = createEnv();
  let metrics = { conversationId: CID_1, compactedAtStepIndices: [], speed: { context: { usedFraction: 0.86 } } };
  setBridge(env, () => metrics);
  const c = env.mkCtrl({ compactThreshold: '80', performanceMode: 'performance' });
  await run(c); eq(dbg(c).lastSnapshot?.usedPct, 86);
  c.retryCompact(); await flush(); eq(st(c), 'compacting'); has(env.pill('compacting').textContent, '86%');

  metrics = { conversationId: CID_1, compactedAtStepIndices: [7], estimatedAfterCompaction: true, speed: { context: { usedFraction: 0.34 } } };
  await run(c); t.mock.timers.tick(950); eq(st(c), 'result');
  const rPill = env.pill('result');
  has(env.q('.ag-pcg-pill-msg', rPill).textContent, '86%', '34%'); has(env.q('.ag-pcg-tag', rPill).textContent, '52%');
  t.mock.timers.tick(5200); eq(st(c), ''); c.destroy();

  const env2 = createEnv(); setBridge(env2, { conversationId: CID_1, compactedAtStepIndices: [], speed: { context: { usedFraction: 0.86 } } });
  const c2 = env2.mkCtrl({ compactThreshold: '80' });
  await run(c2); c2.retryCompact(); await flush();
  t.mock.timers.tick(19500); eq(st(c2), 'fallback'); eq(rsn(c2), 'verify-timeout'); c2.destroy();
}));

test('Scenario 6: Structured brief extraction, 4-secret redaction, dimension isolation & Brief Drawer flow', async () => {
  const env = createEnv(), jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
  const msgs = [
    env.addMsg('user-message-bubble', 'Fix retry queue in src/core/scheduler.js:128 using sk-1234567890abcdef123456 and Bearer secret_bearer_tok_987.'),
    env.addMsg('planner-response-text', 'Implemented backoff guard in src/core/scheduler.js:128. TypeError: cannot read queue of undefined. ```js\nconst api_key="hidden_code_secret_123";\n```'),
    env.addMsg('user-message-bubble', `Check api_key=raw_secret_key_555 and ${jwt}.`),
    env.addMsg('planner-response-text', 'Decided on bounded queue drain. Run scheduler unit tests next.'),
  ];

  const brief = env.shield.extractStructuredBrief({ lang: 'en', doc: env.doc, win: env.win, findConvView: () => env.cv });
  const cleanBrief = env.shield.buildCleanBriefHelper({ lang: 'en', doc: env.doc, win: env.win, findConvView: () => env.cv }, 'focus on scheduler.js:128');
  const rawSec = ['sk-1234567890abcdef123456', 'secret_bearer_tok_987', 'raw_secret_key_555', jwt, 'hidden_code_secret_123'];
  noHas(brief, ...rawSec); noHas(cleanBrief, ...rawSec);
  has(brief, '[REDACTED', 'src/core/scheduler.js:128', 'TypeError: cannot read queue of undefined');

  const line = (p) => brief.split('\n').find((l) => l.startsWith(p)) || '';
  has(line('- Decisions:'), 'Implemented backoff guard');
  noHas(line('- Files & errors:'), 'Implemented backoff guard');
  noHas(line('- Next:'), 'Implemented backoff guard', 'TypeError: cannot read queue of undefined');

  let navPayload = null;
  const c = env.mkCtrl({ clearInitialDelayMs: 12, clearRetryMs: 12, onNavigateNewConversation: (p) => { navPayload = p; } });
  eq(c.openBriefDrawer().ok, true); eq(dbg(c).drawerOpen, true);
  const drw = env.q(DRW_SEL), ta = env.q('[data-testid="ag-prism-cg-brief-text"]', drw), focusIn = env.q('[data-testid="ag-prism-cg-brief-focus"]', drw);

  for (const [k, exp] of [['goal', '- Goal:'], ['decisions', '- Decisions:'], ['files', '- Files & errors:'], ['next', '- Next:']]) {
    const chip = env.act(drw, `chip:${k}`);
    chip.click(); eq(ga(chip, 'aria-pressed'), 'false'); noHas(ta.value, exp);
    chip.click(); eq(ga(chip, 'aria-pressed'), 'true'); has(ta.value, exp);
  }

  focusIn.value = 'Verify timeout guard'; env.ev(focusIn, 'input'); has(ta.value, 'Verify timeout guard');
  env.act(drw, 'drawer-go').click();
  eq(dbg(c).drawerOpen, false); has(navPayload?.prompt || '', 'Verify timeout guard'); ok(env.ssMap.get(PENDING_KEY));

  for (const m of msgs) m.remove();
  env.cv.setAttribute('data-cascade-id', CID_2); await sleep(40);
  has(env.ed.value, 'Verify timeout guard'); eq(env.ssMap.has(PENDING_KEY), false); c.destroy();
});

test('Scenario 7: Pulse #context-card dual-row fusion & detached pill gear controls', async (t) => {
  const mBtn = (e, r, m) => e.q(`button[data-ag-pcg-mode="${m}"]`, r), tBtn = (e, r, v) => e.q(`button[data-ag-pcg-th="${v}"]`, r);
  await t.test('7.1 #context-card renders dual mode/threshold rows & dual buttons with aria-pressed sync', () => {
    const e1 = createEnv({ pulse: true }), c1 = e1.mkCtrl(), sec = e1.q('[data-testid="ag-prism-context-guard-sec"]', e1.ctxCard);
    eq(e1.qa('button[data-ag-pcg-mode]', sec).length, 3); eq(e1.qa('button[data-ag-pcg-th]', sec).length, 5);
    ok(e1.q('.ag-pcg-clr[data-ag-pcg-act="clear"]', sec));
    mBtn(e1, sec, 'confirm').click(); eq(dbg(c1).mode, 'confirm');
    eq(ga(mBtn(e1, sec, 'confirm'), 'aria-pressed'), 'true'); eq(ga(mBtn(e1, sec, 'auto'), 'aria-pressed'), 'false'); c1.destroy();
  });

  await t.test('7.2 detached pill gear expands inline mode/threshold controls & stays mounted while switching', async () => {
    const e2 = createEnv({ pulse: false }), c2 = e2.mkCtrl({ mode: 'confirm', compactThreshold: '80', getContextSnapshot: snapFn(0.92) });
    eq(dbg(c2).cardMounted, false); await run(c2);
    const pill = e2.pill(); eq(ga(pill, 'data-opts'), '0'); e2.act(pill, 'gear').click(); eq(ga(pill, 'data-opts'), '1');
    const opts = e2.q('.ag-pcg-pill-opts', pill);
    eq(e2.qa('button[data-ag-pcg-mode]', opts).length, 3); eq(e2.qa('button[data-ag-pcg-th]', opts).length, 5);
    mBtn(e2, opts, 'notify').click();
    eq(dbg(c2).mode, 'notify'); ok(pill.isConnected, 'clicking inline mode inside gear must not unmount live pill');
    eq(ga(mBtn(e2, opts, 'notify'), 'aria-pressed'), 'true');
    tBtn(e2, opts, '90').click(); eq(dbg(c2).threshold, '90'); eq(ga(tBtn(e2, opts, '90'), 'aria-pressed'), 'true'); c2.destroy();
  });
});

test('Scenario 8: 11-locale completeness, pure i18n assets, copy audit, getStatus() & reduced motion', async (t) => {
  const { i18n, ui, doc, mkCtrl } = createEnv({ lang: 'ko' });
  await t.test('8.1 41 COPY keys x 11 locales, zero Han in non-CJK, no /compact, pure ASSETS & data-agi18n-ignore', () => {
    const keys = Object.keys(i18n.COPY); eq(keys.length, 41);
    for (const [k, vals] of Object.entries(i18n.COPY)) {
      eq(vals.length, 11, `COPY.${k} missing locales`);
      for (let i = 0; i < 11; i++) ok(typeof vals[i] === 'string' && vals[i].length > 0, `empty COPY.${k}[${i}]`);
      for (const idx of [2, 4, 5, 6, 7, 8, 9, 10]) eq(/[\u3400-\u9FFF\uF900-\uFAFF]/.test(vals[idx]), false, `Han in COPY.${k}[${idx}]`);
      if (k === 'compactingMsg' || k === 'titleTip') for (const v of vals) eq(v.includes('/compact'), false, `/compact in ${k}`);
    }
    eq(i18n.resolveLocaleIdx('vi-VN'), 9); eq(i18n.resolveLocaleIdx('pt-BR'), 10); eq(i18n.resolveLocaleIdx('pt'), 10);
    eq(i18n.ASSETS.CARD_CSS, undefined); eq(i18n.ASSETS.BANNER_CSS, undefined);
    eq(Object.values(i18n.ASSETS).some((v) => typeof v === 'function'), false);
    const probe = doc.createElement('div'); ui.markNoTranslate(probe); eq(ga(probe, 'data-agi18n-ignore'), 'true');
    for (const src of [I18N_SRC, UI_SRC, SHIELD_SRC, CLIENT_SRC]) for (const m of src.matchAll(/(?:tCopy|getCopyText)\('([^']+)'/g)) ok(Object.hasOwn(i18n.COPY, m[1]), m[1]);
    assertFileHygiene(CG_FILES.map((f) => path.join(ROOT, f)));
    assertCssHygiene(ui.CARD_CSS, 'Ch24 CARD_CSS'); assertCssHygiene(ui.BANNER_CSS, 'Ch24 BANNER_CSS');
  });

  await t.test('8.2 performanceMode=performance or motionLevel=off applies [data-cg-reduced="1"]', () => {
    const c = mkCtrl({ performanceMode: 'performance' }); eq(ga(doc.documentElement, 'data-cg-reduced'), '1');
    c.sync({ performanceMode: 'balanced', motionLevel: 'off' }); eq(ga(doc.documentElement, 'data-cg-reduced'), '1');
    c.sync({ performanceMode: 'balanced', motionLevel: 'ultra' }); eq(ga(doc.documentElement, 'data-cg-reduced'), null); c.destroy();
  });

  await t.test('8.3 getStatus() satisfies channel-specs.cjs:507 status contract before & after destroy()', () => {
    const c = mkCtrl(), live = c.getStatus();
    ok(live && typeof live.status === 'string' && live.status !== 'destroyed', 'live getStatus().status must be active/idle');
    c.destroy(); eq(dbg(c).destroyed, true); eq(c.getStatus().status, 'destroyed', 'destroyed getStatus().status must be destroyed');
  });
});

test('Scenario 9: B7-4 cross-session isolation under pushState across queued, compacting, fallback & brief-drawer', (t) => withTimers(t, async () => {
  const env = createEnv(); let resolveStale = null;
  const c = env.mkCtrl({
    compactThreshold: '80',
    getContextSnapshot: ({ cascadeId }) => (cascadeId === CID_1
      ? new Promise((r) => { resolveStale = () => r({ cascadeId: CID_1, usedFraction: 0.94, compactedCount: 0 }); })
      : Promise.resolve({ cascadeId, usedFraction: 0.22, compactedCount: 0 })),
  });

  await t.test('9.1 queued + stale CID_1 async snapshot dropped after pushState to CID_2', async () => {
    const pStale = run(c); env.go(CID_2); await flush(); resolveStale?.(); await pStale;
    eq(dbg(c).lastSnapshot?.cascadeId, CID_2); eq(dbg(c).lastSnapshot?.usedPct, 22); eq(dbg(c).countdownActive, false);
  });

  await t.test('9.2 compacting verifyTimer cleared immediately on pushState', async () => {
    env.go(CID_1); await flush(); c.retryCompact(); await flush(); eq(st(c), 'compacting');
    env.go(CID_2); await flush(); t.mock.timers.tick(20000); eq(st(c), '');
  });

  await t.test('9.3 fallback pill from CID_1 cleared on pushState to healthy CID_2', async () => {
    env.go(CID_1); await flush(); env.sBtn.disabled = true; c.retryCompact(); eq(st(c), 'fallback');
    env.go(CID_2); await flush(); eq(st(c), '', 'old fallback pill must clear on pushState switch');
  });

  await t.test('9.4 open brief-drawer closed on pushState switch', () => {
    eq(c.openBriefDrawer().ok, true); eq(dbg(c).drawerOpen, true); env.go(CID_1);
    eq(dbg(c).drawerOpen, false, 'brief-drawer must close on pushState switch'); eq(env.q(DRW_SEL), null);
  });
  c.destroy();
}));

test('Scenario 10: P1 regressions', async (t) => {
  await t.test('10.1 P1-1 URL ahead of stale DOM rejects CID mismatch & recovers on sync', async () => {
    let compactCalls = 0;
    const env = createEnv({ cid: CID_1 }), c = env.mkCtrl({ compactThreshold: '80', countdownMs: 8000, getContextSnapshot: snapFn((id) => (id === CID_1 ? 0.91 : 0.42)), onSubmitCompact: () => { compactCalls += 1; } });
    await run(c); eq(dbg(c).countdownActive, true);
    env.win.location.pathname = `/c/${CID_2}`;
    for (let i = 0; i < 2; i++) {
      const s = await run(c);
      eq(s.verifiedCid, false); eq(s.cidMismatch, true); eq(dbg(c).lastSnapshot, null); eq(dbg(c).countdownActive, false); eq(compactCalls, 0);
    }
    env.cv.setAttribute('data-cascade-id', CID_2);
    const s2 = await run(c);
    eq(s2.verifiedCid, true); eq(Boolean(s2.cidMismatch), false); eq(dbg(c).lastSnapshot?.cascadeId, CID_2); eq(dbg(c).lastSnapshot?.usedPct, 42);
    c.destroy();
  });

  await t.test('10.2 P1-3 Lexical cmd obj string payload & focus-blocked skips execCommand', () => {
    const eLex = createEnv({ lexical: true, strictFocus: true }), cmdObj = { type: 'CONTROLLED_TEXT_INSERTION_COMMAND' };
    let gotCmd = null, gotArg = null;
    eLex.ed.__lexicalEditor = {
      _commands: new Map([[cmdObj, new Set()]]), update(fn) { fn(); },
      dispatchCommand(cmd, p) { gotCmd = cmd; gotArg = p; if (cmd === cmdObj && typeof p === 'string') { eLex.ed.textContent = p; return true; } return false; },
    };
    const rLex = eLex.wr(); eq(rLex.ok, true); eq(rLex.method, 'lexical'); assert.strictEqual(gotCmd, cmdObj); assert.strictEqual(gotArg, '/compact'); eq(eLex.ed._focusCalls, 0);

    const eBlk = createEnv({ lexical: true, strictFocus: true });
    let execCalls = 0; eBlk.doc.execCommand = () => { execCalls += 1; return true; };
    const rBlk = eBlk.wr(); eq(rBlk.ok, false); eq(rBlk.reason, 'focus-blocked'); eq(execCalls, 0); eq(eBlk.doc.activeElement, eBlk.doc.body); eq(eBlk.txt(), '');
  });

  await t.test('10.3 P1-4 unconsumed click/Enter rolls back without 120s cooldown & async confirm passes', () => withTimers(t, async () => {
    const eA = createEnv({ lexical: true, consumeSend: false }); eA.addSlash('compact');
    eA.sBtn.addEventListener('click', () => setTimeout(() => { eA.ed.textContent = ''; }, 25));
    const cA = eA.lexCtrl({ sendConfirmMs: 40 });
    cA.triggerSilentCompact(); eq(st(cA), ''); tickSteps(t, 50, 25); await flush(); eq(st(cA), 'compacting'); cA.destroy();

    const env = createEnv({ lexical: true, consumeSend: false }); env.addSlash('compact');
    const c = env.lexCtrl({ compactThreshold: '80', sendConfirmMs: 30, getContextSnapshot: snapFn(0.88) });
    await run(c); c.retryCompact(); tickSteps(t, 70, 35); await flush();
    eq(env.txt(), ''); eq(st(c), 'fallback'); eq(rsn(c), 'no-send-btn');
    await run(c); eq(dbg(c).countdownActive, true, 'no-send-btn must not record 120s cooldown');
    env.sBtn.addEventListener('click', () => { env.ed.textContent = ''; });
    eq(c.retryCompact().ok, true); eq(st(c), 'compacting'); c.destroy();

    const eEnt = createEnv({ lexical: true, sendBtn: false }); let enters = 0;
    eEnt.ed.addEventListener('keyup', (ev) => { if (ev.key === 'Enter') enters += 1; }); eEnt.addSlash('compact');
    const cEnt = eEnt.lexCtrl({ sendConfirmMs: 30 });
    cEnt.triggerSilentCompact(); eq(enters, 1); eq(eEnt.txt(), '/compact');
    tickSteps(t, 70, 35); await flush(); eq(eEnt.txt(), ''); eq(st(cEnt), 'fallback'); eq(rsn(cEnt), 'no-send-btn'); cEnt.destroy();
  }));

  await t.test('10.4 P1-5 old notice stays compacting & low-threshold first sample shows 5s receipt', () => withTimers(t, async () => {
    const env = createEnv(); env.tid('div', 'cleared-step-notice');
    let metrics = { conversationId: CID_1, compactedAtStepIndices: [], speed: { context: { usedFraction: 0.86 } } };
    setBridge(env, () => metrics);
    const c = env.mkCtrl({ compactThreshold: '80', performanceMode: 'performance' });
    await run(c); c.retryCompact(); await flush(); eq(st(c), 'compacting');
    await run(c); t.mock.timers.tick(950); eq(st(c), 'compacting');

    metrics = { conversationId: CID_1, compactedAtStepIndices: [], estimatedAfterCompaction: true, speed: { context: { usedFraction: 0.34 } } };
    await run(c); t.mock.timers.tick(950); eq(st(c), 'result');
    const rPill = env.pill('result');
    has(env.q('.ag-pcg-pill-msg', rPill).textContent, '86%', '34%'); has(env.q('.ag-pcg-tag', rPill).textContent, '52%');
    t.mock.timers.tick(3500); eq(st(c), 'result'); t.mock.timers.tick(1800); eq(st(c), ''); c.destroy();
  }));

  await t.test('10.5 P1-6 reject non-empty B', async () => {
    const env = createEnv({ cid: CID_1 });
    env.addMsg('user-message-bubble', 'Task A'); env.addMsg('planner-response-text', 'Decided A.');
    let navPayload = null;
    const c = env.mkCtrl({ clearInitialDelayMs: 12, clearRetryMs: 12, onNavigateNewConversation: (p) => { navPayload = p; } });
    c.openBriefDrawer(); env.act(env.doc, 'drawer-go').click(); ok(navPayload?.prompt && env.ssMap.has(PENDING_KEY));
    env.go(CID_2); await run(c); await sleep(40);
    eq(env.ed.value, ''); eq(env.ssMap.has(PENDING_KEY), false); c.destroy();
  });

  await t.test('10.6 P1-7 redacts PEM/JSON/URI', async () => {
    const env = createEnv(), pem = '-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcw\n-----END PRIVATE KEY-----';
    const red = env.shield.redactText(`${pem} {"api_key": "secret_json_value_999"} postgres://dbuser:dbpass@db.example.com:5432/app`);
    noHas(red, 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcw', 'secret_json_value_999', 'dbuser', 'dbpass');
    has(red, '[REDACTED_KEY]', '[REDACTED]', 'postgres://[REDACTED]@db.example.com:5432/app');
    let navPayload = null; const c = env.mkCtrl({ onNavigateNewConversation: (p) => { navPayload = p; } });
    c.openBriefDrawer();
    const drw = env.q(DRW_SEL), ta = env.q('[data-testid="ag-prism-cg-brief-text"]', drw), edit = (v) => { ta.value = v; env.ev(ta, 'input'); };
    edit('Manual sk-1234567890abcdef123456 and postgres://u1:p1@db.local/prod');
    env.act(drw, 'drawer-copy').click(); await flush();
    noHas(env.clip[0], 'sk-1234567890abcdef123456', 'u1:p1@');
    has(env.clip[0], '[REDACTED_TOKEN]', 'postgres://[REDACTED]@db.local/prod');
    edit('Apply "api_key": "secret_edit_value_777" and postgres://u2:p2@host.io/app');
    env.act(drw, 'drawer-go').click();
    const saved = JSON.parse(env.ssMap.get(PENDING_KEY) || '{}');
    for (const s of [navPayload?.prompt || '', saved.prompt || '']) { noHas(s, 'secret_edit_value_777', 'u2:p2@'); has(s, '[REDACTED]', 'postgres://[REDACTED]@host.io/app'); }
    c.destroy();
  });

  await t.test('10.7 P1-8 zero style leak', () => {
    const env = createEnv({ pulse: true }), c = env.mkCtrl();
    for (let i = 0; i < 3; i++) {
      eq(c.openBriefDrawer().ok, true);
      env.ev(env.doc, i % 2 === 0 ? 'keydown' : 'pointerdown', i % 2 === 0 ? { key: 'Escape' } : { target: env.doc.body });
      eq(dbg(c).drawerOpen, false);
    }
    ok(env.qa('style', env.doc.head).length <= 1); eq(env.qa('style', env.doc.body).length, 0);
    c.openBriefDrawer(); c.destroy();
    eq(env.qa('style', env.doc.head).length, 0); eq(env.qa('style', env.doc.body).length, 0);
    eq(env.qa('[data-ag-prism-cg-owned="1"]').length, 0);
    eq(env.qa('style', env.doc.getElementById('ag-prism-pulse-bar').shadowRoot).length, 0);
  });
});

test('Scenario 11: TOP_CARDS/.ag-cs-dual-stage anchor & B10-3/isScrollTopBtn shield',()=>{
 const e=createEnv(),setR=(el,l,t,r,b)=>{el.getBoundingClientRect=()=>({left:l,top:t,right:r,bottom:b,width:r-l,height:b-t})};setR(e.box,120,560,680,630);
 for(const[tag,at,l,t,r,b,exp]of[['div',{'data-testid':'inline-permission-card'},140,490,620,552,490],['div',{'data-testid':'input-box-notification-card'},120,470,660,540,470],['div',{class:'ag-cs-dual-stage'},150,450,500,530,450],['div',{'data-testid':'computer-confirmation-card'},720,460,900,540,560],['div',{'data-testid':'computer-permissions-card'},140,260,600,320,560]]){const n=e.mk(tag,at,e.cv);setR(n,l,t,r,b);eq(e.ui.measureAnchor(e.doc,()=>e.cv,e.shield.isNodeVisible,e.shield.inSidePanel).top,exp);n.remove()}
 const sp=e.mk('div',{'data-testid':'side-question-panel'},e.cv);setR(e.mk('div',{'data-testid':'inline-permission-card'},sp),120,440,600,520);eq(e.ui.measureAnchor(e.doc,()=>e.cv,e.shield.isNodeVisible,e.shield.inSidePanel).top,560);sp.remove();
 let active=null,rawTop=300;Object.defineProperty(e.vp,'scrollTop',{configurable:true,get:()=>rawTop,set:(v)=>{rawTop=Math.max(0,v)}});
 const sh=e.shield.engageScrollShield({win:e.win,doc:e.doc,nowFn:()=>5000,shieldMs:2000,maxMs:5000,getStartCid:()=>CID_1,detectCascadeId:()=>CID_1,isStreaming:()=>false,isDestroyed:()=>false,onUserScrollAt:()=>{},getActiveShield:()=>active,setActiveShield:(h)=>{active=h},findConvView:()=>e.cv});
 e.ev(e.mk('button',{class:'agy-scroll-bottom top-4','aria-label':'Scroll to top'},e.cv),'pointerdown',{button:0});eq(sh.active,true);
 e.ev(e.vp,'pointerdown',{button:1});e.win.__agPrismMiddleScrollActive=true;e.vp.scrollTop=520;e.ev(e.vp,'scroll');eq(e.vp.scrollTop,520);e.win.__agPrismMiddleScrollActive=false;
 e.ev(e.mk('button',{class:'agy-scroll-bottom bottom-4','aria-label':'Scroll to bottom'},e.cv),'pointerdown',{button:0});eq(sh.active,false);
});
test('Scenario 12: persistMode sync, off no-pill & resize re-anchor',async()=>{
 const e=createEnv(),sets=[],liveCfg={contextGuardMode:'auto'},rz=[];let rafs=0;
 e.win.__agPrismSetting=(s)=>sets.push(JSON.parse(s));e.win.__agPrism={getState:()=>({cfg:liveCfg})};
 e.win.addEventListener=(t,fn)=>{if(t==='resize')rz.push(fn)};e.win.removeEventListener=(t,fn)=>{if(t==='resize'){const i=rz.indexOf(fn);if(i>=0)rz.splice(i,1)}};
 e.win.requestAnimationFrame=(fn)=>{rafs+=1;Promise.resolve().then(fn);return rafs};e.win.cancelAnimationFrame=()=>{};
 const c=e.mkCtrl({compactThreshold:'off',getContextSnapshot:snapFn(0.88)});
 c.setMode('confirm');eq(liveCfg.contextGuardMode,'confirm');eq(sets.some((x)=>x.key==='contextGuardMode'&&x.value==='confirm'),true);
 await run(c);eq(st(c),'');eq(e.q(PILL_SEL),null);
 c.sync({compactThreshold:'80'});await run(c);await flush();eq(st(c),'confirm');const b0=rafs;rz.forEach((f)=>f());await flush();ok(rafs>b0);
 c.destroy();eq(rz.length,0);
});
