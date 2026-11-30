import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { WORKFLOWS, type Workflow } from '../../../api';
import { openItem, readLine, useLibrary } from '../../../components/shelf';
import { Icon } from '../../../components/icon';
import { BackBar, Chip, Cover, Empty, ErrorBox, useUi } from '../../../components/ui';
import { authors } from '../../../format';
import { key } from '../../../shelves';
import { F, S, useTheme, fs } from '../../../theme';
import { Marquee } from '../../../components/marquee';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function Library() {
  const u = useUi();
  const { c } = useTheme();
  const lib = useLibrary();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Workflow | null>(null);
  const shown = useMemo(() => {
    const q = fold(query.trim());
    return lib.items.filter(
      (b) => !b.types.some((t) => t.startsWith('periodicals')) && (!filter || b.workflow.includes(filter)) && (!q || fold(`${b.title} ${b.authors.join(' ')} ${b.series ?? ''} ${b.fandom ?? ''}`).includes(q)),
    );
  }, [lib.items, query, filter]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <BackBar label="" />
      <View style={{ paddingHorizontal: S.page, gap: 14, paddingBottom: 12 }}>
        <Text accessibilityRole="header" style={u.h1}>library</Text>
        <View style={[u.row, { gap: 10, height: 44, paddingHorizontal: 14, backgroundColor: c.panel, borderRadius: 12 }]}>
          <Icon name="search" size={18} color={c.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            accessibilityLabel="search the library"
            placeholder="title, author, series or fandom"
            placeholderTextColor={c.muted}
            clearButtonMode="while-editing"
            autoCorrect={false}
            autoFocus
            style={{ flex: 1, fontFamily: F.sans, fontSize: fs(15), color: c.text }}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {WORKFLOWS.map((w) => (
            <Chip key={w} label={w.toLowerCase()} on={filter === w} onPress={() => setFilter(filter === w ? null : w)} />
          ))}
        </View>
        {lib.error ? <ErrorBox error={lib.error} onRetry={lib.refresh} /> : null}
      </View>
      <FlatList
        data={shown}
        keyExtractor={key}
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: S.page, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={lib.loading && !!lib.items.length} onRefresh={lib.refresh} tintColor={c.muted} />}
        ListEmptyComponent={<Empty>{lib.loading && !lib.items.length ? 'loading…' : filter ? 'no books match. tap the status again to clear it, or try fewer letters.' : 'no books match. try fewer letters, or part of the author’s name.'}</Empty>}
        renderItem={({ item: b }) => (
          <Pressable accessibilityRole="button" onPress={() => openItem(b)} style={[u.row, { gap: 14, paddingVertical: 10 }, u.line]}>
            <Cover id={b.id} lib={b.lib} title={b.title} hasCover={b.has_cover} width={34} height={50} radius={3} />
            <View style={{ flex: 1, gap: 3 }}>
              <Marquee style={{ fontFamily: F.sansMedium, fontSize: fs(15), color: c.text }}>
                {b.title}
              </Marquee>
              <Marquee style={u.muted}>
                {[authors(b.authors), b.series].filter(Boolean).join(' · ')}
              </Marquee>
            </View>
            <Text style={[u.muted, { maxWidth: 110, textAlign: 'right' }]} numberOfLines={2}>
              {readLine(b, lib)}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}
