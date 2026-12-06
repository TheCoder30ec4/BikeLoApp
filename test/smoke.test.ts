import { createElement } from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { server } from './msw/server';

describe('test toolchain smoke', () => {
  it('serves a mocked network request through MSW', async () => {
    server.use(
      http.get('https://api.example.test/healthz', () => HttpResponse.json({ ok: true })),
    );

    const res = await fetch('https://api.example.test/healthz');
    expect(res.ok).toBe(true);
    await expect(res.json()).resolves.toEqual({ ok: true });
  });

  it('renders and queries a React Native component', async () => {
    const { getByText } = await render(createElement(Text, null, 'hello bikelo'));
    expect(getByText('hello bikelo')).toBeTruthy();
  });
});
