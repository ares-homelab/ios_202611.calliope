import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { api, type Trashed } from '../../api';
import { Icon } from '../../components/icon';
import { refreshAfter, RemoveSheet, type Target } from '../../components/trash';
import { BackBar, Button, Empty, ErrorBox, Screen, useUi } from '../../components/ui';
import { useTrash, useTrashShelf } from '../../data';
import { fmtBytes } from '../../downloads';
import { longDate } from '../../format';
import { F, fs, useTheme } from '../../theme';
import { leftLine } from '../../trash';

/** what was removed from ares, with put back; comics and manga are removed from here, as no other screen lists them */
export default function Trash() {
  const u = useUi();
  const { c } = useTheme();
  const res = useTrash();
  const shelf = useTrashShelf();
  const [busy, setBusy] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const items = res.data ?? [];
  const title = { fontFamily: F.sansBold, fontSize: fs(15), color: c.text };
  const row = [u.row, u.line, { gap: 12, paddingVertical: 10 }];
  const back = async (x: Trashed) => {
    setBusy(x.id);
    try {
      const r = await api.trashRestore(x.id);
      if (r.warning) Alert.alert('back on ares', r.warning);
      refreshAfter(x.kind);
    } catch (e) {
      Alert.alert("couldn't put it back", (e as Error).message);
      res.refresh();
    } finally {
      setBusy(null);
    }
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <BackBar label="account" />
      <Screen
        top={false}
        gap={12}
        refreshing={res.loading && !!res.data}
        onRefresh={() => {
          res.refresh();
          shelf.refresh();
        }}
      >
        <Text accessibilityRole="header" style={u.h1}>trash on ares</Text>
        <Text style={u.soft}>{items.length ? `${fmtBytes(items.reduce((a, x) => a + x.size, 0))} waiting. ` : ''}each title is deleted for good 30 days after it was removed.</Text>
        {res.error ? <ErrorBox error={res.error} stale={!!res.data} onRetry={res.refresh} /> : null}
        {items.map((x) => (
          <View key={x.id} style={row}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={title}>{x.title}</Text>
              <Text style={u.muted}>{[x.kind, x.subtitle, fmtBytes(x.size)].filter(Boolean).join(' · ')}</Text>
              <Text style={u.muted}>
                removed {longDate(new Date(x.removed_at * 1000))} · {leftLine(x)}
              </Text>
              {x.warning ? <Text style={[u.muted, { color: c.warn }]}>{x.warning}</Text> : null}
            </View>
            <Button label="put back" kind="outline" busy={busy === x.id} onPress={() => back(x)} />
          </View>
        ))}
        {res.data && !items.length ? <Empty>the trash is empty.</Empty> : null}
        {shelf.data?.titles.length ? (
          <View style={{ marginTop: 16 }}>
            <Text accessibilityRole="header" style={u.h2}>comics and manga on ares</Text>
            {shelf.data.titles.map((x) => (
              <View key={`${x.kind}:${x.ref}`} style={row}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={title}>{x.title}</Text>
                  <Text style={u.muted}>
                    {x.kind} · {x.detail}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`remove ${x.title} from ares`}
                  onPress={() => setTarget(x)}
                  hitSlop={8}
                  style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Icon name="trash" size={20} color={c.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
        {shelf.data?.errors.map((e) => (
          <Text key={e} style={[u.soft, { color: c.warn }]}>{e}</Text>
        ))}
      </Screen>
      <RemoveSheet target={target} onClose={() => setTarget(null)} />
    </View>
  );
}
