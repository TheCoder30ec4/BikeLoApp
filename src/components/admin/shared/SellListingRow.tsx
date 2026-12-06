import React from 'react';
import { Text } from '@/src/components/ui';
import type { SellListing } from '@/src/api/types';
import { Card } from './Card';

const yn = (b: boolean) => (b ? 'Yes' : 'No');

export function SellListingRow({ item, index }: { item: SellListing; index: number }) {
  return (
    <Card testID={`sell-listing-row-${index}`}>
      <Text weight="semibold">{`${item.model} (${item.year})`}</Text>
      <Text variant="small" color="muted">{`Owners: ${item.no_of_owners}`}</Text>
      <Text variant="small" color="muted">{`Insurance: ${yn(item.insurance_available)} | Finance/hypothecation: ${yn(item.finance_hypothecation)} | Original RC: ${yn(item.original_rc_available)}`}</Text>
      <Text variant="caption" color="muted">{`User #${item.user_id} | ${item.created_at}`}</Text>
    </Card>
  );
}
