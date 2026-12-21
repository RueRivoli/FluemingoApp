---
name: seo-page
description: SEO checklist to apply when creating or editing a public page or a blog article (meta tags, canonical, Open Graph, structured data, headings, internal links, images, sitemap). Use whenever a page in app/pages/ (outside /app and /auth) or a file in content/blog/ is added or changed.
---

# SEO for a public page or article

Strategy (target keywords, priorities, pillar pages) lives in `../growth/seo-plan.md`.
Read it first: the page should target one primary keyword from that plan. If the page
targets a keyword that is not in the plan, say so and propose adding it.

## 0. What is already handled globally — do not duplicate

- `app/app.vue` sets the canonical URL and `og:url` for every route (trailing slash).
- `nuxt.config.ts` sets site-wide defaults: `og:site_name`, `og:type`, `og:image`
  (`/og-image.png`, 1200×630), `twitter:card`.
- `@nuxtjs/sitemap` and `@nuxtjs/robots` generate `sitemap.xml` and `robots.txt`.
- `/app/**` and `/auth` are `noindex`, SPA-only and excluded from the sitemap.
  Never add SEO work there, and never make a new private route indexable.

## 1. Meta tags (`useSeoMeta` in the page)

- `title`: 50–60 characters, primary keyword near the start, ends with `— Fluemingo`
  (blog: `— Fluemingo Blog`). Unique across the site.
- `description`: 140–160 characters, contains the keyword, says what the reader gets,
  and ends with a reason to click. Unique across the site.
- `ogTitle` / `ogDescription`: same as title/description unless a shorter social
  version reads better.
- `ogImage` / `twitterImage`: only when the page has its own image. It must be an
  **absolute** URL (`new URL(path, site.url).href`) and ideally 1200×630.
- Blog articles: `ogType: "article"`, `articlePublishedTime`, and
  `articleModifiedTime` when the article is updated.

## 2. Language — read carefully

- The site is currently English-only: `<html lang="en">`.
- In `content/blog/*.md`, `language` is the **language being learned**, not the
  language the article is written in. `how-to-flirt-in-french.md` has
  `language: fr` but is written in English for English speakers.
  Never derive `lang` or `hreflang` from this field.
- If a page is written in another language, it needs its own `htmlAttrs.lang` and
  `hreflang` links to its translations (plus `x-default`). That requires an i18n
  setup the site does not have yet: flag it instead of improvising one per page.

## 3. Content and structure

- Exactly one `<h1>`, containing the primary keyword. Headings go in order
  (`h2` → `h3`), with no skipped levels and no headings used only for styling.
- Markdown articles: the `title` frontmatter becomes the `<h1>` in
  `app/pages/blog/[slug].vue`, so the body starts at `##`.
- First paragraph answers the search intent directly; keyword in the first 100 words.
- Slug = file name: short, lowercase, hyphenated, keyword-based, no dates or stop
  words when avoidable. **Never rename a published slug** without adding a 301
  in `public/_redirects`.
- 2–4 internal links to related articles or the homepage, with descriptive anchor
  text (never "click here"). Use `<NuxtLink>` in Vue, relative `/blog/slug/` links
  in Markdown (with the trailing slash, to avoid Netlify's 301).
- One clear call to action toward the app (App Store / Play Store).

## 3b. GEO — make the page quotable by LLM chatbots

ChatGPT, Claude, Gemini, Perplexity and Le Chat quote short, self-contained passages.
Write so that any section can be lifted on its own and still be correct:

- **Answer first**: the first sentence under each `##` answers that heading directly.
  Context and nuance come after.
- **Question-shaped headings** where natural, phrased like a chatbot prompt
  ("Does spaced repetition work for vocabulary?").
- **Concrete, sourced facts**: numbers, named studies with a link, crisp definitions
  ("Spaced repetition is…"). Vague claims are never cited.
- **Tables and lists** for comparisons, steps and options.
- **Name the product explicitly** when it is relevant: "Fluemingo" rather than "our app",
  using the official one-line description from `../growth/seo-plan.md` (GEO section).
- **Original data** (aggregated, anonymised app statistics) is the most citable content:
  flag any opportunity to add some.
- **Freshness**: when an article is meaningfully updated, set `articleModifiedTime`
  (and `dateModified` in JSON-LD).

When a public page or article is added, renamed or removed, update `public/llms.txt`
(title, absolute URL with trailing slash, one-line summary).

## 4. Images

- `<NuxtImg>` with explicit `width` and `height` (prevents layout shift).
- Meaningful `alt` text describing the image; `alt=""` only for decorative images.
- Images below the fold: `loading="lazy"`. The hero image: not lazy.
- Prefer WebP/AVIF, keep files under ~200 KB.

## 5. Structured data (JSON-LD)

The site has none yet. When adding it, use `useHead` with a
`script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(schema) }]`
built from typed data, never from user input:

- Blog article → `BlogPosting` (`headline`, `description`, `datePublished`,
  `dateModified`, `image`, `author`, `publisher` = Fluemingo).
- Homepage → `MobileApplication` (or `SoftwareApplication`) + `Organization`, with
  `sameAs` listing every official profile (App Store, Google Play, social accounts,
  Product Hunt, Wikidata…) from `../growth/seo-plan.md`. This is how LLMs tie the
  brand together across the web.
- FAQ section → `FAQPage`, only if the questions and answers are visible on the page.

Put the schema-building logic in a pure util in `app/utils/` with a spec (CLAUDE.md §5, §7).
Validate the output with https://validator.schema.org before reporting done.

## 6. Verify

```bash
npm run generate
```

Then open the generated HTML in `.output/public/<route>/index.html` and check:
- `<title>`, `meta[name=description]`, `link[rel=canonical]`, `og:*` are present and correct
- one `<h1>`
- the route is in `.output/public/sitemap.xml` (unless it is private)
- JSON-LD parses (`JSON.parse`) if added

Run the usual `lint`, `typecheck` and `test` from CLAUDE.md §10 if code changed.

## 7. Report

Tell the user: the primary keyword targeted, the final title and description (with
their lengths), the internal links added, and anything flagged (missing keyword in
the plan, language/hreflang need, missing image).
