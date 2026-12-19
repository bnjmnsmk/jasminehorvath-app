# AGENTS.md: context for AI assistants

Portfolio site of the artist Jasmine Horváth (jasminehorvath.com). It is a port of an older vanilla-JS
Cloudflare site into **React 19 + TypeScript + Vite 8**, deployed as a **Cloudflare Worker** with static
assets. Match the old site's look closely unless told otherwise.

## Related folders (siblings of this repo)

| Folder | What it is |
| --- | --- |
| `../jasminehorvath-cloudflare` | The **old site** (vanilla JS + `src/worker.js`). Reference for layout, sizes and behaviour. Run it with `npx wrangler dev --port 8799` to compare side by side. |
| `../jasminehorvath` | **Raw media**: `archive/<project>/<files>`, `backgroundMedia/<files>`. The source for uploads to R2. |
| `../jasminehorvath-web` | **Web versions** made by `npm run media:optimize`: video stills and compressed videos. Uploads prefer these. |

`src/archive` is a git-ignored local copy of the raw archive (plus the video stills); nothing in the app imports it.

The live site's `/archive` returns 403 to automated browsers, so compare against the old site running locally.

## Commands

```sh
npm run dev          # Vite + Cloudflare plugin (worker and local R2 included)
npm test             # Vitest (jsdom); CI runs this, and a failing test blocks the deploy
npx tsc -b           # type-check
npm run lint         # ESLint
npm run build        # tsc -b && vite build
npm run media:optimize                                 # video stills + lighter videos -> ../jasminehorvath-web
npm run media:seed-local -- --only archive/<folder>   # copy media into the LOCAL R2 bucket (prefers the web versions)
```

`media:optimize` needs ffmpeg (`winget install Gyan.FFmpeg`; set `FFMPEG_DIR` if it isn't on PATH). For each
video it writes `<name>_thumb.webp` (320px, thumbnail strip) and `<name>_poster.webp` (large view), and a
compressed copy only if it is ≥20% smaller and scores VMAF ≥95. Originals are never changed; results are in
`../jasminehorvath-web/report.json`.

Run tests, `tsc -b` and lint before calling something done.

**Deploy:** pushing to `master` runs `.github/workflows/deploy.yml` (tests → build → `wrangler deploy`).
So never commit to `master` directly. Use a branch per change; the owner merges via PR.

## Architecture

- **Routes** (`src/App.tsx`): `/` (Home: Landing, Main, Portfolio, About, Contact), `/archive`,
  `/prismModel`, `/project?title=<title>&from=Archive|Portfolio`. `ScrollToTop` opens every new page at
  the top (not on back/forward, not for `/#Section` links).
- **Project data** comes from this app's own Worker: `GET /api/archive` (`worker/archive.ts`,
  `worker/db.ts`) reads MongoDB `Jasminhorvath.archive`, sorted by importance, and keeps the answer in
  the edge cache for 5 minutes. The connection string is the secret `MONGODB_URI` (locally in
  `.dev.vars`, see `.dev.vars.example`). The old `jasminehorvath-backend` Worker and `TestDB.testData`
  are no longer used by this app. In the app, `getProjects()` (`ARCHIVE_API` in `src/archive.ts`)
  caches it. Fields used: `title, subTitle, year, yearString, tags, importance,
  folderName, fileNames, coverPicture, description, contributor, contributorSpecial,
  toolsAndTechniques, pdfName, showreel, videoStills` (`[{video, thumb, poster}]`, file names in the
  project's folder; the gallery uses the video itself when a video has no entry). The text fields contain only `<br>` and `<span class="bold">`;
  render them with `src/Components/RichText.tsx`, **never** with `dangerouslySetInnerHTML`.
- **Media**: large files live in the R2 bucket `jasminehorvath-media` (binding `MEDIA`), served at
  `/media/<key>` by `worker/index.ts`. Keys mirror the raw folder: `archive/<folder>/<file>`. In code,
  build URLs with `media()` (`src/media.ts`), `coverUrl()` / `projectFile()` (`src/archive.ts`).
  The worker guards against R2 cost: rejects impossible keys, blocks hotlinking, rate-limits per IP
  (`MEDIA_LIMITER`), edge-caches hits and misses. Every R2 read is billed, so keep those guards.
- **Small assets** (fonts, about/prism pictures, landing background videos) are in `src/assets` and are
  bundled by Vite.
- **Sidebar** (`src/Components/Sidebar.tsx`): titles come from `data-section="Name"` on page sections.
  `data-section-title-only` gives a title without making it a link target (the project page uses it).
  The bounce-out hint (the sidebar springs out to show it's there) is only on Home (`<Sidebar hint>`).
- **Shared close button**: `.closeButton` in `src/Components/CloseButton.css`. Reuse it for every X.
- **Project page gallery**: `src/Components/ProjectGallery.tsx` (sliding track, arrows, keys, swipe,
  counter, enlarged view, lazy loading).

## Styling conventions

- Plain CSS file per component/page, imported by it. No CSS framework.
- **Sizes in `vw`**, converted from pixel designs:
  desktop is designed at **1920 px** wide (1vw = 19.2px), phone at **375 px** (1vw = 3.75px).
  E.g. 150px desktop → `7.81vw`; 10px phone → `2.67vw`.
- The phone layout is `@media (max-width: 768px)`.
- Page background `#DDDCDC`. Accent (active thumbnail, etc.) `#D1F09F`.
- Fonts: Century Gothic and Sloop Script (in `src/assets/fonts`).
- Don't scope element selectors globally (a bare `a {}` once broke the archive grid); scope them to a
  component class.

## Tests

- Vitest + Testing Library in `src/tests/` (mirrors `src/`: `Components/`, `Pages/`, `hooks/`, `worker/`).
- `src/tests/setup.ts` and `polyfills.ts` stub browser APIs (IntersectionObserver, etc.).
- Mock the backend with `vi.spyOn(globalThis, "fetch")` + `vi.restoreAllMocks()`; don't use
  `vi.unstubAllGlobals()`, it removes the setup's stubs. Call `resetProjects()` between tests.
- Wrap routed components in `MemoryRouter`. Query by role and accessible name.
- ESLint enforces `react-hooks/set-state-in-effect` and `react-refresh/only-export-components`:
  keep constants out of component files (`src/archive.ts` holds `TAGS`, `INTRO`).

## Working with the owner

- Commit and push only when asked; one branch per logical change, branched from `master`.
- Small cosmetic CSS tweaks: just make them; the owner checks them in the browser.
  Larger changes: check desktop (1920×1080) and phone (375×812) against the old site.
- Never upload to the **remote** R2 bucket (`--remote`) or deploy without being asked; local
  seeding (`media:seed-local`, which defaults to the local bucket) is fine.
- Downloads, purchases and Cloudflare account/billing settings are the owner's to do.

## Known follow-ups

- Pictures in R2 are still the originals (often 5000+ px, several MB). Plan: smaller versions
  (~320 px thumbnails, ~1920 px web), made the same way as the video stills.
- Videos over 300 MiB can't be uploaded with wrangler. If a video is too big, retry it with a higher
  bitrate ceiling (bittersweet_1.mp4: `--only archive/bittersweet --force --cap 10`, 420 -> 173 MB), or
  upload it through the dashboard or rclone.
