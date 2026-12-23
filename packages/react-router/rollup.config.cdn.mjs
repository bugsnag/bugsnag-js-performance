import fs from 'fs'
import { fileURLToPath } from 'url'
import terser from '@rollup/plugin-terser'
import replace from '@rollup/plugin-replace'
import commonjs from '@rollup/plugin-commonjs'
import typescript from '@rollup/plugin-typescript'
import nodeResolve from '@rollup/plugin-node-resolve'

// in the CDN build, take matchPath from a local copy of react-router's
// matchPath instead of bundling react-router-dom (see cdn/match-path.js)
const cdnMatchPath = {
  name: 'cdn-match-path',
  resolveId (source) {
    return source === 'react-router-dom'
      ? fileURLToPath(new URL('./cdn/match-path.js', import.meta.url))
      : null
  }
}

// the built files for the CDN go in the top-level 'build' directory so they
// can't accidentally be uploaded to NPM somehow
const buildDirectory = '../../../build'

if (!fs.existsSync(buildDirectory)) {
  fs.mkdirSync(buildDirectory)
}

const packageJson = JSON.parse(fs.readFileSync('./package.json'))

const sharedOutputOptions = {
  format: 'es',
  name: 'BugsnagReactRouterPerformance',
  generatedCode: {
    preset: 'es2015',
  },
  sourcemap: true,
}

export default {
  input: 'lib/index.ts',
  output: [
    {
      ...sharedOutputOptions,
      file: `${buildDirectory}/bugsnag-react-router-performance.js`,
    },
    {
      ...sharedOutputOptions,
      file: `${buildDirectory}/bugsnag-react-router-performance.min.js`,
      compact: true,
      plugins: [terser({ ecma: 2015 })],
    },
  ],
  plugins: [
    cdnMatchPath,
    replace({
      preventAssignment: true,
      values: { __VERSION__: packageJson.version },
    }),
    typescript({
      // don't output anything if there's a TS error
      noEmitOnError: true,
    }),
    commonjs(),
    nodeResolve({ browser: true }),
  ],
}
