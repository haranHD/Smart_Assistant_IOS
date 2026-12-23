import { lightColors } from '@/theme/colors';
import * as Apple from 'expo-apple-authentication';
import { useState, useEffect } from 'react';
import { Text } from 'react-native';
import { nonce, signIn } from '@/services/api/session';
import type { Props } from './Login';
export default function Login({ ta, busy, run }: Props) {
  const [available, set] = useState<boolean>();
  useEffect(() => {
    void Apple.isAvailableAsync()
      .then(set)
      .catch(() => set(false));
  }, []);
  async function login() {
    const result = await Apple.signInAsync({
      nonce: await nonce(),
      requestedScopes: [Apple.AppleAuthenticationScope.EMAIL],
    });
    if (!result.identityToken) throw Error('No identity');
    await signIn(result.identityToken);
  }
  if (!available)
    return (
      <Text style={{ color: lightColors.textPrimary }}>
        {available === false
          ? ta
            ? 'ஆப்பிள் உள்நுழைவு கிடைக்கவில்லை'
            : 'Apple sign-in unavailable'
          : ''}
      </Text>
    );
  return (
    <Apple.AppleAuthenticationButton
      buttonType={Apple.AppleAuthenticationButtonType.SIGN_IN}
      buttonStyle={Apple.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={14}
      style={{ width: '100%', height: 52 }}
      onPress={() => {
        if (!busy) run(login);
      }}
    />
  );
}
