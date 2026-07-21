export interface DesktopAppIdentityInput {
  appDataPath: string
  isPackaged: boolean
  packagedName: string
  overrideName?: string
  userDataOverride?: string
}

export interface DesktopAppIdentity {
  appName: string
  appUserModelId: string
  isDevBuild: boolean
  userDataPath: null | string
}

export function resolveDesktopAppIdentity(input: DesktopAppIdentityInput): DesktopAppIdentity {
  const appName = input.isPackaged ? input.packagedName : input.overrideName || 'Hermes'
  const isDevBuild = appName === 'Hermes Dev'
  const defaultDevUserDataPath = `${input.appDataPath.replace(/[\\/]+$/u, '')}/Hermes Dev`

  const userDataPath = input.isPackaged
    ? isDevBuild
      ? defaultDevUserDataPath
      : null
    : input.userDataOverride || (isDevBuild ? defaultDevUserDataPath : null)

  return {
    appName,
    appUserModelId: isDevBuild ? 'com.jasonbillington.hermes-dev' : 'com.nousresearch.hermes',
    isDevBuild,
    userDataPath
  }
}
