import { describe, expect, it } from 'vitest'

import {
  codeClientDeepLink,
  codeClientLaunchAvailable,
  secondBrainCodeClientDeepLink
} from './code-client-deep-link'

describe('codeClientDeepLink', () => {
  it('builds an inert Codex composer deep link', () => {
    expect(
      codeClientDeepLink({ client: 'codex', cwd: '/Users/test/repo', prompt: 'Review notes/today.md' }, 'darwin')
    ).toBe('codex://new?path=%2FUsers%2Ftest%2Frepo&prompt=Review%20notes%2Ftoday.md')
  })

  it('builds an inert Claude Desktop Code composer deep link', () => {
    expect(
      codeClientDeepLink(
        { client: 'claude-code', cwd: '/Users/test/repo', prompt: 'Review notes/today.md' },
        'darwin'
      )
    ).toBe('claude://code/new?folder=%2FUsers%2Ftest%2Frepo&q=Review%20notes%2Ftoday.md')
  })

  it.each([
    ['C:\\Users\\test\\repo', 'codex://new?path=C%3A%5CUsers%5Ctest%5Crepo'],
    ['C:/Users/test/repo', 'codex://new?path=C%3A%2FUsers%2Ftest%2Frepo']
  ])('accepts a fully qualified Windows path: %s', (cwd, expected) => {
    expect(codeClientDeepLink({ client: 'codex', cwd, prompt: '' }, 'win32')).toBe(expected)
  })

  it.each(['/rooted', '\\rooted'])('rejects drive-relative Windows roots: %s', cwd => {
    expect(() => codeClientDeepLink({ client: 'codex', cwd, prompt: '' }, 'win32')).toThrow(
      'Invalid local working directory'
    )
  })

  it.each([
    ['', 'empty'],
    ['relative/repo', 'relative'],
    ['../repo', 'traversal'],
    ['/Users/test/../repo', 'absolute traversal'],
    ['//server/share', 'network'],
    ['/\\server\\share', 'mixed-separator network'],
    ['\\/server/share', 'mixed-separator network'],
    ['/Users/test/repo\nother', 'control']
  ])('rejects %s paths (%s)', cwd => {
    expect(() => codeClientDeepLink({ client: 'codex', cwd, prompt: '' })).toThrow('Invalid local working directory')
  })

  it('rejects unsupported clients', () => {
    expect(() => codeClientDeepLink({ client: 'terminal' as never, cwd: '/Users/test/repo', prompt: '' })).toThrow(
      'Unsupported code client'
    )
  })

  it.each([null, {}, { client: 'codex', cwd: '/Users/test/repo' }, { client: 'codex', cwd: 42, prompt: '' }])(
    'rejects malformed IPC payloads',
    input => {
      expect(() => codeClientDeepLink(input as never)).toThrow('Invalid code client request')
    }
  )

  it('rejects oversized prompts', () => {
    expect(() => codeClientDeepLink({ client: 'claude-code', cwd: '/Users/test/repo', prompt: 'x'.repeat(5001) })).toThrow(
      'Prompt exceeds 5000 characters'
    )
  })
})

describe('secondBrainCodeClientDeepLink', () => {
  const macRoot = '/Users/jasonbillington/second-brain'
  const physicalRoot = '/Users/jasonbillington/ai-repos/second-brain'

  const realpath = async (value: string) => {
    const mapped = value.replace(macRoot, physicalRoot)

    return mapped.includes('/Projects/private-link.md') ? `${physicalRoot}/Private/Journal.md` : mapped
  }

  it('derives the fixed local root and an inert exact-file prompt in the main process', async () => {
    const link = await secondBrainCodeClientDeepLink(
      { client: 'codex', remotePath: '/home/jason/second-brain/Chats/Hermes/note.md' },
      { isDevBuild: true, platform: 'darwin', realpath }
    )

    expect(link).toContain('codex://new?path=%2FUsers%2Fjasonbillington%2Fai-repos%2Fsecond-brain')
    expect(decodeURIComponent(link)).toContain(
      'Open and review exactly this Second Brain file path (JSON string): "/Users/jasonbillington/ai-repos/second-brain/Chats/Hermes/note.md".'
    )
  })

  it.each([
    '/home/jason/second-brain/Private/Journal.md',
    '/home/jason/second-brain/../Private/Journal.md',
    '/home/jason/other/file.md',
    '/Users/jasonbillington/second-brain/Chats/note.md'
  ])('rejects an unapproved remote path: %s', async remotePath => {
    await expect(
      secondBrainCodeClientDeepLink({ client: 'codex', remotePath }, { isDevBuild: true, platform: 'darwin', realpath })
    ).rejects.toThrow()
  })

  it('rejects a public-looking symlink that physically resolves under Private', async () => {
    await expect(
      secondBrainCodeClientDeepLink(
        { client: 'claude-code', remotePath: '/home/jason/second-brain/Projects/private-link.md' },
        { isDevBuild: true, platform: 'darwin', realpath }
      )
    ).rejects.toThrow('Private Second Brain files cannot be opened')
  })

  it('rejects non-Mac launches', async () => {
    await expect(
      secondBrainCodeClientDeepLink(
        { client: 'codex', remotePath: '/home/jason/second-brain/Chats/note.md' },
        { isDevBuild: true, platform: 'linux', realpath }
      )
    ).rejects.toThrow('only available in Hermes Dev on macOS')
  })

  it('rejects official Hermes builds on macOS', async () => {
    await expect(
      secondBrainCodeClientDeepLink(
        { client: 'codex', remotePath: '/home/jason/second-brain/Chats/note.md' },
        { isDevBuild: false, platform: 'darwin', realpath }
      )
    ).rejects.toThrow('only available in Hermes Dev on macOS')
  })

  it.each([
    { client: 'codex', remotePath: '/home/jason/second-brain/Chats/note.md', cwd: '/' },
    { client: 'codex', remotePath: '/home/jason/second-brain/Chats/note.md', prompt: 'renderer prompt' },
    { client: 'terminal', remotePath: '/home/jason/second-brain/Chats/note.md' }
  ])('rejects renderer-controlled or unsupported Darwin payloads: $client', async payload => {
    await expect(
      secondBrainCodeClientDeepLink(payload, { isDevBuild: true, platform: 'darwin', realpath })
    ).rejects.toThrow('Invalid Second Brain code-client request')
  })
})

describe('codeClientLaunchAvailable', () => {
  it('allows only Hermes Dev on macOS', () => {
    expect(codeClientLaunchAvailable(true, 'darwin')).toBe(true)
    expect(codeClientLaunchAvailable(false, 'darwin')).toBe(false)
    expect(codeClientLaunchAvailable(true, 'linux')).toBe(false)
    expect(codeClientLaunchAvailable(true, 'win32')).toBe(false)
  })
})
