/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['./jest.setup.ts'],
  transform: {
    // msw v2 pulls in ESM-only .mjs deps (e.g. rettime); babel must transpile them.
    "\\.mjs$": ["babel-jest", { caller: { name: "metro", bundler: "metro", platform: "ios" } }],
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '\\.svg$': '<rootDir>/test/mocks/svgMock.js',
  },
  testPathIgnorePatterns: ['/node_modules/', '/.maestro/'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-native/.*)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|react-native-svg|react-native-svg-transformer|msw|@mswjs/.*|@open-draft/.*|strict-event-emitter|rettime|until-async|@bundled-es-modules/.*)',
  ],
  testEnvironmentOptions: {
    customExportConditions: [''],
  },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.test.*'],
  coverageThreshold: {
    './src/api/': { lines: 70 },
    './src/lib/': { lines: 70 },
  },
};
