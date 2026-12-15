# Forms: how they are made and how they load

The house pattern for forms, taken from the Elewana build (`elewanacollection.com`) so every site
handles forms the same way. Names below (`enquire`, `/api/enquiry`) are examples; each project
picks its own.

> Status in this starter: the admin side (Form Builder, spam check, email, CRM seam) is installed.
> The website side (the form section, the save route, the thank-you page) is **not built yet**.
> Build it from this guide when the first design with a form arrives.

---

## 1. The three kinds of form

| Kind | Example | Who builds the questions | Where answers go |
|---|---|---|---|
| **Enquiry form** (the main one) | "Plan your stay" at `/enquire` | **The editor**, in Admin → Forms | Saved in Admin → **Form submissions**, emailed, sent to the CRM |
| **Newsletter sign-up** | pop-up, newsletter band | Fixed in code (name + email) | Saved in Admin → **Newsletter subscribers** |
| **Contact form** | a simple "message us" box | Fixed in code (`ContactForm`) | Emailed + CRM only, not saved |

Pick by asking: **should the client be able to change the questions?** Yes → enquiry form (Form
Builder). No → a fixed form in code.

---

## 2. Enquiry form: how it is MADE (admin side)

```
Admin → Forms → Create New
  ├ Title              "Plan your stay"
  ├ Slug (address key) "enquire"            ← how the website finds this form
  ├ Fields             the questions, in order (Step, Text, Drop-down, Choice cards …)
  ├ Page               banner kicker, heading, photo shown above the form
  ├ Emails             who gets an email when someone sends it
  └ Confirmation       where the visitor goes after sending (the thank-you page)
```

The files:

| File | What it holds |
|---|---|
| `src/payload.config.ts` → `formBuilderPlugin({...})` | Switches the plugin on; access rules; which field types editors get |
| `src/fields/<site>Form.ts` (Elewana: `enquiryForm.ts`) | The **question types** the design needs, as blocks, plus the extra form fields (`slug`, `page`) and submission fields (`summary`, `status`, `source`, `notes`) |

Rules:
- **Question types follow the design.** If the Figma form has steps, choice cards or multi-pick
  drop-downs, define them as blocks in `src/fields/<site>Form.ts` and turn the plugin's stock
  types off (`fields: { text: false, … , ...yourBlocks }`). Elewana's types: `step`, `enqText`,
  `enqTextarea`, `enqSelect`, `enqMulti`, `enqCards`. A plain form can keep the stock types.
- Every question has a **`name`** (e.g. `firstName`): its key in the saved answers, emails and CRM.
  Letters and numbers only; never rename it once submissions exist.
- **`form-submissions` create access stays `anyone`** (BUILD-HANDBOOK §12). Only staff read them.
- Saving a form purges the site cache (`afterChange` hook), so the page shows the new questions.
- New fields on `forms` or `form-submissions` are a schema change: `pnpm migrate:create`.

---

## 3. Enquiry form: how it LOADS and SENDS (website side)

```
Visitor opens /enquire
   │
   ▼
src/app/(frontend)/enquire/page.tsx          page route, dynamic
   │   <EnquiryPage slug="enquire" />
   ▼
EnquiryPage.tsx            (server)          reads the form by its slug via src/lib/read.ts
   │                                         turns it into a plain "definition" (lib/<site>Form.ts)
   │                                         404 if the form does not exist
   ▼
EnquiryFormView.tsx        (client)          draws the steps and questions in the design
   │                                         shows the Turnstile spam check on the last step
   │  visitor clicks Send → fetch POST /api/enquiry  { form: "enquire", values, turnstileToken }
   ▼
src/app/(frontend)/api/enquiry/route.ts      (server)
   1. load the same form by slug, build the same definition
   2. check the answers AGAINST THE DEFINITION (only its fields, only its options)
   3. check Turnstile
   4. SAVE to form-submissions        ← must succeed, or tell the visitor it failed
   5. the plugin emails the team (the form's Emails)        best-effort
   6. deliverLead() → CRM (src/lib/crm.ts)                  best-effort
   │  returns { ok, redirect }
   ▼
Visitor is sent to /enquire/thank-you          (noindex; wording from Site settings)
```

