/**
 * @file Unit tests for adminContentService.
 *
 * Covers:
 * - getAdminContent: table and columns per kind (never `content`), content
 *   type, filters, page, order; row → AdminContentItem; errors
 * - getAdminContentCounts: one count per kind; errors
 * - getAdminVideo: video with its transcript, null when missing; errors
 * - saveVideoContent: parameters, conflict, other errors
 */
import { useSupabase } from "~/composables/useSupabase";
import type { AdminContentQuery } from "~/types/admin";
import {
  getAdminContent,
  getAdminContentCounts,
  getAdminVideo,
  saveVideoContent,
  TranscriptConflictError,
} from "./adminContentService";

jest.mock("~/composables/useSupabase");

const DB_ERROR = { code: "42501", message: "permission denied" };
const TRANSCRIPT = { paragraphs: [] };

/** Fakes the chained query (thenable, like PostgREST builders) and rpc(). */
function mockSupabase(result: Record<string, unknown>) {
  const chain = () => builder;
  const builder = {
    select: jest.fn((_columns: string, _options?: object) => builder),
    eq: jest.fn(chain),
    or: jest.fn(chain),
    order: jest.fn(chain),
    range: jest.fn(chain),
    maybeSingle: jest.fn(chain),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ data: null, error: null, ...result }).then(resolve),
  };
  const client = {
    from: jest.fn(chain),
    rpc: jest.fn().mockResolvedValue({ data: null, error: null, ...result }),
    storage: {
      from: () => ({ getPublicUrl: (path: string) => ({ data: { publicUrl: `cdn/${path}` } }) }),
    },
  };
  jest.mocked(useSupabase).mockReturnValue(client as unknown as ReturnType<typeof useSupabase>);
  return { client, builder };
}

function query(overrides: Partial<AdminContentQuery> = {}): AdminContentQuery {
  return { language: "fr", type: "articles", search: "", status: null, level: null, page: 1, ...overrides };
}

const ARTICLE_ROW = {
  id: 7,
  title: "Le climat",
  author: "Marie",
  img_url: "https://img.test/7.jpg",
  level: "b1",
  category_1: "science",
  category_2: "nature",
  category_3: null,
  status: "draft",
  published_at: null,
  is_free: null,
};

describe("getAdminContent", () => {
  it("lists the articles of the language, most recent first", async () => {
    const { client, builder } = mockSupabase({ data: [ARTICLE_ROW], count: 41 });

    const page = await getAdminContent(query({ language: "es", page: 2 }));

    expect(client.from).toHaveBeenCalledWith("es_content");
    expect(builder.eq.mock.calls).toEqual([["content_type", 1]]);
    expect(builder.or).not.toHaveBeenCalled();
    expect(builder.order).toHaveBeenNthCalledWith(1, "published_at", {
      ascending: false,
      nullsFirst: true,
    });
    expect(builder.range).toHaveBeenCalledWith(20, 39);
    expect(page.total).toBe(41);
    expect(page.items[0]).toMatchObject({
      id: 7,
      subtitle: "Marie",
      level: "B1",
      category: "Science, Nature",
      status: "draft",
      isFree: false,
      duration: null,
    });
  });

  it("shows the category of an audiobook as stored", async () => {
    const { builder } = mockSupabase({ data: [{ ...ARTICLE_ROW, category_1: "Classics" }], count: 1 });

    const page = await getAdminContent(query({ type: "audiobooks" }));

    expect(builder.eq).toHaveBeenCalledWith("content_type", 2);
    expect(page.items[0]?.category).toBe("Classics");
  });

  it("lists the videos without their transcript", async () => {
    const row = {
      id: 68,
      title: "Paris",
      channel_title: "Slow French",
      thumbnail_url: null,
      level: null,
      category: "slow_french",
      status: "unavailable",
      published_at: "2026-10-01T00:00:00Z",
      duration_seconds: 540,
    };
    const { client, builder } = mockSupabase({ data: [row, { ...row, category: "slow-english" }], count: 2 });

    const { items } = await getAdminContent(query({ type: "videos" }));

    expect(client.from).toHaveBeenCalledWith("fr_videos");
    expect(builder.select.mock.calls[0]?.[0].split(", ")).not.toContain("content");
    expect(builder.eq).not.toHaveBeenCalled();
    expect(items[0]).toMatchObject({ subtitle: "Slow French", isFree: null, duration: 540 });
    expect(items[1]?.category).toBe("slow-english");
  });

  it("applies the search, status and level", async () => {
    const { builder } = mockSupabase({ data: [], count: 0 });

    await getAdminContent(query({ type: "videos", search: " paris ", status: "draft", level: "A2" }));

    expect(builder.eq.mock.calls).toEqual([["status", "draft"], ["level", "A2"]]);
    expect(builder.or).toHaveBeenCalledWith('title.ilike."%paris%",channel_title.ilike."%paris%"');
  });

  it("throws the error of the database", async () => {
    mockSupabase({ error: DB_ERROR });

    await expect(getAdminContent(query())).rejects.toBe(DB_ERROR);
  });
});

describe("getAdminContentCounts", () => {
  it("counts each kind of content", async () => {
    const { client } = mockSupabase({ count: 12 });

    await expect(getAdminContentCounts("en")).resolves.toEqual({
      articles: 12,
      audiobooks: 12,
      videos: 12,
    });
    expect(client.from.mock.calls.flat()).toEqual(["en_content", "en_content", "en_videos"]);
  });

  it("throws the error of the database", async () => {
    mockSupabase({ error: DB_ERROR });

    await expect(getAdminContentCounts("en")).rejects.toBe(DB_ERROR);
  });
});

describe("getAdminVideo", () => {
  it("loads a video with its transcript", async () => {
    mockSupabase({ data: { id: 68, title: "Paris", youtube_id: "abc", content: TRANSCRIPT } });

    await expect(getAdminVideo("fr", 68)).resolves.toEqual({
      id: 68,
      title: "Paris",
      youtubeId: "abc",
      content: TRANSCRIPT,
    });
  });

  it("returns null when the video does not exist", async () => {
    mockSupabase({ data: null });

    await expect(getAdminVideo("fr", 1)).resolves.toBeNull();
  });

  it("throws the error of the database", async () => {
    mockSupabase({ error: DB_ERROR });

    await expect(getAdminVideo("fr", 1)).rejects.toBe(DB_ERROR);
  });
});

describe("saveVideoContent", () => {
  const next = { paragraphs: [{ sentences: [] }] };

  it("sends the transcript and the one it replaces", async () => {
    const { client } = mockSupabase({});

    await saveVideoContent("fr", 68, next, TRANSCRIPT);

    expect(client.rpc).toHaveBeenCalledWith("save_video_content", {
      p_lang: "fr",
      p_video_id: 68,
      p_content: next,
      p_expected_content: TRANSCRIPT,
    });
  });

  it("tells a conflict from the other errors", async () => {
    mockSupabase({ error: { code: "PT409", message: "changed" } });
    await expect(saveVideoContent("fr", 68, next, TRANSCRIPT)).rejects.toBeInstanceOf(
      TranscriptConflictError,
    );

    mockSupabase({ error: DB_ERROR });
    await expect(saveVideoContent("fr", 68, next, TRANSCRIPT)).rejects.toBe(DB_ERROR);
  });
});
