# MAHA-MSME 360

Maharashtra Enterprise Intelligence & Opportunity Platform — a single-page app with an embedded, source-tagged dataset (research cut-off 6 Dec 2026).

- `public/index.html` — the complete app (data embedded; works offline).
- `public/data/` — the same dataset as JSON + CSV, for reuse and monthly updates.
- `build/` — scripts that rebuild `index.html` from the dataset (`python3 build/build_data.py` then `python3 build/assemble.py`; paths inside assume `/home/claude/build`, adjust before use).
- `wrangler.jsonc` — Cloudflare Workers static-assets config. Pushing to `main` redeploys.

Personal notes and pipeline data are stored in each viewer's browser (localStorage), never in this repo. Use the in-app Backup button.

Keep the repository private and the site behind Cloudflare Access: the dataset names public officials and your own pipeline notes should not be indexed.
