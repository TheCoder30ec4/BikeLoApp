import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, useColorScheme, ActivityIndicator } from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { MaterialIcons } from '@expo/vector-icons';

export default function ForgotPasswordScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const forgotMutation = useMutation({
    mutationFn: authApi.forgotPassword,
    onSuccess: () => {
      router.push({ pathname: '/reset-password', params: { email } });
    },
    onError: (err: any) => {
      if (err.status === 422) {
        err.json().then((body: any) => {
          setErrorMsg(body.detail?.[0]?.msg || 'Validation error');
        }).catch(() => setErrorMsg('Invalid format'));
      } else {
        setErrorMsg('Could not send recovery email. Please try again.');
      }
    }
  });

  const handleDispatch = () => {
    setErrorMsg('');
    if (!email) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    forgotMutation.mutate({ email });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.container, { backgroundColor: theme.surface }]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text, fontFamily: Typography.headline }]}>Recover your account</Text>
          <Text style={[styles.subtitle, { color: theme.secondary }]}>
            Enter your email and we&apos;ll send you a code to reset your password.
          </Text>
          {errorMsg ? (
            <View style={[styles.errorBox, { backgroundColor: 'rgba(186,0,19,0.08)' }]}>
              <Text style={{ color: theme.primary, fontSize: 13, fontWeight: '600' }}>{errorMsg}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.secondary }]}>Email address</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
            placeholder="you@example.com"
            placeholderTextColor={theme.secondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={handleDispatch} disabled={forgotMutation.isPending}>
          <LinearGradient colors={[theme.primary, '#8B0010']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradientButton}>
            {forgotMutation.isPending ? (
               <ActivityIndicator color="#fff" />
            ) : (
               <Text style={[styles.buttonText, { fontFamily: Typography.headline }]}>Send reset code</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
        
        <TouchableOpacity style={{ marginTop: 32, alignSelf: 'center' }} onPress={() => router.replace('/login')}>
          <Text style={[styles.backLink, { color: theme.secondary }]}>← Back to login</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', padding: 28, maxWidth: 400, width: '100%', alignSelf: 'center' },
  header: { marginBottom: 36 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 10 },
  subtitle: { fontSize: 14, lineHeight: 21, opacity: 0.7 },
  errorBox: { padding: 14, borderRadius: 12, marginTop: 16 },
  inputGroup: { marginBottom: 24 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  input: { borderRadius: 14, padding: 16, fontSize: 15 },
  submitButton: { marginTop: 8, borderRadius: 14, overflow: 'hidden' },
  gradientButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 18 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  backLink: { fontSize: 14, fontWeight: '600' },
});
