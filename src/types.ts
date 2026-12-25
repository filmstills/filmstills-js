// Types of the filmstills API. Generated from openapi.json by scripts/generate.mjs: do not edit.

export const API_VERSION = "1.9.0";

export interface SearchOptions {
    /** Shot size, by faces in the frame. */
    shot?: "closeup" | "medium" | "wide" | undefined;
    /** low_key — dark, high_key — bright. */
    light?: "low_key" | "normal" | "high_key" | undefined;
    /** Color in the shot: red, orange, yellow, green, teal, blue, purple, pink or brown — or two joined by a comma ("teal,orange"), and the shot has both. bw — black and white (almost no color), alone. The whole catalog is searched in that color; only shots close enough to the query come back, so a rare color with a narrow query can still return few. */
    color?: string | readonly string[] | undefined;
    /** Exactly this many faces in the frame (3+ — three or more). A strict filter: set it only when the number of people matters. */
    faces?: "0" | "1" | "2" | "3+" | undefined;
    /** Aspect ratio. */
    aspect?: "1.33" | "1.66" | "1.78" | "1.85" | "2.0" | "2.39" | undefined;
    /** film — live action, animation — animated, series — TV series of both kinds. */
    kind?: "film" | "animation" | "series" | undefined;
    /** Decade of release, 1930 … 2020. */
    decade?: "1930" | "1940" | "1950" | "1960" | "1970" | "1980" | "1990" | "2000" | "2010" | "2020" | undefined;
    /** Film slug: search inside one film. */
    film?: string | undefined;
    /** Only shots with this actor in them; with film — only their shots in that film. Name or slug: ryan-gosling. Pro ×10 only, otherwise 403 actor_filter_not_in_plan. Each new actor + film pair counts once in the daily limit of actor names; when it ends, shots of new pairs are left out and actor_note says how many. */
    actor?: string | undefined;
    /** Results per page, 1–60. Default 40. */
    limit?: number | undefined;
    /** next_cursor from the previous page. */
    cursor?: string | undefined;
}

export interface ImageSearchOptions {
    /** Shot size, by faces in the frame. */
    shot?: "closeup" | "medium" | "wide" | undefined;
    /** low_key — dark, high_key — bright. */
    light?: "low_key" | "normal" | "high_key" | undefined;
    /** Color in the shot: red, orange, yellow, green, teal, blue, purple, pink or brown — or two joined by a comma ("teal,orange"), and the shot has both. bw — black and white (almost no color), alone. The whole catalog is searched in that color; only shots close enough to the query come back, so a rare color with a narrow query can still return few. */
    color?: string | readonly string[] | undefined;
    /** Exactly this many faces in the frame (3+ — three or more). A strict filter: set it only when the number of people matters. */
    faces?: "0" | "1" | "2" | "3+" | undefined;
    /** Aspect ratio. */
    aspect?: "1.33" | "1.66" | "1.78" | "1.85" | "2.0" | "2.39" | undefined;
    /** film — live action, animation — animated, series — TV series of both kinds. */
    kind?: "film" | "animation" | "series" | undefined;
    /** Decade of release, 1930 … 2020. */
    decade?: "1930" | "1940" | "1950" | "1960" | "1970" | "1980" | "1990" | "2000" | "2010" | "2020" | undefined;
    /** Film slug: search inside one film. */
    film?: string | undefined;
    /** 1–120. Default 40. */
    limit?: number | undefined;
}

export interface LinesOptions {
    /** Film slug: search inside one film. */
    film?: string | undefined;
    /** Results per page, 1–50. Default 20. */
    limit?: number | undefined;
    /** next_cursor from the previous page. */
    cursor?: string | undefined;
}

export interface SimilarOptions {
    /** Shot size, by faces in the frame. */
    shot?: "closeup" | "medium" | "wide" | undefined;
    /** low_key — dark, high_key — bright. */
    light?: "low_key" | "normal" | "high_key" | undefined;
    /** Color in the shot: red, orange, yellow, green, teal, blue, purple, pink or brown — or two joined by a comma ("teal,orange"), and the shot has both. bw — black and white (almost no color), alone. The whole catalog is searched in that color; only shots close enough to the query come back, so a rare color with a narrow query can still return few. */
    color?: string | readonly string[] | undefined;
    /** Exactly this many faces in the frame (3+ — three or more). A strict filter: set it only when the number of people matters. */
    faces?: "0" | "1" | "2" | "3+" | undefined;
    /** Aspect ratio. */
    aspect?: "1.33" | "1.66" | "1.78" | "1.85" | "2.0" | "2.39" | undefined;
    /** film — live action, animation — animated, series — TV series of both kinds. */
    kind?: "film" | "animation" | "series" | undefined;
    /** Decade of release, 1930 … 2020. */
    decade?: "1930" | "1940" | "1950" | "1960" | "1970" | "1980" | "1990" | "2000" | "2010" | "2020" | undefined;
    /** Film slug: search inside one film. */
    film?: string | undefined;
    /** Results, 1–60. Default 24. */
    limit?: number | undefined;
}

