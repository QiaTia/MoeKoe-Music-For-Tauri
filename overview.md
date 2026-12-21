# v1.7.0 移植交付总览（Electron → Tauri）

> 分支 `feat/v1.7.0-port` ｜ 基线 v1.6.9 → 目标 v1.7.0 ｜ 版本已 bump 至 **1.7.0**

## 一、做了什么

把 old 仓库（原版 Electron）**v1.6.9 → v1.7.0** 的增量，适配进当前 Tauri 架构。核心增量是 3 个新特性 + player 系列改进 + 若干视图更新。

| 类别 | 内容 | 适配方式 |
|---|---|---|
| 组队活动 | `TeamEvent.vue` + `utils/teamEvent.js` + Library 入口 | 前端干净套用；后端 **rust-api 新增 5 个 `/team/*` 端点**；深链补 `teamcode` |
| 音频输出设备 | `player/AudioOutput.js` | 前端套用；`PlayerControl` 保留 **Tauri 守护**（WebView 不支持 setSinkId 时跳过） |
| 高潮点定位 | `player/ClimaxPoints.js` | 前端干净套用 |
| player 改进 | AudioController/LyricsHandler/MediaSession/ProgressBar/index | 前端干净套用 |
| 视图 | CloudDrive/Library/Lyrics/ContextMenu/settings | 前端套用（settings 新增 backgroundThrottling 项） |

## 二、关键决策

1. **三路合并**：`main` 是 v1.6.9 直系后代，用 `git diff v1.6.9 v1.7.0 -- src/ | git apply --3way`。14 文件干净套用，仅 `PlayerControl.vue` / `PlayerControl.scss` 三处冲突（与 mini-player 重叠），已手工合并。
2. **组队端点逐字移植**：Node `module/team_*.js` → `rust-api/src/modules.rs`。复用现有 `crypto_rsa_encrypt`（原始无填充 RSA）+ `signature_web`；**新增 `sign::signature_web_with_body`**（POST 带 body 签名），含绝对值对拍测试。token = `h5`+大写 hex，前缀 `moc.uoguk.59::`，固定 lite 公钥。
3. **主进程其余变更**（Chrome 扩展、HTML 托盘面板、macOS 状态栏歌词）在 Tauri 版已裁剪，**不移植**。
4. **`backgroundThrottling`**：Tauri v2 无对应 API，设置项保留 UI 但**暂不生效**（记录为已知限制）。

## 三、验证结果

- `rust-api`：`cargo check` ✅、`cargo test`（14 测试全过，含新增签名对拍）✅
- `src-tauri`：`cargo check` ✅
- 前端：`npm run build`（vite）✅
- 版本：package.json / tauri.conf.json / Cargo.toml 统一 1.7.0 ✅

## 四、已知限制 / 后续

- `backgroundThrottling` 设置暂不生效（Tauri 无 API）。
- 组队活动链路（前端→rust-api→酷狗 `/youth/v1/ut/*`）已实现并通过编译/单测，但**未做真机联调**（需登录态 cookie + 真实活动期）。
- 变更已 `git add` 暂存于 `feat/v1.7.0-port`，**未提交**——如需我提交/推送请告知。

---

# v1.7.3 移植记录

> 分支 `feat/v1.7.3` ｜ 基线 v1.7.2（`4dac953`）→ 上游 v1.7.3（`30f9fd5`，2026-12-12）｜ 本仓库移植提交 `2f932da` ｜ 版本 bump 至 **1.7.3**

## 一、已同步

