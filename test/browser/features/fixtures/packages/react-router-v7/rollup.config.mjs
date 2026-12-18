import nodeResolve from '@rollup/plugin-node-resolve'
import commonjs from '@rollup/plugin-commonjs'
import babel from '@rollup/plugin-babel';
import replace from '@rollup/plugin-replace';
import path from 'path'
import url from 'url'

import baseConfig, { isCdnBuild } from '../rollup.config.mjs'

const __dirname = path.dirname(url.fileURLToPath(import.meta.url))

const cdnConfig = {
  // mark everything other than 'src/index.jsx' as an external module when
  // using the CDN build
  // this stops rollup trying to resolve these modules as we don't run
  // 'npm install' when using the CDN build to avoid accidentally testing
  // against NPM packages
  external: id => id !== 'src/index.jsx' && !id.endsWith('packages/react-router-v7/src/index.jsx'),
  output: {
    ...baseConfig.output,
    globals: {
      ...baseConfig.output.globals,
      react: 'React',
      'react-dom/client': 'ReactDom',
      'react-router-dom': 'ReactRouterDom',
      '@bugsnag/react-router-performance': 'BugsnagReactRouterPerformance',
      '@bugsnag/plugin-react-performance': 'BugsnagPluginReactPerformance',
    },
  }
}

export default {
  ...baseConfig,
  input: 'src/index.jsx',
  plugins: [
    nodeResolve({
      browser: true,
      jail: path.resolve(`${__dirname}/../..`),
      extensions: ['.mjs', '.js', '.json', '.node', '.jsx'],
      // resolve react-router-dom from this fixture for every import, including
      // the plugin's, so the plugin is tested against this fixture's version
      dedupe: ['react-router-dom']
    }),
    babel({ 
      babelHelpers: 'bundled',
      presets: ['@babel/preset-react'],
      extensions: ['.js', '.jsx']
    }),
    commonjs(),
    replace({
      preventAssignment: true,
      values: {
        'process.env.NODE_ENV': JSON.stringify('production'),
      },
    })
  ],
  onLog (level, log, handler) {
    // react router 7 marks some modules with "use client", which only matters
    // to React Server Components; rollup ignores it and warns
    if (log.code === 'MODULE_LEVEL_DIRECTIVE' && log.message.includes('"use client"')) return

    baseConfig.onLog(level, log, handler)
  },
  ...(isCdnBuild ? cdnConfig : {})
}
