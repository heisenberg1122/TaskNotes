import { useState } from 'react';
import { router } from 'expo-router';
import { useRecords } from '../../hooks/use-data';
import {
  Screen,
  Heading,
  Button,
  Field,
  Chips,
  NoteCard,
  Skeleton,
  ErrorBox,
  Empty,
} from '../../components/ui';
export default function Notes() {
  const r = useRecords();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All categories');
  const [sort, setSort] = useState('Pinned first');
  const notes = r.notes
    .filter(
      (n) =>
        (n.title + ' ' + n.content + ' ' + n.category)
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (category === 'All categories' || n.category === category),
    )
    .sort((a, b) =>
      sort === 'Title'
        ? a.title.localeCompare(b.title)
        : sort === 'Oldest'
          ? a.updatedAt.localeCompare(b.updatedAt)
          : sort === 'Pinned first'
            ? Number(b.isPinned) - Number(a.isPinned) || b.updatedAt.localeCompare(a.updatedAt)
            : b.updatedAt.localeCompare(a.updatedAt),
    );
  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading title="A place for thoughts" subtitle="Capture it before it slips away." />
      <Button title="New note" icon="add" onPress={() => router.push('/note/new')} />
      <Field
        label="Search notes"
        value={search}
        onChangeText={setSearch}
        placeholder="Ideas, plans, class notes…"
      />
      <Chips
        values={['All categories', ...new Set(r.notes.map((n) => n.category))]}
        value={category}
        onChange={setCategory}
      />
      <Chips
        values={['Pinned first', 'Recent', 'Oldest', 'Title']}
        value={sort}
        onChange={setSort}
      />
      {r.loading ? (
        <Skeleton />
      ) : r.error ? (
        <ErrorBox message={r.error} retry={r.refresh} />
      ) : notes.length ? (
        notes.map((n) => <NoteCard key={n.noteId} note={n} />)
      ) : (
        <Empty title="Your next idea starts here" detail="Create a note or adjust your search." />
      )}
    </Screen>
  );
}