export interface FrameOptions {
    /** Set to 1 to add people: where each face is — box (fractions of the image: x, y, w, h) and named (whether we know the name). No limit besides the call itself. */
    faces?: boolean | undefined;
    /** Set to 1 to add people with names: person (the actor) and character for each face. A daily limit of new actors per film: past it the boxes still come, person is null with named true, and people_note says so. */
    names?: boolean | undefined;
}

export interface ClipOptions {
    /** mp4 (best for editing), gif or webm. */
    format?: "mp4" | "gif" | "webm" | undefined;
    /** Start of a line in seconds, from GET /lines (with end). */
    time?: number | undefined;
    /** End of the line in seconds, from GET /lines (with time). */
    end?: number | undefined;
}

export interface FilmsOptions {
    /** First letter of the English title without "The", "A", "An": A–Z, or # for digits and other. */
    letter?: string | undefined;
    /** 1900 … 2020. */
    decade?: number | undefined;
    /** film — live action, animation — animated, series — TV series of both kinds (a series is in film or animation too). */
    kind?: "film" | "animation" | "series" | undefined;
    /** title (default), frames (most shots first) or year (newest first). */
    sort?: "title" | "frames" | "year" | undefined;
    /** Results per page, 1–100. Default 50. */
    limit?: number | undefined;
    /** next_cursor from the previous page; use the same filters. */
    cursor?: string | undefined;
}

export interface FilmFramesOptions {
    /** All shots of this actor in the film, in story order, instead of the best shots; total says how many. Name or slug: ryan-gosling. Pro ×10 only, otherwise 403 actor_filter_not_in_plan. Each new actor + film pair counts once in the daily limit of actor names; when it ends, shots of new pairs are left out and actor_note says how many. */
    actor?: string | undefined;
    /** Results per page, 1–100. Default 24. */
    limit?: number | undefined;
    /** next_cursor from the previous page. */
    cursor?: string | undefined;
}

export interface SavedOptions {
    /** Folder id: only this folder. */
    folder?: number | undefined;
    /** Results per page, 1–100. Default 50. */
    limit?: number | undefined;
    /** next_cursor from the previous page. */
    cursor?: string | undefined;
}

export interface Episode {
    season: number;
    episode: number;
}

export interface ShotFilm {
    id: string;
    /** Use it in /films/{slug} and in the film filter. Can change when a title is corrected; the old slug keeps working. */
    slug: string;
    /** English title. */
    title: string | null;
    original_title: string | null;
    year: number | null;
    directors: Array<string>;
    cinematographers: Array<string>;
    /** Film page on filmstills.io. */
    url: string;
}

export interface Shot {
    /** 26 characters. */
    id: string;
    /** Second of the film (of the episode, in a series). */
    time: number;
    /** HH:MM:SS. */
    timecode: string;
    episode: Episode | null;
    width: number;
    /** Without letterbox bars. */
    height: number;
    aspect: number;
    shot: "closeup" | "medium" | "wide" | "unknown" | (string & {});
    light: "low_key" | "normal" | "high_key" | "unknown" | (string & {});
    /** null — not computed yet. */
    colors: Array<"red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "pink" | "brown" | "bw" | (string & {})> | null;
    /** 0–9, where 9 is nine or more. */
    faces: number;
    /** Whether the shot has video: a preview and clips. */
    has_preview: boolean;
    /** Shot page on filmstills.io. */
    url: string;
    /** 480 px WebP. Signed, works for 30 to 31 days in a browser and for at least 24 hours in scripts and on servers: keep the id and ask again, not the link. */
    thumbnail_url: string;
    /** Silent mp4. Signed like thumbnail_url; null without video. */
    preview_url: string | null;
    /** Filled only in GET /frames/{id}. */
    shot_seconds: number | null;
    /** Filled only in GET /frames/{id}. */
    clip_seconds: number | null;
    film: ShotFilm | null;
    /** Only in GET /lines, always true there: no clean shot at that line, thumbnail_url is a card with the timecode and id opens nothing. Absent on real shots. */
    placeholder?: boolean;
}

