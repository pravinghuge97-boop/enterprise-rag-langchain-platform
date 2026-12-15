# Security Audit and Remediation

## Scope and method

This review examined the tracked application source, startup/configuration files,
dependency manifests and lockfiles, repository history, and the reported commit
`bf974a91cf1ab6d803a5de4416f5c7ab13a16a7c`. Review was static: no repository
scripts, builds, application code, or dependencies were executed or installed
during the audit. The local `.env` file was not opened.

The reported commit is the current remote `main` tip. Its parent,
`a69ce6f3412b258bb2b535def0b6c9fe81fcb696`, is the reviewed clean baseline.
The cleanup branch is based on the reported commit so that it can remove its
changes without rewriting shared history.

## Findings

| Severity | Finding | Evidence | Status |
|---|---|---|---|
| HIGH | Import-time Python loader retrieved Ethereum transaction data, decoded it as JavaScript, wrote a temporary script, and launched Node. `rag_flow/main.py` imported the loader. | `rag_flow/utils/session.py` lines 17-72 and `rag_flow/main.py` lines 1-2 in the reported commit | Removed from the cleanup branch; `rag_flow/main.py` restored from the clean parent. |
| HIGH | Obfuscated JavaScript was added to the frontend startup and configuration path. `npm run dev`, `npm run build`, and the frontend Docker build invoked `node init`. | `frontend/init`, `frontend/package.json` lines 6-7, and injected code in `frontend/postcss.config.js`, `frontend/tailwind.config.js`, and `frontend/vite.config.js` | Removed by restoring the affected files from the clean parent and deleting `frontend/init`. |
| MEDIUM | The reported commit removed `.env` and `.env.*` ignore rules and added an ignore rule for `config.bat`, weakening protection and obscuring an unexpected file name. | `.gitignore` diff in the reported commit | Clean ignore rules restored. No tracked `.env` file was found in the reviewed history; the local `.env` was not inspected. |
| HIGH / MODERATE | `npm audit` identified vulnerable React Router, Vite, and transitive frontend dependencies, including open-redirect and denial-of-service advisories. | Initial audit of `frontend/package-lock.json` | Updated React Router, Vite, and the React Vite plugin; refreshed the lockfile. A subsequent audit reported zero vulnerabilities. |
| LOW | Python dependency declarations are not uniformly pinned, which reduces reproducibility and complicates vulnerability assessment. | `rag_flow/requirements.txt` and `rag_flow/pyproject.toml` | No specific compromised Python dependency was identified. A Python dependency scanner was unavailable. |

No `.vscode` task file, active Git hook, or GitHub Actions workflow was present
in the tracked tree. The reported commit did not change dependency lockfiles or
add a dependency version. No `.env` file was found tracked in reviewed history.
A comprehensive secret scanner was unavailable, so credential exposure in
tracked content cannot be ruled out. The local `.env` files were not inspected.

## Remediation

- Restored `.gitignore`, frontend build/configuration files, and `rag_flow/main.py`
  from the clean parent.
- Removed `frontend/init`, `rag_flow/utils/session.py`, and the empty
  `rag_flow/utils/__init__.py` and `rag_flow/utils/transport.py` additions from
  the reported commit.
- Updated frontend dependencies and the Docker Node image for the security
  scanner's patched React Router and Vite versions. The lockfile was refreshed
  without running dependency lifecycle scripts.
- Removed an extraneous patch marker that made the pre-existing
  `rag_flow/services/scheduler_service.py` fail Python syntax compilation.
- Preserved unrelated README and CODEOWNERS changes from the reported commit.
- Did not rewrite shared Git history or push the cleanup branch.

## Required manual actions

If the reported commit was checked out and executed, do not treat this source
cleanup as a machine cleanup. Isolate and rebuild the affected development or
build machine from a known-clean image. Rotate credentials and tokens that were
available to that machine from a separate clean device, including API, OAuth,
Slack, and administrator credentials as applicable. Review provider access and
authentication logs for unexpected use.

The cleanup branch removes the payload from its current tree, but the reported
commit remains in Git history. Do not deploy the reported commit. History
rewriting or force-pushing is not performed here; coordinate any history
purge with repository maintainers.

## Validation

- **PASS** — Python syntax compilation of 33 tracked `.py` files using the
  standard library `compile()` without importing or executing application code.
- **PASS** — `npm audit` on the updated frontend lockfile: 0 vulnerabilities.
- **PASS** — In an isolated temporary copy, `npm ci --ignore-scripts
  --no-audit --no-fund` completed, followed by `npm run build` using Vite
  8.4.3. The build emitted a large-chunk warning (>500 kB) but succeeded.
- **BLOCKED** — `npm run lint` could not run because ESLint is not installed or
  declared by the frontend project.
- **NOT RUN** — Backend/API end-to-end tests require pytest, a running local
  service/database, hard-coded test credentials, and external Groq access.
  Running them against the local `.env` and application data would not be a
  safe isolated validation.
- **BLOCKED** — Docker validation was unavailable because Docker is not
  installed in the environment.
- **BLOCKED** — Python dependency vulnerability and comprehensive secret
  scans were unavailable because `pip-audit` and a secret-scanning tool were
  not installed. No dependency was installed to obtain these tools.

Passing tests alone do not establish that a machine or deployment is
uncompromised.
