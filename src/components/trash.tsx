import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { api, OfflineError, type Trashed, type TrashKind, type TrashPlan } from '../api';
import { fmtBytes } from '../downloads';
import { count, longDate } from '../format';
import { refreshPrefix } from '../store';
import { F, fs, useTheme } from '../theme';
import { effects, touched } from '../trash';
import { Sheet } from './sheet';
import { Button, useUi } from './ui';

export type Target = { kind: TrashKind; ref: string; title: string };
type Phase = { at: 'plan' } | { at: 'ask'; plan: TrashPlan } | { at: 'moving' } | { at: 'done'; item: Trashed } | { at: 'failed'; why: string };

const HEAD: Record<Phase['at'], string> = { plan: 'remove from ares?', ask: 'remove from ares?', moving: 'moving to the trash…', done: 'in the trash', failed: 'that didn’t work' };

/** navidrome rescans after the files move, so music lists are read again a little later too; the removed title's own page isn't */
export const refreshAfter = (kind: string, gone?: string) => {
  const run = () => touched(kind).forEach((p) => refreshPrefix(p, gone && `/${gone}`));
  refreshPrefix('trash');
  run();
  if (kind === 'album' || kind === 'artist') [4000, 12000].forEach((ms) => setTimeout(run, ms));
};

/** asks with the title's size, moves it to the trash on ares, then says until when it can be put back */
export function RemoveSheet({ target, onClose, onDone }: { target: Target | null; onClose: () => void; onDone?: () => void }) {
  return target ? <Steps key={`${target.kind}:${target.ref}`} target={target} onClose={onClose} onDone={onDone} /> : null;
}

function Steps({ target, onClose, onDone }: { target: Target; onClose: () => void; onDone?: () => void }) {
  const u = useUi();
  const { c } = useTheme();
  const { kind, ref, title } = target;
  const [phase, setPhase] = useState<Phase>({ at: 'plan' });
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    api.trashPlan(kind, ref).then(
      (plan) => open.current && setPhase({ at: 'ask', plan }),
      (e: Error) => open.current && setPhase({ at: 'failed', why: e.message }),
    );
    return () => {
      open.current = false;
    };
  }, [kind, ref]);

  const remove = async () => {
    setPhase({ at: 'moving' });
    try {
      const item = await api.trashRemove(kind, ref);
      refreshAfter(kind, ref);
      if (open.current) setPhase({ at: 'done', item });
    } catch (e) {
      const why = e instanceof OfflineError ? 'ares didn’t answer. it may still be moving the files: look in the trash in a minute.' : (e as Error).message;
      if (open.current) setPhase({ at: 'failed', why });
      else Alert.alert(`couldn't remove ${title}`, why);
    }
  };
  const leave = () => {
    onClose();
    if (phase.at === 'done') onDone?.();
  };
  const plan = phase.at === 'ask' ? phase.plan : null;
  return (
    <Sheet
      open
      onClose={leave}
      head={
        <View style={{ gap: 10, paddingTop: 6 }}>
          <Text accessibilityRole="header" style={u.h2}>{HEAD[phase.at]}</Text>
          <View style={{ gap: 2 }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: fs(16), color: c.text }}>{plan?.title ?? title}</Text>
            {plan ? <Text style={u.muted}>{[plan.subtitle, plan.songs ? count(plan.songs, 'song') : null, fmtBytes(plan.size)].filter(Boolean).join(' · ')}</Text> : null}
          </View>
          {plan ? effects(plan).map((t) => <Text key={t} style={u.soft}>{t}</Text>) : null}
          {phase.at === 'done' ? <Text style={u.soft}>you can put it back until {longDate(new Date(phase.item.expires_at * 1000))}.</Text> : null}
          {phase.at === 'failed' ? <Text style={[u.soft, { color: c.warn }]}>{phase.why}</Text> : null}
          {phase.at === 'plan' || phase.at === 'moving' ? <ActivityIndicator accessibilityLabel="working" color={c.muted} style={{ paddingVertical: 14 }} /> : null}
          {plan ? <Button label="remove from ares" kind="warn" onPress={remove} /> : null}
          {phase.at === 'done' ? (
            <Button
              label="open the trash"
              kind="outline"
              onPress={() => {
                leave();
                setTimeout(() => router.push('/settings/trash'), 400);
              }}
            />
          ) : null}
          {phase.at !== 'moving' && phase.at !== 'plan' ? <Button label={plan ? 'keep it' : 'done'} kind={plan ? 'outline' : 'primary'} onPress={leave} /> : null}
        </View>
      }
    />
  );
}
