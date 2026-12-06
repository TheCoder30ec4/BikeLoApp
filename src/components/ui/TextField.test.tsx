import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { TextField } from './TextField';
import { renderUi } from './testUtils';

jest.mock('@/src/theme', () => jest.requireActual('./testUtils').themeMock());

describe('TextField', () => {
  it('flips secureTextEntry with the toggle', async () => {
    await renderUi(<TextField label="Password" testID="pw" secureToggle />);
    expect(screen.getByTestId('pw').props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByTestId('pw-toggle'));
    expect(screen.getByTestId('pw').props.secureTextEntry).toBe(false);
    expect(screen.getByLabelText('Hide password')).toBeOnTheScreen();
  });
  it('shows error text', async () => {
    await renderUi(<TextField label="Email" error="Bad email" />);
    expect(screen.getByText('Bad email')).toBeOnTheScreen();
  });
});
