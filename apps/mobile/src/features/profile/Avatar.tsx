import { Image, View } from 'react-native';
import { UserRound } from 'lucide-react-native';
import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';
import { initials } from './imageUtils';
export function Avatar({
  name,
  uri,
  size = 54,
}: {
  name?: string | null;
  uri?: string | null;
  size?: number;
}) {
  const { colors } = useAppTheme();
  const letters = initials(name);
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return uri ? (
    <Image source={{ uri }} style={shape} />
  ) : (
    <View
      style={{
        ...shape,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.settingsTint,
      }}
    >
      {letters ? (
        <AppText
          tone="accent"
          variant="sectionHeading"
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{ fontSize: size * 0.34, lineHeight: size * 0.5 }}
        >
          {letters}
        </AppText>
      ) : (
        <UserRound size={size * 0.48} color={colors.primary} />
      )}
    </View>
  );
}
