# Publishing with isolated Git history

How this repository was published without its original history, how pushes are
guarded, and how the pre-publication security review was done. The steps are
generic; adapt the names.

## 1. Why isolate history

An earlier prototype of this application was an export from a Palantir Foundry
Developer Console repository; the published project is its redesigned, recoded rebuild.
Deleting sensitive files in a new commit is not enough: every earlier
commit still contains them, and anyone with the history can read them. The original
history contained platform hostnames, OAuth client and resource identifiers, and
commits authored with an institutional email address.

Rule: **publish a history that never contained the sensitive data**, instead of trying
to clean a history that did.

## 2. Orphan branch workflow

An orphan branch has no parent commit, so it shares no history with any other branch.

```sh
# 1. Commit identity for this repository only (not --global).
git config user.email "<id>+<username>@users.noreply.github.com"

# 2. Start an orphan branch from the reviewed working tree.
#    `git checkout --orphan` keeps the current files staged;
#    (`git switch --orphan` would start from an empty tree instead).
git checkout --orphan hotel-operations-console

# 3. Stage exactly the reviewed files, excluding personal local edits.
git add -A -- . ':!.vscode/settings.json'

# 4. One clean initial commit.
git commit -m "Initial commit: ..."
```

Verify before publishing:

```sh
git rev-list --count hotel-operations-console            # 1
git log --format='%P' hotel-operations-console           # empty: no parent
git log --format='%ae %ce' hotel-operations-console      # noreply address only
git merge-base hotel-operations-console standalone       # no output, exit code 1: no shared history
```

The original branches and tags stay untouched in the local clone and are never pushed.

## 3. Remote configuration and push protection

Three layers, each catching what the previous one might miss:

| Layer | Setting | Protects against |
| --- | --- | --- |
| Push refspec | `git config remote.public.push refs/heads/hotel-operations-console:refs/heads/main` | A plain `git push public` publishing the current branch |
| No tags | `git config remote.public.tagOpt --no-tags`, and never `--tags` / `--follow-tags` | Original tags (which point at old commits) |
| `pre-push` hook | `scripts/git-hooks/pre-push-guard.sh` installed as `.git/hooks/pre-push` | `--all`, other branches, tags, deletions, shared history, wrong emails |

Hook configuration (local git config, never committed):

```sh
git config publish.public.source       hotel-operations-console
git config publish.public.target       main
git config publish.public.emailPattern '@users\.noreply\.github\.com$'
git config --add publish.public.forbiddenRef refs/heads/standalone
git config --add publish.public.forbiddenRef refs/heads/master
git config --add publish.public.forbiddenRef refs/heads/clean-main
git config --add publish.public.forbiddenRef refs/heads/hotel-operations-app
git config --add publish.public.forbiddenRef refs/tags/0.0.1
```

Test the guard without network access by feeding it what `git push` would send:

```sh
echo "refs/heads/master $(git rev-parse master) refs/heads/main 0000000000000000000000000000000000000000" \
  | .git/hooks/pre-push public <url>     # must be REJECTED
```

Hooks are local and can be skipped with `--no-verify`; never use it for this remote.
On GitHub, add branch protection on `main` (no force pushes, no deletion) as a
server-side layer.

## 4. Pre-publication security review

Run on exactly the files that will be published (`git ls-files -co --exclude-standard`),
not on the working directory (which also contains `node_modules`, `.venv`, `.env`).

| Check | Tool / method | Result at publication |
| --- | --- | --- |
| Secrets in files | gitleaks `dir` on the exported file set | no leaks |
| Secrets in history | gitleaks `git` over all refs; CI repeats it on every push | no leaks |
| Platform identifiers | grep for hostnames, resource IDs, OAuth client IDs | none in published files |
| Personal data | grep for institutional email, names; inspect commit metadata | only `example.com` test emails; noreply commit identity |
| Committed env files | `git ls-files` filter; CI job "Secret scan" | none (only `.env.example`, values empty) |
| Dependency licenses | lockfile + installed package metadata | browser bundle all MIT; see below |
| Provenance | compare each file with the original template and export | see below |

Gotcha found during the review: in Git Bash, `docker run -v ...:/scan` paths are
rewritten to Windows paths and the scan silently fails. Use `MSYS_NO_PATHCONV=1`, and
always check the scanner's exit code and summary line.

### Licenses

- Frontend runtime (shipped to browsers): React, React DOM, React Router, TanStack
  Query and their dependencies, all MIT.
- Backend runtime: MIT / BSD / Apache-2.0, except **psycopg (LGPL-3.0)**, used
  unmodified as a library. Publishing this source is unaffected; distributing a built
  image must keep the LGPL license text with it.
- Dev tooling (not shipped): permissive, plus axe-core (MPL-2.0) via the accessibility
  lint plugin.

### Provenance

| Origin | Files | Terms |
| --- | --- | --- |
| Palantir `@osdk/create-app` React template | build configs (`tsconfig*.json`, `eslint.config.mjs`, `prettier.config.js`, `.editorconfig`), `ErrorBoundary`, `Loading`, parts of `main.tsx` / `router.tsx` | Apache-2.0 (palantir/osdk-ts); attribution in `THIRD_PARTY_NOTICES.md` |
| Generated inside the source platform | The original UI (`Home.tsx`), stylesheet (`index.css`), helpers (`hotel.ts`), logo, and product notes | **Removed.** The interface was rewritten from its functional specification (`docs/PRODUCT.md`) with new components, styles, helpers, copy, and artwork, under a new product name. Verification: the only 6-line verbatim overlap with the removed files is the standard 4px spacing scale (`--space-1: 4px` … `--space-16: 64px`), a common convention; no reused product copy; colors and type generated by the author's MIT-licensed chic-app-style skill; shared CSS declarations are generic property/value pairs (e.g. `display: flex`). |
| Written during the migration and rewrite | backend, API layer, auth, frontend UI, Docker, CI, dev container, docs | Author's own work |

The earlier history that contained the platform-generated files is not part of the
published repository.

## 5. Publication checklist

- [ ] Security review above re-run on the final file set
- [ ] Orphan commit verified: 1 commit, no parent, noreply identity, no shared history
- [ ] Remote push refspec, no-tags, and `pre-push` guard configured and tested
- [ ] Target repository is private until ownership is confirmed
- [ ] Branch protection on `main` enabled after the first push
- [ ] CI green on the first push
