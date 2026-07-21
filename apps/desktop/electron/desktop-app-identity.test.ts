import { describe, expect, it } from 'vitest'

import { resolveDesktopAppIdentity } from './desktop-app-identity'

describe('resolveDesktopAppIdentity', () => {
  it('isolates packaged Hermes Dev before user-data paths are read', () => {
    expect(
      resolveDesktopAppIdentity({
        appDataPath: '/Users/jasonbillington/Library/Application Support',
        isPackaged: true,
        packagedName: 'Hermes Dev'
      })
    ).toEqual({
      appName: 'Hermes Dev',
      appUserModelId: 'com.jasonbillington.hermes-dev',
      isDevBuild: true,
      userDataPath: '/Users/jasonbillington/Library/Application Support/Hermes Dev'
    })
  })

  it('preserves the official Hermes identity and default user-data path', () => {
    expect(
      resolveDesktopAppIdentity({
        appDataPath: '/Users/test/Library/Application Support',
        isPackaged: true,
        packagedName: 'Hermes'
      })
    ).toEqual({
      appName: 'Hermes',
      appUserModelId: 'com.nousresearch.hermes',
      isDevBuild: false,
      userDataPath: null
    })
  })

  it('does not grant Dev privileges to packaged official Hermes through a name override', () => {
    expect(
      resolveDesktopAppIdentity({
        appDataPath: '/Users/test/Library/Application Support',
        isPackaged: true,
        overrideName: 'Hermes Dev',
        packagedName: 'Hermes',
        userDataOverride: '/Users/test/Library/Application Support/Hermes Dev'
      })
    ).toEqual({
      appName: 'Hermes',
      appUserModelId: 'com.nousresearch.hermes',
      isDevBuild: false,
      userDataPath: null
    })
  })

  it('does not remove Dev isolation from packaged Hermes Dev through a name override', () => {
    expect(
      resolveDesktopAppIdentity({
        appDataPath: '/Users/test/Library/Application Support',
        isPackaged: true,
        overrideName: 'Hermes',
        packagedName: 'Hermes Dev',
        userDataOverride: '/Users/test/Library/Application Support/Hermes'
      })
    ).toEqual({
      appName: 'Hermes Dev',
      appUserModelId: 'com.jasonbillington.hermes-dev',
      isDevBuild: true,
      userDataPath: '/Users/test/Library/Application Support/Hermes Dev'
    })
  })

  it('allows an unpackaged development process to opt into the Dev identity', () => {
    expect(
      resolveDesktopAppIdentity({
        appDataPath: '/Users/test/Library/Application Support',
        isPackaged: false,
        overrideName: 'Hermes Dev',
        packagedName: 'Electron'
      })
    ).toMatchObject({
      appName: 'Hermes Dev',
      appUserModelId: 'com.jasonbillington.hermes-dev',
      isDevBuild: true
    })
  })

  it('honors an explicit test user-data override', () => {
    expect(
      resolveDesktopAppIdentity({
        appDataPath: '/Users/test/Library/Application Support',
        isPackaged: false,
        overrideName: 'Hermes Dev',
        packagedName: 'Hermes Dev',
        userDataOverride: '/tmp/hermes-test'
      })
    ).toMatchObject({ isDevBuild: true, userDataPath: '/tmp/hermes-test' })
  })
})
