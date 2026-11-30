import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { VocabWord } from '../../api';
import { useVocab } from '../../data';
import { dayMonth } from '../../format';
import { day, isDue, session, type Intensity } from '../../review';
import { F, fs, S, useTheme } from '../../theme';
import { changeWord, sessionsLeft, setPrefs, usePrefs } from '../../vocab';
import { Icon } from '../icon';
import { Button, Chips, Empty, ErrorBox, Tile, Tiles, useUi } from '../ui';

const INTENSITY: [Intensity, string][] = [
  ['once', 'once a day'],
  ['three', 'three times'],
  ['max', 'as often as I like'],
];
const SIZES = ['5', '10', '15', '20', '30'];

function WordSheet({ w, onClose }: { w: VocabWord | null; onClose: () => void }) {
  const u = useUi();
  const { c } = useTheme();
  const [text, setText] = useState<string | null>(null);
  const save = () => {
    if (w && text !== null && text.trim() !== (w.translation ?? '')) changeWord(w, { translation: text.trim() || null }).catch(() => {});
  };
  const close = () => {
    save();
    setText(null);
    onClose();
  };
  return (
    <Modal visible={!!w} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      {w ? (
        <View style={{ flex: 1, backgroundColor: c.bg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={u.h2}>{w.word}</Text>
              <Text style={u.muted}>
                {[w.language, `looked up ${w.lookups ?? 1}×`, w.first_seen ? `first ${dayMonth(w.first_seen)}` : null, w.last_seen ? `last ${dayMonth(w.last_seen)}` : null].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="close" onPress={close} hitSlop={8} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={18} color={c.text} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: S.page, paddingBottom: 40, gap: 14 }}>
            <Text style={u.eyebrow}>translation</Text>
            <TextInput
              accessibilityLabel={`translation of ${w.word}`}
              value={text ?? w.translation ?? ''}
              onChangeText={setText}
              onEndEditing={save}
              placeholder="add a translation"
              placeholderTextColor={c.muted}
              autoCorrect={false}
              style={{ minHeight: 44, borderRadius: 12, paddingHorizontal: 14, backgroundColor: c.panel, color: c.text, fontFamily: F.sans, fontSize: fs(16) }}
            />
            <View style={[u.row, { gap: 10 }]}>
              <Text style={[u.soft, { flex: 1 }]}>{w.status === 'known' ? 'known, out of review' : w.due ? `next review ${dayMonth(w.due)}` : 'not reviewed yet'}</Text>
              <Button kind="outline" label={w.status === 'known' ? 'back to learning' : 'I know this'} onPress={() => changeWord(w, { status: w.status === 'known' ? 'learning' : 'known' }).catch(() => {})} />
            </View>
            <Text style={u.eyebrow}>where it came from</Text>
            {(w.contexts ?? []).map((x, i) => (
              <View key={i} style={{ gap: 4, paddingBottom: 10 }}>
                <Text style={{ fontFamily: F.serif, fontSize: fs(17), lineHeight: fs(24), color: c.text }}>{x.text}</Text>
                {x.book ? <Text style={u.muted}>{x.book}</Text> : null}
              </View>
            ))}
            {!w.contexts?.length ? <Text style={u.muted}>looked up without a saved sentence.</Text> : null}
          </ScrollView>
        </View>
      ) : null}
    </Modal>
  );
}

export function WordsBody() {
  const u = useUi();
  const { c } = useTheme();
  const res = useVocab();
  const prefs = usePrefs();
  const words = useMemo(() => res.data ?? [], [res.data]);
  const languages = useMemo(() => [...new Set(words.map((w) => w.language))], [words]);
  const [picked, setPicked] = useState<string | null>(null);
  const lang = picked && languages.includes(picked) ? picked : languages[0];
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const today = day();
  const mine = words.filter((w) => w.language === lang);
  const due = session(mine, Infinity, today).length;
  const q = query.trim().toLowerCase();
  const shown = mine.filter((w) => !q || `${w.word} ${w.translation ?? ''}`.toLowerCase().includes(q));
  const left = sessionsLeft(prefs);

  if (res.error && !res.data) return <ErrorBox error={res.error} onRetry={res.refresh} />;
  if (!words.length) return <Empty>{res.loading ? 'loading…' : 'no words yet. words you look up on the kindle (with the vocabulary builder on) show up here after the next sync.'}</Empty>;
  return (
    <>
      {languages.length > 1 ? <Chips items={languages} value={lang} onChange={setPicked} /> : null}
      <Tiles>
        <Tile value={String(due)} label="due now" />
        <Tile value={String(mine.filter((w) => w.status !== 'known').length)} label="learning" />
        <Tile value={String(mine.filter((w) => w.status === 'known').length)} label="known" />
      </Tiles>
      {!due ? (
        <Text style={u.soft}>nothing due in {lang}. new words come in as you look them up.</Text>
      ) : left ? (
        <Button label={`review ${Math.min(due, prefs.size)} words`} icon="sparkle" onPress={() => router.push({ pathname: '/review', params: { language: lang } })} />
      ) : (
        <Text style={u.soft}>done for today. the next session opens tomorrow.</Text>
      )}
      <View style={{ gap: 8 }}>
        <Text style={u.eyebrow}>how often</Text>
        <Chips<Intensity> items={INTENSITY} value={prefs.intensity} onChange={(intensity) => setPrefs({ intensity })} />
        <Text style={u.eyebrow}>words per session</Text>
        <Chips items={SIZES} value={String(prefs.size)} onChange={(s) => setPrefs({ size: Number(s) })} />
      </View>
      <TextInput
        accessibilityLabel="filter words"
        value={query}
        onChangeText={setQuery}
        placeholder="filter words"
        placeholderTextColor={c.muted}
        clearButtonMode="while-editing"
        autoCorrect={false}
        autoCapitalize="none"
        style={{ height: 44, borderRadius: 12, paddingHorizontal: 14, backgroundColor: c.panel, color: c.text, fontFamily: F.sans, fontSize: fs(15) }}
      />
      <View>
        {shown.map((w, i) => (
          <Pressable key={w.id} accessibilityRole="button" onPress={() => setOpen(w.id)} style={[u.row, i < shown.length - 1 && u.line, { gap: 12, paddingVertical: 10 }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: fs(15), color: w.status === 'known' ? c.muted : c.text }}>{w.word}</Text>
              <Text style={u.muted} numberOfLines={1}>{w.translation || 'no translation yet'}</Text>
            </View>
            <Text style={u.muted}>{[isDue(w, today) ? 'due' : null, `${w.lookups ?? 1}×`].filter(Boolean).join(' · ')}</Text>
          </Pressable>
        ))}
        {!shown.length ? <Empty>nothing matches.</Empty> : null}
      </View>
      <WordSheet w={words.find((w) => w.id === open) ?? null} onClose={() => setOpen(null)} />
    </>
  );
}
