import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { VocabWord } from '../../../api';
import { BackBar, Bar, Button, Empty, Screen, useUi } from '../../../components/ui';
import { useVocab } from '../../../data';
import { blank, day, GRADES, modes, options, session, sm2, type Mode } from '../../../review';
import { F, fs, useTheme } from '../../../theme';
import { changeWord, sessionDone, usePrefs } from '../../../vocab';

type Step = { w: VocabWord; mode: Mode; opts: string[] };

function plan(words: VocabWord[], language: string, size: number): Step[] {
  const pool = words.filter((w) => w.language === language);
  return session(pool, size, day()).map((w) => {
    const ms = modes(w, pool);
    const mode = ms[Math.floor(Math.random() * ms.length)];
    return { w, mode, opts: (mode === 'choice' ? options(w, pool, 'translation') : mode === 'blank' ? options(w, pool, 'word') : null) ?? [] };
  });
}

/** one review session in a language: flashcards, multiple choice and fill in the blank, graded with SM-2 */
export default function Review() {
  const u = useUi();
  const { c } = useTheme();
  const { language } = useLocalSearchParams<{ language: string }>();
  const res = useVocab();
  const prefs = usePrefs();
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [right, setRight] = useState(0);

  if (!steps && res.data) setSteps(plan(res.data, language, prefs.size));

  const step = steps?.[i];
  const finished = !!steps && i >= steps.length;
  useEffect(() => {
    if (finished && steps.length) sessionDone();
  }, [finished, steps]);

  const grade = (g: number) => {
    if (!step) return;
    if (g >= 3) setRight((n) => n + 1);
    changeWord(step.w, sm2(step.w, g, day())).catch(() => {});
    setShown(false);
    setChosen(null);
    setI((n) => n + 1);
  };

  const answer = step ? (step.mode === 'choice' ? step.w.translation?.trim() : step.w.word) : null;
  const big = { fontFamily: F.black, fontSize: fs(34), lineHeight: fs(40), color: c.text, textAlign: 'center' as const };
  const sentence = { fontFamily: F.serif, fontSize: fs(19), lineHeight: fs(27), color: c.text, textAlign: 'center' as const };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <BackBar label="" right={steps?.length ? <Text style={u.muted}>{Math.min(i + 1, steps.length)} of {steps.length}</Text> : undefined} />
      <Screen top={false} gap={20}>
        {steps?.length ? <Bar value={i / steps.length} height={4} /> : null}
        {!steps ? <Empty>{res.error ?? 'loading…'}</Empty> : null}
        {steps && !steps.length ? <Empty>nothing due in {language}.</Empty> : null}
        {finished && steps.length ? (
          <View style={{ gap: 16, alignItems: 'center', paddingTop: 40 }}>
            <Text style={big}>done</Text>
            <Text style={u.soft}>
              {right} of {steps.length} remembered
            </Text>
            <Button label="back to words" onPress={() => router.back()} />
          </View>
        ) : null}
        {step ? (
          <View style={{ gap: 20, paddingTop: 24 }}>
            <Text style={[u.eyebrow, { textAlign: 'center' }]}>{step.mode === 'flash' ? 'do you remember?' : step.mode === 'choice' ? 'what does it mean?' : 'which word fits?'}</Text>
            {step.mode === 'blank' ? <Text style={sentence}>{blank(step.w)}</Text> : <Text style={big}>{step.w.word}</Text>}
            {step.mode === 'blank' && step.w.translation ? <Text style={[u.soft, { textAlign: 'center' }]}>{step.w.translation}</Text> : null}
            {step.mode === 'flash' && step.w.contexts?.[0] ? <Text style={[sentence, { color: c.soft, fontSize: fs(16) }]}>{step.w.contexts[0].text}</Text> : null}
            {step.mode === 'flash' ? (
              shown ? (
                <View style={{ gap: 16 }}>
                  <Text style={[u.h2, { textAlign: 'center' }]}>{step.w.translation || 'no translation yet'}</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {GRADES.map(([label, g]) => (
                      <Button key={label} kind={g === 1 ? 'outline' : 'primary'} label={label} onPress={() => grade(g)} style={{ flex: 1, paddingHorizontal: 4 }} />
                    ))}
                  </View>
                </View>
              ) : (
                <Button label="show" onPress={() => setShown(true)} />
              )
            ) : (
              <View style={{ gap: 10 }}>
                {step.opts.map((o) => {
                  const done = chosen !== null;
                  const bg = done && o === answer ? c.accent : done && o === chosen ? c.warn : c.panel;
                  return (
                    <Pressable key={o} accessibilityRole="button" accessibilityState={{ disabled: done }} disabled={done} onPress={() => setChosen(o)} style={{ minHeight: 52, borderRadius: 12, backgroundColor: bg, justifyContent: 'center', paddingHorizontal: 16 }}>
                      <Text style={{ fontFamily: F.sansBold, fontSize: fs(16), color: done && (o === answer || o === chosen) ? c.onAccent : c.text }}>{o}</Text>
                    </Pressable>
                  );
                })}
                {chosen !== null ? <Button label="next" onPress={() => grade(chosen === answer ? 4 : 1)} /> : null}
              </View>
            )}
          </View>
        ) : null}
      </Screen>
    </View>
  );
}
