# 发布流程（维护者）

> 这份是给改仓库的人看的。普通用户只需要 `git pull` + 重启 Antigravity，见 README 的「30 秒上手」。
> 里面的命令在本仓库发版时实际跑过，坑也实际踩过；没跑过的会标 `NOT RUN`。

## 一次发版要改的五处版本号

| 文件 | 位置 | 被谁检查 |
| --- | --- | --- |
| `package.json` | `version` | 基准 |
| `plugin.json` | `version` | m5 |
| `mcp-server.mjs` | `serverInfo.version` | m5 |
| `sidecars/studio/server.mjs` | `/api/health` 返回的 `version` | m5 |
| `CHANGELOG.md` | 首个 `## [x.y.z]` 标题 | m5 |

**五处必须同时改。** m5 要求它们全部等于 `package.json` 的 `version`；`## [Unreleased]` 会被跳过，所以 Unreleased 段可以留空、也可以留条目，不影响判定。漏改任意一处，`npm test` 直接红——这正是它的用途。

## 步骤

```bash
# 1. 改五处版本号（手工或脚本），并在 CHANGELOG 顶部加新段
#    ## [1.4.0] - YYYY-MM-DD

# 2. 如果改过生成物，先重新生成，否则 m8 / m16 会挂
npm run docs:review      # 改了任何专家提示词 → 必须重跑（约 55 秒）
npm run docs:catalog     # 改了目录 / 新增专家 → 必须重跑
npm run docs:rationale   # 改了台账 → 必须重跑

# 3. 全量测试
npm test                 # 期望 187/187

# 4. 提交并推送
git add -A && git commit -m "chore: release X.Y.Z ..." && git push origin main

# 4b. 推送后确认 CI 绿（推送即触发；4 个 job 约 1–2 分钟）
gh run list --workflow test.yml --limit 3
```

第 4b 步不是可选项：`.github/workflows/test.yml` 会在 `ubuntu-latest` 与 `windows-latest` × Node 20/22 上重跑一遍，README 顶部那枚 `test` 徽章就是它的结果。本机绿不等于 CI 绿——1.3.1 之前那次「干净克隆必红」就是本机一直绿、换个环境才暴露。CI 红了先修再打标签。

```bash
# 5. 打标签并推送（与历史一致：轻量标签）
git tag vX.Y.Z && git push origin vX.Y.Z

# 6. 建 GitHub Release，并设为 Latest
gh release create vX.Y.Z --title "vX.Y.Z" --notes-file <说明文件> --latest
```

第 6 步不做的话，仓库首页的「Latest」还挂着上一版——1.3.0 就踩过这个：tag 有了、Release 没有，访客看到的最新版是 v1.2.0。

## 7. 同步到插件目录（本机自用必做）

```powershell
pwsh scripts/sync-to-plugin.ps1 -Backup
```

发布只改了仓库，**宿主读的是 `~/.gemini/config/plugins/agy-agency-agents`**。不同步的结果是仓库 442 位、面板仍是 413 位，而 `npm test` 全绿——两边都不报错，只是你看到的永远是旧版。这个脚本做完会自检四件事：版本号、manifest 描述、`listExperts()` 的专家数、每个 prompt 文件都在副本里。任一项不符直接非零退出。

## 发布说明写什么

按 `v1.2.0` 起的体例，六段固定：

1. `# X.Y.Z (日期)`
2. 全量历史链接 + 与上一版的 compare 链接
3. **安装 / 更新**：拉到插件目录、重启 Antigravity；说明复制安装没有 `.git`、要先备份再克隆；说明自定义专家与渠道在 `~/.gemini/config/agy-agency-agents-data`，换插件目录不会丢
4. `### Added`
5. `### Changed`
6. `### Known limits` —— **必写**

`Known limits` 至少要覆盖三条：这轮测试**覆盖了谁、没覆盖谁**；哪些失败是**没修好**（而不是「已记录」）；评分**是不是单人、有没有盲评仲裁**。

> 规矩：除非有前后对照的实测数字，不要写「已修复」。1.3.0 里那四条条款改写就没守住，发布记录写的是「改写了、三处仍原样复现」，不是「修好了」。

## 发版时容易踩的坑

| 坑 | 现象 | 处置 |
| --- | --- | --- |
| 版本号只改了四处 | m5 红 | `git grep -n '<旧版本号>'` 定位漏掉的那处；1.3.0 时漏的正是 `CHANGELOG` 那一处，先补上才跑测试，所以没让它真红 |
| `CHANGELOG` 用 `### Added` 当锚点做插入 | 命中四个历史段，一次加出几十行 | 用 `## [Unreleased]` 段做锚点，并先确认只有一处 |
| `CHANGELOG.md` 是 CRLF | 正则 `## [Unreleased]\n` 匹配 0 次 | 用 `/^## \[Unreleased\]\r?\n/m` |
| 改了总数但漏了 SVG 或名册 | m12 / m16 红 | 四处 SVG + 两份 README + `EXPERT_CATALOG*` 一起改；总数与轮次拆分由台账推导，不手写散文 |
| 改了专家提示词没重跑导出 | m8 红（要读生成后的 v3 文档） | `npm run docs:review` |
| PowerShell 里 `git push` 退出码看着是 1 | 实际已成功（stderr 被当成错误） | 看 `xxxx..yyyy  main -> main` 这行，或比对 `git rev-parse HEAD` 与 `origin/main` |
| 在 PowerShell 里用 `node -e` 跑含正则 / 反引号的代码 | 引号被吞、报 `Missing type name after '['` | 写成 `.mjs` 文件再 `node <file>` |
| 用脚本改测试数，只替换了第一个数字 | 写成 `122/120`（应为 `122/122`），左右两边都不对，连着三版没人发现 | 改完 `git grep` 一遍旧数字；`X/X` 形态要么两个都改，要么写成 `127/127` 这种两侧相同的 |
| 本机 118/118，干净克隆却红 | `core.autocrlf` 把生成文档检出成 CRLF，m16 做字节比对就挂（8 项全红） | 测试读文件时把 `\r\n` 归一为 `\n`，并用 `.gitattributes`（`* text=auto eol=lf`）钉住检出换行；发版前从干净克隆跑一次（见下方清单） |

## 发布前自检清单

- [ ] `npm test` 187/187
- [ ] **在干净克隆里再跑一次**：`git clone <repo> $env:TEMP\check`，然后 `cd $env:TEMP\check; npm test`。本机绿不等于提交状态绿——本仓库就因为 CRLF 检出在克隆里红过一次
- [ ] 五处版本号一致
- [ ] 中英 README 的内部锚点与文件链接零失效（m21 已自动检查，红了先修链接，不要改测试）
- [ ] `docs/tests/` 里的报告都被 README 链到
- [ ] 计数（专家数 / 新增数 / 台账总数 / 部门数 / 专家团数）全部一致，且 `docs/REWRITE-RATIONALE.md` 是重新生成的（m28 会读回它的三个数字）
- [ ] 案例本已按版本入库：`docs/tests/cases/<batch>/v<N>/` 有 `MANIFEST.json`，且报告里写明了用的哪一版（m29 自动检查）