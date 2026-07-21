import { createRequire } from 'node:module'

import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const config = require('../electron-builder.dev.cjs')

describe('Hermes Dev builder identity', () => {
  it('uses a separate runtime identity without claiming the official protocol', () => {
    expect(config).toMatchObject({
      appId: 'com.jasonbillington.hermes-dev',
      executableName: 'Hermes Dev',
      extraMetadata: { productName: 'Hermes Dev' },
      productName: 'Hermes Dev',
      protocols: []
    })
  })
})