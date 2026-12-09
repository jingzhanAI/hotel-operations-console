# Reusable engineering patterns

Patterns from this project that transfer to other repositories, written as short
recipes (context → practice → check). Suitable for a personal skills/playbook
repository.

## Migration

### 1. Adapter layer for a platform swap
- **Context:** replacing a vendor SDK (here: Palantir OSDK hooks) under a large UI.
- **Practice:** write new hooks/clients that return the *same shape* as the old ones;
  change call sites only.
- **Check:** UI rendering code diff is limited to imports and hook calls.

### 2. Centralize business rules
- **Context:** rules previously embedded in client-side query filters.
- **Practice:** one server module returns query expressions; every endpoint that needs
  the rule (list, count) reuses it.
- **Check:** tests pin boundary cases (inclusive start, exclusive end).

### 3. Phase the migration, commit per phase
- Clean secrets → backend → data layer → packaging → auth → CI. Each phase leaves the
  app verifiable and is one reviewable commit.

## Security

### 4. Fail closed on missing secrets
- App refuses to start without its signing key; Compose uses `${VAR:?message}`.
- No default passwords; demo accounts only when explicitly requested.

### 5. Idempotent secret bootstrap
- Script creates `.env` from `.env.example` only if absent, prefers injected secrets
  (CI / Codespaces), generates the rest, sets mode 600, never prints values.
- **Check:** run twice (unchanged), with injected secrets (used), with a weak secret
  (refused).

### 6. Defense in depth against committed secrets
- `.gitignore` → CI check for tracked env files → gitleaks over full history → secret
  stores (Codespaces/Actions secrets) instead of files.

### 7. Cookie sessions behind proxies
- JWT in an httpOnly, SameSite=Lax cookie with a narrow `Path`; `Secure` driven by
  configuration (true whenever served over HTTPS).
- Serve UI and API from one origin through a reverse proxy, so no CORS and the cookie
  stays first-party (works locally, in Docker, and on forwarded-port platforms).

### 8. Publish isolated history
- Orphan branch with one reviewed commit and a noreply identity, configured per
  repository; original history stays local.
- Push refspec + no tags + `pre-push` guard driven by git config
  (`scripts/git-hooks/pre-push-guard.sh`).
- **Check:** feed forbidden ref updates to the hook and confirm rejection.

### 9. Supply-chain hygiene
- Pin actions to commit SHAs, container tools to digests, CLIs to exact versions.
- Prefer releases at least 14 days old; mirror that with a Dependabot `cooldown`.

### 10. Review what you publish, not what you have
- Export the exact publish set (`git ls-files -co --exclude-standard`) and scan that.
- Always confirm a scanner actually ran (exit code + summary line).

## Testing

### 11. Tests that resemble production
- Enable SQLite foreign keys in tests; run migrations up → down → up on the real
  database in CI; add one browser end-to-end test for login flows.

### 12. Prove the regression test
- Reintroduce the bug, watch the test fail, restore the fix.

### 13. One smoke test everywhere
- A single script (`scripts/smoke-test.sh`) used locally, in CI, and in cloud dev
  environments; verified to fail when credentials are wrong.

### 14. Simulate the target platform before using it
- Reproduce the platform's constraints locally: HTTPS reverse proxy with the
  platform's hostname pattern, `Host` header checks, Secure cookies.

## Development environments

### 15. Dev container as the toolchain contract
- Base image + features pinned to major versions matching project pins
  (`.python-version`, `.nvmrc`, CI tool versions).
- `postCreateCommand` prepares (env file, locked dependencies) but starts nothing.
- Platform-specific behavior behind an environment flag (`CODESPACES=true`) so local
  workflows stay unchanged.

### 16. Override files instead of edits
- `docker-compose.dev.yml` adds development-only behavior (published DB port) without
  touching the production Compose file.
