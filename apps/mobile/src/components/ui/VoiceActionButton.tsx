import { Mic } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { shadows, spacing, useAppTheme } from '@/theme';

const size = 56;
const bottomOffset = spacing.lg;
export const voiceActionClearance = bottomOffset + size + spacing.sm;

export interface VoiceActionButtonProps {
  onPress: () => void;
  bottomInset?: number;
  accessibilityLabel: string;
}

/**
 * Globally accessible floating voice assistant trigger reserved across the 4 primary modules.
 */
export function VoiceActionButton({
  onPress,
  accessibilityLabel,
  bottomInset = 0,
}: VoiceActionButtonProps) {
  const { colors } = useAppTheme();

  return (
    <View pointerEvents="box-none" style={[styles.overlay, { bottom: bottomOffset + bottomInset }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: pressed ? colors.primaryPressed : colors.voiceAction,
          },
        ]}
      >
        <Mic size={24} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  fab: {
    width: size,
    height: size,
    borderRadius: size / 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.voiceAction,
  },
});
