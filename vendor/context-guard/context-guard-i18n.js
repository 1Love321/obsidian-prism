// Obsidian Prism — Ch24 Context Guard 第 1 层：9 语种词典 + 静态视觉样式 + 静态选择器 + 纯文本/结构化交接算法
// 0 外部依赖；非 CJK 索引 [2,4,5,6,7,8] 严格 0 汉字；CSS 100% ASCII 且 0 :has()；0 innerHTML
// 词典 / 选择器 / CSS 合并为单一静态资产表（行 = 一条记录，制表符分字段），既便于人读，也让通道编译器整块压缩
// @@SEL 段用 `~` 代替高频前缀 [data-testid="（shield 读取时展开），单此一项即省 ~570 B 载荷
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismContextGuardI18n = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismContextGuardI18n = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  const LOCALE_MAP = Object.freeze({
    'zh-cn': 0, 'zh-sg': 0, zh: 0, 'zh-tw': 1, 'zh-hk': 1, 'zh-mo': 1, 'zh-hant': 1,
    en: 2, ja: 3, ko: 4, es: 5, fr: 6, de: 7, tr: 8,
  });

  // ── 静态资产表 ──
  // @@COPY 记录 = 键 + 9 语种（zh-CN, zh-TW, en, ja, ko, es, fr, de, tr）
  // @@SEL  记录 = 选择器名 + 宿主 DOM 契约（`~` = [data-testid="）
  // @@BASE / @@CARD / @@BANNER = 预压缩 CSS 规则（0 :has()，100% ASCII）
  const ASSET_TABLE = [
    '@@COPY',
    'title\t自动压缩\t自動壓縮\tAuto-Compact\t自動圧縮\t자동 압축\tAutocompactar\tAuto-compaction\tAuto-Kompakt\tOto Sikistir',
    'titleTip\t到阈值先倒计时\t到閾值先倒數\tCountdown before /compact\t閾値で中断可\t중단 가능한 카운트다운\tCuenta regresiva\tRebours\tCountdown\tGeri sayim',
    'off\t关闭\t關閉\tOff\tオフ\t끄기\tApagado\tDesactive\tAus\tKapali',
    'clearBtn\t轻量重开\t輕量重開\tClean Restart\t軽量リスタート\t가볍게 재시작\tReinicio limpio\tReprise legere\tNeustart\tTemiz Baslat',
    'clearTip\t脱敏要点开 0% 新会话\t脫敏要點開 0% 新會話\tFresh 0% chat, redacted brief\t要約引継ぎ 0% 新規会話\t요약 인계 0% 새 대화\tChat 0% con resumen\tChat 0% avec resume\t0%-Chat mit Kurzfassung\tOzetle %0 yeni sohbet',
    'briefHead\t【轻量重开】\t【輕量重開】\t[Clean Restart]\t【軽量再開】\t[재시작 요약]\t[Reinicio]\t[Reprise]\t[Neustart]\t[Temiz Ozet]',
    'briefGoal\t目标\t目標\tGoal\t目標\t목표\tObjetivo\tObjectif\tZiel\tHedef',
    'briefLatest\t进展\t進展\tLatest\t最新\t최근\tUltimo\tDernier\tStand\tSon',
    'briefNext\t下一步\t下一步\tNext\t次のステップ\t다음 단계\tSiguiente\tSuite\tNachster Schritt\tSonraki',
    'briefTail\t请直接继续。\t請直接繼續。\tContinue directly.\tそのまま続行。\t바로 이어서 진행.\tContinua.\tContinuez.\tBitte fortfahren.\tDevam edin.',
    'countdownPrefix\t上下文\t上下文\tContext\tコンテキスト\t컨텍스트\tContexto\tContexte\tKontext\tBaglam',
    'countdownSuffix\ts 后自动压缩\ts 後自動壓縮\ts to auto-compact\t秒後に自動圧縮\t초 후 자동 압축\ts para autocompactar\ts avant auto-compaction\ts bis Auto-Kompakt\tsn sonra oto sikistirma',
    'cancelBtn\t取消\t取消\tCancel\tキャンセル\t취소\tCancelar\tAnnuler\tAbbrechen\tIptal',
    'snoozeBtn\t延迟 2 分钟\t延遲 2 分鐘\tSnooze 2m\t2分延期\t2분 연기\tPosponer 2m\tReporter 2m\t2m schieben\t2dk ertele',
    'compactNowBtn\t立即压缩\t立即壓縮\tCompact now\t今すぐ圧縮\t지금 압축\tCompactar ya\tCompacter\tJetzt kompakt\tSimdi sikistir',
    'modeNotify\t仅提醒\t僅提醒\tNotify\t通知のみ\t알림만\tAvisar\tNotifier\tHinweis\tBildir',
    'modeConfirm\t确认\t確認\tConfirm\t確認\t확인\tConfirmar\tConfirmer\tBestatigen\tOnayla',
    'modeAuto\t自动排队\t自動排隊\tAuto\t自動待機\t자동 대기\tAuto\tAuto\tAuto\tOto',
    'prefsTip\t策略\t策略\tMode\t方式\t방식\tModo\tMode\tModus\tMod',
    'thLabel\t阈值\t閾值\tThreshold\t閾値\t임계값\tUmbral\tSeuil\tSchwelle\tEsik',
    'laterBtn\t稍后\t稍後\tLater\t後で\t나중에\tLuego\tPlus tard\tSpater\tSonra',
    'queuedMsg\t已排队，等空闲\t已排隊，等閒置\tQueued until idle\t待機中\t대기 중\tEn cola\tEn file\tIn Warteschlange\tSirada',
    'compactingMsg\t原生 /compact 执行中…\t原生 /compact 執行中…\tRunning /compact…\t/compact 実行中…\t/compact 실행 중…\tEjecutando /compact…\t/compact en cours…\t/compact lauft…\t/compact calisiyor…',
    'doneMsg\t已压缩\t已壓縮\tCompacted\t圧縮済\t압축됨\tCompactado\tCompresse\tKomprimiert\tSikistirildi',
    'freedTag\t释放\t釋放\tfreed\t解放\t해제\tliberado\tlibere\tfreigegeben\tserbest',
    'fallbackMsg\t自动压缩未发出\t自動壓縮未發出\tAuto-compact not sent\t自動圧縮は未送信\t자동 압축 미전송\tNo enviado\tNon envoyee\tNicht gesendet\tGonderilmedi',
    'retryBtn\t重试\t重試\tRetry\t再試行\t재시도\tReintentar\tReessayer\tErneut\tYeniden',
    'copyBtn\t复制\t複製\tCopy\tコピー\t복사\tCopiar\tCopier\tKopieren\tKopyala',
    'copiedBtn\t已复制\t已複製\tCopied\tコピー済\t복사됨\tCopiado\tCopie\tKopiert\tKopyalandi',
    'whyBtn\t详情\t詳情\tDetails\t詳細\t상세\tDetalle\tDetail\tDetails\tDetay',
    'handoverBtn\t交接\t交接\tHandoff\t引き継ぎ\t인계\tRelevo\tRelais\tUbergabe\tDevret',
    'errFocus\t焦点受保护\t焦點受保護\tFocus protected\tフォーカス保護\t포커스 보호\tFoco protegido\tFocus protege\tFokus geschutzt\tOdak korumali',
    'errSlash\t命令菜单无响应\t命令選單無回應\tMenu timed out\tメニュー無応答\t메뉴 응답 없음\tMenu sin respuesta\tMenu sans reponse\tMenu ohne Reaktion\tMenu yanitsiz',
    'errSend\t发送入口不可用\t發送入口不可用\tSend unavailable\t送信入口が利用不可\t전송 사용 불가\tEnvio no disponible\tEnvoi indisponible\tSenden nicht verfugbar\tGonderim yok',
    'errVerify\t未见容量回落\t未見容量回落\tNo capacity drop\t容量の減少なし\t용량 감소 없음\tSin bajada\tAucune baisse\tKein Ruckgang\tDusus yok',
    'errSafeHint\t对话未改动，可复制或交接\t對話未改動，可複製或交接\tChat untouched; copy or hand off\t会話は未変更\t대화 미변경; 복사 또는 인계\tChat intacto; copia o releva\tChat intact; copiez ou relais\tChat unverandert; kopieren\tSohbet degismedi; kopyala',
    'drawerTitle\t交接提纲\t交接提綱\tHandoff brief\t引き継ぎ概要\t인계 개요\tEsquema de relevo\tPlan de relais\tUbergabe-Plan\tDevir plani',
    'secDec\t决定\t決定\tDecisions\t決定\t결정\tDecisiones\tDecisions\tEntscheidungen\tKararlar',
    'secFiles\t文件/报错\t檔案/報錯\tFiles & errors\tファイル/エラー\t파일/오류\tArchivos y errores\tFichiers et erreurs\tDateien und Fehler\tDosyalar ve hatalar',
    'focusPh\t补充保留重点…\t補充保留重點…\tExtra focus…\t補足する重点…\t보충할 초점…\tEnfoque extra…\tFocus en plus…\tZusatzfokus…\tEk odak…',
    'applyBtn\t新开并填入\t新開並填入\tNew chat & fill\t新規会話に挿入\t새 대화로 채우기\tChat nuevo y rellenar\tNouveau chat et remplir\tNeuer Chat und einfugen\tYeni sohbet ve doldur',
    '@@SEL',
    'CONV\t~conversation-view"]',
    'VIEWPORT\t~autoscroll-viewport"]',
    'SIDE_PANEL\t[data-side-panel-focus-scope="true"],~side-question-panel"],~subagent-tab-conversation"]',
    'DIFF_SKIP\t~changed-files-card"],.monaco-diff-editor',
    'APPROVAL_CONTAINER\t~ask-question-entry"],~ask-question-option"],~run-command-confirmation"],~command-approval-card"],~tool-approval-card"],~takeover-banner"],~takeover-dialog"],~user-takeover-prompt"],~permission-prompt"],~confirm-action-card"]',
    'APPROVAL_BTN\t~run-command-button"],~run-command-confirm-button"],~accept-command-button"],~approve-command-button"],~approve-tool-button"],~takeover-continue-button"]',
    'DIALOG_SKIP\t[role="dialog"],.agy-overlay,~overview-panel"]',
    'STREAM\t~input-cancel-button"],~stop-button"],~cancel-button"],[data-is-streaming="true"],[data-streaming="true"],[aria-busy="true"]',
    'PULSE_BAR\t#ag-prism-pulse-bar,[data-ag-prism-pulse-bar="true"],#ag-pulse-status-bar,[data-ag-pulse-bar="true"]',
    'GHOST\t[data-lexical-ghost-text],.lexical-ghost-text',
    'ATTACH\t~attached-context-pill"],~input-attachment"]',
    'VOICE\t~voice-live-pill"].bg-red-600',
    'QUEUED\t~queued-messages-card"]',
    'COLLAPSED\t.grid-rows-\\[0fr\\]',
    'USER_BUBBLE\t~user-message-bubble"]',
    'AGENT_BUBBLE\t~planner-response-text"],~agent-response"]',
    'COMPOSER\t~agent-input-box"],.surface-composer-card',
    'EDITOR\t[data-lexical-editor="true"],[contenteditable="true"],textarea',
    'SLASH_OPT\t[id^="typeahead-item-"][role="option"],[role="listbox"] [role="option"],~slash-command-menu"] [role="option"],[data-testid*="command-item"]',
    'SEND_BTN\t~input-send-button"],~send-button"],button[aria-label*="Send" i],button[type="submit"]',
    '@@BASE',
    '.ag-pcg-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;height:24px;padding:0 8px;border:1px solid transparent;border-radius:6px;background:none;color:var(--bc);font:500 11.5px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap}',
    '.ag-pcg-btn:hover{background:var(--bh);color:var(--bhc)}',
    '.ag-pcg-p{background:var(--pb);color:var(--pc)}',
    '.ag-pcg-row{display:flex;align-items:center;gap:6px;min-width:0}',
    '.ag-pcg-cap{flex:none;min-width:30px;font-size:11px}',
    '.ag-pcg-seg{flex:1 1 auto;min-width:0;display:flex;gap:2px;padding:2px;border-radius:7px;background:var(--ct,var(--fc));border:1px solid var(--d,var(--fd))}',
    '.ag-pcg-seg .ag-pcg-btn{flex:1 1 0;min-width:0;height:20px;padding:0 2px;border:0;border-radius:5px;font-size:10.5px;overflow:hidden;text-overflow:ellipsis}',
    '.ag-pcg-seg [aria-pressed=true]{background:var(--i);color:var(--it);box-shadow:var(--is)}',
    '@@CARD',
    '.ag-pcg-sec{--fd:color-mix(in srgb,var(--f,#eef1f7) 9%,transparent);--fc:color-mix(in srgb,var(--f,#eef1f7) 5%,transparent);--i:color-mix(in srgb,var(--pv-tint,#669df6) 22%,transparent);--it:var(--f,#eef1f7);--is:0 1px 2px rgba(15,23,42,.08);--bc:var(--mu,#94a0b6);--bh:var(--ct,var(--fc));--bhc:var(--f,#eef1f7);--pb:var(--i);--pc:var(--it);grid-column:1/-1;display:flex;flex-direction:column;gap:6px;margin:2px 0 0;padding:8px 0 1px;border-top:1px solid var(--d,var(--fd));font:500 11px/1.3 var(--ui,system-ui,sans-serif);color:var(--mu,#94a0b6);min-width:0;box-sizing:border-box}',
    ':host([data-pv-light="1"]) .ag-pcg-sec .ag-pcg-seg{--i:#fff;--it:#0f172a;--is:0 1px 2px rgba(15,23,42,.08)}',
    '.ag-pcg-hd{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}',
    '.ag-pcg-lbl{font-weight:600;font-size:11.5px;color:var(--f,#eef1f7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ag-pcg-st{flex:none;padding:1px 6px;border-radius:99px;background:var(--ct,var(--fc));font-size:9.5px;font-weight:600;white-space:nowrap}',
    '.ag-pcg-st[data-tone=ok]{color:var(--ok,#50a37b)}',
    '.ag-pcg-st[data-tone=warn]{color:var(--pv-w1,#e5a93c)}',
    '.ag-pcg-acts{display:flex;gap:6px}',
    '.ag-pcg-acts .ag-pcg-btn,.ag-pcg-clr{flex:1 1 0;min-width:0;height:26px}',
    '.ag-pcg-clr{box-sizing:border-box;border:1px solid var(--d,var(--fd));border-radius:6px;background:var(--ct,var(--fc));color:var(--f,#eef1f7);font:500 11.5px/1 system-ui,sans-serif;cursor:pointer}',
    '.ag-pcg-clr:hover{background:var(--bh)}',
    '@@BANNER',
    '.ag-pcg-pill,.ag-pcg-drw{--b:#141418f2;--d:rgba(218,228,255,.11);--ct:rgba(255,255,255,.05);--t:#f2f2f5;--m:#8a8a98;--a:#669df6;--am:#e5a93c;--ok:#50a37b;--pb:rgba(102,157,246,.16);--pc:#a6c8ff;--bc:#b0b5c3;--bh:rgba(255,255,255,.07);--bhc:#f2f2f5;--gb:rgba(80,163,123,.15);--gc:#7cd4a9;--i:var(--pb);--it:var(--pc);--is:none;box-sizing:border-box;position:fixed;left:0;top:0;z-index:2147481999;display:flex;flex-direction:column;width:min(640px,calc(100vw - 16px));border:1px solid var(--d);border-radius:10px;background:var(--b);color:var(--t);box-shadow:0 1px 2px rgba(0,0,0,.2),0 8px 22px -10px rgba(0,0,0,.3);font:500 12px/1.35 var(--font-sans,system-ui,sans-serif)}',
    ':is(html[data-ag-cs-theme=light],html[data-cg-theme=light],html.vscode-light) :is(.ag-pcg-pill,.ag-pcg-drw){--b:#fff;--d:rgba(15,23,42,.14);--ct:#f8fafc;--t:#0f172a;--m:#4b5b73;--a:#2563eb;--am:#d97706;--ok:#059669;--pb:rgba(37,99,235,.1);--pc:#1d4ed8;--bc:#475569;--bh:rgba(15,23,42,.06);--bhc:#0f172a;--gb:rgba(5,150,105,.1);--gc:#047857}',
    '.ag-pcg-pill-row{display:flex;align-items:center;gap:8px;min-height:35px;padding:0 6px 0 11px}',
    '.ag-pcg-dot{flex:none;width:6px;height:6px;border-radius:99px;background:var(--m)}',
    '[data-state=queued] .ag-pcg-dot,[data-state=fallback] .ag-pcg-dot,[data-state=snoozed] .ag-pcg-dot{background:var(--am)}',
    '[data-state=countdown] .ag-pcg-dot,[data-state=compacting] .ag-pcg-dot,[data-state=confirm] .ag-pcg-dot{background:var(--a)}',
    '[data-state=result] .ag-pcg-dot{background:var(--ok)}',
    '[data-state=compacting] .ag-pcg-dot{animation:ag-pcg-br 1.4s ease-in-out infinite}',
    '@keyframes ag-pcg-br{0%,100%{opacity:.35}50%{opacity:1}}',
    '.ag-pcg-pill-msg{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}',
    '.ag-pcg-pill-acts{display:inline-flex;align-items:center;gap:2px;flex:none}',
    '.ag-pcg-pill-acts .ag-pcg-btn{height:26px;padding:0 7px}',
    '.ag-pcg-pill-acts [data-ag-pcg-act=why]::after{content:"\\25be";margin-left:3px;opacity:.55}',
    '[data-why="1"] [data-ag-pcg-act=why]::after{content:"\\25b4"}',
    '.ag-pcg-tag{flex:none;padding:1px 7px;border-radius:99px;background:var(--gb);color:var(--gc);font-size:11px;font-weight:600}',
    '.ag-pcg-tag:empty,.ag-pcg-pct:empty{display:none}',
    '.ag-pcg-pct,.ag-pcg-drw-cnt{flex:none;font-size:11px;color:var(--m);font-variant-numeric:tabular-nums}',
    '.ag-pcg-bar{height:1.5px;margin:0 11px 6px;border-radius:9px;background:var(--ct);overflow:hidden;display:none}',
    '[data-state=countdown] .ag-pcg-bar{display:block}',
    '.ag-pcg-bar i{display:block;height:100%;background:var(--a);opacity:.6}',
    '.ag-pcg-pill-why,.ag-pcg-pill-opts{display:none}',
    '[data-why="1"] .ag-pcg-pill-why{display:flex;flex-direction:column;gap:2px;padding:7px 12px 9px;border-top:1px solid var(--ct);font-size:11px;line-height:1.45;color:var(--m)}',
    '[data-opts="1"] .ag-pcg-pill-opts{display:flex;align-items:center;gap:6px;padding:5px 8px 7px;border-top:1px solid var(--ct)}',
    '.ag-pcg-pill-opts .ag-pcg-btn{height:22px;font-size:11px}',
    '.ag-pcg-drw{z-index:2147482001;gap:7px;padding:10px 12px 9px;max-height:min(420px,calc(100vh - 24px))}',
    '.ag-pcg-drw-ttl{font-size:12px;font-weight:600}',
    '.ag-pcg-drw-chips{display:flex;gap:5px;flex-wrap:wrap}',
    '.ag-pcg-chip{box-sizing:border-box;height:22px;padding:0 8px;border:1px solid var(--d);border-radius:6px;background:none;color:var(--m);font:500 11px/1 system-ui,sans-serif;cursor:pointer}',
    '.ag-pcg-chip[aria-pressed=true]{background:var(--pb);color:var(--pc)}',
    '.ag-pcg-drw-in,.ag-pcg-drw-ta{box-sizing:border-box;width:100%;border:1px solid var(--d);border-radius:6px;background:var(--ct);color:inherit;font:500 11.5px/1.55 system-ui,sans-serif;outline:none}',
    '.ag-pcg-drw-in{height:28px;padding:0 8px}',
    '.ag-pcg-drw-ta{flex:1 1 auto;min-height:112px;max-height:230px;padding:6px 8px;resize:vertical;white-space:pre-wrap;overflow:auto}',
    '.ag-pcg-drw-in:focus,.ag-pcg-drw-ta:focus{border-color:rgba(102,157,246,.45)}',
    '.ag-pcg-drw-ft{display:flex;align-items:center;gap:8px}',
    '.ag-pcg-drw-btns{display:inline-flex;gap:4px;margin-left:auto}',
    'html[data-cg-reduced="1"] .ag-pcg-btn,html[data-cg-reduced="1"] .ag-pcg-dot{transition:none;animation:none}',
  ].join('\n');

  // 解析静态资产表：@@ 切段，COPY/SEL 用制表符分字段，CSS 段按行拼接
  const copyRows = {}, selectorRows = {}, cssRows = {};
  let section = '';
  for (const line of ASSET_TABLE.split('\n')) {
    if (line.startsWith('@@')) { section = line.slice(2); continue; }
    if (!line) continue;
    const tab = line.indexOf('\t');
    if (section === 'COPY') { if (tab > 0) copyRows[line.slice(0, tab)] = line.slice(tab + 1).split('\t'); }
    else if (section === 'SEL') { if (tab > 0) selectorRows[line.slice(0, tab)] = line.slice(tab + 1); }
    else if (section) cssRows[section] = (cssRows[section] || '') + line;
  }
  const COPY = Object.freeze(Object.fromEntries(Object.entries(copyRows).map(([k, v]) => [k, Object.freeze(v)])));
  // BUBBLE = USER_BUBBLE + AGENT_BUBBLE 的并集（由 shield 消费），避免同一选择器串重复占载荷
  const SEL = Object.fromEntries(Object.entries(selectorRows).map(([k, v]) => [k, v.replace(/~/g, '[data-testid="')]));
  SEL.BUBBLE = `${SEL.USER_BUBBLE},${SEL.AGENT_BUBBLE}`;
  Object.freeze(SEL);
  const CARD_CSS = cssRows.BASE + cssRows.CARD;
  const BANNER_CSS = cssRows.BASE + cssRows.BANNER;

  const THRESHOLDS = Object.freeze(['off', '75', '80', '85', '90']);
  const MODES = Object.freeze(['notify', 'confirm', 'auto']);
  const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const SCROLL_NAV_KEYS = new Set(['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' ']);

  function resolveLocaleIdx(rawLang, doc, win) {
    const raw = String(
      (rawLang && rawLang !== 'auto' ? rawLang : '') ||
        doc?.documentElement?.getAttribute?.('data-ag-cs-lang') ||
        doc?.documentElement?.getAttribute?.('data-ag-prism-lang') ||
        win?.navigator?.language ||
        'en'
    ).trim().toLowerCase().replace(/_/g, '-');
    if (Object.prototype.hasOwnProperty.call(LOCALE_MAP, raw)) return LOCALE_MAP[raw];
    if (/^zh-(tw|hk|mo|hant)/.test(raw)) return 1;
    if (/^zh|^yue/.test(raw)) return 0;
    const base = raw.split('-')[0];
    return Object.prototype.hasOwnProperty.call(LOCALE_MAP, base) ? LOCALE_MAP[base] : 2;
  }

  function getCopyText(key, idx) {
    const row = COPY[key];
    if (!row) return '';
    return row[idx] !== undefined ? row[idx] : row[2] || '';
  }

  // ── 脱敏：先抹代码围栏与私钥，再抹 URL 凭据 / 查询串 / 键值 / Bearer / JWT / 常见令牌前缀 ──
  function redactText(input, preserveLines = false) {
    const out = String(input || '')
      .replace(/```[\s\S]*?```/g, ' [code] ')
      .replace(/-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----[\s\S]*?-----END (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/g, '[REDACTED_KEY]')
      .replace(/([a-z][a-z0-9+.-]*:\/\/)[^\s:@/]*:[^\s@/]+@/gi, '$1[REDACTED]@')
      .replace(/([?&](?:api_?key|key|token|access_token|refresh_token|secret|password)=)[^&\s]+/gi, '$1[REDACTED]')
      .replace(/(["']?(?:api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|client[_-]?secret|secret[_-]?key|secret|password|passwd|token)["']?\s*[:=]\s*)(["']?)[^\s"',;}\])]{6,}\2/gi, '$1$2[REDACTED]$2')
      .replace(/\b((?:api_?key|access_token|refresh_token|client_secret|secret_?key|password|token)\s*[:=]\s*["']?)[^\s"',;}\])]+/gi, '$1[REDACTED]')
      .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi, 'Bearer [REDACTED]')
      .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_JWT]')
      .replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{25,}|AKIA[0-9A-Z]{16})\b/g, '[REDACTED_TOKEN]');
    return preserveLines ? out.replace(/[^\S\n]+/g, ' ').replace(/ *\n */g, '\n').trim() : out.replace(/\s+/g, ' ').trim();
  }

  function parseClearCommand(raw) {
    const m = /^\/clear(?:\s+([\s\S]+))?$/i.exec(String(raw || '').replace(/\u200b/g, '').trim());
    if (!m) return null;
    const arg = String(m[1] || '').trim();
    if (!arg || arg.toLowerCase() === 'keep') return { mode: 'keep', focus: '' };
    if (/^(?:blank|empty|fresh)$/i.test(arg)) return { mode: 'blank', focus: '' };
    return { mode: 'keep', focus: redactText(arg).slice(0, 240) };
  }

  // 句/行边界安全截断：绝不切断路径、代码围栏或单词
  function clipAtBoundary(text, maxLen) {
    const s = String(text || '');
    if (s.length <= maxLen) return s;
    const head = s.slice(0, maxLen);
    const cut = Math.max(head.lastIndexOf('. '), head.lastIndexOf('.\n'), head.lastIndexOf('\n'), head.lastIndexOf('; '), head.lastIndexOf('。'), head.lastIndexOf('；'));
    if (cut > maxLen * 0.45) return head.slice(0, cut + 1).trim();
    const sp = head.lastIndexOf(' ');
    return (sp > maxLen * 0.6 ? head.slice(0, sp) : head).trim() + '...';
  }

  // ── 结构化交接提纲：目标 / 决定 / 文件与报错 / 下一步（按句抽取，维度严格隔离）──
  const FILE_RE = /(?:[\w@.-]+\/){1,6}[\w@.-]+\.[A-Za-z0-9]{1,8}(?::\d+(?::\d+)?)?|[\w@.-]+\.(?:js|mjs|cjs|ts|tsx|jsx|json|css|html|md|py|ps1|sh|cs|swift)(?::\d+(?::\d+)?)?/g;
  const ERR_RE = /\b(?:Error|TypeError|ReferenceError|SyntaxError|FAIL|FAILED|Exception|exit code|AssertionError)\b/i;
  const DECISION_RE = /已(?:完成|修改|实现|修復|修复|新增|删除|決定|决定|采用|確認|确认)|決定|决定|采用|方案|結論|结论|修復|修复|完成|added|fixed|implemented|decided|chose|resolved|completed|replaced|refactored|now uses/i;
  const CHATTER_RE = /^(?:ok|okay|sure|thanks|thank you|got it|understood|great|perfect|好的|收到|明白|谢谢|了解)[!.。！\s]*$/i;
  // 中文句号/分号后无空格也能切分；英文缩写与小数点（\d.\d）不误切
  const splitSentences = (t) => String(t || '').split(/(?<=[。！？；])|(?<=[.!?;])\s+|(?<=\n)/).map((s) => s.trim()).filter((s) => s.length > 1);

  function extractStructuredBrief({ lang, doc, win, findConvView }, options = {}) {
    const idx = resolveLocaleIdx(lang, doc, win), cv = findConvView() || doc;
    const sec = { goal: true, decisions: true, files: true, next: true, ...(options.sections || {}) };
    const maxLen = Number.isFinite(options.maxLen) ? options.maxLen : 2200;
    const qa = (s) => Array.from(cv?.querySelectorAll?.(s) || []);
    const u = qa(SEL.USER_BUBBLE).map((n) => redactText(n.textContent || '')).filter(Boolean);
    const a = qa(SEL.AGENT_BUBBLE).map((n) => redactText(n.textContent || '')).filter(Boolean);
    const out = [getCopyText('briefHead', idx)];
    const line = (key, text, cap) => { const s = clipAtBoundary(text, cap); if (s) out.push(`- ${getCopyText(key, idx)}: ${s}`); };
    const picked = [], errs = new Set();
    if (sec.goal) {
      line('briefGoal', u[0] || '', 260);
      if (u.length > 1) line('briefLatest', u[u.length - 1], 220);
    }
    if (sec.decisions) {
      for (const at of a) {
        for (const s of splitSentences(at)) {
          if (s.length < 12 || s.length > 260 || CHATTER_RE.test(s) || !DECISION_RE.test(s) || picked.includes(s)) continue;
          picked.push(s);
          if (picked.length >= 4) break;
        }
        if (picked.length >= 4) break;
      }
      if (picked.length) line('secDec', picked.join(' | '), 600);
      else line('briefLatest', a[a.length - 1] || '', 380);
    }
    if (sec.files) {
      // 维度隔离：只收路径/行号与「含错误特征词的整句」，绝不回灌已进「决定」的陈述句
      const files = new Set();
      for (const t of [...u, ...a]) {
        for (const m of (t.match(FILE_RE) || []).slice(0, 6)) files.add(m);
        for (const s of splitSentences(t)) {
          if (s.length < 6 || s.length > 180 || !ERR_RE.test(s) || picked.includes(s)) continue;
          errs.add(s);
          if (errs.size >= 2) break;
        }
      }
      const parts = [];
      if (files.size) parts.push([...files].slice(0, 8).join(', '));
      if (errs.size) parts.push([...errs].slice(0, 2).join(' | '));
      if (parts.length) out.push(`- ${getCopyText('secFiles', idx)}: ${parts.join(' || ')}`);
    }
    if (sec.next) {
      // 维度隔离：下一步只收「末条回复里未归入决定/报错的尾部句」，绝不回灌已入其它维度的句子
      const tail = splitSentences(a[a.length - 1] || '').filter((s) => !picked.includes(s) && !errs.has(s));
      line('briefNext', tail.slice(-2).join(' '), 240);
      if (options.focus) line('briefNext', redactText(options.focus), 220);
    }
    out.push('', getCopyText('briefTail', idx));
    const body = out.join('\n');
    return body.length <= maxLen ? body : clipAtBoundary(body, maxLen);
  }

  function buildCleanBriefHelper(ctx, focusText = '') {
    return extractStructuredBrief(ctx, { focus: focusText, maxLen: 1200 }).slice(0, 1200);
  }

  const q = (el, sel) => el?.querySelector?.(sel) || null;
  const qa = (el, sel) => Array.from(el?.querySelectorAll?.(sel) || []);
  const ga = (el, k) => el?.getAttribute?.(k);
  const safe = (fn) => { try { return fn(); } catch {} };
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const inSidePanel = (n) => Boolean(n?.closest?.(SEL.SIDE_PANEL));
  function findProtoDesc(obj, prop) {
    for (let c = obj ? Object.getPrototypeOf(obj) : null; c; c = Object.getPrototypeOf(c)) {
      const d = Object.getOwnPropertyDescriptor(c, prop);
      if (d) return d;
    }
    return null;
  }
  function isEditableTarget(t) {
    if (!t || typeof t !== 'object') return false;
    const tag = String(t.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
      Boolean(t.isContentEditable || ga(t, 'contenteditable') === 'true' || t.closest?.('[contenteditable="true"],[data-lexical-editor="true"]'));
  }

  function engageScrollShield(ctx) {
    const { doc, nowFn, shieldMs, maxMs, getStartCid, detectCascadeId, isStreaming, isDestroyed, onUserScrollAt, getActiveShield, setActiveShield, findConvView } = ctx;
    const prev = getActiveShield();
    if (prev) { safe(() => prev.release()); setActiveShield(null); }
    const vp = q(findConvView(), SEL.VIEWPORT) || q(doc, SEL.VIEWPORT);
    if (!vp || vp.isConnected === false) return { active: false, release() {} };

    const startCid = getStartCid();
    const hadTop = hasOwn(vp, 'scrollTop'), ownTop = hadTop ? Object.getOwnPropertyDescriptor(vp, 'scrollTop') : null;
    const protoTop = findProtoDesc(vp, 'scrollTop');
    const desc = protoTop?.get && protoTop?.set ? protoTop : (ownTop?.get && ownTop?.set ? ownTop : null);
    let rawTop = desc ? 0 : (Number(vp.scrollTop) || 0);
    const getTop = desc ? () => Number(desc.get.call(vp)) || 0 : () => rawTop;
    const setTop = desc ? (v) => safe(() => desc.set.call(vp, v)) : (v) => { rawTop = Math.max(0, Number(v) || 0); };

    let pinned = getTop(), intentUntil = 0, dy = 0, drag = false, rel = false, sawSt = false, relT = null, topOv = false;
    const t0 = nowFn(), sL = [], ovs = [];
    const shieldTopGet = () => getTop();
    const isIntent = () => drag || nowFn() <= intentUntil;
    const mark = (ms = 400) => { intentUntil = Math.max(intentUntil, nowFn() + ms); };
    const userMoved = () => onUserScrollAt(nowFn());
    const handle = { active: true, release: () => {} };

    const release = () => {
      if (rel) return;
      rel = true; handle.active = false;
      if (relT) { clearTimeout(relT); relT = null; }
      while (sL.length) safe(() => sL.pop()());
      if (topOv) {
        topOv = false;
        safe(() => {
          const cur = Object.getOwnPropertyDescriptor(vp, 'scrollTop');
          if (cur?.get !== shieldTopGet) return;
          if (!hadTop) delete vp.scrollTop;
          else if (ownTop) Object.defineProperty(vp, 'scrollTop', 'value' in ownTop ? { ...ownTop, value: getTop() } : ownTop);
        });
      }
      while (ovs.length) {
        const it = ovs.pop();
        safe(() => {
          const cur = Object.getOwnPropertyDescriptor(vp, it.n);
          if (cur?.value !== it.fn) return;
          if (!it.had) delete vp[it.n];
          else if (it.d) Object.defineProperty(vp, it.n, it.d);
        });
      }
      if (getActiveShield() === handle) setActiveShield(null);
    };
    handle.release = release;

    safe(() => {
      if (hadTop && ownTop?.configurable === false) return;
      Object.defineProperty(vp, 'scrollTop', { configurable: true, enumerable: Boolean(ownTop?.enumerable), get: shieldTopGet, set: () => {} });
      topOv = true;
    });
    for (const n of ['scrollTo', 'scroll', 'scrollBy']) {
      safe(() => {
        const had = hasOwn(vp, n), d = had ? Object.getOwnPropertyDescriptor(vp, n) : null;
        if (had && d?.configurable === false) return;
        const fn = () => {};
        Object.defineProperty(vp, n, { configurable: true, writable: true, enumerable: Boolean(d?.enumerable), value: fn });
        ovs.push({ n, had, d, fn });
      });
    }

    const onW = (ev) => { dy = Number(ev?.deltaY) || 0; userMoved(); mark(420); };
    const onT = () => { dy = 0; userMoved(); mark(480); };
    const onPD = (ev) => {
      const tg = ev?.target, btn = tg?.closest?.('button');
      if (tg?.closest?.('[data-testid="conversation-row-sidebar"]') || (btn && /scroll.?to.?bottom|滚动到底部|回到最新/i.test(`${ga(btn, 'aria-label') || ''} ${ga(btn, 'data-testid') || ''} ${btn.textContent || ''}`))) { release(); return; }
      if (tg === vp || vp.contains?.(tg)) { drag = true; mark(450); }
    };
    const onPM = (ev) => { if (drag && (ev?.buttons === undefined || ev.buttons > 0)) mark(350); };
    const onPU = () => { if (drag) { drag = false; mark(220); } };
    const onKD = (ev) => {
      if (!ev || !SCROLL_NAV_KEYS.has(ev.key) || isEditableTarget(ev.target)) return;
      dy = ev.key === 'ArrowUp' || ev.key === 'PageUp' || ev.key === 'Home' ? -1 : 1;
      userMoved(); mark(380);
    };
    const onSc = () => {
      if (rel || isDestroyed()) return;
      const cur = getTop();
      if ((!isIntent() || (dy < 0 && cur - pinned > 260)) && Math.abs(cur - pinned) > 1) { setTop(pinned); return; }
      pinned = cur;
      if (isIntent() && dy > 0 && (Number(vp.scrollHeight) || 0) - (Number(vp.clientHeight) || 0) - cur <= 24) release();
    };
    const P = { passive: true }, W = { passive: true, capture: true };
    for (const [t, ev, fn, o] of [
      [vp, 'wheel', onW, W], [doc, 'wheel', onW, W], [vp, 'touchstart', onT, P], [vp, 'touchmove', onT, P],
      [doc, 'pointerdown', onPD, 1], [doc, 'pointermove', onPM, 1], [doc, 'pointerup', onPU, 1], [doc, 'pointercancel', onPU, 1],
      [doc, 'keydown', onKD, 1], [vp, 'scroll', onSc, 0],
    ]) {
      if (!t?.addEventListener) continue;
      t.addEventListener(ev, fn, o);
      sL.push(() => t.removeEventListener?.(ev, fn, o));
    }

    const sched = (ms) => {
      if (rel || isDestroyed()) return;
      relT = setTimeout(() => {
        relT = null;
        if (rel || isDestroyed() || vp.isConnected === false) { release(); return; }
        const curCid = detectCascadeId();
        if (startCid !== 'default-session' && curCid !== 'default-session' && curCid !== startCid) { release(); return; }
        const el = nowFn() - t0, st = isStreaming();
        if (st) sawSt = true;
        if (el < maxMs && (st || (sawSt && (sawSt = false)))) { sched(Math.min(st ? 600 : 900, maxMs - el)); return; }
        release();
      }, ms);
      relT?.unref?.();
    };
    sched(shieldMs);
    setActiveShield(handle);
    return handle;
  }

  const extractUrlCid = (win) => {
    const m = /\/c\/([0-9a-f-]{36})/i.exec(String(win?.location?.pathname || ''));
    return m && GUID_RE.test(m[1]) ? m[1].toLowerCase() : '';
  };
  const extractPaneCid = (cv, findFiberCid) => {
    const raw = String(ga(cv, 'data-cascade-id') || ga(cv?.closest?.('[data-cascade-id]'), 'data-cascade-id') || '').trim();
    return GUID_RE.test(raw) ? raw.toLowerCase() : (cv && findFiberCid ? findFiberCid(cv) || '' : '');
  };

  function sampleContextSnapshotHelper({ win, options, navEpoch, convView, cid, urlCid, paneCid, cidMismatch, findFiberCid }) {
    const base = { compactedCount: 0, estimatedAfterCompaction: false, navEpoch, convView };
    const ok = (frac, id) => ({ ...base, cascadeId: id, verifiedCid: true, usedFraction: frac, usedPct: Math.round(Math.max(0, frac) * 100) });
    const bad = (extra) => ({ ...base, cascadeId: '', verifiedCid: false, usedFraction: null, usedPct: null, ...extra });
    const uCid = () => { const u = extractUrlCid(win), p = extractPaneCid(convView, findFiberCid); return u && p && u !== p ? false : u; };
    if (cidMismatch || (urlCid && paneCid && urlCid !== paneCid) || (urlCid === undefined && uCid() === false)) return Promise.resolve(bad({ cidMismatch: true }));
    if (typeof options.getContextSnapshot === 'function') {
      return Promise.resolve(options.getContextSnapshot({ cascadeId: cid })).then((c) => {
        const lv = uCid();
        if (lv === false) return bad({ cidMismatch: true });
        const respCid = typeof c?.cascadeId === 'string' ? c.cascadeId.trim().toLowerCase() : '';
        if (!c || !Number.isFinite(c.usedFraction) || c.verifiedCid === false || (hasOwn(c, 'cascadeId') && !respCid) || (respCid && cid && respCid !== cid)) return bad();
        const finalCid = respCid || cid;
        if (lv && finalCid && lv !== finalCid) return bad({ cidMismatch: true });
        const res = { ...ok(c.usedFraction, finalCid), compactedCount: Number(c.compactedCount) || 0, estimatedAfterCompaction: c.estimatedAfterCompaction === true };
        if (c.streaming !== undefined) res.streaming = Boolean(c.streaming);
        if (c.draft !== undefined) res.draft = String(c.draft);
        if (c.pendingApproval !== undefined) res.pendingApproval = Boolean(c.pendingApproval);
        return res;
      });
    }
    const bridge = win?.__agPrismMetricsBridge;
    if (typeof bridge?.getMetrics === 'function') {
      if (!GUID_RE.test(cid)) return Promise.resolve(bad());
      let tId = null;
      return Promise.race([
        Promise.resolve(bridge.getMetrics({ conversationId: cid, force: false })),
        new Promise((r) => { tId = setTimeout(() => r(null), 1500); tId?.unref?.(); }),
      ]).then((p) => {
        if (tId) clearTimeout(tId);
        const lv = uCid();
        if (lv === false) return bad({ cidMismatch: true });
        const pCid = String(p?.conversationId || p?.cascadeId || p?.speed?.conversationId || '').trim().toLowerCase();
        const frac = p?.speed?.context?.usedFraction ?? p?.context?.usedFraction;
        if (!p || p.connection === 'local-estimate' || p.source === 'local-estimate' || !GUID_RE.test(pCid) || pCid !== cid || (lv && pCid !== lv) || !Number.isFinite(frac)) return bad();
        const comp = p?.compactedAtStepIndices || p?.speed?.compactedAtStepIndices;
        return { ...ok(frac, cid), compactedCount: Array.isArray(comp) ? comp.length : 0, estimatedAfterCompaction: p?.estimatedAfterCompaction === true || p?.speed?.context?.estimatedAfterCompaction === true };
      }).catch(() => bad());
    }
    const pct = readPanePulseBarPct(cid, convView, win);
    return Promise.resolve(pct === null ? bad() : ok(pct / 100, cid));
  }

  function readPanePulseBarPct(cid, cv, win) {
    if (!GUID_RE.test(cid) || !cv) return null;
    const urlCid = extractUrlCid(win);
    if (urlCid && urlCid !== cid) return null;
    const telApi = win?.__agPrismTelemetry;
    const low = (v) => String(v || '').trim().toLowerCase();
    const cvCid = low(ga(cv, 'data-cascade-id') || ga(cv?.closest?.('[data-cascade-id]'), 'data-cascade-id'));
    if (cvCid && cvCid !== cid) return null;
    for (const bar of qa(cv, SEL.PULSE_BAR)) {
      if (!bar || inSidePanel(bar)) continue;
      const barCv = bar.closest?.(SEL.CONV);
      if (barCv && barCv !== cv) continue;
      const barCid = low(ga(bar, 'data-cascade-id') || ga(bar, 'data-conversation-id') || ga(bar, 'data-ag-prism-cid'));
      if (barCid && barCid !== cid) continue;
      const ts = telApi?.getSnapshotForBar ? safe(() => telApi.getSnapshotForBar(bar)) : null;
      const telCid = low(ts?.conversationId || ts?.cascadeId || ts?.speed?.conversationId);
      if (telCid && telCid !== cid) continue;
      if (ts && (ts.connection === 'local-estimate' || ts.source === 'local-estimate')) continue;
      if (!(barCid === cid || telCid === cid || (!telApi && cvCid === cid))) continue;
      const pm = /(\d+(?:\.\d+)?)\s*%/.exec(bar.shadowRoot?.getElementById?.('context-percent')?.textContent || '');
      if (pm) return Math.round(Number(pm[1]));
    }
    return null;
  }

  const ASSETS = Object.freeze({
    CARD_CSS, BANNER_CSS, SEL, THRESHOLDS, MODES, GUID_RE, SCROLL_NAV_KEYS,
    MODE_KEY: 'ag-prism:context-guard:prefs.v1',
    USER_INTENT_MS: 1500, VERIFY_POLL_MS: 900, VERIFY_MAX_MS: 18000,
    RESULT_HOLD_MS: 5000, RESULT_DROP_PCT: 8, HOVER_DELAY_MS: 240,
    COPIED_HOLD_MS: 1800, NUMFLOW_MS: 280, GAP_PX: 8, MAX_BRIEF: 2200, MAX_WIDTH_PX: 640,
    redactText, parseClearCommand, clipAtBoundary, extractStructuredBrief, buildCleanBriefHelper,
    findProtoDesc, isEditableTarget, engageScrollShield, readPanePulseBarPct, sampleContextSnapshotHelper,
    extractUrlCid, extractPaneCid,
  });

  return Object.freeze({ LOCALE_MAP, COPY, ASSETS, resolveLocaleIdx, getCopyText });
});
