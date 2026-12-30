import type { Level } from "~/utils/constants";
import type { TranscriptContent } from "~/types/transcript";
import type { TargetLanguage } from "~/utils/languages";

/** Kinds of content listed in the back-office, in the order of the tabs. */
export const ADMIN_CONTENT_TYPES = ["articles", "audiobooks", "videos"] as const;

export type AdminContentType = (typeof ADMIN_CONTENT_TYPES)[number];

/**
 * status column of the content: {lang}_content has draft / published /
 * archived, {lang}_videos has draft / published / unavailable.
 */
export type PublicationStatus = "draft" | "published" | "archived" | "unavailable";

/** One row of the back-office list, whatever the kind of content. */
export interface AdminContentItem {
  id: number;
  title: string;
  /** Author of an article or audiobook, channel of a video */
  subtitle: string | null;
  imageUrl: string | null;
  level: Level | null;
  /** Themes of an article, category of an audiobook or video, ready to display */
  category: string;
  /** null when the database holds a status this app does not know */
  status: PublicationStatus | null;
  publishedAt: string | null;
  /** null for videos, which have no free / premium flag */
  isFree: boolean | null;
  /** Length in seconds, videos only */
  duration: number | null;
}

export interface AdminContentQuery {
  language: TargetLanguage;
  type: AdminContentType;
  /** Text looked up in the title and the author or channel */
  search: string;
  status: PublicationStatus | null;
  level: Level | null;
  /** 1-based */
  page: number;
}

export interface AdminContentPage {
  items: AdminContentItem[];
  /** Number of items across all pages */
  total: number;
}

export type AdminContentCounts = Record<AdminContentType, number>;

/** A video as the transcript editor needs it. */
export interface AdminVideo {
  id: number;
  title: string;
  youtubeId: string;
  /** The content column as stored; null until the video is transcribed */
  content: TranscriptContent | null;
}
