# Releasing

A release is needed when the API changes (`openapi.json`) or the client itself does, not with every release of the site.

1. `npm run generate -- --fetch` takes the live API description and rewrites `src/types.ts`. Tests fail until new methods and parameters are added to `src/client.ts`.
2. Raise the version in `package.json` and `src/version.ts` and describe the change in `CHANGELOG.md`.
3. Merge to `main`, then push the tag: `git tag v0.1.0 && git push origin v0.1.0`.

GitHub Actions runs the tests and publishes to npm. There is no token: npm trusts the workflow `publish.yml` ([trusted publishing](https://docs.npmjs.com/trusted-publishers)). npm can only trust a package that exists, so the very first version is published by hand: `npm login`, then `npm publish`.
