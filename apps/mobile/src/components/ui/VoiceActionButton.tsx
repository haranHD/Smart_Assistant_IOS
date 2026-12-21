import { glass } from '@/theme/glass';
import { Reflection } from '@/components/ui/GlassSurface';
import { Mic } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { shadows, spacing, useAppTheme } from '@/theme';

const size = 56;
const bottomOffset = spacing.lg;
export const voiceActionClearance = bottomOffset + size + spacing.sm;

export interface VoiceActionButtonProps {
  onPress: () => void;
  bottomInset?: number;
  inline?: boolean;
  disabled?: boolean;
  accessibilityLabel: string;
}

/**
 * Globally accessible floating voice assistant trigger reserved across the 4 primary modules.
 */
export function VoiceActionButton({
  onPress,
  accessibilityLabel,
  bottomInset = 0,
  inline = false,
  disabled = false,
}: VoiceActionButtonProps) {
  const { colors } = useAppTheme();

  return (
    <View
      pointerEvents="box-none"
      style={inline ? styles.inline : [styles.overlay, { bottom: bottomOffset + bottomInset }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.fab,
          {
            opacity: disabled ? 0.55 : 1,
            backgroundColor: pressed ? colors.primaryPressed : colors.voiceAction,
          },
        ]}
      >
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glint]}>
          <Reflection strength={0.22} />
        </View>
        <Mic size={24} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { alignSelf: 'center' },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  glint: {
    overflow: 'hidden',
    borderRadius: size / 2,
    borderWidth: 1,
    borderColor: glass.buttonRim,
    borderTopColor: glass.rim,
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
