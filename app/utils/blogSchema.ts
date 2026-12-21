/** A YouTube video embedded in a blog article (frontmatter `videos`). */
export interface BlogVideo {
  id: string;
  title: string;
  /** ISO date (YYYY-MM-DD) of the YouTube upload */
  uploadDate: string;
}

export interface BlogSchemaInput {
  title: string;
  description: string;
  date: string;
  updated?: string;
  url: string;
  image: string;
  siteName: string;
  siteUrl: string;
  videos?: BlogVideo[];
}

/** YouTube's stable 16:9 thumbnail for a video. */
export function getYoutubeThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
}

function buildVideoObject(video: BlogVideo, description: string) {
  return {
    "@type": "VideoObject",
    name: video.title,
    description,
    thumbnailUrl: getYoutubeThumbnail(video.id),
    uploadDate: video.uploadDate,
    embedUrl: `https://www.youtube.com/embed/${video.id}`,
  };
}

/** Builds the schema.org JSON-LD of a blog article and its embedded videos. */
export function buildBlogSchema(input: BlogSchemaInput) {
  const organization = {
    "@type": "Organization",
    name: input.siteName,
    url: input.siteUrl,
  };
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.title,
    description: input.description,
    datePublished: input.date,
    dateModified: input.updated ?? input.date,
    image: input.image,
    mainEntityOfPage: input.url,
    author: organization,
    publisher: organization,
    ...(input.videos?.length
      ? {
          video: input.videos.map((v) => buildVideoObject(v, input.description)),
        }
      : {}),
  };
}

/** Serialises JSON-LD so that no value can close the surrounding <script> tag. */
export function serializeJsonLd(schema: object): string {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}
