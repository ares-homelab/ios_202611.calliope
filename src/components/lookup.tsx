import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import type { Highlight } from '../api';
import { useLookup } from '../data';
import { perform } from '../store';
import { F, fs, useTheme } from '../theme';
import { Button, Eyebrow, useUi } from './ui';

/** a book's circles and ?s still to look up; each is ticked off with a definition (kept on ares) */
export function Lookup({ id, title }: { id: number; title: string }) {
  const u = useUi();
  const { c } = useTheme();
  const items = useLookup(id).data ?? [];
  const [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [done, setDone] = useState(false);
  const todo = items.filter((h) => !h.resolved);
  const looked = items.filter((h) => h.resolved);
  if (!items.length) return null;

  const resolve = (h: Highlight, resolved: boolean) => {
    setOpen(null);
    perform({ kind: 'resolve', item: h.id, book_id: id, label: `looked up “${h.text ?? h.mark}” in ${title}`, definition: resolved ? text.trim() || null : null, resolved }).catch((e: Error) => Alert.alert("ares didn't take it", e.message));
  };
  const row = (h: Highlight) => (
    <View key={h.id} style={[{ paddingVertical: 10, gap: 6 }, u.line]}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={h.resolved ? 'shows the definition' : 'write what it means'}
        onPress={() => {
          setOpen(open === h.id ? null : h.id);
          setText(h.definition ?? '');
        }}
        style={{ gap: 4 }}
      >
        <Text style={{ fontFamily: h.mark === 'circle' ? F.heavy : F.serif, fontSize: fs(h.mark === 'circle' ? 17 : 16), lineHeight: fs(22), color: c.text }} numberOfLines={open === h.id ? undefined : 3}>
          {h.mark === '?' ? '? ' : ''}
          {h.text ?? h.note ?? ''}
        </Text>
        {h.definition ? <Text style={u.soft}>{h.definition}</Text> : null}
        <Text style={u.muted}>{[h.mark === '?' && h.note ? h.note : null, h.chapter, h.page ? `p. ${h.page}` : null].filter(Boolean).join(' · ')}</Text>
      </Pressable>
      {open === h.id ? (
        <View style={{ gap: 8 }}>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            autoFocus
            placeholder={h.mark === 'circle' ? 'what it means' : 'what you found out'}
            placeholderTextColor={c.muted}
            accessibilityLabel="definition"
            style={{ minHeight: 64, padding: 12, borderRadius: 12, backgroundColor: c.panel, fontFamily: F.sans, fontSize: fs(15), color: c.text, textAlignVertical: 'top' }}
          />
          <View style={[u.row, { gap: 10, justifyContent: 'flex-end' }]}>
            {h.resolved ? <Button kind="outline" label="back on the list" onPress={() => resolve(h, false)} /> : null}
            <Button kind="outline" label={h.resolved ? 'save' : 'looked up'} onPress={() => resolve(h, true)} />
          </View>
        </View>
      ) : null}
    </View>
  );
  return (
    <View style={{ gap: 4 }}>
      <Eyebrow header>to look up · {todo.length}</Eyebrow>
      {todo.map(row)}
      {!todo.length ? <Text style={[u.soft, { paddingVertical: 8 }]}>all looked up.</Text> : null}
      {looked.length ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: done }} onPress={() => setDone(!done)} hitSlop={8} style={{ paddingTop: 8 }}>
          <Text style={u.link}>{done ? 'hide looked up' : `looked up · ${looked.length}`}</Text>
        </Pressable>
      ) : null}
      {done ? looked.map(row) : null}
    </View>
  );
}
