import { APIConnectionError, APIError, ClipError, errorFrom, FilmstillsError } from './errors.js';
import type * as T from './types.js';
import { VERSION } from './version.js';

export interface FilmstillsOptions {
    /** Defaults to the FILMSTILLS_API_KEY environment variable. */
    apiKey?: string | undefined;
    baseUrl?: string | undefined;
    /** Seconds to wait for an answer. Default 30. */
    timeout?: number | undefined;
    /** How many times to repeat a request when the API is busy or the connection breaks. Default 2. */
    maxRetries?: number | undefined;
    /** The longest wait before a repeat, in seconds; when the API asks for more, the error is thrown. Default 60. */
    maxRetryWait?: number | undefined;
    /** Another fetch, for tests and proxies. */
    fetch?: typeof fetch | undefined;
}

type Image = Blob | Uint8Array<ArrayBuffer>;
/** Either a file in `image` or a public link in `url`. */
export type ImageSearch = T.ImageSearchOptions & ({ image: Image; url?: undefined } | { url: string; image?: undefined });

interface Page<Item> {
    data: Item[];
    next_cursor: string | null;
}

interface Request {
    query?: object;
    json?: object;
    form?: FormData;
}

const USER_AGENT = `filmstills-js/${VERSION}`;

// Worth another try: the request was refused before any work was done.
const RETRY_CODES = new Set(['rate_limited', 'too_many_at_once', 'busy']);

const sleep = (seconds: number) => new Promise<void>((resolve) => setTimeout(resolve, seconds * 1000));

/** The key, fit for a header. fetch puts a header it cannot send in its error: the key must not get there. */
function checkKey(value: string | undefined): string {
    const key = (value ?? '').trim();
    if (!key) {
        throw new FilmstillsError(
            'No API key: pass apiKey or set FILMSTILLS_API_KEY. Get a key at https://filmstills.io/account/api',
        );
    }
    if (!/^[\x20-\x7e]+$/.test(key)) {
        throw new FilmstillsError(
            'The API key has characters that no key has, such as a line break inside it or a letter that is not '
            + 'Latin. Check apiKey or FILMSTILLS_API_KEY.',
        );
    }
    return key;
}

/** One part of a path. Never lets an id reach another endpoint. */
function segment(value: string | number): string {
    const text = String(value);
    if (/^\.*$/.test(text)) throw new TypeError(`not a valid id: ${JSON.stringify(text)}`);
    return encodeURIComponent(text);
}

/** Set values only, a list of colors as "teal,orange". */
function fields(values: object): Array<[string, string]> {
    return Object.entries(values)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([name, value]) => [name, Array.isArray(value) ? value.join(',') : String(value)]);
}

/** Client of the filmstills API. Answers are plain objects with the fields of the API reference. */
export class Filmstills {
    readonly #apiKey: string;
    readonly #baseUrl: string;
    readonly #timeout: number;
    readonly #maxRetries: number;
    readonly #maxRetryWait: number;
    readonly #fetch: typeof fetch;

    constructor(options: FilmstillsOptions = {}) {
        const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
        this.#apiKey = checkKey(options.apiKey || env?.FILMSTILLS_API_KEY);
        this.#baseUrl = (options.baseUrl ?? 'https://filmstills.io/api/v1').replace(/\/+$/, '');
        this.#timeout = options.timeout ?? 30;
        this.#maxRetries = options.maxRetries ?? 2;
        this.#maxRetryWait = options.maxRetryWait ?? 60;
        this.#fetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
    }

    // Search

    /** Finds shots by a description in English of what one frame shows. */
    search(q: string, options: T.SearchOptions = {}): Promise<T.SearchResults> {
        return this.#call('GET', '/search', { query: { ...options, q } });
    }

    /** Finds shots that look like an image: a JPEG, PNG or WebP file up to 5 MB, or a public link to one. */
    searchByImage(options: ImageSearch): Promise<T.ImageSearchResults> {
        const { image, url, ...filters } = options;
        if ((image === undefined) === (url === undefined)) throw new TypeError('pass either image or url');
        if (image === undefined) {
            return this.#call('POST', '/search/image', { json: { ...Object.fromEntries(fields(filters)), url } });
        }
        const form = new FormData();
        for (const [name, value] of fields(filters)) form.set(name, value);
        form.set('image', image instanceof Blob ? image : new Blob([image]), 'image');
        return this.#call('POST', '/search/image', { form });
    }

