import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import BuyScreen from '@/app/(tabs)/buy';
import { makeBike, renderScreen, serveBikes } from '@/src/components/catalog/browse/testUtils';

const bikes = [
  makeBike({ id: 'b-1', make: 'Honda', model_name: 'Activa', price: 38000 }),
  makeBike({ id: 'b-2', make: 'Yamaha', model_name: 'FZ', price: 90000 }),
];

describe('Buy', () => {
  it('renders formatted prices', async () => {
    serveBikes(bikes);
    await renderScreen(<BuyScreen />);
    await screen.findByTestId('bike-card-0');
    expect(screen.getAllByTestId('bike-price').map((n) => n.props.children)).toContain('₹ 38,000/-');
  });

  it('brand chip reduces the list', async () => {
    serveBikes(bikes);
    await renderScreen(<BuyScreen />);
    await screen.findByTestId('bike-card-1');
    await fireEvent.press(screen.getByTestId('brand-chip-yamaha'));
    await waitFor(() => expect(screen.queryByTestId('bike-card-1')).toBeNull());
    expect(screen.getByTestId('bike-card-0')).toBeTruthy();
  });

  it('applied max price reduces the list', async () => {
    serveBikes(bikes);
    await renderScreen(<BuyScreen />);
    await screen.findByTestId('bike-card-1');
    await fireEvent.press(screen.getByTestId('buy-filter-button'));
    await fireEvent.changeText(screen.getByTestId('filter-max-price'), '50000');
    await fireEvent.press(screen.getByTestId('filter-apply'));
    await waitFor(() => expect(screen.queryByTestId('bike-card-1')).toBeNull());
  });

  it('search with no match shows the empty state', async () => {
    serveBikes(bikes);
    await renderScreen(<BuyScreen />);
    await screen.findByTestId('bike-card-0');
    await fireEvent.changeText(screen.getByTestId('buy-search'), 'zzzz');
    await screen.findByTestId('buy-empty');
  });
});
