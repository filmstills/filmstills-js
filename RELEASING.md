# Releasing

A release is needed when the API changes (`openapi.json`) or the client itself does, not with every release of the site.

1. `npm run generate -- --fetch` takes the live API description and rewrites `src/types.ts`. Tests fail until new methods and parameters are added to `src/client.ts`.
2. Raise the version in `package.json` and `src/version.ts` and describe the change in `CHANGELOG.md`.
3. Merge to `main`, then push the tag: `git tag v0.1.0 && git push origin v0.1.0`.

GitHub Actions runs the tests and publishes to npm. There is no token: npm trusts the workflow ([trusted publishing](https://docs.npmjs.com/trusted-publishers)).

Version 0.1.0 was published by hand, because npm can only trust a package that exists. **Before the second release**, set the trust up once: npmjs.com → the package → Settings → Trusted publishing → GitHub Actions, with organization `filmstills`, repository `filmstills-js`, workflow `publish.yml`, no environment, and direct `npm publish` allowed. Do it right before pushing the tag: npm drops a new trust that has not published anything within 2 days.

Right after a publish npm may show the version `0.0.0-stage` for a minute: the package is still being processed.
