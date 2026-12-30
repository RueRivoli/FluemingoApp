/**
 * @file Unit tests for adminContent.
 *
 * Covers:
 * - toPublicationStatus, toAdminContentType: known values, fallbacks
 * - Paths and empty-list title
 * - searchFilter: columns, wildcards taken literally, value that cannot
 *   escape its quotes
 */
import {
  adminListPath,
  adminVideoPath,
  emptyListTitle,
  searchFilter,
  toAdminContentType,
  toPublicationStatus,
} from "./adminContent";

describe("narrowing", () => {
  it("keeps the known statuses only", () => {
    expect(toPublicationStatus("draft")).toBe("draft");
    expect(toPublicationStatus("toString")).toBeNull();
    expect(toPublicationStatus(null)).toBeNull();
  });

  it("falls back to the articles", () => {
    expect(toAdminContentType("videos")).toBe("videos");
    expect(toAdminContentType(["videos"])).toBe("articles");
    expect(toAdminContentType(undefined)).toBe("articles");
  });
});

describe("paths and titles", () => {
  it("carry the language", () => {
    expect(adminListPath("es", "videos")).toBe("/admin?lang=es&type=videos");
    expect(adminVideoPath("fr", 68)).toBe("/admin/videos/68?lang=fr");
    expect(emptyListTitle("es", "videos")).toBe("No Spanish videos yet");
  });
});

describe("searchFilter", () => {
  it("looks for the text in every column", () => {
    expect(searchFilter(["title", "author"], "café")).toBe(
      'title.ilike."%café%",author.ilike."%café%"',
    );
  });

  it("takes the wildcards literally", () => {
    expect(searchFilter(["title"], "100%")).toBe('title.ilike."%100\\\\%%"');
  });

  it("keeps quotes, commas and parentheses inside the value", () => {
    expect(searchFilter(["title"], 'a",id.gt.(0)')).toBe('title.ilike."%a\\",id.gt.(0)%"');
  });
});
