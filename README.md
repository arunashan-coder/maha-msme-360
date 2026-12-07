# MAHA-MSME 360

Maharashtra Enterprise Intelligence & Opportunity Platform — a single-page app with an embedded, source-tagged dataset (research cut-off 6 Dec 2026).

- `public/index.html` — the complete app (data embedded; works offline).
- `public/data/` — the same dataset as JSON + CSV, for reuse and monthly updates.
- `public/data/maha_msme_360_data.json` is the source of truth. `python3 -I scripts/build.py` rebuilds `index.html` and the CSVs from it.
- `build/` holds the app code (`app.js`), page template and district boundaries.
- `scripts/validate.py`, `scripts/guard.py`, `scripts/load_check.py`: checks run before every publish.
- `docs/UPDATE_PROCEDURE.md`: the weekly Monday update procedure; run notes go in `data/runs/`.
- `wrangler.jsonc` — Cloudflare Workers static-assets config. Pushing to `main` redeploys.

Personal notes and pipeline data are stored in each viewer's browser (localStorage), never in this repo. Use the in-app Backup button.

Keep the repository private and the site behind Cloudflare Access: the dataset names public officials and your own pipeline notes should not be indexed.
