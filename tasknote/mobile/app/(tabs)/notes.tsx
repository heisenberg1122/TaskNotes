import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../hooks/use-app';
import { useRecords } from '../../hooks/use-data';
import { hapticImpact, hapticSelection } from '../../services/haptics';
import { elevationStyle, notePalette, radius, typography, useLayout } from '../../theme/tokens';
import type { Note } from '../../types';
import { AppIcon } from '../../components/app-icon';
import { Skeleton, ErrorBox, Txt } from '../../components/ui';

function CraftStationeryCard({
  note,
  linkedCount,
  compact,
}: {
  note: Note;
  linkedCount: number;
  compact: boolean;
}) {
  const { colors: c, isDark } = useApp();
  const tone = notePalette[isDark ? 'dark' : 'light'][note.color];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open note ${note.title}`}
      onPress={() => router.push({ pathname: '/note/[id]', params: { id: note.noteId } })}
      style={({ pressed }) => [
        {
          flex: compact ? 1 : undefined,
          backgroundColor: c.elevated,
          borderRadius: 18,
          borderCurve: 'continuous',
          padding: compact ? 14 : 18,
          minHeight: compact ? 186 : 124,
          justifyContent: 'space-between',
          gap: 10,
          opacity: pressed ? 0.86 : 1,
        },
        elevationStyle(2, isDark),
      ]}
    >
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
          <Txt
            size={compact ? 15 : 17}
            weight="700"
            color={c.ink}
            style={{ flex: 1, letterSpacing: -0.25 }}
            numberOfLines={2}
          >
            {note.title}
          </Txt>
          {note.isPinned && <AppIcon name="pinFill" size={13} color={tone.accent} />}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View
            style={{
              width: 19,
              height: 19,
              borderRadius: 5,
              backgroundColor: tone.bg,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="notes" size={11} color={tone.accent} />
          </View>
          <Txt size={12} weight="500" color={c.muted} numberOfLines={1} style={{ flex: 1 }}>
            {note.category}
          </Txt>
        </View>

        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }} />

        <Txt
          size={12}
          color={c.muted}
          numberOfLines={compact ? 4 : 3}
          style={{ lineHeight: 18 }}
        >
          {note.content || 'Start writing in this note…'}
        </Txt>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt size={11} muted>
          {new Date(note.updatedAt).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
          })}
        </Txt>
        {linkedCount > 0 && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 3,
              backgroundColor: tone.bg,
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: radius.pill,
            }}
          >
            <AppIcon name="link" size={11} color={tone.accent} />
            <Txt size={10} weight="700" color={tone.accent}>
              {linkedCount}
            </Txt>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export default function Notes() {
  const { colors: c, isDark } = useApp();
  const layout = useLayout();
  const insets = useSafeAreaInsets();
  const r = useRecords();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'pinned'>('all');
  const [category, setCategory] = useState('All');
  const [grid, setGrid] = useState(true);
  const { created } = useLocalSearchParams<{ created?: string }>();

  useEffect(() => {
    if (!created) return;
    setSearch('');
    setTab('all');
    setCategory('All');
    router.setParams({ created: undefined });
  }, [created]);

  const linkCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of r.tasks) {
      if (t.linkedNoteId) map.set(t.linkedNoteId, (map.get(t.linkedNoteId) ?? 0) + 1);
    }
    return map;
  }, [r.tasks]);

  const categories = useMemo(
    () => ['All', ...new Set(r.notes.map((n) => n.category))],
    [r.notes],
  );

  const notes = useMemo(
    () =>
      r.notes
        .filter((n) => {
          if (tab === 'pinned' && !n.isPinned) return false;
          if (category !== 'All' && n.category !== category) return false;
          if (!search.trim()) return true;
          return (n.title + ' ' + n.content + ' ' + n.category)
            .toLowerCase()
            .includes(search.toLowerCase());
        })
        .sort(
          (a, b) =>
            Number(b.isPinned) - Number(a.isPinned) || b.updatedAt.localeCompare(a.updatedAt),
        ),
    [r.notes, tab, category, search],
  );

  const useTwoCol = grid && layout.noteColumns === 2;
  const rows: Note[][] = [];
  if (useTwoCol) {
    for (let i = 0; i < notes.length; i += 2) rows.push(notes.slice(i, i + 2));
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: layout.horizontalPadding,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 20) + 28,
            gap: 16,
            width: '100%',
            maxWidth: layout.maxContentWidth,
            alignSelf: 'center',
          }}
          refreshControl={
            <RefreshControl
              refreshing={r.refreshing}
              onRefresh={() => void r.refresh()}
              tintColor={c.primary}
            />
          }
        >
          {/* Editorial Header + Single Coherent Create Action */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ gap: 2 }}>
              <Txt color={c.muted} style={typography.eyebrow}>
                NOTEBOOK
              </Txt>
              <Txt style={typography.pageTitle}>Notes</Txt>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={grid ? 'Switch to list view' : 'Switch to grid view'}
                onPress={() => {
                  hapticSelection();
                  setGrid((v) => !v);
                }}
                style={({ pressed }) => ({
                  width: layout.minTouchTarget,
                  height: layout.minTouchTarget,
                  borderRadius: radius.md,
                  backgroundColor: c.surface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: c.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <AppIcon name={grid ? 'list' : 'grid'} size={18} color={c.ink} />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="New note"
                onPress={() => {
                  hapticImpact();
                  router.push('/note/new');
                }}
                style={({ pressed }) => [
                  {
                    width: layout.minTouchTarget,
                    height: layout.minTouchTarget,
                    borderRadius: layout.minTouchTarget / 2,
                    backgroundColor: c.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? 0.84 : 1,
                  },
                  elevationStyle(2, isDark),
                ]}
              >
                <AppIcon name="add" size={20} color={c.onPrimary} weight="semibold" />
              </Pressable>
            </View>
          </View>

          {/* Craft-inspired Quick Open Search Pill */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: c.surface,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              paddingHorizontal: 13,
              minHeight: layout.minTouchTarget,
              gap: 8,
            }}
          >
            <AppIcon name="search" size={17} color={c.muted} />
            <TextInput
              accessibilityLabel="Search notes"
              value={search}
              onChangeText={setSearch}
              placeholder="Quick Open notes…"
              placeholderTextColor={c.muted}
              style={{ flex: 1, color: c.text, fontSize: 15, paddingVertical: 10 }}
            />
            {!!search && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setSearch('')}
                style={{ padding: 4 }}
              >
                <AppIcon name="closeCircle" size={17} color={c.muted} />
              </Pressable>
            )}
          </View>

          {/* Clean Segmented Switcher */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: c.surface,
              borderRadius: radius.pill,
              padding: 4,
              gap: 4,
            }}
          >
            {[
              { id: 'all' as const, label: 'All Notes' },
              { id: 'pinned' as const, label: 'Pinned' },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticSelection();
                    setTab(item.id);
                  }}
                  style={[
                    {
                      flex: 1,
                      minHeight: 38,
                      borderRadius: radius.pill,
                      backgroundColor: active ? c.elevated : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                    active ? elevationStyle(1, isDark) : undefined,
                  ]}
                >
                  <Txt size={13} weight={active ? '700' : '500'} color={active ? c.ink : c.muted}>
                    {item.label}
                  </Txt>
                </Pressable>
              );
            })}
          </View>

          {categories.length > 2 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0, flexShrink: 0 }}
              contentContainerStyle={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingVertical: 4,
              }}
            >
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
                    onPress={() => {
                      hapticSelection();
                      setCategory(cat);
                    }}
                    style={{
                      minHeight: 36,
                      alignSelf: 'center',
                      paddingHorizontal: 13,
                      paddingVertical: 7,
                      borderRadius: radius.pill,
                      backgroundColor: active ? c.oat : c.surface,
                      justifyContent: 'center',
                    }}
                  >
                    <Txt size={12} weight="600" color={active ? c.oatText : c.muted}>
                      {cat}
                    </Txt>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {r.loading ? (
            <Skeleton />
          ) : r.error ? (
            <ErrorBox message={r.error} retry={r.refresh} />
          ) : notes.length > 0 ? (
            useTwoCol ? (
              <View style={{ gap: 12 }}>
                {rows.map((pair) => (
                  <View key={pair[0].noteId} style={{ flexDirection: 'row', gap: 12 }}>
                    <CraftStationeryCard
                      note={pair[0]}
                      compact
                      linkedCount={linkCounts.get(pair[0].noteId) ?? 0}
                    />
                    {pair[1] ? (
                      <CraftStationeryCard
                        note={pair[1]}
                        compact
                        linkedCount={linkCounts.get(pair[1].noteId) ?? 0}
                      />
                    ) : (
                      <View style={{ flex: 1 }} />
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                {notes.map((n) => (
                  <CraftStationeryCard
                    key={n.noteId}
                    note={n}
                    compact={false}
                    linkedCount={linkCounts.get(n.noteId) ?? 0}
                  />
                ))}
              </View>
            )
          ) : (
            <View
              style={[
                {
                  backgroundColor: c.oatSoft,
                  borderRadius: radius.xl,
                  borderCurve: 'continuous',
                  padding: 20,
                  gap: 14,
                },
                elevationStyle(1, isDark),
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 13,
                    backgroundColor: c.oat,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AppIcon name="notes" size={19} color={c.oatText} weight="semibold" />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt size={16} weight="700" color={c.ink}>
                    {tab === 'pinned' ? 'No pinned notes yet' : 'Your notebook is ready'}
                  </Txt>
                  <Txt size={13} color={c.oatText}>
                    {tab === 'pinned'
                      ? 'Pin an important note to keep it quickly accessible here.'
                      : 'Capture ideas, reading notes, and plans in one place.'}
                  </Txt>
                </View>
              </View>
              {r.notes.length === 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Create note"
                  onPress={() => router.push('/note/new')}
                  style={({ pressed }) => ({
                    minHeight: layout.minTouchTarget,
                    paddingHorizontal: 16,
                    borderRadius: radius.md,
                    borderCurve: 'continuous',
                    backgroundColor: c.primary,
                    alignSelf: 'flex-start',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 7,
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <AppIcon name="add" size={16} color={c.onPrimary} weight="bold" />
                  <Txt size={14} weight="600" color={c.onPrimary}>
                    Create note
                  </Txt>
                </Pressable>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
