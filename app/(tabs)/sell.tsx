import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { createSellListing } from '@/src/api/sellListings';
import { parseApiError } from '@/src/api/parseApiError';
import { Button, EmptyState, Screen, Text, TextField, useToast } from '@/src/components/ui';
import { YesNoField } from '@/src/components/forms/YesNoField';
import { parseIntIn, requiredText } from '@/src/components/forms/validators';
import { useAuth } from '@/src/contexts/AuthContext';
import { space } from '@/src/theme/tokens';

type Errors = Partial<Record<'model' | 'year' | 'owners', string>>;

export default function SellScreen() {
  const { status, requireAuth } = useAuth();
  const toast = useToast();
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [owners, setOwners] = useState('');
  const [insurance, setInsurance] = useState(false);
  const [finance, setFinance] = useState(false);
  const [rc, setRc] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  const m = useMutation({ mutationFn: createSellListing });

  if (status !== 'authed') {
    return (
      <Screen>
        <EmptyState
          title="Log in to sell your bike"
          message="You need an account to submit a listing."
          actionLabel="Log in"
          onAction={() => requireAuth('/(tabs)/sell')}
          testID="sell-login"
        />
      </Screen>
    );
  }

  if (done) {
    return (
      <Screen>
        <EmptyState
          title="Listing received"
          message="Thanks. We will review your bike and get in touch."
          actionLabel="Sell another"
          onAction={() => setDone(false)}
          testID="sell-success"
        />
      </Screen>
    );
  }

  const submit = async () => {
    if (busy.current) return;
    const y = parseIntIn(year, 1900, 2100);
    const o = parseIntIn(owners, 1);
    const errs: Errors = {};
    if (!requiredText(model, 200)) errs.model = 'Enter the model (up to 200 characters)';
    if (y === null) errs.year = 'Enter a year between 1900 and 2100';
    if (o === null) errs.owners = 'Enter a whole number, 1 or more';
    setErrors(errs);
    setFormError(null);
    if (y === null || o === null || errs.model) return;
    busy.current = true;
    try {
      await m.mutateAsync({
        model: model.trim(),
        year: y,
        no_of_owners: o,
        insurance_available: insurance,
        finance_hypothecation: finance,
        original_rc_available: rc,
      });
      toast.show('Listing submitted', 'success');
      setModel('');
      setYear('');
      setOwners('');
      setInsurance(false);
      setFinance(false);
      setRc(true);
      setDone(true);
    } catch (e) {
      setFormError(parseApiError(e));
    } finally {
      busy.current = false;
    }
  };

  return (
    <Screen scroll padded keyboardShouldPersistTaps="handled">
      <View style={{ gap: space.lg }}>
        <Text variant="display" displaySize={3}>
          Sell your bike
        </Text>
        <TextField testID="sell-model" label="Model" value={model} onChangeText={setModel} maxLength={200} error={errors.model} editable={!m.isPending} />
        <TextField testID="sell-year" label="Year" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} error={errors.year} editable={!m.isPending} />
        <TextField testID="sell-owners" label="Number of owners" value={owners} onChangeText={setOwners} keyboardType="number-pad" maxLength={3} error={errors.owners} editable={!m.isPending} />
        <YesNoField testID="sell-insurance" label="Insurance available" value={insurance} onChange={setInsurance} disabled={m.isPending} />
        <YesNoField testID="sell-finance" label="Finance / hypothecation" value={finance} onChange={setFinance} disabled={m.isPending} />
        <YesNoField testID="sell-rc" label="Original RC available" value={rc} onChange={setRc} disabled={m.isPending} />
        {formError ? (
          <Text color="danger" accessibilityRole="alert">
            {formError}
          </Text>
        ) : null}
        <Button testID="sell-submit" title="Submit" onPress={submit} loading={m.isPending} fullWidth />
      </View>
    </Screen>
  );
}
