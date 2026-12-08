# DNDL 3.0 object map

This document records how njupt-kb maps its domain objects to the DreamNight Design Language 3.0 (Precision Paper). It describes the UI that is in the repository, not an intended future design.

## Boundary

- DNDL 3.0 assets are vendored unchanged at `frontend/public/vendor/dndl3/` (`tokens.css`, `dndl.css`, `js/dndl.js`, `assets/fonts`). They are served from the frontend origin; no token value is copied or edited in this repository.
- `frontend/src/app/layout.tsx` loads `tokens.css` and `dndl.css`, sets `data-theme="paper"` and `data-density="compact"`, and starts the DNDL script. `DndlBridge` calls `DNDL.init()` after navigation so links and controls are re-bound.
- Product composition lives in `frontend/src/kb.css`. Pages use semantic classes rather than a component runtime; shared primitives are in `frontend/src/components/kb/parts.tsx`.
- Paper is the default theme; the top-bar control switches to terminal through `data-theme` and `localStorage`. The dark data plate uses the inverse roles (`--d3-inverse-surface` / `--d3-inverse-ink`), not a second theme. Signal is reserved for state and action.

## Objects

| Object | API / model | Properties shown | Relations | Actions | Surface |
| --- | --- | --- | --- | --- | --- |
| Archive index | Aggregated `total` from resources, Baoyan policies/experiences and courses | Resource total, policy total, experience total, course index total; each labelled as API total | Links to five directories | Global search; enter a directory | Home hero, four-cell index plate, five-column directory |
| Resource | `ResourceOut` | Title, description, type, course name, college name, year, semester season, page count, file size, download/view/favorite counts, rating, uploader, verification state | N:1 Course; N:1 uploader; 1:N comments; N:M favorites | Filter by type, search, sort, paginate; open detail; favorite; download; comment/rate; delete (uploader or admin) | Resource cards, bordered rows, detail article with metadata plate |
| Course | Course table via `/api/courses` | Name, college | 1:N resources; N:M majors | Choose a course during upload; search courses in the upload form | Upload selector (`kb-select`) |
| Baoyan policy | `BaoyanPolicyOut` | Year, college, GPA minimum, GPA-rank requirement, comprehensive formula, total/regular/special quotas, bonus rules, timeline, source URL, verification | N:1 college; relates to experiences | Read policy facts; follow source link | Policy list and fact grid |
| Baoyan experience | `BaoyanExperienceOut` | Original major, GPA/rank, target university/college/major, offer result, timeline, summer-camp/pre-interview text, interview questions, advice, tags, year, views, helpful count | N:1 author/college/major; tagged | Read full experience; mark helpful; search | Experience cards and article detail |
| Competition | `CompetitionListOut` / `CompetitionOut` | Name, category, difficulty, organizer, official URL, description, registration/competition period, suitable majors/grades, team size, NJUPT contact, winner count | 1:N winners | Open official site; read winner list | Competition cards and expandable detail |
| Competition winner | `CompetitionWinnerOut` | Year, award level, team members, advisor, project title, experience text | N:1 competition | Read | Winner rows inside a competition |
| Transfer policy / case | `TransferPolicyOut`, `TransferCaseOut` | Year, college/major, quota, requirements, exam subjects, interview flag, application window, source URL; case GPA, scores, result, experience | Policy N:1 college/major; case N:1 author | Read policy; read case; follow source | Two-tab list: policies and cases |
| Kaoyan catalog | `KaoyanSchoolOut`, `KaoyanMajorOut`, `KaoyanScoreLineOut` | School name/website; major college, exam subjects, reference books; score lines (total/politics/English, applicants, admitted, lowest/highest/average), source URL | School 1:N majors 1:N score lines | Select school, select major, read score lines | Cascading selector plus score table |
| User identity | `UserOut` | Display name, email, student ID, avatar, college, major, enrollment year, points, role, verification | 1:N resources, comments, favorites, points logs | Register, log in, view profile, edit profile, check in | Auth split layout, profile card and stats |
| Points log | `/api/points/log` | Amount, reason, balance after, timestamp | N:1 user | Read history | Profile points ledger |
| Search result | `/api/search` | Query, type, matched resource or Baoyan experience | Union of resource and experience hits | Search all/resources/experiences; open a hit | Search line, type tabs, result rows, empty state |
| AI retrieval reply | `AIChatResponse` | Reply text, `model_used="local-keyword-retrieval"`, sources (kind, title, subtitle) | Sources point to resources or experiences | Ask a question; open a cited source; save a study plan | Chat log, source rail, plan buttons |

