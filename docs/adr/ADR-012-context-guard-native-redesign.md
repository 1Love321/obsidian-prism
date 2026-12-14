# ADR-012: `Ch24 contextGuard` 四模块原生重塑、`contextGuardMode` 与 `96 KB` 预算调整

- **状态 / Status**: Accepted（`v1.1.0` Context Guard 原生重塑波次正式落地，取代已清理草案）
- **守护铁律**: [`.github/ARCHITECTURE.md`](../../.github/ARCHITECTURE.md) 铁律 ② ③ ④ ⑨ · **门禁**: [`bundle-budget.test.mjs`](../../test/gates/bundle-budget.test.mjs) / [`architecture-fitness.test.mjs`](../../test/gates/architecture-fitness.test.mjs)

## 背景 / Context
早期 `Ch24 contextGuard` 单块实现在 `64 KB`（`65,536 B`）静态预算内难以兼顾可读性、11 语种完整词典（[ADR-010](./ADR-010-11-locales-gate-admission.md)）与原生队列/提醒交互；同时单文件膨胀会逼近 Law 2 模块规模红线并诱发反可读性混淆（违反 [ADR-008](./ADR-008-budget-headroom-and-anti-obfuscation.md)）。

## 决策 / Decision
1. **四模块职责拆分**：在唯一真相源 [`channel-specs.cjs`](../../src/channels/channel-specs.cjs) 与 [`builders-ch23-ch24.cjs`](../../src/channels/builders-ch23-ch24.cjs) 中将 `Ch24` 按顺序拆分为 [`context-guard-i18n.js`](../../vendor/context-guard/context-guard-i18n.js)、[`context-guard-ui.js`](../../vendor/context-guard/context-guard-ui.js)、[`context-guard-shield.js`](../../vendor/context-guard/context-guard-shield.js)、[`context-guard-client.js`](../../vendor/context-guard/context-guard-client.js)，4 文件全部严格满足 Law 2（`<= 800 行 / <= 40,960 B`）及零单字母混淆。
2. **11 语种统一与 `contextGuardMode` 单源契约**：
   - 在 [`schema.cjs`](../../src/config/schema.cjs)、[`config.example.json`](../../config.example.json)、Windows [`CdpClient.cs`](../../installer/common/CdpClient.cs)、macOS [`CdpClient.swift`](../../installer/macos/Common/CdpClient.swift) 及 Prism Dock 11 语种词典同步维护 `contextGuardMode`（`auto` | `notify`，默认 `auto`，`dockOnly: true`，历史值 `'confirm'` 兼容迁移为 `'notify'`），并接入 `configKeys` / `bootCfg` / `cfgSig` 与 [`channel-coordinator.mjs`](../../src/daemon/channel-coordinator.mjs) 热同步签名。
   - 移除 Dock `context-guard` 卡片标题的过时 `Beta` 徽章，与 `compactThreshold` 并列呈现两档触发策略控件。
3. **通道预算校准**：`Ch24 budgetBytes` 由 `64 KB`（`65,536 B`）调整至 `96 KB`（`98,304 B`）；当前实测 `zh-CN` 编译载荷 `88,522 B`（`en` `88,516 B`），保留 `9,782 B`（~`10.0%`）余量。
4. **不可放宽底线**：`contextGuard: 'off'` 仍严格保持 `0 B` 编译 / `0` 注入 / `0` 常驻内存；`Ch1` 首屏载荷 `0 B` 影响且严守 `< 450,000 B`；零 `innerHTML`、零 `:has(` 与 11 语种非 CJK 零汉字红线不变。

## 为什么绝不能改回去 / Why Never Revert
四模块拆分与匹配的 `96 KB` 预算既消除了逼迫代码退化为单字母混淆的压力，又通过 `contextGuardMode` 单源契约与关态 `0 B` 保障，使上下文临界守护成为可按需卸载的正式原生能力。
