# Contributing to CareerConnect

Thank you for contributing to CareerConnect!

## Local Setup
1. Install Node.js 20+ (LTS recommended).
2. Run `npm install`.
3. Start the dev server: `npm run dev` (or double-click `START_WEBSITE.bat` on Windows).

## Pull Request Workflow
1. Branch from `main` using a descriptive prefix (`feat/...`, `fix/...`, `test/...`, `docs/...`, `perf/...`, `chore/...`).
2. Keep commits atomic and focused on one logical change.
3. Run all verification checks before opening a PR:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```
4. Open a PR against `main` summarizing the problem, solution, and verification output.

## Optional GitHub Actions CI Setup
Because default `gh` tokens exclude the `workflow` OAuth scope, `.github/workflows/ci.yml` can be added after running:
```bash
gh auth refresh -s workflow
```
Suggested steps: `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` on Node 22.
