#!/usr/bin/env node

// Keeps caret peer dependency ranges on @bugsnag/* packages in step with the
// version in lerna.json.
//
// `lerna version` bumps `dependencies` and `devDependencies` but not
// `peerDependencies`, so after a major bump the plugins would still declare
// e.g. `^3.0.0` against a v4 core SDK and npm fails with ERESOLVE.
//
//   node bin/update-peer-dependencies.mjs          rewrite stale ranges (run by
//                                                  lerna as the root "version"
//                                                  lifecycle script)
//   node bin/update-peer-dependencies.mjs --check  exit 1 if any range is stale
//
// Only caret ranges (^X.Y.Z) are touched; ranges such as `*` or `>= 3.0.0`
// are left alone.

import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')

const version = JSON.parse(readFileSync(join(root, 'lerna.json'), 'utf8')).version
const match = /^(\d+)\.\d+\.\d+(-.+)?$/.exec(version)
if (!match) {
  console.error(`Unrecognised version in lerna.json: ${version}`)
  process.exit(1)
}
const major = Number(match[1])
const isPrerelease = Boolean(match[2])
// a prerelease such as 5.0.0-alpha.0 does not satisfy ^5.0.0, but it does satisfy ^5.0.0-0
const wanted = `^${major}.0.0${isPrerelease ? '-0' : ''}`

function isStale (range) {
  const caret = /^\^(\d+)\.\d+\.\d+(-.+)?$/.exec(range.trim())
  if (!caret) return false
  const rangeMajor = Number(caret[1])
  if (rangeMajor < major) return true
  // a prerelease range left over from a premajor, once the final major is out
  if (rangeMajor === major && caret[2] && !isPrerelease) return true
  return false
}

const manifests = ['packages', join('packages', 'platforms')]
  .flatMap(dir => readdirSync(join(root, dir), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => join(root, dir, entry.name, 'package.json')))
  .filter(file => existsSync(file))

const stale = []
const changedFiles = []

for (const file of manifests) {
  const text = readFileSync(file, 'utf8')
  const manifest = JSON.parse(text)
  const peers = manifest.peerDependencies || {}
  let changed = false

  for (const [name, range] of Object.entries(peers)) {
    if (!name.startsWith('@bugsnag/') || !isStale(range)) continue
    stale.push(`${relative(root, file)}: ${name} ${range} -> ${wanted}`)
    peers[name] = wanted
    changed = true
  }

  if (changed && !checkOnly) {
    const indent = /^\{\r?\n([ \t]+)/.exec(text)?.[1] ?? '  '
    const eol = text.endsWith('\n') ? '\n' : ''
    writeFileSync(file, JSON.stringify(manifest, null, indent) + eol)
    changedFiles.push(file)
  }
}

if (checkOnly) {
  if (stale.length) {
    console.error(`@bugsnag/* peer dependency ranges do not match v${version}:\n  ${stale.join('\n  ')}`)
    console.error('Run `node bin/update-peer-dependencies.mjs` to fix them.')
    process.exit(1)
  }
  console.log(`@bugsnag/* peer dependency ranges match v${version}`)
  process.exit(0)
}

if (!stale.length) {
  console.log(`@bugsnag/* peer dependency ranges already match v${version}`)
  process.exit(0)
}

console.log(`Updated @bugsnag/* peer dependency ranges for v${version}:\n  ${stale.join('\n  ')}`)

// When run by `lerna version`, stage the files so they go into the version
// commit: lerna only stages the manifests of packages it bumped itself.
// (lerna regenerates package-lock.json after this script runs.)
if (process.env.npm_lifecycle_event === 'version') {
  execFileSync('git', ['add', ...changedFiles], { cwd: root, stdio: 'inherit' })
}
