import type { SupabaseClient } from "@supabase/supabase-js";
import { useSupabase } from "~/composables/useSupabase";
import { toContentImageUrl } from "~/services/contentStorage";
import {
  ADMIN_CONTENT_TYPES,
  type AdminContentCounts,
  type AdminContentItem,
  type AdminContentPage,
  type AdminContentQuery,
  type AdminContentType,
  type AdminVideo,
} from "~/types/admin";
import type { TranscriptContent } from "~/types/transcript";
import { ADMIN_PAGE_SIZE, searchFilter, toPublicationStatus } from "~/utils/adminContent";
import { NEWS_CONTENT_TYPE, toLevel } from "~/utils/articles";
import { AUDIOBOOKS_CONTENT_TYPE } from "~/utils/audiobooks";
import type { TargetLanguage } from "~/utils/languages";
import { toThemeChips } from "~/utils/themes";
import { toVideoCategory, VIDEO_CATEGORIES } from "~/utils/videos";

// Data access of the back-office. Unlike the other services, the language is a
// parameter: an admin browses every language, not only the one they learn.
// Access is enforced by the database (RLS and save_video_content), not here.
// Throws the Supabase error on failure: callers decide how to surface it.

const CONTENT_COLUMNS =
  "id, title, author, img_url, level, category_1, category_2, category_3, status, published_at, is_free";
// Never `content` here: the transcripts are heavy.
const VIDEO_COLUMNS =
  "id, title, channel_title, thumbnail_url, level, category, status, published_at, duration_seconds";

const CONTENT_TYPE_IDS = { articles: NEWS_CONTENT_TYPE, audiobooks: AUDIOBOOKS_CONTENT_TYPE };

interface ContentRow {
  id: number;
  title: string | null;
  author: string | null;
  img_url: string | null;
  level: string | null;
  category_1: string | null;
  category_2: string | null;
  category_3: string | null;
  status: string;
  published_at: string | null;
  is_free: boolean | null;
}

interface VideoListRow {
  id: number;
  title: string;
  channel_title: string | null;
  thumbnail_url: string | null;
  level: string | null;
  category: string | null;
  status: string;
  published_at: string | null;
  duration_seconds: number | null;
}

/**
 * The generated Database type lacks en_videos, es_videos and
 * save_video_content: the back-office uses an untyped client and declares the
 * rows it reads above.
 */
function untypedClient(): SupabaseClient {
  return useSupabase() as unknown as SupabaseClient;
}

function tableName(language: TargetLanguage, type: AdminContentType): string {
  return `${language}_${type === "videos" ? "videos" : "content"}`;
}

function themeLabels(row: ContentRow): string {
  return toThemeChips([row.category_1, row.category_2, row.category_3])
    .map((theme) => theme.label)
    .join(", ");
}

function toContentItem(row: ContentRow, type: AdminContentType): AdminContentItem {
  return {
    id: row.id,
    title: row.title ?? "",
    subtitle: row.author,
    imageUrl: toContentImageUrl(row.img_url),
    level: toLevel(row.level),
    category: type === "articles" ? themeLabels(row) : (row.category_1 ?? ""),
    status: toPublicationStatus(row.status),
    publishedAt: row.published_at,
    isFree: row.is_free ?? false,
    duration: null,
  };
}

function toVideoItem(row: VideoListRow): AdminContentItem {
  const category = toVideoCategory(row.category);
  return {
    id: row.id,
    title: row.title,
    subtitle: row.channel_title,
    imageUrl: toContentImageUrl(row.thumbnail_url),
    level: toLevel(row.level),
    // Categories this app does not know (slow-english…) are shown as stored.
    category: category ? VIDEO_CATEGORIES[category].label : (row.category ?? ""),
    status: toPublicationStatus(row.status),
    publishedAt: row.published_at,
    isFree: null,
    duration: row.duration_seconds,
  };
}

/** Loads one page of the list, most recent first, drafts without a date on top. */
export async function getAdminContent(query: AdminContentQuery): Promise<AdminContentPage> {
  const { language, type, search, status, level, page } = query;
  const isVideo = type === "videos";
  const from = (page - 1) * ADMIN_PAGE_SIZE;

  let request = untypedClient()
    .from(tableName(language, type))
    .select(isVideo ? VIDEO_COLUMNS : CONTENT_COLUMNS, { count: "exact" });
  if (type !== "videos") request = request.eq("content_type", CONTENT_TYPE_IDS[type]);
  if (status) request = request.eq("status", status);
  if (level) request = request.eq("level", level);
  const text = search.trim();
  if (text) {
    request = request.or(searchFilter(["title", isVideo ? "channel_title" : "author"], text));
  }

  // id breaks ties, so no row shows up on two pages or on none.
  const { data, count, error } = await request
    .order("published_at", { ascending: false, nullsFirst: true })
    .order("id", { ascending: false })
    .range(from, from + ADMIN_PAGE_SIZE - 1);
  if (error) throw error;

  const items = isVideo
    ? (data as unknown as VideoListRow[]).map(toVideoItem)
    : (data as unknown as ContentRow[]).map((row) => toContentItem(row, type));
  return { items, total: count ?? 0 };
}

async function countContent(language: TargetLanguage, type: AdminContentType): Promise<number> {
  let request = untypedClient()
    .from(tableName(language, type))
    .select("id", { count: "exact", head: true });
  if (type !== "videos") request = request.eq("content_type", CONTENT_TYPE_IDS[type]);
  const { count, error } = await request;
  if (error) throw error;
  return count ?? 0;
}

/** Counts the content of a language, by kind, without any filter. */
export async function getAdminContentCounts(
  language: TargetLanguage,
): Promise<AdminContentCounts> {
  const counts = await Promise.all(
    ADMIN_CONTENT_TYPES.map(async (type) => [type, await countContent(language, type)] as const),
  );
  return Object.fromEntries(counts) as AdminContentCounts;
}

/** Loads a video with its transcript; null when it does not exist. */
export async function getAdminVideo(
  language: TargetLanguage,
  id: number,
): Promise<AdminVideo | null> {
  const { data, error } = await untypedClient()
    .from(tableName(language, "videos"))
    .select("id, title, youtube_id, content")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, title: data.title, youtubeId: data.youtube_id, content: data.content };
}

/** Thrown when someone else changed the transcript since it was opened. */
export class TranscriptConflictError extends Error {
  constructor() {
    super("The transcript changed since it was opened.");
    this.name = "TranscriptConflictError";
  }
}

/** Error code raised by save_video_content on a conflict (HTTP 409). */
const CONFLICT_CODE = "PT409";

/**
 * Saves the transcript of a video. Visible to users at once when the video is
 * published; the replaced version is kept in video_content_versions.
 * @param expected - The transcript the edits started from
 * @throws {TranscriptConflictError} When the stored transcript is no longer `expected`
 */
export async function saveVideoContent(
  language: TargetLanguage,
  id: number,
  content: TranscriptContent,
  expected: TranscriptContent,
): Promise<void> {
  const { error } = await untypedClient().rpc("save_video_content", {
    p_lang: language,
    p_video_id: id,
    p_content: content,
    p_expected_content: expected,
  });
  if (!error) return;
  if (error.code === CONFLICT_CODE) throw new TranscriptConflictError();
  throw error;
}
