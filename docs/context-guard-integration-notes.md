# Ch24 `contextGuard` 原生级重塑 — 主控仓统一合入提案（`INTEGRATION_NOTES.md`）

> **实验分支**：`feat/v110-context-guard`（基于 `a69877e` 切出）  
> **隔离边界**：本分支严格仅改动独占文件 `vendor/context-guard/context-guard-{i18n,shield,client}.js` 与新增按模块域命名的 `test/context-guard-native-flow.test.mjs`，**0 触碰任何共享禁区**（`ui-runtime.js`、`src/config/schema.cjs`、`config.example.json`、`src/channels/*`、`vendor/prism-dock/*`、`vendor/composer-drafts/*`、`src/runtime/*`、`installer/*`、`test/gates/*`）。  
> **B7-4 底座零回退**：完整保留统一 `Symbol.for('agPrism.historyHook')` 任意顺序卸载、`sampleSeq + navEpoch + verifyScope + cid` 防串台（含 URL/旧 pane 异步切换冲突拦截）、拒收 `local-estimate`、严禁跨会话 Pulse 兜底，既有 `test/context-guard.test.mjs` 12/12 与新增 `test/context-guard-native-flow.test.mjs` 40/40（合计 **52/52**）全部通过；经 Codex `gpt-6.2-sol (xhigh)` 跨生态只读终审检出的 8 项 P1（Lexical 命令对象契约、focus 拦截零污染、发送消费确认、旧 `cleared-step-notice` 与低阈值首样本保护、URL/pane 冲突、`pendingCleanRestart` 空白会话校验、PKCS#8/JSON/多协议脱敏与抽屉出口再脱敏、抽屉 `<style>` 泄漏）已全部经 Plan 池 `gemini-4-hydrogen (xhigh)` 修复闭环。

---

## 一、主控仓合入时必做对齐项（预算 + ADR 决策卡）

### 1. 上调 `contextGuard` 按需通道预算至 `80 KB (81,920 B)`
- **修改文件**：`src/channels/channel-specs.cjs` 第 `506` 行（**严禁改动 `test/gates/*` 断言逻辑**，门禁自动读取 `CHANNEL_STATIC_SPECS` 单一真相源）：
  ```diff
  - budgetBytes: 64 * 1024,
  + budgetBytes: 80 * 1024,
  ```
- **实测消融依据（已获人类维护者批准方案）**：
  - 改动前简陋 MVP 基线已占 `55,654 B / 65,536 B`（含 `9,966 B` 固定 `wrapChannelRuntimeIife` 外壳，仅余 `9,882 B` 净空间），且 Ch24 为明文通道编译不走 `deflate-b91`；
  - 完整重塑与终审 P1 闭环后 3 个源码文件均严格遵守 `Law 2` 单文件上限（`<= 800 行 / <= 40,960 B`、UTF-8 无 BOM + LF、0 单字母混淆符合 `ADR-008`）：
    - `vendor/context-guard/context-guard-i18n.js`：`517 行 / 37,436 B`
    - `vendor/context-guard/context-guard-shield.js`：`678 行 / 37,844 B`
    - `vendor/context-guard/context-guard-client.js`：`607 行 / 37,656 B`
  - 重塑后 Ch24 编译包体为 **`78,847 B`**（全量配置奇偶校验 `78,849 B`），距 `80 KB (81,920 B)` 仍留约 **`3.0 KB`** 余量；
  - 关闭态（`contextGuard: 'off'`，出厂默认）仍为严格 **`0 B`**，对 Channel 1（`ui-runtime.js`）**`0 B`** 影响；对比同仓其余现代按需通道预算（`omni` 80 KB、`sidePanelVtabs` 112 KB、`telemetry` / `effortSlider` 144 KB、`prismDock` 288 KB），80 KB 属克制合理档位。
- **合入生效效果**：调整此 1 行配置后，本分支当前唯三同源预算断言（`test/gates/bundle-budget.test.mjs:122`、`test/channel-registry-and-schema.test.mjs:376`、`test/channel-hash-sync-parity.test.mjs:249`）将一次性全绿，达成 `npm run test:gates` **28/28** 与 `node scripts/run-tests.mjs --all` 全绿。

