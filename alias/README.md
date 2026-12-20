# filmstills

A short name for [`@filmstills/sdk`](https://www.npmjs.com/package/@filmstills/sdk), the official JavaScript and TypeScript client for the [filmstills](https://filmstills.io/?utm_source=npm) API: search reference shots from real films by description, by image or by a line of dialogue, and get stills and short clips.

```bash
npm install filmstills
```

```ts
import { Filmstills } from 'filmstills';

const client = new Filmstills(); // reads FILMSTILLS_API_KEY
const { data } = await client.search('neon rain at night', { limit: 5 });
```

Both names give you the same client. The documentation is in the [`@filmstills/sdk` README](https://github.com/filmstills/filmstills-js#readme); new projects can install `@filmstills/sdk` directly.
