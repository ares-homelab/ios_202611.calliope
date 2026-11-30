import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Highlight } from '../api';
import { MARKS, passage, words, type MarkKind } from '../marks';
import { F, fs } from '../theme';
import type { Tint } from './reader';

export type MarkPick = { mark: MarkKind; text: string | null; note: string | null };
const own = (h: Highlight) => h.id.startsWith('phone-') || h.id.startsWith('local-');

/** marks a paragraph (or the words tapped in it), or writes a chapter's summary; lists the marks already there */
export function MarkSheet({ k, text, chapter, marks, onSave, onRemove, onClose }: { k: Tint; text: string | null; chapter?: string | null; marks: Highlight[]; onSave: (m: MarkPick) => void; onRemove: (h: Highlight) => void; onClose: () => void }) {
  const inset = useSafeAreaInsets();
  const summary = text === null;
  const [kind, setKind] = useState<MarkKind>(summary ? 'summary' : 'underline');
  const [range, setRange] = useState<[number, number] | null>(null);
  const [note, setNote] = useState('');
  const ws = text ? words(text) : [];
  const tap = (j: number) => setRange((r) => (!r || r[0] !== r[1] ? [j, j] : r[0] === j ? null : [r[0], j]));
  const on = (j: number) => !!range && j >= Math.min(...range) && j <= Math.max(...range);
  const save = () => {
    const picked = text && range ? passage(text, range[0], range[1]) : text;
    if (summary && !note.trim()) return;
    onSave({ mark: kind, text: picked, note: note.trim() || null });
  };
  const label = (s: string) => <Text style={{ fontFamily: F.sansBold, fontSize: fs(12), color: k.muted }}>{s}</Text>;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={{ maxHeight: '85%', margin: 12, marginBottom: inset.bottom + 12, borderRadius: 18, backgroundColor: k.page, padding: 18, gap: 12 }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
              {label(summary ? `summary${chapter ? ` · ${chapter}` : ''}` : 'tap a word to mark only it, another to extend; nothing picked marks the paragraph')}
              {text ? (
                <Text style={{ fontFamily: F.sans, fontSize: fs(15), lineHeight: fs(22), color: k.ink }}>
                  {ws.map((x, j) => (
                    <Text key={j} onPress={() => tap(j)} style={on(j) ? { backgroundColor: k.mark, color: k.text } : undefined}>
                      {x.w}{' '}
                    </Text>
                  ))}
                </Text>
              ) : null}
              {!summary ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {MARKS.filter((m) => m.kind !== 'summary').map((m) => (
                    <Pressable key={m.kind} accessibilityRole="button" accessibilityLabel={`${m.label}: ${m.hint}`} accessibilityState={{ selected: kind === m.kind }} onPress={() => setKind(m.kind)} style={{ paddingHorizontal: 14, height: 36, borderRadius: 18, justifyContent: 'center', backgroundColor: kind === m.kind ? k.text : k.chip }}>
                      <Text style={{ fontFamily: F.sansBold, fontSize: 14, color: kind === m.kind ? k.bg : k.text }}>{m.label}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {!summary ? <Text style={{ fontFamily: F.sans, fontSize: fs(12), color: k.muted }}>{MARKS.find((m) => m.kind === kind)?.hint}</Text> : null}
              <TextInput
                value={note}
                onChangeText={setNote}
                multiline
                placeholder={summary ? 'the chapter in a few lines' : kind === 'question' ? 'the question' : 'note (optional)'}
                placeholderTextColor={k.muted}
                accessibilityLabel={summary ? 'summary' : 'note'}
                style={{ minHeight: summary ? 96 : 44, maxHeight: 180, padding: 12, borderRadius: 12, backgroundColor: k.chip, fontFamily: F.sans, fontSize: fs(15), color: k.text, textAlignVertical: 'top' }}
              />
              {marks.length ? (
                <View style={{ gap: 8 }}>
                  {label(summary ? 'written' : 'marked here')}
                  {marks.map((h) => (
                    <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Text style={{ flex: 1, fontFamily: F.sans, fontSize: fs(14), color: k.ink }} numberOfLines={3}>
                        <Text style={{ fontFamily: F.sansBold, color: k.text }}>{h.mark}</Text>
                        {h.text && h.mark !== 'summary' ? ` · “${h.text}”` : ''}
                        {h.note ? ` · ${h.note}` : ''}
                      </Text>
                      {own(h) ? (
                        <Pressable accessibilityRole="button" accessibilityLabel={`remove ${h.mark}`} onPress={() => onRemove(h)} hitSlop={6} style={{ minHeight: 36, justifyContent: 'center' }}>
                          <Text style={{ fontFamily: F.sansBold, fontSize: fs(13), color: k.muted }}>remove</Text>
                        </Pressable>
                      ) : (
                        <Text style={{ fontFamily: F.sans, fontSize: fs(12), color: k.muted }}>kindle</Text>
                      )}
                    </View>
                  ))}
                </View>
              ) : null}
            </ScrollView>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 20 }}>
              <Pressable accessibilityRole="button" onPress={onClose} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.sansBold, fontSize: fs(15), color: k.muted }}>cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: summary && !note.trim() }} onPress={save} style={{ minHeight: 44, justifyContent: 'center', opacity: summary && !note.trim() ? 0.4 : 1 }}>
                <Text style={{ fontFamily: F.sansBold, fontSize: fs(15), color: k.text }}>{summary ? 'save summary' : `mark ${kind}`}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
