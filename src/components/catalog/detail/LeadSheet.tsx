import React, { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { View } from 'react-native';
import { Button, Sheet, TextField, useToast } from '@/src/components/ui';
import { captureLead } from '@/src/api/leads';
import { ApiError } from '@/src/api/client';
import { parseApiError } from '@/src/api/parseApiError';
import { space } from '@/src/theme';

export interface LeadSheetProps {
  visible: boolean;
  onClose(): void;
  target: { bike_id: string } | { part_id: string };
  initialName?: string;
  initialPhone?: string;
}

export const LEAD_SUCCESS = "Request sent. We'll contact you shortly.";
export const LEAD_GONE = 'This item is no longer available';

// Mount only while open so the fields re-seed from the profile each time.
export function LeadSheet(props: LeadSheetProps) {
  if (!props.visible) return null;
  return <LeadForm {...props} />;
}

function LeadForm({ onClose, target, initialName = '', initialPhone = '' }: LeadSheetProps) {
  const toast = useToast();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [message, setMessage] = useState('');
  const [tried, setTried] = useState(false);
  const inFlight = useRef(false);

  const m = useMutation({ mutationFn: captureLead });

  const n = name.trim();
  const p = phone.trim();
  const errors = {
    name: n.length < 1 || n.length > 100 ? 'Enter your name (max 100 characters)' : null,
    phone: p.length < 7 || p.length > 20 ? 'Enter a valid phone number (7-20 characters)' : null,
    message: message.length > 1000 ? 'Message is too long (max 1000 characters)' : null,
  };

  const submit = async () => {
    setTried(true);
    if (inFlight.current || errors.name || errors.phone || errors.message) return;
    inFlight.current = true;
    try {
      const msg = message.trim();
      await m.mutateAsync({ name: n, phone: p, ...(msg ? { message: msg } : {}), ...target });
      toast.show(LEAD_SUCCESS, 'success');
      onClose();
    } catch (e) {
      toast.show(e instanceof ApiError && e.status === 404 ? LEAD_GONE : parseApiError(e), 'error');
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <Sheet visible onClose={onClose} title="Send request" testID="lead-sheet">
      <View style={{ gap: space.md }}>
        <TextField testID="lead-name" label="Name" value={name} onChangeText={setName} autoComplete="name" maxLength={100} error={tried ? errors.name : null} />
        <TextField testID="lead-phone" label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" maxLength={20} error={tried ? errors.phone : null} />
        <TextField testID="lead-message" label="Message (optional)" value={message} onChangeText={setMessage} multiline maxLength={1000} error={tried ? errors.message : null} />
        <Button testID="lead-submit" title="Submit" onPress={submit} loading={m.isPending} disabled={m.isPending} fullWidth />
        <Button testID="lead-cancel" title="Cancel" variant="ghost" onPress={onClose} fullWidth />
      </View>
    </Sheet>
  );
}
