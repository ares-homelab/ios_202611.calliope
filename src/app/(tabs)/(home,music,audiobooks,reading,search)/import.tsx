import { useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { api, type ImportResult } from '../../../api';
import { MISSING_BOOKS_KEY, SectionSheet } from '../../../components/missing';
import { BackBar, Button, ErrorBox, Screen, SectionHead, useUi } from '../../../components/ui';
import { refreshKeys } from '../../../store';
import { F, fs, useTheme } from '../../../theme';

const HELP = 'one book per line; english and brazilian books come in their original language, others are asked. a line on its own above others is a group ("to download"), "!!!" at the end means priority, an author’s name brings all their books, a series name followed by numbered lines ("1.5 assassin") keeps the order.';

/** paste a reading list: preview first, then the books become vault notes the finder looks for */
export default function Import() {
  const u = useUi();
  const { c } = useTheme();
  const [text, setText] = useState('');
  const [section, setSection] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const go = async (dry: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const r = await api.vaultImport(text, dry, section);
      setRes(r);
      if (!dry) {
        refreshKeys('missing', MISSING_BOOKS_KEY);
        Alert.alert(`${r.books.length} books sent to the vault`, r.needs_check.length ? `${r.needs_check.length} lines need a look: they're in the vault note "import review" too.` : 'nothing needs a look.');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <BackBar label="" />
      <Screen top={false} gap={12}>
        <Text accessibilityRole="header" style={u.h1}>paste a list</Text>
        <Text style={u.soft}>{HELP}</Text>
        <TextInput
          accessibilityLabel="the list"
          multiline
          value={text}
          onChangeText={(t) => {
            setText(t);
            setRes(null);
          }}
          placeholder={'books\nbeach read !!!\n\nstudy series\n1 poison\n1.5 assassin'}
          placeholderTextColor={c.muted}
          style={{ minHeight: 180, borderRadius: 12, padding: 14, backgroundColor: c.panel, color: c.text, fontFamily: F.sans, fontSize: fs(15), textAlignVertical: 'top' }}
        />
        <Button label={`section: ${section ?? 'inbox'}`} kind="outline" icon="list" onPress={() => setPicking(true)} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="preview" kind="outline" busy={busy && !res} onPress={() => go(true)} style={{ flex: 1 }} />
          <Button label={res?.dry ? `import ${res.books.length}` : 'import'} busy={busy && !!res} onPress={() => go(false)} style={{ flex: 1 }} />
        </View>
        {busy ? <Text style={u.muted}>looking every title up, this takes a minute for a long list…</Text> : null}
        {error ? <ErrorBox error={error} onRetry={() => go(true)} /> : null}
        {res?.needs_check.length ? (
          <View>
            <SectionHead title="needs a look" />
            {res.needs_check.map((n) => (
              <View key={n.line} style={[u.line, { paddingVertical: 8 }]}>
                <Text style={{ fontFamily: F.sansBold, fontSize: fs(15), color: c.text }}>{n.line}</Text>
                <Text style={[u.muted, { color: c.warn }]}>{n.reason}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {res?.books.length ? (
          <View>
            <SectionHead title={res.dry ? `${res.books.length} books to add · ${res.section}` : `${res.books.length} books added · ${res.section}`} />
            {res.books.map((b) => (
              <View key={b.note} style={[u.line, { paddingVertical: 8 }]}>
                <Text style={{ fontFamily: F.sansBold, fontSize: fs(15), color: c.text }}>{b.title}</Text>
                <Text style={u.muted}>
                  {[b.author, b.series ? `${b.series}${b.series_index != null ? ` ${b.series_index}` : ''}` : null, b.lang === 'pt' ? 'portuguese edition' : 'english edition', b.original && b.original !== (b.lang === 'pt' ? 'portuguese' : 'english') ? `written in ${b.original}` : null, b.tags.join(', ') || null, b.priority ? 'priority' : null].filter(Boolean).join(' · ')}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        {res?.skipped.length ? (
          <View>
            <SectionHead title="already here" />
            {res.skipped.map((s) => (
              <Text key={s.line} style={[u.muted, { paddingVertical: 4 }]}>
                {s.title}: {s.reason}
              </Text>
            ))}
          </View>
        ) : null}
        <SectionSheet open={picking} title="add them to" onClose={() => setPicking(false)} onPick={setSection} />
      </Screen>
    </View>
  );
}
