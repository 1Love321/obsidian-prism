// Obsidian Prism — Ch24 Context Guard 第 2 层：UI 样式、构建器、顶部卡片避让锚点与 cardSig 脏检查渲染
(function(root){
'use strict';
const G=root||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
if(!G)return;
const I=G.__agPrismContextGuardI18n||(typeof require==='function'?(()=>{try{return require('./context-guard-i18n.js')}catch{return null}})():null)||null;
const A=I?.ASSETS||{},S=A.SEL||{};
const THRESHOLDS=A.THRESHOLDS||['off','75','80','85','90'],MODES=A.MODES||['notify','auto'];
const safe=(fn)=>{try{return fn()}catch{}};
const ga=(el,key)=>el?.getAttribute?.(key),sa=(el,key,val)=>el?.setAttribute?.(key,val);
const q=(el,sel)=>el?.querySelector?.(sel)||null,qa=(el,sel)=>Array.from(el?.querySelectorAll?.(sel)||[]);
const clearKids=(el)=>{while(el.firstChild)el.removeChild(el.firstChild)};
const setTxt=(el,val)=>{if(el&&el.textContent!==val)el.textContent=val};
const setAttr=(el,key,val)=>{if(el&&ga(el,key)!==val)sa(el,key,val)};
const resolveLocaleIdx=(lang,doc,win)=>I?.resolveLocaleIdx?.(lang,doc,win)??2;
const tCopy=(key,idx)=>I?.getCopyText?.(key,idx)??'';
const BASE_CSS='.ag-pcg-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;height:24px;padding:0 8px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--bc);font:500 11.5px/1 var(--ui,var(--font-sans,system-ui,-apple-system,sans-serif));cursor:pointer;white-space:nowrap;transition:background-color .14s ease,border-color .14s ease,color .14s ease}'
+'.ag-pcg-btn:hover{background:var(--bh);color:var(--bhc)}'
+'.ag-pcg-p{background:var(--pb);border-color:var(--pbd);color:var(--pc)}'
+'.ag-pcg-p:hover{background:var(--pbh);border-color:var(--pbdh);color:var(--pc)}'
+'.ag-pcg-btn:focus-visible,.ag-pcg-chip:focus-visible,.ag-pcg-clr:focus-visible{outline:1.5px solid var(--inf,rgba(255,255,255,.3));outline-offset:1px}'
+'.ag-pcg-row{display:flex;align-items:center;gap:6px;min-width:0}'
+'.ag-pcg-cap{flex:none;min-width:28px;font-size:11px;color:var(--m,var(--mu,#9898a6))}'
+'.ag-pcg-seg{flex:1 1 auto;min-width:0;display:flex;gap:2px;padding:2px;border-radius:7px;background:var(--tr);border:1px solid var(--trb)}'
+'.ag-pcg-seg .ag-pcg-btn{flex:1 1 0;min-width:0;height:20px;padding:0 4px;border:1px solid transparent;border-radius:5px;font-size:10.5px;overflow:hidden;text-overflow:ellipsis}'
+'.ag-pcg-seg [aria-pressed=true]{background:var(--i);border-color:var(--ibd);color:var(--it);box-shadow:var(--is)}';
const CARD_CSS=BASE_CSS
+'.ag-pcg-sec{--fd:rgba(255,255,255,.085);--tr:rgba(255,255,255,.045);--trb:rgba(255,255,255,.075);--i:rgba(255,255,255,.12);--ibd:rgba(255,255,255,.14);--it:var(--f,#eef1f7);--is:none;--bc:var(--mu,#9898a6);--bh:rgba(255,255,255,.06);--bhc:var(--f,#f2f2f5);--pb:rgba(255,255,255,.11);--pbd:rgba(255,255,255,.15);--pc:#f5f5f7;--pbh:rgba(255,255,255,.17);--pbdh:rgba(255,255,255,.22);--sb:rgba(255,255,255,.035);--sbd:rgba(255,255,255,.085);--sc:#c4c4ce;--sbh:rgba(255,255,255,.075);--stbg:rgba(255,255,255,.05);--wbg:rgba(223,170,76,.11);--wc:#dfaa4c;--obg:rgba(92,184,138,.12);--oc:#8ad6ae;--inf:rgba(255,255,255,.24);grid-column:1/-1;display:flex;flex-direction:column;gap:7px;margin:4px 0 0;padding:10px 0 1px;border-top:1px solid var(--d,var(--fd));font:500 11px/1.3 var(--ui,system-ui,sans-serif);color:var(--mu,#9898a6);min-width:0;box-sizing:border-box}'
+':host([data-pv-light="1"]) .ag-pcg-sec{--fd:rgba(15,23,42,.11);--tr:rgba(15,23,42,.045);--trb:rgba(15,23,42,.09);--i:#ffffff;--ibd:rgba(15,23,42,.07);--it:#0f172a;--is:0 1px 2px rgba(15,23,42,.08);--bc:#475569;--bh:rgba(15,23,42,.055);--bhc:#0f172a;--pb:rgba(15,23,42,.085);--pbd:rgba(15,23,42,.14);--pc:#0f172a;--pbh:rgba(15,23,42,.13);--pbdh:rgba(15,23,42,.2);--sb:rgba(15,23,42,.025);--sbd:rgba(15,23,42,.11);--sc:#334155;--sbh:rgba(15,23,42,.06);--stbg:rgba(15,23,42,.045);--wbg:rgba(201,122,22,.09);--wc:#b4690e;--obg:rgba(22,128,85,.09);--oc:#146c48;--inf:rgba(15,23,42,.28)}'
+'.ag-pcg-hd{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}'
+'.ag-pcg-lbl{font-weight:600;font-size:11.5px;color:var(--f,#eef1f7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'.ag-pcg-st{flex:none;padding:2px 7px;border-radius:99px;background:var(--stbg);color:var(--bc);font-size:10px;font-weight:600;white-space:nowrap}'
+'.ag-pcg-st[data-tone=ok]{background:var(--obg);color:var(--oc)}.ag-pcg-st[data-tone=warn]{background:var(--wbg);color:var(--wc)}'
+'.ag-pcg-sec .ag-pcg-seg .ag-pcg-btn{padding:0 3px}'
+'.ag-pcg-acts{display:flex;gap:6px;margin-top:1px}.ag-pcg-acts .ag-pcg-btn,.ag-pcg-clr{flex:1 1 0;min-width:0;height:27px;padding:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'.ag-pcg-clr{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--sbd);border-radius:6px;background:var(--sb);color:var(--sc);font:500 11.5px/1 var(--ui,system-ui,sans-serif);cursor:pointer;transition:background-color .14s ease,border-color .14s ease,color .14s ease}.ag-pcg-clr:hover{background:var(--sbh);color:var(--bhc)}'
+':host([data-pv-motion="off"]) .ag-pcg-btn,:host([data-pv-motion="off"]) .ag-pcg-clr{transition:none}';
const BANNER_CSS=BASE_CSS
+'.ag-pcg-pill,.ag-pcg-drw{--b:var(--ag-cs-popover-bg,rgba(23,24,30,.93));--bs:#17181e;--d:var(--card-border,rgba(255,255,255,.085));--sep:rgba(255,255,255,.065);--tr:rgba(255,255,255,.045);--trb:rgba(255,255,255,.075);--inb:rgba(0,0,0,.24);--ind:rgba(255,255,255,.08);--inf:rgba(255,255,255,.24);--t:var(--foreground,#f2f2f5);--m:var(--muted-foreground,#9898a6);--w:#72727f;--dp:rgba(242,242,245,.72);--am:#dfaa4c;--ok:#5cb88a;--gb:rgba(92,184,138,.12);--gc:#8ad6ae;--pb:rgba(255,255,255,.11);--pbd:rgba(255,255,255,.15);--pc:#f5f5f7;--pbh:rgba(255,255,255,.17);--pbdh:rgba(255,255,255,.22);--bc:#a1a1af;--bh:rgba(255,255,255,.06);--bhc:#f2f2f5;--i:rgba(255,255,255,.12);--ibd:rgba(255,255,255,.15);--it:#f5f5f7;--is:none;--cb:rgba(255,255,255,.12);--cbd:rgba(255,255,255,.15);--cc:#f5f5f7;--cud:rgba(255,255,255,.085);--bt:rgba(255,255,255,.055);--bf:rgba(242,242,245,.42);--rl:rgba(255,255,255,.22);--sh:0 1px 2px rgba(0,0,0,.32),0 10px 26px -8px rgba(0,0,0,.48);color-scheme:dark;box-sizing:border-box;position:fixed;left:0;top:0;z-index:23;display:flex;flex-direction:column;width:min(640px,calc(100vw - 16px));border:1px solid var(--d);border-radius:10px;background:var(--b);-webkit-backdrop-filter:blur(16px) saturate(135%);backdrop-filter:blur(16px) saturate(135%);color:var(--t);box-shadow:var(--sh);font:500 12px/1.35 var(--font-sans,system-ui,-apple-system,sans-serif)}'
+':is(html[data-ag-cs-theme=light],html[data-cg-theme=light],html.vscode-light) :is(.ag-pcg-pill,.ag-pcg-drw){--b:rgba(255,255,255,.96);--bs:#ffffff;--d:rgba(15,23,42,.12);--sep:rgba(15,23,42,.08);--tr:rgba(15,23,42,.045);--trb:rgba(15,23,42,.09);--inb:#f8fafc;--ind:rgba(15,23,42,.11);--inf:rgba(15,23,42,.28);--t:#0f172a;--m:#475569;--w:#64748b;--dp:rgba(15,23,42,.55);--am:#c97a16;--ok:#168055;--gb:rgba(22,128,85,.09);--gc:#146c48;--pb:rgba(15,23,42,.085);--pbd:rgba(15,23,42,.14);--pc:#0f172a;--pbh:rgba(15,23,42,.13);--pbdh:rgba(15,23,42,.2);--bc:#475569;--bh:rgba(15,23,42,.055);--bhc:#0f172a;--i:#ffffff;--ibd:rgba(15,23,42,.08);--it:#0f172a;--is:0 1px 2px rgba(15,23,42,.08);--cb:rgba(15,23,42,.075);--cbd:rgba(15,23,42,.18);--cc:#0f172a;--cud:rgba(15,23,42,.11);--bt:rgba(15,23,42,.06);--bf:rgba(15,23,42,.28);--rl:rgba(15,23,42,.12);--sh:0 6px 20px rgba(15,23,42,.07),0 1px 2px rgba(15,23,42,.04);color-scheme:light}'
+'.ag-pcg-pill:not([data-ag-cs-prism-cv="1"])::after,.ag-pcg-drw:not([data-ag-cs-prism-cv="1"])::after{content:"";position:absolute;bottom:-1px;left:14%;right:14%;height:1px;pointer-events:none;background:linear-gradient(90deg,transparent,var(--rl),transparent)}'
+'.ag-pcg-pill[data-ag-cs-prism-box="1"][data-ag-cs-prism-reflect="bottom"]>.ag-cs-prism-rim-cv,.ag-pcg-drw[data-ag-cs-prism-box="1"][data-ag-cs-prism-reflect="bottom"]>.ag-cs-prism-rim-cv{position:absolute!important;inset:-1px!important;width:calc(100% + 2px)!important;height:calc(100% + 2px)!important;box-sizing:border-box!important;pointer-events:none!important;border-radius:inherit!important;z-index:7!important;contain:strict;transform:translateZ(0);opacity:var(--ag-p1,1);transition:opacity .22s}'
+'.ag-pcg-pill-row{display:flex;align-items:center;gap:8px;min-height:36px;padding:0 6px 0 12px}.ag-pcg-dot{flex:none;width:6px;height:6px;border-radius:99px;background:var(--m)}'
+'[data-state=queued] .ag-pcg-dot,[data-state=fallback] .ag-pcg-dot,[data-state=notify] .ag-pcg-dot,[data-state=snoozed] .ag-pcg-dot{background:var(--am)}'
+'[data-state=countdown] .ag-pcg-dot,[data-state=compacting] .ag-pcg-dot{background:var(--dp)}'
+'[data-state=result] .ag-pcg-dot{background:var(--ok)}[data-state=compacting] .ag-pcg-dot{animation:ag-pcg-br 1.6s ease-in-out infinite}@keyframes ag-pcg-br{0%,100%{opacity:.34}50%{opacity:.95}}'
+'.ag-pcg-pill-msg{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}'
+'.ag-pcg-pill-acts{display:inline-flex;align-items:center;gap:3px;flex:none}.ag-pcg-pill-acts .ag-pcg-btn{height:26px;padding:0 8px}.ag-pcg-pill-acts .ag-pcg-p{padding:0 10px}'
+'.ag-pcg-pill-acts [data-ag-pcg-act=gear]{width:26px;padding:0;font-size:13px;color:var(--w)}.ag-pcg-pill-acts [data-ag-pcg-act=gear]:hover{color:var(--t)}'
+'.ag-pcg-pill-acts [data-ag-pcg-act=why]::after{content:"\\25be";margin-left:3px;opacity:.55}[data-why="1"] [data-ag-pcg-act=why]::after{content:"\\25b4"}'
+'.ag-pcg-tag{flex:none;padding:2px 8px;border-radius:99px;background:var(--gb);color:var(--gc);font-size:11px;font-weight:600;font-variant-numeric:tabular-nums}.ag-pcg-tag:empty,.ag-pcg-pct:empty{display:none}'
+'.ag-pcg-pct,.ag-pcg-drw-cnt{flex:none;font-size:11px;color:var(--w);font-variant-numeric:tabular-nums}'
+'.ag-pcg-bar{height:1.5px;margin:0 11px 5px;border-radius:9px;background:var(--bt);overflow:hidden;display:none}[data-state=countdown] .ag-pcg-bar{display:block}.ag-pcg-bar i{display:block;height:100%;background:var(--bf);transition:width 1s linear}'
+'.ag-pcg-pill-why,.ag-pcg-pill-opts{display:none}[data-why="1"] .ag-pcg-pill-why{display:flex;flex-direction:column;gap:3px;padding:8px 12px 10px;border-top:1px solid var(--sep);font-size:11px;line-height:1.48;color:var(--m)}'
+'[data-opts="1"] .ag-pcg-pill-opts{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:7px 12px 8px;border-top:1px solid var(--sep)}.ag-pcg-pill-opts .ag-pcg-row{flex:1 1 210px}.ag-pcg-pill-opts .ag-pcg-row:last-child{flex:1.3 1 255px}.ag-pcg-pill-opts .ag-pcg-btn{height:22px;font-size:11px}'
+'.ag-pcg-drw{z-index:24;gap:8px;padding:11px 12px 10px;max-height:min(420px,calc(100vh - 24px))}.ag-pcg-drw-ttl{font-size:12px;font-weight:600;letter-spacing:-.01em;color:var(--t)}.ag-pcg-drw-chips{display:flex;gap:5px;flex-wrap:wrap}'
+'.ag-pcg-chip{box-sizing:border-box;height:23px;padding:0 9px;border:1px solid var(--cud);border-radius:6px;background:transparent;color:var(--m);font:500 11px/1 var(--font-sans,system-ui,-apple-system,sans-serif);cursor:pointer;transition:background-color .14s ease,border-color .14s ease,color .14s ease}.ag-pcg-chip:hover{background:var(--bh);color:var(--bhc)}.ag-pcg-chip[aria-pressed=true]{background:var(--cb);border-color:var(--cbd);color:var(--cc)}'
+'.ag-pcg-drw-in,.ag-pcg-drw-ta{box-sizing:border-box;width:100%;border:1px solid var(--ind);border-radius:7px;background:var(--inb);color:var(--t);font:500 11.5px/1.55 var(--font-sans,system-ui,-apple-system,sans-serif);outline:none;transition:border-color .14s ease}'
+'.ag-pcg-drw-in::placeholder,.ag-pcg-drw-ta::placeholder{color:var(--w)}'
+'.ag-pcg-drw-in{height:29px;padding:0 9px}.ag-pcg-drw-ta{flex:1 1 auto;min-height:178px;max-height:244px;padding:7px 9px;resize:vertical;white-space:pre-wrap;overflow:auto}.ag-pcg-drw-in:focus,.ag-pcg-drw-ta:focus{border-color:var(--inf)}'
+'.ag-pcg-drw-ft{display:flex;align-items:center;gap:8px;padding-top:1px}.ag-pcg-drw-btns{display:inline-flex;align-items:center;gap:4px;margin-left:auto}.ag-pcg-drw-btns .ag-pcg-btn{height:26px;padding:0 9px}.ag-pcg-drw-btns .ag-pcg-p{padding:0 11px}'
+'html[data-cg-reduced="1"] :is(.ag-pcg-pill,.ag-pcg-drw){backdrop-filter:none;-webkit-backdrop-filter:none;background:var(--bs)}'
+'html[data-cg-reduced="1"] :is(.ag-pcg-pill,.ag-pcg-drw)::after{display:none}'
+'html[data-cg-reduced="1"] :is(.ag-pcg-btn,.ag-pcg-chip,.ag-pcg-dot,.ag-pcg-bar i,.ag-pcg-drw-in,.ag-pcg-drw-ta){transition:none;animation:none}';
const STYLE_ID='ag-prism-context-guard-cd-css';
const MODE_KEY_MAP=Object.freeze({notify:'modeNotify',auto:'modeAuto'});
const STATE_KEY=Object.freeze({queued:'queuedMsg',countdown:'queuedMsg',compacting:'compactingMsg',result:'doneMsg',fallback:'fallbackMsg',notify:'modeNotify',snoozed:'snoozeBtn',off:'off',idle:'off'});
const PILL_ACTS=Object.freeze({
queued:[['handover','handoverBtn'],['snooze-countdown','laterBtn'],['cancel-countdown','cancelBtn']],
countdown:[['cancel-countdown','cancelBtn'],['snooze-countdown','snoozeBtn'],['compact-now','compactNowBtn',1]],
fallback:[['retry','retryBtn',1],['copy-cmd','copyBtn'],['handover','handoverBtn'],['why','whyBtn']],
notify:[['compact-now','compactNowBtn',1],['handover','handoverBtn'],['dismiss','cancelBtn']],
});
const WHY_KEYS=Object.freeze({'focus-blocked':'errFocus','slash-timeout':'errSlash','no-send-btn':'errSend','verify-timeout':'errVerify'});
const CHIP_KEYS=[['goal','briefGoal'],['decisions','secDec'],['files','secFiles'],['next','briefNext']];
const OWNED={'data-ag-owned':'1','data-ag-prism-cg-owned':'1','data-prism-ignore':'1'};
const NO_I18N_ATTRS=[['data-ag-prism-cg-owned','1'],['data-ag-no-i18n','1'],['translate','no'],['data-no-translate','true'],['data-ag-localization-skip','true'],['data-antigravity-zh-skip','1'],['data-agi18n-ignore','true']];
function markNoTranslate(el){
if(!el||typeof el.setAttribute!=='function')return el;
for(const [key,val] of NO_I18N_ATTRS)el.setAttribute(key,val);
return el;
}
function makeEl(doc,tag,cls,attrs,text,kids){
const el=doc.createElement(tag);
if(cls)el.className=cls;
for(const key in attrs||{})sa(el,key,attrs[key]);
if(text!=null)el.textContent=String(text);
for(const child of kids||[])if(child)el.appendChild(child);
return el;
}
const onClk=(el,fn)=>el.addEventListener('click',(ev)=>{ev?.preventDefault?.();ev?.stopPropagation?.();fn(el)});
function mkBtn(doc,cls,label,attrs,onClick){
const btn=markNoTranslate(makeEl(doc,'button',cls,attrs,label));
btn.type='button';
if(onClick)onClk(btn,onClick);
return btn;
}
function build(doc,spec,slots){
const [tag,cls,attrs,key,kids,slot]=spec;
const el=makeEl(doc,tag,cls,attrs,null,(kids||[]).map((node)=>Array.isArray(node)?build(doc,node,slots):node));
if(key)sa(el,'data-ag-pcg-k',key);
if(slot)slots[slot]=el;
return el;
}
const wire=(rootEl,onAct)=>{for(const btn of qa(rootEl,'button[data-ag-pcg-act]')){btn.type='button';onClk(btn,()=>onAct(ga(btn,'data-ag-pcg-act')))}};
const relabel=(rootEl,idx)=>{
for(const el of qa(rootEl,'[data-ag-pcg-k]'))setTxt(el,tCopy(ga(el,'data-ag-pcg-k'),idx));
for(const el of qa(rootEl,'[data-ag-pcg-ph]')){const ph=tCopy(ga(el,'data-ag-pcg-ph'),idx);if(el.placeholder!==ph)el.placeholder=ph}
};
const actBtn=(act,key,cls='ag-pcg-btn')=>['button',cls,{'data-ag-pcg-act':act,'data-ag-pcg-k':key}];
const isVisParent=(el)=>{
if(!el||!defVis(el))return false;
const gcs=(el.ownerDocument?.defaultView||G)?.getComputedStyle;
if(typeof gcs==='function'){const cs=safe(()=>gcs(el));if(cs&&(cs.display==='none'||cs.visibility==='hidden'))return false}
return true;
};
const overlayParent=(doc)=>{
const cvSel=S.CONV||'[data-testid="conversation-view"]';
for(const nd of [...qa(doc,`${cvSel}[data-active="true"],${cvSel}[data-focused="true"]`),...qa(doc,cvSel)])if(isVisParent(nd))return nd;
return doc?.body||doc?.documentElement||null;
};
function mountStyle(doc,parent,curStyle,id,css){
if(!css)return null;
const live=(curStyle&&curStyle.isConnected!==false?curStyle:null)||(id?doc.getElementById?.(id):null)||null;
if(live)return live;
const st=markNoTranslate(makeEl(doc,'style',null,id?{id}:null,css));
(doc.head||parent).appendChild(st);
return st;
}
const mkSegRow=(capKey,attr,vals)=>['div','ag-pcg-row',null,null,[['span','ag-pcg-cap',null,capKey],['div','ag-pcg-seg',null,null,vals.map((val)=>['button','ag-pcg-btn',{[attr]:val,'data-ag-pcg-act':`${attr.slice(12)}:${val}`}])]]];
const segPair=()=>[mkSegRow('prefsTip','data-ag-pcg-mode',MODES),mkSegRow('thLabel','data-ag-pcg-th',THRESHOLDS)];
function syncSeg(rootEl,idx,cfg){
for(const btn of qa(rootEl,'[data-ag-pcg-mode],[data-ag-pcg-th]')){
const modeVal=ga(btn,'data-ag-pcg-mode'),val=modeVal||ga(btn,'data-ag-pcg-th');
setTxt(btn,modeVal?tCopy(MODE_KEY_MAP[modeVal],idx):(val==='off'?tCopy('off',idx):`${val}%`));
setAttr(btn,'aria-pressed',String((modeVal?(cfg.mode||'auto'):cfg.threshold)===val));
}
}
const CARD_SPEC=()=>['section','ag-pcg-sec',{'data-testid':'ag-prism-context-guard-sec'},null,[
['div','ag-pcg-hd',null,null,[['span','ag-pcg-lbl',{'data-ag-pcg-k':'title'},null,null,'lbl'],['span','ag-pcg-st',{'data-ag-pcg-status':'1'},null,null,'st']]],
...segPair(),
['div','ag-pcg-acts',null,null,[['button','ag-pcg-btn ag-pcg-p',{'data-ag-pcg-act':'compact-now','data-ag-pcg-k':'compactNowBtn'}],['button','ag-pcg-clr',{'data-ag-pcg-act':'clear','data-ag-pcg-k':'clearBtn'},null,null,'clr']]],
]];
const PILL_SPEC=()=>['div','ag-pcg-pill',{...OWNED,'data-ag-cs-prism-box':'1','data-ag-cs-prism-reflect':'bottom',role:'status','aria-live':'polite'},null,[
['div','ag-pcg-pill-row',null,null,[['span','ag-pcg-dot'],['span','ag-pcg-pill-msg',null,null,null,'msg'],['span','ag-pcg-tag',null,null,null,'tag'],['span','ag-pcg-pct',null,null,null,'pct'],['span','ag-pcg-pill-acts',null,null,null,'acts']],'row'],
['div','ag-pcg-bar',null,null,[['i',null,null,null,null,'fill']]],
['div','ag-pcg-pill-why',null,null,[['div','ag-pcg-why-r',null,null,null,'whyR'],['div','ag-pcg-why-r',null,'errSafeHint']]],
['div','ag-pcg-pill-opts',null,null,segPair()],
]];
const DRAWER_SPEC=()=>['div','ag-pcg-drw',{...OWNED,'data-ag-cs-prism-box':'1','data-ag-cs-prism-reflect':'bottom','data-testid':'ag-prism-cg-brief-drawer',role:'dialog','aria-modal':'false'},null,[
['div','ag-pcg-drw-hd',null,null,[['span','ag-pcg-drw-ttl',null,'drawerTitle']]],
['div','ag-pcg-drw-chips',null,null,CHIP_KEYS.map(([key,copyKey])=>['button','ag-pcg-chip',{'data-ag-pcg-act':`chip:${key}`,'data-ag-pcg-k':copyKey,'aria-pressed':'true'}])],
['input','ag-pcg-drw-in',{'data-testid':'ag-prism-cg-brief-focus',type:'text','data-ag-pcg-ph':'focusPh'},null,null,'in'],
['textarea','ag-pcg-drw-ta',{'data-testid':'ag-prism-cg-brief-text'},null,null,'ta'],
['div','ag-pcg-drw-ft',null,null,[['span','ag-pcg-drw-cnt',null,null,null,'cnt'],['span','ag-pcg-drw-btns',null,null,[actBtn('drawer-cancel','cancelBtn'),actBtn('drawer-copy','copyBtn'),['button','ag-pcg-btn ag-pcg-p',{'data-ag-pcg-act':'drawer-go','data-ag-pcg-k':'applyBtn'}]]]]],
]];
function mountSurface(doc,parent,cur,id,css,spec,onAct,extra,beforeNode){
const style=mountStyle(doc,parent,cur.style,id,css);
if(!cur.el||cur.el.parentNode!==parent){
cur.el?.remove?.();cur.slots={};
cur.el=markNoTranslate(build(doc,spec,cur.slots));
if(beforeNode&&beforeNode.parentNode===parent&&parent.insertBefore)parent.insertBefore(cur.el,beforeNode);else parent.appendChild(cur.el);
wire(cur.el,onAct);if(extra)extra(cur.el,cur.slots);
}
return{el:cur.el,slots:cur.slots||{},style};
}
const defVis=(el)=>Boolean(el&&el.hidden!==true&&el.isConnected!==false&&ga(el,'aria-hidden')!=='true'&&ga(el,'hidden')===null&&el.style?.display!=='none'&&el.style?.visibility!=='hidden');
const pendingRimWins=new Set();
let rimFlushQueued=false;
function syncRim(winObj,docObj){
const targetWin=winObj||docObj?.defaultView||(typeof window!=='undefined'?window:null)||G;
if(!targetWin)return;
pendingRimWins.add(targetWin);
if(rimFlushQueued)return;
rimFlushQueued=true;
Promise.resolve().then(()=>{
rimFlushQueued=false;
const targets=Array.from(pendingRimWins);
pendingRimWins.clear();
for(const hostWin of targets)safe(()=>hostWin.__agPrismRimSync?.());
});
}
function measureAnchor(doc,findConvView,isNodeVisible,inSidePanel){
const scope=findConvView?.()||doc;
const card=q(scope,'.surface-composer-card')||q(scope,'[data-testid="agent-input-box"]');
const rect=card&&typeof card.getBoundingClientRect==='function'?safe(()=>card.getBoundingClientRect()):null;
if(!rect||!(rect.width>0)||!(rect.height>0))return null;
const visFn=typeof isNodeVisible==='function'?isNodeVisible:(G.__agPrismContextGuardShield?.isNodeVisible||defVis);
const sideFn=typeof inSidePanel==='function'?inSidePanel:(node)=>Boolean(node?.closest?.(S.SIDE_PANEL));
const gcsFn=(doc?.defaultView||G)?.getComputedStyle;
const hiddenRe=/(?:^|\s)(?:hidden|invisible)(?:\s|$)/;
const mascotVis=(node)=>{
if(!node||node.hidden===true||node.isConnected===false||ga(node,'hidden')!==null)return false;
if(node.style&&(node.style.display==='none'||node.style.visibility==='hidden'||node.style.opacity==='0'))return false;
if(node.classList?.contains?.('hidden')||node.classList?.contains?.('invisible')||(!node.classList&&hiddenRe.test(String(node.className||''))))return false;
if(node.closest?.('[hidden],[inert],.hidden,.invisible')||(S.COLLAPSED&&node.closest?.(S.COLLAPSED)))return false;
if(typeof gcsFn==='function'){const cs=safe(()=>gcsFn(node));if(cs&&(cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0'))return false}
return true;
};
let top=rect.top;
for(const el of qa(scope,S.TOP_CARDS||S.QUEUED)){
if(!el||sideFn(el)||!visFn(el))continue;
const er=safe(()=>el.getBoundingClientRect());
if(!er||!(er.height>0))continue;
if(er.right>rect.left-24&&er.left<rect.right+24&&er.top<top&&er.bottom>rect.top-220)top=Math.min(top,er.top);
}
for(const stageEl of qa(scope,S.MASCOT_SEL||'.ag-cs-dual-stage,.ag-cs-crab,[data-mascot-stage="true"]')){
if(!stageEl||sideFn(stageEl)||!mascotVis(stageEl))continue;
for(const item of [stageEl,...qa(stageEl,'.ag-v2-mascot-actor,.ag-v2-mini-pile')]){
if(item!==stageEl&&!mascotVis(item))continue;
const nr=safe(()=>item.getBoundingClientRect());
if(!nr||!(nr.width>0)||!(nr.height>0))continue;
if(nr.right>rect.left-24&&nr.left<rect.right+24&&nr.top<top&&nr.bottom>rect.top-220)top=Math.min(top,nr.top);
}
}
return{left:rect.left,top,width:rect.width,bottom:rect.bottom};
}
function applyAnchor(el,anchor,gapPx,exact){
if(!el?.style||!anchor)return false;
const height=Math.round(el.offsetHeight||0),width=exact?anchor.width:Math.min(A.MAX_WIDTH_PX||640,Math.max(216,anchor.width));
const posX=exact?anchor.left:Math.max(8,Math.round(anchor.left+(anchor.width-width)/2)),posY=Math.max(8,Math.round(anchor.top-gapPx-height));
const key=`${posX}|${posY}|${width}`;
if(el.__agPcgAnchor===key)return false;
el.__agPcgAnchor=key;el.style.transform=`translate3d(${posX}px,${posY}px,0)`;el.style.width=`${width}px`;
syncRim(el?.ownerDocument?.defaultView,el?.ownerDocument);
return true;
}
function renderCardSection(ctx){
const {doc,win,cfg,state,isDestroyed,getPulseHost,detachCardSection,onAct,getStatus}=ctx;
if(isDestroyed()||!cfg.enabled||!doc){detachCardSection();return false}
const sr=getPulseHost()?.shadowRoot||null,card=sr?.getElementById?.('context-card')||q(sr,'#context-card');
if(!sr||!card)return false;
const idx=resolveLocaleIdx(cfg.lang,doc,win),status=typeof getStatus==='function'?getStatus():null;
const titleTxt=tCopy('title',idx),clearTxt=tCopy('clearBtn',idx);
const sig=`${idx}|${cfg.mode}|${cfg.threshold}|${status?.state||''}|${status?.tone||''}|${status?.labelKey||''}|${titleTxt}|${clearTxt}`;
if(state.cardSig===sig&&state.cardSectionEl?.parentNode===card&&state.activeCardRoot===sr&&state.cardStyleEl?.isConnected!==false)return true;
const cur={el:state.cardSectionEl,slots:state.cardSlots,style:state.cardStyleEl};
if(state.activeCardRoot!==sr||!cur.style||cur.style.isConnected===false){
detachCardSection();state.activeCardRoot=sr;cur.el=cur.slots=null;
cur.style=state.cardStyleEl=markNoTranslate(makeEl(doc,'style',null,null,CARD_CSS));
sr.appendChild(cur.style);
}
if(!cur.el||cur.el.parentNode!==card)state.cardSig='';
const note=sr.getElementById?.('context-note')||q(sr,'#context-note');
const {slots}=mountSurface(doc,card,cur,null,'',CARD_SPEC(),onAct,null,note);
const rootEl=state.cardSectionEl=cur.el;state.cardSlots=cur.slots;
relabel(rootEl,idx);
if(status){setTxt(slots.st,tCopy(status.labelKey||STATE_KEY[status.state]||'off',idx));setAttr(slots.st,'data-tone',status.tone||'');setAttr(slots.st,'data-state',status.state||'')}
syncSeg(rootEl,idx,cfg);
const lblEl=slots.lbl||q(rootEl,'.ag-pcg-lbl'),titleTip=tCopy('titleTip',idx);if(lblEl&&lblEl.title!==titleTip)lblEl.title=titleTip;
const clrEl=slots.clr||q(rootEl,'.ag-pcg-clr'),clearTip=tCopy('clearTip',idx);if(clrEl&&clrEl.title!==clearTip)clrEl.title=clearTip;
state.cardSig=sig;return true;
}
function renderPill(ctx){
const {doc,win,cfg,ui,pill,cdState,nowFn,calm,whyOpen,optsOpen,onAct,onAnchor,pct}=ctx;
const st=cdState?'countdown':pill?.state;
if(!st||!doc||!cfg.enabled){if(ui.pillEl){safe(()=>ui.pillEl.remove());ui.pillEl=null;syncRim(win,doc)}return}
const parent=overlayParent(doc);if(!parent)return;
const idx=resolveLocaleIdx(cfg.lang,doc,win);
const pillChanged=!ui.pillEl||ui.pillEl.parentNode!==parent;
if(pillChanged)ui.pillSlots=null;
const cur={el:ui.pillEl,slots:ui.pillSlots,style:ui.pillStyleEl};
const {slots,style}=mountSurface(doc,parent,cur,STYLE_ID,BANNER_CSS,PILL_SPEC(),onAct,(_el,sl)=>{
sl.row.addEventListener('mouseenter',()=>onAct('hover-in'));
sl.row.addEventListener('mouseleave',()=>onAct('hover-out'));
});
const box=ui.pillEl=cur.el;ui.pillSlots=cur.slots;ui.pillStyleEl=style;
if(pillChanged)syncRim(win,doc);
setAttr(box,'data-testid',st==='countdown'?'ag-prism-context-guard-countdown':'ag-prism-context-guard-pill');
setAttr(box,'data-state',st);setAttr(box,'data-why',st==='fallback'&&whyOpen?'1':'0');
setAttr(box,'data-opts',optsOpen?'1':'0');setAttr(box,'data-fade',pill?.fading?'1':'0');
const head=Number.isFinite(pct)?`${tCopy('countdownPrefix',idx)} ${pct}% · `:'';
const resultText=()=>`${tCopy('doneMsg',idx)} · ${pill.beforePct}% → ${Math.round(pill.shownPct??pill.afterPct)}%`;
const leftMs=st==='countdown'?Math.max(0,cdState.dueAtMs-nowFn()):0;
setTxt(slots.msg,st==='result'?resultText():(st==='countdown'?`${head}${Math.ceil(leftMs/1000)}${tCopy('countdownSuffix',idx)}`:head+tCopy(STATE_KEY[st]||'off',idx)));
slots.fill.style.width=st==='countdown'?`${Math.min(100,(leftMs/Math.max(1,cdState.totalMs||8000))*100)}%`:'0';
setTxt(slots.pct,st==='compacting'&&Number.isFinite(pct)?`${pct}%`:'');
setTxt(slots.tag,st==='result'?`${tCopy('freedTag',idx)} ${Math.max(0,pill.beforePct-pill.afterPct)}%`:'');
if(st==='result'&&calm&&pill.shownPct!==pill.afterPct&&win?.requestAnimationFrame&&!ui.numRaf){
const t0=nowFn(),from=pill.beforePct,to=pill.afterPct;
const step=()=>{if(pill.state!=='result'||!ui.pillEl){ui.numRaf=0;return}const ratio=Math.min(1,(nowFn()-t0)/(A.NUMFLOW_MS||280));pill.shownPct=from+(to-from)*(1-Math.pow(1-ratio,3));setTxt(slots.msg,resultText());ui.numRaf=ratio<1?win.requestAnimationFrame(step):0};
ui.numRaf=win.requestAnimationFrame(step);
}
const want=PILL_ACTS[st]||[],actKey=want.map((item)=>item[0]).join(',');
if(slots.acts.__agKey!==actKey){
slots.acts.__agKey=actKey;clearKids(slots.acts);
for(const [act,labelKey,pri] of want)slots.acts.appendChild(mkBtn(doc,pri?'ag-pcg-btn ag-pcg-p':'ag-pcg-btn','',{'data-ag-pcg-act':act,'data-ag-pcg-k':labelKey},()=>onAct(act)));
slots.acts.appendChild(mkBtn(doc,'ag-pcg-btn','⚙',{'data-ag-pcg-act':'gear','aria-label':tCopy('prefsTip',idx),title:tCopy('prefsTip',idx)},()=>onAct('gear')));
}
relabel(box,idx);setTxt(slots.whyR,tCopy(WHY_KEYS[pill?.reason]||'errSend',idx));syncSeg(box,idx,cfg);if(onAnchor)onAnchor();
}
function renderBriefDrawer(ctx){
const {doc,win,cfg,ui,st,buildText,onClose,onApply,onAnchor}=ctx,parent=overlayParent(doc);
if(!parent||!doc)return false;
const idx=resolveLocaleIdx(cfg.lang,doc,win),maxLen=A.MAX_BRIEF||2200,shFb=G.__agPrismContextGuardShield;
const redactFn=ctx.redactText||shFb?.redactText||((val)=>String(val||''));
const copyFn=ctx.copyText||shFb?.copyTextToClipboard||((_d,wObj,txt)=>Promise.resolve(wObj?.navigator?.clipboard?.writeText?.(txt)).then(()=>true,()=>false));
const drawerChanged=!ui.drawerEl||ui.drawerEl.parentNode!==parent;
if(drawerChanged)ui.drawerSlots=null;
const cur={el:ui.drawerEl,slots:ui.drawerSlots,style:null};
const count=()=>{if(ui.drawerCntEl&&ui.drawerTaEl)ui.drawerCntEl.textContent=`${ui.drawerTaEl.value.length}/${maxLen}`};
ui._drawerRefresh=()=>{if(st.edited||!ui.drawerTaEl)return;ui.drawerTaEl.value=buildText(st.sections,st.focus);count()};
ui.pillStyleEl=mountStyle(doc,parent,ui.pillStyleEl,STYLE_ID,BANNER_CSS);
const {slots}=mountSurface(doc,parent,cur,null,'',DRAWER_SPEC(),(act)=>{
if(act==='drawer-cancel'){onClose();return}
if(act==='drawer-copy'){const clean=redactFn(slots.ta.value,true);slots.ta.value=clean;count();void copyFn(doc,win,clean);return}
if(act==='drawer-go'){onApply(redactFn(slots.ta.value,true));return}
const key=act.slice(5);st.sections[key]=st.sections[key]===false;setAttr(q(cur.el,`[data-ag-pcg-act="chip:${key}"]`),'aria-pressed',String(st.sections[key]));ui._drawerRefresh?.();
},(_el,sl)=>{sl.in.addEventListener('input',()=>{st.focus=sl.in.value;st.edited=false;ui._drawerRefresh?.()});sl.ta.addEventListener('input',()=>{st.edited=true;count()})});
relabel(cur.el,idx);slots.in.value=st.focus;
Object.assign(ui,{drawerEl:cur.el,drawerSlots:cur.slots,drawerTaEl:slots.ta,drawerInEl:slots.in,drawerCntEl:slots.cnt});
if(drawerChanged)syncRim(win,doc);
ui._drawerRefresh();if(onAnchor)onAnchor();safe(()=>slots.ta.focus?.({preventScroll:true}));
return true;
}
const cleanupCg=(doc,ui,win)=>{
let removed=false;
if(ui?.pillEl){safe(()=>ui.pillEl.remove?.());ui.pillEl=null;removed=true}
if(ui?.drawerEl){safe(()=>ui.drawerEl.remove?.());ui.drawerEl=null;removed=true}
safe(()=>ui?.pillStyleEl?.remove?.());if(ui)ui.pillStyleEl=null;
safe(()=>doc?.getElementById?.(STYLE_ID)?.remove?.());
safe(()=>{for(const node of qa(doc,'[data-ag-prism-cg-owned="1"]')){node.remove?.();removed=true}});
if(removed)syncRim(win,doc);
};
const api=Object.freeze({CARD_CSS,BANNER_CSS,STATE_KEY,STYLE_ID,markNoTranslate,makeEl,mkBtn,setTxt,measureAnchor,applyAnchor,syncRim,renderCardSection,renderPill,renderCountdownBanner:renderPill,renderBriefDrawer,cleanupCg});
G.__agPrismContextGuardUi=api;
if(typeof window!=='undefined'&&window&&window!==G)window.__agPrismContextGuardUi=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this);
