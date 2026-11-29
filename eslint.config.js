// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Les éléments 3D de React Three Fiber (<mesh position geometry …>) ne sont pas des balises HTML.
    files: ['src/components/pet3d/**'],
    rules: { 'react/no-unknown-property': 'off' },
  },
]);
