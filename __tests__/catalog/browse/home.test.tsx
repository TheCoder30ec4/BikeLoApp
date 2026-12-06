import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import HomeScreen from '@/app/(tabs)/home';
import { makeBike, renderScreen, serveBikes } from '@/src/components/catalog/browse/testUtils';

describe('Home', () => {
  it('opens an ad slide at /bike/<uuid>', async () => {
    serveBikes([makeBike({ id: 'abc-123', is_ad: true })]);
    await renderScreen(<HomeScreen />);
    const slide = await screen.findByTestId('home-hero-slide-0');
    await fireEvent.press(slide);
    expect(router.push).toHaveBeenCalledWith('/bike/abc-123');
  });

  it('shows brand fallback without ads', async () => {
    serveBikes([makeBike()]);
    await renderScreen(<HomeScreen />);
    await screen.findByTestId('home-popular');
    expect(screen.queryByTestId('home-hero-slide-0')).toBeNull();
    expect(screen.getByTestId('home-hero')).toBeTruthy();
  });
});
