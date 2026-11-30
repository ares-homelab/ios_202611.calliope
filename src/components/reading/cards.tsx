import { Text, View } from 'react-native';
import { F, fs, useTheme } from '../../theme';

export function Tiles({ items }: { items: [string, string][] }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {items.map(([value, label]) => (
        <View key={label} style={{ flex: 1, borderRadius: 16, backgroundColor: c.panel, padding: 12 }}>
          <Text style={{ fontFamily: F.black, fontSize: fs(21), color: c.text }}>{value}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: fs(12), color: c.muted }}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

export function Card({ title, right, children }: { title: string; right?: string; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ borderRadius: 18, backgroundColor: c.panel, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={{ fontFamily: F.heavy, fontSize: fs(15), color: c.text }}>{title}</Text>
        {right ? <Text style={{ fontFamily: F.sans, fontSize: fs(12), color: c.muted }}>{right}</Text> : null}
      </View>
      {children}
    </View>
  );
}
