import { AppState } from 'react-native';
import { focusManager } from '@tanstack/react-query';
import { ApiError } from './client';
import { queryClient, setupFocusManager } from './queryClient';
import { qk } from './queryKeys';

describe('queryClient', () => {
  it('retry policy', () => {
    const retry = queryClient.getDefaultOptions().queries!.retry as (n: number, e: unknown) => boolean;
    expect(retry(0, new ApiError(0, 'x'))).toBe(true);
    expect(retry(1, new ApiError(503, 'x'))).toBe(true);
    expect(retry(2, new ApiError(503, 'x'))).toBe(false);
    expect(retry(0, new ApiError(404, 'x'))).toBe(false);
    expect(retry(0, new Error('x'))).toBe(false);
    expect(queryClient.getDefaultOptions().queries).toMatchObject({ staleTime: 60000, refetchOnWindowFocus: false });
  });
  it('focus manager follows AppState', () => {
    let handler: (s: string) => void = () => {};
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, h: (s: string) => void) => {
      handler = h;
      return { remove };
    }) as never);
    const spy = jest.spyOn(focusManager, 'setFocused');
    const cleanup = setupFocusManager();
    handler('active');
    handler('background');
    expect(spy).toHaveBeenNthCalledWith(1, true);
    expect(spy).toHaveBeenNthCalledWith(2, false);
    cleanup();
    expect(remove).toHaveBeenCalled();
  });
  it('query keys', () => {
    expect(qk.bike('a')).toEqual(['bike', 'a']);
    expect(qk.sellListings({ limit: 20 })).toEqual(['sellListings', { limit: 20 }]);
  });
});
