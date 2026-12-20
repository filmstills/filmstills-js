# Releasing

A release is needed when the API changes (`openapi.json`) or the client itself does, not with every release of the site.

1. `npm run generate -- --fetch` takes the live API description and rewrites `src/types.ts`. Tests fail until new methods and parameters are added to `src/client.ts`.
2. Raise the version in `package.json` and `src/version.ts` and describe the change in `CHANGELOG.md`.
3. Merge to `main`, then push the tag: `git tag v0.1.0 && git push origin v0.1.0`.

GitHub Actions runs the tests and publishes to npm. There is no token: npm trusts the workflow ([trusted publishing](https://docs.npmjs.com/trusted-publishers)).

Right after a publish npm may show the version `0.0.0-stage` for a minute: the package is still being processed.

## The short name `filmstills`

`alias/` is the npm package `filmstills`: it only re-exports `@filmstills/sdk`, so that `npm install filmstills` gives our client and nobody else takes the name. It needs a release only when `@filmstills/sdk` moves to a version its range (`^0.1.2`) does not take, such as 0.2.0: raise `dependencies` and `version` in `alias/package.json`, merge to `main`, then `git tag filmstills-v0.1.1 && git push origin filmstills-v0.1.1`. The workflow "Publish filmstills" checks that the package gives the client and publishes it.

The first version, 0.1.0, is published by hand, because npm can only trust a workflow for a package that exists: `cd alias && npm login && npm publish`. Then set up trusted publishing for `filmstills` the same way as for `@filmstills/sdk`, with the workflow `publish-alias.yml`.
