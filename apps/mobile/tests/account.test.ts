vi.mock('@/services/api/session', () => ({ owner: () => 'synthetic-photo-owner' }));
import { it, vi, expect } from 'vitest';
import { initials, photoType } from '../src/features/profile/imageUtils';
import { sortTasks } from '../src/features/settings/taskDefaults';
import { resources } from '../src/localization';
import { profileFormSchema } from '@smart-note/validation';
import { pickPhoto, storePhoto } from '../src/features/profile/photo';
const mock = vi.hoisted(() => ({
  name: '',
  permission: true,
  files: new Set<string>(),
  picked: 'cache.jpg',
}));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('expo-secure-store', () => ({
  getItemAsync: async () => mock.name,
  setItemAsync: async (_: string, name: string) => {
    mock.name = name;
  },
  deleteItemAsync: async () => {
    mock.name = '';
  },
}));
vi.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: async () => ({ granted: mock.permission }),
  launchImageLibraryAsync: async () => ({ assets: [{ uri: mock.picked }] }),
}));
vi.mock('expo-file-system', () => ({
  Paths: { document: 'documents' },
  File: class {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    get exists() {
      return mock.files.has(this.uri);
    }
    bytes() {
      return new Uint8Array([255, 216, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    }
    copy(target: { uri: string }) {
      mock.files.add(target.uri);
    }
    delete() {
      mock.files.delete(this.uri);
    }
  },
}));
it('derives Latin and Tamil initials, validates Unicode names and localization parity', () => {
  expect(initials(' Alex Lee ')).toBe('AL');
  expect(initials('\u0bae\u0bc0\u0ba9\u0bbe')).toBe('\u0bae\u0bc0');
  expect(initials(null)).toBe('');
  expect(
    profileFormSchema.safeParse({
      displayName: '\u0ba4\u0bae\u0bbf\u0bb4\u0bcd',
      email: null,
      language: 'ta',
    }).success,
  ).toBe(true);
  expect(Object.keys(resources.en.translation.account)).toEqual(
    Object.keys(resources.ta.translation.account),
  );
});
it('checks file sizes, formats, permission and local photo lifecycle', async () => {
  expect(photoType(new Uint8Array(5242881))).toBeNull();
  expect(photoType(new Uint8Array(32))).toBeNull();
  expect(photoType(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]))).toBe('png');
  mock.permission = false;
  await expect(pickPhoto()).rejects.toThrow('galleryDenied');
  mock.permission = true;
  const selected = await pickPhoto();
  const saved = await storePhoto(selected!);
  expect(saved).toMatch(/^documents\/avatar-/);
  expect(mock.files.has(saved!)).toBe(true);
  await storePhoto(null);
  expect(mock.files.size).toBe(0);
  expect(mock.name).toBe('');
});
it('sorts without dropping recurring items or mutating server order', () => {
  const a = { id: 'a', title: 'B', priority: 'low' },
    b = { id: 'b', title: 'A', source: 'occurrence', priority: 'high' };
  const rows = [a, b];
  expect(sortTasks(rows, 'priority')).toEqual([b, a]);
  expect(sortTasks(rows, 'title')).toEqual([b, a]);
  expect(sortTasks(rows, 'newest')).toEqual([a, b]);
});
