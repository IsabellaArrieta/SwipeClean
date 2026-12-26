/** @type {import('expo/metro-config').MetroConfig} */
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Fix expo-sqlite WASM for web export
config.resolver.unstable_enablePackageExports = false;
config.resolver.assetExts.push('wasm');

module.exports = config;