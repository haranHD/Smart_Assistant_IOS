# Color and type review

The current brief is the reference. The previous blue Add request and the later task-only navy direction explain the split. Decisions COLOR-001, COLOR-004, COLOR-005 and UI-003 require sign-off before homogenizing controls.

[Literal colors with source lines](evidence/colors.txt) • [Type overrides](evidence/typography.txt) • [Light screens](evidence/gallery.md)

apps/mobile/src/theme/colors.ts lines 29–38 correctly map the four tab accent and tint pairs. White card surfaces are present. Global primary pressed and dedicated divider tokens are absent. Settings dividers inherit the border color rather than #E5E5E0. The voice sheet uses a local rgba(25,35,46,.32) scrim and #EDE8F5 meter track. White literals and a matching lavender are implementation duplication, with no visible mismatch demonstrated. Switch platform defaults are device-dependent.

## Text and non-text contrast

Computed using sRGB linearization and (lighter luminance + 0.05) / (darker luminance + 0.05). Use 4.5 for ordinary small text and 3 for required control boundaries or large text. Rounded ratios are for display. These are token comparisons rather than sampling antialiased pixels. A decorative divider does not automatically require 3. The approved Details label and proposed error text narrowly miss 4.5 against white.

| Foreground | Surface | Ratio |
| --- | --- | --- |
| #8A8F98 | #FFFFFF | 3.25 |
| #007AFF | #FFFFFF | 4.02 |
| #FF3B30 | #FFFFFF | 3.55 |
| #96A6B6 | #FFFFFF | 2.49 |
| #344B63 | #FFFFFF | 9.00 |
| #526B58 | #FFFFFF | 5.83 |
| #8C7355 | #FFFFFF | 4.47 |
| #716286 | #FFFFFF | 5.54 |
| #59755F | #FFFFFF | 5.08 |
| #B65C5C | #FFFFFF | 4.49 |
| #626B73 | #FFFFFF | 5.43 |
| #34C759 | #FFFFFF | 2.22 |
| #E8E6E1 | #FFFFFF | 1.25 |
| #262B30 | #FFFFFF | 14.28 |

## Typography

All required English values match the source metrics below in apps/mobile/src/theme/typography.ts lines 17–32. Columns within each tuple are face, size, line height and tracking. The navigation selected weight is semibold. No confirmed FONT issue. Avatar.tsx line 35 derives initials from avatar size. No approved fixed size for initials was supplied.

~~~text

  mainTitle: ['semiBold', 32, 40, -1.2],
  secondaryTitle: ['semiBold', 26, 34, -0.8],
  sectionHeading: ['semiBold', 21, 28, -0.5],
  cardHeading: ['semiBold', 18, 24, -0.3],
  taskTitle: ['medium', 16, 23, -0.3],
  body: ['regular', 15, 23, 0],
  description: ['regular', 14, 21, 0],
  button: ['semiBold', 15, 22, 0],
  input: ['regular', 16, 24, 0],
  metadata: ['medium', 13, 19, 0],
  navigation: ['medium', 11, 16, 0],
  navigationActive: ['semiBold', 11, 16, 0],
  caption: ['regular', 12, 18, 0],
  progress: ['bold', 28, 36, -0.8],
~~~

The root loads fonts through Expo Font. Browser logs show all four bundled Inter faces loaded. Pure Tamil uses system styles, mixed strings retain Inter with OS fallback. Tamil tracking becomes zero and line height is at least 1.5 times size. AppText and AppTextInput use the shared resolver. No Georgia or explicit serif override surfaced. A first-paint filmstrip, forced font failure and iOS Dynamic Type extremes remain untested.

### COLOR-001 • P2 • Two palettes divide the app

REQUIRES_CLIENT_DECISION • apps/mobile/src/theme/colors.ts line 16. #F5F5F7 background, #007AFF primary, #1C1C1E text, #62626B secondary, #D1D1D6 border, #E5E5EA surface secondary. Adjacent tabs look unrelated.

Recommended check or change • Confirm the earlier blue Add preference against the latest global navy brief, then map semantic tokens. Compare all four editors and Settings against signed-off palette.

### COLOR-002 • P2 • Feedback tones diverge

OPEN • apps/mobile/src/theme/colors.ts line 23. Success #34C759 or #526B58, warning #FF9500, error #FF3B30, no semantic background trio. Feedback varies across modules.

Recommended check or change • Define semantic pairs separately from tab accents. Check all result states on both themes.

### COLOR-003 • P2 • Secondary and muted roles collapse

OPEN • apps/mobile/src/theme/colors.ts line 43. #8A8F98 secondary and #E5EDE5 secondary surface. Description hierarchy and neutral states lost.

Recommended check or change • Separate muted and neutral roles. Check subtitles and inactive controls.

### COLOR-004 • P3 • Settings uses independent icon colors

REQUIRES_CLIENT_DECISION • apps/mobile/src/features/settings/screens/SettingsScreen.tsx line 49. #E34C52, #269665, #5856C9, #68758B. Visual language changes within settings.

Recommended check or change • Confirm semantic exceptions and tokenize approved tints. Compare all settings icons.

### COLOR-005 • P3 • Local filter and priority palette

REQUIRES_CLIENT_DECISION • apps/mobile/src/features/tasks/TodoList.tsx line 20. #E9EBEF filter, #FBEDE6/#984B33 high, #96A6B6 outline. Drift between controls.

Recommended check or change • Confirm high priority semantics and centralize. Review pending and high rows.
