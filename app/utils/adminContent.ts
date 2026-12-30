import type { AdminContentType, PublicationStatus } from "~/types/admin";
import { ADMIN_CONTENT_TYPES } from "~/types/admin";
import { ADMIN_PATH } from "~/utils/constants";
import { LANGUAGE_NAMES, type TargetLanguage } from "~/utils/languages";

/** Rows per page of the back-office list. */
export const ADMIN_PAGE_SIZE = 20;

export const ADMIN_TYPE_LABELS: Record<AdminContentType, string> = {
  articles: "Articles",
  audiobooks: "Audiobooks",
  videos: "Videos",
};

export const PUBLICATION_STATUS_LABELS: Record<PublicationStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
  unavailable: "Unavailable",
};

/** Statuses each kind of content can have (check constraints of the tables). */
export const STATUSES_BY_TYPE: Record<AdminContentType, readonly PublicationStatus[]> = {
  articles: ["draft", "published", "archived"],
  audiobooks: ["draft", "published", "archived"],
  videos: ["draft", "published", "unavailable"],
};

/** Narrows a status column to a known status; null otherwise. */
export function toPublicationStatus(value: string | null): PublicationStatus | null {
  return value !== null && Object.hasOwn(PUBLICATION_STATUS_LABELS, value)
    ? (value as PublicationStatus)
    : null;
}

/** Narrows the ?type= of the URL to a kind of content; articles by default. */
export function toAdminContentType(value: unknown): AdminContentType {
  return ADMIN_CONTENT_TYPES.find((type) => type === value) ?? "articles";
}

/** Page of the list for a language and a kind of content. */
export function adminListPath(language: TargetLanguage, type: AdminContentType): string {
  return `${ADMIN_PATH}?lang=${language}&type=${type}`;
}

/** Transcript editor of a video. Ids are only unique within a language, hence ?lang=. */
export function adminVideoPath(language: TargetLanguage, id: number): string {
  return `${ADMIN_PATH}/videos/${id}?lang=${language}`;
}

/** Message of an empty list, e.g. "No Spanish videos yet". */
export function emptyListTitle(language: TargetLanguage, type: AdminContentType): string {
  return `No ${LANGUAGE_NAMES[language]} ${type} yet`;
}

// Wildcards of ILIKE, taken literally when typed in the search field.
const LIKE_SPECIALS = /[\\%_]/g;
// Characters to escape inside a double-quoted PostgREST value.
const QUOTED_SPECIALS = /["\\]/g;

/**
 * PostgREST `or` filter: one of the columns contains the text, ignoring case.
 * The value is quoted, so commas and parentheses cannot alter the filter.
 */
export function searchFilter(columns: readonly string[], text: string): string {
  const pattern = `%${text.replace(LIKE_SPECIALS, "\\$&")}%`;
  const quoted = `"${pattern.replace(QUOTED_SPECIALS, "\\$&")}"`;
  return columns.map((column) => `${column}.ilike.${quoted}`).join(",");
}
