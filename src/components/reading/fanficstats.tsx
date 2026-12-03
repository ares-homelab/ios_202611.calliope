import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { FanficGroup } from '../../api';
import { useFanficStats } from '../../data';
import { count, seconds } from '../../format';
import { milestone, short } from '../../milestones';
import { F, fs, useTheme } from '../../theme';
import { swatch } from '../art';
import { Empty } from '../ui';
import { Card, Tiles } from './cards';
import { Marquee } from '../marquee';

const SHOWN = 6;

function Group({ g, first }: { g: FanficGroup; first: boolean }) {
  const { c } = useTheme();
  const m = milestone(g.words_read);
  return (
    <View
      accessible
      accessibilityLabel={`${g.name}: ${short(g.words_read)} words read, next milestone ${short(m.next)}, ${g.finished} of ${g.works} finished`}
      style={{ gap: 6, paddingTop: first ? 0 : 10, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
        <Marquee containerStyle={{ flex: 1 }} style={{ fontFamily: F.sansBold, fontSize: fs(14), color: c.text }}>{g.name}</Marquee>
        <Text style={{ fontFamily: F.sans, fontSize: fs(12), color: c.muted }}>{`${short(g.words_read)} / ${short(m.next)}`}</Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.track }}>
        <View style={{ width: `${Math.min(1, m.share) * 100}%`, height: 8, borderRadius: 4, backgroundColor: swatch(g.fandom ?? g.name) }} />
      </View>
      <Text style={{ fontFamily: F.sans, fontSize: fs(12), color: c.muted }}>
        {[m.last ? `passed ${short(m.last)} words` : '', `${g.finished} of ${count(g.works, 'work')} finished`, g.seconds ? `${seconds(g.seconds)} on the kindle` : '']
          .filter(Boolean)
          .join(' · ')}
      </Text>
    </View>
  );
}

function Groups({ title, groups }: { title: string; groups: FanficGroup[] }) {
  const { c } = useTheme();
  const [all, setAll] = useState(false);
  const read = groups.filter((g) => g.words_read > 0);
  if (!read.length) return null;
  return (
    <Card title={title} right="words read">
      {(all ? read : read.slice(0, SHOWN)).map((g, i) => (
        <Group key={`${g.fandom ?? ''}|${g.name}`} g={g} first={i === 0} />
      ))}
      {read.length > SHOWN ? (
        <Pressable accessibilityRole="button" onPress={() => setAll(!all)} hitSlop={8}>
          <Text style={{ fontFamily: F.sansBold, fontSize: fs(13), color: c.accent }}>{all ? 'show fewer' : `show all ${read.length}`}</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

export function Fanfic() {
  const res = useFanficStats();
  const s = res.data;
  if (!s) return <Empty>{res.loading ? 'loading…' : "fanfic stats aren't on ares yet"}</Empty>;
  return (
    <>
      <Tiles items={[[String(s.streak), 'day streak'], [String(s.longest_streak), 'best streak'], [`${s.days_30}/30`, 'active days']]} />
      <Tiles items={[[short(s.words_read), 'words read'], [String(s.finished), 'works finished'], [seconds(s.seconds), 'on the kindle']]} />
      {s.words_read ? null : <Empty>no fanfic read yet.</Empty>}
      <Groups title="by fandom" groups={s.fandoms} />
      <Groups title="by relationship" groups={s.relationships} />
    </>
  );
}
