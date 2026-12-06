import React, { useRef, useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { addBikeImages, createBike, deleteBikeImage, updateBike } from '@/src/api/bikes';
import { ApiError } from '@/src/api/client';
import { parseApiError } from '@/src/api/parseApiError';
import { qk } from '@/src/api/queryKeys';
import { BIKE_UPDATE_KEYS, MAX_BIKE_IMAGES, type Bike, type BikeUpdateBody, type UploadFile } from '@/src/api/types';
import { Button, Screen, Text, TextField, useToast } from '@/src/components/ui';
import { parseIntIn, requiredText } from '@/src/components/forms/validators';
import { useTheme } from '@/src/theme';
import { space } from '@/src/theme/tokens';
import { BikeImageManager, type ManagedImage } from './BikeImageManager';
import { MSG_TOO_LARGE, MSG_TYPE, pickImages } from './pickImages';

type Field = 'make' | 'model' | 'year' | 'km' | 'ownership' | 'price';
type Errors = Partial<Record<Field | 'images', string>>;

const MIN_PHOTO = 'A bike needs at least one photo';

const uploadError = (e: unknown) =>
  e instanceof ApiError && e.status === 413 ? MSG_TOO_LARGE : e instanceof ApiError && e.status === 415 ? MSG_TYPE : parseApiError(e);

function SwitchRow({ label, value, onChange, testID, disabled }: { label: string; value: boolean; onChange(v: boolean): void; testID: string; disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text>{label}</Text>
      <Switch
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: colors.primary, false: colors.line }}
        thumbColor={colors.surface}
      />
    </View>
  );
}

