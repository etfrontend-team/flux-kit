# Content model: how the CMS is organised

How to structure the admin for a client site: which content is a **Page**, which gets its **own
collection**, and the exact files to touch when you add one. This is the house pattern, taken from
the Elewana build (`elewanacollection.com`) and generalised so every new site is organised the
same way, whatever its sections and URLs are called.

> Read this before adding any collection. Every collection is a schema change, so it needs
> `pnpm migrate:create <name>` (see README → "Schema changes (migrations)").

---

## 1. The one question

For every new kind of content, ask:

> **Will there be many of these, all with the same shape?**

| Answer | It becomes | Example |
|---|---|---|
| No, it is one of a kind | a document in **Pages** | Home, About, Contact, Terms, the `/destinations` overview |
| Yes, and each one has its own URL | a **section collection** | Destinations → `/destinations/masai-mara` |
| Yes, but they only appear as cards inside other pages | a **card collection** | Stays (lodges listed on several pages) |
| Yes, and other content is filed under them | a **category collection** | Journal categories, Stay categories |

Never fake a hierarchy by typing a path into a Page slug (`destinations/masai-mara`). It works, but
editors can mistype it, the item gets none of the section's own fields, and the admin list mixes
everything together.

---

## 2. What the admin looks like

The Elewana sidebar, as a reference shape:

```
Pages                         one-off pages            /, /about, /destinations (overview)
Destinations                  section collection       /destinations/<slug>
Experiences                   section collection       /experiences/<slug>
Travel types                  section collection       /travel-types/<slug>
Journal ▸ Articles            section collection       /journal/<slug>
        ▸ Categories          category collection      (no URL)
Stays   ▸ Stays               card collection          (no URL)
        ▸ Stay categories     category collection      (no URL)
Media   ▸ Media, Media categories
Globals: Site settings, Header, Footer
```

Related collections share a sidebar heading through `admin.group` (`'Journal'`, `'Stays'`).

**The URL and the collection's internal name are separate.** Each project chooses its own URL
prefixes (`/journal/`, `/safaris/`, `/rooms/` …). The collection slug (`journal-articles`) is an
internal database name. The two are linked in one place, the section registry (§4, step 1), and
nothing else guesses one from the other.

---

## 3. Naming conventions

| Thing | Convention | Example |
|---|---|---|
| File | `src/collections/<PascalPlural>.ts` | `Destinations.ts`, `JournalArticles.ts` |
| Export | same as the file | `export const Destinations` |
| Collection `slug` (DB name) | kebab-case plural | `destinations`, `journal-articles` |
| `labels` | always set both | `{ singular: 'Destination', plural: 'Destinations' }` |
| Title field | `name` for things, `title` for writing | Destination `name`, Article `title` |
| URL prefix | whatever the client's sitemap says | `destinations`, `journal` |
| Route folder | `src/app/(frontend)/<prefix>/[slug]/page.tsx` | `destinations/[slug]/page.tsx` |
| Category collection | `<Parent>Categories`, grouped with its parent | `JournalCategories`, `group: 'Journal'` |

---

## 4. Recipe: add a section collection (has its own URL)

Worked example: Destinations at `/destinations/<slug>`. Replace the names with your own.

### Step 1: the section registry (once per project, then one line per section)

`src/config/sections.ts` maps each section collection to its URL prefix. The route, sitemap, SEO
URL, live preview and cache purge all read from this, so a prefix is never typed twice.

```ts
/**
 * Section collections: each document is served at /<prefix>/<slug>.
 * The collection slug (database name) and the URL prefix are set separately on purpose.
 */
export const SECTIONS = [
  { collection: 'destinations', prefix: 'destinations' },
  // { collection: 'journal-articles', prefix: 'journal' },
] as const

export type SectionCollection = (typeof SECTIONS)[number]['collection']

/** The public path of a section document, e.g. /destinations/masai-mara. */
export const sectionPath = (collection: string, slug: string | null | undefined) => {
  const section = SECTIONS.find((s) => s.collection === collection)
  return section && slug ? `/${section.prefix}/${slug}` : null
}

/** The URL prefixes, so Pages can refuse a slug that would collide with a section. */
export const SECTION_PREFIXES: string[] = SECTIONS.map((s) => s.prefix)
```

