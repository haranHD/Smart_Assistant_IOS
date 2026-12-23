import { lightColors } from '@/theme/colors';
import { Text } from 'react-native';
export type Props = { ta: boolean; busy: boolean; run: (action: () => Promise<void>) => void };
export default function Login({ ta }: Props) {
  return <Text style={{ color: lightColors.textPrimary }}>{ta ? 'ஐபோனில் திறக்கவும்' : 'Open on iOS'}</Text>;
}
