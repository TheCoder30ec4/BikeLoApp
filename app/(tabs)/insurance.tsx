import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { createInsuranceRequest } from '@/src/api/insurance';
import { parseApiError } from '@/src/api/parseApiError';
import type { InsuranceInput, UploadFile } from '@/src/api/types';
import { Button, EmptyState, Screen, Text, TextField, useToast } from '@/src/components/ui';
import { FilePickerField } from '@/src/components/forms/FilePickerField';
import { SegmentedControl } from '@/src/components/forms/SegmentedControl';
import { parseIntIn, parseNonNegNumber, requiredText } from '@/src/components/forms/validators';
import { useAuth } from '@/src/contexts/AuthContext';
import { space } from '@/src/theme/tokens';

type Kind = 'new' | 'existing';
type Errors = Partial<Record<'brand' | 'model' | 'year' | 'price' | 'reg', string>>;

export default function InsuranceScreen() {
  const { status, requireAuth } = useAuth();
  const toast = useToast();
  const [kind, setKind] = useState<Kind>('new');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [price, setPrice] = useState('');
  const [reg, setReg] = useState('');
  const [file, setFile] = useState<UploadFile | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  const m = useMutation({ mutationFn: createInsuranceRequest });

  if (status !== 'authed') {
    return (
      <Screen>
        <EmptyState
          title="Log in to request insurance"
          message="You need an account to submit an insurance request."
          actionLabel="Log in"
          onAction={() => requireAuth('/(tabs)/insurance')}
          testID="insurance-login"
        />
      </Screen>
    );
  }

  const reset = () => {
    setBrand('');
    setModel('');
    setYear('');
    setPrice('');
    setReg('');
    setFile(null);
    setFileError(null);
    setErrors({});
    setFormError(null);
  };

  if (done) {
    return (
      <Screen>
        <EmptyState
          title="Request received"
          message="We will review your documents and contact you soon."
          actionLabel="Submit another"
          onAction={() => {
            reset();
            setDone(false);
          }}
          testID="insurance-success"
        />
      </Screen>
    );
  }

  const submit = async () => {
    if (busy.current) return;
    const y = parseIntIn(year, 1900, 2100);
    const p = kind === 'new' ? parseNonNegNumber(price) : 0;
    const errs: Errors = {};
    if (!requiredText(brand, 100)) errs.brand = 'Enter the brand';
    if (!requiredText(model, 200)) errs.model = 'Enter the model';
    if (y === null) errs.year = 'Enter a year between 1900 and 2100';
    if (kind === 'new' && p === null) errs.price = 'Enter the ex-showroom price';
    if (kind === 'existing' && !requiredText(reg, 20)) errs.reg = 'Enter the registration number';
    setErrors(errs);
    setFormError(null);
    const fileMissing = !file;
    if (fileMissing && !fileError) setFileError(kind === 'new' ? 'Attach the invoice' : 'Attach the RC card');
    if (Object.keys(errs).length || fileMissing || y === null || p === null) return;
    const base = { brand: brand.trim(), model: model.trim(), year: y };
    const input: InsuranceInput =
      kind === 'new'
        ? { vehicle_type: 'new', ...base, ex_showroom: p, invoice: file }
        : { vehicle_type: 'existing', ...base, registration_no: reg, rc_card: file };
    busy.current = true;
    try {
      await m.mutateAsync(input);
      toast.show('Request submitted', 'success');
      setDone(true);
    } catch (e) {
      setFormError(parseApiError(e, { maxMb: 10 }));
    } finally {
      busy.current = false;
    }
  };

  const pending = m.isPending;
  return (
    <Screen scroll padded keyboardShouldPersistTaps="handled">
      <View style={{ gap: space.lg }}>
        <Text variant="display" displaySize={3}>
          Insurance
        </Text>
        <SegmentedControl
          disabled={pending}
          value={kind}
          onChange={(k) => {
            setKind(k);
            setFile(null);
            setFileError(null);
            setErrors({});
          }}
          options={[
            { value: 'new', label: 'New bike', testID: 'insurance-type-new' },
            { value: 'existing', label: 'Existing bike', testID: 'insurance-type-existing' },
          ]}
        />
        {kind === 'existing' ? (
          <TextField testID="insurance-registration" label="Registration number" value={reg} onChangeText={setReg} autoCapitalize="characters" maxLength={20} error={errors.reg} editable={!pending} />
        ) : null}
        <TextField testID="insurance-brand" label="Brand" value={brand} onChangeText={setBrand} error={errors.brand} editable={!pending} />
        <TextField testID="insurance-model" label="Model" value={model} onChangeText={setModel} error={errors.model} editable={!pending} />
        <TextField testID="insurance-year" label="Year" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} error={errors.year} editable={!pending} />
        {kind === 'new' ? (
          <TextField testID="insurance-ex-showroom" label="Ex-showroom price" value={price} onChangeText={setPrice} keyboardType="decimal-pad" error={errors.price} editable={!pending} />
        ) : null}
        <FilePickerField
          label={kind === 'new' ? 'Invoice (PDF, JPG or PNG, max 10 MB)' : 'RC card (PDF, JPG or PNG, max 10 MB)'}
          file={file}
          onChange={setFile}
          error={fileError}
          onError={setFileError}
          disabled={pending}
        />
        {formError ? (
          <Text color="danger" accessibilityRole="alert">
            {formError}
          </Text>
        ) : null}
        <Button testID="insurance-submit" title={pending ? 'Uploading...' : 'Submit'} onPress={submit} loading={pending} fullWidth />
      </View>
    </Screen>
  );
}
