import React from 'react';
import { Screen, Text } from '@/src/components/ui';
import { PagedList } from '@/src/components/admin/shared/PagedList';
import { SellListingRow } from '@/src/components/admin/shared/SellListingRow';
import { listSellListings } from '@/src/api/sellListings';
import { qk } from '@/src/api/queryKeys';
import { space } from '@/src/theme/tokens';

export default function AdminSellListingsScreen() {
  return (
    <Screen edges={[]} testID="admin-sell-listings">
      <Text variant="display" displaySize={3} style={{ paddingHorizontal: space.lg }}>Sell listings</Text>
      <PagedList
        testID="sell-listings-list"
        queryKeyFor={qk.sellListings}
        fetchPage={listSellListings}
        renderItem={(item, i) => <SellListingRow item={item} index={i} />}
        emptyTitle="No sell listings yet"
      />
    </Screen>
  );
}
