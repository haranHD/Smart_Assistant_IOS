import {
  AESEncryptionKey,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
  getRandomBytesAsync,
} from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import * as Store from 'expo-secure-store';
import { getMobileConfig } from '@/config/env';
import { PinVault } from './pin';

const key = 'sna.phase3.v1';
const options = {
  keychainService: 'smart-note-assistant.auth.v1',
  keychainAccessible: Store.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
const marker = () => new File(Paths.document, 'sna-install-v1');
const bytes = (text: string) => new TextEncoder().encode(text);
export const vault = new PinVault(
  {
    async marker() {
      const file = marker();
      return file.exists ? file.text() : null;
    },
    async setMarker(value) {
      const file = marker();
      file.create();
      file.write(value);
    },
    read: () => Store.getItemAsync(key, options),
    write: (value) => Store.setItemAsync(key, value, options),
    remove: () => Store.deleteItemAsync(key, options),
    async random() {
      return Array.from(await getRandomBytesAsync(32), (v) => v.toString(16).padStart(2, '0')).join(
        '',
      );
    },
    async seal(raw, token, context) {
      const sealed = await aesEncryptAsync(bytes(token), await AESEncryptionKey.import(raw), {
        additionalData: bytes(context),
      });
      return sealed.combined('base64');
    },
    async open(raw, sealed, context) {
      const result = await aesDecryptAsync(
        AESSealedData.fromCombined(sealed),
        await AESEncryptionKey.import(raw),
        { additionalData: bytes(context) },
      );
      return new TextDecoder().decode(result);
    },
  },
  getMobileConfig().apiBaseUrl,
);
