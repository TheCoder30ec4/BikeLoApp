import React from 'react';
import { Screen, Text } from '@/src/components/ui';
import { PagedList } from '@/src/components/admin/shared/PagedList';
import { InsuranceRow } from '@/src/components/admin/shared/InsuranceRow';
import { listInsuranceRequests } from '@/src/api/insurance';
import { qk } from '@/src/api/queryKeys';
import { space } from '@/src/theme/tokens';

export default function AdminInsuranceScreen() {
  return (
    <Screen edges={[]} testID="admin-insurance">
      <Text variant="display" displaySize={3} style={{ paddingHorizontal: space.lg }}>Insurance requests</Text>
      <PagedList
        testID="insurance-list"
        queryKeyFor={qk.insurance}
        fetchPage={listInsuranceRequests}
        renderItem={(item, i) => <InsuranceRow item={item} index={i} />}
        emptyTitle="No insurance requests yet"
      />
    </Screen>
  );
}
