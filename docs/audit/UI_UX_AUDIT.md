# Visual and interaction review

[Evidence gallery](evidence/gallery.md) • [Browser measurements](evidence/browser.txt)

Chrome used touch-enabled portrait viewports and synthetic rows. In English and Tamil the To-Do screen had four equal targets at 375×667, 375×812, 390×844, 402×874 and 430×932. Widths were 93.75, 93.75, 97.5, 100.5 and 107.5 CSS pixels. At 375×667 the tab row measured 72 high in English and 90 in Tamil. The screenshots cover the four list views and editors, settings, profile and voice at the smallest size. There was no measured page-level horizontal overflow in the five-size pass. The leaf width probe cannot exclude vertical overlap.

The tab layout at apps/mobile/app/(tabs)/_layout.tsx lines 15–21, 39–57 and 118–130 uses CircleCheck, Repeat, NotebookPen and Bell. Icons use 24 points and 1.9 stroke, 60×36 highlights and a 175 ms transition. Tab clicks routed to /repetitive, /details, /reminders and / with one selected item. No fifth tab appeared. Portrait is configured. Native safe area, haptics, keyboard obstruction, home indicator and reduced motion behavior require hardware checks.

**Evidence of obstruction** • At 375×667 the microphone visibly covers part of the second switch in [Tamil Details](evidence/ta-tab2.png) and covers its location in [Tamil Reminder](evidence/ta-tab3.png). The other QA run in docs/testing/TEST_LOG.md used different data and did not reproduce this. Scrolling can move the target. The evidence shows overlap, not a measured mis-tap rate.

AppHeader and TodoHeader, TodoControls and generic choice buttons, TodoItem and the generic AppCard row use separate layouts. Inputs use AppTextInput. Planner uses inline loading, error, confirmation and empty states. Standalone foundation components in the inventory do not establish live coverage. The voice settings group uses its own white panel. Profile and settings share Page, Group and Row. There is no separately verified overflow menu or occurrence history screen.

### LAYOUT-001 • P1 • Microphone obscures list controls

OPEN • apps/mobile/src/features/planner/Planner.tsx line 387. 56 point button intersects Details pin switch and Reminder switch at 375×667. Taps can trigger voice instead of toggling an item until scrolled.

Recommended check or change • Reserve space or move the shared action away from row targets. At each viewport scroll through switches and verify unobstructed hit testing.

### UI-001 • P2 • Primary press lacks approved fill

OPEN • apps/mobile/src/components/ui/AppButton.tsx line 54. Whole control fades to 0.8 opacity. Weaker press contrast.

Recommended check or change • Apply explicit pressed fill to primary. Inspect held state and label contrast.

### UI-003 • P2 • Filter treatment changes by module

REQUIRES_CLIENT_DECISION • apps/mobile/src/features/tasks/TodoList.tsx line 265. White segment on gray in To-Do and saturated blue button in Details and Reminder. Inconsistent visual affordance.

Recommended check or change • Confirm intended segmented versus button treatment. Compare all status choices in both languages.

### NAV-001 • P3 • Selected label strands final syllable

OPEN • apps/mobile/app/(tabs)/_layout.tsx line 74. Tamil Reminder wraps final ல் onto a second line at 375 points. Uneven visual rhythm when switching.

Recommended check or change • Review shorter localized label and responsive fit without scaling caps. Compare active and inactive Tamil labels at all widths.

### UI-002 • P3 • Identical heading repeated

OPEN • apps/mobile/app/+not-found.tsx line 17. Screen not found appears twice. Redundant reading.

Recommended check or change • Keep a single title and explain recovery. Check both languages and return link.
