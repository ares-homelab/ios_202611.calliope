import { useMemo, useState } from 'react';
import { Alert, Pressable, Share, Text, View } from 'react-native';
import type { AnyHighlight } from '../../api';
import { useHighlights, useQuotes } from '../../data';
import { perform } from '../../store';
import { F, fs, useTheme } from '../../theme';
import { Icon } from '../icon';
import { Chips, Empty, ErrorBox, Tag, useUi } from '../ui';

const UNTAGGED = '__untagged';

const editTags = (h: AnyHighlight, tags: string[]) =>
  Alert.prompt('collections', 'comma separated, e.g. love, power', (text) => {
    const next = [...new Set(text.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))];
    perform({ kind: 'quote', id: h.id, label: 'quote collections', tags: next }).catch(() => {});
  }, 'plain-text', tags.join(', '));

/** quote collections: highlights grouped by the tags put on them here */
export function QuotesBody() {
  const u = useUi();
  const { c } = useTheme();
  const res = useHighlights();
  const tags = useQuotes();
  const all = useMemo(() => (res.data?.highlights ?? []).filter((h) => h.kind !== 'bookmark' && h.text), [res.data]);
  const byTag = tags.data ?? {};
  const names = useMemo(() => [...new Set(Object.values(tags.data ?? {}).flat())].sort(), [tags.data]);
  const [picked, setPicked] = useState<string | null>(null);
  const tag = picked && (picked === UNTAGGED || names.includes(picked)) ? picked : (names[0] ?? UNTAGGED);
  const shown = all.filter((h) => (tag === UNTAGGED ? !byTag[h.id]?.length : byTag[h.id]?.includes(tag)));
  const error = res.error ?? tags.error;

  return (
    <>
      <Chips items={[...names.map((n) => [n, `${n} · ${all.filter((h) => byTag[h.id]?.includes(n)).length}`] as [string, string]), [UNTAGGED, 'untagged']]} value={tag} onChange={setPicked} />
      {!names.length ? <Text style={u.soft}>tap the tag icon on a highlight to put it in a collection.</Text> : null}
      {error ? <ErrorBox error={error} onRetry={() => (res.refresh(), tags.refresh())} stale={!!res.data} /> : null}
      <View>
        {shown.map((h, i) => (
          <View key={h.id} style={[{ gap: 8, paddingTop: 6, paddingBottom: 16 }, i < shown.length - 1 && u.line]}>
            <Text style={{ fontFamily: F.serif, fontSize: fs(20), lineHeight: fs(27), color: c.text }}>“{h.text!.trim()}”</Text>
            <View style={[u.row, { gap: 8 }]}>
              <Text style={[u.muted, { flex: 1 }]}>{[h.book_title, h.authors].filter(Boolean).join(' · ')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="edit collections" hitSlop={8} onPress={() => editTags(h, byTag[h.id] ?? [])} style={{ width: 36, height: 32, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="list" size={18} color={c.muted} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="share quote"
                hitSlop={8}
                onPress={() => Share.share({ message: `“${h.text!.trim()}”${h.book_title ? `\n— ${[h.book_title, h.authors].filter(Boolean).join(', ')}` : ''}` })}
                style={{ width: 36, height: 32, alignItems: 'flex-end', justifyContent: 'center' }}
              >
                <Icon name="share" size={18} color={c.muted} />
              </Pressable>
            </View>
            {byTag[h.id]?.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {byTag[h.id].map((t) => (
                  <Tag key={t} label={t} />
                ))}
              </View>
            ) : null}
          </View>
        ))}
        {!shown.length ? <Empty>{res.loading && !res.data ? 'loading…' : tag === UNTAGGED ? 'every highlight is in a collection.' : 'nothing here yet.'}</Empty> : null}
      </View>
    </>
  );
}
