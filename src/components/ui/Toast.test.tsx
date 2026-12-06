import React from 'react';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Button } from './Button';
import { ToastProvider, useToast } from './Toast';
import { renderUi } from './testUtils';

jest.mock('@/src/theme', () => jest.requireActual('./testUtils').themeMock());

function Trigger() {
  const { show } = useToast();
  return <Button title="t" onPress={() => show('Saved', 'success')} />;
}

describe('Toast', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows the message then hides it', async () => {
    await renderUi(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    expect(screen.queryByTestId('toast')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 't' }));
    expect(screen.getByTestId('toast')).toHaveTextContent('Saved');
    await act(async () => {
      jest.advanceTimersByTime(4000);
    });
    expect(screen.queryByTestId('toast')).toBeNull();
  });
});
