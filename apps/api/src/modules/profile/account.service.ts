import type { PersonalProfile, PlannerPreferences } from '@smart-note/contracts';
import { db, scope } from '../planner/repository';
const defaults: PersonalProfile & PlannerPreferences = {
  displayName: null,
  email: null,
  language: 'en',
  defaultPriority: 'normal',
  defaultFilter: 'all',
  taskSort: 'newest',
  notificationsEnabled: true,
};
const select = {
  displayName: true,
  email: true,
  language: true,
  defaultPriority: true,
  defaultFilter: true,
  taskSort: true,
  notificationsEnabled: true,
};
type Account = typeof defaults;
export async function loadAccount(): Promise<Account> {
  return (await db.userPreference.findUnique({ where: scope, select })) ?? defaults;
}
export async function saveAccount(changes: Partial<Account>): Promise<Account> {
  return db.userPreference.upsert({
    where: scope,
    create: { ...changes, ...scope },
    update: changes,
    select,
  });
}
export const profile = ({ displayName, email, language }: Account): PersonalProfile => ({
  displayName,
  email,
  language,
});
export const preferences = ({
  language,
  defaultFilter,
  taskSort,
  notificationsEnabled,
  defaultPriority,
}: Account): PlannerPreferences => ({
  language,
  defaultFilter,
  taskSort,
  notificationsEnabled,
  defaultPriority,
});
