const Client = require('@bugsnag/core/client')

describe('plugin: expo device', () => {
  beforeEach(() => {
    jest.resetModules()
  })

  it('should extract the expected properties from expo/react native (android)', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.0.0'
    const EXPO_VERSION = '2.10.6'
    const ANDROID_API_LEVEL = 28
    const ANDROID_VERSION = '8.0.0'

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { android: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'standalone'
      }
    }))
    jest.doMock('expo-device', () => ({
      manufacturer: 'Google',
      modelName: 'Pixel 4',
      isDevice: true,
      osVersion: ANDROID_VERSION
    }))
    jest.doMock('react-native', () => ({
      Dimensions: {
        addEventListener: function () {},
        get: function () {
          return { width: 1024, height: 768 }
        }
      },
      Platform: { OS: 'android', Version: ANDROID_API_LEVEL }
    }))
    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))
    jest.doMock('expo-secure-store', () => ({
      getItem: () => 'c0123456789abcdef0123456789',
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    const c = new Client({ apiKey: 'api_key', plugins: [plugin] })
    const before = (new Date()).toISOString()
    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r).toBeTruthy()
        expect(r.events[0].device).toBeTruthy()
        const now = (new Date()).toISOString()
        expect(now >= r.events[0].device.time).toBe(true)
        expect(before <= r.events[0].device.time).toBe(true)
        expect(r.events[0].device.manufacturer).toBe('Google')
        expect(r.events[0].device.model).toBe('Pixel 4')
        expect(r.events[0].device.modelNumber).toBe(undefined)
        expect(r.events[0].device.osName).toBe('android')
        expect(r.events[0].app.type).toEqual('android')
        expect(r.events[0].device.osVersion).toBe(ANDROID_VERSION)
        expect(r.events[0].device.runtimeVersions).toEqual({
          reactNative: REACT_NATIVE_VERSION,
          expoSdk: SDK_VERSION,
          expoApp: EXPO_VERSION,
          androidApiLevel: String(ANDROID_API_LEVEL)
        })
        expect(r.events[0].metaData.device.isDevice).toBe(true)
        expect(r.events[0].metaData.device.appOwnership).toBe('standalone')
        expect(r.events[0].device.id).toBe('c0123456789abcdef0123456789')
        expect(r.events[0].user.id).toBe('c0123456789abcdef0123456789')
        done()
      },
      sendSession: () => {}
    }))
    c.notify(new Error('device testing'))
  })

  it('should extract the expected properties from expo/react native (apple)', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.3.0'
    const EXPO_VERSION = '2.10.4'
    const IOS_MODEL = 'iPhone 7 Plus'
    const IOS_PLATFORM = 'iPhone1,1'
    const IOS_VERSION = '11.2'

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { ios: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'expo'
      }
    }))
    jest.doMock('expo-device', () => ({
      manufacturer: 'Apple',
      isDevice: false,
      modelName: IOS_MODEL,
      modelId: IOS_PLATFORM,
      osVersion: IOS_VERSION
    }))
    jest.doMock('react-native', () => ({
      Dimensions: {
        addEventListener: function () {},
        get: function () {
          return { width: 1024, height: 768 }
        }
      },
      Platform: { OS: 'ios' }
    }))
    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))
    jest.doMock('expo-secure-store', () => ({
      getItem: () => 'c0123456789abcdef0123456789',
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    const c = new Client({ apiKey: 'api_key', plugins: [plugin] })
    const before = (new Date()).toISOString()
    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r).toBeTruthy()
        expect(r.events[0].device).toBeTruthy()
        const now = (new Date()).toISOString()
        expect(now >= r.events[0].device.time).toBe(true)
        expect(before <= r.events[0].device.time).toBe(true)
        expect(r.events[0].device.manufacturer).toBe('Apple')
        expect(r.events[0].device.model).toBe(IOS_MODEL)
        expect(r.events[0].device.modelNumber).toBe(IOS_PLATFORM)
        expect(r.events[0].device.osName).toBe('ios')
        expect(r.events[0].app.type).toEqual('ios')
        expect(r.events[0].device.osVersion).toBe(IOS_VERSION)
        expect(r.events[0].device.runtimeVersions).toEqual({
          reactNative: REACT_NATIVE_VERSION,
          expoSdk: SDK_VERSION,
          expoApp: EXPO_VERSION
        })
        expect(r.events[0].metaData.device.isDevice).toBe(false)
        expect(r.events[0].metaData.device.appOwnership).toBe('expo')
        done()
      },
      sendSession: () => {}

    }))
    c.notify(new Error('device testing'))
  })

  it('does not overwrite app.type when one is already set', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.3.0'
    const EXPO_VERSION = '2.10.4'

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { ios: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'expo'
      }
    }))
    jest.doMock('expo-device', () => ({
      manufacturer: 'Apple',
      isDevice: true
    }))
    jest.doMock('react-native', () => ({
      Dimensions: {
        addEventListener: function () {},
        get: function () {
          return { width: 1024, height: 768 }
        }
      },
      Platform: { OS: 'ios' }
    }))
    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))
    jest.doMock('expo-secure-store', () => ({
      getItem: () => 'c0123456789abcdef0123456789',
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    const c = new Client({ apiKey: 'api_key', plugins: [plugin], appType: 'custom app type' })
    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r).toBeTruthy()
        expect(r.events[0].device).toBeTruthy()
        expect(r.events[0].device.osName).toBe('ios')
        expect(r.events[0].app.type).toEqual('custom app type')
        done()
      },
      sendSession: () => {}

    }))
    c.notify(new Error('device testing'))
  })

  it('does not overwrite user.id when one is already set', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.3.0'
    const EXPO_VERSION = '2.10.4'

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { ios: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'expo'
      }
    }))
    jest.doMock('expo-device', () => ({
      manufacturer: 'Apple',
      isDevice: true
    }))
    jest.doMock('react-native', () => ({
      Dimensions: {
        addEventListener: function () {},
        get: function () {
          return { width: 1024, height: 768 }
        }
      },
      Platform: { OS: 'ios' }
    }))
    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))
    jest.doMock('expo-secure-store', () => ({
      getItem: () => 'c0123456789abcdef0123456789',
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    const c = new Client({ apiKey: 'api_key', plugins: [plugin] })
    c.setUser('345')
    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r).toBeTruthy()
        expect(r.events[0].device).toBeTruthy()
        expect(r.events[0].device.osName).toBe('ios')
        expect(r.events[0].user.id).toBe('345')
        done()
      },
      sendSession: () => {}

    }))
    c.notify(new Error('device testing'))
  })

  it('updates orientation when the screen dimensions change', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.3.0'
    const EXPO_VERSION = '2.10.4'

    class Dimensions {
      constructor (w = 768, h = 1024) {
        this._listeners = { change: [] }
        this._set(w, h)
      }

      addEventListener (event, cb) {
        this._listeners[event].push(cb)
      }

      get (type) {
        expect(type).toBe('screen')
        return { width: this._width, height: this._height }
      }

      _set (w, h) {
        this._width = w
        this._height = h
        this._listeners.change.forEach(handler => handler({
          screen: this.get('screen'),
          window: {}
        }))
      }
    }

    const d = new Dimensions()

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { ios: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'guest'
      }
    }))
    jest.doMock('expo-device', () => ({ isDevice: true }))

    jest.doMock('react-native', () => ({
      Dimensions: d,
      Platform: { OS: 'ios' }
    }))

    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))
    jest.doMock('expo-secure-store', () => ({
      getItem: () => 'c0123456789abcdef0123456789',
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    const c = new Client({ apiKey: 'api_key', plugins: [plugin] })
    const events = []
    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        events.push(r)
        if (events.length === 4) {
          expect(events[0].events[0].device.orientation).toBe('portrait')
          expect(events[1].events[0].device.orientation).toBe('landscape')
          expect(events[2].events[0].device.orientation).toBe('landscape')
          expect(events[3].events[0].device.orientation).toBe(undefined)
          done()
        }
      },
      sendSession: () => {}
    }))
    expect(d._listeners.change.length).toBe(1)
    c.notify(new Error('device testing'))
    d._set(1024, 768)
    c.notify(new Error('device testing'))
    d._set(1024, 100)
    c.notify(new Error('device testing'))
    d._set(100, 100)
    c.notify(new Error('device testing'))
  })

  it('uses the stored device id if it exists', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.3.0'
    const EXPO_VERSION = '2.10.4'

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { ios: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'expo'
      }
    }))
    jest.doMock('expo-device', () => ({
      manufacturer: 'Apple',
      isDevice: true
    }))
    jest.doMock('react-native', () => ({
      Dimensions: {
        addEventListener: function () {},
        get: function () {
          return { width: 1024, height: 768 }
        }
      },
      Platform: { OS: 'ios' }
    }))
    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))

    const getItem = jest.fn(() => 'c0123456789abcdef0123456789')
    const setItem = jest.fn()
    jest.doMock('expo-secure-store', () => ({
      getItem,
      setItem,
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    const c = new Client({ apiKey: 'api_key', plugins: [plugin] })

    expect(getItem).toHaveBeenCalledTimes(1)
    expect(getItem).toHaveBeenCalledWith('bugsnag-anonymous-id', { keychainAccessible: 4, requireAuthentication: false })

    expect(setItem).not.toHaveBeenCalled()

    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r).toBeTruthy()
        expect(r.events[0].device).toBeTruthy()
        expect(r.events[0].device.id).toEqual('c0123456789abcdef0123456789')
        done()
      },
      sendSession: () => {}

    }))
    c.notify(new Error('device testing'))
  })

  it('generates a new device id if none exists in storage', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.3.0'
    const EXPO_VERSION = '2.10.4'

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { ios: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'expo'
      }
    }))
    jest.doMock('expo-device', () => ({
      manufacturer: 'Apple',
      isDevice: true
    }))
    jest.doMock('react-native', () => ({
      Dimensions: {
        addEventListener: function () {},
        get: function () {
          return { width: 1024, height: 768 }
        }
      },
      Platform: { OS: 'ios' }
    }))
    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))

    const getItem = jest.fn(() => null)
    const setItem = jest.fn()
    jest.doMock('expo-secure-store', () => ({
      getItem,
      setItem,
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    const c = new Client({ apiKey: 'api_key', plugins: [plugin] })

    expect(getItem).toHaveBeenCalledTimes(1)
    expect(getItem).toHaveBeenCalledWith('bugsnag-anonymous-id', { keychainAccessible: 4, requireAuthentication: false })

    expect(setItem).toHaveBeenCalledTimes(1)
    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', expect.any(String), { keychainAccessible: 4, requireAuthentication: false })
    expect(getItem.mock.calls[0][1]).not.toHaveProperty('keychainService')
    expect(setItem.mock.calls[0][2]).not.toHaveProperty('keychainService')

    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r).toBeTruthy()
        expect(r.events[0].device).toBeTruthy()
        expect(r.events[0].device.id).toEqual(setItem.mock.calls[0][1])
        done()
      },
      sendSession: () => {}

    }))
    c.notify(new Error('device testing'))
  })

  it('generates a new device id if the stored id is invalid', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.3.0'
    const EXPO_VERSION = '2.10.4'

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { ios: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'expo'
      }
    }))
    jest.doMock('expo-device', () => ({
      manufacturer: 'Apple',
      isDevice: true
    }))
    jest.doMock('react-native', () => ({
      Dimensions: {
        addEventListener: function () {},
        get: function () {
          return { width: 1024, height: 768 }
        }
      },
      Platform: { OS: 'ios' }
    }))
    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))

    const getItem = jest.fn(() => 'not a valid device id')
    const setItem = jest.fn()
    jest.doMock('expo-secure-store', () => ({
      getItem,
      setItem,
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    const c = new Client({ apiKey: 'api_key', plugins: [plugin] })

    expect(getItem).toHaveBeenCalledTimes(1)
    expect(getItem).toHaveBeenCalledWith('bugsnag-anonymous-id', { keychainAccessible: 4, requireAuthentication: false })

    expect(setItem).toHaveBeenCalledTimes(1)
    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', expect.any(String), { keychainAccessible: 4, requireAuthentication: false })

    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r).toBeTruthy()
        expect(r.events[0].device).toBeTruthy()
        expect(r.events[0].device.id).toEqual(setItem.mock.calls[0][1])
        done()
      },
      sendSession: () => {}

    }))
    c.notify(new Error('device testing'))
  })

  it('generates a new device id if reading from storage throws', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.3.0'
    const EXPO_VERSION = '2.10.4'

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { ios: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'expo'
      }
    }))
    jest.doMock('expo-device', () => ({
      manufacturer: 'Apple',
      isDevice: true
    }))
    jest.doMock('react-native', () => ({
      Dimensions: {
        addEventListener: function () {},
        get: function () {
          return { width: 1024, height: 768 }
        }
      },
      Platform: { OS: 'ios' }
    }))
    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))

    const getItem = jest.fn(() => {
      throw new Error('keystore unavailable')
    })
    const setItem = jest.fn()
    jest.doMock('expo-secure-store', () => ({
      getItem,
      setItem,
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    let c
    expect(() => {
      c = new Client({ apiKey: 'api_key', plugins: [plugin] })
    }).not.toThrow()

    expect(getItem).toHaveBeenCalledTimes(1)
    expect(getItem).toHaveBeenCalledWith('bugsnag-anonymous-id', { keychainAccessible: 4, requireAuthentication: false })

    expect(setItem).toHaveBeenCalledTimes(1)
    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', expect.any(String), { keychainAccessible: 4, requireAuthentication: false })

    const generatedDeviceId = setItem.mock.calls[0][1]

    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r).toBeTruthy()
        expect(r.events[0].device).toBeTruthy()
        expect(r.events[0].device.id).toEqual(generatedDeviceId)
        expect(r.events[0].user.id).toEqual(generatedDeviceId)
        done()
      },
      sendSession: () => {}

    }))
    c.notify(new Error('device testing'))
  })

  it('uses a generated device id for the current run if writing to storage throws', done => {
    const REACT_NATIVE_VERSION = '0.57.1'
    const SDK_VERSION = '32.3.0'
    const EXPO_VERSION = '2.10.4'

    jest.doMock('expo-constants', () => ({
      default: {
        platform: { ios: {} },
        expoConfig: { sdkVersion: SDK_VERSION },
        expoVersion: EXPO_VERSION,
        appOwnership: 'expo'
      }
    }))
    jest.doMock('expo-device', () => ({
      manufacturer: 'Apple',
      isDevice: true
    }))
    jest.doMock('react-native', () => ({
      Dimensions: {
        addEventListener: function () {},
        get: function () {
          return { width: 1024, height: 768 }
        }
      },
      Platform: { OS: 'ios' }
    }))
    jest.doMock('react-native/package.json', () => ({ version: REACT_NATIVE_VERSION }))

    const getItem = jest.fn(() => null)
    const setItem = jest.fn(() => {
      throw new Error('keystore unavailable')
    })
    jest.doMock('expo-secure-store', () => ({
      getItem,
      setItem,
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4
    }))

    const plugin = require('..')

    let c
    expect(() => {
      c = new Client({ apiKey: 'api_key', plugins: [plugin] })
    }).not.toThrow()

    expect(getItem).toHaveBeenCalledTimes(1)
    expect(getItem).toHaveBeenCalledWith('bugsnag-anonymous-id', { keychainAccessible: 4, requireAuthentication: false })

    expect(setItem).toHaveBeenCalledTimes(1)
    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', expect.any(String), { keychainAccessible: 4, requireAuthentication: false })

    const generatedDeviceId = setItem.mock.calls[0][1]

    c._setDelivery(client => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r).toBeTruthy()
        expect(r.events[0].device).toBeTruthy()
        expect(r.events[0].device.id).toEqual(generatedDeviceId)
        expect(r.events[0].user.id).toEqual(generatedDeviceId)
        done()
      },
      sendSession: () => {}

    }))
    c.notify(new Error('device testing'))
  })
})

