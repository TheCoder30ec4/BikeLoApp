import React from 'react';
import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen, Text } from '@/src/components/ui';
import { Card } from '@/src/components/admin/shared/Card';
import { listBikes } from '@/src/api/bikes';
import { listParts } from '@/src/api/parts';
import { listUsers } from '@/src/api/users';
import { listSellListings } from '@/src/api/sellListings';
import { listInsuranceRequests } from '@/src/api/insurance';
import { qk } from '@/src/api/queryKeys';
import { space } from '@/src/theme/tokens';

function CountCard({ name, title, count }: { name: string; title: string; count: number | undefined }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => router.push(`/admin/${name}` as never)} testID={`admin-card-${name}`}>
      <Card>
        <Text variant="title">{title}</Text>
        <Text variant="display" displaySize={2} testID={`admin-count-${name}`}>{count === undefined ? '-' : String(count)}</Text>
      </Card>
    </Pressable>
  );
}

export default function AdminHomeScreen() {
  const bikes = useQuery({ queryKey: qk.bikes, queryFn: () => listBikes() });
  const parts = useQuery({ queryKey: qk.parts, queryFn: () => listParts() });
  const users = useQuery({ queryKey: qk.users, queryFn: listUsers });
  const sell = useQuery({ queryKey: qk.sellListings({ limit: 1 }), queryFn: () => listSellListings({ limit: 1 }) });
  const ins = useQuery({ queryKey: qk.insurance({ limit: 1 }), queryFn: () => listInsuranceRequests({ limit: 1 }) });

  return (
    <Screen scroll padded edges={[]} testID="admin-home">
      <Text variant="display" displaySize={2}>Admin</Text>
      <Text color="muted" style={{ marginBottom: space.lg }}>Manage the catalogue, users and inboxes.</Text>
      <CountCard name="bikes" title="Bikes" count={bikes.data?.length} />
      <CountCard name="parts" title="Parts" count={parts.data?.length} />
      <CountCard name="users" title="Users" count={users.data?.length} />
      <CountCard name="sell-listings" title="Sell listings" count={sell.data?.total} />
      <CountCard name="insurance" title="Insurance requests" count={ins.data?.total} />
    </Screen>
  );
}
