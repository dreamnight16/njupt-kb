# njupt-kb frontend

Next.js 16 (App Router, React 19) client for [njupt-kb](../README.md). It talks to the FastAPI backend under `../backend` and follows DNDL 3.0 (Precision Paper).

## Run

```powershell
npm install
npm run dev
```

The app runs at `http://localhost:3000` and rewrites `/api/*` to `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`). Start the backend first.

## Build

```powershell
npm run build
```

## Design

The fixed DNDL 3.0 layer is copied unchanged to `public/vendor/dndl3/` (`tokens.css`, `dndl.css`, `js/dndl.js`, `assets/fonts/`). Product composition lives in `src/kb.css` and consumes only `var(--d3-*)` tokens. Migration deviations, environment limits and audit evidence are in [`../docs/DNDL-DECISIONS.md`](../docs/DNDL-DECISIONS.md).

Do not edit files under `public/vendor/dndl3/`; update them by copying a new release from dreamnight-design.

## Related documentation

- [Repository README (four languages)](../README.md)
- [DNDL object mapping](../docs/DNDL-OBJECTS.md)
- [Upstream boundary](../docs/UPSTREAM.md)