/** `bike` present = edit mode. */
export function BikeForm({ bike }: { bike?: Bike }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [make, setMake] = useState(bike?.make ?? '');
  const [model, setModel] = useState(bike?.model_name ?? '');
  const [year, setYear] = useState(bike ? String(bike.year) : '');
  const [km, setKm] = useState(bike ? String(bike.km_driven) : '');
  const [ownership, setOwnership] = useState(bike ? String(bike.ownership) : '');
  const [price, setPrice] = useState(bike ? String(bike.price) : '');
  const [description, setDescription] = useState(bike?.description ?? '');
  const [insurance, setInsurance] = useState(bike?.insurance ?? false);
  const [isNew, setIsNew] = useState(bike?.is_new ?? false);
  const [isAd, setIsAd] = useState(bike?.is_ad ?? false);
  const [local, setLocal] = useState<UploadFile[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const run = async (fn: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await fn();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const images: ManagedImage[] = bike
    ? bike.images.map((i) => ({ key: String(i.id), uri: i.url }))
    : local.map((f, i) => ({ key: `${i}-${f.uri}`, uri: f.uri, local: true }));

  const syncBike = (b: Bike) => {
    qc.setQueryData(qk.bike(b.id), b);
    qc.invalidateQueries({ queryKey: qk.bikes });
  };

  // The API keeps an ad at exactly 1 photo: created with one, never added to.
  const photoMax = (bike ? bike.is_ad : isAd) ? 1 : MAX_BIKE_IMAGES;

  const onAdd = () =>
    run(async () => {
      const picked = await pickImages(photoMax, images.length);
      if (!picked) return;
      if (picked.error) toast.show(picked.error, 'error');
      if (!picked.files.length) return;
      if (!bike) {
        setLocal((l) => [...l, ...picked.files].slice(0, photoMax));
        setErrors((e) => ({ ...e, images: undefined }));
        return;
      }
      try {
        syncBike(await addBikeImages(bike.id, picked.files));
        toast.show('Photos added', 'success');
      } catch (e) {
        toast.show(uploadError(e), 'error');
      }
    });

  const removeImage = (index: number) =>
    run(async () => {
      if (!bike) {
        setLocal((l) => l.filter((_, i) => i !== index));
        return;
      }
      try {
        syncBike(await deleteBikeImage(bike.id, bike.images[index].id));
        toast.show('Photo deleted', 'success');
      } catch (e) {
        toast.show(parseApiError(e), 'error');
      }
    });

  const onDelete = (index: number) => {
    if (!bike) return void removeImage(index);
    Alert.alert('Delete photo', 'Delete this photo? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void removeImage(index) },
    ]);
  };

  const submit = () =>
    run(async () => {
      const y = parseIntIn(year, 1900, 2100);
      const k = parseIntIn(km, 0);
      const o = parseIntIn(ownership, 1);
      const p = parseIntIn(price, 0);
      const errs: Errors = {};
      if (!requiredText(make, 100)) errs.make = 'Enter the make (1-100 characters)';
      if (!requiredText(model, 100)) errs.model = 'Enter the model (1-100 characters)';
      if (y === null) errs.year = 'Enter a year between 1900 and 2100';
      if (k === null) errs.km = 'Enter kilometres driven, 0 or more';
      if (o === null) errs.ownership = 'Enter a whole number, 1 or more';
      if (p === null) errs.price = 'Enter the price in whole rupees';
      if (!bike && local.length < 1) errs.images = 'Add at least one photo';
      else if (!bike && isAd && local.length !== 1) errs.images = 'An ad needs exactly 1 photo';
      setErrors(errs);
      setFormError(null);
      if (Object.keys(errs).length || y === null || k === null || o === null || p === null) return;
      const desc = description.trim();
      try {
        if (bike) {
          const all: BikeUpdateBody = {
            make: make.trim(),
            model_name: model.trim(),
            year: y,
            km_driven: k,
            ownership: o,
            price: p,
            insurance,
            is_new: isNew,
            is_ad: isAd,
            ...(desc ? { description: desc } : bike.description ? { description: null } : {}),
          };
          const body: BikeUpdateBody = {};
          for (const key of BIKE_UPDATE_KEYS) if (all[key] !== undefined) Object.assign(body, { [key]: all[key] });
          syncBike(await updateBike(bike.id, body));
          toast.show('Bike updated', 'success');
        } else {
          await createBike({
            make: make.trim(),
            model_name: model.trim(),
            ...(desc ? { description: desc } : {}),
            year: y,
            km_driven: k,
            ownership: o,
            price: p,
            insurance,
            is_new: isNew,
            ads: isAd,
            images: local,
          });
          qc.invalidateQueries({ queryKey: qk.bikes });
          toast.show('Bike added', 'success');
        }
        router.back();
      } catch (e) {
        setFormError(uploadError(e));
      }
    });

  return (
    <Screen scroll padded keyboardShouldPersistTaps="handled">
      <View style={{ gap: space.lg }}>
        <Text variant="display" displaySize={3}>
          {bike ? 'Edit bike' : 'Add bike'}
        </Text>
        <BikeImageManager
          images={images}
          max={photoMax}
          minKeep={bike ? 1 : 0}
          busy={busy}
          onAdd={onAdd}
          onDelete={onDelete}
          onBlockedDelete={() => toast.show(MIN_PHOTO, 'error')}
        />
        {bike?.is_ad ? (
          <Text testID="bike-form-ad-note" variant="small" color="muted">
            Ads keep exactly 1 photo.
          </Text>
        ) : null}
        {errors.images ? (
          <Text color="danger" accessibilityRole="alert">
            {errors.images}
          </Text>
        ) : null}
        <TextField testID="bike-form-make" label="Make" value={make} onChangeText={setMake} maxLength={100} error={errors.make} editable={!busy} />
        <TextField testID="bike-form-model-name" label="Model" value={model} onChangeText={setModel} maxLength={100} error={errors.model} editable={!busy} />
        <TextField testID="bike-form-year" label="Year" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} error={errors.year} editable={!busy} />
        <TextField testID="bike-form-km-driven" label="Kilometres driven" value={km} onChangeText={setKm} keyboardType="number-pad" maxLength={7} error={errors.km} editable={!busy} />
        <TextField testID="bike-form-ownership" label="Owners" value={ownership} onChangeText={setOwnership} keyboardType="number-pad" maxLength={2} error={errors.ownership} editable={!busy} />
        <TextField testID="bike-form-price" label="Price (rupees)" value={price} onChangeText={setPrice} keyboardType="number-pad" maxLength={9} error={errors.price} editable={!busy} />
        <TextField testID="bike-form-description" label="Description (optional)" value={description} onChangeText={setDescription} multiline editable={!busy} />
        <SwitchRow testID="bike-form-insurance" label="Insurance available" value={insurance} onChange={setInsurance} disabled={busy} />
        <SwitchRow testID="bike-form-is-new" label="New bike" value={isNew} onChange={setIsNew} disabled={busy} />
        <SwitchRow testID="bike-form-is-ad" label="Show as ad" value={isAd} onChange={setIsAd} disabled={busy} />
        {formError ? (
          <Text color="danger" accessibilityRole="alert" testID="bike-form-error">
            {formError}
          </Text>
        ) : null}
        <Button testID="bike-form-submit" title={bike ? 'Save changes' : 'Add bike'} onPress={submit} loading={busy} fullWidth />
      </View>
    </Screen>
  );
}
