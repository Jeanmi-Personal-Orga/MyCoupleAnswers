// https://docs.expo.dev/guides/customizing-metro/
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// React Three Fiber charge `three` avec require(), ce qui sert la version CommonJS (three.cjs).
// Celle-ci appelle process.emitWarning(), absent de React Native → plantage au chargement,
// et l'app embarquerait en plus deux copies de three.js. On sert partout la version ES module.
const THREE_ESM = path.resolve(__dirname, 'node_modules/three/build/three.module.js');
const upstreamResolve = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') {
    return { type: 'sourceFile', filePath: THREE_ESM };
  }
  return (upstreamResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