### Step 2: the collection file

`src/collections/Destinations.ts`. Model it on `Pages.ts`, keep the same access rules, and add the
section's own fields.

```ts
export const Destinations: CollectionConfig = {
  slug: 'destinations',
  labels: { singular: 'Destination', plural: 'Destinations' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'country', '_status', 'updatedAt'],
    // group: 'Safari',            // optional sidebar heading
    livePreview: { url: ({ data }) => `${getServerURL()}${sectionPath('destinations', data?.slug)}` },
  },
  access: {
    read: ({ req: { user } }) => (user ? true : { _status: { equals: 'published' } }),
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdmin,
  },
  versions: { drafts: { autosave: { interval: 375 } }, maxPerDoc: 25 },
  hooks: { afterChange: [/* purge, step 6 */], afterDelete: [/* purge, step 6 */] },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug', type: 'text', unique: true, index: true,
      admin: { description: 'The page address: /destinations/<slug>. Filled in from the name when left empty.' },
      // Editors may leave it blank; it is generated from the name (src/lib/slug.ts).
      hooks: { beforeValidate: [({ value, siblingData }) =>
        typeof value === 'string' && value.trim() ? slugify(value)
          : typeof siblingData?.name === 'string' ? slugify(siblingData.name) : value] },
    },
    // Section-specific fields: these are why it is a collection and not a Page.
    { name: 'country', type: 'text', required: true },
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    // The page body: the same blocks as Pages, so editors build it the same way.
    { name: 'layout', type: 'blocks', blocks: pageBlocks },
  ],
}
```

Rules:
- **Drafts on** for anything with its own URL, so live preview and staging review work as they do
  for Pages. (Elewana's section collections skipped this. Don't copy that.)
- Explicit `access` on all four operations, and `delete` limited to admin (BUILD-HANDBOOK §12).
- Reuse field helpers from `src/fields/` and keep new shared ones there. Elewana's
  `featureFields()` (card title, summary and image used wherever the item is featured) is a good
  candidate to bring across when a project needs it.

### Step 3: the route

`src/app/(frontend)/destinations/[slug]/page.tsx`. A folder named after the prefix takes priority
over the catch-all `[[...slug]]` for those URLs. Copy the catch-all page and change the lookup:

- read with `findDocs` from `src/lib/read.ts` (explicit `depth` and `select`, which CI enforces);
- `notFound()` when nothing is published at that slug;
- the same `pageMetadata`, `JsonLd` and `RenderBlocks` as Pages;
- no `generateStaticParams`, `force-static` or `revalidate` (CLAUDE.md: routes are dynamic).

### Step 4: register it in `src/payload.config.ts`

| Where | Add |
|---|---|
| `collections: [...]` | `Destinations` |
| `seoPlugin({ collections })` | `'destinations'`. Make `generateURL` use `sectionPath()`, and `generateTitle` read `doc.title ?? doc.name` |
| `redirectsPlugin({ collections })` | `'destinations'`, so a redirect can point at a destination |
| `livePreview.collections` | `'destinations'` (the URL itself is set in the collection, step 2) |

### Step 5: the sitemap

`src/app/sitemap.ts` lists Pages only. Add each section collection's published documents, with
URLs from `sectionPath()`. (Elewana's sitemap missed its section pages. Don't copy that.)

### Step 6: cache clearing

Publishing has to clear the cached copy of the page, or visitors keep seeing the old one
(BUILD-HANDBOOK → "Caching and content freshness").
- If the items also appear as **cards on other pages** (the usual case), purge the whole site
  on change and delete: `purgeCacheTags([SITE_CACHE_TAG], req.payload.logger)`. This is what Elewana
  does.