describe('plugin: expo device (android anonymous id storage)', () => {
  const STORED_ID = 'c0123456789abcdef0123456789'
  const LEGACY_ID = 'cfedcba9876543210fedcba9876'
  const legacyOptions = { keychainAccessible: 4, requireAuthentication: false }
  const ownOptions = { keychainAccessible: 4, requireAuthentication: false, keychainService: 'bugsnag' }

  beforeEach(() => {
    jest.resetModules()
  })

  // getItem returns the value stored for the given keychainService (or throws if it is an Error)
  const setup = ({ own = null, legacy = null, setItem = jest.fn(), deleteItemAsync = jest.fn(() => Promise.resolve()) } = {}) => {
    jest.doMock('expo-constants', () => ({ default: { expoConfig: {}, appOwnership: 'standalone' } }))
    jest.doMock('expo-device', () => ({ manufacturer: 'Google', isDevice: true }))
    jest.doMock('react-native', () => ({
      Dimensions: { addEventListener: function () {}, get: () => ({ width: 768, height: 1024 }) },
      Platform: { OS: 'android', Version: 31 }
    }))
    jest.doMock('react-native/package.json', () => ({ version: '0.80.0' }))
    const getItem = jest.fn((key, options) => {
      const value = options.keychainService === 'bugsnag' ? own : legacy
      if (value instanceof Error) throw value
      return value
    })
    jest.doMock('expo-secure-store', () => ({ getItem, setItem, deleteItemAsync, AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4 }))

    const plugin = require('..')
    const logger = { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() }
    const client = new Client({ apiKey: 'api_key', logger, plugins: [plugin] })
    return { client, getItem, setItem, deleteItemAsync }
  }

  const expectDeviceId = (client, expected, done) => {
    client._setDelivery(() => ({
      sendEvent: (payload) => {
        const r = JSON.parse(JSON.stringify(payload))
        expect(r.events[0].device.id).toBe(expected)
        expect(r.events[0].user.id).toBe(expected)
        done()
      },
      sendSession: () => {}
    }))
    client.notify(new Error('device testing'))
  }

  it('reads the id from its own keychain service and does not touch the default one', done => {
    const { client, getItem, setItem, deleteItemAsync } = setup({ own: STORED_ID, legacy: LEGACY_ID })

    expect(getItem).toHaveBeenCalledTimes(1)
    expect(getItem).toHaveBeenCalledWith('bugsnag-anonymous-id', ownOptions)
    expect(setItem).not.toHaveBeenCalled()
    expect(deleteItemAsync).not.toHaveBeenCalled()
    expectDeviceId(client, STORED_ID, done)
  })

  it('moves an id stored under the default keychain service to its own service', done => {
    const { client, getItem, setItem, deleteItemAsync } = setup({ own: null, legacy: LEGACY_ID })

    expect(getItem).toHaveBeenNthCalledWith(1, 'bugsnag-anonymous-id', ownOptions)
    expect(getItem).toHaveBeenNthCalledWith(2, 'bugsnag-anonymous-id', legacyOptions)
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', LEGACY_ID, ownOptions)
    expect(deleteItemAsync).toHaveBeenCalledTimes(1)
    expect(deleteItemAsync).toHaveBeenCalledWith('bugsnag-anonymous-id', legacyOptions)
    expectDeviceId(client, LEGACY_ID, done)
  })

  it('never writes under the default keychain service when it generates a new id', done => {
    const { client, getItem, setItem, deleteItemAsync } = setup({ own: null, legacy: null })

    expect(getItem).toHaveBeenCalledTimes(2)
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', expect.any(String), ownOptions)
    expect(setItem.mock.calls[0][1]).not.toBe(LEGACY_ID)
    expect(deleteItemAsync).not.toHaveBeenCalled()
    expectDeviceId(client, setItem.mock.calls[0][1], done)
  })

  it('generates a new id if the id under the default keychain service is invalid', done => {
    const { client, setItem, deleteItemAsync } = setup({ own: 'not a valid id', legacy: 'also not valid' })

    expect(setItem).toHaveBeenCalledTimes(1)
    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', expect.any(String), ownOptions)
    expect(deleteItemAsync).not.toHaveBeenCalled()
    expectDeviceId(client, setItem.mock.calls[0][1], done)
  })

  it('moves the id from the default keychain service if the id under its own service is invalid', done => {
    const { client, setItem, deleteItemAsync } = setup({ own: 'not a valid id', legacy: LEGACY_ID })

    expect(setItem).toHaveBeenCalledTimes(1)
    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', LEGACY_ID, ownOptions)
    expect(deleteItemAsync).toHaveBeenCalledWith('bugsnag-anonymous-id', legacyOptions)
    expectDeviceId(client, LEGACY_ID, done)
  })

  it('generates a new id if both reads throw', done => {
    const { client, setItem } = setup({ own: new Error('keystore'), legacy: new Error('keystore') })

    const readWarnings = client._logger.warn.mock.calls.filter(([msg]) => msg === 'Bugsnag: failed to read anonymous device ID from SecureStore')
    expect(readWarnings).toHaveLength(2)
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', expect.any(String), ownOptions)
    expectDeviceId(client, setItem.mock.calls[0][1], done)
  })

  it('keeps the old entry and uses the moved id for this run if writing it fails', done => {
    const setItem = jest.fn(() => { throw new Error('keystore') })
    const { client, deleteItemAsync } = setup({ own: null, legacy: LEGACY_ID, setItem })

    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', LEGACY_ID, ownOptions)
    expect(deleteItemAsync).not.toHaveBeenCalled()
    expectDeviceId(client, LEGACY_ID, done)
  })

  it('still uses the moved id if deleting the old entry fails', done => {
    const deleteItemAsync = jest.fn(() => Promise.reject(new Error('delete failed')))
    const { client, setItem } = setup({ own: null, legacy: LEGACY_ID, deleteItemAsync })

    expect(setItem).toHaveBeenCalledWith('bugsnag-anonymous-id', LEGACY_ID, ownOptions)
    expect(deleteItemAsync).toHaveBeenCalledTimes(1)
    expectDeviceId(client, LEGACY_ID, done)
  })
})