| 类别 | 上游提交 | 内容 | 适配方式 |
|---|---|---|---|
| 本地歌词 | 6300469 | 同名 krc/lrc 歌词（优先级 krc > lrc）、格式徽章、UTF-8/UTF-16/GBK 解码 | `LyricsHandler.js` / `LocalMusicQueue.js` / `LocalMusic.vue` 本地未分叉，整文件覆盖；`PlayerControl.vue` 手工合 4 处 |
| 播放地址过期 | f24a985 | 缓存 `url` 超过 1 小时（`queryAt`）重新取链 | Queue 整文件覆盖；`PlayerControl.vue` 手工合 `isSongUrlExpired` + `resumePlayback`；**修复上游缺陷**：`onMounted` 恢复缓存处上游直接 `return` 会跳过播放模式/媒体会话初始化，改为仅跳过设 `audio.src` |
| 风控校验 | 6be8e5c | `riskVerify` 识别 `errcode`、取消验证时补 `ssaCode`；队列用 `isRiskError` 判定 | `riskVerify.js`、`OnlineMusicQueue.js` 整文件覆盖；`request.js` 已重写为 Tauri invoke 通道（`invokeWithRisk` 与新版契约等价），不改；`tests/unit/riskVerify.test.js` 1 条断言按新契约更新 |
| 阿拉伯语 | dcf6cf7 | `ar.json` 337 条 + i18n 注册 + 语言选项 | `ar.json`、`utils/i18n.js` 整文件覆盖；`settings.js` 手工加 `العربية` 选项 |
| 听歌识曲 | 6dc7067 | 音频输入权限错误提示、流清理 | `Recognize.vue` 覆盖后补回本地 `ensureHttps` 2 处；Electron 主进程 / preload / `createRequest.js` 的 ArrayBuffer 转换不适用（Tauri 二进制走独立 `recognize_audio` 命令）；`requestMicrophoneAccess` / `requestSystemAudioAccess` / `openMicrophoneSettings` 在 `tauriShim.js` 补降级实现（返回 true / noop，由 WebView 权限模型处理，拒绝时走 `NotAllowedError` 中文提示） |
| 版本号 | 30f9fd5 | 1.7.3 | `package.json`、`tauri.conf.json`、`Cargo.toml`、`Cargo.lock` 同步 |

## 二、跳过

- **插件市场 / 扩展管理**（cf9178c、2e3cbef，`ExtensionManager.vue` / `SettingsModal.vue` / `Settings.vue` / `utils.js`）：Tauri 版无 Chromium 扩展体系、设置页已屏蔽「插件」分节，跳过。
- **Electron 迷你播放器**（a1f2442，`electron/miniPlayer.js`、`mini-player.html`、`mini-player` 两个 i18n key、`minimizeToTrayWhenMiniPlayerOpen` 设置）：本地已有 Tauri 自研 `MiniPlayer.vue` + Rust 窗口命令，不照搬。
- **依赖升级**（da49f06）：vue-i18n ^10 暂不升 ^11；ws / kugoumusicapi / electron-builder 本地不存在。
- 文档 / CI / 锁文件类（032c86a、b548261、145efd8）：不适用。

## 三、验证

- `pnpm test`：22 文件 276 用例全部通过
- `pnpm build`：通过
- `src-tauri` `cargo check --offline`：通过

## 四、审阅后修复（2026-12-21）

| 级别 | 问题 | 处理 |
|---|---|---|
| P2 | `i18n.js` 沿用上游 `legacy:false` 但本地仍是 vue-i18n ^10，模板 14 处 `$t()` 依赖隐式的 `globalInjection` 默认值 | 显式加 `globalInjection: true` 锁定行为 |
| P2 | 识曲新增的 3 个权限 API 在 Tauri 兼容层缺失 | `tauriShim.js` 补安全降级（预检返回 true、设置页 noop） |
| P3 | `ar.json` 缺本地独有 key `ting-ge-shi-qu` / `shi-zhong-guan-bi`，反多 2 个 mini-player key | 补齐 + 清理，现与 zh-CN 的 335 个 key 完全对齐 |
| P0 | 本地 tag `v1.7.3` 曾指向上游 Electron 提交 `30f9fd5`（含 `electron/main.js`、无 `src-tauri`），直接推送会触发 release 拉错代码 | 已修正：删旧 tag → `git merge -s ours 30f9fd5` 补血缘 → 重打 annotated tag 到含全部修复的 HEAD |

### tag 修正结果（已完成）
- 修复先提交：`7c0b5f6`；血缘合并：`53b60e0`（`-s ours`，工作树未变，`30f9fd5` 已成为祖先）；tag `v1.7.3` → `d642c5c`（annotated）。
- 已验证 tag 内容：`package.json` 版本 1.7.3 + tauri 构建栈、含 `src-tauri`、无 `electron/` 目录、含本次 3 项修复。
- 复验命令：`git show v1.7.3:package.json`、`git ls-tree -d --name-only v1.7.3`。
- ⚠️ 推送 tag（`git push origin v1.7.3`）会触发 `release.yml` 构建发布，需单独确认后执行。
