import { isAxiosError } from 'axios';

const messages = {
  https: [
    'Apple sign-in requires an HTTPS API. Ask the developer to update the server address.',
    'ஆப்பிள் உள்நுழைவுக்கு HTTPS சேவையக முகவரி தேவை.',
  ],
  timeout: ['Sign-in timed out. Please try again.', 'உள்நுழைவுக்கான நேரம் முடிந்தது. மீண்டும் முயலவும்.'],
  offline: [
    'Can’t reach the sign-in service. Please try again.',
    'உள்நுழைவு சேவையை அணுக முடியவில்லை. மீண்டும் முயலவும்.',
  ],
  denied: [
    'This device is not allowed by the test server. Check its Wi-Fi address.',
    'இந்தச் சாதனத்திற்கு அனுமதி இல்லை. வைஃபை முகவரியைச் சரிபார்க்கவும்.',
  ],
  unavailable: [
    'Sign-in is temporarily unavailable. Please try again shortly.',
    'உள்நுழைவு சேவை கிடைக்கவில்லை. சிறிது நேரம் கழித்து முயலவும்.',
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
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return 'timeout';
    switch (error.response?.status) {
      case undefined:
        return 'offline';
      case 403:
        return 'denied';
      case 401:
        return 'rejected';
      case 429:
        return 'limit';
      case 500:
      case 503:
        return 'unavailable';
    }
  }
  return 'fallback';
}
export function signInMessage(kind: keyof typeof messages, ta: boolean, localWeb = false) {
  if (localWeb && kind === 'offline') {
    return ta
      ? 'சோதனைச் சேவையகத்தை அணுக முடியவில்லை. திட்டக் கோப்பகத்தில் pnpm.cmd web:test-api இயக்கி, சாளரத்தைத் திறந்து வைத்திருக்கவும். குறியீட்டை மீண்டும் ஒட்டவும்.'
      : 'Cannot reach the local test server. Run pnpm.cmd web:test-api from the project folder, keep it running, then paste the code again.';
  }
  return messages[kind][ta ? 1 : 0];
}
