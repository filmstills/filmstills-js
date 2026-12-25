import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as sdk from '@filmstills/sdk';
import { Filmstills, paginate } from '@filmstills/sdk';

interface Operation {
    operationId: string;
    parameters?: Array<{ name: string; in: string }>;
    requestBody?: { content: Record<string, { schema: { properties: object } }> };
}
const json = (file: string) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
const spec = json('openapi.json') as { paths: Record<string, Record<string, Operation>> };

const SHOT = '1RNJ47E65GH2BH8VGS9ZM5H3BV';
const filters = {
    shot: 'wide', light: 'low_key', color: ['teal', 'orange'], faces: '1', aspect: '2.39',
    kind: 'film', decade: '1980', film: 'alien-1979', limit: 5,
} as const;

// operationId -> a call with every option there is.
const calls: Record<string, (client: Filmstills) => Promise<unknown>> = {
    search: (c) => c.search('neon rain', { ...filters, actor: 'sigourney-weaver', cursor: 'c' }),
    searchByImage: (c) => c.searchByImage({ url: 'https://example.com/a.jpg', ...filters }),
    lines: (c) => c.lines('you are special', { film: 'alien-1979', limit: 5, cursor: 'c' }),
    similar: (c) => c.similar(SHOT, filters),
    frame: (c) => c.frame(SHOT, { faces: true, names: true }),
    image: (c) => c.image(SHOT, { width: 1280 }),
    orderClip: (c) => c.orderClip(SHOT, { format: 'gif', time: 1.5, end: 3 }),
    clip: (c) => c.clip('clp_1'),
    films: (c) => c.films({ letter: '#', decade: 1980, kind: 'film', sort: 'year', limit: 5, cursor: 'c' }),
    film: (c) => c.film('alien-1979'),
    filmFrames: (c) => c.filmFrames('alien-1979', { actor: 'sigourney-weaver', limit: 5, cursor: 'c' }),
    saved: (c) => c.saved({ folder: 12, limit: 5, cursor: 'c' }),
    save: (c) => c.save(SHOT, { folders: [12] }),
    unsave: (c) => c.unsave(SHOT),
    folders: (c) => c.folders(),
    createFolder: (c) => c.createFolder('Neon'),
    renameFolder: (c) => c.renameFolder(12, 'Neon'),
    deleteFolder: (c) => c.deleteFolder(12),
    addToFolder: (c) => c.addToFolder(12, SHOT),
    removeFromFolder: (c) => c.removeFromFolder(12, SHOT),
};
const operations = new Map(
    Object.entries(spec.paths).flatMap(([path, methods]) =>
        Object.entries(methods)
            .filter(([method]) => method !== 'parameters')
            .map(([method, operation]) => [operation.operationId, { method: method.toUpperCase(), path, operation }] as const),
    ),
);

type Answer = { status?: number; body?: unknown; headers?: Record<string, string> } | Error;

/** Plays the API: gives the prepared answers in turn (the last one again and again) and keeps the requests. */
function api(...answers: Answer[]) {
    const requests: Array<{ url: URL; method: string; headers: Headers; body: unknown }> = [];
    if (answers.length === 0) answers = [{ body: { data: [], clip: {} } }];
    const client = new Filmstills({
        apiKey: 'fs_test',
        fetch: async (input, init) => {
            requests.push({
                url: new URL(String(input)), method: init?.method ?? '', headers: new Headers(init?.headers), body: init?.body,
            });
            const answer = answers.length > 1 ? answers.shift()! : answers[0]!;
            if (answer instanceof Error) throw answer;
            const body = typeof answer.body === 'string' ? answer.body : JSON.stringify(answer.body);
            return new Response(body, { status: answer.status ?? 200, headers: answer.headers ?? {} });
        },
    });
    return { client, requests };
}

const refusal = (status: number, code: string, retryAfter?: number, details = {}): Answer => ({
    status,
    body: { error: { code, message: 'Sorry.', details } },
    headers: retryAfter === undefined ? {} : { 'Retry-After': String(retryAfter) },
});

