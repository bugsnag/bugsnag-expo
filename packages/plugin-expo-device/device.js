const Device = require('expo-device')
const Constants = require('expo-constants').default
const { Dimensions, Platform } = require('react-native')
const rnVersion = require('react-native/package.json').version
const cuid = require('@bugsnag/cuid')
const SecureStore = require('expo-secure-store')

const DEVICE_ID_KEY = 'bugsnag-anonymous-id'
const ANDROID_KEYCHAIN_SERVICE = 'bugsnag'

const isValidDeviceId = id => !!id && cuid.isCuid(id)

const readDeviceId = (client, options) => {
  try {
    return SecureStore.getItem(DEVICE_ID_KEY, options)
  } catch (e) {
    client._logger.warn('Bugsnag: failed to read anonymous device ID from SecureStore', e)
    return null
  }
}

module.exports = {
  load: client => {
    let orientation
    const updateOrientation = () => {
      const { height, width } = Dimensions.get('screen')
      if (height > width) {
        orientation = 'portrait'
      } else if (height < width) {
        orientation = 'landscape'
      } else {
        orientation = undefined
      }
    }
    Dimensions.addEventListener('change', updateOrientation)

    // get the initial orientation
    updateOrientation()

    let deviceId
    if (Platform.OS === 'android' || Platform.OS === 'ios') {
      const legacyStoreOptions = {
        requireAuthentication: false,
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY
      }

      // On Android each keychainService has its own Keystore key. With the default service the
      // ID would share the app's key, and a write after a failed Keystore lookup replaces that
      // key, so the app could no longer decrypt its own items. Use a key of our own instead.
      const storeOptions = Platform.OS === 'android'
        ? { ...legacyStoreOptions, keychainService: ANDROID_KEYCHAIN_SERVICE }
        : legacyStoreOptions

      deviceId = readDeviceId(client, storeOptions)

      // Move an ID stored by an earlier version under the default service. A read never
      // creates a Keystore key, so this cannot affect the app's own items.
      let migrated = false
      if (!isValidDeviceId(deviceId) && Platform.OS === 'android') {
        deviceId = readDeviceId(client, legacyStoreOptions)
        migrated = isValidDeviceId(deviceId)
      }

      if (!isValidDeviceId(deviceId) || migrated) {
        if (!migrated) deviceId = cuid()
        let persisted = false
        try {
          SecureStore.setItem(DEVICE_ID_KEY, deviceId, storeOptions)
          persisted = true
        } catch (e) {
          client._logger.warn('Bugsnag: failed to persist anonymous device ID to SecureStore — a non-persistent ID will be used for this session', e)
        }

        if (migrated && persisted) {
          const logDeleteFailure = e => client._logger.debug('Bugsnag: failed to remove the old anonymous device ID from SecureStore', e)
          try {
            SecureStore.deleteItemAsync(DEVICE_ID_KEY, legacyStoreOptions).catch(logDeleteFailure)
          } catch (e) {
            logDeleteFailure(e)
          }
        }
      }
    }

    const device = {
      id: deviceId,
      manufacturer: Device.manufacturer,
      model: Device.modelName,
      modelNumber: Device.modelId || undefined,
      osName: Platform.OS,
      osVersion: Device.osVersion,
      runtimeVersions: {
        reactNative: rnVersion,
        expoApp: Constants.expoVersion,
        expoSdk: Constants.expoConfig?.sdkVersion,
        androidApiLevel: Platform.OS === 'android' ? String(Platform.Version) : undefined
      },
      totalMemory: Device.totalMemory
    }

    client.addOnSession(session => {
      session.device = { ...session.device, ...device }
      addDefaultAppType(session)
      addDefaultUserId(session)
    })

    client.addOnError(event => {
      event.device = { ...event.device, time: new Date(), orientation, ...device }
      event.addMetadata('device', {
        isDevice: Device.isDevice,
        appOwnership: Constants.appOwnership
      })
      addDefaultAppType(event)
      addDefaultUserId(event)
    }, true)
  }
}

function addDefaultAppType (eventOrSession) {
  // default app.type to device.osName
  if (eventOrSession.device && eventOrSession.device.osName) {
    eventOrSession.app = eventOrSession.app || {}

    if (!eventOrSession.app.type) {
      eventOrSession.app.type = eventOrSession.device.osName
    }
  }
}

function addDefaultUserId (eventOrSession) {
  // device id is also used to populate the user id field, if it's not already set
  const user = eventOrSession.getUser()
  if (!user || !user.id) {
    eventOrSession.setUser(eventOrSession.device.id)
  }
}
