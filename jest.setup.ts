import { TextEncoder, TextDecoder } from 'node:util';
import { ReadableStream, TransformStream, WritableStream } from 'node:stream/web';
import { server } from './test/msw/server';
import { resetSecureStoreMock } from './test/mocks/expo-secure-store';

// MSW v2 and some fetch polyfills expect these globals under the RN jest environment.
const g = globalThis as Record<string, unknown>;
if (typeof g.TextEncoder === 'undefined') g.TextEncoder = TextEncoder;
if (typeof g.TextDecoder === 'undefined') g.TextDecoder = TextDecoder;
if (typeof g.ReadableStream === 'undefined') g.ReadableStream = ReadableStream;
if (typeof g.TransformStream === 'undefined') g.TransformStream = TransformStream;
if (typeof g.WritableStream === 'undefined') g.WritableStream = WritableStream;

jest.mock('expo-secure-store', () => require('./test/mocks/expo-secure-store'));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => {
  const React = require('react');
  const push = jest.fn();
  const replace = jest.fn();
  const back = jest.fn();
  const router = {
    push,
    replace,
    back,
    navigate: jest.fn(),
    setParams: jest.fn(),
    canGoBack: jest.fn(() => false),
  };
  const Fragment = ({ children }: { children?: unknown }) =>
    React.createElement(React.Fragment, null, children);
  const Screen = () => null;
  const Stack = Object.assign(Fragment, { Screen });
  const Tabs = Object.assign(Fragment, { Screen });
  return {
    router,
    useRouter: () => router,
    useLocalSearchParams: jest.fn(() => ({})),
    useGlobalSearchParams: jest.fn(() => ({})),
    useSegments: jest.fn(() => []),
    usePathname: jest.fn(() => '/'),
    Link: Fragment,
    Redirect: () => null,
    Stack,
    Tabs,
  };
});

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

afterEach(() => {
  server.resetHandlers();
  resetSecureStoreMock();
});

afterAll(() => server.close());
