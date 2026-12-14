// Obsidian Prism — Ch24 Context Guard 第 3 层：DOM/RPC 探针、ScrollShield、三阶写入与脱敏交接
(function(root){
'use strict';
const G=root||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
if(!G)return;
const load=(key,rel)=>G[key]||(typeof require==='function'?(()=>{try{return require(rel)}catch{return null}})():null)||null;
const I=load('__agPrismContextGuardI18n','./context-guard-i18n.js'),UI=load('__agPrismContextGuardUi','./context-guard-ui.js')||{};
const A=I?.ASSETS||{},S=A.SEL||{};
const THRESHOLDS=A.THRESHOLDS||['off','75','80','85','90'],MODES=A.MODES||['notify','auto'];
const GUID_RE=A.GUID_RE||/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCROLL_NAV_KEYS=A.SCROLL_NAV_KEYS||new Set(['PageUp','PageDown','ArrowUp','ArrowDown','Home','End',' ']);
const safe=(fn)=>{try{return fn()}catch{}},hasOwn=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const ga=(el,key)=>el?.getAttribute?.(key),q=(el,sel)=>el?.querySelector?.(sel)||null,qa=(el,sel)=>Array.from(el?.querySelectorAll?.(sel)||[]);
const mkEv=(Ctor,type,init)=>{try{return typeof Ctor==='function'?new Ctor(type,init):null}catch{return null}};
const resolveLocaleIdx=(lang,doc,win)=>I?.resolveLocaleIdx?.(lang,doc,win)??2;
const tCopy=(key,idx)=>I?.getCopyText?.(key,idx)??'';
const routeKeyOf=(win)=>{const loc=win?.location;return loc?`${loc.pathname||''}|${loc.search||''}|${loc.hash||''}`:''};
function redactText(input,keepLines=false){
const out=String(input||'').replace(/```[\s\S]*?```/g,' [code] ')
.replace(/-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----[\s\S]*?-----END (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/g,'[REDACTED_KEY]')
.replace(/([a-z][a-z0-9+.-]*:\/\/)[^\s:@/]*:[^\s@/]+@/gi,'$1[REDACTED]@')
.replace(/([?&](?:api_?key|key|token|access_token|refresh_token|secret|password)=)[^&\s]+/gi,'$1[REDACTED]')
.replace(/(["']?(?:api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|client[_-]?secret|secret[_-]?key|secret|password|passwd|token)["']?\s*[:=]\s*)(["']?)[^\s"',;}\])]{6,}\2/gi,'$1$2[REDACTED]$2')
.replace(/\b((?:api_?key|access_token|refresh_token|client_secret|secret_?key|password|token)\s*[:=]\s*["']?)[^\s"',;}\])]+/gi,'$1[REDACTED]')
.replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi,'Bearer [REDACTED]')
.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,'[REDACTED_JWT]')
.replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{25,}|AKIA[0-9A-Z]{16})\b/g,'[REDACTED_TOKEN]');
return keepLines?out.replace(/[^\S\n]+/g,' ').replace(/ *\n */g,'\n').trim():out.replace(/\s+/g,' ').trim();
}
function parseClearCommand(raw){
const match=/^\/clear(?:\s+([\s\S]+))?$/i.exec(String(raw||'').replace(/\u200b/g,'').trim());
if(!match)return null;
const arg=String(match[1]||'').trim();
if(!arg||arg.toLowerCase()==='keep')return{mode:'keep',focus:''};
return /^(?:blank|empty|fresh)$/i.test(arg)?{mode:'blank',focus:''}:{mode:'keep',focus:redactText(arg).slice(0,240)};
}
function clipAtBoundary(text,maxLen){
const str=String(text||'');if(str.length<=maxLen)return str;
const head=str.slice(0,maxLen),cut=Math.max(head.lastIndexOf('. '),head.lastIndexOf('.\n'),head.lastIndexOf('\n'),head.lastIndexOf('; '),head.lastIndexOf('。'),head.lastIndexOf('；'));
if(cut>maxLen*0.45)return head.slice(0,cut+1).trim();
const sp=head.lastIndexOf(' ');return(sp>maxLen*0.6?head.slice(0,sp):head).trim()+'...';
}
const FILE_RE=/(?:[\w@.-]+\/){1,6}[\w@.-]+\.[A-Za-z0-9]{1,8}(?::\d+(?::\d+)?)?|[\w@.-]+\.(?:js|mjs|cjs|ts|tsx|jsx|json|css|html|md|py|ps1|sh|cs|swift)(?::\d+(?::\d+)?)?/g;
const ERR_RE=/\b(?:Error|TypeError|ReferenceError|SyntaxError|FAIL|FAILED|Exception|exit code|AssertionError)\b/i;
const DECISION_RE=/已(?:完成|修改|实现|修復|修复|新增|删除|決定|决定|采用|確認|确认)|決定|决定|采用|方案|結論|结论|修復|修复|完成|added|fixed|implemented|decided|chose|resolved|completed|replaced|refactored|now uses/i;
const CHATTER_RE=/^(?:ok|okay|sure|thanks|thank you|got it|understood|great|perfect|好的|收到|明白|谢谢|了解)[!.。！\s]*$/i;
const splitSents=(txt)=>String(txt||'').split(/(?<=[。！？；])|(?<=[.!?;])\s+|(?<=\n)/).map((seg)=>seg.trim()).filter((seg)=>seg.length>1);
function extractStructuredBrief({lang,doc,win,findConvView:findCv},options={}){
const idx=resolveLocaleIdx(lang,doc,win),cv=findCv()||doc,sec={goal:true,decisions:true,files:true,next:true,...(options.sections||{})};
const maxLen=Number.isFinite(options.maxLen)?options.maxLen:(A.MAX_BRIEF||2200);
const userMsgs=qa(cv,S.USER_BUBBLE).map((nd)=>redactText(nd.textContent||'')).filter(Boolean);
const agentMsgs=qa(cv,S.AGENT_BUBBLE).map((nd)=>redactText(nd.textContent||'')).filter(Boolean);
const out=[tCopy('briefHead',idx)],push=(key,txt,cap)=>{const cl=clipAtBoundary(txt,cap);if(cl)out.push(`- ${tCopy(key,idx)}: ${cl}`)};
const picked=[],errs=new Set();
if(sec.goal){push('briefGoal',userMsgs[0]||'',260);if(userMsgs.length>1)push('briefLatest',userMsgs[userMsgs.length-1],220)}
if(sec.decisions){
for(const msg of agentMsgs)for(const seg of splitSents(msg)){
if(seg.length<12||seg.length>260||CHATTER_RE.test(seg)||!DECISION_RE.test(seg)||picked.includes(seg))continue;
picked.push(seg);if(picked.length>=4)break;
}
if(picked.length)push('secDec',picked.slice(0,4).join(' | '),600);else push('briefLatest',agentMsgs[agentMsgs.length-1]||'',380);
}
if(sec.files){
const files=new Set();
for(const msg of [...userMsgs,...agentMsgs]){
for(const hit of(msg.match(FILE_RE)||[]).slice(0,6))files.add(hit);
for(const seg of splitSents(msg)){if(seg.length<6||seg.length>180||!ERR_RE.test(seg)||picked.includes(seg))continue;errs.add(seg);if(errs.size>=2)break}
}
const parts=[];if(files.size)parts.push([...files].slice(0,8).join(', '));if(errs.size)parts.push([...errs].slice(0,2).join(' | '));
if(parts.length)out.push(`- ${tCopy('secFiles',idx)}: ${parts.join(' || ')}`);
}
if(sec.next){
push('briefNext',splitSents(agentMsgs[agentMsgs.length-1]||'').filter((seg)=>!picked.includes(seg)&&!errs.has(seg)).slice(-2).join(' '),240);
if(options.focus)push('briefNext',redactText(options.focus),220);
}
out.push('',tCopy('briefTail',idx));const body=out.join('\n');
return body.length<=maxLen?body:clipAtBoundary(body,maxLen);
}
const buildCleanBriefHelper=(ctx,focus='')=>extractStructuredBrief(ctx,{focus,maxLen:1200}).slice(0,1200);
function findProtoDesc(obj,prop){
for(let cur=obj?Object.getPrototypeOf(obj):null;cur;cur=Object.getPrototypeOf(cur)){const desc=Object.getOwnPropertyDescriptor(cur,prop);if(desc)return desc}
return null;
}
const isEditableTarget=(tg)=>Boolean(tg&&typeof tg==='object'&&(/^(?:INPUT|TEXTAREA|SELECT)$/i.test(String(tg.tagName||''))||tg.isContentEditable||ga(tg,'contenteditable')==='true'||tg.closest?.('[contenteditable="true"],[data-lexical-editor="true"]')));
const TOP_BTN_RE=/(?:scroll\s*to\s*top|back\s*to\s*top|顶部|頂部|先頭|맨\s*위|arriba|haut|oben|yukari|len\s*dau|topo)/i;
function isScrollTopBtn(el){
if(!el)return false;
const cls=typeof el.className==='string'?el.className:String(ga(el,'class')||'');
if(el.classList?.contains?.('bottom-4')||/\bbottom-\d+\b/.test(cls))return false;
if(el.classList?.contains?.('top-4')||/\btop-\d+\b/.test(cls))return true;
if(TOP_BTN_RE.test(`${ga(el,'aria-label')||''} ${ga(el,'title')||''} ${ga(el,'data-testid')||''}`)||(el.style?.top&&!el.style?.bottom))return true;
const pd=el.querySelector?.('path')?.getAttribute?.('d')||'';
return Boolean(pd&&pd.includes('L480-780')&&!pd.includes('L480-180'));
}
function engageScrollShield(ctx){
const {doc,nowFn,shieldMs,maxMs,getStartCid,detectCascadeId,isStreaming:isStFn,isDestroyed,onUserScrollAt,getActiveShield,setActiveShield,findConvView:findCv}=ctx;
const prev=getActiveShield();if(prev){safe(()=>prev.release());setActiveShield(null)}
const vp=q(findCv(),S.VIEWPORT)||q(doc,S.VIEWPORT);
if(!vp||vp.isConnected===false)return{active:false,release(){}};
const shWin=ctx.win||doc?.defaultView||(typeof window!=='undefined'?window:null);
const isMidCruise=()=>Boolean(shWin?.__agPrismMiddleScrollActive||G?.__agPrismMiddleScrollActive);
const startCid=getStartCid(),hadTop=hasOwn(vp,'scrollTop'),ownTop=hadTop?Object.getOwnPropertyDescriptor(vp,'scrollTop'):null;
const protoTop=findProtoDesc(vp,'scrollTop'),desc=protoTop?.get&&protoTop?.set?protoTop:(ownTop?.get&&ownTop?.set?ownTop:null);
let rawTop=desc?0:(Number(vp.scrollTop)||0),pinned=0,intentUntil=0,dy=0,drag=false,rel=false,sawSt=false,relT=null,topOv=false;
const getTop=desc?()=>Number(desc.get.call(vp))||0:()=>rawTop;
const setTop=desc?(val)=>safe(()=>desc.set.call(vp,val)):(val)=>{rawTop=Math.max(0,Number(val)||0)};
pinned=getTop();
const t0=nowFn(),unsubs=[],ovs=[],shieldGet=()=>getTop();
const isIntent=()=>drag||nowFn()<=intentUntil,mark=(ms=400)=>{intentUntil=Math.max(intentUntil,nowFn()+ms)};
const handle={active:true,release:()=>{}};
const release=()=>{
if(rel)return;rel=true;handle.active=false;
if(relT){clearTimeout(relT);relT=null}
while(unsubs.length)safe(()=>unsubs.pop()());
if(topOv){topOv=false;safe(()=>{const cur=Object.getOwnPropertyDescriptor(vp,'scrollTop');if(cur?.get!==shieldGet)return;if(!hadTop)delete vp.scrollTop;else if(ownTop)Object.defineProperty(vp,'scrollTop','value' in ownTop?{...ownTop,value:getTop()}:ownTop)})}
while(ovs.length){const it=ovs.pop();safe(()=>{if(Object.getOwnPropertyDescriptor(vp,it.nm)?.value!==it.fn)return;if(!it.had)delete vp[it.nm];else if(it.dc)Object.defineProperty(vp,it.nm,it.dc)})}
if(getActiveShield()===handle)setActiveShield(null);
};
handle.release=release;
safe(()=>{
if(hadTop&&ownTop?.configurable===false)return;
Object.defineProperty(vp,'scrollTop',{configurable:true,enumerable:Boolean(ownTop?.enumerable),get:shieldGet,set:(val)=>{if(isMidCruise()){setTop(val);pinned=getTop();mark(320)}}});
topOv=true;
});
for(const nm of ['scrollTo','scroll','scrollBy'])safe(()=>{
const had=hasOwn(vp,nm),dc=had?Object.getOwnPropertyDescriptor(vp,nm):null;
if(had&&dc?.configurable===false)return;
const fn=()=>{};Object.defineProperty(vp,nm,{configurable:true,writable:true,enumerable:Boolean(dc?.enumerable),value:fn});
ovs.push({nm,had,dc,fn});
});
const onW=(ev)=>{dy=Number(ev?.deltaY)||0;onUserScrollAt(nowFn());mark(420)};
const onT=()=>{dy=0;onUserScrollAt(nowFn());mark(480)};
const onPD=(ev)=>{
const tg=ev?.target,btn=tg?.closest?.('button');
if(tg?.closest?.('[data-testid="conversation-row-sidebar"]')){release();return}
if(btn&&!isScrollTopBtn(btn)&&/scroll.?to.?bottom|滚动到底部|回到最新/i.test(`${ga(btn,'aria-label')||''} ${ga(btn,'data-testid')||''} ${btn.textContent||''}`)){release();return}
if(ev?.button===1&&(tg===vp||vp.contains?.(tg))){dy=0;drag=true;onUserScrollAt(nowFn());mark(600);return}
if(tg===vp||vp.contains?.(tg)){drag=true;mark(450)}
};
const onPM=(ev)=>{if(isMidCruise()||(drag&&(ev?.buttons===undefined||ev.buttons>0)))mark(350)};
const onPU=()=>{if(drag){drag=false;mark(220)}};
const onKD=(ev)=>{if(!ev||!SCROLL_NAV_KEYS.has(ev.key)||isEditableTarget(ev.target))return;dy=/Up|Home/.test(ev.key)?-1:1;onUserScrollAt(nowFn());mark(380)};
const onSc=()=>{
if(rel||isDestroyed())return;const cur=getTop();
if(isMidCruise()){mark(320);pinned=cur;return}
if((!isIntent()||(dy<0&&cur-pinned>260))&&Math.abs(cur-pinned)>1){setTop(pinned);return}
pinned=cur;if(isIntent()&&dy>0&&(Number(vp.scrollHeight)||0)-(Number(vp.clientHeight)||0)-cur<=24)release();
};
const passive={passive:true},capPas={passive:true,capture:true};
for(const [tg,ev,fn,opt] of [[vp,'wheel',onW,capPas],[doc,'wheel',onW,capPas],[vp,'touchstart',onT,passive],[vp,'touchmove',onT,passive],[doc,'pointerdown',onPD,true],[doc,'pointermove',onPM,true],[doc,'pointerup',onPU,true],[doc,'pointercancel',onPU,true],[doc,'keydown',onKD,true],[vp,'scroll',onSc,false]]){
if(!tg?.addEventListener)continue;tg.addEventListener(ev,fn,opt);unsubs.push(()=>tg.removeEventListener?.(ev,fn,opt));
}
const sched=(ms)=>{
if(rel||isDestroyed())return;
relT=setTimeout(()=>{
relT=null;if(rel||isDestroyed()||vp.isConnected===false){release();return}
const curCid=detectCascadeId();if(startCid!=='default-session'&&curCid!=='default-session'&&curCid!==startCid){release();return}
const el=nowFn()-t0,st=isStFn();if(st)sawSt=true;
if(el<maxMs&&(st||(sawSt&&(sawSt=false)))){sched(Math.min(st?600:900,maxMs-el));return}
release();
},ms);relT?.unref?.();
};
sched(shieldMs);setActiveShield(handle);return handle;
}
const HIDDEN_RE=/(?:^|\s)(?:hidden|invisible)(?:\s|$)/;
const inSidePanel=(nd)=>Boolean(nd?.closest?.(S.SIDE_PANEL));
function isNodeVisible(el){
if(!el||el.hidden===true||el.isConnected===false||ga(el,'aria-hidden')==='true'||ga(el,'hidden')!==null)return false;
if(el.style&&(el.style.display==='none'||el.style.visibility==='hidden'))return false;
if(el.classList?.contains?.('hidden')||el.classList?.contains?.('invisible')||(!el.classList&&HIDDEN_RE.test(String(el.className||''))))return false;
if(el.closest?.('[hidden],[inert],[aria-hidden="true"],.hidden,.invisible')||el.closest?.(S.COLLAPSED))return false;
if(typeof el.checkVisibility==='function'&&!safe(()=>el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})))return false;
if(typeof el.getBoundingClientRect==='function'){const rect=safe(()=>el.getBoundingClientRect());if(rect&&(rect.width<=0||rect.height<=0))return false}
return true;
}
const isClickable=(btn)=>Boolean(btn&&!inSidePanel(btn)&&!btn.disabled&&!btn.hasAttribute?.('disabled')&&ga(btn,'aria-disabled')!=='true'&&typeof btn.click==='function');
const findConvView=(doc)=>q(doc,`${S.CONV}[data-active="true"],${S.CONV}[data-focused="true"]`)||q(doc,S.CONV);
const getPulseHost=(doc,scope)=>{const cv=scope||findConvView(doc);return(cv&&q(cv,S.PULSE_BAR))||doc?.getElementById?.('ag-prism-pulse-bar')||q(doc,S.PULSE_BAR)};
const countConvBubbles=(docOrCv)=>qa(docOrCv?.matches?.(S.CONV)?docOrCv:(findConvView(docOrCv)||docOrCv),S.BUBBLE).filter((nd)=>!inSidePanel(nd)).length;
const noticeCount=(scope,doc)=>{const rootEl=scope||findConvView(doc);return rootEl?qa(rootEl,'[data-testid="cleared-step-notice"]').filter((nd)=>!inSidePanel(nd)).length:0};
function isStreamingHelper(doc,convScope){
if(ga(doc?.documentElement,'data-ag-cs-stream-active')==='1')return true;
const sc=convScope!==undefined?convScope:findConvView(doc);
const list=sc?(sc.matches?.(S.STREAM)?[sc,...qa(sc,S.STREAM)]:qa(sc,S.STREAM)):qa(doc,S.STREAM);
return list.some((el)=>el&&!el.disabled&&!el.hasAttribute?.('disabled')&&ga(el,'aria-disabled')!=='true'&&!inSidePanel(el)&&!el.closest?.(S.DIALOG_SKIP)&&isNodeVisible(el));
}
function hasPendingApprovalHelper(doc,cvArg){
const cv=cvArg!==undefined?cvArg:findConvView(doc),scopes=cv?[cv]:[];
if(doc&&doc!==cv)scopes.push(doc);
return scopes.some((sc)=>
qa(sc,S.APPROVAL_CONTAINER).some((el)=>el&&!inSidePanel(el)&&isNodeVisible(el)&&!el.closest?.('[data-testid="ask-question-entry-readonly"],'+S.DIFF_SKIP)&&(ga(el,'data-testid')!=='ask-question-option'||ga(el,'aria-disabled')!=='true'))||
qa(sc,S.APPROVAL_BTN).some((btn)=>btn&&!inSidePanel(btn)&&isNodeVisible(btn)&&!btn.disabled&&ga(btn,'aria-disabled')!=='true'&&!btn.closest?.(S.DIFF_SKIP+',[data-testid="agent-input-box"]')));
}
const hasPendingApproval=(doc,snap,extraFn)=>Boolean(snap?.pendingApproval===true||(typeof extraFn==='function'&&extraFn())||hasPendingApprovalHelper(doc,snap?.convView));
function findComposerHelper(doc,cvArg,domCache=null,fresh=false){
if(!fresh&&domCache?.ed&&domCache.ed.isConnected!==false&&!inSidePanel(domCache.ed)&&isNodeVisible(domCache.ed)&&(!cvArg||cvArg.contains?.(domCache.ed)))return domCache.ed;
const ok=(el)=>el&&!inSidePanel(el)&&isNodeVisible(el);
const inBox=(sc)=>{if(!sc)return null;for(const box of qa(sc,S.COMPOSER))if(ok(box)){const ed=qa(box,S.EDITOR).find(ok);if(ed)return ed}return null};
const found=(cvArg?inBox(cvArg):null)||inBox(doc)||qa(cvArg||doc,S.EDITOR).find((el)=>ok(el)&&el.closest?.(S.COMPOSER+',[data-testid="composer-editor"]'))||null;
if(domCache)domCache.ed=found;return found;
}
const detectHostCompacting=(doc,sc)=>qa(sc||findConvView(doc)||doc,'[data-testid*="compact"],[data-compacting="true"]').some((el)=>!inSidePanel(el)&&isNodeVisible(el)&&(ga(el,'data-compacting')==='true'||/compact/i.test(String(el.textContent||''))));
function readFiberSlot(rootFiber){
for(let fb=rootFiber,hops=0;fb&&hops<24;fb=fb.return,hops++){
const pr=fb.memoizedProps,val=pr?.cascadeId||pr?.conversationId||pr?.activeConversationId;
if(typeof val==='string'&&GUID_RE.test(val.trim()))return val.trim().toLowerCase();
}
return '';
}
const scanFiber=(el,maxHops,pick)=>safe(()=>{for(const key in el||{})if(key[0]==='_'&&key.startsWith('__react'))for(let fb=el[key],hops=0;fb&&hops<maxHops;fb=fb.return,hops++){const hit=pick(fb);if(hit)return hit}})||'';
function findFiberCid(startEl,cache=null,routeKey='',fresh=false){
return safe(()=>{
if(!startEl||startEl.isConnected===false)return '';
if(cache&&!cache.dirty&&cache.cv===startEl&&cache.route===routeKey&&cache.domNode?.isConnected!==false){
if(!fresh&&cache.cid)return cache.cid;
if(cache.propKey){const fast=readFiberSlot(cache.domNode?.[cache.propKey]);if(fast){cache.cid=fast;cache.dirty=false;return fast}if(fresh){cache.cid='';cache.dirty=true}}
}
for(let nd=startEl,depth=0;nd&&depth<4;nd=nd.parentElement,depth++)for(const propKey in nd){
if(propKey[0]!=='_'||!propKey.startsWith('__react'))continue;
const rf=nd[propKey];if(!rf?.return)continue;
const hit=readFiberSlot(rf);if(hit){if(cache)Object.assign(cache,{dirty:false,cv:startEl,route:routeKey,domNode:nd,propKey,cid:hit});return hit}
}
if(cache&&fresh){cache.cid='';cache.dirty=true}
return '';
})||'';
}
const extractUrlCid=(win)=>{const match=/\/c\/([0-9a-f-]{36})/i.exec(String(win?.location?.pathname||''));return match&&GUID_RE.test(match[1])?match[1].toLowerCase():''};
const extractPaneCid=(cv,fiberFn=findFiberCid,cache=null,routeKey='',fresh=false)=>{
const raw=String(ga(cv,'data-cascade-id')||ga(cv?.closest?.('[data-cascade-id]'),'data-cascade-id')||'').trim();
return GUID_RE.test(raw)?raw.toLowerCase():(cv&&fiberFn?fiberFn(cv,cache,routeKey,fresh)||'':'');
};
function cidState(cvOrFn,win,cache=null,fresh=false){
return safe(()=>{
const cv=typeof cvOrFn==='function'?cvOrFn():cvOrFn;
const paneCid=extractPaneCid(cv,findFiberCid,cache,routeKeyOf(win),fresh),urlCid=extractUrlCid(win);
const cidMismatch=Boolean(urlCid&&paneCid&&urlCid!==paneCid);
return{cid:cidMismatch?'':(paneCid||urlCid||'default-session'),paneCid,urlCid,cidMismatch};
})||{cid:'default-session',paneCid:'',urlCid:'',cidMismatch:false};
}
const detectCascadeIdHelper=(cvOrFn,win,cache=null,fresh=false)=>{const st=cidState(cvOrFn,win,cache,fresh);return st.cidMismatch?'':(st.cid||'default-session')};
function readPanePulseBarPct(cid,cv,win){
if(!GUID_RE.test(cid)||!cv)return null;
const urlCid=extractUrlCid(win);if(urlCid&&urlCid!==cid)return null;
const telApi=win?.__agPrismTelemetry,low=(val)=>String(val||'').trim().toLowerCase();
const cvCid=low(ga(cv,'data-cascade-id')||ga(cv?.closest?.('[data-cascade-id]'),'data-cascade-id'));
if(cvCid&&cvCid!==cid)return null;
for(const bar of qa(cv,S.PULSE_BAR)){
if(!bar||inSidePanel(bar))continue;
const barCv=bar.closest?.(S.CONV);if(barCv&&barCv!==cv)continue;
const barCid=low(ga(bar,'data-cascade-id')||ga(bar,'data-conversation-id')||ga(bar,'data-ag-prism-cid'));
if(barCid&&barCid!==cid)continue;
const ts=telApi?.getSnapshotForBar?safe(()=>telApi.getSnapshotForBar(bar)):null;
const telCid=low(ts?.conversationId||ts?.cascadeId||ts?.speed?.conversationId);
if((telCid&&telCid!==cid)||(ts&&(ts.connection==='local-estimate'||ts.source==='local-estimate')))continue;
if(!(barCid===cid||telCid===cid||(!telApi&&cvCid===cid)))continue;
const pm=/(\d+(?:\.\d+)?)\s*%/.exec(bar.shadowRoot?.getElementById?.('context-percent')?.textContent||'');
if(pm)return Math.round(Number(pm[1]));
}
return null;
}
function sampleContextSnapshotHelper({win,options={},navEpoch,convView,cid,urlCid,paneCid,cidMismatch,fiberCache=null,routeKey}){
const base={compactedCount:0,estimatedAfterCompaction:false,navEpoch,convView};
const okSnap=(frac,id)=>({...base,cascadeId:id,verifiedCid:true,usedFraction:frac,usedPct:Math.round(Math.max(0,frac)*100)});
const bad=(ex)=>({...base,cascadeId:'',verifiedCid:false,usedFraction:null,usedPct:null,...ex});
const effRoute=routeKey!==undefined?routeKey:routeKeyOf(win);
const checkUrl=()=>{const uVal=extractUrlCid(win),pVal=extractPaneCid(convView,findFiberCid,fiberCache,effRoute,false);return uVal&&pVal&&uVal!==pVal?false:uVal};
if(cidMismatch||(urlCid&&paneCid&&urlCid!==paneCid)||(urlCid===undefined&&checkUrl()===false))return Promise.resolve(bad({cidMismatch:true}));
if(typeof options.getContextSnapshot==='function'){
return Promise.resolve(options.getContextSnapshot({cascadeId:cid})).then((raw)=>{
const lv=checkUrl();if(lv===false)return bad({cidMismatch:true});
const rCid=typeof raw?.cascadeId==='string'?raw.cascadeId.trim().toLowerCase():'';
if(!raw||!Number.isFinite(raw.usedFraction)||raw.verifiedCid===false||(hasOwn(raw,'cascadeId')&&!rCid)||(rCid&&cid&&rCid!==cid))return bad();
const fCid=rCid||cid;if(lv&&fCid&&lv!==fCid)return bad({cidMismatch:true});
const res={...okSnap(raw.usedFraction,fCid),compactedCount:Number(raw.compactedCount)||0,estimatedAfterCompaction:raw.estimatedAfterCompaction===true};
if(raw.streaming!==undefined)res.streaming=Boolean(raw.streaming);if(raw.draft!==undefined)res.draft=String(raw.draft);if(raw.pendingApproval!==undefined)res.pendingApproval=Boolean(raw.pendingApproval);
return res;
});
}
const bridge=win?.__agPrismMetricsBridge;
if(typeof bridge?.getMetrics==='function'){
if(!GUID_RE.test(cid))return Promise.resolve(bad());
let tId=null;const tMs=Number.isFinite(Number(options.bridgeTimeoutMs))?Math.max(10,Number(options.bridgeTimeoutMs)):1500;
return Promise.race([Promise.resolve(bridge.getMetrics({conversationId:cid,force:false})),new Promise((res)=>{tId=setTimeout(()=>res(null),tMs)})]).then((pl)=>{
if(tId)clearTimeout(tId);const lv=checkUrl();if(lv===false)return bad({cidMismatch:true});
const pCid=String(pl?.conversationId||pl?.cascadeId||pl?.speed?.conversationId||'').trim().toLowerCase();
const frac=pl?.speed?.context?.usedFraction??pl?.context?.usedFraction;
if(!pl||pl.connection==='local-estimate'||pl.source==='local-estimate'||!GUID_RE.test(pCid)||pCid!==cid||(lv&&pCid!==lv)||!Number.isFinite(frac))return bad();
const comp=pl?.compactedAtStepIndices||pl?.speed?.compactedAtStepIndices;
return{...okSnap(frac,cid),compactedCount:Array.isArray(comp)?comp.length:0,estimatedAfterCompaction:pl?.estimatedAfterCompaction===true||pl?.speed?.context?.estimatedAfterCompaction===true};
}).catch(()=>bad());
}
const pct=readPanePulseBarPct(cid,convView,win);
return Promise.resolve(pct===null?bad():okSnap(pct/100,cid));
}
function hookHistoryNav(win,onRouteChange){
const hist=win?.history;if(!hist||(typeof hist.pushState!=='function'&&typeof hist.replaceState!=='function'))return null;
const sym=Symbol.for('agPrism.historyHook');let hook=win[sym];const isFn=(fn)=>typeof fn==='function';
if(!hook||(hist.pushState!==hook.wrapPush&&hist.replaceState!==hook.wrapReplace)){
const emit=()=>{for(const fn of Array.from(hook.listeners))safe(fn)};
hook={origPush:isFn(hist.pushState)?hist.pushState:null,origReplace:isFn(hist.replaceState)?hist.replaceState:null,wrapPush:null,wrapReplace:null,listeners:new Set()};
const wrap=(orig)=>function(){const ret=orig.apply(this,arguments);emit();return ret};
try{if(hook.origPush)hist.pushState=hook.wrapPush=wrap(hook.origPush);if(hook.origReplace)hist.replaceState=hook.wrapReplace=wrap(hook.origReplace)}catch{return null}
win[sym]=hook;
}
hook.listeners.add(onRouteChange);
return()=>{
hook.listeners.delete(onRouteChange);if(hook.listeners.size)return;
safe(()=>{if(hook.origPush&&hist.pushState===hook.wrapPush)hist.pushState=hook.origPush;if(hook.origReplace&&hist.replaceState===hook.wrapReplace)hist.replaceState=hook.origReplace});
if(win[sym]===hook)delete win[sym];
};
}
const isField=(ed)=>/^(?:TEXTAREA|INPUT)$/i.test(String(ed?.tagName||''));
const stripZw=(str)=>String(str||'').replace(/\u200b/g,'').trim();
function readEditorText(ed){
if(!ed)return '';if(isField(ed))return stripZw(ed.value);
const cp=safe(()=>{const cl=ed.cloneNode(true);for(const gh of qa(cl,S.GHOST))gh.remove();return cl});
return stripZw(cp?cp.textContent:ed.textContent);
}
function setEditorText(ed,txt,win){
const ev=mkEv(win?.Event||(typeof Event==='function'?Event:null),'input',{bubbles:true});
if(ev)ev.__agPcgOwn=true;if(isField(ed))ed.value=txt;else ed.textContent=txt;if(ev)ed.dispatchEvent?.(ev);
}
const INS_CMD='CONTROLLED_TEXT_INSERTION_COMMAND';
const findLexEditor=(ed,win)=>ed?.__lexicalEditor||scanFiber(ed,10,(fb)=>{const cand=fb.memoizedProps?.editor||fb.stateNode?.editor;return cand?.dispatchCommand&&(cand._commands||cand.__commands)?cand:null})||win?.__agPrismLexicalEditor||null;
function findLexCmds(lex){
const map=lex?._commands||lex?.__commands;if(!map)return{};
const out={};
for(const key of(map.keys?map.keys():Array.isArray(map)?map:Object.values(map))){
if(key?.type===INS_CMD)out.ins=key;else if(key?.type==='SELECT_ALL_COMMAND')out.sel=key;else if(key?.type==='REMOVE_TEXT_COMMAND')out.rem=key;
}
if(!out.ins)out.mock=map.get?map.get(INS_CMD):map[INS_CMD];
return out;
}
const lexRun=(lex,fn)=>safe(()=>(lex.update?lex.update(fn,{discrete:true}):fn()));
function clearEditorText(ed,win){
if(!ed)return;const lex=findLexEditor(ed,win);
if(lex?.dispatchCommand){const cmds=findLexCmds(lex);if(cmds.sel&&cmds.rem){lexRun(lex,()=>{lex.dispatchCommand(cmds.sel,undefined);lex.dispatchCommand(cmds.rem,undefined)});if(!readEditorText(ed))return}}
setEditorText(ed,'',win);
}
function writeComposerSafe({doc,win,readDraft,findComposer:findComp},text,{allowEmptyOnly=true}={}){
if(allowEmptyOnly&&readDraft().length>0)return{ok:false,reason:'draft-present'};
const ed=findComp();if(!ed)return{ok:false,reason:'no-editor'};
const want=String(text||''),need=stripZw(want),isOk=()=>readEditorText(ed)===need;
const fire=(nm,type,init)=>{const Ctor=win?.[nm],ev=mkEv(typeof Ctor==='function'?Ctor:null,type,init);if(ev){ev.__agPcgOwn=true;ed.dispatchEvent?.(ev)}};
const done=(method)=>({ok:true,editor:ed,method,reason:''});
const lex=findLexEditor(ed,win);
if(lex?.dispatchCommand){
const cmds=findLexCmds(lex);
if(cmds.ins)lexRun(lex,()=>{if(readEditorText(ed)){if(cmds.sel&&cmds.rem){lex.dispatchCommand(cmds.sel,undefined);lex.dispatchCommand(cmds.rem,undefined)}else setEditorText(ed,'',win)}if(want||!cmds.rem)lex.dispatchCommand(cmds.ins,want)});
else if(cmds.mock)safe(()=>{if(readEditorText(ed))setEditorText(ed,'',win);lex.dispatchCommand(cmds.mock,{text:want});if(!isOk())lex.dispatchCommand(cmds.mock,want)});
if(isOk())return done('lexical');
}
const dt=safe(()=>{const data=new win.DataTransfer();data.setData('text/plain',want);return data});
fire('ClipboardEvent','paste',{bubbles:true,cancelable:true,clipboardData:dt||undefined});
if(!isOk())fire('InputEvent','beforeinput',{bubbles:true,cancelable:true,inputType:'insertText',data:want});
if(isOk())return done('paste');
try{ed.focus?.({preventScroll:true})}catch{safe(()=>ed.focus?.())}
const act=doc?.activeElement;
if(!(act===undefined||act===ed||Boolean(ed.contains?.(act))))return{ok:false,reason:'focus-blocked',editor:ed,method:'focus'};
const sel=win?.getSelection?.()||doc?.getSelection?.();
safe(()=>{if(!sel?.removeAllRanges||!doc?.createRange)return;const rng=doc.createRange();rng.selectNodeContents(ed);rng.collapse(false);sel.removeAllRanges();sel.addRange(rng)});
if(!(typeof doc?.execCommand==='function'&&doc.execCommand('insertText',false,want)))setEditorText(ed,want,win);
return isOk()?done('focus'):{ok:false,reason:'focus-blocked',editor:ed,method:'none'};
}
const writeComposer=(ctx,text,opts)=>writeComposerSafe(ctx,text,opts).ok;
function findSlashCompactTarget(doc){
for(const el of qa(doc,S.SLASH_OPT)){
if(!el||ga(el,'aria-disabled')==='true'||q(el,'[data-testid="menu-category-row"],[aria-disabled="true"]'))continue;
const id=String(ga(el,'id')||''),tid=String(ga(el,'data-testid')||'').toLowerCase();
if(!(id.startsWith('typeahead-item-')||tid.includes('command-item')||el.closest?.('[role="listbox"],[data-testid*="slash"],[data-testid*="typeahead"]')))continue;
const lbl=q(el,'[data-testid="menu-option-label"]');
if(lbl){const lv=String(lbl.textContent||'').trim().toLowerCase();if(lv==='compact'||lv==='/compact')return{opt:el,clickTarget:lbl};continue}
if(/(?:^|\s)\/compact(?:\s|$)|^compact(?:\s|$)/.test(String(el.textContent||ga(el,'data-value')||'').trim().toLowerCase()))return{opt:el,clickTarget:el};
}
return null;
}
function clickSendBtn(ed,isClkFn){
const box=ed?.closest?.(S.COMPOSER)||ed?.closest?.('form');if(!box)return false;
for(const sel of S.SEND_BTN.split(',')){const btn=qa(box,sel).find(isClkFn||isClickable);if(btn){btn.click();return true}}
return false;
}
function pressEnterOnEditor(ed,win){
const KE=win?.KeyboardEvent||(typeof KeyboardEvent==='function'?KeyboardEvent:null);if(!ed?.dispatchEvent)return false;
let sent=false;for(const type of ['keydown','keypress','keyup']){const ev=mkEv(KE,type,{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true,cancelable:true});if(ev){ed.dispatchEvent(ev);sent=true}}
return sent;
}
function submitCompactCommand({doc,win,editor,pane=null,isValid,checkConfirm,schedule,pollMs,delayMs,confirmMs=60,skipSlash=false,onDone}){
const confirm=(bn)=>{
const accepted=()=>!readEditorText(editor)||isStreamingHelper(doc,pane)||detectHostCompacting(doc,pane)||noticeCount(pane,doc)>bn;
if(accepted()){onDone('');return true}
let checks=0;const pollCfg=()=>{const st=checkConfirm?checkConfirm():'';if(st==='aborted'){onDone(st);return}if(accepted()){onDone('');return}if(st){onDone(st);return}if(++checks<2)schedule(pollCfg,confirmMs);else onDone('no-send-btn')};
schedule(pollCfg,confirmMs);return false;
};
const send=(enterOk)=>{if(!isValid()){onDone('aborted');return 'aborted'}const bn=noticeCount(pane,doc);if(!clickSendBtn(editor)&&(!enterOk||!pressEnterOnEditor(editor,win))){onDone('no-send-btn');return 'no-send-btn'}return confirm(bn)?'':'pending'};
if(skipSlash){const res=send(false);return res===''?{ok:true,submitted:true}:res==='pending'?{ok:true,pendingConfirm:true}:{ok:false,reason:res}}
const fin=()=>{const res=send(true);return res===''||res==='pending'};
const pick=(tg)=>{if(!isValid()){onDone('aborted');return false}safe(()=>tg.clickTarget.click());if(delayMs===0)return fin();schedule(fin,delayMs);return true};
const imm=findSlashCompactTarget(doc);if(imm)return pick(imm)?{ok:true,submitted:true}:{ok:false,reason:'no-send-btn'};
let tries=0;const t0=Date.now(),poll=()=>{if(!isValid()){onDone('aborted');return}const hit=findSlashCompactTarget(doc);if(hit){pick(hit);return}if(++tries<8&&Date.now()-t0<pollMs*8)schedule(poll,pollMs);else onDone('slash-timeout')};
schedule(poll,pollMs);return{ok:true,pendingSlashOption:true};
}
function copyTextToClipboard(doc,win,text){
try{
const cb=win?.navigator?.clipboard;if(cb?.writeText){const res=cb.writeText(text);return res?.then?res.then(()=>true,()=>false):Promise.resolve(true)}
const ta=doc?.createElement?.('textarea');if(!ta)return Promise.resolve(false);
ta.value=String(text||'');safe(()=>{doc.body?.appendChild?.(ta);ta.select?.();doc.execCommand?.('copy');ta.remove?.()});
return Promise.resolve(true);
}catch{return Promise.resolve(false)}
}
function readDraftState(ed,convView){
const sc=convView||ed?.closest?.(S.CONV)||null,hasVis=(sel)=>qa(sc||ed,sel).some((el)=>!inSidePanel(el)&&isNodeVisible(el));
return{text:readEditorText(ed),attachment:hasVis(S.ATTACH),voice:hasVis(S.VOICE),queued:hasVis(S.QUEUED)};
}
function findNewConvTriggerHelper(doc,win){
return safe(()=>{
const pm=/[?&]project=([^&#]+)/.exec(String(win?.location?.search||'')),pid=pm?decodeURIComponent(pm[1]):'';
const links=qa(doc,'a[href]').filter(isClickable),hit=(sel)=>qa(doc,sel).find(isClickable);
if(pid){const ex=links.find((al)=>{const hf=String(ga(al,'href')||'');return hf===`/?project=${pid}`||hf.endsWith(`/?project=${pid}`)});if(ex)return ex}
return hit('[data-testid="new-conversation-button"]')||hit('[data-testid="app-icon-new-conversation-button"]')||qa(doc,'button[aria-label]').find((btn)=>isClickable(btn)&&/new\s+(?:conversation|chat)/i.test(String(ga(btn,'aria-label')||'')))||links.find((al)=>String(ga(al,'href')||'')==='/')||null;
})||null;
}
const ROUTE_ATTRS=new Set(['data-cascade-id','data-active','data-focused']);
function mountBus(doc,win,bus,hooks){
if(!bus||typeof bus.subscribe!=='function')return null;
return bus.subscribe('context-guard',(recs)=>{
if(hooks.isSleep())return;hooks.onInv?.();
if(Array.isArray(recs)&&recs.some((rec)=>rec?.type==='attributes'&&ROUTE_ATTRS.has(rec?.attributeName))){hooks.onRoute();return}
const blocker=hooks.hasCd()?hooks.onGuard?.():'';hooks.onRender();if(blocker)hooks.onStopCd?.(blocker);hooks.onAnchor?.();
},{
doc,win,priority:'low',throttleMs:120,ignoreEditor:true,
observeOptions:{childList:true,subtree:true,attributes:true,attributeFilter:['data-cascade-id','data-active','data-focused']},
filter:(rec)=>{
if(hooks.isSleep())return false;if(rec?.type==='attributes')return ROUTE_ATTRS.has(rec.attributeName);if(rec?.type!=='childList')return false;
const hasOv=hooks.hasOv?hooks.hasOv():hooks.hasCd();if(!hasOv&&hooks.hasCard())return false;const tg=rec.target;
if(tg&&(tg.hasAttribute?.('data-ag-prism-cg-owned')||tg.closest?.('[data-ag-prism-cg-owned="1"]')))return false;
return hasOv||!tg||!(typeof bus.isEditorChildListTarget==='function'?bus.isEditorChildListTarget(tg):isEditableTarget(tg));
},
});
}
function consumeBrief(storage,key,nowFn,expectedTxId,doc,win,composing,hasApprFn,writeFn){
if(!storage)return false;
return Boolean(safe(()=>{
const pl=JSON.parse(storage.getItem(key)||'null');
if(!pl||(expectedTxId&&pl.txId!==expectedTxId))return false;
if(!pl.prompt||nowFn()-Number(pl.at||0)>30000){storage.removeItem(key);return false}
const cv=findConvView(doc),st=cidState(cv,win),bubbles=countConvBubbles(cv||doc);
const curCid=st.cidMismatch?(st.paneCid&&st.paneCid!==pl.fromCid&&!bubbles?st.paneCid:''):(st.cid||'default-session');
if(!curCid||(pl.fromCid&&pl.fromCid!=='default-session'&&curCid===pl.fromCid))return false;
if(bubbles>0){if(curCid!=='default-session'&&curCid!==pl.fromCid)storage.removeItem(key);return false}
const ed=findComposerHelper(doc,cv);if(!ed||(cv?.contains&&!cv.contains(ed)))return false;
const ds=readDraftState(ed,cv);
if(ds.text||ds.attachment||ds.voice||ds.queued||composing||hasApprFn()||isStreamingHelper(doc,cv))return false;
if(!writeFn(pl.prompt,{allowEmptyOnly:true}).ok)return false;
storage.removeItem(key);return true;
}));
}
function startCleanRestart(storage,key,doc,win,nowFn,txId,opts,mode,focus,promptOverride,onSchedule){
const st=cidState(findConvView(doc),win),hadBubbles=countConvBubbles(doc)>0,fromCid=st.cid||st.paneCid||st.urlCid||'default-session';
const prompt=promptOverride!==null?redactText(String(promptOverride),true):(mode==='blank'?'':buildCleanBriefHelper({lang:opts.lang,doc,win,findConvView:()=>findConvView(doc)},focus));
if(typeof opts.onNav==='function')opts.onNav({fromCid,hadBubbles,mode,prompt});
else{const trg=findNewConvTriggerHelper(doc,win);if(trg?.click)trg.click();else return{ok:false,reason:'no-new-conv-link',prompt}}
if(prompt&&storage){safe(()=>storage.setItem(key,JSON.stringify({txId,fromCid,hadBubbles,expectBlank:true,prompt,at:nowFn()})));onSchedule(txId)}
return{ok:true,mode,prompt};
}
const measureAnchor=(doc,findCv,isVis,inSide)=>UI.measureAnchor?.(doc,findCv,isVis||isNodeVisible,inSide||inSidePanel)||null;
const renderBriefDrawer=(ctx)=>UI.renderBriefDrawer?.({redactText,copyText:copyTextToClipboard,...ctx})??false;
const api=Object.freeze({
CARD_CSS:UI.CARD_CSS,BANNER_CSS:UI.BANNER_CSS,STATE_KEY:UI.STATE_KEY,markNoTranslate:UI.markNoTranslate,makeEl:UI.makeEl,mkBtn:UI.mkBtn,setTxt:UI.setTxt,
applyAnchor:UI.applyAnchor,renderCardSection:UI.renderCardSection,renderPill:UI.renderPill,renderCountdownBanner:UI.renderCountdownBanner||UI.renderPill,
renderBriefDrawer,cleanupCg:UI.cleanupCg,measureAnchor,THRESHOLDS,MODES,SCROLL_NAV_KEYS,inSidePanel,isNodeVisible,isClickable,isScrollTopBtn,
resolveLocaleIdx,tCopy,redactText,parseClearCommand,clipAtBoundary,extractStructuredBrief,buildCleanBriefHelper,findProtoDesc,isEditableTarget,engageScrollShield,
readPanePulseBarPct,sampleContextSnapshotHelper,extractUrlCid,extractPaneCid,findFiberCid,cidState,detectCascadeIdHelper,hookHistoryNav,
writeComposer,writeComposerSafe,readEditorText,clearEditorText,clickSendBtn,readDraftState,findConvView,getPulseHost,countConvBubbles,noticeCount,
isStreaming:isStreamingHelper,isStreamingHelper,hasPendingApproval,hasPendingApprovalHelper,findComposer:findComposerHelper,findComposerHelper,
detectHostCompacting,submitCompactCommand,copyTextToClipboard,mountBus,consumeBrief,startCleanRestart,
});
G.__agPrismContextGuardShield=api;
if(typeof window!=='undefined'&&window&&window!==G)window.__agPrismContextGuardShield=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this);
