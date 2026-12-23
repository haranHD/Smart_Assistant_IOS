import { lightColors } from '@/theme/colors';
import { Text, TextInput, Pressable } from 'react-native';
import { useState } from 'react';
import { isAxiosError } from 'axios';
import { signInTest } from '@/services/api/session';
import type { Props } from './Login';
export default function Login({ ta, busy, run }: Props) {
  const [account, set] = useState('alpha');
  const [code, update] = useState('');
  const [rejected, setRejected] = useState(false);
  const ready = !busy && /^[a-f0-9]{64}$/.test(code);
  if (!__DEV__) return <Text style={{ color: lightColors.textPrimary }}>{ta ? 'ஐபோனில் திறக்கவும்' : 'Open on iOS'}</Text>;
  const label = ta ? 'சோதனை அணுகல் குறியீடு' : 'Test access code';
  return (
    <>
      {['alpha', 'beta'].map((name) => (
        <Pressable
          key={name}
          accessibilityRole="radio"
          accessibilityState={{ checked: account === name }}
          style={{ padding: 14 }}
          disabled={busy}
          onPress={() => {
            if (name !== account) {
              set(name);
              update('');
              setRejected(false);
            }
          }}
        >
          <Text style={{ color: lightColors.textPrimary }}>
            {account === name ? '●' : '○'} {name}
          </Text>
        </Pressable>
      ))}
      <Text style={{ color: lightColors.textPrimary, textAlign: 'center' }} selectable>
        {ta
          ? `டெர்மினலில் pnpm.cmd web:${account} இயக்கி, நகலெடுத்த குறியீட்டை இங்கே ஒட்டவும்.`
          : `Run pnpm.cmd web:${account} in the terminal, then paste the copied code here.`}
      </Text>
      <TextInput
        secureTextEntry
        autoCapitalize="none"
        autoComplete="off"
        accessibilityLabel={label}
        placeholderTextColor={lightColors.textSecondary}
        placeholder={label}
        value={code}
        editable={!busy}
        onChangeText={(value) => {
          update(value.trim());
          setRejected(false);
        }}
        style={{
          color: lightColors.textPrimary,
          padding: 14,
          borderRadius: 12,
          borderColor: lightColors.border,
          borderWidth: 1,
          width: '100%',
        }}
      />
      {rejected || (code && !ready) ? (
        <Text accessibilityRole="alert" style={{ color: lightColors.authError }}>
          {ta
            ? `${account} கணக்கின் 64 எழுத்துக் குறியீட்டை மீண்டும் நகலெடுத்து ஒட்டவும்.`
            : `Copy the full 64-character code for ${account} and paste it again.`}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        style={{
          padding: 16,
          backgroundColor: lightColors.primary,
          borderRadius: 12,
          opacity: ready ? 1 : 0.6,
        }}
        disabled={!ready}
        onPress={() =>
          run(async () => {
            update('');
            try {
              await signInTest(account, code);
            } catch (error) {
              if (!isAxiosError(error) || error.response?.status !== 401) throw error;
              setRejected(true);
            }
          })
        }
      >
        <Text style={{ color: lightColors.white }}>{ta ? 'சோதனை உள்நுழைவு' : 'Local test sign-in'}</Text>
      </Pressable>
    </>
  );
}
