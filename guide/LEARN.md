# How this boilerplate works

This starter is the Flux Payload + Next.js boilerplate. Each client's blocks (sections) are built
from their Figma design with `/flux:build-page`; the blocks built so far are listed in
`docs/build-guide/pages/BLOCKS.md`. The client's design tokens (colours, fonts, headings, buttons)
are in `docs/build-guide/DESIGN-TOKENS.md`, made fresh for each client. Every file named here is
commented.

The idea in one line: **code builds sections, the admin builds pages.** The patterns every site follows
(collections, sections, buttons, images, forms) are in [COMPONENT-GUIDE.md](COMPONENT-GUIDE.md) and `docs/BUILD-HANDBOOK.md`. The header and the
footer are globals, not blocks.

---

## 1. Run it

```bash
cd <project folder>
pnpm install            # once
pnpm db:migrate:local   # once: creates the tables in the local database
pnpm dev                # http://localhost:3000  and  http://localhost:3000/admin
```

The first visit to `/admin` asks you to create a user. That user only exists in your local
database (`.wrangler/state/`), so any email and password will do. Until a page with the slug
`home` is published, `/` shows the Welcome screen.

> The first `pnpm dev` can stop right after "Ready". Run it again; the second run stays up.

---

## 2. The map: which file does what

```
src/
├── blocks/pageBlocks.ts            ← the list of blocks editors can pick  ← register blocks here
├── collections/Pages.ts            ← a page = title + slug + layout (a stack of blocks) + SEO tab
│                                     (repeated content like destinations gets its own collection: CONTENT-MODEL.md)
├── globals/Header.ts, Footer.ts    ← site-wide, one document each (not blocks)
│
├── app/(frontend)/
│   ├── [[...slug]]/page.tsx        ← THE SLUG ROUTE: URL → page in the CMS → sections
│   ├── layout.tsx                    <header> + <main> + <footer> around every page
│   ├── not-found.tsx                 the 404 page
│   └── css/                          styles.css (@theme) · base · component · layout · utilities (client tokens: docs/build-guide/DESIGN-TOKENS.md)
│
├── components/
│   ├── blocks/RenderBlocks.tsx     ← the ONLY file that knows the CMS shape: one `case` per block
│   ├── <client>/sections/          ← section components go here (this project: pres/sections/)
│   ├── site/                         SiteHeader, SiteFooter, SocialLinks, Welcome … (unstyled)
│   └── ui/                           Heading, Prose, SiteImage, Button, Container, Stack
│
├── migrations/                     ← generated: one file per schema change
└── payload-types.ts                ← generated: TypeScript types for all of the above
```

---

## 3. Follow one request: what happens when you open `/about`

1. **Next.js matches the route.** `src/app/(frontend)/[[...slug]]/page.tsx` catches every URL.
   For `/about` it receives `params.slug = ['about']`; for `/` it receives nothing.
2. **URL → slug.** `slugFromParams()` turns `['about']` into the slug `about`, and `/` into `home`.
3. **Read the page.** `fetchPage()` asks Payload for the page whose `slug` equals `about`, through
   `src/lib/read.ts` (CI fails any direct `payload.find` in `src/`). `depth: 1` makes images arrive
   as `{ url, alt, width, height }` instead of an ID.
4. **Not found?** No published page with that slug → `notFound()` → `not-found.tsx` (HTTP 404).
   Exception: `/` with no `home` page shows the Welcome screen.
5. **Render the layout.** The page's `layout` is an array, one item per section, each with a
   `blockType`. `RenderBlocks` switches on `blockType`, cleans the data (`null` → `undefined`,
   links → `{ label, href }`) and renders the matching section component.
6. **SEO.** `generateMetadata()` in the same route reads the same page (one database read, shared
   through React `cache`) and sets the `<title>` and description from the page's SEO tab.

---

## 4. Adding your first block (the 8-step workflow)

Before any section: `docs/build-guide/DESIGN-TOKENS.md` must exist with its Checklist ticked (see
[FIGMA-TOKENS.md](FIGMA-TOKENS.md) → "The gate"). Then follow [COMPONENT-GUIDE.md](COMPONENT-GUIDE.md):

| Step | What | File |
|---|---|---|
| 1. Read the design | the Figma frame for the section | Figma |
| 2. Field map | which fields the editor fills in | — |
| 3. Block config | the fields above | `src/blocks/<Name>.ts` |
| 3b. Register it | add to the list | `src/blocks/pageBlocks.ts` |
| 4. Types | `pnpm generate:types:payload` | `src/payload-types.ts` |
| 5. Section component | markup with inline Tailwind classes, `<Heading>`, `<Prose>` | `src/components/<client>/sections/<Name>.tsx` |
| 6. Wire it | one `case '<slug>'` | `src/components/blocks/RenderBlocks.tsx` |
| 7. Migration | `pnpm migrate:create <name>` then `pnpm db:migrate:local` | `src/migrations/` |
| 8. Verify | `pnpm lint`, the admin, both screen sizes | — |

---

## 5. Common mistakes and what they look like

| You see | Cause | Fix |
|---|---|---|
| A section is missing on the page | No `case` for its `blockType` in `RenderBlocks` (it hits `default: return null`) | Add the case |
| The block is not in the admin's "Add block" menu | Not added to `pageBlocks.ts` | Add it |
| `Property 'heading' does not exist on type …` | Types are stale | `pnpm generate:types:payload` |
| Admin error "no such table / column" | Schema changed, no migration | `pnpm migrate:create <name>` then `pnpm db:migrate:local` |
| The page 404s after saving | Saved as a draft, not published | Press **Publish** |
| "Required before publishing: meta.title" | SEO tab empty | Fill the SEO tab |
| An image shows as nothing | The upload arrived as an ID (depth 0) | Keep `depth: 1` in the page route |
| A Tailwind class does nothing | It was built from a string (`grid-cols-${n}`) | Write each class out in full |

---

## 6. What this copy is

**Kept:** the Payload + Next + OpenNext + Cloudflare setup, roles and access, the
`read.ts` / `SiteImage` / platform seams, SEO, redirects, Form Builder, caching, integrations and
the CI gates. `wrangler.jsonc` and `src/config/site.config.ts` hold **placeholder** names and IDs.

**Not for deploying.** This is a local copy with no Git history and no Cloudflare resources.
A real client clone comes from Flux.

**Rule adjustments.** `docs/build-guide/RULES-ADJUSTMENTS.md` lists every place this client's site breaks a
rule in COMPONENT-GUIDE.md to match Figma: the rule, what was done instead, why, and the files.
One `RA-n` entry each, added during builds; entries are never deleted, only marked `Withdrawn`.
The entries belong to the current client: they are not defaults for a new one.
