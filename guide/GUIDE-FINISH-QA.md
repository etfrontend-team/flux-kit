<!-- kit:added -->
# Component guide: finish the page, and QA

> One part of the component guide (the list of parts is at the top of `COMPONENT-GUIDE.md`). Here: §3 P6 to P8.
> Every rule is word for word as it was in the single guide; "this guide", "above" and "below" mean all the parts.

<!-- /kit:added -->
<!-- kit:added -->
## 3. Page mode, continued: finish the page (P6 to P8)

<!-- /kit:added -->
### P6 — Migrations for the page

Each build chat already created and applied its own migration (Step 7), named for what it added,
e.g. `pnpm migrate:create add_about_sections_4_6`. P6 only confirms nothing is missing: read each
migration (no unintended `DROP`), and the drift gate (`pnpm check:migrations`) passes.

### P7 — The page's real content

Code ships the *blocks*; the page itself is **content in the database**. Locally the seed script
(Step 7b) has already built it from the Figma copy. P7 is the list of real content (client copy,
originals of the images and videos, real link targets) that replaces the placeholders, entered in
the admin on the environment where the client works:

1. `pnpm dev` → `/admin` → **Pages** → **Create new**.
2. Title + slug (`about` → `/about`; `home` is the landing page).
3. **Layout** → **Add block** in the Figma order → fill every field. Upload images to **Media**
   with real alt text (`.webp`, sizes from each field's description).
4. Fill the **SEO** tab — the boilerplate refuses to publish a page without it.
5. Save draft → check **Live preview** → **Publish**.

**Close the notes rows here.** Every row with Phase `content` goes on this list, and its Status becomes
`Done (in the real-content list)`. A page with a notes row still `To do` can never be Complete.

A video or photo goes on this list as missing or too small only with where it was looked for
(GUIDE-PLAN P1b → "Look before you ask"). Its notes row does not say: do that search first.

Claude lists, per block, exactly what to type and upload (text copied from Figma), so this is
copy-paste. How local content reaches staging is the clone's process (README → "Content & media",
e.g. `pnpm promote:staging`); ask Flux before running it.

### P8 — Check the whole page

Step 8 and Step 8b for the whole page, plus: exactly one `h1`; the first section's image uses
`SiteImage lcp`; spacing **between** sections matches Figma (each section owns its own `pt`/`pb`,
so gaps come from those, never from margins). Run Step 8b's full-page pass: `pnpm visual:shoot
/<slug> --all` (every §3c width, no sideways scroll at any of them), and compare the full-page
1440 and 393 shots with Figma's full frames. Then `/flux:qa <page>` checks it (the user does not).

<!-- kit:added -->
**Each part is checked when it is built.** With the commands, the QA agent checks the header and footer
together right after both are built and animated, before any section, and each section right after it is
built (and animated), before the next one starts. These are short checks: the part's look against Figma and
its own code. Rare cases (a held key, other numbers of items, a failing file, the admin) and things for the
whole site are written down in the report, not tested. The check of the whole page at the end covers what
no earlier check did: the animations for the whole page, the page as a whole, anything that changed or did
not pass, and that list of rare cases, once.
<!-- /kit:added -->

**Do not QA twice what already passed.** The header and footer are checked once, right after they are built
(with the first page only if they never had a QA yet), and after that only when the user asks or their code changed since their last QA. A section (or a block reused from
another page) that passed an earlier `/flux:qa` is skipped unless its files, or a shared file it uses
(shared CSS, tokens, shared components), changed since. Skipped items go in the QA report's
"Not checked" with the date they passed (the QA agent, step 0.4).

**Then mark the plan complete. Never delete it.** (With the commands, the QA agent does this.) When every row is Built, every notes row is
`Done`, `Asked` or `Won't do`, the migration is committed and the page is published, add one line
under the title of `docs/build-kit/pages/<slug>.md` (if notes rows with Phase `animation` are
still `To do`, the page is not complete: hand over the §3b prompt instead):

```md
Status: Complete (YYYY-MM-DD)
```

The file stays as the page's record: which block each section uses and each section's Figma node
IDs. Later fixes ("Fix a visual difference"), design changes and handovers start from it. If the
page is rebuilt later, change the line back to `Status: In progress`, then update the table and set
the line to Complete again with the new date.

---