/** Runs without real waiting and returns how many seconds the client wanted to wait. */
async function waits(run: () => Promise<unknown>): Promise<number[]> {
    const slept: number[] = [];
    const real = globalThis.setTimeout;
    globalThis.setTimeout = ((done: () => void, ms: number) => {
        slept.push(ms / 1000);
        return real(done, 0);
    }) as typeof setTimeout;
    try {
        await run();
    } finally {
        globalThis.setTimeout = real;
    }
    return slept;
}

test('every operation of the API has a method', () => {
    assert.deepEqual(Object.keys(calls).sort(), [...operations.keys()].sort());
});

for (const [id, call] of Object.entries(calls)) {
    test(`${id} matches the API description`, async () => {
        const { client, requests } = api();
        await call(client);
        const { method, path, operation } = operations.get(id)!;
        const request = requests[0]!;
        assert.equal(request.method, method);
        assert.match(request.url.pathname, new RegExp(`^/api/v1${path.replace(/{\w+}/g, '[^/]+')}$`));
        assert.equal(request.headers.get('Authorization'), 'Bearer fs_test');
        assert.equal(request.headers.get('User-Agent'), `filmstills-js/${sdk.VERSION}`);
        // Every parameter the API has is sent, and nothing else: a new one in openapi.json fails here.
        const query = (operation.parameters ?? []).filter((p) => p.in === 'query').map((p) => p.name);
        assert.deepEqual([...request.url.searchParams.keys()].sort(), query.sort());
        const body = operation.requestBody?.content['application/json']?.schema.properties ?? {};
        const sent = request.body ? JSON.parse(String(request.body)) : {};
        assert.deepEqual(Object.keys(sent).sort(), Object.keys(body).sort());
    });
}

test('the version is the one in package.json', () => {
    assert.equal(sdk.VERSION, json('package.json').version);
});

test('two colors go as one value', async () => {
    const { client, requests } = api();
    await client.search('neon', { color: ['teal', 'orange'] });
    assert.equal(requests[0]!.url.searchParams.get('color'), 'teal,orange');
});

test('answers are unwrapped', async () => {
    const { client } = api({ body: { clip: { id: 'clp_1' }, data: [{ id: 12 }] } });
    assert.deepEqual(await client.clip('clp_1'), { id: 'clp_1' });
    assert.deepEqual(await client.orderClip(SHOT), { id: 'clp_1' });
    assert.deepEqual(await client.folders(), [{ id: 12 }]);
});

test('a line without a clean shot', async () => {
    const frame: sdk.Shot = {
        id: 'N0SH0T00000000120000012345', placeholder: true, time: 123.45, timecode: '00:02:03', episode: null,
        width: 480, height: 200, aspect: 2.4, shot: 'unknown', light: 'unknown', colors: null, faces: 0,
        has_preview: false, url: 'https://filmstills.io/films/alien-1979',
        thumbnail_url: 'https://filmstills.io/no-shot/123.5/125.0', preview_url: null,
        shot_seconds: null, clip_seconds: null, film: null,
    };
    const { placeholder, ...fields } = frame;
    const real: sdk.Shot = { ...fields, id: SHOT, shot: 'wide', light: 'normal' };
    const line = { text: 'In space', time: 123.45, end: 125, timecode: '00:02:03', episode: null, film: null };
    const body: sdk.Lines = { data: [{ ...line, frame }, { ...line, frame: real }], next_cursor: null };
    const { data } = await api({ body }).client.lines('in space');
    assert.deepEqual(data, body.data);
    assert.deepEqual(data.filter((found) => !found.frame.placeholder).map((found) => found.frame.id), [SHOT]);
    // @ts-expect-error unknown is only in answers, not a filter
    await api().client.search('neon', { shot: 'unknown' });
    // @ts-expect-error
    await api().client.search('neon', { light: 'unknown' });
});

