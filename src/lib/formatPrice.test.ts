import { formatPrice } from '@/src/lib/formatPrice';

describe('formatPrice', () => {
  it.each([
    [38000, '₹ 38,000/-'],
    [105000, '₹ 1,05,000/-'],
    [0, '₹ 0/-'],
    [49494946, '₹ 4,94,94,946/-'],
    [38000.6, '₹ 38,001/-'],
  ])('formats %p as %p', (input, expected) => {
    expect(formatPrice(input)).toBe(expected);
  });
});
