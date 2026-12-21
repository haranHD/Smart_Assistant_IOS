import type { ViewProps } from 'react-native';
import { spacing } from '@/theme';
import { GlassSurface } from './GlassSurface';

export interface AppCardProps extends ViewProps {
  padded?: boolean;
}

export function AppCard({ padded = true, style, ...props }: AppCardProps) {
  return <GlassSurface style={[padded && { padding: spacing.lg }, style]} {...props} />;
}
