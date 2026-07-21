const base = require('./package.json').build

module.exports = {
  ...base,
  appId: 'com.jasonbillington.hermes-dev',
  productName: 'Hermes Dev',
  executableName: 'Hermes Dev',
  extraMetadata: {
    ...base.extraMetadata,
    productName: 'Hermes Dev'
  },
  protocols: [],
  artifactName: 'Hermes-Dev-${version}-${os}-${arch}.${ext}',
  directories: {
    ...base.directories,
    output: 'release-dev'
  },
  mac: {
    ...base.mac,
    extendInfo: {
      ...base.mac.extendInfo,
      CFBundleDisplayName: 'Hermes Dev',
      CFBundleExecutable: 'Hermes Dev',
      CFBundleName: 'Hermes Dev'
    }
  },
  dmg: {
    ...base.dmg,
    title: 'Install Hermes Dev'
  }
}