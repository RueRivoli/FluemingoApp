/**
 * Helper of the /video-to-blog skill. No API key, no dependency except yt-dlp.
 *
 *   node scripts/blog-videos.mjs list               long videos not used in the blog yet
 *   node scripts/blog-videos.mjs suggest "<query>"  Google autocomplete suggestions
 *   node scripts/blog-videos.mjs check <slug>       SEO, video reuse and tweet checks
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const CHANNEL_URL = "https://www.youtube.com/@Fluemingo/videos"; // this tab excludes Shorts
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BLOG = join(SITE, "content/blog");
const TWEETS = resolve(SITE, "../growth/tweets");
const WORK = resolve(
  SITE,
  "../social-networks-content/flueming-youtube-creation-content/data/work",
);
const TWEET_MAX = 280;
const URL_WEIGHT = 23; // X counts every link as 23 characters

/** Video ids of an article: frontmatter `videos` plus the embeds in the body. */
export function extractVideoIds(markdown) {
  const frontmatter = markdown.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const declared = [
    ...frontmatter.matchAll(/^\s*(?:-\s*)?id:\s*["']?([\w-]{11})["']?\s*$/gm),
  ].map((m) => m[1]);
  const embedded = [
    ...markdown.matchAll(/::youtube-embed\{[^}]*\bid="([\w-]{11})"/g),
  ].map((m) => m[1]);
  return { declared, embedded };
}

/** Length as X counts it: links weigh 23, emoji and non-Latin characters weigh 2. */
export function tweetLength(text) {
  const withoutUrls = text.replace(/https?:\/\/\S+/g, "");
  const urls = text.match(/https?:\/\/\S+/g)?.length ?? 0;
  const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" }).segment(
    withoutUrls.normalize("NFC"),
  );
  let length = urls * URL_WEIGHT;
  for (const { segment } of graphemes) {
    const isEmoji = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment);
    if (isEmoji) length += 2;
    else for (const c of segment) length += isSingleWeight(c.codePointAt(0)) ? 1 : 2;
  }
  return length;
}

function isSingleWeight(code) {
  return (
    code <= 4351 ||
    (code >= 8192 && code <= 8205) ||
    (code >= 8208 && code <= 8223) ||
    (code >= 8242 && code <= 8247)
  );
}

function readArticles() {
  return readdirSync(BLOG)
    .filter((f) => f.endsWith(".md"))
    .map((f) => ({
      slug: f.replace(/\.md$/, ""),
      markdown: readFileSync(join(BLOG, f), "utf8"),
    }));
}

function listVideos() {
  const used = new Set(
    readArticles().flatMap(({ markdown }) => {
      const { declared, embedded } = extractVideoIds(markdown);
      return [...declared, ...embedded];
    }),
  );
  const output = execFileSync(
    "yt-dlp",
    ["--no-update", "--flat-playlist", "--print", "%(id)s\t%(duration)s\t%(title)s", CHANNEL_URL],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  const videos = output
    .trim()
    .split("\n")
    .map((line) => {
      const [id, duration, title] = line.split("\t");
      return { id, seconds: Number(duration), title };
    });
  const localFolders = existsSync(WORK)
    ? readdirSync(WORK, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => ({
          path: join(WORK, d.name),
          expressions: readdirSync(join(WORK, d.name)).filter((n) => n.includes(" = ")),
        }))
    : [];
  return {
    unused: videos.filter((v) => !used.has(v.id)),
    used: videos.filter((v) => used.has(v.id)),
    localFolders,
  };
}

async function suggest(query) {
  const url = new URL("https://suggestqueries.google.com/complete/search");
  url.search = new URLSearchParams({ client: "firefox", hl: "en", gl: "us", q: query });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Google suggestions: HTTP ${response.status}`);
  const [, suggestions] = JSON.parse(
    new TextDecoder("utf-8").decode(await response.arrayBuffer()),
  );
  return suggestions;
}

/** Reads a frontmatter string, on one line or folded over indented lines. */
export function readField(markdown, name) {
  const frontmatter = markdown.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const match = frontmatter.match(new RegExp(`^${name}:([^\\n]*(?:\\n[ \\t]+[^\\n]*)*)`, "m"));
  return (match?.[1] ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^>-?\s*/, "")
    .replace(/^(["'])(.*)\1$/, "$2");
}

export function checkArticle(slug, articles, tweet) {
  const article = articles.find((a) => a.slug === slug);
  if (!article) return [`content/blog/${slug}.md not found`];
  const { markdown } = article;
  const problems = [];
  const expectLength = (label, value, min, max) => {
    if (value.length < min || value.length > max)
      problems.push(`${label}: ${value.length} characters, expected ${min}-${max}`);
  };
  expectLength("title", readField(markdown, "title"), 30, 60);
  expectLength("description", readField(markdown, "description"), 120, 160);
  if (/^# /m.test(markdown)) problems.push("body has an h1: start at ##");

  const { declared, embedded } = extractVideoIds(markdown);
  for (const id of embedded.filter((i) => !declared.includes(i)))
    problems.push(`video ${id} is embedded but missing from frontmatter videos`);
  for (const id of declared.filter((i) => !embedded.includes(i)))
    problems.push(`video ${id} is declared but not embedded`);
  for (const other of articles.filter((a) => a.slug !== slug)) {
    const ids = Object.values(extractVideoIds(other.markdown)).flat();
    for (const id of new Set(declared.filter((i) => ids.includes(i))))
      problems.push(`video ${id} is already used in ${other.slug}`);
  }

  const links = [...markdown.matchAll(/\]\(\/blog\/([^)#]*)/g)].map((m) => m[1]);
  if (links.length < 2) problems.push(`${links.length} internal blog link(s), expected at least 2`);
  for (const link of links) {
    if (!link.endsWith("/")) problems.push(`/blog/${link}: missing trailing slash`);
    if (!articles.some((a) => a.slug === link.replace(/\/$/, "")))
      problems.push(`/blog/${link}: no such article`);
  }

  if (tweet === null) problems.push(`growth/tweets/${slug}.md not found`);
  else {
    const length = tweetLength(tweet);
    if (length > TWEET_MAX) problems.push(`tweet: ${length}/${TWEET_MAX} characters`);
    if (!tweet.includes(`https://fluemingo-app.com/blog/${slug}/`))
      problems.push("tweet: article link missing");
  }
  return problems;
}

async function main([command, argument]) {
  if (command === "list") return console.log(JSON.stringify(listVideos(), null, 2));
  if (command === "suggest" && argument)
    return console.log((await suggest(argument)).join("\n"));
  if (command === "check" && argument) {
    const file = join(TWEETS, `${argument}.md`);
    const tweet = existsSync(file) ? readFileSync(file, "utf8").trim() : null;
    const problems = checkArticle(argument, readArticles(), tweet);
    console.log(problems.length ? problems.map((p) => `✗ ${p}`).join("\n") : "✓ All checks pass");
    process.exitCode = problems.length ? 1 : 0;
    return;
  }
  console.error('Usage: blog-videos.mjs list | suggest "<query>" | check <slug>');
  process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