test('an image file is uploaded', async () => {
    const bytes = new TextEncoder().encode('JPEG!');
    for (const image of [bytes, new Blob([bytes])]) {
        const { client, requests } = api();
        await client.searchByImage({ image, shot: 'wide', limit: 3 });
        const form = requests[0]!.body as FormData;
        assert.deepEqual([...form.keys()].sort(), ['image', 'limit', 'shot']);
        assert.equal(await (form.get('image') as File).text(), 'JPEG!');
        assert.equal(requests[0]!.headers.get('Content-Type'), null, 'fetch sets it with the boundary');
    }
    // @ts-expect-error neither image nor url
    assert.throws(() => api().client.searchByImage({}), TypeError);
});

test('an empty folder list is sent, no list is not', async () => {
    const { client, requests } = api();
    await client.save(SHOT, { folders: [] });
    await client.save(SHOT);
    assert.deepEqual(requests.map((r) => r.body), ['{"folders":[]}', '{}']);
});

test('ids stay in their place', async () => {
    const { client, requests } = api();
    await client.film('../saved?x=1');
    assert.equal(requests[0]!.url.pathname, '/api/v1/films/..%2Fsaved%3Fx%3D1');
    assert.throws(() => client.film('..'), TypeError);
});

for (const [status, code, Kind] of [
    [400, 'bad_cursor', sdk.InvalidRequestError],
    [401, 'unauthenticated', sdk.AuthenticationError],
    [403, 'account_blocked', sdk.PermissionDeniedError],
    [404, 'film_not_found', sdk.NotFoundError],
    [409, 'folder_exists', sdk.InvalidRequestError],
    [410, 'frame_removed', sdk.NotFoundError],
    [422, 'validation_failed', sdk.InvalidRequestError],
    [429, 'account_paused', sdk.RateLimitError],
    [429, 'quota_exceeded', sdk.QuotaExceededError],
    [500, 'server_error', sdk.ServerError],
] as const) {
    test(`${status} ${code} is ${Kind.name}`, async () => {
        const { client, requests } = api(refusal(status, code, 5, { field: 'q' }));
        await assert.rejects(client.search('neon'), (error: sdk.APIError) => {
            assert.equal(error.constructor, Kind);
            assert.equal(error.name, Kind.name);
            assert.deepEqual([error.status, error.code, error.retryAfter, error.details], [status, code, 5, { field: 'q' }]);
            return true;
        });
        assert.equal(requests.length, 1, 'an error that will not go away must not be repeated');
    });
}

test('an answer that is not JSON', async () => {
    await assert.rejects(api({ status: 403, body: '<html>' }).client.folders(), { code: 'unexpected_response' });
});

test('busy is repeated after the wait the API asks for', async () => {
    const { client } = api(refusal(429, 'too_many_at_once', 3), refusal(503, 'busy', 30), { body: { data: [] } });
    assert.deepEqual(await waits(() => client.search('neon')), [3, 30]);
});

test('gives up', async () => {
    const busy = api(refusal(503, 'busy', 1));
    await waits(() => assert.rejects(busy.client.search('neon'), sdk.ServerError));
    assert.equal(busy.requests.length, 3);

    const limited = api(refusal(429, 'rate_limited', 3600));
    await assert.rejects(limited.client.search('neon'), sdk.RateLimitError);
    assert.equal(limited.requests.length, 1, 'a wait longer than maxRetryWait is left to the caller');
});

test('a broken connection', async () => {
    const once = api(new TypeError('fetch failed'), { body: { data: [] } });
    await waits(() => once.client.folders());
    assert.equal(once.requests.length, 2);

    const order = api(new TypeError('fetch failed'));
    await assert.rejects(order.client.orderClip(SHOT), sdk.APIConnectionError);
    assert.equal(order.requests.length, 1, 'an order may have gone through: it must not be sent twice');
});

test('waitForClip', async () => {
    const clip = (status: string, more = {}) => ({ body: { clip: { id: 'clp_1', status, error: null, ...more } } });
    const { client } = api(clip('queued'), clip('running'), clip('done', { url: 'https://filmstills.io/c/1.mp4' }));
    let url: string | null = null;
    assert.deepEqual(await waits(async () => { url = (await client.waitForClip('clp_1')).url; }), [2, 2]);
    assert.equal(url, 'https://filmstills.io/c/1.mp4');
    await assert.rejects(api(clip('failed', { error: 'No video' })).client.waitForClip('clp_1'), /No video/);
    await assert.rejects(api(clip('running')).client.waitForClip('clp_1', { timeout: 1 }), sdk.ClipError);
});

