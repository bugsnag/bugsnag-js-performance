## Releases

```mermaid
graph TD;
    main-->next;
    next-->PLAT-1234-new-feature;
    PLAT-1234-new-feature-. PR .->next;
    next-->release/v1.2.3;
    release/v1.2.3-. PR .->main;
```

### Prerequisites

- Add the `zscaler-root-ca.crt` certificate to the root of the repository (see Zscaler documentation for details)

### Enhancements and bug fixes

- decide on a new version number, following [semantic versioning](https://semver.org/)
- create a new release branch based on `next` with the new version number in the branch name i.e. `release/vX.Y.Z`
- update the version number and date in the changelog
- create a pull request from your release branch to the `main` branch entitled "Release vX.Y.Z"
- get the release reviewed – all code changes should have been reviewed already, this should be a review of the integration of all changes to be shipped and the updates to the changelog
- consider shipping a [prerelease](#prereleases) to aid testing the release
- if this is a major release, see [Major releases](#major-releases-x00) for how peer dependencies are updated

#### Major releases (X.0.0)

`lerna version` updates `version`, `dependencies` and `devDependencies`, but it does **not** update `peerDependencies`. A `^X.0.0` peer range accepts every minor and patch release, so stale ranges only break things on a major bump: users installing a vX plugin alongside vX of the core SDK get npm `ERESOLVE` errors.

This is now automated, so no follow-up patch release is needed.

- The root `version` script runs [`bin/update-peer-dependencies.mjs`](../bin/update-peer-dependencies.mjs). `lerna version` runs it after it bumps the package versions and before it updates `package-lock.json` and makes the version commit. It rewrites every caret `@bugsnag/*` peer range that no longer matches the new version to `^X.0.0` (or `^X.0.0-0` for a premajor), and stages the files so the change goes into the version commit. Ranges such as `*` or `>= X.0.0` are left alone.
- CI runs `npm run test:peer-dependencies`, which fails if any caret `@bugsnag/*` peer range does not match the version in `lerna.json`.

You do not need to change the peer ranges on the release branch.Afterwards, check on GitHub that the `vX.0.0` commit changes the peer ranges in the plugin `package.json` files.

Once the pull request has been approved:

- merge the pull request

You are now ready to make the release. Releases are done using Docker and Docker compose. You do not need to have the release branch checked out on your local machine to make a release – the container pulls a fresh clone of the repo down from GitHub. Prerequisites:

- You will need to clone the repository and have Docker running on your local machine
- Ensure you are logged in to npm and that you have access to publish any packages in the `@bugsnag` namespace
- Generate a [granular access token](https://www.npmjs.com/settings/{username}/tokens/granular-access-tokens/new) on NPM as a fallback mechanism when 2FA is not feasible and store it somewhere secure
- If there are changes to the browser client, ensure you have permissions to upload to the CDN bucket
- Ensure your `.gitconfig` file in your home directory is configured to contain your name and email address
- Generate a [personal access token](https://github.com/settings/tokens/new) on GitHub and store it somewhere secure

Build the release container:

```sh
docker compose build release
```

Ensure the following environment variables are set:

- GITHUB_USER
- GITHUB_ACCESS_TOKEN
- RELEASE_BRANCH
- VERSION
- AWS_ACCESS_KEY_ID
- AWS_SECRET_ACCESS_KEY
- AWS_SESSION_TOKEN
- NPM_TOKEN
- AWS_REGION
- BUCKET_NAME
- DISTRIBUTION_ID

Then make the release:

```sh
VERSION=patch \
RELEASE_BRANCH=main \
  docker compose run release
```

This process is interactive and will require you to confirm that you want to publish the changed packages.

Browser bundles will be automatically uploaded to the CDN if they have changed.

<small>Note: if a prerelease was made, to graduate it into a normal release you will want to use `patch` as the version.</small>

Finally:

- create a release on GitHub https://github.com/bugsnag/bugsnag-js-performance/releases/new
- use the tag vX.Y.Z as the name of the release
- copy the release notes for this version from `CHANGELOG.md`
- publish the release
- update and push `next`:
  ```sh
    git checkout next
    git merge main
    git push
  ```

### Prereleases

If you are starting a new prerelease, use one of the following values for the `VERSION` variable in the release command:

```
VERSION=[premajor | preminor | prepatch]
```

For subsequent iterations on that release, use:

```
VERSION=prerelease
```

For example:

```sh
VERSION=preminor \
RELEASE_BRANCH=main \
  docker compose run release
```

Prereleases will automatically be published to npm with the dist tag `next`.

The dist tag ensures that prereleases are not installed by unsuspecting users who do not specify a version – npm automatically adds the `latest` tag to a published module unless one is specified.
