import { defineCollection, defineContentConfig, z } from "@nuxt/content";

export default defineContentConfig({
  collections: {
    blog: defineCollection({
      type: "page",
      source: "blog/**/*.md",
      schema: z.object({
        title: z.string(),
        description: z.string(),
        date: z.string(),
        language: z.string().default("en"),
        // Set when a published article is meaningfully updated.
        updated: z.string().optional(),
        image: z.string().optional(),
        // YouTube videos embedded in the article. A video listed here is "used":
        // scripts/blog-videos.mjs never proposes it again.
        videos: z
          .array(
            z.object({
              id: z.string(),
              title: z.string(),
              uploadDate: z.string(),
            }),
          )
          .optional(),
      }),
    }),
  },
});
