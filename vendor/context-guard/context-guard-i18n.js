// Obsidian Prism — Ch24 Context Guard 第 1 层：11 语种纯词典 + 静态选择器与常量配置表
// 0 外部依赖；0 函数逻辑；0 CSS；非 CJK 索引 [2,4,5,6,7,8,9,10] 严格 0 汉字
// 语种顺序：0:zh-CN, 1:zh-TW, 2:en, 3:ja, 4:ko, 5:es, 6:fr, 7:de, 8:tr, 9:vi, 10:pt-BR
// @@SEL 段用 `~` 代替高频前缀 [data-testid="（加载时展开），降低载荷体积
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismContextGuardI18n = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismContextGuardI18n = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  const LOCALE_MAP = Object.freeze({
    'zh-cn': 0, 'zh-sg': 0, zh: 0,
    'zh-tw': 1, 'zh-hk': 1, 'zh-mo': 1, 'zh-hant': 1,
    en: 2, ja: 3, ko: 4, es: 5, fr: 6, de: 7, tr: 8,
    vi: 9, pt: 10, 'pt-br': 10,
  });

  // @@COPY 记录 = 键 + 11 语种（zh-CN, zh-TW, en, ja, ko, es, fr, de, tr, vi, pt-BR）
  // @@SEL  记录 = 选择器名 + 宿主 DOM 契约（`~` = [data-testid="）
  const ASSET_TABLE = [
    '@@COPY',
    'title\t自动压缩\t自動壓縮\tAuto-Compact\t自動圧縮\t자동 압축\tAutocompactar\tAuto-compaction\tAuto-Kompakt\tOto Sikistir\tTự động nén\tCompactação automática',
    'titleTip\t到阈值先倒计时\t到閾值先倒數\tCountdown before compacting\t閾値で中断可\t중단 가능한 카운트다운\tCuenta regresiva\tRebours\tCountdown\tGeri sayim\tĐếm ngược trước khi nén\tContagem antes de compactar',
    'off\t关闭\t關閉\tOff\tオフ\t끄기\tApagado\tDesactive\tAus\tKapali\tTắt\tDesligado',
    'clearBtn\t轻量重开\t輕量重開\tClean Restart\t軽量リスタート\t가볍게 재시작\tReinicio limpio\tReprise legere\tNeustart\tTemiz Baslat\tMở lại nhẹ\tReinicio limpo',
    'clearTip\t脱敏要点开 0% 新会话\t脫敏要點開 0% 新會話\tFresh 0% chat, redacted brief\t要約引継ぎ 0% 新規会話\t요약 인계 0% 새 대화\tChat 0% con resumen\tChat 0% avec resume\t0%-Chat mit Kurzfassung\tOzetle %0 yeni sohbet\tHội thoại 0% kèm tóm tắt đã ẩn mật\tNovo chat 0% com resumo seguro',
    'briefHead\t【轻量重开】\t【輕量重開】\t[Clean Restart]\t【軽量再開】\t[재시작 요약]\t[Reinicio]\t[Reprise]\t[Neustart]\t[Temiz Ozet]\t[Mở lại nhẹ]\t[Reinicio limpo]',
    'briefGoal\t目标\t目標\tGoal\t目標\t목표\tObjetivo\tObjectif\tZiel\tHedef\tMục tiêu\tObjetivo',
    'briefLatest\t进展\t進展\tLatest\t最新\t최근\tUltimo\tDernier\tStand\tSon\tMới nhất\tÚltimo',
    'briefNext\t下一步\t下一步\tNext\t次のステップ\t다음 단계\tSiguiente\tSuite\tNachster Schritt\tSonraki\tTiếp theo\tPróximo',
    'briefTail\t请直接继续。\t請直接繼續。\tContinue directly.\tそのまま続行。\t바로 이어서 진행.\tContinua.\tContinuez.\tBitte fortfahren.\tDevam edin.\tHãy tiếp tục ngay.\tContinue diretamente.',
    'countdownPrefix\t上下文\t上下文\tContext\tコンテキスト\t컨텍스트\tContexto\tContexte\tKontext\tBaglam\tNgữ cảnh\tContexto',
    'countdownSuffix\ts 后自动压缩\ts 後自動壓縮\ts to auto-compact\t秒後に自動圧縮\t초 후 자동 압축\ts para autocompactar\ts avant auto-compaction\ts bis Auto-Kompakt\tsn sonra oto sikistirma\ts nữa tự nén\ts para compactar',
    'cancelBtn\t取消\t取消\tCancel\tキャンセル\t취소\tCancelar\tAnnuler\tAbbrechen\tIptal\tHủy\tCancelar',
    'snoozeBtn\t延迟 2 分钟\t延遲 2 分鐘\tSnooze 2m\t2分延期\t2분 연기\tPosponer 2m\tReporter 2m\t2m schieben\t2dk ertele\tHoãn 2p\tAdiar 2m',
    'compactNowBtn\t立即压缩\t立即壓縮\tCompact now\t今すぐ圧縮\t지금 압축\tCompactar ya\tCompacter\tJetzt kompakt\tSimdi sikistir\tNén ngay\tCompactar agora',
    'modeNotify\t仅提醒\t僅提醒\tNotify\t通知のみ\t알림만\tAvisar\tNotifier\tHinweis\tBildir\tChỉ nhắc\tSó avisar',
    'modeAuto\t自动排队\t自動排隊\tAuto\t自動待機\t자동 대기\tAuto\tAuto\tAuto\tOto\tTự động\tAuto',
    'prefsTip\t策略\t策略\tMode\t方式\t방식\tModo\tMode\tModus\tMod\tChế độ\tModo',
    'thLabel\t阈值\t閾值\tThreshold\t閾値\t임계값\tUmbral\tSeuil\tSchwelle\tEsik\tNgưỡng\tLimite',
    'laterBtn\t稍后\t稍後\tLater\t後で\t나중에\tLuego\tPlus tard\tSpater\tSonra\tĐể sau\tDepois',
    'queuedMsg\t已排队，等空闲\t已排隊，等閒置\tQueued until idle\t待機中\t대기 중\tEn cola\tEn file\tIn Warteschlange\tSirada\tĐang chờ rảnh\tNa fila até ocioso',
    'compactingMsg\t正在压缩对话…\t正在壓縮對話…\tCompacting conversation…\t会話を圧縮中…\t대화 압축 중…\tCompactando conversación…\tCompaction en cours…\tUnterhaltung wird komprimiert…\tSohbet sıkıştırılıyor…\tĐang nén hội thoại…\tCompactando conversa…',
    'doneMsg\t已压缩\t已壓縮\tCompacted\t圧縮済\t압축됨\tCompactado\tCompresse\tKomprimiert\tSikistirildi\tĐã nén\tCompactado',
    'freedTag\t释放\t釋放\tfreed\t解放\t해제\tliberado\tlibere\tfreigegeben\tserbest\tđã giải phóng\tliberado',
    'fallbackMsg\t自动压缩未发出\t自動壓縮未發出\tAuto-compact not sent\t自動圧縮は未送信\t자동 압축 미전송\tNo enviado\tNon envoyee\tNicht gesendet\tGonderilmedi\tChưa gửi nén tự động\tCompactação não enviada',
    'retryBtn\t重试\t重試\tRetry\t再試行\t재시도\tReintentar\tReessayer\tErneut\tYeniden\tThử lại\tTentar novamente',
    'copyBtn\t复制\t複製\tCopy\tコピー\t복사\tCopiar\tCopier\tKopieren\tKopyala\tSao chép\tCopiar',
    'copiedBtn\t已复制\t已複製\tCopied\tコピー済\t복사됨\tCopiado\tCopie\tKopiert\tKopyalandi\tĐã chép\tCopiado',
    'whyBtn\t详情\t詳情\tDetails\t詳細\t상세\tDetalle\tDetail\tDetails\tDetay\tChi tiết\tDetalhes',
    'handoverBtn\t交接\t交接\tHandoff\t引き継ぎ\t인계\tRelevo\tRelais\tUbergabe\tDevret\tBàn giao\tPassagem',
    'errFocus\t焦点受保护\t焦點受保護\tFocus protected\tフォーカス保護\t포커스 보호\tFoco protegido\tFocus protege\tFokus geschutzt\tOdak korumali\tTiêu điểm được bảo vệ\tFoco protegido',
    'errSlash\t命令菜单无响应\t命令選單無回應\tMenu timed out\tメニュー無応答\t메뉴 응답 없음\tMenu sin respuesta\tMenu sans reponse\tMenu ohne Reaktion\tMenu yanitsiz\tMenu lệnh hết giờ\tMenu sem resposta',
    'errSend\t发送入口不可用\t發送入口不可用\tSend unavailable\t送信入口が利用不可\t전송 사용 불가\tEnvio no disponible\tEnvoi indisponible\tSenden nicht verfugbar\tGonderim yok\tKhông gửi được\tEnvio indisponível',
    'errVerify\t未见容量回落\t未見容量回落\tNo capacity drop\t容量の減少なし\t용량 감소 없음\tSin bajada\tAucune baisse\tKein Ruckgang\tDusus yok\tChưa thấy giảm dung lượng\tSem queda de uso',
    'errSafeHint\t对话未改动，可复制或交接\t對話未改動，可複製或交接\tChat untouched; copy or hand off\t会話は未変更\t대화 미변경; 복사 또는 인계\tChat intacto; copia o releva\tChat intact; copiez ou relais\tChat unverandert; kopieren\tSohbet degismedi; kopyala\tHội thoại giữ nguyên; sao chép hoặc bàn giao\tChat intacto; copie ou passe',
    'drawerTitle\t交接提纲\t交接提綱\tHandoff brief\t引き継ぎ概要\t인계 개요\tEsquema de relevo\tPlan de relais\tUbergabe-Plan\tDevir plani\tTóm tắt bàn giao\tResumo de passagem',
    'secDec\t决定\t決定\tDecisions\t決定\t결정\tDecisiones\tDecisions\tEntscheidungen\tKararlar\tQuyết định\tDecisões',
    'secFiles\t文件/报错\t檔案/報錯\tFiles & errors\tファイル/エラー\t파일/오류\tArchivos y errores\tFichiers et erreurs\tDateien und Fehler\tDosyalar ve hatalar\tTệp và lỗi\tArquivos e erros',
    'focusPh\t补充保留重点…\t補充保留重點…\tExtra focus…\t補足する重点…\t보충할 초점…\tEnfoque extra…\tFocus en plus…\tZusatzfokus…\tEk odak…\tTrọng tâm bổ sung…\tFoco extra…',
    'applyBtn\t新开并填入\t新開並填入\tNew chat & fill\t新規会話に挿入\t새 대화로 채우기\tChat nuevo y rellenar\tNouveau chat et remplir\tNeuer Chat und einfugen\tYeni sohbet ve doldur\tTạo chat mới và điền\tNovo chat e preencher',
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
    'TOP_CARDS\t~queued-messages-card"],~interaction-takeover-card"],.agy-takeover-frame,~input-box-notification-card"],~inline-permission-card"],~computer-confirmation-card"],~computer-permissions-card"],~side-question-panel"],~side-question-card"],[data-ag-cs-top-toolbar="1"],.agy-scroll-bottom',
    'MASCOT_SEL\t.ag-cs-dual-stage,.ag-cs-crab,[data-mascot-stage="true"]',
    'COLLAPSED\t.grid-rows-\\[0fr\\]',
    'USER_BUBBLE\t~user-message-bubble"]',
    'AGENT_BUBBLE\t~planner-response-text"],~agent-response"]',
    'COMPOSER\t~agent-input-box"],.surface-composer-card',
    'EDITOR\t[data-lexical-editor="true"],[contenteditable="true"],textarea',
    'SLASH_OPT\t[id^="typeahead-item-"][role="option"],[role="listbox"] [role="option"],~slash-command-menu"] [role="option"],[data-testid*="command-item"]',
    'SEND_BTN\t~input-send-button"],~send-button"],button[aria-label*="Send" i],button[type="submit"]',
  ].join('\n');

  const copyRows = {};
  const selectorRows = {};
  let section = '';
  for (const line of ASSET_TABLE.split('\n')) {
    if (line.startsWith('@@')) { section = line.slice(2); continue; }
    if (!line) continue;
    const tab = line.indexOf('\t');
    if (tab <= 0) continue;
    if (section === 'COPY') copyRows[line.slice(0, tab)] = line.slice(tab + 1).split('\t');
    else if (section === 'SEL') selectorRows[line.slice(0, tab)] = line.slice(tab + 1);
  }

  const COPY = Object.freeze(Object.fromEntries(Object.entries(copyRows).map(([k, v]) => [k, Object.freeze(v)])));
  const SEL = Object.fromEntries(Object.entries(selectorRows).map(([k, v]) => [k, v.replace(/~/g, '[data-testid="')]));
  SEL.BUBBLE = `${SEL.USER_BUBBLE},${SEL.AGENT_BUBBLE}`;
  Object.freeze(SEL);

  const THRESHOLDS = Object.freeze(['off', '75', '80', '85', '90']);
  const MODES = Object.freeze(['notify', 'auto']);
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

  const ASSETS = Object.freeze({
    SEL,
    THRESHOLDS,
    MODES,
    GUID_RE,
    SCROLL_NAV_KEYS,
    MODE_KEY: 'ag-prism:context-guard:prefs.v1',
    USER_INTENT_MS: 1500,
    VERIFY_POLL_MS: 900,
    VERIFY_MAX_MS: 18000,
    RESULT_HOLD_MS: 5000,
    RESULT_DROP_PCT: 8,
    HOVER_DELAY_MS: 240,
    COPIED_HOLD_MS: 1800,
    NUMFLOW_MS: 280,
    GAP_PX: 8,
    MAX_BRIEF: 2200,
    MAX_WIDTH_PX: 640,
  });

  return Object.freeze({ LOCALE_MAP, COPY, ASSETS, resolveLocaleIdx, getCopyText });
});
