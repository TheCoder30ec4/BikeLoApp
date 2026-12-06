import React from 'react';
import { screen } from '@testing-library/react-native';
import { RemoteImage } from './RemoteImage';
import { renderUi } from './testUtils';

jest.mock('@/src/theme', () => jest.requireActual('./testUtils').themeMock());

it('uses contentFit contain and an absolute uri', async () => {
  await renderUi(<RemoteImage uri="/uploads/a.jpg" testID="img" />);
  const img = screen.getByTestId('img');
  expect(img.props.contentFit).toBe('contain');
  expect(img.props.source[0].uri).toMatch(/^https?:\/\//);
});
