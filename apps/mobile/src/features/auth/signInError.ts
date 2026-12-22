import { isAxiosError } from 'axios';

const messages = {
  https: [
    'Apple sign-in requires an HTTPS API. Ask the developer to update the server address.',
    'ஆப்பிள் உள்நுழைவுக்கு HTTPS சேவையக முகவரி தேவை.',
  ],
  offline: [
    'Cannot reach the sign-in server. Check Wi-Fi and the server certificate.',
    'உள்நுழைவு சேவையகத்தை அணுக முடியவில்லை. வைஃபை இணைப்பையும் சான்றிதழையும் சரிபார்க்கவும்.',
  ],
  denied: [
    'This device is not allowed by the test server. Check its Wi-Fi address.',
    'இந்தச் சாதனத்திற்கு அனுமதி இல்லை. வைஃபை முகவரியைச் சரிபார்க்கவும்.',
  ],
  unavailable: [
    'Sign-in service unavailable. Check the API, Apple configuration and database.',
    'உள்நுழைவு சேவை கிடைக்கவில்லை. சேவையக அமைப்பைச் சரிபார்க்கவும்.',
  ],
  rejected: [
    'Apple verification failed. Try again with the same Apple account.',
    'ஆப்பிள் சரிபார்ப்பு தோல்வியடைந்தது. அதே ஆப்பிள் கணக்கில் மீண்டும் முயலவும்.',
  ],
  limit: [
    'Too many requests. Wait a minute before retrying.',
    'ஒரு நிமிடம் காத்திருந்து மீண்டும் முயலவும்.',
  ],
  fallback: ['Unable to sign in. Please try again.', 'உள்நுழைய முடியவில்லை. மீண்டும் முயலவும்.'],
};
export function signInError(error: unknown) {
  if (error instanceof Error && error.message === 'HTTPS required') return 'https';
  if (isAxiosError(error)) {
    switch (error.response?.status) {
      case undefined:
        return 'offline';
      case 403:
        return 'denied';
      case 401:
        return 'rejected';
      case 429:
        return 'limit';
      case 503:
        return 'unavailable';
    }
  }
  return 'fallback';
}
export function signInMessage(kind: keyof typeof messages, ta: boolean) {
  return messages[kind][ta ? 1 : 0];
}
