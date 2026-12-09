import { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AppIcon } from './app-icon';
import { router } from 'expo-router';
import { useApp } from '../hooks/use-app';
import { useRecords, useActions } from '../hooks/use-data';
import type { Note, NoteInput } from '../types';
import { noteSchema } from '../services/validation';
import { notePalette, radius } from '../theme/tokens';
import { Screen, Heading, Field, Txt, Chips, Button, ErrorBox, Skeleton, Card } from './ui';

const COLOR_KEYS: readonly Note['color'][] = ['lavender', 'blue', 'rose', 'mint', 'sand'];
const QUICK_CATEGORIES = ['Personal', 'School', 'Work', 'Ideas'] as const;

export function NoteEditorPage({ id }: { id?: string }) {
  const r = useRecords();
  if (r.loading)
    return (
      <Screen>
        <Skeleton />
      </Screen>
    );
  if (r.error)
    return (
      <Screen>
        <ErrorBox message={r.error} retry={r.refresh} />
      </Screen>
    );
  const note = r.notes.find((n) => n.noteId === id);
  if (id && !note)
    return (
      <Screen>
        <Heading title="Note unavailable" back />
      </Screen>
    );
  return <NoteEditor key={id ?? 'new'} note={note} />;
}

function NoteEditor({ note }: { note?: Note }) {
  const { colors: c, isDark } = useApp();
  const a = useActions();
  const [error, setError] = useState('');
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<NoteInput>({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      title: note?.title ?? '',
      content: note?.content ?? '',
      category: note?.category ?? 'Personal',
      color: note?.color ?? 'lavender',
      isPinned: note?.isPinned ?? false,
    },
  });

  const selectedColor = watch('color');
  const currentCategory = watch('category');
  const tone = notePalette[isDark ? 'dark' : 'light'][selectedColor];

  const submit = handleSubmit(async (v) => {
    setError('');
    try {
      const n = await a.run(() => a.data.saveNote(v, note?.noteId));
      if (note) router.dismissTo({ pathname: '/note/[id]', params: { id: n.noteId } });
      else router.dismissTo({ pathname: '/(tabs)/notes', params: { created: n.noteId } });
    } catch (e) {
      setError((e as Error).message);
    }
  });

  return (
    <Screen>
      <Heading
        title={note ? 'Edit note' : 'New note'}
        subtitle="Write freely. Organize with a category and soft color."
        back
      />

      <View
        style={{
          backgroundColor: tone.bg,
          borderColor: tone.border,
          borderWidth: 1,
          borderRadius: radius.lg,
          padding: 16,
          gap: 14,
        }}
      >
        <Controller
          control={control}
          name="title"
          render={({ field }) => (
            <Field
              label="Note title"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder="Give this note a title"
              maxLength={160}
              error={errors.title?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="content"
          render={({ field }) => (
            <Field
              label="Your note"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              multiline
              style={{ minHeight: 220 }}
              placeholder="Start writing…"
              error={errors.content?.message}
            />
          )}
        />
      </View>

      <Card style={{ gap: 12 }}>
        <Txt weight="600" size={13}>
          Note color
        </Txt>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          {COLOR_KEYS.map((key) => {
            const swatch = notePalette[isDark ? 'dark' : 'light'][key];
            const active = selectedColor === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={`${swatch.label} color`}
                accessibilityState={{ selected: active }}
                onPress={() => setValue('color', key)}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: swatch.bg,
                  borderWidth: active ? 2.5 : 1.5,
                  borderColor: active ? swatch.accent : swatch.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {active && <AppIcon name="check" size={17} color={swatch.accent} />}
              </Pressable>
            );
          })}
        </View>

        <Txt weight="600" size={13} style={{ marginTop: 4 }}>
          Category
        </Txt>
        <Chips
          horizontal
          values={QUICK_CATEGORIES}
          value={
            QUICK_CATEGORIES.includes(currentCategory as (typeof QUICK_CATEGORIES)[number])
              ? (currentCategory as (typeof QUICK_CATEGORIES)[number])
              : 'Personal'
          }
          onChange={(v) => setValue('category', v, { shouldValidate: true })}
        />
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Field
              label="Custom category"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              maxLength={40}
              error={errors.category?.message}
            />
          )}
        />

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 6,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <AppIcon name="pin" size={18} color={c.primary} />
            <Txt weight="600">Pin this note</Txt>
          </View>
          <Switch
            accessibilityLabel="Pin this note"
            value={watch('isPinned')}
            onValueChange={(v) => setValue('isPinned', v)}
            trackColor={{ true: c.primary }}
          />
        </View>
      </Card>

      {error && <ErrorBox message={error} />}

      <Button
        title={note ? 'Save changes' : 'Save note'}
        icon="check"
        busy={isSubmitting || a.busy}
        onPress={submit}
      />
    </Screen>
  );
}
