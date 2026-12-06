import React, { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { Button, PriceText, Text, useToast } from '@/src/components/ui';
import { downloadDocument } from '@/src/api/insurance';
import { ApiError } from '@/src/api/client';
import { parseApiError } from '@/src/api/parseApiError';
import type { DocumentKind, InsuranceRequest } from '@/src/api/types';
import { Card } from './Card';
import { openDocument } from './openDocument';

export function InsuranceRow({ item, index }: { item: InsuranceRequest; index: number }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const kind: DocumentKind | null = item.invoice_url ? 'invoice' : item.rc_card_url ? 'rc_card' : null;

  const open = async () => {
    if (!kind || busy) return;
    setBusy(true);
    try {
      await openDocument(await downloadDocument(item.id, kind), kind);
    } catch (e) {
      toast.show(e instanceof ApiError && e.status === 404 ? 'Document not found' : parseApiError(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card testID={`insurance-row-${index}`}>
      <Text weight="semibold">{`${item.brand} ${item.model} (${item.year})`}</Text>
      <Text variant="small" color="muted">{`Type: ${item.vehicle_type}`}</Text>
      {item.registration_no ? <Text variant="small" color="muted">{`Registration: ${item.registration_no}`}</Text> : null}
      {item.ex_showroom != null ? <PriceText rupees={item.ex_showroom} size="sm" /> : null}
      <Text variant="caption" color="muted">{`User #${item.user_id} | ${item.created_at}`}</Text>
      {kind ? (
        busy ? (
          <ActivityIndicator testID={`insurance-doc-loading-${index}`} />
        ) : (
          <Button
            variant="secondary"
            title={kind === 'invoice' ? 'View invoice' : 'View RC card'}
            onPress={() => void open()}
            testID={`insurance-doc-${index}`}
          />
        )
      ) : null}
    </Card>
  );
}
