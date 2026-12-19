import type { PlannerPreferences } from '@smart-note/contracts';
import type { Item } from '../planner/model';
export function sortTasks(rows: Item[], sort?: PlannerPreferences['taskSort']) {
  const rank = (item: Item) => (item.priority === 'high' ? 0 : item.priority === 'low' ? 2 : 1);
  if (sort === 'priority') return [...rows].sort((a, b) => rank(a) - rank(b));
  if (sort === 'title') return [...rows].sort((a, b) => a.title.localeCompare(b.title));
  return rows;
}