- Skip draft autosaves the same way Pages does (`isDraftWrite`), or every keystroke purges.

### Step 7: stop slug clashes with Pages

Add a check to Pages' `slug` field that rejects any slug starting with one of the
`SECTION_PREFIXES` (`destinations/…`). Otherwise a Page and a Destination can both claim the same URL.

### Step 8: the overview page

`/destinations` itself is a **document in Pages** (slug `destinations`), not a route. Give it a
listing block (for example "Destinations grid") that reads the collection. Editors keep control of
the hero and intro text, and new destinations show up on it automatically.

### Step 9: schema, types, proof

```bash
pnpm generate:types              # refresh src/payload-types.ts
pnpm migrate:create destinations # commit the migration, or CI's drift gate fails the PR
pnpm preview                     # check the page, then publish and confirm the cache clears
```

Run the discipline gate (`tests/int/discipline.int.spec.ts`) before you push.

---

## 5. Recipe: card collection (no URL of its own)

Example: Stays. Do steps 2, 6 and 9 only: no route, no registry entry, no sitemap, no SEO plugin.
Leave out `slug`, `layout` and drafts unless the client asks for them. Other pages show the items
through a block that reads the collection.

## 6. Recipe: category collection

Example: Journal categories.

```ts
export const JournalCategories: CollectionConfig = {
  slug: 'journal-categories',
  orderable: true,                    // drag to reorder; filters follow this order
  labels: { singular: 'Journal category', plural: 'Journal categories' },
  admin: { group: 'Journal', useAsTitle: 'name' },
  access: { read: () => true, create: isAdminOrEditor, update: isAdminOrEditor, delete: isAdmin },
  hooks: { /* purge SITE_CACHE_TAG: names show on every listing */ },
  fields: [{ name: 'name', type: 'text', required: true, unique: true }],
}
```

The parent collection links to it with
`{ name: 'category', type: 'relationship', relationTo: 'journal-categories' }` and the same
`admin.group`. This is the CMS version of "a parent": an item **belongs to** a category; it does
not sit inside a folder. A category gets its own URL only if the client asks for
`/journal/<category>`, and in that case it becomes a section collection too.

### Media categories (already in the starter)

A category collection for images, used by photo galleries with filter buttons ("Rooms",
"Dining", "Wildlife").

| Piece | Where |
|---|---|
| The list of labels | `src/collections/MediaCategories.ts`: admin → **Media → Media categories** |
| The tag on each image | the `categories` field in `src/collections/Media.ts` (one image can have several) |
| Order of the filter buttons | drag the rows in Media categories (`orderable: true`) |

How editors use it:
1. Create the labels once in **Media categories**.
2. Open an image in **Media**, pick one or more labels in **Categories**.
3. A gallery block shows its images and builds a filter button from each label they carry.

When you build a gallery section: read the images with `depth: 1` so each image's `categories`
come back with their names, and order the buttons by the categories' own order, not
alphabetically. No gallery block ships with the starter; build it from the client's Figma with
COMPONENT-GUIDE.md.

To tie images to something else as well (Elewana links each image to a lodge so each lodge's
microsite shows its own gallery), add another `relationship` field to Media pointing at that
collection, plus a migration.

---

## Forms

Forms are their own pattern (Form Builder `forms` + `form-submissions`, newsletter subscribers,
the contact form). See [FORMS.md](FORMS.md) for how they are made in the admin and how they load
on the site.

---

## 7. Planning sheet: fill in before you build

Agree this with the client's sitemap and the Figma file before writing any collection:

| Content | Kind (§1) | Collection slug | URL prefix | Own fields | Sidebar group | Shown on |
|---|---|---|---|---|---|---|
| Destinations | section | `destinations` | `/destinations/` | country, image | — | home, /destinations |
| … | | | | | | |

One row per collection. When the sheet changes, update `src/config/sections.ts` along with it.
