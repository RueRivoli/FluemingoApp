// GENERATED FILE, do not edit.
// Source: fluemingo-mobile-app/shared/video_taxonomy.json
// Regenerate: python3 scripts/generate_video_taxonomy.py (in fluemingo-mobile-app)

/** Decades of a film or song, oldest first. '20s means the 2020s. */
export const VIDEO_YEARS = [
  "'50s",
  "'60s",
  "'70s",
  "'80s",
  "'90s",
  "'00s",
  "'10s",
  "'20s",
] as const;

export type VideoYears = (typeof VIDEO_YEARS)[number];

/** Sub-categories of `movie-scenes` videos. */
export const MOVIE_SUB_CATEGORIES = [
  "comedy",
  "comedy-drama",
  "romantic-comedy",
  "romance",
  "drama",
  "crime",
  "thriller",
  "action",
  "historical",
  "biopic",
  "musical",
  "fantasy",
  "sci-fi",
  "horror",
  "animation",
  "family",
  "documentary",
] as const;

export type MovieSubCategory = (typeof MOVIE_SUB_CATEGORIES)[number];

/** Sub-categories of `music` videos. */
export const MUSIC_SUB_CATEGORIES = [
  "pop",
  "rock",
  "chanson",
  "folk",
  "indie",
  "hip-hop",
  "rnb",
  "soul",
  "jazz",
  "blues",
  "electro",
  "disco",
  "reggae",
  "latin",
  "country",
  "metal",
  "classical",
  "children",
] as const;

export type MusicSubCategory = (typeof MUSIC_SUB_CATEGORIES)[number];

/** Allowed `sub_category` values per video `category`, in display order. A category missing here has no sub-category (null in the database). */
export const VIDEO_SUB_CATEGORIES = {
  "movie-scenes": MOVIE_SUB_CATEGORIES,
  "music": MUSIC_SUB_CATEGORIES,
} as const;
