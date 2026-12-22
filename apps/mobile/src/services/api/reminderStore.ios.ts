import Storage from 'expo-sqlite/kv-store';
const name = 'sna.expo-go.reminders.v1';
export const reminderStore = {
  read: () => Storage.getItemSync(name),
  write: (value: string) => Storage.setItemSync(name, value),
};
