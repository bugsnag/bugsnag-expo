#!/usr/bin/env node

const BugsnagCLI = require('@bugsnag/cli')
const { exit } = require('process')
const { getConfig } = require('@expo/config')

const PROJECT_ROOT = process.cwd()

if (process.env.EAS_BUILD_PLATFORM !== 'android') {
  console.log('Skipping Android source map upload: Android build not detected')
  exit(0)
}

// Development builds are skipped by default. Set BUGSNAG_UPLOAD_DEVELOPMENT_BUILDS=true to upload them.
const isDevelopmentBuild = process.env.EAS_BUILD_PROFILE === 'development'
const uploadDevelopmentBuilds = process.env.BUGSNAG_UPLOAD_DEVELOPMENT_BUILDS === 'true'

if (isDevelopmentBuild && !uploadDevelopmentBuilds) {
  console.log('Skipping Android source map upload: Development build detected (set BUGSNAG_UPLOAD_DEVELOPMENT_BUILDS=true to upload)')
  exit(0)
}

const uploadSourceMaps = async () => {
  let appConfig, apiKey
  try {
    appConfig = getConfig(PROJECT_ROOT)
    apiKey = appConfig?.exp?.extra?.bugsnag?.apiKey
  } catch (error) {
    console.error(`Error: Failed to read app config in ${PROJECT_ROOT}.\n${error}`)
    exit(1)
  }

  if (!apiKey) {
    console.error('Error: No Bugsnag API key detected in app config')
    exit(1)
  }

  // getConfig evaluates app.config.js, so a version set dynamically (e.g. from environment variables)
  // is resolved here and matches the version the build was given
  const options = {
    apiKey: apiKey,
    projectRoot: PROJECT_ROOT
  }

  const appVersion = appConfig?.exp?.version
  if (appVersion) options.versionName = appVersion
  if (isDevelopmentBuild) options.dev = true

  console.log('Uploading Android source map to Bugsnag...')
  await BugsnagCLI.Upload.ReactNative.Android(
    options
    , PROJECT_ROOT
  ).then(() => {
    console.log('Successfully uploaded Android source map to Bugsnag')
  }).catch(error => {
    console.error(`Error uploading source map: ${error}`)
    exit(1)
  })
}

uploadSourceMaps()
