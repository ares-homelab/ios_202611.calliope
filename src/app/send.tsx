import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { actionFor, stateText, workIds } from '../ao3';
import { Icon } from '../components/icon';
import { Button, Eyebrow, useUi } from '../components/ui';
import { useFanficQueue } from '../data';
import { perform, useOutbox } from '../store';
import { F, fs, useTheme } from '../theme';
import { Marquee } from '../components/marquee';

const BUSY = ['queued', 'fetching'];

/** AO3 links to the kindle: pasted here, or opened as calliope://send?url=… by the share sheet shortcut */
export default function Send() {
  const u = useUi();
  const { c } = useTheme();
  const params = useLocalSearchParams<{ url?: string; text?: string }>();
  const shared = [params.url, params.text].filter(Boolean).join(' ');
  const [text, setText] = useState(shared);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const status = useFanficQueue();
  const outbox = useOutbox().filter((p) => p.kind === 'ao3');
  const works = [...(status.data?.works ?? [])].sort((a, b) => (b.requested ?? b.checked ?? '').localeCompare(a.requested ?? a.checked ?? '')).slice(0, 12);
  const pending = works.some((w) => BUSY.includes(w.state));

  const send = async (input: string) => {
    const ids = workIds(input);
    if (!ids.length) return setResult({ ok: false, text: 'no ao3 work link found. series and author pages can’t be sent, only works.' });
    setBusy(true);
    setResult(null);
    try {
      const known = new Map((status.data?.works ?? []).map((w) => [w.work_id, w]));
      const done = await Promise.all(ids.map((id) => perform({ kind: 'ao3', work_id: id, action: actionFor(known.get(id)), label: `ao3 work ${id}` })));
      const queued = done.includes('queued');
      setResult({ ok: true, text: queued ? 'ares is out of reach; sent when it answers.' : `sent ${ids.length > 1 ? `${ids.length} works` : 'it'}. ares fetches within 5 minutes, the kindle gets it on its next sync.` });
      setText('');
    } catch (e) {
      setResult({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const sentShared = useRef('');
  const ready = !!status.data || !!status.error;
  useEffect(() => {
    if (!shared || !ready || sentShared.current === shared) return;
    sentShared.current = shared;
    setText(shared);
    send(shared);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shared, ready]);

  useEffect(() => {
    if (!pending) return;
    const t = setInterval(status.refresh, 30000);
    return () => clearInterval(t);
  }, [pending, status.refresh]);

  const row = (key: string, title: string, sub: string, warn?: boolean) => (
    <View key={key} style={{ paddingVertical: 6 }}>
      <Marquee style={{ fontFamily: F.sansBold, fontSize: fs(15), color: c.text }}>{title}</Marquee>
      <Text numberOfLines={2} style={{ fontFamily: F.sans, fontSize: fs(12), color: warn ? c.warn : c.muted }}>{sub}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="down" size={22} color={c.text} />
        </Pressable>
        <Text accessibilityRole="header" style={{ flex: 1, textAlign: 'center', fontFamily: F.heavy, fontSize: fs(16), color: c.text }}>send to kindle</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 12 }}>
        <Text style={[u.soft, { color: c.muted }]}>an ao3 work link. ares fetches it into the fanfic library and the kindle picks it up on its next sync.</Text>
        <TextInput
          accessibilityLabel="ao3 link"
          value={text}
          onChangeText={setText}
          placeholder="https://archiveofourown.org/works/…"
          placeholderTextColor={c.muted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          multiline
          style={{ minHeight: 48, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: c.panel, color: c.text, fontFamily: F.sans, fontSize: fs(15) }}
        />
        <Button label="send to kindle" icon="kindle" onPress={() => send(text)} busy={busy} />
        {result ? <Text style={[u.soft, { color: result.ok ? c.ok : c.warn }]}>{result.text}</Text> : null}
        {outbox.length || works.length ? <Eyebrow>recent</Eyebrow> : null}
        {outbox.map((p) => (p.kind === 'ao3' ? row(`out-${p.work_id}`, p.label, 'waiting for ares') : null))}
        {works.map((w) => row(String(w.work_id), w.title || `ao3 work ${w.work_id}`, stateText(w), !!w.error || w.state === 'error' || w.state === 'needs refresh'))}
        {status.error && !status.data ? <Text style={[u.soft, { color: c.muted }]}>{status.error}</Text> : null}
      </ScrollView>
    </View>
  );
}
