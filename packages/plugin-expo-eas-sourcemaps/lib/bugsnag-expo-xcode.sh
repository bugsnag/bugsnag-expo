#/bin/bash

set -o errexit

INFO_PLIST=$BUILT_PRODUCTS_DIR/$INFOPLIST_PATH
# Prefer the Xcode build settings (set from the app config during prebuild); in projects with app
# extensions the built Info.plist may not contain the correct values. Fall back to the built Info.plist.
APP_VERSION="$MARKETING_VERSION"
if [ -z "$APP_VERSION" ]; then
  APP_VERSION=$(/usr/libexec/PlistBuddy -c "print :CFBundleShortVersionString" "$INFO_PLIST")
fi
BUNDLE_VERSION="$CURRENT_PROJECT_VERSION"
if [ -z "$BUNDLE_VERSION" ]; then
  BUNDLE_VERSION=$(/usr/libexec/PlistBuddy -c "print :CFBundleVersion" "$INFO_PLIST")
fi
API_KEY="$BUGSNAG_API_KEY"

# in RN 0.64+ the JS bundle is in this location
BUNDLE_FILE="$CONFIGURATION_BUILD_DIR/main.jsbundle"
if [ ! -f "$BUNDLE_FILE" ]; then
  # in RN <0.64 it's in this location
  BUNDLE_FILE="$CONFIGURATION_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/main.jsbundle"
fi
if [ ! -f "$BUNDLE_FILE" ]; then
  echo "Skipping source map upload because app bundle could not be found."
  exit 0
fi

if [ -z "$API_KEY" ]; then
  API_KEY=$(/usr/libexec/PlistBuddy -c "print :bugsnag:apiKey" "$INFO_PLIST" || echo)
fi
if [ -z "$API_KEY" ]; then
  echo "No Bugsnag API key detected - add your key to your Info.plist or BUGSNAG_API_KEY environment variable"
  echo "If the key is set in your app config (extra.bugsnag.apiKey) from an EAS secret, make sure the secret is available to the build so it is written to Info.plist, or set BUGSNAG_API_KEY for the build."
  exit 1
fi

if [ -z "$SOURCE_MAP" ]; then
  echo "Warning: SOURCE_MAP was not specified, falling back to $BUNDLE_FILE.map"
  SOURCE_MAP="$BUNDLE_FILE.map"
fi
if [ ! -f "$SOURCE_MAP" ]; then
  # The source map can be written to different places depending on the build configuration
  for CANDIDATE in "$DERIVED_FILE_DIR/main.jsbundle.map" "$BUNDLE_FILE.map" "$CONFIGURATION_BUILD_DIR/main.jsbundle.map"; do
    if [ -f "$CANDIDATE" ]; then
      echo "SOURCE_MAP $SOURCE_MAP could not be found, using $CANDIDATE"
      SOURCE_MAP="$CANDIDATE"
      break
    fi
  done
fi
if [ ! -f "$SOURCE_MAP" ]; then
  echo "Warning: skipping source map upload because SOURCE_MAP $SOURCE_MAP could not be found."
  echo "Ensure the --sourcemap-output option is passed to the react-native bundle command."
  exit 0
fi

# This script gets executed in the <project_root>/ios directory
PROJECT_ROOT=${PWD%\/ios}

ARGS=(
    "--api-key" "$API_KEY"
    "--version-name" "$APP_VERSION"
    "--bundle-version" "$BUNDLE_VERSION"
    "--bundle" "$BUNDLE_FILE"
    "--source-map" "$SOURCE_MAP"
    "--project-root" "$PROJECT_ROOT"
    )

case "$CONFIGURATION" in
  *Debug*)
    ARGS+=("--dev")
    ;;
esac

if [ ! -z "$ENDPOINT" ]; then
  ARGS+=("--endpoint")
  ARGS+=("$ENDPOINT")
fi

../node_modules/.bin/bugsnag-cli upload react-native-ios "${ARGS[@]}"