### 2. 待落盘 ADR 草案（建议落盘 `docs/adr/ADR-009-context-guard-budget-expansion.md`，序号按主控仓最新顺延）
```markdown
# ADR-009: 将按需通道 Ch24 (`contextGuard`) 预算由 64 KB 上调至 80 KB

- **状态**：Proposed（已获维护者于 v1.1.0 实验分支 C 预批准）
- **日期**：2026-12-07
- **关联通道**：Ch24 `contextGuard`（`src/channels/channel-specs.cjs`）

## 背景
早期 Ch24 简陋 MVP 在 `v1.0.9-beta.7` 已占 `55,654 B / 65,536 B`（含 `9,966 B` 固定外壳，余量不足 9.9 KB）。
`v1.1.0` 对 Ch24 进行了 Antigravity 原生级重塑：补齐三档触发策略、空闲排队防抢断（流式/审批/1500ms 键入/IME/附件/语音/排队消息）、三阶抗 `strictInputFocus` 写入与 Enter 兜底、900ms/18s 原生 `/compact` 压缩完成观测与前后释放对比、淡琥珀静默退回三段式兜底、四维结构化高密度交接提取与发前可微调轻抽屉，以及 Prism 试管宽/窄双卡融合与 9 语种全集。
经编译器逐块消融实证，即使移除全部 CSS（边际 877 B）、选择器与 9 语种词典，纯 JS 逻辑 + 通道外壳已达 `66,436 B`，在不违背 `ADR-008`（禁止单字母混淆）且不阉割核心原生体验的前提下无法落入 `65,536 B`。

## 决策
将 `src/channels/channel-specs.cjs` 中 `contextGuard` 的 `budgetBytes` 由 `64 * 1024`（`65,536 B`）调整为 `80 * 1024`（`81,920 B`），同时保持：
1. 默认配置 `contextGuard: 'off'` 编译与注入为严格 `0 B`；
2. Channel 1 (`ui-runtime.js`) 0 字节增量；
3. `vendor/context-guard/` 全部源文件严格满足 Law 2 单文件 `<= 800 行 / <= 40,960 B` 与零单字母混淆红线；
4. 不修改 `test/gates/*` 任何校验逻辑。

## 后果
- 正向：彻底消除 MVP 脆弱拼凑感，在不污染 Ch1 与不牺牲源码可维护性的前提下交付 AGY 原生级上下文管家；仍保留约 3.0 KB 后续维护余量。
- 权衡：仅当用户主动开启 `contextGuard` 时，单次按需注入载荷增加约 20 KB（仍在 80 KB 轻量按需档位内）。
```

---

## 二、共享配置、Dock 入口与宿主协同合入提案

### 1. 配置单源扩展（`src/config/schema.cjs` + `config.example.json` + 原生 C#/Swift）
- 在 `src/config/schema.cjs` 第 `191` 行附近新增：
  ```js
  contextGuardMode: {
    type: 'enum',
    values: ['auto', 'confirm', 'notify'],
    default: 'auto',
    dockOnly: true,
  },
  ```
- 同步写入 `config.example.json`（`"contextGuardMode": "auto"`）及原生端 `installer/common/CdpClient.cs`、`installer/macos/Common/CdpClient.swift`。
- 在 `src/channels/channel-specs.cjs:504,510` 与 `src/channels/builders-ch23-ch24.cjs:477-484` 将 `contextGuardMode` 纳入 `configKeys`、`bootCfg` 与 `cfgSig` 增量热同步签名。
- **平滑过渡契约（Ch24 已内置）**：主控仓尚未新增该键时，Ch24 使用独立 `localStorage['ag-prism:context-guard:prefs.v1']` 持久化策略；合入新键后，Ch24 自动优先读取 `cfg.contextGuardMode`（存在且合法时覆写生效）。

### 2. Dock 设置面板入口补齐（`vendor/prism-dock/dock-tab-workspace.js` + 9 语种字典）
- 在 `vendor/prism-dock/dock-tab-workspace.js:92-101`（Workspace → Telemetry 分组）为 `contextGuard` 补齐「触发策略」三档控件（`auto` 空闲排队 / `confirm` 确认压缩 / `notify` 仅提醒），与现有 `compactThreshold` 阈值下拉并列，补齐 9 语种 Dock 文案（非 CJK 0 汉字）。
- 与 Ch24 内置的 `#context-card` 分段控件及胶囊齿轮微切换行保持语义一致。

### 3. `src/runtime/strict-input-focus.js` 焦点协同建议（可选加固）
- 本分支 `writeComposerSafe` 已实现三阶抗拦截写入（Lexical `_commands` `CONTROLLED_TEXT_INSERTION_COMMAND` → 合成 `ClipboardEvent('paste')` / `InputEvent('beforeinput')` → `ed.focus() + execCommand('insertText')` + `activeElement` 实证校验），并在受阻时安全切回淡琥珀待确认态；
- 如需让第 3 阶兜底在 `strictInputFocus: 'on'` 下也零阻碍穿透，可在 `src/runtime/strict-input-focus.js:205-208` 暴露一次性短窗（`<= 150ms`）受控令牌接口供同源通道显式申请聚焦（绝不向任意页面脚本放宽焦点守卫）。

---

## 三、合入主控仓后的实机四态验收清单（Stage 4）

> 本实验分支严守隔离红线，**未执行本机热同步、未触碰本机 `config.json` 与宿主 `.db`**；合入主控仓并经 `install-manifest.cjs` 完成 0-DIFF 原子热同步后，请执行以下 4 项实机真验：

1. **宿主最新 DOM 探针**：运行 `node scripts/probe-host-compat.mjs --live`，确认 `brokenCritical=0`，并核查 Antigravity 最新版本是否已上线新的官方原生上下文指示控件及原生 `Compacting`（`正在压缩上下文`）瞬态节点的真实 `data-testid`；
2. **原生 `/compact` 三阶写入实机穿透**：在 `strictInputFocus='on'` 且超过 1000ms 无用户手势条件下，触发自动倒计时归零，验证 Lexical `_commands` / 合成 paste / Slash chip 点击 + 发送链路的真实实机命中率与 `beforePct → afterPct` 回落反馈；
3. **几何包含与 2x 局部特写实机核验**：实测贴靠 `.surface-composer-card` 上方 8px 的胶囊与交接微抽屉满足 `outerWidthDelta === 0`、0 穿框、与 `queued-messages-card` / `.ag-cs-dual-stage` / 雪景覆盖层 0 遮挡，并核验 `#context-card` 在 `vial`（宽）与 `bar`（窄）、Obsidian / Warm / Crystal / Alabaster 下 0 溢出；
4. **300Hz 性能健康体检**：运行 `profile-live-perf.mjs` 确认为 `HEALTHY`，确认 `performance` / `motionLevel='off'` 下 `[data-cg-reduced="1"]` 无毛玻璃闪屏与零泄漏。
