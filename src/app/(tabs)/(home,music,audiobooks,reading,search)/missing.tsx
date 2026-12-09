import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import type { MissingKind } from '../../../api';
import { MISSING_BOOKS_KEY, MissingBody } from '../../../components/missing';
import { BackBar, Screen, useUi } from '../../../components/ui';
import { useMissingCounts } from '../../../data';
import { countLine, MISSING_KINDS } from '../../../missing';
import { refreshKeys } from '../../../store';
import { useTheme } from '../../../theme';

/** everything that isn't in a library yet: to-find books, wanted songs, missing episodes and movies, comics and manga gaps */
export default function Missing() {
  const u = useUi();
  const { c } = useTheme();
  const params = useLocalSearchParams<{ kinds?: string }>();
  const kinds = params.kinds ? (params.kinds.split(',').filter((k) => MISSING_KINDS.includes(k as MissingKind)) as MissingKind[]) : MISSING_KINDS;
  const counts = useMissingCounts();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <BackBar label="" />
      <Screen top={false} gap={12} refreshing={counts.loading && !!counts.data} onRefresh={() => refreshKeys('missing', MISSING_BOOKS_KEY)}>
        <Text accessibilityRole="header" style={u.h1}>missing</Text>
        <Text style={u.soft}>{counts.data ? countLine(counts.data.counts, kinds) || 'nothing missing.' : 'what isn’t on ares yet.'}</Text>
        <View style={[u.row, { gap: 18, flexWrap: 'wrap' }]}>
          <Text accessibilityRole="button" accessibilityHint="what was added from search and how it's going" onPress={() => router.push('/requests')} style={u.link}>
            status
          </Text>
          {kinds.includes('books') ? (
            <Text accessibilityRole="button" onPress={() => router.push('/import')} style={u.link}>
              paste a list of books
            </Text>
          ) : null}
        </View>
        <MissingBody kinds={kinds} />
      </Screen>
    </View>
  );
}
