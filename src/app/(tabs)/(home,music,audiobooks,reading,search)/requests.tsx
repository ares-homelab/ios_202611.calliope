import { Text, View } from 'react-native';
import { Requests } from '../../../components/requests';
import { BackBar, Screen, useUi } from '../../../components/ui';
import { useFindRequests } from '../../../data';
import { refreshKeys } from '../../../store';
import { useTheme } from '../../../theme';

/** what was added from search → find new (and find this), with its status; reached from missing */
export default function RequestsScreen() {
  const u = useUi();
  const { c } = useTheme();
  const res = useFindRequests();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <BackBar label="missing" />
      <Screen top={false} gap={12} refreshing={res.loading && !!res.data} onRefresh={() => refreshKeys('search/requests')}>
        <Text accessibilityRole="header" style={u.h1}>status</Text>
        <Requests />
      </Screen>
    </View>
  );
}
