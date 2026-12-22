import { owner } from '@/services/api/session';
import { File, Paths } from 'expo-file-system';
import { getItemAsync, setItemAsync, deleteItemAsync } from 'expo-secure-store';
import * as Picker from 'expo-image-picker';
import { useQuery } from '@tanstack/react-query';
import { Platform } from 'react-native';
import { photoType } from './imageUtils';
const key = 'planner-avatar';
export const usePhoto = () =>
  useQuery({ queryKey: [key], queryFn: readPhoto, staleTime: Infinity });
async function readPhoto() {
  const key = 'planner-avatar-' + owner();
  if (Platform.OS === 'web') return localStorage.getItem(key);
  const name = await getItemAsync(key);
  if (!name) return null;
  const file = new File(Paths.document, name);
  return file.exists ? file.uri : null;
}
export async function pickPhoto() {
  if (Platform.OS !== 'web') {
    const permission = await Picker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw Error('galleryDenied');
  }
  const result = await Picker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.85,
  });
  if (result.canceled) return;
  const asset = result.assets[0]!;
  if ((asset.fileSize ?? 0) > 5242880) throw Error('invalidPhoto');
  if (Platform.OS === 'web') {
    const blob = asset.file ?? (await (await fetch(asset.uri)).blob());
    if (!photoType(new Uint8Array(await blob.arrayBuffer()))) throw Error('invalidPhoto');
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(Error('photoError'));
      reader.readAsDataURL(blob);
    });
  }
  const file = new File(asset.uri);
  if (file.size > 5242880 || !photoType(await file.bytes())) throw Error('invalidPhoto');
  return asset.uri;
}
export async function storePhoto(uri: string | null) {
  const key = 'planner-avatar-' + owner();
  if (Platform.OS === 'web') {
    if (uri) localStorage.setItem(key, uri);
    else localStorage.removeItem(key);
    return uri;
  }
  const old = await getItemAsync(key);
  let next: string | null = null;
  if (uri) {
    const source = new File(uri);
    const type = photoType(await source.bytes());
    if (!type) throw Error('invalidPhoto');
    const name = 'avatar-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + type;
    const target = new File(Paths.document, name);
    await source.copy(target);
    await setItemAsync(key, name);
    next = target.uri;
  } else await deleteItemAsync(key);
  if (old) {
    const file = new File(Paths.document, old);
    if (file.exists) await file.delete();
  }
  return next;
}
