import type { PreviewTarget } from '@/store/preview'

export type SupportedCodeClient = 'claude-code' | 'codex'

export interface PreviewCodeClientLaunch {
  client: SupportedCodeClient
  remotePath: string
}

export const SECOND_BRAIN_REMOTE_ROOT = '/home/jason/second-brain'

function hasUnsafePathCharacters(value: string): boolean {
  return [...value].some(character => {
    const codePoint = character.codePointAt(0) ?? 0

    return (
      codePoint <= 0x1f ||
      (codePoint >= 0x7f && codePoint <= 0x9f) ||
      (codePoint >= 0x200b && codePoint <= 0x200f) ||
      (codePoint >= 0x202a && codePoint <= 0x202e) ||
      (codePoint >= 0x2060 && codePoint <= 0x206f)
    )
  })
}

export function isEligibleCodeClientPreview(target: PreviewTarget): boolean {
  try {
    secondBrainRemotePath(target)

    return true
  } catch {
    return false
  }
}

function secondBrainRemotePath(target: PreviewTarget): string {
  if (target.kind !== 'file' || !target.path) {
    throw new Error('Only a Second Brain file preview can be opened in a code client')
  }

  const path = target.path

  if (hasUnsafePathCharacters(path)) {
    throw new Error('The preview path contains unsafe characters')
  }

  if (!path.startsWith(`${SECOND_BRAIN_REMOTE_ROOT}/`)) {
    throw new Error('The preview file is outside the Second Brain root')
  }

  const relative = path.slice(SECOND_BRAIN_REMOTE_ROOT.length + 1)
  const segments = relative.split('/')

  if (segments.some(segment => !segment || segment === '.' || segment === '..')) {
    throw new Error('The preview path is not canonical')
  }

  if (segments[0]?.toLowerCase() === 'private') {
    throw new Error('Private Second Brain files cannot be opened in external code clients')
  }

  return path
}

/** Build the review-before-send request for the Mac mirror of a VPS preview. */
export function codeClientLaunchForPreview(
  client: SupportedCodeClient,
  target: PreviewTarget
): PreviewCodeClientLaunch {
  return {
    client,
    remotePath: secondBrainRemotePath(target)
  }
}