## Spatial composition

- Desktop: fixed 56px rail, 56px top bar, 1440px page container. Content is an editorial sequence: kicker, large subject, lede, evidence, then directory or list. Lists become article + side metadata on detail pages.
- Mobile (at 390px): the rail becomes a five-item bottom bar, the top bar keeps one Chinese wordmark plus icon-only search/upload and the avatar. Grids collapse to one column; no horizontal scroll.
- A page has one primary subject and at most one supporting plate. Metadata is set in the mono face and marked as evidence, not decoration.
- Auth pages use a 1.1fr/0.9fr split: cream statement panel and dark member-access form. At 640px the panels stack.

## Token roles used

- Shape: zero radius everywhere. The only circle is the 22px avatar mark; plates, buttons, fields and chips stay rectangular.
- Type: `--d3-font-display` for Chinese display headings, `--d3-font-sans` for reading and controls, `--d3-font-narrow` for numerals, `--d3-font-mono` for indices, counts and provenance.
- Colour: `--d3-canvas`, `--d3-surface`, `--d3-surface-raised`, `--d3-ink`, `--d3-ink-2`, `--d3-ink-3`, `--d3-line`, `--d3-line-strong`, `--d3-signal`, `--d3-inverse-surface`, `--d3-inverse-ink`.
- Material: flat surfaces, 1px rules and 2px section rules; no gradients, blur, glass, inner highlights or elevation shadows in this product layer.
- Contrast: the 1440/390 audits in Edge, Firefox and WebKit report zero contrast failures; status is never carried by colour alone.
- Motion: `--d3-dur-2` and `--d3-ease-standard` for state changes; `js/dndl.js` disables movement under `prefers-reduced-motion`; no infinite loops.

## State coverage

Every data page implements loading, error with retry, empty and populated states. Empty states state what the backend returned and never substitute sample records. Screenshots from the running build:

- [Desktop home](screenshots/desktop-home.png)
- [Desktop resources](screenshots/desktop-resources.png)
- [Desktop resource detail](screenshots/desktop-resource-detail.png)
- [Desktop empty search](screenshots/desktop-empty-search.png)
- [Desktop login failure](screenshots/desktop-login-failure.png)
- [Mobile home](screenshots/mobile-home.png)
- [Mobile empty search](screenshots/mobile-empty-search.png)
- [Mobile login failure](screenshots/mobile-login-failure.png)

Screenshots were captured with Playwright against a local backend (`127.0.0.1:8765`) and frontend (`127.0.0.1:3100`) using synthetic seed data only. They show the current build, not a mockup.

## Verification

```powershell
cd frontend
npm run build
```

The build was run on Node.js 24.14.1 / Next.js 16.2.12 and reported 15/15 static pages with exit code 0. Runtime verification used Edge, Firefox 157 and WebKit 26.4 at 1440x900 and 390x844 across paper and terminal; all 12 cross-browser combinations reported zero audit failures and zero console errors.

## Limitations

- The DNDL script is loaded globally, but only the primitives used by these pages were exercised. No separate visual regression suite exists.
- Cross-browser coverage uses Playwright's Firefox and WebKit builds, not real Safari, iOS or Android devices; a screen-reader pass is still unverified.
- The screenshots cover the main directory, detail, search-empty and login-failure paths. Upload, profile, Baoyan detail, Kaoyan and competition views were built and type-checked but are not all in the screenshot set.