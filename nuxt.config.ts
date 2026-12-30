import tailwindcss from "@tailwindcss/vite";

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: true },
  css: [
    "~/assets/css/tailwind.css",
    "~/assets/css/variables.css",
    "@fortawesome/fontawesome-pro/css/fontawesome.min.css",
    "@fortawesome/fontawesome-pro/css/solid.min.css",
    "@fortawesome/fontawesome-pro/css/regular.min.css",
    "@fortawesome/fontawesome-pro/css/light.min.css",
    "@fortawesome/fontawesome-pro/css/thin.min.css",
    "@fortawesome/fontawesome-pro/css/duotone.min.css",
  ],

  // Used by @nuxtjs/sitemap, @nuxtjs/robots and the canonical / og:url tags (app/app.vue).
  // Netlify redirects /page to /page/, so every public URL ends with a slash.
  site: {
    url: "https://fluemingo-app.com",
    name: "Fluemingo",
    trailingSlash: true,
  },

  app: {
    head: {
      htmlAttrs: { lang: "en" },
      title: "Fluemingo App — Learn & Progress Faster",
      meta: [
        {
          name: "description",
          content:
            "Learn French or English with movie clips, music, videos, news articles and audiobooks. Save every new word as a flashcard. On iOS and Android.",
        },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        // Defaults for link previews; pages override title/description via useSeoMeta.
        { property: "og:site_name", content: "Fluemingo" },
        { property: "og:type", content: "website" },
        {
          property: "og:image",
          content: "https://fluemingo-app.com/og-image.png",
        },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        {
          name: "twitter:image",
          content: "https://fluemingo-app.com/og-image.png",
        },
      ],
      link: [
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        {
          rel: "icon",
          type: "image/png",
          sizes: "16x16",
          href: "/favicon-16x16.png",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "32x32",
          href: "/favicon-32x32.png",
        },
        {
          rel: "apple-touch-icon",
          sizes: "180x180",
          href: "/apple-touch-icon.png",
        },
        { rel: "manifest", href: "/site.webmanifest" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800&display=swap",
        },
      ],
    },
  },

  compatibilityDate: "2025-07-15",

  vite: {
    plugins: [tailwindcss()],
  },
  modules: [
    "@nuxt/image",
    "@nuxt/content",
    "@primevue/nuxt-module",
    "@nuxtjs/robots",
    "@nuxtjs/sitemap",
    "@pinia/nuxt",
  ],

  // Links point straight at /page/ instead of bouncing through Netlify's 301.
  experimental: {
    defaults: { nuxtLink: { trailingSlash: "append" } },
  },

  // Private pages: <meta name="robots" content="noindex"> and left out of the sitemap.
  // (Not Disallowed in robots.txt on purpose: crawlers must fetch the page to see noindex.)
  // They are client-only (SPA): no SEO needed, and auth only exists in the browser.
  routeRules: {
    "/auth": { ssr: false, robots: false },
    "/app/**": { ssr: false, robots: false },
    "/admin/**": { ssr: false, robots: false },
  },

  sitemap: {
    exclude: ["/auth/**", "/app/**", "/admin/**"],
  },

  // GEO: explicitly welcome AI crawlers so the site can be cited by LLM chatbots.
  // A bot matching a named group ignores the "*" group, so the groups only allow:
  // never add a Disallow here without also excluding the private routes.
  // Strategy: ../growth/seo-plan.md (GEO section).
  robots: {
    groups: [
      {
        comment: ["AI search and user-triggered fetches (citations in answers)"],
        userAgent: [
          "OAI-SearchBot",
          "ChatGPT-User",
          "Claude-SearchBot",
          "Claude-User",
          "PerplexityBot",
          "Perplexity-User",
          "MistralAI-User",
        ],
        allow: ["/"],
      },
      {
        comment: ["AI training crawlers (brand knowledge inside the models)"],
        userAgent: [
          "GPTBot",
          "ClaudeBot",
          "Google-Extended",
          "Applebot-Extended",
          "CCBot",
        ],
        allow: ["/"],
      },
    ],
  },

  primevue: {
    importTheme: { from: "@/theme/fluemingo.ts" },
  },

  // Pages only reached by redirect are not found by the crawler: list them explicitly.
  // /app/ and /admin/ are the SPA shells their sub-pages are rewritten to (public/_redirects).
  nitro: {
    prerender: {
      routes: ["/auth", "/app", "/admin"],
    },
  },

  // Overridable at build time with NUXT_PUBLIC_SUPABASE_URL / NUXT_PUBLIC_SUPABASE_ANON_KEY.
  // Defaults to the testing project; switch to https://mpsvgcdpovjchxirsdee.supabase.co for production.
  runtimeConfig: {
    public: {
      supabaseUrl: "https://smkvrbluonhsbjjhrdch.supabase.co",
      supabaseAnonKey: "",
    },
  },

  image: {
    domains: ["api.dicebear.com"],
  },
});