The files, one job each:

| File | Job |
|---|---|
| `src/lib/<site>Form.ts` | **Shared by page and route:** `buildDefinition(form)` and `validate(definition, values)`. The page and the server use the same code, so what the browser shows is exactly what the server accepts |
| `src/components/<site>/enquiry/EnquiryPage.tsx` | Server: read the form, 404 if missing, pass the definition down |
| `src/components/<site>/enquiry/EnquiryFormView.tsx` | Client: draw it, hold the answers, Turnstile, POST, redirect |
| `src/app/(frontend)/enquire/page.tsx` | The route: `<EnquiryPage slug="enquire" />`. A second form is a second route with its own slug (Elewana: `/enquire/skysafari`) |
| `src/app/(frontend)/api/enquiry/route.ts` | Check, save, email, CRM |
| `src/app/(frontend)/enquire/thank-you/page.tsx` | The confirmation screen, `robots: { index: false }` |

Rules:
- **Never trust the browser.** The server rebuilds the definition and validates against it. A
  value not in the form's options is rejected.
- **Save first, then email and CRM.** Saving failing → error to the visitor. Email or CRM failing →
  log it, still succeed (the enquiry is safe in the admin).
- **Escape what the visitor typed** before putting it in an email's HTML: `escapeHtml` /
  `escapeHtmlMultiline` from `src/lib/html.ts`, and `singleLine` for a subject. See the contact
  route for the example.
- CRM goes through `deliverLead()` in `src/lib/crm.ts` (REST + `fetch`). Never install a vendor SDK.
- Read forms only via `findDocs` in `src/lib/read.ts` (explicit `depth` and `select`).
- Form pages are dynamic (`force-dynamic`); no static generation.

To put a form **inside a page** instead of on its own route, make a block (e.g. "Enquiry form")
with a relationship to `forms`; `RenderBlocks` renders `EnquiryFormView` with that form's definition.
Same route, same checks.

---

## 4. Newsletter sign-up

```
NewsletterPopup / NewsletterBand (client) → POST /api/newsletter { firstName, email, turnstileToken }
   → validate with a zod schema (src/lib/newsletterSchema.ts)
   → check Turnstile
   → save to newsletter-subscribers (already subscribed = success, no duplicate)
```

| File | Job |
|---|---|
| `src/collections/NewsletterSubscribers.ts` | The list in the admin. Personal data: `read` staff only, `create` staff only (the route creates the record server-side), `delete` admin |
| `src/lib/newsletterSchema.ts` | The zod schema, shared by the form and the route |
| `src/app/(frontend)/api/newsletter/route.ts` | Validate, Turnstile, save |
| `src/components/<site>/NewsletterPopup.tsx` / a `NewsletterBand` section | The form the visitor sees |

To send subscribers on to Mailchimp/Brevo etc., add it to the route with `fetch` to their REST API.

## 5. Contact form (fixed questions)

Already in the starter as the pattern: `src/components/ContactForm.tsx` (react-hook-form + zod +
Turnstile) → `src/app/(frontend)/api/contact/route.ts` → email + `deliverLead()`. Schema shared in
`src/lib/contactSchema.ts`. Not saved in the admin; if the client needs a record, use an enquiry form
instead.

---

## 6. Settings a form needs

| Setting | Where | Without it |
|---|---|---|
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` | env / Worker secret | no spam check widget |
| `RESEND_API_KEY` | Worker secret | emails are written to the console, not sent |
| `LEAD_DELIVERY`, `LEAD_WEBHOOK_URL`, `HUBSPOT_*` | env | no CRM handoff (email only) |
| Thank-you wording | Admin → Site settings | default text |

Full list: `docs/CONFIGURATION.md`.

## 7. Checklist before hand-back

- [ ] A real submission on staging appears in Admin → Form submissions and the team gets the email
- [ ] A changed question in the admin shows on the site after saving
- [ ] Sending with a missing required answer shows the error, nothing is saved
- [ ] The thank-you page is not in the sitemap and is `noindex`
- [ ] `form-submissions` create access is still `anyone`
