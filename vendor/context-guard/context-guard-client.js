// Obsidian Prism — Ch24 Context Guard 第 4 层：6 态控制器 + Opt4 读写分离与 DOM/Fiber 缓存
(function(root,factory){
const api=factory(root);
if(root)root.__agPrismContextGuardFactory=api;
if(typeof window!=='undefined'&&window&&window!==root)window.__agPrismContextGuardFactory=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window,function(G){
'use strict';
const OWNER_KEY='__agSessionGuardOwner',STANDALONE_KEY='__agSessionGuard',OWNER_TAG='obsidian-prism';
const COMPACT_CMD='/compact',AUTO_SEND_COOLDOWN_MS=120000,DEFAULT_COUNTDOWN_MS=8000,DEFAULT_SNOOZE_MS=120000;
const PENDING_CLEAR_KEY='agPrism.pendingCleanRestart.v1';
const need=(rel)=>G['__agPrismContextGuard'+rel]||(typeof require==='function'?(()=>{try{return require('./context-guard-'+rel.toLowerCase()+'.js')}catch{return null}})():null)||null;
const shieldApi=()=>need('Shield'),i18nApi=()=>need('I18n'),uiApi=()=>need('Ui');
const safe=(fn)=>{try{return fn()}catch{}},numOpt=(val,min,def)=>Number.isFinite(Number(val))?Math.max(min,Number(val)):def;
const WHY_REASON=new Set(['focus-blocked','slash-timeout','no-send-btn','verify-timeout','generic']);
const USER_INPUT_EV=['beforeinput','input','paste'];
function createContextGuardController(options={}){
const win=options.win||G,doc=options.doc||win?.document||null;
const nowFn=typeof options.now==='function'?options.now:()=>Date.now();
const storage=options.storage!==undefined?options.storage:safe(()=>win?.sessionStorage||null);
const ls=options.localStorage!==undefined?options.localStorage:safe(()=>win?.localStorage||null);
const cdMs=numOpt(options.countdownMs,0,DEFAULT_COUNTDOWN_MS),snzMs=numOpt(options.snoozeMs,1000,DEFAULT_SNOOZE_MS);
const SH=shieldApi()||{},IA=i18nApi()?.ASSETS||{},UI=uiApi()||SH;
const THRESHOLDS=IA.THRESHOLDS||['off','75','80','85','90'],MODES=IA.MODES||['notify','auto'];
const MODE_KEY=IA.MODE_KEY||'ag-prism:context-guard:prefs.v1';
const normTh=(raw)=>{const str=String(raw??'80').trim().toLowerCase();return THRESHOLDS.includes(str)?str:'80'};
const normMode=(raw)=>{const str=String(raw??'auto').trim().toLowerCase();return str==='confirm'||str==='notify'?'notify':'auto'};
const pickMode=(src)=>src?.contextGuardMode!==undefined?src.contextGuardMode:src?.mode;
const cfg={
enabled:options.enabled!==undefined?Boolean(options.enabled):true,
threshold:normTh(options.compactThreshold??'80'),lang:String(options.lang||'auto'),
mode:normMode(pickMode(options)!==undefined?pickMode(options):safe(()=>JSON.parse(ls?.getItem(MODE_KEY)||'{}')?.mode)),
motionLevel:String(options.motionLevel||'ultra'),performanceMode:String(options.performanceMode||'balanced'),
};
let destroyed=false,blurred=false,pollTimer=null,clearFillTimer=null,cdTimer=null,cdTickTimer=null,cdState=null;
let sampleSeq=0,activeCompactTx=null,clearTxSeq=0,navEpoch=0,activeShield=null,lastUserScrollAtMs=0,lastSnapshot=null;
let blockedReason='',lastObservedCid='',lastRouteUrl='',domBusUnsub=null,lastUserInputAtMs=0,inputGen=0,ownWriting=false,composing=false;
let pillState=null,verifyTimer=null,watchScope=null,resultTimer=null,hoverTimer=null,copiedTimer=null,anchorRaf=0;
let drawerOpen=false,drawerState=null,whyOpen=false,optsOpen=false;
const slashTimers=new Set(),listeners=[],sessionState=new Map(),canceledSessions=new Set(),snoozedSessions=new Map();
const uiState={cardSig:''},domCache={cv:null,ph:null,ed:null,fiber:{dirty:true,cv:null,route:'',domNode:null,propKey:'',cid:''}};
const invDom=()=>{domCache.cv=domCache.ph=domCache.ed=null;domCache.fiber.dirty=true};
const readRouteUrl=()=>{const loc=win?.location;return loc?`${loc.pathname||''}|${loc.search||''}|${loc.hash||''}`:''};
lastRouteUrl=readRouteUrl();
safe(()=>{if(!win||!cfg.enabled)return;win[OWNER_KEY]=OWNER_TAG;if(typeof win[STANDALONE_KEY]?.destroy==='function')win[STANDALONE_KEY].destroy()});
const addL=(tg,ev,fn,opts)=>{if(tg?.addEventListener){tg.addEventListener(ev,fn,opts);listeners.push(()=>tg.removeEventListener?.(ev,fn,opts))}};
const unref=(tm)=>{tm?.unref?.();return tm},fail=(reason,ex)=>({ok:false,reason,...ex});
const isHibernated=()=>Boolean(blurred||doc?.hidden||doc?.documentElement?.getAttribute?.('data-ag-cs-win-blur')==='1');
const isCalm=()=>!(cfg.performanceMode==='performance'||cfg.motionLevel==='off');
const isOff=()=>destroyed||!cfg.enabled,isSleep=()=>isOff()||isHibernated();
const findConvView=(fresh=false)=>{
if(!fresh&&domCache.cv&&domCache.cv.isConnected!==false&&domCache.cv.getAttribute?.('data-testid')==='conversation-view')return domCache.cv;
return(domCache.cv=SH.findConvView?.(doc)||null);
};
const getPulseHost=(scope=null)=>{
if(!scope&&domCache.ph&&domCache.ph.isConnected!==false)return domCache.ph;
const host=SH.getPulseHost?.(doc,scope||findConvView())||null;if(!scope)domCache.ph=host;return host;
};
const getCidState=(cvArg=null,fresh=false)=>SH.cidState?.(cvArg||(()=>findConvView(fresh)),win,domCache.fiber,fresh)||{cid:'default-session',paneCid:'',urlCid:'',cidMismatch:false};
const detectCascadeId=(cvArg=null,fresh=false)=>{const res=SH.detectCascadeIdHelper?.(cvArg?()=>cvArg:()=>findConvView(fresh),win,domCache.fiber,fresh);return res===undefined?'default-session':res};
const isStreaming=(cvArg=null)=>Boolean(SH.isStreamingHelper(doc,cvArg||findConvView()));
const hasPendingApproval=(snap=null,cvArg=null)=>Boolean(snap?.pendingApproval===true||options.hasPendingApproval?.()||SH.hasPendingApprovalHelper(doc,cvArg||findConvView()));
const findComposer=(cvArg=null,fresh=false)=>SH.findComposerHelper(doc,cvArg||findConvView(fresh),domCache,fresh)||null;
const readDraft=(cvArg=null,fresh=false)=>SH.readEditorText?.(findComposer(cvArg,fresh))||'';
const getSess=(cid)=>{const key=cid||'default-session';let sess=sessionState.get(key);if(!sess){sess={autoSentAtPct:null,lastAutoSentAtMs:0,lastCompactedCount:0,lowDropStreak:0,lastNoticeCount:0,lastNativeCompactAtMs:0,nativeCompactedBaselinePct:null,lastSeenPct:null,noticeJitterAtMs:0,seenInit:false};sessionState.set(key,sess)}return sess};
const getSafetyBlocker=(snap=null,opts={})=>{
const ds=opts.preDs||SH.readDraftState?.(opts.editor||findComposer(opts.pane),opts.pane||findConvView())||{text:readDraft(opts.pane),attachment:false,voice:false,queued:false};
if(snap?.draft!==undefined?Boolean(String(snap.draft).trim()):(ds.text.length>0&&!(opts.allowCompactText&&ds.text===COMPACT_CMD)))return 'draft-present';
if(opts.prePendingApproval!==undefined?Boolean(opts.prePendingApproval):hasPendingApproval(snap,opts.pane))return 'pending-approval';
if(SH.detectHostCompacting?.(doc,opts.pane||findConvView()))return 'host-compacting';
if(snap?.streaming!==undefined?Boolean(snap.streaming):(opts.preStreaming!==undefined?Boolean(opts.preStreaming):isStreaming(opts.pane)))return 'streaming';
if(snap?.draft===undefined&&(ds.attachment||ds.voice||ds.queued))return 'composer-busy';
return composing||(lastUserInputAtMs>0&&nowFn()-lastUserInputAtMs<(IA.USER_INTENT_MS||1500))?'composer-busy':'';
};
const releaseShield=()=>{if(activeShield){safe(()=>activeShield.release());activeShield=null}};
const engageScrollShield=()=>{
if(!SH.engageScrollShield){releaseShield();return{active:false,release(){}}}
const ms=numOpt(options.scrollShieldMs,50,2800);
return SH.engageScrollShield({win,doc,nowFn,shieldMs:ms,maxMs:numOpt(options.scrollShieldMaxMs,ms,14000),getStartCid:()=>lastSnapshot?.cascadeId||detectCascadeId(),detectCascadeId,isStreaming,isDestroyed:()=>destroyed,onUserScrollAt:(ts)=>{lastUserScrollAtMs=ts},getActiveShield:()=>activeShield,setActiveShield:(hd)=>{activeShield=hd},findConvView});
};
const writeComposer=(text,opts,cvArg=null,fresh=false)=>{
if(!SH.writeComposerSafe)return fail('shield-missing');
ownWriting=true;try{return SH.writeComposerSafe({doc,win,readDraft:()=>readDraft(cvArg,fresh),findComposer:()=>findComposer(cvArg,fresh)},text,opts)}finally{ownWriting=false}
};
const clearEditor=(ed)=>{ownWriting=true;try{safe(()=>SH.clearEditorText?.(ed,win))}finally{ownWriting=false}};
const clearSlashTimers=()=>{for(const tm of slashTimers)safe(()=>clearTimeout(tm));slashTimers.clear()};
const scheduleSlash=(fn,ms)=>{const tm=unref(setTimeout(()=>{slashTimers.delete(tm);if(!destroyed)fn()},ms));slashTimers.add(tm)};
const restoreTxFocus=(txObj)=>{
if(!txObj||txObj.inEd||navEpoch!==txObj.navEpoch)return;
if(txObj.ed&&txObj.ed.isConnected!==false)safe(()=>txObj.ed.blur?.());
const pf=txObj.prevFocus;if(pf&&pf!==doc?.body&&pf!==doc?.documentElement&&pf.isConnected!==false)safe(()=>pf.focus?.({preventScroll:true}));
};
const cancelActiveCompactTx=(rollback=false)=>{
clearSlashTimers();const tx=activeCompactTx;if(!tx||tx.done)return;tx.done=true;
if(rollback&&tx.ed&&tx.ed.isConnected!==false&&inputGen===tx.inputGen&&SH.readEditorText?.(tx.ed)===COMPACT_CMD)clearEditor(tx.ed);
safe(()=>tx.shield?.release?.());if(activeCompactTx===tx)activeCompactTx=null;
};
const clearVerify=()=>{if(verifyTimer){clearInterval(verifyTimer);verifyTimer=null}watchScope=null};
const clearResult=()=>{if(resultTimer){clearTimeout(resultTimer);resultTimer=null}if(uiState.numRaf&&win?.cancelAnimationFrame)safe(()=>win.cancelAnimationFrame(uiState.numRaf));uiState.numRaf=0};
const setPill=(state,ex={})=>{pillState=pillState&&pillState.state===state?{...pillState,...ex,state}:{state,...ex};if(state!=='fallback')whyOpen=false;renderPill()};
const clearPill=()=>{pillState=null;whyOpen=false;optsOpen=false;clearVerify();clearResult();renderPill()};
const toFallback=(reason,ex={})=>{clearVerify();clearResult();setPill('fallback',{reason:WHY_REASON.has(reason)?reason:'generic',...ex})};
const toResult=(beforePct,afterPct)=>{clearVerify();setPill('result',{beforePct,afterPct,shownPct:isCalm()?beforePct:afterPct});resultTimer=unref(setTimeout(()=>{resultTimer=null;clearPill()},IA.RESULT_HOLD_MS||5000))};
const checkVerifySample=(snap)=>{
const sc=watchScope;if(!sc||isOff()||pillState?.state!=='compacting')return false;
if(!snap||snap.cidMismatch||snap.cascadeId!==sc.cid||snap.navEpoch!==sc.epoch)return false;
if(SH.detectHostCompacting?.(doc,sc.cv))sc.sawCompacting=true;
const pctOk=Number.isFinite(snap.usedPct),hasNotice=(SH.noticeCount?.(sc.cv,doc)||0)>sc.beforeNoticeCount;
if(snap.compactedCount>sc.beforeCount||(snap.estimatedAfterCompaction===true&&pctOk&&snap.usedPct<sc.beforePct)||(hasNotice&&pctOk&&snap.usedPct<sc.beforePct)||(pctOk&&snap.usedPct<=sc.beforePct-(IA.RESULT_DROP_PCT||8))){toResult(sc.beforePct,pctOk?snap.usedPct:sc.beforePct);return true}
if(hasNotice&&!sc.noticeRefreshed){sc.noticeRefreshed=true;void evaluateNow()}
return false;
};
const startVerify=(cid,epoch,cv,beforePct,beforeCount)=>{
stopCountdown();clearVerify();clearResult();
watchScope={cid,epoch,cv,beforePct,beforeCount,beforeNoticeCount:SH.noticeCount?.(cv,doc)||0,startedAt:nowFn(),sawCompacting:false,noticeRefreshed:false};
setPill('compacting',{beforePct});
verifyTimer=unref(setInterval(()=>{
const sc=watchScope;if(!sc||isOff()){clearVerify();return}
if(nowFn()-sc.startedAt>(IA.VERIFY_MAX_MS||18000)){toFallback('verify-timeout',{beforePct:sc.beforePct});return}
if(syncNavEpoch()||detectCascadeId(null,true)!==sc.cid){clearVerify();clearPill();return}
checkVerifySample(lastSnapshot);
},IA.VERIFY_POLL_MS||900));
};
const verifyScope=(expectedCid,expectedEpoch,expectedCv,snapObj=lastSnapshot,allowBlur=false)=>{
if(allowBlur?isOff():isSleep())return fail('disabled');
if(syncNavEpoch()||(expectedEpoch!==undefined&&expectedEpoch!==null&&navEpoch!==expectedEpoch))return fail('nav-epoch-changed');
const curCv=findConvView(true);if(expectedCv&&(expectedCv.isConnected===false||(curCv&&curCv!==expectedCv)))return fail('pane-changed');
const paneCv=expectedCv||curCv,st=getCidState(paneCv,true);
if(st.cidMismatch||!st.cid||!expectedCid||st.cid!==expectedCid)return fail('session-changed');
if(snapObj!==null){if(!snapObj||snapObj.cidMismatch||snapObj.verifiedCid!==true||!snapObj.cascadeId||snapObj.cascadeId!==st.cid)return fail('unverified-cid');if(snapObj.navEpoch!==undefined&&snapObj.navEpoch!==navEpoch)return fail('nav-epoch-changed')}
const ed=findComposer(paneCv,true);if(paneCv&&ed&&!paneCv.contains?.(ed))return fail('editor-pane-mismatch');
return{ok:true,cid:st.cid,epoch:navEpoch,cv:paneCv};
};
const triggerSilentCompact=(expectedCid='',txOpts={})=>{
const cidSt=getCidState(txOpts.expectedCv||findConvView(true),true),sc=verifyScope(expectedCid||cidSt.cid,txOpts.expectedEpoch,txOpts.expectedCv,null,true);
if(!sc.ok)return fail(sc.reason);
const startCid=sc.cid,txEpoch=sc.epoch,txCv=sc.cv,blocker=getSafetyBlocker(null,{pane:txCv});if(blocker){blockedReason=blocker;return fail(blocker)}
stopCountdown();cancelActiveCompactTx(true);
const edPrev=findComposer(txCv,true),prevAct=doc?.activeElement||null,inEd=Boolean(prevAct&&edPrev&&(prevAct===edPrev||edPrev.contains?.(prevAct)));
const shield=engageScrollShield(),wr=writeComposer(COMPACT_CMD,{allowEmptyOnly:true},txCv,true);
if(!wr.ok){shield.release();if(wr.reason!=='draft-present')toFallback(wr.reason||'generic');return wr}
const beforePct=Number.isFinite(lastSnapshot?.usedPct)?lastSnapshot.usedPct:(Number(cfg.threshold)||80),beforeCount=Number(lastSnapshot?.compactedCount)||0;
const tx={cid:startCid,ed:wr.editor,pane:txCv,navEpoch:txEpoch,inputGen,prevFocus:prevAct,inEd,shield,done:false};activeCompactTx=tx;
const commitSent=()=>{if(tx.done)return;tx.done=true;if(activeCompactTx===tx)activeCompactTx=null;const sess=getSess(tx.cid);sess.autoSentAtPct=lastSnapshot?.usedPct??beforePct;sess.lastAutoSentAtMs=nowFn()};
const abortTx=(reason)=>{cancelActiveCompactTx(true);restoreTxFocus(tx);return{ok:false,reason}};
const txAlive=()=>!tx.done&&verifyScope(tx.cid,tx.navEpoch,tx.pane,null,true).ok&&tx.ed?.isConnected!==false&&tx.pane?.contains?.(tx.ed)!==false;
const isTxValid=()=>txAlive()&&inputGen===tx.inputGen&&SH.readEditorText?.(tx.ed)===COMPACT_CMD&&!getSafetyBlocker(null,{allowCompactText:true,editor:tx.ed,pane:tx.pane});
const checkConfirm=()=>!txAlive()?'aborted':inputGen!==tx.inputGen?'user-input':hasPendingApproval(null,tx.pane)?'aborted':'';
const observe=()=>startVerify(startCid,txEpoch,txCv,beforePct,beforeCount);
if(typeof options.onSubmitCompact==='function'){
if(!isTxValid())return abortTx('aborted');
let ret;try{ret=options.onSubmitCompact({command:COMPACT_CMD,cascadeId:startCid})}catch{const err=abortTx('submit-failed');toFallback('generic');return err}
if(ret===false){const err=abortTx('submit-rejected');toFallback('generic');return err}
commitSent();restoreTxFocus(tx);if(options.observeCompact===true)observe();return{ok:true,submitted:true};
}
const isLex=wr.editor?.getAttribute?.('data-lexical-editor')==='true'||wr.editor?.getAttribute?.('contenteditable')==='true';
return SH.submitCompactCommand?.({doc,win,editor:wr.editor,pane:txCv,skipSlash:!isLex,isValid:isTxValid,checkConfirm,schedule:scheduleSlash,pollMs:numOpt(options.slashPollMs,5,45),delayMs:numOpt(options.slashSubmitDelayMs,0,50),confirmMs:numOpt(options.sendConfirmMs,5,60),onDone:(reason)=>{
if(tx.done)return;if(!reason){commitSent();restoreTxFocus(tx);observe()}else if(reason==='user-input'){cancelActiveCompactTx(false);restoreTxFocus(tx)}else{abortTx(reason);if(reason!=='aborted')toFallback(reason)}
}})||fail('shield-missing');
};
const stopCountdown=()=>{if(cdTimer){clearTimeout(cdTimer);cdTimer=null}if(cdTickTimer){clearInterval(cdTickTimer);cdTickTimer=null}if(cdState){cdState=null;renderPill()}};
const resetTransient=()=>{cancelActiveCompactTx(true);releaseShield();stopCountdown();clearVerify();clearResult();closeBriefDrawer()};
const clearPendingState=()=>{sampleSeq++;lastSnapshot=null;blockedReason='';resetTransient();pillState=null;whyOpen=false;optsOpen=false;renderPill()};
const syncNavEpoch=()=>{const cur=readRouteUrl();if(cur===lastRouteUrl)return false;lastRouteUrl=cur;navEpoch+=1;invDom();clearPendingState();return true};
const resolveCid=(ov='')=>(typeof ov==='string'&&ov)||cdState?.cascadeId||lastSnapshot?.cascadeId||detectCascadeId();
const cancelCountdown=(ov='')=>{const cid=resolveCid(ov);if(cid)canceledSessions.add(cid);stopCountdown();clearPill();return{ok:true,canceled:true,cascadeId:cid}};
const snoozeCountdown=(ov='')=>{const cid=resolveCid(ov),untilMs=nowFn()+snzMs;if(cid)snoozedSessions.set(cid,untilMs);stopCountdown();clearPill();return{ok:true,snoozed:true,cascadeId:cid,untilMs}};
const startCountdown=(snap)=>{
if(!snap||snap.verifiedCid!==true||!Number.isFinite(snap.usedPct)){stopCountdown();return}
const sc=verifyScope(snap.cascadeId,snap.navEpoch,snap.convView,snap);if(!sc.ok){stopCountdown();lastSnapshot=null;return}
const blocker=getSafetyBlocker(snap,{pane:sc.cv});if(blocker){blockedReason=blocker;stopCountdown();return}
blockedReason='';if(cdState&&cdState.cascadeId===snap.cascadeId&&cdState.navEpoch===sc.epoch){cdState.usedPct=snap.usedPct;cdState.snap=snap;renderPill();return}
stopCountdown();const targetCid=snap.cascadeId,targetEpoch=sc.epoch,targetCv=sc.cv,settleMs=numOpt(options.scrollSettleMs,0,cdMs===0?0:800);
const fire=()=>{
cdTimer=null;if(cdTickTimer){clearInterval(cdTickTimer);cdTickTimer=null}
const stSnap=cdState;cdState=null;renderPill();
const postSc=verifyScope(targetCid,targetEpoch,targetCv,stSnap?.snap||lastSnapshot);if(!postSc.ok){lastSnapshot=null;return}
const bl=getSafetyBlocker(null,{pane:postSc.cv});if(bl){blockedReason=bl;return}
const since=nowFn()-lastUserScrollAtMs;
if(settleMs>0&&lastUserScrollAtMs>0&&since>=0&&since<settleMs){const wait=Math.max(25,settleMs-since+40);cdState=stSnap?{...stSnap,dueAtMs:nowFn()+wait}:{cascadeId:targetCid,usedPct:snap.usedPct,dueAtMs:nowFn()+wait,navEpoch:targetEpoch,convView:targetCv,snap};renderPill();cdTimer=unref(setTimeout(fire,wait));return}
stopCountdown();triggerSilentCompact(postSc.cid,{expectedEpoch:postSc.epoch,expectedCv:postSc.cv});
};
if(cdMs===0){fire();return}
cdState={cascadeId:targetCid,usedPct:snap.usedPct,dueAtMs:nowFn()+cdMs,totalMs:cdMs,navEpoch:targetEpoch,convView:targetCv,snap};
renderPill();cdTimer=unref(setTimeout(fire,cdMs));
cdTickTimer=unref(setInterval(()=>{
if(!cdState){stopCountdown();return}
if(!verifyScope(cdState.cascadeId,cdState.navEpoch,cdState.convView,cdState.snap).ok){stopCountdown();lastSnapshot=null;return}
const bl=getSafetyBlocker(null,{pane:cdState.convView});if(bl){blockedReason=bl;stopCountdown();return}
renderPill();
},1000));
};
const scheduleAnchor=()=>{
if(!UI.measureAnchor||!win?.requestAnimationFrame||anchorRaf)return;
let ran=false;const id=win.requestAnimationFrame(()=>{ran=true;anchorRaf=0;if(destroyed)return;const anchor=UI.measureAnchor(doc,()=>findConvView(),SH.isNodeVisible,SH.inSidePanel);if(!anchor)return;const gap=IA.GAP_PX||8;if(uiState.pillEl)UI.applyAnchor?.(uiState.pillEl,anchor,gap);if(uiState.drawerEl&&drawerOpen)UI.applyAnchor?.(uiState.drawerEl,anchor,gap,true)});
if(!ran)anchorRaf=id;
};
const closeBriefDrawer=()=>{drawerOpen=false;drawerState=null;if(uiState.drawerEl){safe(()=>uiState.drawerEl.remove());if(UI.syncRim)UI.syncRim(win,doc);else safe(()=>win?.__agPrismRimSync?.())}uiState.drawerEl=uiState.drawerSlots=uiState.drawerTaEl=uiState.drawerInEl=uiState.drawerCntEl=null};
const openBriefDrawer=(focus='')=>{
if(isOff()||!UI.renderBriefDrawer)return fail('unavailable');
closeBriefDrawer();drawerState={sections:{goal:true,decisions:true,files:true,next:true},focus:String(focus||''),edited:false};drawerOpen=true;
const ok=UI.renderBriefDrawer({doc,win,cfg,ui:uiState,st:drawerState,sections:drawerState.sections,redactText:SH.redactText,copyText:SH.copyTextToClipboard,buildText:(sec,fTxt)=>SH.extractStructuredBrief?.({lang:cfg.lang,doc,win,findConvView},{sections:sec,focus:fTxt,maxLen:2200})||'',onClose:closeBriefDrawer,onApply:(txt)=>{closeBriefDrawer();triggerCleanRestart({mode:'keep',promptOverride:txt})},onAnchor:scheduleAnchor});
if(!ok){drawerOpen=false;drawerState=null;return fail('unavailable')}
return{ok:true};
};
const setBtnLabel=(btn,txt)=>{if(btn){btn.textContent=txt;btn.removeAttribute?.('data-ag-pcg-k')}};
const copyCompactCommand=()=>{
const done=(ok)=>{const btn=uiState.pillEl?.querySelector?.('button[data-ag-pcg-act="copy-cmd"]')||null;if(!btn)return{ok};const idx=SH.resolveLocaleIdx?.(cfg.lang,doc,win)??2;setBtnLabel(btn,SH.tCopy?.(ok?'copiedBtn':'copyBtn',idx)||'');if(copiedTimer)clearTimeout(copiedTimer);copiedTimer=unref(setTimeout(()=>{copiedTimer=null;setBtnLabel(btn,SH.tCopy?.('copyBtn',idx)||'')},IA.COPIED_HOLD_MS||1800));return{ok}};
const res=SH.copyTextToClipboard?.(doc,win,COMPACT_CMD);if(res&&typeof res.then==='function'){res.then((ok)=>done(ok),()=>done(false));return{ok:true,pending:true}}return done(Boolean(res));
};
const retryCompact=()=>{const res=triggerSilentCompact(lastSnapshot?.cascadeId||detectCascadeId(null,true),{expectedEpoch:navEpoch});if(!res.ok)toFallback(res.reason||'generic');return res};
const onPillAct=(act)=>{
if(act==='hover-in')hoverTimer=unref(setTimeout(()=>{hoverTimer=null;if(pillState?.state==='fallback'&&!whyOpen){whyOpen=true;renderPill()}},IA.HOVER_DELAY_MS||240));
else if(act==='hover-out'){if(hoverTimer){clearTimeout(hoverTimer);hoverTimer=null}}
else if(act==='cancel-countdown')cancelCountdown();else if(act==='snooze-countdown')snoozeCountdown();
else if(act==='compact-now'||act==='retry')retryCompact();else if(act==='copy-cmd')copyCompactCommand();
else if(act==='handover')openBriefDrawer();else if(act==='why'){whyOpen=!whyOpen;renderPill()}
else if(act==='dismiss')clearPill();else if(act==='gear'){optsOpen=!optsOpen;renderPill()}
else if(act.startsWith('mode:'))persistMode(act.slice(5));else if(act.startsWith('th:'))persistThreshold(act.slice(3));
};
function renderPill(){UI.renderPill?.({doc,win,cfg,ui:uiState,pill:pillState,cdState,nowFn,calm:isCalm(),whyOpen,optsOpen,onAct:onPillAct,pct:lastSnapshot?.usedPct,onAnchor:scheduleAnchor})}
const clearPendingBrief=()=>{if(clearFillTimer){clearTimeout(clearFillTimer);clearFillTimer=null}if(storage)safe(()=>storage.removeItem(PENDING_CLEAR_KEY))};
const consumePendingBrief=(expectedTxId=0)=>!isOff()&&Boolean(SH.consumeBrief?.(storage,PENDING_CLEAR_KEY,nowFn,expectedTxId,doc,win,composing,hasPendingApproval,writeComposer));
const triggerCleanRestart=({mode='keep',focus='',promptOverride=null}={})=>{
if(isOff()||!SH.startCleanRestart)return{ok:false};
clearPendingBrief();const txId=++clearTxSeq;
return SH.startCleanRestart(storage,PENDING_CLEAR_KEY,doc,win,nowFn,txId,{lang:cfg.lang,onNav:options.onNavigateNewConversation},mode,focus,promptOverride,()=>{
let tries=0;const retry=()=>{clearFillTimer=null;if(isOff()||txId!==clearTxSeq){clearPendingBrief();return}if(consumePendingBrief(txId))return;if(++tries<12)clearFillTimer=unref(setTimeout(retry,numOpt(options.clearRetryMs,10,350)));else clearPendingBrief()};
clearFillTimer=unref(setTimeout(retry,numOpt(options.clearInitialDelayMs,10,400)));
});
};
const detachCardSection=()=>{safe(()=>uiState.cardSectionEl?.remove?.());safe(()=>uiState.cardStyleEl?.remove?.());uiState.cardSectionEl=uiState.cardStyleEl=uiState.activeCardRoot=null;uiState.cardSig=''};
const renderCardSection=()=>{
if(!UI.renderCardSection){detachCardSection();return false}
return UI.renderCardSection({doc,win,cfg,state:uiState,isDestroyed:()=>destroyed,getPulseHost,detachCardSection,getStatus,onAct:(act)=>{if(act==='handover')openBriefDrawer();else if(act==='compact-now')retryCompact();else onPillAct(act)}});
};
const resetSessionGuards=()=>{const cid=lastSnapshot?.cascadeId||detectCascadeId();if(cid){canceledSessions.delete(cid);snoozedSessions.delete(cid)}};
const persistThreshold=(nextVal)=>{
const norm=normTh(nextVal);cfg.threshold=norm;resetSessionGuards();
safe(()=>win?.__agPrismSetting?.(JSON.stringify({key:'compactThreshold',value:norm})));
safe(()=>{const st=(win?.__agPrism||G?.__agPrism)?.getState?.();if(st?.cfg)st.cfg.compactThreshold=norm});
if(isSleep())renderCardSection();else void evaluateNow();
};
const persistMode=(nextMode)=>{
const norm=normMode(nextMode);cfg.mode=norm;if(ls)safe(()=>ls.setItem(MODE_KEY,JSON.stringify({mode:norm,updatedAt:nowFn()})));resetSessionGuards();
safe(()=>win?.__agPrismSetting?.(JSON.stringify({key:'contextGuardMode',value:norm})));
safe(()=>{const st=(win?.__agPrism||G?.__agPrism)?.getState?.();if(st?.cfg)st.cfg.contextGuardMode=norm});
if(norm!=='auto'){stopCountdown();clearVerify();clearResult();if(pillState&&pillState.state!=='fallback')pillState={state:'notify',usedPct:pillState.usedPct??lastSnapshot?.usedPct}}
if(isSleep()){renderCardSection();renderPill()}else void evaluateNow();
};
const getStatus=()=>{
if(destroyed)return{status:'destroyed',state:'destroyed',labelKey:'off',tone:''};
const st=pillState?.state,state=st||(cdState?'countdown':cfg.threshold==='off'?'off':'idle');
return{status:!cfg.enabled||cfg.threshold==='off'?'off':(st?'active':'idle'),state,labelKey:st?(UI.STATE_KEY?.[st]||'off'):(cdState?'countdownPrefix':'off'),tone:st==='result'?'ok':(cdState||st==='queued'||st==='fallback'||st==='notify'?'warn':'')};
};
const handleCidChange=(nextCid)=>{if(lastObservedCid&&nextCid!==lastObservedCid){navEpoch+=1;invDom();clearPendingState()}lastObservedCid=nextCid};
// Opt4 严格读写分离：先集中读布局/状态，再写 DOM；await 后仅做 1 次 fresh=true 核验
const evaluateNow=async()=>{
if(isSleep())return lastSnapshot;syncNavEpoch();
const convView=findConvView(true),preCid=getCidState(convView,false);
if(preCid.cidMismatch){if(lastObservedCid){lastObservedCid='';clearPendingState()}return{cascadeId:'',verifiedCid:false,cidMismatch:true,usedFraction:null,usedPct:null,navEpoch,convView}}
const streaming=isStreaming(convView),pendingApproval=hasPendingApproval(null,convView),preEd=findComposer(convView);
let preDs=SH.readDraftState?.(preEd,convView)||{text:SH.readEditorText?.(preEd)||'',attachment:false,voice:false,queued:false},draft=preDs.text;
handleCidChange(preCid.cid);renderCardSection();if(pillState||cdState)renderPill();
if(consumePendingBrief()){const freshCv=findConvView(true);preDs=SH.readDraftState?.(findComposer(freshCv,true),freshCv)||preDs;draft=preDs.text}
const mySeq=++sampleSeq;
const snap=await Promise.resolve(SH.sampleContextSnapshotHelper?.({doc,win,options,navEpoch,convView,cid:preCid.cid||'default-session',urlCid:preCid.urlCid,paneCid:preCid.paneCid,cidMismatch:preCid.cidMismatch,fiberCache:domCache.fiber,routeKey:readRouteUrl()})||null);
if(mySeq!==sampleSeq||isSleep())return lastSnapshot;if(syncNavEpoch())return null;
const postCv=findConvView(true),postCid=getCidState(postCv,true);
if(!snap||snap.cidMismatch||snap.verifiedCid!==true||!Number.isFinite(snap.usedPct)||postCid.cidMismatch){lastSnapshot=null;blockedReason='';stopCountdown();return snap}
if(!snap.cascadeId||!postCid.cid||snap.cascadeId!==postCid.cid||(convView&&postCv&&postCv!==convView)||snap.navEpoch!==navEpoch){lastSnapshot=null;blockedReason='';stopCountdown();return null}
const prevCid=lastSnapshot?.cascadeId||'';lastSnapshot=snap;if(prevCid&&snap.cascadeId!==prevCid){releaseShield();stopCountdown()}
if(cfg.threshold==='off'){blockedReason='';stopCountdown();if(pillState?.state!=='fallback')clearPill();return snap}
const th=Number(cfg.threshold),sess=getSess(snap.cascadeId),nowMs=nowFn(),curNoticeCount=SH.noticeCount?.(postCv,doc)||0;
if(!sess.seenInit){sess.seenInit=true;sess.lastCompactedCount=Math.max(sess.lastCompactedCount,snap.compactedCount);sess.lastNoticeCount=curNoticeCount;sess.lastSeenPct=snap.usedPct}
const prevSeenPct=sess.lastSeenPct,isLow=snap.usedPct<=th-10;sess.lowDropStreak=isLow?sess.lowDropStreak+1:0;
if(pillState?.state==='compacting'){
sess.lastCompactedCount=Math.max(sess.lastCompactedCount,snap.compactedCount);sess.lastNoticeCount=Math.max(sess.lastNoticeCount,curNoticeCount);sess.lastSeenPct=snap.usedPct;
if(isLow&&sess.lowDropStreak>=2){sess.autoSentAtPct=null;sess.lowDropStreak=0;canceledSessions.delete(snap.cascadeId);snoozedSessions.delete(snap.cascadeId)}
if(!checkVerifySample(snap))renderPill();return snap;
}
if(pillState?.state==='result'||(activeCompactTx&&!activeCompactTx.done))return snap;
const countUp=snap.compactedCount>sess.lastCompactedCount;
const noticeDrop=curNoticeCount>sess.lastNoticeCount&&prevSeenPct!==null&&snap.usedPct<prevSeenPct;
if(countUp||noticeDrop){
const hadPending=Boolean(cdState||pillState?.state==='queued'||pillState?.state==='notify');
sess.lastCompactedCount=Math.max(sess.lastCompactedCount,snap.compactedCount);
sess.lastNoticeCount=Math.max(sess.lastNoticeCount,curNoticeCount);
sess.noticeJitterAtMs=0;sess.lastNativeCompactAtMs=nowMs;sess.nativeCompactedBaselinePct=snap.usedPct;
sess.autoSentAtPct=null;sess.lowDropStreak=0;canceledSessions.delete(snap.cascadeId);snoozedSessions.delete(snap.cascadeId);
blockedReason='';stopCountdown();sess.lastSeenPct=snap.usedPct;
if(hadPending&&Number.isFinite(prevSeenPct)&&prevSeenPct-snap.usedPct>=5){toResult(prevSeenPct,snap.usedPct);return snap}
if(snap.usedPct<th||cfg.mode==='auto'){clearPill();return snap}
}
let noticeJitter=false;
if(curNoticeCount>sess.lastNoticeCount){
if(!sess.noticeJitterAtMs)sess.noticeJitterAtMs=nowMs;
if(nowMs-sess.noticeJitterAtMs<8000)noticeJitter=true;
else{sess.lastNoticeCount=curNoticeCount;sess.noticeJitterAtMs=0}
}else sess.noticeJitterAtMs=0;
sess.lastSeenPct=snap.usedPct;
if(isLow&&sess.lowDropStreak>=2){sess.autoSentAtPct=null;sess.lowDropStreak=0;canceledSessions.delete(snap.cascadeId);snoozedSessions.delete(snap.cascadeId)}
const nativeCooldown=Boolean(sess.lastNativeCompactAtMs&&nowMs-sess.lastNativeCompactAtMs<AUTO_SEND_COOLDOWN_MS);
const nativeBaselineHold=sess.nativeCompactedBaselinePct!==null&&snap.usedPct<sess.nativeCompactedBaselinePct+5;
if(!nativeCooldown&&!nativeBaselineHold&&sess.nativeCompactedBaselinePct!==null)sess.nativeCompactedBaselinePct=null;
const nativeGuard=nativeCooldown||nativeBaselineHold;
const clearAutoPill=()=>{if(pillState&&pillState.state!=='fallback'&&pillState.state!=='compacting'&&pillState.state!=='result')clearPill()};
const blocker=getSafetyBlocker(snap,{preDs,preStreaming:streaming,prePendingApproval:pendingApproval,pane:postCv})||(noticeJitter?'host-compacting':'');
if(blocker){blockedReason=blocker;stopCountdown();if(cfg.mode==='auto'&&nativeGuard)clearAutoPill();else if(cfg.mode==='auto'&&snap.usedPct>=th&&!pillState)setPill('queued');return snap}
blockedReason='';
if(cfg.mode==='auto'&&nativeGuard){stopCountdown();clearAutoPill();return snap}
const snoozeUntil=snoozedSessions.get(snap.cascadeId)||0;
if(snoozeUntil&&nowMs<snoozeUntil){stopCountdown();if(!pillState)setPill('snoozed');return snap}
if(snoozeUntil&&nowMs>=snoozeUntil)snoozedSessions.delete(snap.cascadeId);
if(snap.usedPct<th||sess.autoSentAtPct!==null||Boolean(sess.lastAutoSentAtMs&&nowMs-sess.lastAutoSentAtMs<AUTO_SEND_COOLDOWN_MS)||canceledSessions.has(snap.cascadeId)){
stopCountdown();if(snap.usedPct<th)clearAutoPill();return snap;
}
if(cfg.mode!=='auto'){stopCountdown();if(!pillState||pillState.state==='queued'||pillState.state==='snoozed')setPill('notify');return snap}
if(!pillState||pillState.state==='notify'||pillState.state==='snoozed'||pillState.state==='off')setPill('queued');
startCountdown({...snap,draft,streaming,pendingApproval});return snap;
};
const onScrollAct=()=>{if(!destroyed)lastUserScrollAtMs=nowFn()};
const onDocKeyDown=(ev)=>{
if(isOff()||!ev)return;if(ev.key==='Escape'&&drawerOpen){closeBriefDrawer();return}
if(SH.SCROLL_NAV_KEYS?.has?.(ev.key)&&!SH.isEditableTarget?.(ev.target)){lastUserScrollAtMs=nowFn();return}
if(ev.key!=='Enter'||ev.shiftKey||ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing)return;
const ed=findComposer();if(!ed||(ev.target!==ed&&!ed.contains?.(ev.target)))return;
const parsed=SH.parseClearCommand?.(readDraft());if(!parsed)return;
ev.preventDefault?.();ev.stopPropagation?.();ev.stopImmediatePropagation?.();writeComposer('',{allowEmptyOnly:false});triggerCleanRestart(parsed);
};
const onDocInput=(ev)=>{if(!cdState&&!cdTimer)return;const ed=findComposer();if(ed&&(ev?.target===ed||ed.contains?.(ev?.target))&&readDraft().length>0){blockedReason='draft-present';stopCountdown()}};
const onWinBlur=()=>{blurred=true;stopPoll();stopCountdown()},onWinFocus=()=>{blurred=false;void evaluateNow();startPoll()};
const onVisChange=()=>{if(doc?.hidden){stopPoll();stopCountdown()}else onWinFocus()};
const onRouteChange=()=>{
if(isSleep())return;invDom();const urlChanged=syncNavEpoch(),st=getCidState(findConvView(true),true);
if(urlChanged||st.cidMismatch||st.cid!==lastObservedCid||!lastSnapshot){cancelActiveCompactTx(true);if(st.cidMismatch){lastObservedCid='';clearPendingState()}else handleCidChange(st.cid);void evaluateNow()}
};
const unsubNav=SH.hookHistoryNav?.(win,onRouteChange);if(unsubNav)listeners.push(unsubNav);
addL(doc,'wheel',onScrollAct,{passive:true,capture:true});addL(doc,'touchmove',onScrollAct,{passive:true,capture:true});addL(doc,'keydown',onDocKeyDown,true);addL(doc,'input',onDocInput,true);
const isOwnSynthetic=(ev)=>Boolean(ev?.__agPcgOwn)||ev?.isTrusted===false||Boolean(ev?.target?.closest?.('[data-ag-prism-cg-owned="1"]'));
const markInput=(ev,comp)=>{if(ownWriting||isOwnSynthetic(ev))return;if(comp!==undefined)composing=comp;if(comp!==false)inputGen+=1;lastUserInputAtMs=nowFn()};
addL(doc,'compositionstart',(ev)=>markInput(ev,true),true);addL(doc,'compositionend',(ev)=>markInput(ev,false),true);
for(const evName of USER_INPUT_EV)addL(doc,evName,(ev)=>markInput(ev),true);
addL(doc,'pointerdown',(ev)=>{if(drawerOpen&&uiState.drawerEl&&ev?.target&&!uiState.drawerEl.contains?.(ev.target))closeBriefDrawer()},true);
addL(win,'blur',onWinBlur);addL(win,'focus',onWinFocus);addL(win,'popstate',onRouteChange);addL(win,'hashchange',onRouteChange);addL(win,'resize',()=>{if(!isSleep()&&(pillState||cdState||drawerOpen))scheduleAnchor()});addL(doc,'visibilitychange',onVisChange);
const unsubDomBus=()=>{if(domBusUnsub){safe(domBusUnsub);domBusUnsub=null}};
const subDomBus=()=>{
if(isOff()||options.autoObserve===false||domBusUnsub)return;
const bus=win?.__agPrismDomBus||G?.__agPrismDomBus||win?.__agDomBus||G?.__agDomBus;
domBusUnsub=SH.mountBus?.(doc,win,bus,{isSleep,hasCd:()=>Boolean(cdState),hasOv:()=>Boolean(pillState||cdState||drawerOpen),hasCard:()=>Boolean(uiState.cardSectionEl&&uiState.cardSectionEl.isConnected!==false),onInv:invDom,onRoute:onRouteChange,onRender:renderCardSection,onGuard:()=>getSafetyBlocker(),onStopCd:(bl)=>{blockedReason=bl;stopCountdown()},onAnchor:()=>{if(pillState||cdState||drawerOpen)scheduleAnchor()}})||null;
};
const stopPoll=()=>{if(pollTimer){clearInterval(pollTimer);pollTimer=null}};
const startPoll=()=>{stopPoll();if(!isOff()&&options.autoPoll!==false&&!isHibernated())pollTimer=unref(setInterval(()=>{if(isSleep()){stopPoll();stopCountdown()}else void evaluateNow()},numOpt(options.pollIntervalMs,500,3000)))};
const applyReducedAttr=()=>{const de=doc?.documentElement;if(de){if(!isCalm())de.setAttribute?.('data-cg-reduced','1');else de.removeAttribute?.('data-cg-reduced')}};
const teardown=()=>{stopPoll();if(hoverTimer){clearTimeout(hoverTimer);hoverTimer=null}if(copiedTimer){clearTimeout(copiedTimer);copiedTimer=null}if(anchorRaf&&win?.cancelAnimationFrame)safe(()=>win.cancelAnimationFrame(anchorRaf));anchorRaf=0;resetTransient();clearPendingBrief();detachCardSection();unsubDomBus()};
const sync=(next={})=>{
if(destroyed)return;
if(next.enabled!==undefined)cfg.enabled=Boolean(next.enabled);if(next.compactThreshold!==undefined)cfg.threshold=normTh(next.compactThreshold);
if(next.lang!==undefined)cfg.lang=String(next.lang||'auto');if(next.contextGuardMode!==undefined||next.mode!==undefined)cfg.mode=normMode(next.contextGuardMode??next.mode);
if(next.motionLevel!==undefined)cfg.motionLevel=String(next.motionLevel||'ultra');if(next.performanceMode!==undefined)cfg.performanceMode=String(next.performanceMode||'balanced');
safe(applyReducedAttr);if(!cfg.enabled){teardown();clearPill();return}renderCardSection();subDomBus();startPoll();renderPill();if(options.autoPoll!==false)void evaluateNow();
};
const destroy=()=>{
if(destroyed)return;destroyed=true;teardown();clearPill();UI.cleanupCg?.(doc,uiState,win);safe(()=>doc?.documentElement?.removeAttribute?.('data-cg-reduced'));
while(listeners.length)safe(()=>listeners.pop()());sessionState.clear();canceledSessions.clear();snoozedSessions.clear();
safe(()=>{if(win&&win[OWNER_KEY]===OWNER_TAG)delete win[OWNER_KEY]});
};
const getDebugState=()=>{
const cid=lastSnapshot?.cascadeId||detectCascadeId(),snz=(cid&&snoozedSessions.get(cid))||0;
return{destroyed,enabled:cfg.enabled,threshold:cfg.threshold,lang:cfg.lang,mode:cfg.mode,cardMounted:Boolean(uiState.cardSectionEl&&uiState.cardSectionEl.isConnected!==false),domBusSubscribed:Boolean(domBusUnsub),countdownActive:Boolean(cdState),countdownRemainingSec:cdState?Math.max(0,Math.ceil((cdState.dueAtMs-nowFn())/1000)):0,snoozedUntilMs:snz>nowFn()?snz:0,scrollShieldActive:Boolean(activeShield?.active),blockedReason,pillState:pillState?.state||'',pillReason:pillState?.reason||'',drawerOpen,lastSnapshot:lastSnapshot?{...lastSnapshot}:null};
};
const setMode=(mode)=>{persistMode(mode);return{ok:true,mode:cfg.mode}};
safe(applyReducedAttr);if(cfg.enabled){renderCardSection();subDomBus();startPoll();if(options.autoPoll!==false)void evaluateNow()}
return{sync,evaluateNow,triggerSilentCompact,triggerCleanRestart,cancelCountdown,snoozeCountdown,hasPendingApproval,renderCardSection,getDebugState,destroy,getStatus,setMode,openBriefDrawer,retryCompact,copyCompactCommand};
}
return{THRESHOLDS:shieldApi()?.THRESHOLDS,MODES:shieldApi()?.MODES,COPY:(i18nApi()?.COPY||{}),parseClearCommand:(str)=>shieldApi()?.parseClearCommand?.(str)??null,redactText:(str,keepLines)=>shieldApi()?.redactText?.(str,keepLines)??String(str||''),createContextGuardController};
});
