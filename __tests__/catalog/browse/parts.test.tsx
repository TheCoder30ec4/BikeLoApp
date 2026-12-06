import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import PartsScreen from '@/app/(tabs)/parts';
import { makePart, renderScreen, serveParts } from '@/src/components/catalog/browse/testUtils';

describe('Parts', () => {
  it('renders a part with null brand, models, condition and description', async () => {
    serveParts([makePart({ brand: null }), makePart({ id: 'p-2', name: 'Chain', brand: 'Rolon' })]);
    await renderScreen(<PartsScreen />);
    await screen.findByTestId('part-card-0');
    expect(screen.getAllByTestId('part-price').map((n) => n.props.children)).toContain('₹ 450/-');
    await fireEvent.changeText(screen.getByTestId('parts-search'), 'chain');
    expect(screen.queryByTestId('part-card-1')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('parts-search'), 'nothing');
    await screen.findByTestId('parts-empty');
  });
});
