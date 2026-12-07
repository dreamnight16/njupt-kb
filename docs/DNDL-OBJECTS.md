# DNDL 2.0 object map

This document records how njupt-kb maps its domain objects to the DreamNight Design Language 2.0. It describes the UI that is in the repository, not an intended future design.

## Boundary

- DNDL 2.0 assets are vendored unchanged at `frontend/public/dndl/` (`css/dndl.css`, `js/dndl.js`, `tokens.json`, fonts). They are served from the frontend origin; no token value is copied or edited in this repository.
- `frontend/src/app/layout.tsx` loads the stylesheet, sets `data-product="njupt-kb"` and `data-expression="expressive"`, and starts the DNDL script. `DndlBridge` calls `DNDL.init()` after navigation so links and controls are re-bound.
- Product composition lives in `frontend/src/kb.css`. Pages use semantic classes rather than a component runtime; shared primitives are in `frontend/src/components/kb/parts.tsx`.
- The product uses the DNDL system dark roles: night background, cream ink, blue primary, coral secondary. The cream login panel is the explicit inverse surface (`background: var(--sys-ink); color: var(--sys-bg)`), not a second theme.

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

- Desktop: fixed 76px rail, 58px top bar, 1480px page column. Content is an editorial sequence: kicker, large subject, lede, evidence, then directory or list. Lists become article + side metadata on detail pages.
- Mobile (at 390px): the rail becomes a five-item bottom bar, the top bar keeps one Chinese wordmark plus icon-only search/upload and the avatar. Grids collapse to one column; no horizontal scroll.
- A page has one primary subject and at most one supporting plate. Metadata is set in the mono face and marked as evidence, not decoration.
- Auth pages use a 1.1fr/0.9fr split: cream statement panel and dark member-access form. At 640px the panels stack.

## Token roles used

- Shape: `--shape-cut` for plates/cards/asides, `--shape-petal` for search and form fields, `--shape-pill` for chips and tags. This keeps two shape families on one screen.
- Type: `--type-jp` for Chinese display headings (the DNDL display face has no simplified-Chinese glyphs), `--type-body` for reading, `--type-ui` for controls, `--type-mono` for indices, counts and provenance.
- Colour: `--sys-bg`, `--sys-surface`, `--sys-surface-2`, `--sys-ink`, `--sys-muted`, `--sys-line`, `--sys-line-strong`, `--sys-primary`, `--sys-secondary`, `--sys-on-primary`.
- Material: flat surfaces, 2px ink edge (`--edge`), `--elev-1` / `--elev-2` shadows, no gradients, blur, glass or inner highlights.
- Contrast (WCAG 2.1 formula, computed from token values): cream `#F6EEDB` on night `#0B0918` = 17.04:1; cream on surface `#171327` = 15.68:1; muted `#9690AA` on surface = 5.93:1; cream on primary `#4238FF` = 5.61:1. All exceed 4.5:1 for normal text.
- Motion: 140-160ms background/colour transitions and one loading spinner; no entrance animation or parallax. `prefers-reduced-motion` is not explicitly handled yet (see limitations).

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

The build was run on Node.js 24.14.1 / Next.js 16.2.12 and reported 15/15 static pages with exit code 0. Runtime verification used Chromium (Edge) at 1440x900 and 390x844; the screenshot run reported zero console and page errors.

## Limitations

- `prefers-reduced-motion` is not yet handled; the only continuous animation is the loading spinner.
- The DNDL script is loaded globally, but only the primitives used by these pages were exercised. No separate visual regression suite exists.
- The screenshots cover the main directory, detail, search-empty and login-failure paths. Upload, profile, Baoyan detail, Kaoyan and competition views were built and type-checked but are not in the screenshot set.