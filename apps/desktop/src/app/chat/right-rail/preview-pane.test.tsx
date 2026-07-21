import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { $connection } from '@/store/session'

import { PreviewPane } from './preview-pane'

describe('PreviewPane console state', () => {
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      window.setTimeout(() => callback(Date.now()), 0)
    )
    vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id))
  })

  afterEach(() => {
    cleanup()
    $connection.set(null)
    vi.unstubAllGlobals()
  })

  it('does not watch backend-only remote filesystem previews locally', async () => {
    const watchPreviewFile = vi.fn(async () => ({ id: 'watch-1', path: '/remote/file.txt' }))
    const onPreviewFileChanged = vi.fn(() => vi.fn())
    $connection.set({ mode: 'remote' } as never)
    vi.stubGlobal('window', {
      ...window,
      hermesDesktop: {
        onPreviewFileChanged,
        watchPreviewFile
      }
    })

    await act(async () => {
      render(
        <PreviewPane
          setTitlebarToolGroup={vi.fn()}
          target={{
            kind: 'file',
            label: 'file.txt',
            path: '/remote/file.txt',
            previewKind: 'text',
            source: '/remote/file.txt',
            url: 'file:///remote/file.txt'
          }}
        />
      )
    })

    expect(watchPreviewFile).not.toHaveBeenCalled()
    expect(onPreviewFileChanged).not.toHaveBeenCalled()
  })

  it('does not rebuild the pane titlebar group for streamed console logs', async () => {
    const setTitlebarToolGroup = vi.fn()

    let rendered!: ReturnType<typeof render>
    await act(async () => {
      rendered = render(
        <PreviewPane
          setTitlebarToolGroup={setTitlebarToolGroup}
          target={{
            kind: 'url',
            label: 'Preview',
            source: 'http://localhost:5174',
            url: 'http://localhost:5174'
          }}
        />
      )
    })

    const initialCalls = setTitlebarToolGroup.mock.calls.length
    const webview = rendered.container.querySelector('webview')

    expect(webview).toBeInstanceOf(HTMLElement)

    act(() => {
      webview?.dispatchEvent(
        Object.assign(new Event('console-message'), {
          level: 0,
          message: 'streamed log line',
          sourceId: 'http://localhost:5174/src/main.tsx'
        })
      )
    })

    expect(setTitlebarToolGroup).toHaveBeenCalledTimes(initialCalls)
  })

  it('offers review-before-send actions for a safe Second Brain file', async () => {
    const openCodeClient = vi.fn().mockResolvedValue(undefined)
    const setTitlebarToolGroup = vi.fn()

    const api = vi.fn(async ({ path }: { path: string }) => {
      if (path.startsWith('/api/fs/read-text')) {
        return {
          binary: false,
          byteSize: 10,
          language: 'markdown',
          mimeType: 'text/markdown',
          path: '/home/jason/second-brain/Chats/Hermes/example.md',
          text: '# Example'
        }
      }

      if (path.startsWith('/api/fs/git-root')) {
        return { root: null }
      }

      throw new Error(`Unexpected API path: ${path}`)
    })

    $connection.set({ mode: 'remote' } as never)
    Object.defineProperty(window, 'hermesDesktop', {
      configurable: true,
      value: { api, getCapabilities: vi.fn().mockResolvedValue({ openCodeClient: true }), openCodeClient }
    })

    await act(async () => {
      render(
        <PreviewPane
          setTitlebarToolGroup={setTitlebarToolGroup}
          target={{
            kind: 'file',
            label: 'example.md',
            path: '/home/jason/second-brain/Chats/Hermes/example.md',
            previewKind: 'text',
            source: '/home/jason/second-brain/Chats/Hermes/example.md',
            url: 'file:///home/jason/second-brain/Chats/Hermes/example.md'
          }}
        />
      )
    })

    const codexButton = await screen.findByRole('button', { name: 'Open in Codex' })
    expect(screen.getByRole('button', { name: 'Open in Claude Code' })).toBeTruthy()

    await act(async () => codexButton.click())

    expect(openCodeClient).toHaveBeenCalledWith({
      client: 'codex',
      remotePath: '/home/jason/second-brain/Chats/Hermes/example.md'
    })
  })

  it('does not advertise code-client actions for Private previews', async () => {
    const setTitlebarToolGroup = vi.fn()

    const api = vi.fn(async ({ path }: { path: string }) => {
      if (path.startsWith('/api/fs/read-text')) {
        return {
          binary: false,
          byteSize: 10,
          language: 'markdown',
          mimeType: 'text/markdown',
          path: '/home/jason/second-brain/Private/Journal.md',
          text: '# Private'
        }
      }

      if (path.startsWith('/api/fs/git-root')) {
        return { root: null }
      }

      throw new Error(`Unexpected API path: ${path}`)
    })

    $connection.set({ mode: 'remote' } as never)
    Object.defineProperty(window, 'hermesDesktop', {
      configurable: true,
      value: {
        api,
        getCapabilities: vi.fn().mockResolvedValue({ openCodeClient: true }),
        openCodeClient: vi.fn()
      }
    })

    await act(async () => {
      render(
        <PreviewPane
          setTitlebarToolGroup={setTitlebarToolGroup}
          target={{
            kind: 'file',
            label: 'Journal.md',
            path: '/home/jason/second-brain/Private/Journal.md',
            previewKind: 'text',
            source: '/home/jason/second-brain/Private/Journal.md',
            url: 'file:///home/jason/second-brain/Private/Journal.md'
          }}
        />
      )
    })

    await screen.findByRole('heading', { name: 'Private' })
    expect(screen.queryByRole('button', { name: 'Open in Codex' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Open in Claude Code' })).toBeNull()
  })

  it('does not advertise code-client actions when the trusted build capability is disabled', async () => {
    const api = vi.fn(async ({ path }: { path: string }) => {
      if (path.startsWith('/api/fs/read-text')) {
        return {
          binary: false,
          byteSize: 10,
          language: 'markdown',
          mimeType: 'text/markdown',
          path: '/home/jason/second-brain/Chats/Hermes/example.md',
          text: '# Example'
        }
      }

      if (path.startsWith('/api/fs/git-root')) {
        return { root: null }
      }

      throw new Error(`Unexpected API path: ${path}`)
    })

    $connection.set({ mode: 'remote' } as never)
    Object.defineProperty(window, 'hermesDesktop', {
      configurable: true,
      value: {
        api,
        getCapabilities: vi.fn().mockResolvedValue({ openCodeClient: false }),
        openCodeClient: vi.fn()
      }
    })

    await act(async () => {
      render(
        <PreviewPane
          setTitlebarToolGroup={vi.fn()}
          target={{
            kind: 'file',
            label: 'example.md',
            path: '/home/jason/second-brain/Chats/Hermes/example.md',
            previewKind: 'text',
            source: '/home/jason/second-brain/Chats/Hermes/example.md',
            url: 'file:///home/jason/second-brain/Chats/Hermes/example.md'
          }}
        />
      )
    })

    await screen.findByRole('heading', { name: 'Example' })
    expect(screen.queryByRole('button', { name: 'Open in Codex' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Open in Claude Code' })).toBeNull()
  })
})
