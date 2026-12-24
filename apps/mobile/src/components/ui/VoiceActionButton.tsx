import { glass } from '@/theme/glass';
import { FrostedLayer, Reflection, useGlass } from '@/components/ui/GlassSurface';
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
  const surface = useGlass();

  return (
    <View
      pointerEvents="box-none"
      style={inline ? styles.inline : [styles.overlay, { bottom: bottomOffset + bottomInset }]}
    >
      {!inline && (
        <View pointerEvents="none" style={styles.halo}>
          <FrostedLayer kind="panel" radius={size / 2 + 4} />
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.fab,
          {
            opacity: disabled ? 0.55 : 1,
            backgroundColor: pressed
              ? colors.primaryPressed
              : inline
                ? colors.voiceAction
                : surface.microphone,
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
  halo: {
    position: 'absolute',
    top: -4,
    width: size + 8,
    height: size + 8,
    borderRadius: size / 2 + 4,
    borderWidth: 1,
    borderColor: glass.rim,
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
