(function (root) {
 'use strict';
 const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
 if (!G) return;
 const I = G.__agPrismContextGuardI18n || (typeof require === 'function' ? (() => { try { return require('./context-guard-i18n.js'); } catch { return null; } })() : null) || null;
 const A = I?.ASSETS || {}, S = A.SEL || {};
 const THRESHOLDS = A.THRESHOLDS, MODES = A.MODES, GUID_RE = A.GUID_RE, SCROLL_NAV_KEYS = A.SCROLL_NAV_KEYS;

 const safe = (fn) => { try { return fn(); } catch {} };
 const ga = (el, k) => el?.getAttribute?.(k);
 const sa = (el, k, v) => el?.setAttribute?.(k, v);
 const q = (el, s) => el?.querySelector?.(s) || null;
 const qa = (el, s) => Array.from(el?.querySelectorAll?.(s) || []);
 const mkEv = (Ctor, type, init) => { try { return typeof Ctor === 'function' ? new Ctor(type, init) : null; } catch { return null; } };
 const clearKids = (el) => { while (el.firstChild) el.removeChild(el.firstChild); };
 const setTxt = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
 const resolveLocaleIdx = (l, d, w) => I?.resolveLocaleIdx?.(l, d, w) ?? 2;
 const tCopy = (k, idx) => I?.getCopyText?.(k, idx) ?? '';
 const redactText = (s, keepLines) => A.redactText?.(s, keepLines) ?? String(s || '');
 const buildCleanBriefHelper = (ctx, focus) => A.buildCleanBriefHelper?.(ctx, focus) ?? '';

 function markNoTranslate(el) {
  if (!el || typeof el.setAttribute !== 'function') return el;
  for (const [k, v] of [['data-ag-prism-cg-owned', '1'], ['data-ag-no-i18n', '1'], ['translate', 'no'], ['data-no-translate', 'true'], ['data-ag-localization-skip', 'true'], ['data-antigravity-zh-skip', '1']]) el.setAttribute(k, v);
  return el;
 }

 function makeEl(doc, tag, cls, attrs, text, kids) {
  const el = doc.createElement(tag);
  if (cls) el.className = cls;
  for (const k in attrs || {}) sa(el, k, attrs[k]);
  if (text != null) el.textContent = String(text);
  for (const c of kids || []) if (c) el.appendChild(c);
  return el;
 }
 const onClk = (el, fn) => el.addEventListener('click', (ev) => { ev?.preventDefault?.(); ev?.stopPropagation?.(); fn(el); });
 function mkBtn(doc, cls, label, attrs, onClick) {
  const b = markNoTranslate(makeEl(doc, 'button', cls, attrs, label));
  b.type = 'button';
  if (onClick) onClk(b, onClick);
  return b;
 }
 function build(doc, spec, slots) {
  const [tag, cls, attrs, key, kids, slot] = spec;
  const el = makeEl(doc, tag, cls, attrs, null, (kids || []).map((n) => (Array.isArray(n) ? build(doc, n, slots) : n)));
  if (key) sa(el, 'data-ag-pcg-k', key);
  if (slot) slots[slot] = el;
  return el;
 }
 const wire = (root, onAct) => {
  for (const b of qa(root, 'button[data-ag-pcg-act]')) { b.type = 'button'; onClk(b, () => onAct(ga(b, 'data-ag-pcg-act'))); }
 };
 const relabel = (root, idx) => {
  for (const el of qa(root, '[data-ag-pcg-k]')) setTxt(el, tCopy(ga(el, 'data-ag-pcg-k'), idx));
  for (const el of qa(root, '[data-ag-pcg-ph]')) el.placeholder = tCopy(ga(el, 'data-ag-pcg-ph'), idx);
 };
 const actBtn = (act, key, cls = 'ag-pcg-btn') => ['button', cls, { 'data-ag-pcg-act': act, 'data-ag-pcg-k': key }];
 const STYLE_ID = 'ag-prism-context-guard-cd-css';
 const overlayParent = (doc) => doc?.getElementById?.('ag-prism-overlay-portal') || doc?.body || doc?.documentElement || null;
 function mountStyle(doc, parent, cur, id, css) {
  if (!css) return null;
  const live = (cur && cur.isConnected !== false ? cur : null) || (id ? doc.getElementById?.(id) : null) || null;
  if (live) return live;
  const st = markNoTranslate(makeEl(doc, 'style', null, id ? { id } : null, css));
  (doc.head || parent).appendChild(st);
  return st;
 }
 const MODE_KEY = { notify: 'modeNotify', confirm: 'modeConfirm', auto: 'modeAuto' };
 function mkSegRow(doc, capKey, attr, vals) {
  const seg = makeEl(doc, 'div', 'ag-pcg-seg');
  for (const val of vals) seg.appendChild(mkBtn(doc, 'ag-pcg-btn', '', { [attr]: val, 'data-ag-pcg-act': `${attr.slice(12)}:${val}` }));
  return makeEl(doc, 'div', 'ag-pcg-row', null, null, [makeEl(doc, 'span', 'ag-pcg-cap', { 'data-ag-pcg-k': capKey }), seg]);
 }
 const segPair = (doc) => [mkSegRow(doc, 'prefsTip', 'data-ag-pcg-mode', MODES), mkSegRow(doc, 'thLabel', 'data-ag-pcg-th', THRESHOLDS)];
 function syncSeg(root, idx, cfg) {
  for (const b of qa(root, '[data-ag-pcg-mode],[data-ag-pcg-th]')) {
   const m = ga(b, 'data-ag-pcg-mode'), v = m || ga(b, 'data-ag-pcg-th');
   setTxt(b, m ? tCopy(MODE_KEY[m], idx) : v === 'off' ? tCopy('off', idx) : `${v}%`);
   sa(b, 'aria-pressed', String((m ? cfg.mode || 'auto' : cfg.threshold) === v));
  }
 }

 const HIDDEN_CLASS_RE = /(?:^|\s)(?:hidden|invisible)(?:\s|$)/;
 const inSidePanel = (n) => Boolean(n?.closest?.(S.SIDE_PANEL));
 function isNodeVisible(el) {
  if (!el || el.hidden === true || el.isConnected === false) return false;
  if (ga(el, 'aria-hidden') === 'true' || ga(el, 'hidden') !== null) return false;
  if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) return false;
  if (el.classList?.contains?.('hidden') || el.classList?.contains?.('invisible') || (!el.classList && HIDDEN_CLASS_RE.test(String(el.className || '')))) return false;
  if (el.closest?.('[hidden],[inert],[aria-hidden="true"],.hidden,.invisible') || el.closest?.(S.COLLAPSED)) return false;
  if (typeof el.checkVisibility === 'function' && !safe(() => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }))) return false;
  if (typeof el.getBoundingClientRect === 'function') {
   const r = safe(() => el.getBoundingClientRect());
   if (r && (r.width <= 0 || r.height <= 0)) return false;
  }
  return true;
 }
 const isClickable = (b) => Boolean(b && !inSidePanel(b) && !b.disabled && !b.hasAttribute?.('disabled') && ga(b, 'aria-disabled') !== 'true' && typeof b.click === 'function');

 function findConvView(doc) {
  const b = S.CONV;
  return q(doc, `${b}[data-active="true"],${b}[data-focused="true"]`) || q(doc, b);
 }
 function getPulseHost(doc, scope) {
  const cv = scope || findConvView(doc);
  return (cv && q(cv, S.PULSE_BAR)) || doc?.getElementById?.('ag-prism-pulse-bar') || q(doc, S.PULSE_BAR);
 }
 const countConvBubbles = (docOrCv) => {
  const scope = docOrCv?.matches?.(S.CONV) ? docOrCv : (findConvView(docOrCv) || docOrCv);
  return qa(scope, S.BUBBLE).filter((n) => !inSidePanel(n)).length;
 };
 const noticeCount = (scope, doc) => {
  const root = scope || findConvView(doc);
  return root ? qa(root, '[data-testid="cleared-step-notice"]').filter((n) => !inSidePanel(n)).length : 0;
 };
 function isStreaming(doc) {
  if (ga(doc?.documentElement, 'data-ag-cs-stream-active') === '1') return true;
  const cv = findConvView(doc);
  const list = cv ? (cv.matches?.(S.STREAM) ? [cv, ...qa(cv, S.STREAM)] : qa(cv, S.STREAM)) : qa(doc, S.STREAM);
  return list.some((el) => el && !el.disabled && !el.hasAttribute?.('disabled') && ga(el, 'aria-disabled') !== 'true' && !inSidePanel(el) && !el.closest?.(S.DIALOG_SKIP) && isNodeVisible(el));
 }

 function hasPendingApproval(doc, snap, extraFn) {
  if (snap?.pendingApproval === true || (typeof extraFn === 'function' && extraFn())) return true;
  const cv = findConvView(doc), scopes = cv ? [cv] : [];
  if (doc && doc !== cv) scopes.push(doc);
  return scopes.some((scope) =>
   qa(scope, S.APPROVAL_CONTAINER).some((el) => el && !inSidePanel(el) && isNodeVisible(el) && !el.closest?.('[data-testid="ask-question-entry-readonly"],' + S.DIFF_SKIP) && (ga(el, 'data-testid') !== 'ask-question-option' || ga(el, 'aria-disabled') !== 'true')) ||
   qa(scope, S.APPROVAL_BTN).some((b) => b && !inSidePanel(b) && isNodeVisible(b) && !b.disabled && ga(b, 'aria-disabled') !== 'true' && !b.closest?.(S.DIFF_SKIP + ',[data-testid="agent-input-box"]')));
 }

 function findComposer(doc) {
  const ok = (el) => el && !inSidePanel(el) && isNodeVisible(el);
  for (const box of qa(doc, S.COMPOSER)) {
   if (ok(box)) { const ed = qa(box, S.EDITOR).find(ok); if (ed) return ed; }
  }
  return qa(findConvView(doc) || doc, S.EDITOR).find((el) => ok(el) && el.closest?.(S.COMPOSER + ',[data-testid="composer-editor"]')) || null;
 }

 const detectHostCompacting = (doc, scope) => qa(scope || findConvView(doc) || doc, '[data-testid*="compact"],[data-compacting="true"]').some((el) => !inSidePanel(el) && isNodeVisible(el) && /compact/i.test(String(el.textContent || '')));

 const sampleContextSnapshotHelper = (o) => A.sampleContextSnapshotHelper({ findFiberCid, ...o });
 function scanFiber(el, maxHops, pick) {
  return safe(() => {
   for (const k in el || {}) if (k.startsWith('__react')) for (let f = el[k], h = 0; f && h < maxHops; f = f.return, h++) {
    const v = pick(f);
    if (v) return v;
   }
  }) || '';
 }
 function findFiberCid(startEl) {
  for (let n = startEl, d = 0; n && d < 4; n = n.parentElement, d++) {
   const hit = scanFiber(n, 24, (f) => { const p = f.memoizedProps, v = p?.cascadeId || p?.conversationId || p?.activeConversationId; return typeof v === 'string' && GUID_RE.test(v.trim()) ? v.trim().toLowerCase() : ''; });
   if (hit) return hit;
  }
  return '';
 }

 function cidState(cvOrFn, win) {
  return safe(() => {
   const cv = typeof cvOrFn === 'function' ? cvOrFn() : cvOrFn;
   const paneCid = A.extractPaneCid ? A.extractPaneCid(cv, findFiberCid) : '';
   const urlCid = A.extractUrlCid ? A.extractUrlCid(win) : '';
   const cidMismatch = Boolean(urlCid && paneCid && urlCid !== paneCid);
   return { cid: cidMismatch ? '' : (paneCid || urlCid || 'default-session'), paneCid, urlCid, cidMismatch };
  }) || { cid: 'default-session', paneCid: '', urlCid: '', cidMismatch: false };
 }
 const detectCascadeIdHelper = (cvOrFn, win) => { const st = cidState(cvOrFn, win); return st.cidMismatch ? '' : (st.cid || 'default-session'); };

 function hookHistoryNav(win, onRouteChange) {
  const hist = win?.history;
  if (!hist || (typeof hist.pushState !== 'function' && typeof hist.replaceState !== 'function')) return null;
  const sym = Symbol.for('agPrism.historyHook');
  let hook = win[sym];
  const isFn = (f) => typeof f === 'function';
  if (!hook || (hist.pushState !== hook.wrapPush && hist.replaceState !== hook.wrapReplace)) {
   const emit = () => { for (const fn of Array.from(hook.listeners)) safe(fn); };
   hook = { origPush: isFn(hist.pushState) ? hist.pushState : null, origReplace: isFn(hist.replaceState) ? hist.replaceState : null, wrapPush: null, wrapReplace: null, listeners: new Set() };
   const wrap = (orig) => function () { const r = orig.apply(this, arguments); emit(); return r; };
   try {
    if (hook.origPush) hist.pushState = hook.wrapPush = wrap(hook.origPush);
    if (hook.origReplace) hist.replaceState = hook.wrapReplace = wrap(hook.origReplace);
   } catch { return null; }
   win[sym] = hook;
  }
  hook.listeners.add(onRouteChange);
  return () => {
   hook.listeners.delete(onRouteChange);
   if (hook.listeners.size) return;
   safe(() => {
    if (hook.origPush && hist.pushState === hook.wrapPush) hist.pushState = hook.origPush;
    if (hook.origReplace && hist.replaceState === hook.wrapReplace) hist.replaceState = hook.origReplace;
   });
   if (win[sym] === hook) delete win[sym];
  };
 }

 const isEditableTarget = (t) => A.isEditableTarget(t);
 const isField = (ed) => { const t = String(ed?.tagName || '').toUpperCase(); return t === 'TEXTAREA' || t === 'INPUT'; };
 const stripZw = (s) => String(s || '').replace(/\u200b/g, '').trim();

 function readEditorText(ed) {
  if (!ed) return '';
  if (isField(ed)) return stripZw(ed.value);
  const clone = safe(() => { const c = ed.cloneNode(true); for (const g of qa(c, S.GHOST)) g.remove(); return c; });
  return stripZw(clone ? clone.textContent : ed.textContent);
 }
 function setEditorText(ed, text, win) {
  const e = mkEv(win?.Event || (typeof Event === 'function' ? Event : null), 'input', { bubbles: true });
  if (e) e.__agPcgOwn = true;
  if (isField(ed)) ed.value = text; else ed.textContent = text;
  if (e) ed.dispatchEvent?.(e);
 }
 const INS_CMD = 'CONTROLLED_TEXT_INSERTION_COMMAND';
 const findLexEditor = (ed, win) => ed?.__lexicalEditor || scanFiber(ed, 10, (f) => { const c = f.memoizedProps?.editor || f.stateNode?.editor; return c?.dispatchCommand && (c._commands || c.__commands) ? c : null; }) || win?.__agPrismLexicalEditor || null;
 function findLexCmds(lex) {
  const m = lex?._commands || lex?.__commands;
  if (!m) return {};
  const out = {};
  for (const k of (m.keys ? m.keys() : Array.isArray(m) ? m : Object.values(m))) {
   const t = k?.type;
   if (t === INS_CMD) out.ins = k;
   else if (t === 'SELECT_ALL_COMMAND') out.sel = k;
   else if (t === 'REMOVE_TEXT_COMMAND') out.rem = k;
  }
  if (!out.ins) out.mock = m.get ? m.get(INS_CMD) : m[INS_CMD];
  return out;
 }
 const lexRun = (lex, fn) => safe(() => (lex.update ? lex.update(fn, { discrete: true }) : fn()));
 function clearEditorText(ed, win) {
  if (!ed) return;
  const lex = findLexEditor(ed, win);
  if (lex?.dispatchCommand) {
   const c = findLexCmds(lex);
   if (c.sel && c.rem) { lexRun(lex, () => { lex.dispatchCommand(c.sel, undefined); lex.dispatchCommand(c.rem, undefined); }); if (!readEditorText(ed)) return; }
  }
  setEditorText(ed, '', win);
 }
 function writeComposerSafe({ doc, win, readDraft, findComposer }, text, { allowEmptyOnly = true } = {}) {
  if (allowEmptyOnly && readDraft().length > 0) return { ok: false, reason: 'draft-present' };
  const ed = findComposer();
  if (!ed) return { ok: false, reason: 'no-editor' };
  const want = String(text || ''), need = stripZw(want), ok = () => readEditorText(ed) === need;
  const fire = (n, type, init) => { const C = win?.[n], e = mkEv(typeof C === 'function' ? C : null, type, init); if (e) { e.__agPcgOwn = true; ed.dispatchEvent?.(e); } };
  const done = (method) => ({ ok: true, editor: ed, method, reason: '' });
  const lex = findLexEditor(ed, win);
  if (lex?.dispatchCommand) {
   const c = findLexCmds(lex);
   if (c.ins) {
    lexRun(lex, () => {
     if (readEditorText(ed)) { if (c.sel && c.rem) { lex.dispatchCommand(c.sel, undefined); lex.dispatchCommand(c.rem, undefined); } else setEditorText(ed, '', win); }
     if (want || !c.rem) lex.dispatchCommand(c.ins, want);
    });
   } else if (c.mock) {
    safe(() => { if (readEditorText(ed)) setEditorText(ed, '', win); lex.dispatchCommand(c.mock, { text: want }); if (!ok()) lex.dispatchCommand(c.mock, want); });
   }
   if (ok()) return done('lexical');
  }
  const dt = safe(() => { const d = new win.DataTransfer(); d.setData('text/plain', want); return d; });
  fire('ClipboardEvent', 'paste', { bubbles: true, cancelable: true, clipboardData: dt || undefined });
  if (!ok()) fire('InputEvent', 'beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: want });
  if (ok()) return done('paste');
  try { ed.focus?.({ preventScroll: true }); } catch { safe(() => ed.focus?.()); }
  const act = doc?.activeElement;
  if (!(act === undefined || act === ed || Boolean(ed.contains?.(act)))) return { ok: false, reason: 'focus-blocked', editor: ed, method: 'focus' };
  const sel = win?.getSelection?.() || doc?.getSelection?.();
  safe(() => {
   if (!sel?.removeAllRanges || !doc?.createRange) return;
   const range = doc.createRange();
   range.selectNodeContents(ed); range.collapse(false);
   sel.removeAllRanges(); sel.addRange(range);
  });
  if (!(typeof doc?.execCommand === 'function' && doc.execCommand('insertText', false, want))) setEditorText(ed, want, win);
  return ok() ? done('focus') : { ok: false, reason: 'focus-blocked', editor: ed, method: 'none' };
 }
 const writeComposer = (ctx, text, opts) => writeComposerSafe(ctx, text, opts).ok;

 function findSlashCompactTarget(doc) {
  for (const el of qa(doc, S.SLASH_OPT)) {
   if (!el || ga(el, 'aria-disabled') === 'true' || q(el, '[data-testid="menu-category-row"],[aria-disabled="true"]')) continue;
   const id = String(ga(el, 'id') || ''), tid = String(ga(el, 'data-testid') || '').toLowerCase();
   if (!(id.startsWith('typeahead-item-') || tid.includes('command-item') || el.closest?.('[role="listbox"],[data-testid*="slash"],[data-testid*="typeahead"]'))) continue;
   const lbl = q(el, '[data-testid="menu-option-label"]');
   if (lbl) {
    const lv = String(lbl.textContent || '').trim().toLowerCase();
    if (lv === 'compact' || lv === '/compact') return { opt: el, clickTarget: lbl };
    continue;
   }
   if (/(?:^|\s)\/compact(?:\s|$)|^compact(?:\s|$)/.test(String(el.textContent || ga(el, 'data-value') || '').trim().toLowerCase())) return { opt: el, clickTarget: el };
  }
  return null;
 }

 function clickSendBtn(ed, isClickableFn) {
  const box = ed?.closest?.(S.COMPOSER) || ed?.closest?.('form');
  if (!box) return false;
  for (const sel of S.SEND_BTN.split(',')) {
   const btn = qa(box, sel).find(isClickableFn || isClickable);
   if (btn) { btn.click(); return true; }
  }
  return false;
 }

 function pressEnterOnEditor(ed, win) {
  const KE = win?.KeyboardEvent || (typeof KeyboardEvent === 'function' ? KeyboardEvent : null);
  if (!ed?.dispatchEvent) return false;
  let sent = false;
  for (const type of ['keydown', 'keypress', 'keyup']) {
   const e = mkEv(KE, type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true });
   if (e) { ed.dispatchEvent(e); sent = true; }
  }
  return sent;
 }

 function submitCompactCommand({ doc, win, editor, pane = null, isValid, checkConfirm, schedule, pollMs, delayMs, confirmMs = 60, skipSlash = false, onDone }) {
  const confirmSend = (bn) => {
   const accepted = () => !readEditorText(editor) || isStreaming(doc) || detectHostCompacting(doc, pane) || noticeCount(pane, doc) > bn;
   if (accepted()) { onDone(''); return true; }
   let checks = 0;
   const pollConfirm = () => {
    const st = checkConfirm ? checkConfirm() : '';
    if (st === 'aborted') { onDone(st); return; }
    if (accepted()) { onDone(''); return; }
    if (st) { onDone(st); return; }
    if (++checks < 2) schedule(pollConfirm, confirmMs); else onDone('no-send-btn');
   };
   schedule(pollConfirm, confirmMs);
   return false;
  };
  const send = (enterOk) => {
   if (!isValid()) { onDone('aborted'); return 'aborted'; }
   const bn = noticeCount(pane, doc);
   if (!clickSendBtn(editor) && (!enterOk || !pressEnterOnEditor(editor, win))) { onDone('no-send-btn'); return 'no-send-btn'; }
   return confirmSend(bn) ? '' : 'pending';
  };
  if (skipSlash) {
   const r = send(false);
   return r === '' ? { ok: true, submitted: true } : r === 'pending' ? { ok: true, pendingConfirm: true } : { ok: false, reason: r };
  }
  const fin = () => { const r = send(true); return r === '' || r === 'pending'; };
  const pick = (t) => {
   if (!isValid()) { onDone('aborted'); return false; }
   safe(() => t.clickTarget.click());
   if (delayMs === 0) return fin();
   schedule(fin, delayMs);
   return true;
  };
  const imm = findSlashCompactTarget(doc);
  if (imm) return pick(imm) ? { ok: true, submitted: true } : { ok: false, reason: 'no-send-btn' };
  let tries = 0;
  const t0 = Date.now();
  const poll = () => {
   if (!isValid()) { onDone('aborted'); return; }
   const hit = findSlashCompactTarget(doc);
   if (hit) { pick(hit); return; }
   if (++tries < 8 && Date.now() - t0 < pollMs * 8) schedule(poll, pollMs); else onDone('slash-timeout');
  };
  schedule(poll, pollMs);
  return { ok: true, pendingSlashOption: true };
 }

 function copyTextToClipboard(doc, win, text) {
  try {
   const cb = win?.navigator?.clipboard;
   if (cb?.writeText) { const p = cb.writeText(text); return p?.then ? p.then(() => true, () => false) : Promise.resolve(true); }
   const ta = doc?.createElement?.('textarea');
   if (!ta) return Promise.resolve(false);
   ta.value = String(text || '');
   safe(() => { doc.body?.appendChild?.(ta); ta.select?.(); doc.execCommand?.('copy'); ta.remove?.(); });
   return Promise.resolve(true);
  } catch { return Promise.resolve(false); }
 }

 function readDraftState(ed, convView) {
  const scope = convView || ed?.closest?.(S.CONV) || null;
  const has = (sel) => qa(scope || ed, sel).some((el) => !inSidePanel(el) && isNodeVisible(el));
  return { text: readEditorText(ed), attachment: has(S.ATTACH), voice: has(S.VOICE), queued: has(S.QUEUED) };
 }

 function findNewConvTriggerHelper(doc, win) {
  return safe(() => {
   const pm = /[?&]project=([^&#]+)/.exec(String(win?.location?.search || '')), pid = pm ? decodeURIComponent(pm[1]) : '';
   const links = qa(doc, 'a[href]').filter(isClickable);
   const hit = (sel) => qa(doc, sel).find(isClickable);
   if (pid) {
    const ex = links.find((a) => { const h = String(ga(a, 'href') || ''); return h === `/?project=${pid}` || h.endsWith(`/?project=${pid}`); });
    if (ex) return ex;
   }
   return hit('[data-testid="new-conversation-button"]') || hit('[data-testid="app-icon-new-conversation-button"]') ||
    qa(doc, 'button[aria-label]').find((b) => isClickable(b) && /new\s+(?:conversation|chat)/i.test(String(ga(b, 'aria-label') || ''))) ||
    links.find((a) => String(ga(a, 'href') || '') === '/') || null;
  }) || null;
 }

 function measureAnchor(doc, findConvView) {
  const scope = findConvView?.() || doc;
  const card = q(scope, '.surface-composer-card') || q(scope, '[data-testid="agent-input-box"]');
  const r = card && typeof card.getBoundingClientRect === 'function' ? safe(() => card.getBoundingClientRect()) : null;
  if (!r || !(r.width > 0) || !(r.height > 0)) return null;
  let top = r.top;
  for (const el of qa(scope, S.QUEUED)) {
   if (!isNodeVisible(el)) continue;
   const er = safe(() => el.getBoundingClientRect());
   if (er && er.height > 0 && er.top < top && er.bottom > r.top - 200) top = Math.min(top, er.top);
  }
  return { left: r.left, top, width: r.width, bottom: r.bottom };
 }

 function applyAnchor(el, a, gapPx, exact) {
  if (!el?.style || !a) return false;
  const h = Math.round(el.offsetHeight || 0);
  const w = exact ? a.width : Math.min(A.MAX_WIDTH_PX || 640, Math.max(216, a.width));
  const x = exact ? a.left : Math.max(8, Math.round(a.left + (a.width - w) / 2)), y = Math.max(8, Math.round(a.top - gapPx - h));
  const key = `${x}|${y}|${w}`;
  if (el.__agPcgAnchor === key) return false;
  el.__agPcgAnchor = key;
  el.style.transform = `translate3d(${x}px,${y}px,0)`;
  el.style.width = `${w}px`;
  return true;
 }

 const CHIP_KEYS = [['goal', 'briefGoal'], ['decisions', 'secDec'], ['files', 'secFiles'], ['next', 'briefNext']];
 const OWNED = { 'data-ag-prism-cg-owned': '1', 'data-prism-ignore': '1' };
 const CARD_SPEC = (doc) => ['section', 'ag-pcg-sec', { 'data-testid': 'ag-prism-context-guard-sec' }, null, [
  ['div', 'ag-pcg-hd', null, null, [['span', 'ag-pcg-lbl', { 'data-ag-pcg-k': 'title' }], ['span', 'ag-pcg-st', { 'data-ag-pcg-status': '1' }, null, null, 'st']]],
  ...segPair(doc),
  ['div', 'ag-pcg-acts', null, null, [['button', 'ag-pcg-btn ag-pcg-p', { 'data-ag-pcg-act': 'compact-now', 'data-ag-pcg-k': 'compactNowBtn' }], actBtn('clear', 'clearBtn', 'ag-pcg-clr')]],
 ]];
 const PILL_SPEC = (doc) => ['div', 'ag-pcg-pill', { ...OWNED, role: 'status', 'aria-live': 'polite' }, null, [
  ['div', 'ag-pcg-pill-row', null, null, [
   ['span', 'ag-pcg-dot'], ['span', 'ag-pcg-pill-msg', null, null, null, 'msg'],
   ['span', 'ag-pcg-tag', null, null, null, 'tag'], ['span', 'ag-pcg-pct', null, null, null, 'pct'],
   ['span', 'ag-pcg-pill-acts', null, null, null, 'acts'],
  ], 'row'],
  ['div', 'ag-pcg-bar', null, null, [['i', null, null, null, null, 'fill']]],
  ['div', 'ag-pcg-pill-why', null, null, [['div', 'ag-pcg-why-r', null, null, null, 'whyR'], ['div', 'ag-pcg-why-r', null, 'errSafeHint']]],
  ['div', 'ag-pcg-pill-opts', null, null, segPair(doc)],
 ]];
 const DRAWER_SPEC = () => ['div', 'ag-pcg-drw', { ...OWNED, 'data-testid': 'ag-prism-cg-brief-drawer', role: 'dialog', 'aria-modal': 'false' }, null, [
  ['div', 'ag-pcg-drw-hd', null, null, [['span', 'ag-pcg-drw-ttl', null, 'drawerTitle']]],
  ['div', 'ag-pcg-drw-chips', null, null, CHIP_KEYS.map(([k, key]) => ['button', 'ag-pcg-chip', { 'data-ag-pcg-act': `chip:${k}`, 'data-ag-pcg-k': key, 'aria-pressed': 'true' }])],
  ['input', 'ag-pcg-drw-in', { 'data-testid': 'ag-prism-cg-brief-focus', type: 'text', 'data-ag-pcg-ph': 'focusPh' }, null, null, 'in'],
  ['textarea', 'ag-pcg-drw-ta', { 'data-testid': 'ag-prism-cg-brief-text' }, null, null, 'ta'],
  ['div', 'ag-pcg-drw-ft', null, null, [
   ['span', 'ag-pcg-drw-cnt', null, null, null, 'cnt'],
   ['span', 'ag-pcg-drw-btns', null, null, [actBtn('drawer-cancel', 'cancelBtn'), actBtn('drawer-copy', 'copyBtn'), ['button', 'ag-pcg-btn ag-pcg-p', { 'data-ag-pcg-act': 'drawer-go', 'data-ag-pcg-k': 'applyBtn' }]]],
  ]],
 ]];

 function mountSurface(doc, parent, cur, id, css, spec, onAct, extra) {
  const style = mountStyle(doc, parent, cur.style, id, css);
  if (!cur.el || cur.el.parentNode !== parent) {
   cur.el?.remove?.();
   cur.slots = {};
   cur.el = markNoTranslate(build(doc, spec, cur.slots));
   parent.appendChild(cur.el);
   wire(cur.el, onAct);
   if (extra) extra(cur.el, cur.slots);
  }
  return { el: cur.el, slots: cur.slots || {}, style };
 }

 function renderCardSection(ctx) {
  const { doc, win, cfg, state, isDestroyed, getPulseHost, detachCardSection, onAct, getStatus } = ctx;
  if (isDestroyed() || !cfg.enabled || !doc) { detachCardSection(); return false; }
  const sr = getPulseHost()?.shadowRoot || null, card = sr?.getElementById?.('context-card') || q(sr, '#context-card');
  if (!sr || !card) return false;
  const idx = resolveLocaleIdx(cfg.lang, doc, win);
  const cur = { el: state.cardSectionEl, slots: state.cardSlots, style: state.cardStyleEl };
  if (state.activeCardRoot !== sr || !cur.style || cur.style.isConnected === false) {
   detachCardSection(); state.activeCardRoot = sr;
   cur.style = state.cardStyleEl = markNoTranslate(makeEl(doc, 'style', null, null, A.CARD_CSS));
   sr.appendChild(cur.style);
  }
  const { slots } = mountSurface(doc, card, cur, null, '', CARD_SPEC(doc), onAct);
  const root = state.cardSectionEl = cur.el;
  state.cardSlots = cur.slots;
  const note = sr.getElementById?.('context-note') || q(sr, '#context-note');
  if (note && note.parentNode === card && root.parentNode !== card) card.insertBefore(root, note);
  relabel(root, idx);
  const status = typeof getStatus === 'function' ? getStatus() : null;
  if (status) {
   setTxt(slots.st, tCopy(status.labelKey || STATE_KEY[status.state] || 'off', idx));
   sa(slots.st, 'data-tone', status.tone || '');
   sa(slots.st, 'data-state', status.state || '');
  }
  syncSeg(root, idx, cfg);
  const lblEl = q(root, '.ag-pcg-lbl');
  if (lblEl) lblEl.title = tCopy('titleTip', idx);
  return true;
 }

 const STATE_KEY = { queued: 'queuedMsg', countdown: 'queuedMsg', compacting: 'compactingMsg', result: 'doneMsg', fallback: 'fallbackMsg', confirm: 'modeConfirm', snoozed: 'snoozeBtn', off: 'off', idle: 'off' };
 const PILL_ACTS = {
  queued: [['handover', 'handoverBtn'], ['snooze-countdown', 'laterBtn'], ['cancel-countdown', 'cancelBtn']],
  countdown: [['cancel-countdown', 'cancelBtn'], ['snooze-countdown', 'snoozeBtn'], ['compact-now', 'compactNowBtn', 1]],
  fallback: [['retry', 'retryBtn', 1], ['copy-cmd', 'copyBtn'], ['handover', 'handoverBtn'], ['why', 'whyBtn']],
  confirm: [['compact-now', 'compactNowBtn', 1], ['handover', 'handoverBtn'], ['dismiss', 'cancelBtn']],
 };
 const WHY_KEYS = { 'focus-blocked': 'errFocus', 'slash-timeout': 'errSlash', 'no-send-btn': 'errSend', 'verify-timeout': 'errVerify' };

 // 统一胶囊渲染器：6 态 + 倒计时 + 齿轮内联微切换，全部走同一套 DOM / CSS
 function renderPill(ctx) {
  const { doc, win, cfg, ui, pill, cdState, nowFn, calm, whyOpen, optsOpen, onAct, onAnchor, pct } = ctx;
  const st = cdState ? 'countdown' : pill?.state;
  if (!st || !doc || !cfg.enabled) {
   if (ui.pillEl) { safe(() => ui.pillEl.remove()); ui.pillEl = null; }
   return;
  }
  const parent = overlayParent(doc);
  if (!parent) return;
  const idx = resolveLocaleIdx(cfg.lang, doc, win);
  if (!ui.pillEl || ui.pillEl.parentNode !== parent) ui.pillSlots = null;
  const cur = { el: ui.pillEl, slots: ui.pillSlots, style: ui.pillStyleEl };
  const { slots, style } = mountSurface(doc, parent, cur, STYLE_ID, A.BANNER_CSS, PILL_SPEC(doc), onAct, (el, sl) => {
   sl.row.addEventListener('mouseenter', () => onAct('hover-in'));
   sl.row.addEventListener('mouseleave', () => onAct('hover-out'));
  });
  const box = ui.pillEl = cur.el;
  ui.pillSlots = cur.slots;
  ui.pillStyleEl = style;
  sa(box, 'data-testid', st === 'countdown' ? 'ag-prism-context-guard-countdown' : 'ag-prism-context-guard-pill');
  sa(box, 'data-state', st);
  sa(box, 'data-why', st === 'fallback' && whyOpen ? '1' : '0');
  sa(box, 'data-opts', optsOpen ? '1' : '0');
  sa(box, 'data-fade', pill?.fading ? '1' : '0');
  const head = Number.isFinite(pct) ? `${tCopy('countdownPrefix', idx)} ${pct}% · ` : '';
  const resultText = () => `${tCopy('doneMsg', idx)} · ${pill.beforePct}% → ${Math.round(pill.shownPct ?? pill.afterPct)}%`;
  const leftMs = st === 'countdown' ? Math.max(0, cdState.dueAtMs - nowFn()) : 0;
  if (st === 'result') setTxt(slots.msg, resultText());
  else if (st === 'countdown') setTxt(slots.msg, `${head}${Math.ceil(leftMs / 1000)}${tCopy('countdownSuffix', idx)}`);
  else setTxt(slots.msg, head + tCopy(STATE_KEY[st] || 'off', idx));
  slots.fill.style.width = st === 'countdown' ? `${Math.min(100, (leftMs / Math.max(1, cdState.totalMs || 8000)) * 100)}%` : '0';
  setTxt(slots.pct, st === 'compacting' && Number.isFinite(pct) ? `${pct}%` : '');
  setTxt(slots.tag, st === 'result' ? `${tCopy('freedTag', idx)} ${Math.max(0, pill.beforePct - pill.afterPct)}%` : '');
  if (st === 'result' && calm && pill.shownPct !== pill.afterPct && win?.requestAnimationFrame && !ui.numRaf) {
   const t0 = nowFn(), from = pill.beforePct, to = pill.afterPct;
   const step = () => {
    if (pill.state !== 'result' || !ui.pillEl) { ui.numRaf = 0; return; }
    const k = Math.min(1, (nowFn() - t0) / (A.NUMFLOW_MS || 280));
    pill.shownPct = from + (to - from) * (1 - Math.pow(1 - k, 3));
    setTxt(slots.msg, resultText());
    ui.numRaf = k < 1 ? win.requestAnimationFrame(step) : 0;
   };
   ui.numRaf = win.requestAnimationFrame(step);
  }
  const want = PILL_ACTS[st] || [], key = want.map((w) => w[0]).join(',');
  if (slots.acts.__agKey !== key) {
   slots.acts.__agKey = key;
   clearKids(slots.acts);
   for (const [act, labelKey, pri] of want) slots.acts.appendChild(mkBtn(doc, pri ? 'ag-pcg-btn ag-pcg-p' : 'ag-pcg-btn', '', { 'data-ag-pcg-act': act, 'data-ag-pcg-k': labelKey }, () => onAct(act)));
   slots.acts.appendChild(mkBtn(doc, 'ag-pcg-btn', '⚙', { 'data-ag-pcg-act': 'gear', 'aria-label': tCopy('prefsTip', idx), title: tCopy('prefsTip', idx) }, () => onAct('gear')));
  }
  relabel(box, idx);
  setTxt(slots.whyR, tCopy(WHY_KEYS[pill?.reason] || 'errSend', idx));
  syncSeg(box, idx, cfg);
  if (onAnchor) onAnchor();
 }

 function renderBriefDrawer(ctx) {
  const { doc, win, cfg, ui, st, buildText, onClose, onApply, onAnchor } = ctx;
  const parent = overlayParent(doc);
  if (!parent || !doc) return false;
  const idx = resolveLocaleIdx(cfg.lang, doc, win), maxLen = A.MAX_BRIEF || 2200;
  if (!ui.drawerEl || ui.drawerEl.parentNode !== parent) ui.drawerSlots = null;
  const cur = { el: ui.drawerEl, slots: ui.drawerSlots, style: null };
  const count = () => { if (ui.drawerCntEl && ui.drawerTaEl) ui.drawerCntEl.textContent = `${ui.drawerTaEl.value.length}/${maxLen}`; };
  ui._drawerRefresh = () => { if (st.edited || !ui.drawerTaEl) return; ui.drawerTaEl.value = buildText(st.sections, st.focus); count(); };
  ui.pillStyleEl = mountStyle(doc, parent, ui.pillStyleEl, STYLE_ID, A.BANNER_CSS);
  const { slots } = mountSurface(doc, parent, cur, null, '', DRAWER_SPEC(doc), (act) => {
   if (act === 'drawer-cancel') { onClose(); return; }
   if (act === 'drawer-copy') {
    const clean = redactText(slots.ta.value, true);
    slots.ta.value = clean; count();
    void copyTextToClipboard(doc, win, clean);
    return;
   }
   if (act === 'drawer-go') { onApply(redactText(slots.ta.value, true)); return; }
   const key = act.slice(5);
   st.sections[key] = st.sections[key] === false;
   sa(q(cur.el, `[data-ag-pcg-act="chip:${key}"]`), 'aria-pressed', String(st.sections[key]));
   ui._drawerRefresh?.();
  }, (_el, sl) => {
   sl.in.addEventListener('input', () => { st.focus = sl.in.value; st.edited = false; ui._drawerRefresh?.(); });
   sl.ta.addEventListener('input', () => { st.edited = true; count(); });
  });
  relabel(cur.el, idx);
  slots.in.value = st.focus;
  Object.assign(ui, { drawerEl: cur.el, drawerSlots: cur.slots, drawerTaEl: slots.ta, drawerInEl: slots.in, drawerCntEl: slots.cnt });
  ui._drawerRefresh();
  if (onAnchor) onAnchor();
  safe(() => slots.ta.focus?.({ preventScroll: true }));
  return true;
 }

 const cleanupCg = (doc, ui) => {
  safe(() => ui?.pillStyleEl?.remove?.());
  if (ui) ui.pillStyleEl = null;
  safe(() => doc?.getElementById?.(STYLE_ID)?.remove?.());
  safe(() => { for (const n of qa(doc, '[data-ag-prism-cg-owned="1"]')) n.remove?.(); });
 };

 function mountBus(doc, win, bus, hooks) {
  if (!bus || typeof bus.subscribe !== 'function') return null;
  return bus.subscribe('context-guard', (recs) => {
   if (hooks.isSleep()) return;
   if (Array.isArray(recs) && recs.some((m) => m?.type === 'attributes' && m?.attributeName === 'data-cascade-id')) { hooks.onRoute(); return; }
   hooks.onRender();
   hooks.onGuard();
  }, {
   doc, win, priority: 'low', throttleMs: 120, ignoreEditor: true,
   observeOptions: { childList: true, subtree: true, attributes: true, attributeFilter: ['data-cascade-id'] },
   filter: (m) => {
    if (hooks.isSleep()) return false;
    if (m?.type === 'attributes') return m.attributeName === 'data-cascade-id';
    if (m?.type !== 'childList') return false;
    const hasCd = hooks.hasCd();
    if (!hasCd && hooks.hasCard()) return false;
    const tg = m.target;
    if (tg && (tg.hasAttribute?.('data-ag-prism-cg-owned') || tg.closest?.('[data-ag-prism-cg-owned="1"]'))) return false;
    return hasCd || !tg || !(typeof bus.isEditorChildListTarget === 'function' ? bus.isEditorChildListTarget(tg) : isEditableTarget(tg));
   },
  });
 }

 function consumeBrief(storage, key, nowFn, expectedTxId, doc, win, composing, hasApprFn, writeFn) {
  if (!storage) return false;
  return Boolean(safe(() => {
   const p = JSON.parse(storage.getItem(key) || 'null');
   if (!p || (expectedTxId && p.txId !== expectedTxId)) return false;
   if (!p.prompt || nowFn() - Number(p.at || 0) > 30000) { storage.removeItem(key); return false; }
   const cv = findConvView(doc), st = cidState(cv, win), bubbles = countConvBubbles(cv || doc);
   const curCid = st.cidMismatch ? (st.paneCid && st.paneCid !== p.fromCid && !bubbles ? st.paneCid : '') : (st.cid || 'default-session');
   if (!curCid || (p.fromCid && p.fromCid !== 'default-session' && curCid === p.fromCid)) return false;
   if (bubbles > 0) { if (curCid !== 'default-session' && curCid !== p.fromCid) storage.removeItem(key); return false; }
   const ed = findComposer(doc);
   if (!ed || (cv?.contains && !cv.contains(ed))) return false;
   const ds = readDraftState(ed, cv);
   if (ds.text || ds.attachment || ds.voice || ds.queued || composing || hasApprFn() || isStreaming(doc)) return false;
   if (!writeFn(p.prompt, { allowEmptyOnly: true }).ok) return false;
   storage.removeItem(key);
   return true;
  }));
 }

 function startCleanRestart(storage, key, doc, win, nowFn, txId, opts, mode, focus, promptOverride, onSchedule) {
  const st = cidState(findConvView(doc), win), hadBubbles = countConvBubbles(doc) > 0;
  const fromCid = st.cid || st.paneCid || st.urlCid || 'default-session';
  const prompt = promptOverride !== null ? redactText(String(promptOverride), true) : (mode === 'blank' ? '' : buildCleanBriefHelper({ lang: opts.lang, doc, win, findConvView: () => findConvView(doc) }, focus));
  if (typeof opts.onNav === 'function') opts.onNav({ fromCid, hadBubbles, mode, prompt });
  else {
   const trg = findNewConvTriggerHelper(doc, win);
   if (trg?.click) trg.click();
   else return { ok: false, reason: 'no-new-conv-link', prompt };
  }
  if (prompt && storage) {
   safe(() => storage.setItem(key, JSON.stringify({ txId, fromCid, hadBubbles, expectBlank: true, prompt, at: nowFn() })));
   onSchedule(txId);
  }
  return { ok: true, mode, prompt };
 }

 const api = Object.freeze({
  CARD_CSS: A.CARD_CSS, BANNER_CSS: A.BANNER_CSS, THRESHOLDS, MODES, SCROLL_NAV_KEYS, STATE_KEY,
  inSidePanel, readPanePulseBarPct: A.readPanePulseBarPct, buildCleanBriefHelper, resolveLocaleIdx, tCopy, markNoTranslate,
  redactText, parseClearCommand: A.parseClearCommand, clipAtBoundary: A.clipAtBoundary, findProtoDesc: A.findProtoDesc, isEditableTarget, engageScrollShield: A.engageScrollShield,
  renderCardSection, findFiberCid, cidState, detectCascadeIdHelper, hookHistoryNav,
  writeComposer, writeComposerSafe, readEditorText, clickSendBtn, readDraftState,
  extractStructuredBrief: A.extractStructuredBrief, measureAnchor, applyAnchor, mkBtn, setTxt, makeEl,
  findConvView, getPulseHost, countConvBubbles, noticeCount, isStreaming, hasPendingApproval,
  findComposer, clearEditorText, detectHostCompacting, sampleContextSnapshotHelper, submitCompactCommand,
  copyTextToClipboard, renderPill, renderBriefDrawer, cleanupCg, mountBus, consumeBrief, startCleanRestart,
 });
 G.__agPrismContextGuardShield = api;
 if (typeof window !== 'undefined' && window && window !== G) window.__agPrismContextGuardShield = api;
 if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