    /**
     * Finds where a line of dialogue is spoken, in English, and the shot on screen.
     * No clean shot at that line: its frame has `placeholder: true`, and the id of that frame opens nothing.
     */
    lines(q: string, options: T.LinesOptions = {}): Promise<T.Lines> {
        return this.#call('GET', '/lines', { query: { ...options, q } });
    }

    /** Shots that look like this one, from any film. */
    similar(frameId: string, options: T.SimilarOptions = {}): Promise<T.SimilarShots> {
        return this.#call('GET', `/frames/${segment(frameId)}/similar`, { query: options });
    }

    // Shots and clips

    /** One shot with its film and its neighbours. Lists already carry each shot: do not fetch them one by one. */
    frame(frameId: string, options: T.FrameOptions = {}): Promise<T.ShotDetails> {
        return this.#call('GET', `/frames/${segment(frameId)}`, { query: options });
    }

    /** A link to the image: 480, 960 (default), 1280 or 1920 px wide. Above 480 px it counts as a download. */
    image(frameId: string, options: { width?: number | undefined } = {}): Promise<T.ImageLink> {
        return this.#call('GET', `/frames/${segment(frameId)}/image`, { query: { w: options.width } });
    }

    /** Orders a clip of the shot; for a line of dialogue pass its time and end. It may not be ready yet. */
    async orderClip(frameId: string, options: T.ClipOptions = {}): Promise<T.Clip> {
        return (await this.#call<T.ClipAnswer>('POST', `/frames/${segment(frameId)}/clips`, { json: options })).clip;
    }

    /** The state of an ordered clip. Asking about a clip that is not ready is free. */
    async clip(clipId: string): Promise<T.Clip> {
        return (await this.#call<T.ClipAnswer>('GET', `/clips/${segment(clipId)}`)).clip;
    }

    /** Waits until the clip is ready and returns it with its url. Throws ClipError if it failed or took too long. */
    async waitForClip(
        clipId: string,
        { timeout = 120, interval = 2 }: { timeout?: number; interval?: number } = {},
    ): Promise<T.Clip> {
        const deadline = Date.now() + timeout * 1000;
        for (;;) {
            const clip = await this.clip(clipId);
            if (clip.status === 'done') return clip;
            if (clip.status === 'failed') throw new ClipError(clip.error ?? 'The clip could not be made.');
            if (Date.now() + interval * 1000 > deadline) {
                throw new ClipError(`Clip ${clipId} is not ready after ${timeout} s; ask again later with clip().`);
            }
            await sleep(interval);
        }
    }

    /**
     * The file behind a link from image(), 960 px or wider, or from a clip. The API key is not sent. Thumbnails and
     * previews are for showing to people: the site may refuse them to programs.
     */
    async download(url: string): Promise<Uint8Array<ArrayBuffer>> {
        let response: Response;
        let file: ArrayBuffer;
        try {
            const signal = AbortSignal.timeout(this.#timeout * 1000);
            response = await this.#fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal });
            file = await response.arrayBuffer();
        } catch (cause) {
            throw new APIConnectionError(`The download failed: ${String(cause)}`, { cause });
        }
        if (!response.ok) throw errorFrom(response.status, undefined, null);
        return new Uint8Array(file);
    }

    // Films

    /** The catalog. */
    films(options: T.FilmsOptions = {}): Promise<T.Films> {
        return this.#call('GET', '/films', { query: options });
    }

    /** A film and its numbers: shot length, aspect ratio, palette and more. */
    film(slug: string): Promise<T.Film> {
        return this.#call('GET', `/films/${segment(slug)}`);
    }

    /** The best shots of a film. */
    filmFrames(slug: string, options: T.FilmFramesOptions = {}): Promise<T.FilmShots> {
        return this.#call('GET', `/films/${segment(slug)}/frames`, { query: options });
    }

    // Saved shots and folders

    /** Your saved shots, newest first; with folder, only the shots of that folder. */
    saved(options: T.SavedOptions = {}): Promise<T.SavedShots> {
        return this.#call('GET', '/saved', { query: options });
    }

    /** Saves a shot. With folders, puts it in exactly these folders; without, its folders stay as they are. */
    save(frameId: string, options: { folders?: number[] | undefined } = {}): Promise<T.SavedShot> {
        return this.#call('PUT', `/saved/${segment(frameId)}`, { json: options });
    }

    /** Takes a shot out of your saved shots and every folder. */
    unsave(frameId: string): Promise<T.RemovedShot> {
        return this.#call('DELETE', `/saved/${segment(frameId)}`);
    }

    /** Your folders. */
    async folders(): Promise<T.Folder[]> {
        return (await this.#call<T.Folders>('GET', '/folders')).data;
    }

    /** Creates a folder, or returns the one you already have with this name. */
    createFolder(name: string): Promise<T.Folder> {
        return this.#call('POST', '/folders', { json: { name } });
    }

    /** Renames a folder. */
    renameFolder(folderId: number, name: string): Promise<T.Folder> {
        return this.#call('PATCH', `/folders/${segment(folderId)}`, { json: { name } });
    }

    /** Deletes a folder; its shots stay saved. */
    deleteFolder(folderId: number): Promise<T.DeletedFolder> {
        return this.#call('DELETE', `/folders/${segment(folderId)}`);
    }

    /** Adds a shot to a folder, saving it if needed. */
    addToFolder(folderId: number, frameId: string): Promise<T.SavedShot> {
        return this.#call('PUT', `/folders/${segment(folderId)}/frames/${segment(frameId)}`);
    }

    /** Takes a shot out of a folder; it stays saved. */
    removeFromFolder(folderId: number, frameId: string): Promise<T.SavedShot> {
        return this.#call('DELETE', `/folders/${segment(folderId)}/frames/${segment(frameId)}`);
    }

    // Requests

    async #call<Answer>(method: string, path: string, request: Request = {}): Promise<Answer> {
        const url = new URL(this.#baseUrl + path);
        for (const [name, value] of fields(request.query ?? {})) url.searchParams.set(name, value);
        const headers: Record<string, string> = {
            Accept: 'application/json',
            Authorization: `Bearer ${this.#apiKey}`,
            'User-Agent': USER_AGENT,
        };
        if (request.json) headers['Content-Type'] = 'application/json';
        const body = request.form ?? (request.json ? JSON.stringify(request.json) : null);

        for (let attempt = 0; ; attempt++) {
            let error: APIError | APIConnectionError;
            try {
                const signal = AbortSignal.timeout(this.#timeout * 1000);
                const response = await this.#fetch(url, { method, headers, body, signal });
                const text = await response.text();
                let answer: unknown;
                try {
                    answer = JSON.parse(text);
                } catch {
                    answer = undefined;
                }
                if (response.ok && answer !== undefined) return answer as Answer;
                const wait = Number.parseFloat(response.headers.get('Retry-After') ?? '');
                error = errorFrom(response.status, answer, Number.isNaN(wait) ? null : wait);
            } catch (cause) {
                error = new APIConnectionError(`Could not reach the filmstills API: ${String(cause)}`, { cause });
            }
            const delay = attempt < this.#maxRetries ? this.#retryDelay(error, method, attempt) : null;
            if (delay === null) throw error;
            await sleep(delay);
        }
    }

    /** Seconds to wait before another try, or null when there should be none. */
    #retryDelay(error: APIError | APIConnectionError, method: string, attempt: number): number | null {
        const safe = method !== 'POST'; // a POST may have worked before the connection broke
        const refusal = error instanceof APIError ? error : null;
        const again = refusal
            ? RETRY_CODES.has(refusal.code) || (safe && [502, 503, 504].includes(refusal.status))
            : safe;
        if (!again) return null;
        if (refusal?.retryAfter != null) return refusal.retryAfter <= this.#maxRetryWait ? refusal.retryAfter : null;
        return Math.min(this.#maxRetryWait, 0.5 * 2 ** attempt * (1 + Math.random() / 4));
    }
}

/**
 * Goes through the items of every page: `paginate((cursor) => client.search('neon rain', { cursor }), { maxItems: 200 })`.
 * Works with search, lines, films, filmFrames and saved. Each page is one call of your plan.
 */
export async function* paginate<Item>(
    page: (cursor: string | undefined) => Promise<Page<Item>>,
    { maxItems = Infinity }: { maxItems?: number } = {},
): AsyncGenerator<Item, void, undefined> {
    let cursor: string | undefined;
    let count = 0;
    while (count < maxItems) {
        const { data, next_cursor: next } = await page(cursor);
        for (const item of data) {
            yield item;
            if (++count >= maxItems) return;
        }
        if (!next) return;
        cursor = next;
    }
}
