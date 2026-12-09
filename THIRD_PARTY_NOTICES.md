# Third-party notices

## @osdk/create-app React template (Apache License 2.0)

The frontend was originally scaffolded from the OSDK React application template
published by Palantir Technologies in the `palantir/osdk-ts` repository
(`@osdk/create-app`, template `osdk-react-app`), licensed under the Apache License,
Version 2.0: https://www.apache.org/licenses/LICENSE-2.0

Files that remain from, or are adapted from, that template:

- `frontend/tsconfig.json`, `frontend/tsconfig.node.json`
- `frontend/eslint.config.mjs`, `frontend/prettier.config.js`, `.editorconfig`
- `frontend/src/components/ErrorBoundary.tsx`, `frontend/src/components/ErrorBoundary.module.css`
- `frontend/src/components/Loading.tsx`
- `frontend/src/main.tsx`, `frontend/src/router.tsx` (adapted)

All Palantir Foundry–specific code (OSDK client, OAuth, generated SDK, platform
configuration) has been removed. "Palantir" and "Foundry" are trademarks of their owner
and are used here only to describe the project's origin.

## Dependencies

npm and Python dependencies are installed from public registries under their own
licenses; see `frontend/package-lock.json` and `backend/uv.lock`. Notably, `psycopg`
is LGPL-3.0 and is used unmodified as a library.
