import { ApiError } from './client';
import { RATE_LIMIT_MESSAGE, parseApiError } from './parseApiError';

describe('parseApiError', () => {
  it('string detail wins', () => expect(parseApiError(new ApiError(409, 'Email taken'))).toBe('Email taken'));
  it('array detail uses first msg (set by client)', () =>
    expect(parseApiError(new ApiError(422, 'Field required'))).toBe('Field required'));
  it('status map', () => {
    expect(parseApiError(new ApiError(401, ''))).toBe('Please log in again');
    expect(parseApiError(new ApiError(403, ''))).toBe('You do not have permission to do that');
    expect(parseApiError(new ApiError(404, ''))).toBe('Not found');
    expect(parseApiError(new ApiError(500, ''))).toBe('Server error, try again');
    expect(parseApiError(new ApiError(400, ''))).toBe('Something went wrong');
  });
  it('413 is context-aware', () => {
    expect(parseApiError(new ApiError(413, ''))).toBe('File too large');
    expect(parseApiError(new ApiError(413, ''), { maxMb: 5 })).toBe('File too large (max 5 MB)');
  });
  it('415', () => expect(parseApiError(new ApiError(415, ''))).toBe('Unsupported file type'));
  it('429 with and without Retry-After', () => {
    expect(parseApiError(new ApiError(429, 'Rate limit exceeded', { retryAfter: 12 }))).toBe(
      'Too many requests. Please wait 12 seconds and try again.',
    );
    expect(parseApiError(new ApiError(429, 'Rate limit exceeded'))).toBe(RATE_LIMIT_MESSAGE);
  });
  it('network TypeError message and timeout', () => {
    expect(parseApiError(new ApiError(0, 'Network request failed'))).toBe('Network request failed');
    expect(parseApiError(new ApiError(0, 'Network timeout'))).toBe('Network timeout');
    expect(parseApiError(new ApiError(0, ''))).toBe('Network error, check your connection');
  });
  it('non-ApiError', () => expect(parseApiError(new TypeError('x'))).toBe('Something went wrong'));
});