export interface FoundShot {
    /** 26 characters. */
    id: string;
    /** How close the shot is, higher is closer. Compare only within one search. */
    score: number;
    /** Second of the film (of the episode, in a series). */
    time: number;
    /** HH:MM:SS. */
    timecode: string;
    episode: Episode | null;
    width: number;
    /** Without letterbox bars. */
    height: number;
    aspect: number;
    shot: "closeup" | "medium" | "wide" | (string & {});
    light: "low_key" | "normal" | "high_key" | (string & {});
    /** null — not computed yet. */
    colors: Array<"red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "pink" | "brown" | "bw" | (string & {})> | null;
    /** 0–9, where 9 is nine or more. */
    faces: number;
    /** Whether the shot has video: a preview and clips. */
    has_preview: boolean;
    /** Shot page on filmstills.io. */
    url: string;
    /** 480 px WebP. Signed, works for 30 to 31 days in a browser and for at least 24 hours in scripts and on servers: keep the id and ask again, not the link. */
    thumbnail_url: string;
    /** Silent mp4. Signed like thumbnail_url; null without video. */
    preview_url: string | null;
    /** Filled only in GET /frames/{id}. */
    shot_seconds: number | null;
    /** Filled only in GET /frames/{id}. */
    clip_seconds: number | null;
    film: ShotFilm | null;
}

export interface ShotDetails {
    /** 26 characters. */
    id: string;
    /** Second of the film (of the episode, in a series). */
    time: number;
    /** HH:MM:SS. */
    timecode: string;
    episode: Episode | null;
    width: number;
    /** Without letterbox bars. */
    height: number;
    aspect: number;
    shot: "closeup" | "medium" | "wide" | (string & {});
    light: "low_key" | "normal" | "high_key" | (string & {});
    /** null — not computed yet. */
    colors: Array<"red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "pink" | "brown" | "bw" | (string & {})> | null;
    /** 0–9, where 9 is nine or more. */
    faces: number;
    /** Whether the shot has video: a preview and clips. */
    has_preview: boolean;
    /** Shot page on filmstills.io. */
    url: string;
    /** 480 px WebP. Signed, works for 30 to 31 days in a browser and for at least 24 hours in scripts and on servers: keep the id and ask again, not the link. */
    thumbnail_url: string;
    /** Silent mp4. Signed like thumbnail_url; null without video. */
    preview_url: string | null;
    /** Filled only in GET /frames/{id}. */
    shot_seconds: number | null;
    /** Filled only in GET /frames/{id}. */
    clip_seconds: number | null;
    film: ShotFilm | null;
    neighbors: {
        prev: string | null;
        next: string | null;
    };
    /** Only with faces=1 or names=1; null — faces of this shot are not counted yet. */
    people?: Array<Face> | null;
    people_note?: string;
}

export interface Face {
    face: string;
    box: {
        x: number;
        y: number;
        w: number;
        h: number;
    };
    named: boolean;
    /** Only with names=1. */
    person?: {
        name: string;
        url: string;
    } | null;
    character?: string | null;
}

export interface SearchResults {
    data: Array<FoundShot>;
    /** Send it as cursor for the next page; null — no more. */
    next_cursor: string | null;
    query: {
        text: string;
        lang: string | null;
    };
    /** Only with actor: who was found. */
    actor?: {
        name: string;
        slug: string;
        url: string;
    };
    /** Only with actor: why some shots, or all, are missing. */
    actor_note?: string;
}

export interface ImageSearchResults {
    data: Array<FoundShot>;
    /** Only when the image is a link to a filmstills.io shot: its id. */
    similar_to?: string;
}

export interface SimilarShots {
    data: Array<FoundShot>;
}

export interface Line {
    text: string;
    time: number;
    end: number | null;
    timecode: string;
    episode: Episode | null;
    film: ShotFilm | null;
    frame: Shot;
}

export interface Lines {
    data: Array<Line>;
    /** Send it as cursor for the next page; null — no more. */
    next_cursor: string | null;
}

export interface ImageLink {
    id: string;
    width: number;
    height: number;
    format: "webp" | (string & {});
    url: string;
    /** null for 480 px: that link works like thumbnail_url. */
    expires_at: string | null;
}

