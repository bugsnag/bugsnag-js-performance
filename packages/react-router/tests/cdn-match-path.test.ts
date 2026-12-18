import { readFileSync } from 'fs'
import { matchPath } from 'react-router-dom'
import { matchPath as cdnMatchPath } from '../cdn/match-path.js'

const reactRouterVersion = JSON.parse(readFileSync(require.resolve('react-router/package.json'), 'utf8')).version

// the react-router version cdn/match-path.js was copied from: when react-router
// is updated, compare its matchPath with the copy, update the copy, then this
const COPIED_FROM_VERSION = '7.18.8'

// the CDN build uses a copy of react-router's matchPath (cdn/match-path.js);
// check it behaves the same as the react-router-dom it was copied from
const cases: Array<[string | { path: string, caseSensitive?: boolean, end?: boolean }, string]> = [
  ['/', '/'],
  ['/', '/contacts'],
  ['/contacts', '/contacts'],
  ['/contacts', '/contacts/'],
  ['/contacts', '/CONTACTS'],
  ['/contacts/:contactId', '/contacts/1'],
  ['/contacts/:contactId', '/contacts/1/edit'],
  ['/contacts/:contactId/edit', '/contacts/1/edit'],
  ['/contacts/:contactId?', '/contacts'],
  ['/contacts/:contactId?', '/contacts/1'],
  ['/docs/:lang?/intro', '/docs/intro'],
  ['/docs/:lang?/intro', '/docs/en/intro'],
  ['/files/*', '/files/a/b/c.txt'],
  ['/files/*', '/files'],
  ['*', '/anything/at/all'],
  ['/users/:id', '/users/a%2Fb'],
  ['/a.b/:c', '/a.b/d'],
  [{ path: '/Contacts', caseSensitive: true }, '/contacts'],
  [{ path: '/contacts', end: false }, '/contacts/1'],
  [{ path: '/', end: false }, '/contacts'],
  ['/:a?/:b?/:c?', '/'],
  ['/:a?/:b?/:c?', '/x/y'],
  ['/shop/:category?/:item?/details', '/shop/shoes/details'],
  ['/shop/:category?/:item?/details', '/shop/shoes/boot/details'],
  [{ path: '/files/*', end: false }, '/files/a/b'],
  [{ path: '/files/:dir/*', end: false }, '/files/docs/a/b'],
  ['/' + Array.from({ length: 12 }, (_, i) => `:p${i}?`).join('/'), '/a/b/c']
]

describe('CDN matchPath', () => {
  it('is a copy of the installed react-router version', () => {
    expect(reactRouterVersion).toBe(COPIED_FROM_VERSION)
  })

  it.each(cases)('matches %p against %p like react-router-dom', (pattern, pathname) => {
    expect(cdnMatchPath(pattern, pathname)).toStrictEqual(matchPath(pattern, pathname))
  })

  it('rejects patterns with too many optional segments like react-router-dom', () => {
    const path = '/' + Array.from({ length: 13 }, (_, i) => `:p${i}?`).join('/')

    expect(() => matchPath(path, '/')).toThrow()
    expect(() => cdnMatchPath(path, '/')).toThrow()
  })
})
