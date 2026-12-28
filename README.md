# github-actions-ci-lab

用一个小型 React 前端项目验证 GitHub Actions CI 流水线。详细验证过程与结论见后续提交的 `VERIFICATION.md`。

> 当前验证进展：核心 CI、依赖缓存、并发取消与 PR 门禁已完成实测。

## 技术栈

- Vite + React + TypeScript
- pnpm 9.9.0（由 `packageManager` 固定）
- ESLint + typescript-eslint
- Vitest + Testing Library

## 本地命令

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## 目录

```text
.github/workflows/ci.yml   # GitHub Actions CI 配置
src/                       # 待办清单前端源码与测试
```
