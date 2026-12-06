import React from 'react';
import { ActivityIndicator, FlatList } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { EmptyState, ErrorFallback, Text } from '@/src/components/ui';
import { space } from '@/src/theme/tokens';
import type { ListParams, Paged } from '@/src/api/types';

export interface PagedListProps<T> {
  queryKeyFor(p: ListParams): readonly unknown[];
  fetchPage(p: ListParams): Promise<Paged<T>>;
  renderItem(item: T, index: number): React.ReactElement;
  testID: string;
  pageSize?: number;
  emptyTitle?: string;
}

export function PagedList<T>({ queryKeyFor, fetchPage, renderItem, testID, pageSize = 20, emptyTitle = 'Nothing here yet' }: PagedListProps<T>) {
  const q = useInfiniteQuery({
    queryKey: queryKeyFor({ limit: pageSize }),
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchPage({ limit: pageSize, offset: pageParam }),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return last.items.length > 0 && loaded < last.total ? pages.length * pageSize : undefined;
    },
  });

  if (q.isPending) return <ActivityIndicator testID="screen-loading" style={{ marginTop: space.xl }} />;
  if (q.isError) return <ErrorFallback error={q.error} retry={() => void q.refetch()} />;

  const items = q.data.pages.flatMap((p) => p.items);
  const total = q.data.pages[q.data.pages.length - 1]?.total ?? items.length;
  if (items.length === 0) return <EmptyState title={emptyTitle} testID="empty-state" />;

  return (
    <FlatList
      testID={testID}
      data={items}
      keyExtractor={(_, i) => String(i)}
      renderItem={({ item, index }) => renderItem(item, index)}
      onEndReached={() => {
        if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage();
      }}
      onEndReachedThreshold={0.5}
      refreshing={q.isRefetching && !q.isFetchingNextPage}
      onRefresh={() => void q.refetch()}
      contentContainerStyle={{ padding: space.lg, gap: space.md }}
      ListFooterComponent={
        <Text variant="caption" color="muted" style={{ textAlign: 'center' }} testID={`${testID}-footer`}>
          {`Showing ${items.length} of ${total}`}
        </Text>
      }
    />
  );
}
