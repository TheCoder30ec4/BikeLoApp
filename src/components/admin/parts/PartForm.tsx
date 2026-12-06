import React, { useRef, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, RemoteImage, Text, TextField, useToast } from '@/src/components/ui';
import { parseNonNegNumber, requiredText } from '@/src/components/forms/validators';
import { createPart, updatePart } from '@/src/api/parts';
import { ApiError } from '@/src/api/client';
import { parseApiError } from '@/src/api/parseApiError';
import { qk } from '@/src/api/queryKeys';
import { MAX_PART_IMAGES } from '@/src/api/types';
import type { PartUpdateInput, SparePart, UploadFile } from '@/src/api/types';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import { pickImages } from './pickImages';

const errText = (e: unknown) => {
  if (e instanceof ApiError && e.status === 413) return 'Image too large (max 5 MB)';
  if (e instanceof ApiError && e.status === 415) return 'Only JPG or PNG images are allowed';
  return parseApiError(e);
};

export function PartForm({ part }: { part?: SparePart }) {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const toast = useToast();
  const [name, setName] = useState(part?.name ?? '');
  const [brand, setBrand] = useState(part?.brand ?? '');
  const [models, setModels] = useState(part?.compatible_models ?? '');
  const [price, setPrice] = useState(part ? String(part.price) : '');
  const [condition, setCondition] = useState(part?.condition ?? '');
  const [description, setDescription] = useState(part?.description ?? '');
  const [available, setAvailable] = useState(part?.is_available ?? true);
  const [images, setImages] = useState<UploadFile[]>([]);
  const [errors, setErrors] = useState<{ name?: string; price?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const busy = useRef(false);
  const edit = !!part;

  const save = useMutation({
    mutationFn: (input: PartUpdateInput) => (part ? updatePart(part.id, input) : createPart({ ...input, name: input.name ?? '', price: input.price ?? 0 })),
  });

  const add = async () => {
    const r = await pickImages(MAX_PART_IMAGES, images.length);
    if (r.error) toast.show(r.error, 'error');
    else if (r.files.length) setImages((cur) => [...cur, ...r.files].slice(0, MAX_PART_IMAGES));
  };

  const submit = async () => {
    if (busy.current) return;
    const p = parseNonNegNumber(price);
    const errs: typeof errors = {};
    if (!requiredText(name, 200)) errs.name = 'Enter a name (1-200 characters)';
    if (p === null) errs.price = 'Enter a price of 0 or more';
    setErrors(errs);
    setFormError(null);
    if (errs.name || p === null) return;
    const text = { brand: brand.trim(), compatible_models: models.trim(), condition: condition.trim(), description: description.trim() };
    const input: PartUpdateInput = { name: name.trim(), price: p, is_available: available };
    for (const k of Object.keys(text) as (keyof typeof text)[]) {
      // Edit sends '' for a cleared field (multipart cannot send null); create omits empty ones.
      if (edit ? true : text[k]) input[k] = text[k];
    }
    if (images.length) input.images = images;
    busy.current = true;
    try {
      const saved = await save.mutateAsync(input);
      if (part) qc.setQueryData(qk.part(part.id), saved);
      qc.invalidateQueries({ queryKey: qk.parts });
      toast.show(edit ? 'Part updated' : 'Part added', 'success');
      router.back();
    } catch (e) {
      const m = errText(e);
      setFormError(m);
      toast.show(m, 'error');
    } finally {
      busy.current = false;
    }
  };

  const off = save.isPending;
  return (
    <View style={{ gap: space.lg }}>
      <TextField testID="part-form-name" label="Name" value={name} onChangeText={setName} maxLength={200} error={errors.name} editable={!off} />
      <TextField testID="part-form-brand" label="Brand (optional)" value={brand} onChangeText={setBrand} editable={!off} />
      <TextField testID="part-form-compatible-models" label="Compatible models (optional)" value={models} onChangeText={setModels} editable={!off} />
      <TextField testID="part-form-price" label="Price (rupees)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" error={errors.price} editable={!off} />
      <TextField testID="part-form-condition" label="Condition (optional)" value={condition} onChangeText={setCondition} editable={!off} />
      <TextField testID="part-form-description" label="Description (optional)" value={description} onChangeText={setDescription} multiline editable={!off} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text weight="semibold">Available</Text>
        <Switch testID="part-form-is-available" accessibilityLabel="Available" value={available} onValueChange={setAvailable} disabled={off} />
      </View>

      <View style={{ gap: space.sm }}>
        <Text weight="semibold">Photos</Text>
        {edit && !images.length && part.images?.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {part.images.map((im, i) => (
              <RemoteImage key={im.id ?? i} testID={`part-image-${i}`} uri={im.url} style={{ width: 72, height: 72, borderRadius: radius.sm }} />
            ))}
          </View>
        ) : null}
        {edit ? <Text variant="small" color="muted">Choosing new photos replaces all current photos.</Text> : null}
        {images.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {images.map((f, i) => (
              <View key={`${f.uri}-${i}`}>
                <RemoteImage testID={`part-image-${i}`} uri={f.uri} style={{ width: 72, height: 72, borderRadius: radius.sm }} />
                <Pressable
                  testID={`part-image-delete-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove photo ${i + 1}`}
                  onPress={() => setImages((cur) => cur.filter((_, j) => j !== i))}
                  hitSlop={8}
                  style={{ minHeight: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2 }}
                >
                  <Text variant="small" color="danger">Remove</Text>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
        {images.length < MAX_PART_IMAGES ? (
          <Button testID="part-image-add" title={edit ? 'Choose new photos' : 'Add photos'} variant="secondary" onPress={add} disabled={off} />
        ) : null}
        <Text variant="small" color="muted">{images.length}/{MAX_PART_IMAGES} selected</Text>
      </View>

      {formError ? (
        <Text testID="part-form-error" color="danger" accessibilityRole="alert">{formError}</Text>
      ) : null}
      <Button testID="part-form-submit" title={edit ? 'Save changes' : 'Add part'} onPress={submit} loading={off} fullWidth />
    </View>
  );
}
