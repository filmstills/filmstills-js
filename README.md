# filmstills for JavaScript and TypeScript

Official client for the [filmstills](https://filmstills.io/?utm_source=npm) API: search reference shots from real films by description, by image or by a line of dialogue, and get stills and short clips.

```bash
npm install @filmstills/sdk
```

Node.js 20.19 or newer; typed, no dependencies. Create an API key at [filmstills.io/account/api](https://filmstills.io/account/api); the free plan includes the API.

## Quick start

```ts
import { writeFile } from 'node:fs/promises';
import { Filmstills } from '@filmstills/sdk';

const client = new Filmstills(); // reads FILMSTILLS_API_KEY, or pass { apiKey: 'fs_…' }

const { data } = await client.search('neon rain at night', { shot: 'wide', light: 'low_key', limit: 10 });
for (const shot of data) {
    console.log(shot.film?.title, shot.timecode, shot.url);
}

// Save the first one, 1280 px wide
const link = await client.image(data[0].id, { width: 1280 });
await writeFile('shot.webp', await client.download(link.url));
```

Describe in English what one frame shows: people, objects, place, light, framing.

Keep the key on your server: anyone who opens a web page can read a key inside it.

## More

```ts
import { openAsBlob } from 'node:fs';
import { paginate } from '@filmstills/sdk';

// By image: a file or a public link
await client.searchByImage({ image: await openAsBlob('reference.jpg'), limit: 20 });
await client.searchByImage({ url: 'https://example.com/reference.jpg' });

// By a line of dialogue, with a clip of the whole line
const line = (await client.lines("you're gonna need a bigger boat")).data[0];
if (line.frame.placeholder) { // no clean shot at that line: nothing to download or cut
    console.log('No shot at', line.timecode);
} else {
    const order = await client.orderClip(line.frame.id, { time: line.time, end: line.end ?? undefined });
    const clip = await client.waitForClip(order.id);
    await writeFile('line.mp4', await client.download(clip.url!));
}

// More like this shot
await client.similar('1RNJ47E65GH2BH8VGS9ZM5H3BV');

// Films
await client.film('blade-runner-2049-2017');
await client.filmFrames('blade-runner-2049-2017');

// Who is in the shot: a box for each face, the actor and the character
const { people } = await client.frame('1RNJ47E65GH2BH8VGS9ZM5H3BV', { names: true });
for (const face of people ?? []) console.log(face.box, face.person?.name, face.character);

// Only shots with an actor (Pro ×10)
await client.search('close-up, neon light', { actor: 'ryan-gosling' });
await client.filmFrames('blade-runner-2049-2017', { actor: 'ryan-gosling' });

// Every page, one by one (each page is one call of your plan)
for await (const shot of paginate((cursor) => client.search('empty diner', { cursor }), { maxItems: 100 })) {
    console.log(shot.url);
}

// Your saved shots
const folder = await client.createFolder('Neon nights');
await client.save('1RNJ47E65GH2BH8VGS9ZM5H3BV', { folders: [folder.id] });
```

Answers have the fields of the [API reference](https://filmstills.io/docs/api).

## Errors

```ts
import { APIError, QuotaExceededError } from '@filmstills/sdk';

try {
    await client.search('neon rain at night');
} catch (error) {
    if (error instanceof QuotaExceededError) console.log('Used up until', error.details.resets_at);
    else if (error instanceof APIError) console.log(error.status, error.code, error.message);
    else throw error;
}
```

| Error | When |
|---|---|
| `InvalidRequestError` | 400, 409, 422: something in the request is wrong |
| `AuthenticationError` | 401: no key, or a wrong one |
| `PermissionDeniedError` | 403 |
| `NotFoundError` | 404, 410: no such shot, film, clip or folder |
| `RateLimitError` | 429: too many requests |
| `QuotaExceededError` | 429: your plan is used up for now (a kind of `RateLimitError`) |
| `ServerError` | 5xx |
| `APIConnectionError` | no answer |
| `ClipError` | a clip failed or was not ready in time |

All of them are `FilmstillsError`. When the API is busy or the connection breaks, the client tries again, twice by default: `new Filmstills({ maxRetries: 0 })` turns this off.

## Limits

Calls, searches, downloads and clips count against [your plan](https://filmstills.io/pricing). The API takes up to 60 requests a minute and up to 3 searches at a time.

## Other ways in

- [filmstills for Python](https://github.com/filmstills/filmstills-python)
- [MCP server](https://filmstills.io/api) for Claude, ChatGPT, Cursor and other assistants

## License

MIT, for this client. Film stills belong to their rights holders; see the [terms](https://filmstills.io/terms).
