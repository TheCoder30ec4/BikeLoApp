import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  useColorScheme,
  ActivityIndicator,
} from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
const LogoDark = require('@/assets/images/logo-dark.png');
const LogoLight = require('@/assets/images/logo-light.png');
import { LinearGradient } from 'expo-linear-gradient';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const { signIn } = useAuth();

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: async (data) => {
      await signIn(data.access_token, data.refresh_token);
    },
    onError: (err: any) => {
      if (err.status === 422) {
        err.json().then((body: any) => {
          setErrorMsg(body.detail?.[0]?.msg || 'Validation error');
        }).catch(() => setErrorMsg('Invalid format'));
      } else {
        setErrorMsg('Authentication failed. Please check your credentials.');
      }
    }
  });

  const handleLogin = () => {
    setErrorMsg('');
    if (!email || !password) {
      setErrorMsg('Email and password are required');
      return;
    }
    loginMutation.mutate({ email, password });
  };

  const inputBorder = (field: string) => ({
    borderColor: focusedField === field ? theme.primary : 'transparent',
    borderWidth: 1.5,
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: theme.surface }]}
    >
      <View style={styles.content}>
        {/* Hero Branding Section */}
        <View style={styles.heroSection}>
          <ImageBackground
            source={{ uri: 'https://images.unsplash.com/photo-1614165933388-9b1da09aa7ff' }}
            style={styles.heroImage}
            imageStyle={{ opacity: 0.2 }}
          >
            <LinearGradient colors={['transparent', theme.surface]} style={styles.heroOverlay} />
            <View style={styles.brandingBox}>
              <Image
                source={LogoDark}
                style={styles.brandLogo}
                resizeMode="contain"
              />
              <Text style={[styles.brandSubtitle, { color: theme.secondary }]}>
                Happiness Homedelivered
              </Text>
            </View>
          </ImageBackground>
        </View>

        {/* Form Section */}
        <View style={styles.formSection}>
          <View style={styles.formContainer}>

            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.text, fontFamily: Typography.headline }]}>
                Welcome back
              </Text>
              <Text style={[styles.subtitle, { color: theme.secondary }]}>
                Access the world's finest machines.
              </Text>

              {errorMsg ? (
                <View style={[styles.errorBox, { backgroundColor: theme.primary + '14', borderColor: theme.primary + '40' }]}>
                  <MaterialIcons name="error-outline" size={16} color={theme.primary} />
                  <Text style={[styles.errorText, { color: theme.primary }]}>{errorMsg}</Text>
                </View>
              ) : null}
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.secondary }]}>Email address</Text>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: theme.surfaceContainerLow },
                  inputBorder('email'),
                ]}
              >
                <MaterialIcons name="email" size={18} color={focusedField === 'email' ? theme.primary : theme.secondary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  placeholder="you@example.com"
                  placeholderTextColor={theme.secondary + '70'}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: theme.secondary }]}>Password</Text>
                <TouchableOpacity onPress={() => router.push('/forgot-password')}>
                  <Text style={[styles.forgotPassword, { color: theme.primary }]}>Forgot?</Text>
                </TouchableOpacity>
              </View>
              <View
                style={[
                  styles.inputWrapper,
                  { backgroundColor: theme.surfaceContainerLow },
                  inputBorder('password'),
                ]}
              >
                <MaterialIcons name="lock" size={18} color={focusedField === 'password' ? theme.primary : theme.secondary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  placeholder="Enter your password"
                  placeholderTextColor={theme.secondary + '70'}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                />
                <TouchableOpacity onPress={() => setShowPassword(p => !p)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={theme.secondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitButton, loginMutation.isPending && { opacity: 0.7 }]}
              onPress={handleLogin}
              disabled={loginMutation.isPending}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[theme.primary, '#8B0010']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                {loginMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={[styles.buttonText, { fontFamily: Typography.headline }]}>Login to account</Text>
                    <MaterialIcons name="arrow-forward" size={18} color="#fff" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: theme.secondary }]}>
                Don&apos;t have an account?{' '}
              </Text>
              <TouchableOpacity onPress={() => router.push('/signup')}>
                <Text style={[styles.linkBold, { color: theme.primary }]}>Register now</Text>
              </TouchableOpacity>
            </View>

          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, flexDirection: Platform.OS === 'web' ? 'row' : 'column' },
  heroSection: { flex: 1, backgroundColor: '#000', minHeight: 260, overflow: 'hidden' },
  heroImage: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  heroOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  brandingBox: { alignItems: 'center', zIndex: 10 },
  brandLogo: { width: 200, height: 100, marginBottom: 12 },
  brandSubtitle: { fontSize: 13, fontWeight: '500', opacity: 0.7 },
  formSection: { flex: 1.5, justifyContent: 'center', paddingHorizontal: 28, paddingVertical: 24 },
  formContainer: { maxWidth: 400, width: '100%', alignSelf: 'center' },
  header: { marginBottom: 32 },
  title: { fontSize: 26, fontWeight: '700', marginBottom: 8, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, lineHeight: 20, opacity: 0.7 },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 12, borderRadius: 14, marginTop: 16, borderWidth: 1,
  },
  errorText: { fontSize: 13, fontWeight: '600', flex: 1 },
  inputGroup: { marginBottom: 20 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 8 },
  forgotPassword: { fontSize: 13, fontWeight: '600' },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13,
  },
  input: { flex: 1, fontSize: 15, fontWeight: '400' },
  submitButton: { borderRadius: 14, overflow: 'hidden', marginTop: 4 },
  gradientButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 17, gap: 8 },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 32, alignItems: 'center' },
  footerText: { fontSize: 14, opacity: 0.7 },
  linkBold: { fontSize: 14, fontWeight: '700' },
});
