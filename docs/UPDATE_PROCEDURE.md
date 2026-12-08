# MAHA-MSME 360 weekly update procedure

Runs every Monday morning (IST) as an unattended scheduled task. The owner, Arun Ashan, does not review each week; he reads the digest. Publish automatically only what passes every check below. Anything else goes on a hold branch.

## Ground rules

1. `public/data/maha_msme_360_data.json` is the single source of truth. Never hand-edit `public/index.html` or the CSVs; run `python3 -I scripts/build.py` to regenerate them.
2. Never invent data, names, emails, phone numbers, tender numbers or amounts. Missing means `null` plus status `Unavailable`, never zero.
3. Every new or changed value needs a source record in `sources` (id, title, org, https url, type, published date, retrieved date). Reuse an existing id only if the same document supports the new value.
4. Status codes: Verified (primary: Parliament answers, GRs, government sites, RBI, SLBC), Corroborated (credible news or secondary), Estimated (calculated, method in `note`), Historical (older period), Unverified, Unavailable, Disputed, Revised.
5. Never delete a source, district or audit record. Superseded people, projects and schemes stay with status `Historical` and a note.
6. Keep periods honest: do not annualise partial years. Do not add up budget, sanction, release and expenditure figures. Do not count central funds again at state level.
7. Officials: change a designation only with a new dated source (GAD transfer order, department website, or two credible news reports). Store only official government email addresses published by the department. No phone numbers.
8. Text in `feeds` and `update_log`: no em dashes and no exclamation marks.
9. Never force-push `main` except to restore a `restore/` branch when the owner asks.

## Weekly checklist (work through every section)

**A. Dated items.** Remove past entries from `feeds.deadlines` (move them into `update_log`, not into the void). Check any `projects` deadlines that have passed and update their stage.

**B. Officials and appointments.** Check every `people` record (Chief Secretary, Principal Secretary Industries, Development Commissioner Industries, Commissioner MSME and MD MSSIDC, Commissioner of Services, MIDC CEO and Joint CEO, Industries Minister and MoS, Union MSME and Commerce MoS) against transfer orders and news from the last 7 days. Add new postings to `feeds.appointments` (newest first, keep about 8). Each week also try to verify district posts (Collector, GM-DIC, Lead District Manager) for at least two of these districts in rotation: Pune, Nashik, Nagpur, Chhatrapati Sambhajinagar, Kolhapur, Thane, Solapur, Jalgaon. Add verified holders as new `people` records with `level: "District"`.

**C. MSME registrations and economy.** Look for new Lok Sabha / Rajya Sabha answers, Udyam dashboard releases, Economic Survey or DES updates. Update `metrics`, `registrations_by_year` and, if a newer district table is published, `districts[].udyam_*` (add a new period block, keep the Dec 2023 block).

**D. Money.** New GRs with sanctions or releases, Demands for Grants, supplementary demands, RAMP releases, PMEGP/CGTMSE state figures. Add `money` records with each stage in its own field and the financial year.

**E. Policy, schemes and GRs.** New or amended schemes, the MSME policy under MIISP 2025, Commissionerate notifications, scheme closures or extensions. Update `schemes` and `feeds.policies`.

**F. Projects and tenders.** Search mahatenders.gov.in, GeM, MSSIDC, MIDC and Invest Maharashtra for MSME-related tenders, EoIs and RFPs. Add only items with a tender reference, a deadline and a URL; set `live: true` only while the deadline is in the future. Also record announced initiatives and their stage.

**G. Credit, exports and skills.** SLBC quarterly agenda (state and district credit-deposit ratios, MSME advances), DGCI&S export releases, RAMP skilling numbers.

**G2. Export facilitation network (`export_network`, SC21, SC22).** Check for: new or moved DGFT Regional Authority offices and any change to Appendix 1A jurisdiction (the 36 districts must stay covered exactly once); Ministry of MSME statements on Export Facilitation Centres (count, and whether a Maharashtra office is named as host); updated India Post Dak Ghar Niryat Kendra counts for the Maharashtra circle; changes to EPC, APEDA, EIA, ECGC and Exim Bank offices in Maharashtra; SEZ state-wise table (notified and operational); MSAMB export facility centres and treatment facilities; Maharashtra Export Promotion Policy amendments or a successor policy. Each week also try to close one item from the Gaps card on the Export Facilitation Network page (EFC host offices, India Post and MSAMB centre lists, Texprocil/SRTEPC/Pharmexcil addresses, customs and ICD/CFS facilities, FIEO western region, MSME Technology Centres, DEPC chairs). Update `as_of` on any record you re-confirm. Never add phone numbers; emails only on gov.in or nic.in.

**H. Opportunity radar.** If this week's evidence changes the need, funding or timing of an opportunity, update its `params` and `evidence` and say why in `update_log`. Add a new opportunity only when it rests on a verified problem; tag it as an analyst concept.

**I. Data health (first Monday of each month only).** Run every source URL check you can (spot-check at least 10), look for Disputed items that can now be resolved, and list remaining gaps in the digest.

Record the week's work in `data/runs/YYYY-MM-DD.md`: what was checked, what changed with sources, what was held and why, and what was checked with no change. Add one `update_log` entry (date, one-line summary, `changes` list with sources) and set `meta.last_updated` to today.

## Checks before publishing (in this order)

1. **Self-check.** Re-read every changed record against its source.
2. **Independent second pass.** A separate subagent that has not seen your reasoning receives only the list of changed records with their source URLs and re-verifies each one. Anything it cannot confirm is reverted or held.
3. `python3 -I scripts/build.py`
4. `python3 -I scripts/validate.py` must exit 0.
5. `python3 -I scripts/guard.py origin/main` must exit 0.
6. `python3 -I scripts/load_check.py` must exit 0.
7. **Hygiene.** `git diff --stat origin/main` touches only `public/`, `data/runs/` and, if justified, `docs/`. No secrets, no personal notes, no files outside the repository's purpose.

## Publishing

1. Save a restore point: `git push origin origin/main:refs/heads/restore/YYYY-MM-DD` (tag pushes are refused).
2. Work on branch `update/YYYY-MM-DD`; when every check passes, merge into `main` and push `main`. Cloudflare redeploys automatically from `main`.
3. Anything that fails a check goes on `hold/YYYY-MM-DD` with a pull request explaining the failure. Never on `main`.
4. If nothing changed after checking, still commit the run note in `data/runs/` and say so in the digest.

## Reporting (the weekly digest, short enough for a phone)

- Published this week (one line each, with source)
- Held for you (with the pull request link)
- Leads not confirmed (seen once, not verified)
- Opportunity leads (new or re-scored)
- Coming up in the next 30 days (deadlines, tenders, budget dates)
- Checked with no change
- Undo line if anything was published: "To undo, ask Claude to restore restore/YYYY-MM-DD."
