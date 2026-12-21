/**
 * @file Unit tests for blogSchema.
 *
 * Covers:
 * - BlogPosting fields and dateModified fallback
 * - VideoObject entries, only when the article has videos
 * - Escaping of "<" in the serialised JSON-LD
 */
import { buildBlogSchema, serializeJsonLd } from "./blogSchema";

const input = {
  title: "Title",
  description: "Description",
  date: "2026-01-01",
  url: "https://fluemingo-app.com/blog/a/",
  image: "https://fluemingo-app.com/og-image.png",
  siteName: "Fluemingo",
  siteUrl: "https://fluemingo-app.com",
};

describe("buildBlogSchema", () => {
  it("falls back to the publication date and omits video without videos", () => {
    const schema = buildBlogSchema(input);

    expect(schema.dateModified).toBe("2026-01-01");
    expect(schema).not.toHaveProperty("video");
  });

  it("describes each embedded video", () => {
    const videos = [{ id: "mzvUofkiErc", title: "V", uploadDate: "2026-01-02" }];

    expect(buildBlogSchema({ ...input, videos })).toMatchObject({
      video: [{ "@type": "VideoObject", name: "V", uploadDate: "2026-01-02" }],
    });
  });
});

describe("serializeJsonLd", () => {
  it("cannot close the script tag", () => {
    expect(serializeJsonLd({ a: "</script>" })).not.toContain("<");
  });
});
