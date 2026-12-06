import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { Button } from './Button';
import { renderUi } from './testUtils';

jest.mock('@/src/theme', () => jest.requireActual('./testUtils').themeMock());

describe('Button', () => {
  it('calls onPress', async () => {
    const onPress = jest.fn();
    await renderUi(<Button title="Go" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('blocks onPress when disabled', async () => {
    const onPress = jest.fn();
    await renderUi(<Button title="Go" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    expect(onPress).not.toHaveBeenCalled();
  });
  it('shows an indicator and blocks onPress when loading', async () => {
    const onPress = jest.fn();
    await renderUi(<Button title="Go" onPress={onPress} loading testID="b" />);
    expect(screen.getByTestId('b-loading')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('b'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
