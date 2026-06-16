import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
} from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { ActivityIndicator } from 'react-native';

export default function SignupScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const signupMutation = useMutation({
    mutationFn: authApi.signup,
    onSuccess: () => {
      router.push({ pathname: '/verify-otp', params: { email } });
    },
    onError: (err: any) => {
      if (err.status === 422) {
        err.json().then((body: any) => {
          setErrorMsg(body.detail?.[0]?.msg || 'Validation error');
        }).catch(() => setErrorMsg('Invalid format'));
      } else {
        setErrorMsg('Registration failed. Please try again.');
      }
    }
  });

  const handleSignup = () => {
    setErrorMsg('');
    if (!termsAccepted) {
      setErrorMsg('Please accept the terms and conditions.');
      return;
    }
    if (!fullName || !email || !password || !phone) {
      setErrorMsg('Please fill in all fields.');
      return;
    }
    
    signupMutation.mutate({
      name: fullName,
      email,
      password,
      phone,
      role: 'user',
      status: 'active'
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={styles.heroSection}>
            <ImageBackground
              source={{ uri: 'https://images.unsplash.com/photo-1558981806-ec527ecb477c' }}
              style={styles.heroImage}
              imageStyle={{ opacity: 0.3 }}
            >
              <LinearGradient
                colors={['transparent', theme.background]}
                style={styles.heroOverlay}
              />
              <View style={styles.heroOverlayContent}>
                <Text style={[styles.heroTitle, { color: theme.primary, fontFamily: Typography.headline }]}>Ignite your passion</Text>
                <Text style={[styles.heroSubtitle, { color: theme.secondary }]}>
                  Join an elite community of riders and discover the machine of your dreams.
                </Text>
              </View>
            </ImageBackground>
          </View>

          <View style={[styles.formSection, { backgroundColor: theme.background }]}>
            <View style={styles.formContainer}>
              <View style={styles.headerRow}>
                <Text style={[styles.brandTitle, { color: theme.primary, fontFamily: Typography.headline }]}>Bike-lo</Text>
                <View style={[styles.brandLine, { backgroundColor: theme.primary }]} />
              </View>
              
              <View style={styles.header}>
                <Text style={[styles.title, { color: theme.text, fontFamily: Typography.headline }]}>Create your account</Text>
                {errorMsg ? (
                  <View style={[styles.errorBox, { backgroundColor: 'rgba(186,0,19,0.08)' }]}>
                    <Text style={{ color: theme.primary, fontSize: 13, fontWeight: '600' }}>
                      {errorMsg}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.secondary }]}>Full name</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                  placeholder="Enter your full name"
                  placeholderTextColor={theme.secondary + '80'}
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.secondary }]}>Email address</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                  placeholder="you@example.com"
                  placeholderTextColor={theme.secondary + '80'}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.secondary }]}>Phone number</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                  placeholder="+91 XXXXX XXXXX"
                  placeholderTextColor={theme.secondary + '80'}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.secondary }]}>Password</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={[styles.input, { flex: 1, backgroundColor: theme.surfaceContainerLow, color: theme.text }]}
                    placeholder="Create a password"
                    placeholderTextColor={theme.secondary + '80'}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!passwordVisible}
                  />
                  <TouchableOpacity onPress={() => setPasswordVisible(!passwordVisible)} style={styles.eyeIcon}>
                    <MaterialIcons name={passwordVisible ? "visibility-off" : "visibility"} size={20} color={theme.secondary} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.termsContainer}>
                <TouchableOpacity onPress={() => setTermsAccepted(!termsAccepted)} style={styles.checkbox}>
                  <MaterialIcons name={termsAccepted ? "check-box" : "check-box-outline-blank"} size={24} color={termsAccepted ? theme.primary : theme.secondary} />
                </TouchableOpacity>
                <Text style={[styles.termsText, { color: theme.secondary }]}>
                  I agree to the <Text style={[styles.termsLink, { color: theme.primary }]}>Terms of service</Text> and <Text style={[styles.termsLink, { color: theme.primary }]}>Privacy policy</Text>.
                </Text>
              </View>

              <TouchableOpacity 
                style={styles.submitButton} 
                onPress={handleSignup}
                disabled={signupMutation.isPending}
              >
                <LinearGradient
                  colors={[theme.primary, '#8B0010']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.gradientButton}
                >
                  {signupMutation.isPending ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={[styles.buttonText, { fontFamily: Typography.headline }]}>Create account</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.footer}>
                <Text style={[styles.footerText, { color: theme.secondary }]}>
                  Already have an account?{' '}
                </Text>
                <TouchableOpacity onPress={() => router.push('/login')}>
                  <Text style={[styles.linkBold, { color: theme.primary }]}>
                    Login here
                  </Text>
                </TouchableOpacity>
              </View>

            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, flexDirection: Platform.OS === 'web' ? 'row' : 'column' },
  heroSection: { flex: 1, backgroundColor: '#000', minHeight: 320, overflow: 'hidden' },
  heroImage: { flex: 1, justifyContent: 'center', padding: 28 },
  heroOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  heroOverlayContent: { zIndex: 10, marginTop: 40 },
  heroTitle: { fontSize: 44, fontWeight: '700', letterSpacing: -1, lineHeight: 50 },
  heroSubtitle: { fontSize: 15, marginTop: 16, lineHeight: 24, opacity: 0.8, maxWidth: 360 },
  formSection: { flex: 1.5, justifyContent: 'center', padding: 28 },
  formContainer: { maxWidth: 450, width: '100%', alignSelf: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 12 },
  brandTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  brandLine: { width: 28, height: 3, borderRadius: 2 },
  header: { marginBottom: 32 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 8 },
  errorBox: { padding: 14, borderRadius: 16, marginTop: 16 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 4 },
  input: { borderRadius: 16, padding: 16, fontSize: 15 },
  passwordContainer: { flexDirection: 'row', alignItems: 'center' },
  eyeIcon: { position: 'absolute', right: 16 },
  termsContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 32, marginTop: 12 },
  checkbox: { marginRight: 10 },
  termsText: { flex: 1, fontSize: 13, lineHeight: 20, fontWeight: '500' },
  termsLink: { fontWeight: '700' },
  submitButton: { borderRadius: 16, overflow: 'hidden' },
  gradientButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 18 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 40, alignItems: 'center' },
  footerText: { fontSize: 14, opacity: 0.6, fontWeight: '500' },
  linkBold: { fontSize: 14, fontWeight: '700' },
});
