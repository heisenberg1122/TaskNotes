import { useState } from 'react';
import { Switch, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useRecords, useActions } from '../hooks/use-data';
import type { Note, NoteInput } from '../types';
import { noteSchema } from '../services/validation';
import { Screen, Heading, Field, Txt, Chips, Button, ErrorBox, Skeleton } from './ui';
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
      color: note?.color ?? 'sand',
      isPinned: note?.isPinned ?? false,
    },
  });
  const submit = handleSubmit(async (v) => {
    setError('');
    try {
      const n = await a.run(() => a.data.saveNote(v, note?.noteId));
      router.replace({ pathname: '/note/[id]', params: { id: n.noteId } });
    } catch (e) {
      setError((e as Error).message);
    }
  });
  return (
    <Screen>
      <Heading
        title={note ? 'Edit your thought' : 'Capture a thought'}
        subtitle="Keep it simple. Make it yours."
        back
      />
      <Controller
        control={control}
        name="title"
        render={({ field }) => (
          <Field
            label="Note title"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            placeholder="Give this thought a name"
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
            style={{ minHeight: 240 }}
            placeholder="Start writing…"
            error={errors.content?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="category"
        render={({ field }) => (
          <Field
            label="Category"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={40}
            error={errors.category?.message}
          />
        )}
      />
      <Txt bold size={13}>
        Color
      </Txt>
      <Chips
        values={['sand', 'blue', 'mint', 'rose', 'lavender'] as const}
        value={watch('color')}
        onChange={(v) => setValue('color', v)}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt bold>Pin this note</Txt>
        <Switch
          accessibilityLabel="Pin this note"
          value={watch('isPinned')}
          onValueChange={(v) => setValue('isPinned', v)}
        />
      </View>
      {error && <ErrorBox message={error} />}
      <Button
        title={note ? 'Save changes' : 'Save note'}
        busy={isSubmitting || a.busy}
        onPress={submit}
      />
    </Screen>
  );
}
