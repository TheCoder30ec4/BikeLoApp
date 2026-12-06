import React from 'react';
import { screen } from '@testing-library/react-native';
import { PriceText } from './PriceText';
import { renderUi } from './testUtils';

jest.mock('@/src/theme', () => jest.requireActual('./testUtils').themeMock());

it('renders the formatted price', async () => {
  await renderUi(<PriceText rupees={38000} />);
  expect(screen.getByText('₹ 38,000/-')).toBeOnTheScreen();
});
