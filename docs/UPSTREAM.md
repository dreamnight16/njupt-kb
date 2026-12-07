# Upstream boundary

This document records where the inherited upstream project ends and where this fork's own changes begin. It is a description of repository state, not a license grant.

## Repository identity

- Working copy: `F:\dev\repos\njupt-kb`
- Remote `origin`: `https://github.com/dreamnight16/njupt-kb.git`
- GitHub reports the repository as a fork (`fork: true`) of `2552555/njupt-kb`; parent and source are both `2552555/njupt-kb`. Fork creation time reported by GitHub: 2026-10-14T13:30:25Z.
- Baseline branch: `master` at `ea181ab` ("Add frontend (without build files)").
- Inherited commits on that branch: `9def717` ("南邮知识库 v1.0 - NJUPT Knowledge Base"), `c21197e` ("Clean: remove cache files and fix submodule"), `ea181ab`. All three are authored by `yoloo <admin@yoloo.com>` and dated 2026-07-28. They are upstream history, not work done in this fork.

The upstream repository has later commits that are not on this `master`:

```
809a241 refactor(backend): 重建基础层与工程骨架
1b85df0 ...
6cb7188 ...
e9113db Merge PR #1: feat: 实现 0.0.1bate2 P1 可用版
```

`809a241`, `1b85df0` and `6cb7188` exist as objects in this clone but are not merged into `master`. `e9113db` was not present locally at inspection time. Fork branches that track that later work are preserved unchanged: `origin/feat/beta15` (df4316f), `origin/feat/beta5-beta6` (2c99815), `origin/feat/v0.0.1bate2` (93617f2), `origin/feat/v0.0.3-register-captcha-catalog` (584ddf5), `origin/release/0.0.2` (0248b36).

## Which login contract is intended

The v1.0 frontend on `master` sends multipart `username` and reads `access_token`, while the v1.0 backend accepts JSON `UserLogin {email, password}` and returns `{token, user}`. The later upstream line resolves this in favour of JSON: `origin/feat/beta15` contains `frontend/src/lib/api/auth.ts` using JSON `{email, password}` and cookie sessions. This fork therefore fixes the `master` frontend to the backend's existing JSON contract instead of changing the backend to accept multipart.

## License status

As of 2026-12-06 there is no `LICENSE` file at the root of `2552555/njupt-kb`, and the GitHub API reports `license: null`. This fork does not add a license and does not relicense upstream code. Upstream source remains the property of its original authors. No permission is asserted here beyond what the upstream authors grant; redistribution or reuse requires clarification from the upstream author.

## Files changed in this fork

Baseline commit: `ea181ab`. The branch contains the contract/AI commit `2e8101a` ("fix: align login contract and replace AI stub"), the authentication hardening commit `84c163a` ("fix: harden authentication defaults"), and a documentation commit that records this boundary.

Compared with `ea181ab`, `ea181ab..2e8101a` changes:

```
backend/app/api/ai.py                    local keyword retrieval replaces the canned stub
backend/app/core/security.py            explicit 401 responses, optional HTTPBearer, UUID guard
backend/app/schemas/ai.py               adds AIChatSource and AIChatResponse.sources
backend/tests/conftest.py               test database and fixtures
backend/tests/test_auth_contract.py     login/register/JWT contract tests
backend/tests/test_resource_permissions.py ownership, admin and points tests
backend/tests/test_ai_local_retrieval.py   retrieval and plan tests
backend/pytest.ini                      pytest configuration
backend/requirements-dev.txt            test dependency
frontend/src/stores/authStore.ts        JSON {email,password} -> {token,user}
frontend/src/app/(app)/profile/page.tsx remove fabricated level/heatmap/stats
frontend/src/app/(app)/ai/page.tsx      call /api/ai/chat and /api/ai/plans
README.md, README.zh-CN.md, README.zh-Hant.md, README.ja.md
docs/UPSTREAM.md                        this document
```

`git diff --stat ea181ab..2e8101a` reports 17 files changed, 1211 insertions(+), 134 deletions(-). The three backend source files account for 179 changed lines; most of the rest is tests (568 lines), documentation (310 lines) and the frontend contract/UI edits (204 lines).

### Authentication hardening commit `84c163a`

`git diff --stat e8701ac..84c163a` reports 11 files changed, 530 insertions(+), 53 deletions(-):

```
backend/app/core/security.py            salted scrypt, legacy SHA-256 verification, rehash decision
backend/app/api/auth.py                 login failure limiter and legacy-hash upgrade on success
backend/app/config.py                   no default SECRET_KEY, explicit CORS defaults, startup validation
backend/app/main.py                     validates security settings before creating tables
backend/.env                            removed from tracking (contained placeholders only)
backend/.env.example                    tracked template; SECRET_KEY intentionally empty
backend/tests/test_auth_hardening.py    hashing, upgrade, limiter, SECRET_KEY and CORS tests
README.md, README.zh-CN.md, README.zh-Hant.md, README.ja.md
```

The hardening uses only the Python standard library (`hashlib.scrypt`, `hmac`, `secrets`); no new runtime dependency was added. The full backend suite reports 40 passed.

Everything else under `backend/` and `frontend/` is inherited from `ea181ab`. In particular, the data models, the other API routers, the root `.env.production`, and the remaining frontend pages were not rewritten. `backend/.env` was inherited but is removed by `84c163a`.

## Protecting the boundary

- All work is in local commits on `feat/contract-tests`, based on `ea181ab`. No history was rewritten, no force push was made, and no release, deployment or paid API call was performed.
- Upstream branches are not deleted or modified.
- `backend/.env` is no longer tracked; it was removed in `84c163a`. Use the tracked `backend/.env.example` and set a random `SECRET_KEY` locally. The root `.env.production` is still an inherited tracked template and contains placeholders only; it has no campus credentials or private data and must be replaced before any real deployment.
- If this fork is synced with later upstream work, merge or rebase onto the upstream branch and re-check the files above instead of overwriting them.

## Verification commands

```powershell
cd F:\dev\repos\njupt-kb
git remote -v
git log --oneline --decorate -8
git diff --stat ea181ab..HEAD
git diff ea181ab..HEAD -- backend/app/core/security.py frontend/src/stores/authStore.ts
cd backend
python -m pytest --disable-warnings
```