test('download', async () => {
    const link = 'https://filmstills.io/d/1.webp?signature=x';
    const { client, requests } = api({ body: 'WEBP' });
    assert.equal(new TextDecoder().decode(await client.download(link)), 'WEBP');
    assert.equal(requests[0]!.url.href, link);
    assert.equal(requests[0]!.headers.get('Authorization'), null);
    assert.equal(requests[0]!.headers.get('User-Agent'), `filmstills-js/${sdk.VERSION}`);
    await assert.rejects(api({ status: 403, body: 'expired' }).client.download(link), sdk.PermissionDeniedError);
    await assert.rejects(api(new TypeError('fetch failed')).client.download(link), sdk.APIConnectionError);
});

test('paginate', async () => {
    const pages = () => api({ body: { data: [1, 2], next_cursor: 'two' } }, { body: { data: [3], next_cursor: null } });
    const all = pages();
    const items = [];
    for await (const shot of paginate((cursor) => all.client.search('neon', { cursor }))) items.push(shot);
    assert.deepEqual(items, [1, 2, 3]);
    assert.deepEqual(all.requests.map((r) => r.url.searchParams.get('cursor')), [null, 'two']);

    const some = pages();
    const two = [];
    for await (const shot of paginate((cursor) => some.client.search('neon', { cursor }), { maxItems: 2 })) two.push(shot);
    assert.equal(two.length, 2);
    assert.equal(some.requests.length, 1, 'a page nobody needs must not be spent');
});

test('the API key', async () => {
    delete process.env.FILMSTILLS_API_KEY;
    assert.throws(() => new Filmstills(), /FILMSTILLS_API_KEY/);
    process.env.FILMSTILLS_API_KEY = 'fs_env';
    let sent: string | null = null;
    const client = new Filmstills({
        fetch: async (_, init) => {
            sent = new Headers(init?.headers).get('Authorization');
            return Response.json({ data: [] });
        },
    });
    await client.folders();
    delete process.env.FILMSTILLS_API_KEY;
    assert.equal(sent, 'Bearer fs_env');
    assert.ok(!JSON.stringify(client).includes('fs_env'), 'the key does not leak into logs');
});

/** Runs with the key given as the option, then in the environment. */
async function bothWays(key: string, run: (options: { apiKey?: string }) => unknown): Promise<void> {
    delete process.env.FILMSTILLS_API_KEY;
    await run({ apiKey: key });
    process.env.FILMSTILLS_API_KEY = key;
    try {
        await run({});
    } finally {
        delete process.env.FILMSTILLS_API_KEY;
    }
}

test('space around the API key is removed', async () => {
    for (const key of ['fs_secret\n', 'fs_secret\r\n', ' \tfs_secret ']) {
        await bothWays(key, async (options) => {
            let sent: unknown;
            const client = new Filmstills({
                ...options,
                fetch: async (_, init) => {
                    sent = (init?.headers as Record<string, string>).Authorization; // Headers would trim it
                    return Response.json({ data: [] });
                },
            });
            await client.folders();
            assert.equal(sent, 'Bearer fs_secret');
        });
    }
});

test('an API key that cannot be sent is not shown', async () => {
    for (const key of ['fs_se\ncret', 'fs_se\r\ncret', 'fs_se\x1bcret', 'fs_se\x7fcret', 'fs_se\u0441ret', 'fs_se\u200bcret']) {
        await bothWays(key, (options) => {
            assert.throws(() => new Filmstills(options), (error) => {
                assert.ok(error instanceof sdk.FilmstillsError);
                assert.match(error.message, /characters/);
                assert.equal(error.cause, undefined);
                // The message only: the stack quotes lines of this file.
                assert.doesNotMatch(error.message, /fs_|cret/);
                return true;
            });
        });
    }
});

test('an API key of spaces is no key', async () => {
    await bothWays(' \n', (options) => {
        assert.throws(() => new Filmstills(options), /No API key/);
    });
});
