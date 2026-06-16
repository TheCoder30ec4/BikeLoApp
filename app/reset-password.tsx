import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, useColorScheme, ActivityIndicator } from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { MaterialIcons } from '@expo/vector-icons';

export default function ResetPasswordScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = (params.email as string) || '';

  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);

  const resetMutation = useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => {
      router.replace('/login');
    },
    onError: (err: any) => {
      if (err.status === 422) {
        err.json().then((body: any) => {
          setErrorMsg(body.detail?.[0]?.msg || 'Validation error');
        }).catch(() => setErrorMsg('Invalid format'));
      } else {
        setErrorMsg('Could not reset password. The code may be expired.');
      }
    }
  });

  const handleReset = () => {
    setErrorMsg('');
    if (!otp || !newPassword) {
      setErrorMsg('Please fill in all fields.');
      return;
    }
    resetMutation.mutate({ email, 'verify-otp': otp, new_password: newPassword });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text, fontFamily: Typography.headline }]}>Reset your password</Text>
          <Text style={[styles.subtitle, { color: theme.secondary }]}>
            Enter the 6-digit code sent to {email} and choose a new password.
          </Text>
          {errorMsg ? (
            <View style={[styles.errorBox, { backgroundColor: 'rgba(186,0,19,0.08)' }]}>
              <Text style={{ color: theme.primary, fontSize: 13, fontWeight: '600' }}>{errorMsg}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.secondary }]}>Reset code</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text, textAlign: 'center', letterSpacing: 8, fontWeight: '700' }]}
            placeholder="000000"
            placeholderTextColor={theme.secondary + '80'}
            value={otp}
            onChangeText={setOtp}
            keyboardType="number-pad"
            maxLength={6}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.secondary }]}>New password</Text>
          <View style={styles.passwordContainer}>
             <TextInput
               style={[styles.input, { flex: 1, backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
               placeholder="Enter new password"
               placeholderTextColor={theme.secondary + '80'}
               value={newPassword}
               onChangeText={setNewPassword}
               secureTextEntry={!passwordVisible}
             />
             <TouchableOpacity onPress={() => setPasswordVisible(!passwordVisible)} style={styles.eyeIcon}>
               <MaterialIcons name={passwordVisible ? "visibility-off" : "visibility"} size={20} color={theme.secondary} />
             </TouchableOpacity>
           </View>
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={handleReset} disabled={resetMutation.isPending}>
          <LinearGradient colors={[theme.primary, '#8B0010']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradientButton}>
            {resetMutation.isPending ? (
               <ActivityIndicator color="#fff" />
            ) : (
               <Text style={[styles.buttonText, { fontFamily: Typography.headline }]}>Update password</Text>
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
  errorBox: { padding: 14, borderRadius: 16, marginTop: 16 },
  inputGroup: { marginBottom: 24 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 4 },
  input: { borderRadius: 16, padding: 16, fontSize: 15 },
  passwordContainer: { flexDirection: 'row', alignItems: 'center' },
  eyeIcon: { position: 'absolute', right: 16 },
  submitButton: { marginTop: 8, borderRadius: 16, overflow: 'hidden' },
  gradientButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 18 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  backLink: { fontSize: 14, fontWeight: '600' },
});
