// React Router 7 uses TextEncoder when it is imported, and jsdom doesn't provide it
import { TextDecoder, TextEncoder } from 'util'

Object.assign(globalThis, { TextDecoder, TextEncoder })