export interface Clip {
    id: string;
    frame_id: string;
    format: "mp4" | "gif" | "webm" | (string & {});
    status: "queued" | "running" | "done" | "failed" | (string & {});
    start: number | null;
    end: number | null;
    duration: number | null;
    /** null — not known until the clip is cut. */
    has_audio: boolean | null;
    /** Bytes. */
    size: number | null;
    /** Download link, only when status is done. */
    url: string | null;
    expires_at: string | null;
    /** What happened, in words, when status is failed. */
    error: string | null;
}

export interface ClipAnswer {
    clip: Clip;
}

export interface CatalogFilm {
    id: string;
    /** Use it in /films/{slug} and in the film filter. Can change when a title is corrected; the old slug keeps working. */
    slug: string;
    /** English title. */
    title: string | null;
    original_title: string | null;
    year: number | null;
    directors: Array<string>;
    cinematographers: Array<string>;
    /** Film page on filmstills.io. */
    url: string;
    /** Not the same words as the kind filter: animation finds cartoon and cartoon_series, series finds series and cartoon_series. */
    kind: "film" | "cartoon" | "series" | "cartoon_series" | (string & {});
    /** Number of best shots, as in GET /films/{slug}/frames. */
    frames: number | null;
}

export interface Films {
    data: Array<CatalogFilm>;
    /** Send it as cursor for the next page; null — no more. */
    next_cursor: string | null;
    total: number | null;
}

export interface Film {
    id: string;
    /** Use it in /films/{slug} and in the film filter. Can change when a title is corrected; the old slug keeps working. */
    slug: string;
    /** English title. */
    title: string | null;
    original_title: string | null;
    year: number | null;
    directors: Array<string>;
    cinematographers: Array<string>;
    /** Film page on filmstills.io. */
    url: string;
    /** Not the same words as the kind filter: animation finds cartoon and cartoon_series, series finds series and cartoon_series. */
    kind: "film" | "cartoon" | "series" | "cartoon_series" | (string & {});
    /** Number of best shots, as in GET /films/{slug}/frames. */
    frames: number | null;
    countries: Array<string>;
    imdb_id: string | null;
    stats: {
        frames: number | null;
        /** Seconds. */
        duration: number | null;
        /** Seconds. */
        average_shot_length: number | null;
        aspect: number | null;
        /** 0–1. */
        closeup_share: number | null;
        /** 0–1. */
        low_key_share: number | null;
    };
    palette: Array<string> | null;
    poster_url: string | null;
}

export interface FilmShots {
    film: FilmOfShots;
    data: Array<Shot>;
    /** Send it as cursor for the next page; null — no more. */
    next_cursor: string | null;
    /** Only with actor: who was found. */
    actor?: {
        name: string;
        slug: string;
        url: string;
    };
    /** Only with actor: why some shots, or all, are missing. */
    actor_note?: string;
    /** Only with actor: how many shots in all. */
    total?: number | null;
}

export interface FilmOfShots {
    id: string;
    /** Use it in /films/{slug} and in the film filter. Can change when a title is corrected; the old slug keeps working. */
    slug: string;
    /** English title. */
    title: string | null;
    original_title: string | null;
    year: number | null;
    directors: Array<string>;
    cinematographers: Array<string>;
    /** Film page on filmstills.io. */
    url: string;
    /** Not the same words as the kind filter: animation finds cartoon and cartoon_series, series finds series and cartoon_series. */
    kind?: "film" | "cartoon" | "series" | "cartoon_series" | (string & {});
    /** Number of best shots, as in GET /films/{slug}/frames. */
    frames?: number | null;
}

export interface SavedShot {
    id: string;
    saved_at: string | null;
    /** Only in GET /saved?folder=…. */
    added_to_folder_at?: string;
    /** true — taken off the site, no links. */
    removed: boolean;
    time: number;
    timecode: string;
    width: number;
    height: number;
    aspect: number;
    shot: string | null;
    has_preview: boolean;
    url: string | null;
    thumbnail_url: string | null;
    preview_url: string | null;
    film: {
        id: string | null;
        slug: string | null;
        title: string | null;
        url: string | null;
    };
    folders: Array<{
        id: number;
        name: string;
    }>;
}

export interface SavedShots {
    data: Array<SavedShot>;
    /** Send it as cursor for the next page; null — no more. */
    next_cursor: string | null;
    total: number;
    /** Only with folder: the folder itself. */
    folder?: Folder;
}

export interface RemovedShot {
    id: string;
    saved: boolean;
}

export interface Folder {
    id: number;
    name: string;
    count: number;
    url: string;
    created_at: string | null;
    last_added_at: string | null;
}

export interface Folders {
    data: Array<Folder>;
}

export interface DeletedFolder {
    id: number;
    deleted: boolean;
}
