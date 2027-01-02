import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { getLyrics, lyricsKey, reportLyrics, undoReport } from '../lyrics';
import { outcome, reasons, translated, type Lyrics } from '../lyrictext';
import { seek, usePlayer, type Track } from '../player';
import { useResource } from '../store';
import { F, fs, setPrefs, usePrefs, useTheme } from '../theme';
import type { Tint } from './reader';
import { Sheet, type SheetItem } from './sheet';

const Pill = ({ label, hint, on, onPress, k }: { label: string; hint?: string; on?: boolean; onPress: () => void; k: Tint }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={hint ?? label}
    accessibilityState={on == null ? undefined : { selected: on }}
    onPress={onPress}
    hitSlop={8}
    style={({ pressed }) => ({ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: on ? k.text : k.chip, opacity: pressed ? 0.6 : 1 })}
  >
    <Text style={{ fontFamily: F.sansMedium, fontSize: fs(13), color: on ? k.bg : k.text }}>{label}</Text>
  </Pressable>
);

/** show or hide the translation, and "wrong lyrics": ares drops this text for the song and looks somewhere else */
function LyricsBar({ id, title, l, k }: { id: string; title: string; l: Lyrics; k: Tint }) {
  const { c } = useTheme();
  const on = usePrefs().translate;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [said, setSaid] = useState('');
  const [undoable, setUndoable] = useState(false);
  useEffect(() => {
    if (!said) return;
    const clear = setTimeout(() => (setSaid(''), setUndoable(false)), 10000);
    return () => clearTimeout(clear);
  }, [said]);
  const last = l.reports?.at(-1);
  const some = l.lines.length > 0;
  const has = !!translated(l, 'pt');
  const run = (doing: string, job: () => Promise<string>, undoNext: boolean) => {
    setBusy(doing);
    setSaid('');
    job()
      .then((text) => (setSaid(text), setUndoable(undoNext)))
      .catch((e) => Alert.alert("couldn't change the lyrics", (e as Error).message))
      .finally(() => setBusy(''));
  };
  const undo = () => run('putting them back…', () => undoReport(id).then(() => 'put back'), false);
  const wrong: SheetItem[] = reasons(l.synced).map(([reason, detail]) => ({
    icon: 'lyrics',
    label: reason,
    detail,
    onPress: () => run('looking somewhere else…', () => reportLyrics(id, l.id!, reason).then((next) => outcome(l, next)), true),
  }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: some ? undefined : 'center', gap: 8, minHeight: 34 }}>
      {some || busy ? (
        <Text accessibilityLiveRegion="polite" numberOfLines={2} style={{ flex: some ? 1 : undefined, fontFamily: F.sans, fontSize: fs(13), color: k.muted }}>
          {busy || said || (on && !has ? 'no translation yet' : '')}
        </Text>
      ) : null}
      {!busy && last && (undoable || !some) ? <Pill label="undo" hint="bring the lyrics before back" onPress={undo} k={k} /> : null}
      {!busy && has && !undoable ? <Pill label="translation" on={on} onPress={() => setPrefs({ translate: !on })} k={k} /> : null}
      {!busy && some ? <Pill label="wrong lyrics" hint="these lyrics are wrong" onPress={() => setOpen(true)} k={k} /> : null}
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        head={
          <View>
            <Text style={{ fontFamily: F.heavy, fontSize: fs(16), color: c.text }}>what’s wrong with these lyrics?</Text>
            <Text style={{ fontFamily: F.sans, fontSize: fs(13), color: c.muted }}>{title} · ares drops them for this song and looks somewhere else</Text>
          </View>
        }
        groups={last ? [wrong, [{ icon: 'back', label: 'undo the last report', detail: last.reason, onPress: undo }]] : [wrong]}
      />
    </View>
  );
}

/** the song's lyrics where the cover sits: synced lines light up, tap one to seek, auto-scroll pauses while you scroll */
export function LyricsView({ t, k }: { t: Track; k: Tint }) {
  const s = usePlayer();
  const song = t.song;
  const res = useResource(lyricsKey(song?.id), () => getLyrics(song));
  const prefs = usePrefs();
  const l = res.data;
  const other = prefs.translate ? translated(l, prefs.translateTo) : undefined;
  const ms = s.time * 1000;
  const cur = l?.synced ? l.lines.reduce((a, x, i) => ((x.start ?? 0) <= ms + 300 ? i : a), -1) : -1;
  const scroll = useRef<ScrollView>(null);
  const ys = useRef<number[]>([]);
  const follow = useRef(true);
  const resume = useRef<ReturnType<typeof setTimeout> | null>(null);
  const at = useRef(cur);
  const toLine = (i: number) => {
    if (i >= 0 && ys.current[i] != null) scroll.current?.scrollTo({ y: Math.max(0, ys.current[i] - 90), animated: true });
  };
  useEffect(() => {
    at.current = cur;
    if (follow.current) toLine(cur);
  }, [cur]);
  useEffect(() => () => {
    if (resume.current) clearTimeout(resume.current);
  }, []);
  const hold = () => {
    follow.current = false;
    if (resume.current) clearTimeout(resume.current);
  };
  const release = () => {
    if (resume.current) clearTimeout(resume.current);
    resume.current = setTimeout(() => {
      follow.current = true;
      toLine(at.current);
    }, 3000);
  };
  const bar = song && l?.reports ? <LyricsBar key={song.id} id={song.id} title={t.title} l={l} k={k} /> : null;
  if (!l?.lines.length)
    return (
      <View style={{ flex: 1, justifyContent: 'center', gap: 12 }}>
        <Text style={{ fontFamily: F.sans, fontSize: fs(15), color: k.muted, textAlign: 'center' }}>{res.loading ? 'looking for lyrics…' : l?.reports?.length ? 'nothing else found for this song.' : 'no lyrics found.'}</Text>
        {l?.reports?.length ? bar : null}
      </View>
    );
  return (
    <View style={{ flex: 1, gap: 4 }}>
      {bar}
      <ScrollView
        key={`${song?.id}/${l.id}`}
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingVertical: 24, paddingBottom: 200, gap: other ? 18 : 14 }}
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={hold}
        onMomentumScrollBegin={hold}
        onScrollEndDrag={release}
        onMomentumScrollEnd={release}
      >
        {l.lines.map((x, i) => {
          const color = !l.synced || i === cur ? k.text : k.muted;
          return (
            <Pressable
              key={i}
              disabled={x.start == null}
              accessibilityRole={x.start != null ? 'button' : 'text'}
              onLayout={(e) => {
                ys.current[i] = e.nativeEvent.layout.y;
                if (i === at.current && follow.current) toLine(i);
              }}
              onPress={() => {
                follow.current = true;
                seek(x.start! / 1000);
              }}
              style={{ gap: 2, opacity: l.synced && i !== cur ? (i < cur ? 0.55 : 0.8) : 1 }}
            >
              <Text style={{ fontFamily: F.black, fontSize: fs(26), lineHeight: fs(32), color }}>{x.value || '♪'}</Text>
              {other?.[i] ? <Text style={{ fontFamily: F.sansMedium, fontSize: fs(16), lineHeight: fs(22), color }}>{other[i]}</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
