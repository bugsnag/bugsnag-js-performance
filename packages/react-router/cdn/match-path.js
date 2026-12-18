// The CDN build of this plugin uses this file in place of 'react-router-dom'.
//
// It is a copy of `matchPath` from react-router v7.18.8. In v7, `matchPath`
// shares a module with code that imports React, so bundling it from
// 'react-router-dom' would also bundle React, which fails in the browser. The
// npm build doesn't use this file: it imports `matchPath` from the app's own
// react-router-dom.
//
// It includes the limit on optional segments (MAX_OPTIONAL_PATH_SEGMENTS) that
// react-router added in v7.18.3 to stop slow matching on long patterns.
//
// Keep it in step with react-router's `matchPath` when updating react-router
// (tests/cdn-match-path.test.ts fails when the installed version changes).
//
// react-router is licensed under the MIT license:
//
// MIT License
//
// Copyright (c) React Training LLC 2015-2019
// Copyright (c) Remix Software Inc. 2020-2021
// Copyright (c) Shopify Inc. 2022-2023
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

const MAX_OPTIONAL_PATH_SEGMENTS = 12

function warning (cond, message) {
  if (!cond) {
    if (typeof console !== 'undefined') console.warn(message)
  }
}

function countOptionalSegments (path) {
  return path ? path.split('?').length - 1 : 0
}

function removeTrailingSlash (path, minLength = 0) {
  let end = path.length
  while (end > minLength && path.charCodeAt(end - 1) === 47) {
    end--
  }
  return end === path.length ? path : path.slice(0, end)
}

function compilePath (path, caseSensitive = false, end = true) {
  warning(
    path === '*' || !path.endsWith('*') || path.endsWith('/*'),
    `Route path "${path}" will be treated as if it were "${path.replace(/\*$/, '/*')}" because the \`*\` character must always follow a \`/\` in the pattern. To get rid of this warning, please change the route path to "${path.replace(/\*$/, '/*')}".`
  )
  const params = []
  let regexpSource = '^' + path.replace(/\/*\*?$/, '').replace(/^\/*/, '/').replace(/[\\.*+^${}|()[\]]/g, '\\$&').replace(
    /\/:([\w-]+)(\?)?/g,
    (match, paramName, isOptional, index, str) => {
      params.push({ paramName, isOptional: isOptional != null })
      if (isOptional) {
        const nextChar = str.charAt(index + match.length)
        if (nextChar && nextChar !== '/') {
          return '/([^\\/]*)'
        }
        return '(?:/([^\\/]*))?'
      }
      return '/([^\\/]+)'
    }
  ).replace(/\/([\w-]+)\?(\/|$)/g, '(/$1)?$2')
  if (path.endsWith('*')) {
    params.push({ paramName: '*' })
    regexpSource += path === '*' || path === '/*' ? '(.*)$' : '(?:\\/(.+)|\\/*)$'
  } else if (end) {
    regexpSource += '\\/*$'
  } else if (path !== '' && path !== '/') {
    regexpSource += '(?:(?=\\/|$))'
  }
  const matcher = new RegExp(regexpSource, caseSensitive ? undefined : 'i')
  return [matcher, params]
}

function matchPathImpl (pattern, pathname, matcher, compiledParams) {
  const match = pathname.match(matcher)
  if (!match) return null
  const matchedPathname = match[0]
  let pathnameBase = removeTrailingSlash(matchedPathname, 1)
  const captureGroups = match.slice(1)
  const params = compiledParams.reduce(
    (memo, { paramName, isOptional }, index) => {
      if (paramName === '*') {
        const splatValue = captureGroups[index] || ''
        pathnameBase = removeTrailingSlash(
          matchedPathname.slice(0, matchedPathname.length - splatValue.length),
          1
        )
      }
      const value = captureGroups[index]
      if (isOptional && !value) {
        memo[paramName] = undefined
      } else {
        memo[paramName] = (value || '').replace(/%2F/g, '/')
      }
      return memo
    },
    {}
  )
  return {
    params,
    pathname: matchedPathname,
    pathnameBase,
    pattern
  }
}

export function matchPath (pattern, pathname) {
  if (typeof pattern === 'string') {
    pattern = { path: pattern, caseSensitive: false, end: true }
  }
  const { path } = pattern
  if (countOptionalSegments(path) > MAX_OPTIONAL_PATH_SEGMENTS) {
    throw new Error(
      `Path pattern ${JSON.stringify(path)} exceeds the limit of ${MAX_OPTIONAL_PATH_SEGMENTS} optional segments.`
    )
  }
  const [matcher, compiledParams] = compilePath(
    path,
    pattern.caseSensitive,
    pattern.end
  )
  return matchPathImpl(pattern, pathname, matcher, compiledParams)
}
