# SATCON Engineers Pvt. Ltd. — website

Commercial website for **SATCON Engineers Private Limited**, a Pune manufacturer of scaffolding, shuttering and formwork systems (brand established 2007, incorporated 26 April 2024).

Plain static site: no framework, no build step needed to host it. GitHub Pages serves the repo root.

## Pages

| Page | What's on it |
|---|---|
| `index.html` | Interactive tower-crane hero (steer the trolley, lower slab panels to build the tower), scroll-built cuplock tower in six steps, product bento, quick slab estimator, stacking process cards, applications, why SATCON |
| `products.html` | 8 product families with filter + search, a details drawer with typical specifications, a "quote list", and a two-question system finder |
| `estimator.html` | Material estimator (props / cuplock / jacks / plates from slab size and height) and a 3-step quote form that autosaves and pulls in the quote list and estimate |
| `about.html` | Story, a horizontal milestone timeline carried by a crane trolley, values, corporate information (CIN etc.) |
| `contact.html` | Call / visit / company cards, quick enquiry form, map, FAQ |
| `404.html` | Not-found page |

## Logo

Redrawn as clean vectors from SATCON's own compass emblem ("To Build the Nation"). `assets/img/`:
- `satcon-badge.svg`: full-colour round badge (navy + orange) for white backgrounds
- `satcon-badge-dark.svg`: the badge for dark backgrounds
- `satcon-badge-mono.svg`: one-colour version (stamps, letterheads, engraving)
- `satcon-logo.svg` / `satcon-logo-dark.svg`: horizontal lockup, badge + SATCON wordmark + "To build the nation"
- `favicon.svg`, `satcon-emblem-dark.svg`: compass emblem without ring text, for small sizes
- `apple-touch-icon.png`, `og.png` (social share image)

Brand colours: navy `#14285A`, orange `#F26B21`. All logo text is outlined, so no font is needed.

## Editing

- Content lives in `src/`: pages in `src/pages/`, shared header/footer in `src/partials/`, company details and the product catalogue in `src/site.json`, product line drawings in `src/draw.mjs`.
- After editing, run `node build.mjs`. It writes the `.html` files, `sitemap.xml` and `robots.txt` to the repo root.
- Styles: `assets/css/main.css` (design tokens at the top). Scripts: `assets/js/site.js` (motion, page transitions), `crane.js` (hero crane), `tools.js` (estimators, catalogue, forms).
- GSAP, ScrollTrigger and Lenis are in `assets/vendor/`. Fonts are self-hosted in `assets/fonts/`.

### Connecting the forms

In `src/site.json`:
- `formEndpoint`: a URL that accepts a JSON POST (Formspree, a CRM webhook, Google Apps Script…). When set, enquiries post there.
- `whatsapp`: a WhatsApp number (digits, with country code). When set and there is no endpoint, forms open WhatsApp with the enquiry filled in.
- `email`: when set, it appears on the site, and forms fall back to opening a pre-filled email.

`whatsapp` is now set to the number on the business card (+91 96118 65590) and there is no endpoint, so the quote form and the quick enquiry open WhatsApp with the enquiry filled in. With all three empty, a submitted form shows the enquiry summary with **Copy** and **Call** buttons. Each enquiry is tagged Hot / Warm / Nurture from its timeline and carries its traffic source.

## Content for the client to confirm

Registry details were taken from public company-data listings (Tracxn, InstaFinancials, IndiaFilings) that cite MCA records:
- Name SATCON ENGINEERS PRIVATE LIMITED · CIN U25119PN2024PTC230458 · incorporated 26 April 2024 · RoC Pune
- Registered office: Sr. No. 74/2, Sant Nagar, Lohegaon–Wagholi Road, Pune 411047
- Activity shown as NIC 25119 (structural metal products), inferred from the CIN

Contact details come from the company's business card: Avinash Kolaki, +91 96118 65590 (used as the main and WhatsApp number), +91 83085 52515, office +91 20 2668 2715, fax +91 20 2668 9893, satconpune@gmail.com, marketing@satcon.co.in (hidden, old domain), SATCON House, 74/2, Lane No. 1, Sant Nagar, next to Pune Airport, Lohagaon, Pune 411047. The About page lists SATCON House as the head office and the MCA address above as the registered office.

Photos: `assets/img/photos/` holds the head office (SATCON House) and the manufacturing unit, supplied by the client and converted to WebP. The factory's address is not on the card, so the site gives none.

Work gallery: `gallery.html` shows 28 photos supplied by the client: executed work plus products and stock. One duplicate, one blurry shot and one diagram carrying another company's Alibaba watermark were left out. Two refinery images in `assets/img/art/` are used only as unlabelled background art (home "Industrial plants" row, About "What we stand for"). Camera watermarks and date stamps were cropped off. Photos and their titles, captions and categories live in `src/work.json`, and the images are in `assets/img/work/` (800 px and 1600 px WebP). To add a photo, save both sizes there and add an entry to `work.json`. The captions describe what each photo shows; project names, clients and locations were not given, so none are stated.

Clients: `src/clients.json` lists 54 client names from the client's document (typed names plus the names on its logos). They appear as a moving band on the home page and as a numbered list on About (`about.html#clients`). A logo wall (home and About) shows the 26 logos from the client's document (`assets/img/clients/`, listed in `src/client-logos.json`). They are only about 100 px wide, so they are shown at their real size; replace any file with a sharper one of the same name. Logos for the other 28 clients (including Reliance, Shapoorji Pallonji, Godrej, Gammon, Ahluwalia, Dilip Buildcon) still need to be added. This session's network could not reach Wikipedia or company websites to download them. Spellings tidied: CemIndia, Consolidated, Punj Lloyd Ltd, Power Mech, Serene Properties, Mahalaxmi (written "MAHALXMIO"). Left out: one unreadable "MB" logo and two fragments ("Engineering and Construction Company", "Roads & Infrastructures").

Office photo: cropped to the blue SATCON facade (the plain side wall with drain pipes is out of frame) and lightly toned.

Please confirm or supply:
1. **WhatsApp**: confirm +91 96118 65590 is on WhatsApp, since all enquiries go there. Otherwise change `whatsapp` in `site.json`.
2. **Business hours**: "Mon – Sat · 9:30 am – 6:30 pm" is a placeholder.
3. **Reply promise**: "We reply to every enquiry within one working day" is drafted.
4. **Product specifications** are typical industry sizes (e.g. 48.3 mm cuplock tube, 600×600 plates, 2.0–4.0 m props), labelled "typical" on the site. Replace them with SATCON's actual sizes and finishes.
5. **Manufacturing unit**: share its location if it should appear on the site and map.
6. **GSTIN**: the GST number on IndiaMART appears to belong to the earlier proprietorship, so it is not shown. Add the company's GSTIN if wanted.
7. **Gallery captions**: check each photo's title and caption in `src/work.json`, and send project names, clients or locations if they can be shown.
8. **Clients**: confirm the spellings in `src/clients.json`, and the full names behind the two fragments. Larger logo files (SVG or 400 px+) would allow a logo wall.
8a. **Directors / team, testimonials and certifications**: none were invented. Send real ones to add a proof section.
9. **Domain**: the site is served at `https://satconengineers.com` (the `CNAME` file GitHub added). `siteUrl` in `site.json` matches it, so canonical links, the sitemap and share previews point there.
10. **Marketing email**: the card's marketing@satcon.co.in is on the old domain, so it is hidden (`email2` is empty in `site.json`). Fill `email2` in again with a working address, e.g. one on satconengineers.com, to show it on the contact page and footer.
