# GitHub Actions CI 验证记录

- 验证日期：2026-12-28
- 验证仓库：<https://github.com/smile159/github-actions-ci-lab>（公开仓库）
- 参考文章：[GitHub Actions 从零上手：编写你的第一条自动化检查（Lint / Typecheck / Test）流水线](https://blog.smileya.cn/post/github-actions-quickstart-ci-pipeline)
- 验证方式：使用一个 Vite + React + TypeScript + pnpm 前端项目，在 GitHub 真实仓库中推送代码、创建 PR、触发手动运行并观察 Actions 结果与日志。
- 文章原版流水线保留在标签 [`article-baseline`](https://github.com/smile159/github-actions-ci-lab/tree/article-baseline)；`main` 在复现文档 PR 被卡住的问题后，合入了修复版 CI。

## 结论总览

| 编号 | 验证项 | 结论 | 关键证据 |
| --- | --- | --- | --- |
| F1 | 两个 Job 并行执行，分别完成 Lint/Typecheck 与单元测试 | 证实 | [首次运行 52236228974](https://github.com/smile159/github-actions-ci-lab/actions/runs/52236228974) |
| F2 | `push main`、PR、`workflow_dispatch` 触发；功能分支纯 push 不触发 | 证实 | 见下方触发矩阵 |
| F3 | Node 22 + pnpm 9.9.0 + `--frozen-lockfile` | 证实 | 运行日志 |
| F4 | `actions/setup-node` 的 pnpm 依赖缓存 | 机制证实；绝对耗时仅参考 | [二次运行 52246185518](https://github.com/smile159/github-actions-ci-lab/actions/runs/52246185518) |
| F5 | `concurrency` 连续推送取消旧运行 | 证实 | 取消 [52247430096](https://github.com/smile159/github-actions-ci-lab/actions/runs/52247430096)，保留 [52247445070](https://github.com/smile159/github-actions-ci-lab/actions/runs/52247445070) |
| F6 | 必检项失败阻止合并，修复后可以合并 | 证实 | [PR #1](https://github.com/smile159/github-actions-ci-lab/pull/1) |
| F7 | `paths-ignore` 跳过纯文档 PR，并导致必检项一直等待 | 证实 | [PR #2](https://github.com/smile159/github-actions-ci-lab/pull/2) 修复前状态 |
| F8 | 修复纯文档 PR 被必检项卡住；第三方 Action 锁定完整 SHA | 证实 | [PR #3](https://github.com/smile159/github-actions-ci-lab/pull/3)、[运行 52258757205](https://github.com/smile159/github-actions-ci-lab/actions/runs/52258757205) |
| F9 | 默认 Token 只读基线与最小权限 | 配置核对 + 运行通过（未做越权 403 实验） | 仓库设置 API、全部运行 |

## F1. 两个 Job 并行与职责

初始 `.github/workflows/ci.yml` 与文章模板一致，包含：

- `quality`，显示名 `Lint & Typecheck`：checkout → setup pnpm → setup Node.js（`22`、`cache: pnpm`）→ `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm typecheck`
- `test`，显示名 `Unit Tests`：checkout → setup pnpm → setup Node.js（同上）→ `pnpm install --frozen-lockfile` → `pnpm test`

首次推送到 `main` 后，运行 [#52236228974](https://github.com/smile159/github-actions-ci-lab/actions/runs/52236228974) 结果：

- `Lint & Typecheck`：成功，06:02:53 → 06:03:09，Runner `GitHub Actions 1000000003`
  - `Run linter`、`Run typecheck` 均成功
- `Unit Tests`：成功，06:02:52 → 06:03:04，Runner `GitHub Actions 1000000004`
  - `Run test suite` 成功，日志中 Vitest 输出 `Test Files 1 passed (1)`
- 两个 Job 启动时间只差约 1 秒，运行在不同 Runner 上，互不依赖，验证了默认并行与机器隔离。

在 PR #1 中故意保留失败测试时，`Lint & Typecheck` 与 `Unit Tests` 分别给出成功/失败两种不同结果，说明拆分后可以独立定位问题。

## F2. 触发方式

| 场景 | 是否触发 | 证据 |
| --- | --- | --- |
| push 到 `main` | 触发 | [#52236228974](https://github.com/smile159/github-actions-ci-lab/actions/runs/52236228974)（初始）、[#52258883638](https://github.com/smile159/github-actions-ci-lab/actions/runs/52258883638)（修复后） |
| 开 PR 到 `main` | 触发 | PR #1 的运行 [#52246969229](https://github.com/smile159/github-actions-ci-lab/actions/runs/52246969229) 等 |
| `workflow_dispatch` 手动触发 | 触发 | 原版配置 [#52246185518](https://github.com/smile159/github-actions-ci-lab/actions/runs/52246185518)；修复后配置 [#52259007828](https://github.com/smile159/github-actions-ci-lab/actions/runs/52259007828) |
| 功能分支只 push、尚未开 PR | 不触发 | 推送 `feat/clear-completed` 后查询运行列表为空；创建 PR #1 后才出现 `pull_request` 运行 |

修复后的配置在 `workflow_dispatch` 下同样正常：`Detect code changes` 走非 PR 默认分支，随后 `Lint & Typecheck` 与 `Unit Tests` 并行运行并成功。

## F3. 运行环境与冻结锁文件

- `package.json` 中固定 `"packageManager": "pnpm@9.9.0"`，提交 `pnpm-lock.yaml`，`.nvmrc` 为 `22`。
- CI 日志显示 `node: v22.24.0`；`Setup pnpm` 步骤日志显示 `+ pnpm 9.9.0 (12.31.0 is available)`，确认由 `packageManager` 自动选择版本。
- 两个 Job 均执行 `pnpm install --frozen-lockfile` 且安装成功，运行后锁文件没有变化。

> 本地开发环境 Node 为 `v22.13.1`，为了本地也能运行，`jsdom` 固定在 `29.1.1`；CI 使用最新 Node 22（`v22.24.0`），两者都能通过同一把锁文件安装。

## F4. 依赖缓存

日志中的缓存 Key：

```text
node-cache-Linux-x64-pnpm-80397218915e0e1f129edc150e0a26777eb1212bad1d8bc191eabb57af0d19fd
```

- 首次运行 [#52236228974](https://github.com/smile159/github-actions-ci-lab/actions/runs/52236228974)：未命中缓存，结束时保存缓存；`Install dependencies` 日志耗时为 quality `Done in 2.2s`、test `Done in 1.4s`。
- 手动触发第二次运行 [#52246185518](https://github.com/smile159/github-actions-ci-lab/actions/runs/52246185518)：两个 Job 均出现
  - `Cache restored from key: node-cache-Linux-x64-pnpm-...`
  - `Install dependencies` 日志耗时降为 quality `Done in 1.1s`、test `Done in 1.0s`，API 步骤时长均约 1 秒。
- 缓存按 `pnpm-lock.yaml` 哈希命中；后续 PR 运行（如 #52258470292）也持续命中同一把 Key。

结论：缓存机制和复用效果成立。文章中的“40 秒缩短到 5 秒以内”属于示例经验值；本项目依赖少，实测是约 2.2 秒降到 1.1 秒，没有复现出相同幅度的绝对值。

## F5. 并发自动取消

在 PR #1 上连续快速推送两个空提交：

```text
提交 A：5969d24  chore: concurrency probe A
提交 B：896b5ef  chore: concurrency probe B
```

结果：

- A 触发的运行 [#52247430096](https://github.com/smile159/github-actions-ci-lab/actions/runs/52247430096)：创建于 07:23:57，状态 `cancelled`，约 9 秒后被取消。
- B 触发的运行 [#52247445070](https://github.com/smile159/github-actions-ci-lab/actions/runs/52247445070)：创建于 07:24:03，正常执行并完成（因当时故意保留的失败测试而 `failure`）。

结论：`concurrency.group` 与 `cancel-in-progress: true` 生效；取消是协作式的，存在几秒延迟，不是字面意义上的“瞬间终止”。两次推送间隔必须足够短，旧运行已经结束时就不会再被取消。

## F6. 必检项与合并门禁

用户手动创建并启用规则集 `protect-main`（Enforcement status = Active）：

- Target branches：默认分支（`main`）
- Bypass list：空
- Rules：`deletion`、`non_fast_forward`、`pull_request`（`required_approving_review_count: 0`）、`required_status_checks`（`Lint & Typecheck`、`Unit Tests`，不要求分支始终最新）

> 第一次保存时 `Enforcement status` 为 `Disabled`，此时失败的 PR #1 仍显示 `mergeable=MERGEABLE`（状态 `UNSTABLE`）；改为 `Active` 后立即变成 `BLOCKED`。这说明只保存规则但不禁用/启用状态，门禁不会生效。

PR #1 的验证过程：

1. 提交 `4dfadee`、`5ca18fc`、`20ba7bd`、`896b5ef` 时，`Unit Tests` 失败、`Lint & Typecheck` 成功；规则集生效后 PR 状态为 **`mergeStateStatus=BLOCKED`**、`mergeable=MERGEABLE`，无法合并。
2. 修复提交 `4237d1f` 后，运行 [#52257945067](https://github.com/smile159/github-actions-ci-lab/actions/runs/52257945067) 中两个必检项均成功，PR 状态变为 **`mergeStateStatus=CLEAN`**。
3. 使用 squash 合并 PR #1，合并提交 `90523ba`；合并后 `main` 的 push 运行 [#52258066011](https://github.com/smile159/github-actions-ci-lab/actions/runs/52258066011) 成功。

## F7. `paths-ignore` 跳过纯文档 PR 及其副作用

[PR #2](https://github.com/smile159/github-actions-ci-lab/pull/2) 只修改了根目录的 `README.md`（提交 `20980a6`），使用 `article-baseline` 原版配置（`pull_request.paths-ignore: ["**.md", "docs/**"]`）。

观察结果：

- 未触发任何 CI 运行（查询该分支的 Actions 运行列表为空）。
- 但规则集仍在等待 `Lint & Typecheck` 和 `Unit Tests`，PR 的 `statusCheckRollup` 为空（0 个检查），`mergeStateStatus=BLOCKED`。
- 文章提到的“纯文档 PR 因为永远不触发检查而卡在 Waiting for status to be reported”得到复现。

## F8. 纯文档 PR 被卡住的修复与第三方 Action 锁定 SHA

修复方案（[PR #3](https://github.com/smile159/github-actions-ci-lab/pull/3)，提交 `2b41da1`，合并提交 `ba55db7`）：

1. 去掉 `pull_request.paths-ignore`，让所有 PR 都触发工作流。
2. 新增 `Detect code changes` Job：
   - PR 事件：checkout 后使用 `dorny/paths-filter` 判断变更；只有 Markdown（`**/*.md`）或 `docs/**` 时输出 `code=false`，其余输出 `code=true`。
   - 非 PR 事件（push、`workflow_dispatch`）：不调用路径过滤，直接输出 `code=true`。
3. `Lint & Typecheck` 与 `Unit Tests` 声明 `needs: changes`，并设置：
   - `if: needs.changes.outputs.code == 'true' || github.event_name != 'pull_request'`
   - 纯文档 PR 时两个必检 Job 变成 `skipped`。
4. `dorny/paths-filter` 按文章建议锁定完整 40 位 SHA（不是 `@v4` 标签）：
   `dorny/paths-filter@ceb8a2b8f2d89434be7ff52d3de7ec3738c5cc9d`（v4.0.3）。

验证结果：

- PR #3 自身修改了 `.github/workflows/ci.yml`，运行 [#52258470292](https://github.com/smile159/github-actions-ci-lab/actions/runs/52258470292) 成功：
  - `Detect code changes` 日志：`Detected 1 changed files`、`.github/workflows/ci.yml`、`Filter code = true`
  - `Lint & Typecheck`、`Unit Tests` 均成功，PR 状态 `CLEAN`，合并成功。
- 随后在原来的文档 PR #2 上追加空提交 `5b27de8`，使它在新的 `main` 基线上重新触发，运行 [#52258757205](https://github.com/smile159/github-actions-ci-lab/actions/runs/52258757205) 成功：
  - `Detect code changes` 日志：`[modified] README.md`、`Detected 1 changed files`、`Filter code = false`、`Matching files: none`
  - `Lint & Typecheck`：`skipped`
  - `Unit Tests`：`skipped`
  - PR 的检查汇总中，两个必检项均显示 `SKIPPED`，`mergeStateStatus=CLEAN`，PR #2 正常合并（合并提交 `52f9684`）。
- 合并后的 `main` push 运行 [#52258883638](https://github.com/smile159/github-actions-ci-lab/actions/runs/52258883638) 中三个 Job 全部成功，两个必检 Job 启动时间同为 08:41:57。

关键细节：

- v4 版 `paths-filter` 使用否定模式时，必须显式设置 `predicate-quantifier: "some-with-excludes"`，否则默认 `some` 不会按“排除”语义处理 `!` 规则。
- `dorny/paths-filter` 在 PR 事件中需要读取 PR 信息，因此在 `changes` Job 上单独声明了 `pull-requests: read`；由于 Job 级 `permissions` 会覆盖顶层 `permissions`，该 Job 同时写了 `contents: read`（checkout 需要）。顶层仍保持 `contents: read`，`Lint & Typecheck` 与 `Unit Tests` 没有额外权限。
- 此方案下，被 `if` 跳过的必检 Job 在 GitHub 中上报为 `SKIPPED`，规则集将其视为已通过，因此文档 PR 可以合并。

## F9. 默认 Token 只读基线

通过仓库设置 API 查询到：

```json
{"default_workflow_permissions":"read","can_approve_pull_request_reviews":false}
```

- 工作流顶层保留 `permissions: contents: read`。
- 全部验证运行在只读默认权限下完成，没有使用写 Token；唯一额外权限是 `changes` Job 的 `pull-requests: read`。
- 本次没有执行“只读 Token 写 PR 评论返回 403”的越权负向实验，因此只把它记为配置核对与运行验证。

## 本次未专项验证的内容

- `timeout-minutes`（5/10/15 分钟）保留在配置中，但没有做挂起超时的负向实验。
- 未测试 `--frozen-lockfile` 在锁文件失配时的报错；只验证了正常安装成功。
- 未测试直接 push `main` 是否会被规则集拒绝（所有改动均通过 PR 完成）。
- 未测试 `paths-filter` 排除规则之外的其他边界文件组合（例如同时修改文档和代码），但代码文件 PR #3 与纯文档 PR #2 两个方向均已覆盖。
- 其他 CI 平台、Go/Python 示例、`actionlint`、`act`/Docker 不在本次范围内。

## 与文章描述或当前 GitHub 行为的差异

1. **文章里的 Action 主版本标签已出现弃用告警**
   - 使用 `actions/checkout@v4`、`actions/setup-node@v4`、`pnpm/action-setup@v4` 时，每次运行都会出现注解：`Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24...`。
   - 当前仍可成功执行，但会持续产生告警；生产使用建议升级到这些 Action 的当前主版本（本次为了忠实复现文章模板，没有升级）。

2. **pnpm 在 CI 环境中的冻结锁文件行为**
   - 本机 pnpm 9.9.0 的 `pnpm install --help` 显示 `--frozen-lockfile` “is on by default in CI environments”。
   - 因此显式写 `--frozen-lockfile` 主要价值是明确意图；文章称它“比普通安装更快”本次未做对照基准，不能确认。

3. **缓存提速数值**
   - 缓存命中真实发生，但本项目从约 2.2 秒降到 1.1 秒，文章中的 40 秒→5 秒是规模相关示例，不应作为固定承诺。

4. **“立刻取消”是近似说法**
   - 新运行进入并发组后旧运行才被取消；本次观察到约 9 秒的取消延迟，且连续推送需要足够快，否则旧运行可能在取消前已经结束。

5. **修复 `paths-ignore` 需要额外权限与新版 Action 的配置**
   - 文章建议用 `dorny/paths-filter` 返回绿灯，但未提及 `pull-requests: read` 权限、Job 级权限覆盖顶层权限、以及 v4 的 `predicate-quantifier` 配置；这些都在 PR #3 中实测补齐。

## 关键链接

- 仓库：<https://github.com/smile159/github-actions-ci-lab>
- 规则集：<https://github.com/smile159/github-actions-ci-lab/settings/rules>
- PR #1（并发取消、失败门禁、修复合并）：<https://github.com/smile159/github-actions-ci-lab/pull/1>
- PR #2（纯文档 PR 先被卡住、修复后可合并）：<https://github.com/smile159/github-actions-ci-lab/pull/2>
- PR #3（CI 修复）：<https://github.com/smile159/github-actions-ci-lab/pull/3>
