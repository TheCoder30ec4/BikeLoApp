import * as RN from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { clearTokens } from '@/src/api/client';
import Profile from '@/app/(tabs)/profile';
import { renderWithProviders } from '@/src/contexts/testUtils';
import { palette } from '@/src/theme/tokens';

const bg = () => {
  const style = RN.StyleSheet.flatten(screen.getByTestId('profile-screen').props.style);
  return style.backgroundColor;
};

beforeEach(async () => {
  await clearTokens();
});
afterEach(() => jest.restoreAllMocks());

describe('Theme', () => {
  it('system dark uses dark tokens', async () => {
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
    await renderWithProviders(<Profile />, 'system');
    expect(bg()).toBe(palette.dark.bg);
  });

  it('manual override wins over the system scheme', async () => {
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
    await renderWithProviders(<Profile />, 'system');
    await fireEvent.press(await screen.findByTestId('profile-theme-light'));
    expect(bg()).toBe(palette.light.bg);
    await fireEvent.press(screen.getByTestId('profile-theme-dark'));
    expect(bg()).toBe(palette.dark.bg);
  });
});
