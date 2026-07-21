import { describe, expect, it } from 'vitest'

import { codeClientLaunchForPreview } from './open-in-code-client'

const filePreview = (path: string) => ({
  kind: 'file' as const,
  label: path.split('/').pop() || path,
  path,
  source: path,
  url: `file://${path}`
})

describe('codeClientLaunchForPreview', () => {
  it.each(['codex', 'claude-code'] as const)('passes only the immutable VPS preview path for %s', client => {
    const launch = codeClientLaunchForPreview(client, filePreview('/home/jason/second-brain/Chats/Hermes/example.md'))

    expect(launch).toEqual({
      client,
      remotePath: '/home/jason/second-brain/Chats/Hermes/example.md'
    })
  })

  it('uses the normalized path rather than the display source', () => {
    const preview = {
      ...filePreview('/home/jason/second-brain/Projects/example.md'),
      source: 'Projects/example.md'
    }

    expect(codeClientLaunchForPreview('codex', preview).remotePath).toBe(
      '/home/jason/second-brain/Projects/example.md'
    )
  })

  it.each([
    filePreview('/home/jason/second-brain/Private/Journal.md'),
    filePreview('/home/jason/second-brain/private/Journal.md'),
    filePreview('/home/jason/second-brain/Projects/../Private/Journal.md'),
    filePreview('/home/jason/other/file.md'),
    filePreview('/home/jason/second-brain'),
    { kind: 'url' as const, label: 'example', source: 'https://example.com', url: 'https://example.com' }
  ])('rejects a restricted or unsupported preview', preview => {
    expect(() => codeClientLaunchForPreview('codex', preview)).toThrow()
  })

  it('rejects control characters in the remote path', () => {
    expect(() =>
      codeClientLaunchForPreview('claude-code', filePreview('/home/jason/second-brain/Chats/Hermes/bad\u0000.md'))
    ).toThrow('unsafe characters')
  })
})
