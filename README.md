# github-actions-ci-lab

用一个小型 React 待办应用，在 GitHub 上实测文章 [《GitHub Actions 从零上手：编写你的第一条自动化检查（Lint / Typecheck / Test）流水线》](https://blog.smileya.cn/post/github-actions-quickstart-ci-pipeline) 中的核心 CI 流程。

- 逐项实测结果与证据：[VERIFICATION.md](./VERIFICATION.md)
- Actions 运行页面：<https://github.com/smile159/github-actions-ci-lab/actions>
- 文章原版 CI 配置保留在标签 `article-baseline`

## 技术栈

- Vite + React + TypeScript
- pnpm 9.9.0（由 `packageManager` 固定）
- ESLint + typescript-eslint
- Vitest + Testing Library + jsdom

## 本地命令

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## CI 流水线

`.github/workflows/ci.yml` 包含三个 Job：

| Job | 作用 | 是否必检 |
| --- | --- | --- |
| `Detect code changes` | PR 中判断是否只有 Markdown/`docs/` 变更；push 和手动触发默认按代码变更处理 | 否 |
| `Lint & Typecheck` | `pnpm lint` + `pnpm typecheck` | 是 |
| `Unit Tests` | `pnpm test`（`vitest run`） | 是 |

- 普通代码 PR、push 到 `main`、`workflow_dispatch`：三个 Job 都会执行。
- 纯文档 PR：`Detect code changes` 返回 `code=false`，两个必检 Job 被跳过并上报成功，PR 不会被卡住。
- 仓库 `main` 分支已启用 `protect-main` 规则集：必须通过 PR 合并（Required approvals = 0），且 `Lint & Typecheck`、`Unit Tests` 必须通过。
- 默认 `GITHUB_TOKEN` 设为只读；`Detect code changes` Job 单独申请了 `pull-requests: read` 供路径过滤使用。

## 目录

```text
.github/workflows/ci.yml   # GitHub Actions CI 配置
src/                       # 待办清单前端源码与测试
VERIFICATION.md            # 逐项验证记录
```
