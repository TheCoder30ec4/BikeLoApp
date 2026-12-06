import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme, fonts } from '@/src/theme';
import { useAuth } from '@/src/contexts/AuthContext';
import { Button } from '@/src/components/ui';
import { LinearGradient } from 'expo-linear-gradient';

const FEATURES = [
  {
    icon: 'lightning-bolt-outline' as const,
    title: 'Quick Approval',
    desc: 'Policy approved within hours, not days.',
  },
  {
    icon: 'cash-multiple' as const,
    title: 'Best Premiums',
    desc: 'Competitive rates through top-tier partnerships.',
  },
  {
    icon: 'lifebuoy' as const,
    title: 'Full Support',
    desc: 'Dedicated help for all claims and queries.',
  },
];

export default function InsuranceScreen() {
  const { colors, scheme: colorScheme } = useTheme();
  const { status, requireAuth } = useAuth();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };

  const [bikeType, setBikeType] = useState<'New Vehicle' | 'Used Vehicle'>('Used Vehicle');
  const [brand, setBrand] = useState('');
  const [year, setYear] = useState('');
  const [model, setModel] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [exShowroomPrice, setExShowroomPrice] = useState('');

  const router = useRouter();

  const handleSubmit = () => {
    Alert.alert(
      'Application Submitted',
      'Your insurance application has been submitted. Our team will contact you shortly.',
      [{ text: 'Great', onPress: () => router.push('/(tabs)/home') }]
    );
  };

  if (status === 'guest') {
    return (
      <View style={[styles.container, { backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }]}>
        <Text style={{ color: theme.text, fontFamily: fonts.body, fontSize: 16 }}>Log in to request insurance.</Text>
        <Button title="Log in" onPress={() => requireAuth('/(tabs)/insurance')} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

          {/* Editorial Header */}
          <View style={[styles.editorialCard, { backgroundColor: theme.surfaceContainerLow }]}>
            <View style={styles.badgePill}>
              <View style={[styles.badgeDot, { backgroundColor: theme.primary }]} />
              <Text style={[styles.badgeText, { color: theme.primary }]}>2-wheeler & 4-wheeler</Text>
            </View>
            <Text style={[styles.editorialTitle, { color: theme.text, fontFamily: fonts.display }]}>
              Insurance for{'\n'}every vehicle.
            </Text>
            <Text style={[styles.editorialDesc, { color: theme.secondary }]}>
              Comprehensive insurance for all your two-wheelers and four-wheelers. Best premiums, fast approvals, full claim support.
            </Text>
            <MaterialIcons name="verified-user" size={120} color={colorScheme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} style={styles.bgIcon} />
          </View>

          {/* Form Card */}
          <View style={[styles.formCard, { backgroundColor: theme.surfaceContainerLow, borderColor: theme.outlineVariant }]}>

            <View style={styles.formSectionHeader}>
              <LinearGradient colors={[theme.primary, '#8B0010']} style={styles.sectionAccent} />
              <Text style={[styles.formSectionTitle, { color: theme.text, fontFamily: fonts.display }]}>
                Vehicle details
              </Text>
            </View>

            {/* Bike Type Toggle */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.secondary }]}>Vehicle type</Text>
              <View style={[styles.typeToggleRow, { backgroundColor: theme.surfaceContainerHigh, borderRadius: 14 }]}>
                {(['New Vehicle', 'Used Vehicle'] as const).map(type => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeBtn,
                      bikeType === type && { backgroundColor: theme.primary },
                    ]}
                    onPress={() => setBikeType(type)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.typeBtnText, { color: bikeType === type ? '#fff' : theme.secondary }]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Brand & Year */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: theme.secondary }]}>Brand</Text>
                <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceContainerHigh }]}>
                  <MaterialIcons name="motorcycle" size={16} color={theme.secondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="Honda, Hero…"
                    placeholderTextColor={theme.secondary + '80'}
                    value={brand}
                    onChangeText={setBrand}
                  />
                </View>
              </View>
              <View style={[styles.inputGroup, { flex: 0.6 }]}>
                <Text style={[styles.label, { color: theme.secondary }]}>Year</Text>
                <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceContainerHigh }]}>
                  <MaterialIcons name="calendar-today" size={16} color={theme.secondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="YYYY"
                    placeholderTextColor={theme.secondary + '80'}
                    value={year}
                    onChangeText={setYear}
                    keyboardType="numeric"
                    maxLength={4}
                  />
                </View>
              </View>
            </View>

            {/* Model */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.secondary }]}>Model</Text>
              <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceContainerHigh }]}>
                <MaterialIcons name="directions-bike" size={16} color={theme.secondary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  placeholder="e.g. Activa, MT-15, Classic 350"
                  placeholderTextColor={theme.secondary + '80'}
                  value={model}
                  onChangeText={setModel}
                />
              </View>
            </View>

            {/* Conditional Fields */}
            {bikeType === 'Used Vehicle' ? (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.secondary }]}>Registration number</Text>
                <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceContainerHigh }]}>
                  <MaterialIcons name="badge" size={16} color={theme.secondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="e.g. KA-01-HQ-9999"
                    placeholderTextColor={theme.secondary + '80'}
                    value={regNumber}
                    onChangeText={setRegNumber}
                    autoCapitalize="characters"
                  />
                </View>
              </View>
            ) : (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.secondary }]}>Ex-showroom price (₹)</Text>
                <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceContainerHigh }]}>
                  <MaterialIcons name="currency-rupee" size={16} color={theme.secondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="e.g. 95000"
                    placeholderTextColor={theme.secondary + '80'}
                    value={exShowroomPrice}
                    onChangeText={setExShowroomPrice}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            )}

            {/* Upload Box */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.secondary }]}>
                {bikeType === 'Used Vehicle' ? 'Upload RC card' : 'Upload invoice'}
              </Text>
              <TouchableOpacity
                style={[styles.uploadBox, { backgroundColor: theme.surfaceContainerHigh, borderColor: theme.primary + '50' }]}
                activeOpacity={0.7}
              >
                <MaterialIcons name="cloud-upload" size={28} color={theme.primary} />
                <Text style={[styles.uploadTitle, { color: theme.text }]}>Tap to upload</Text>
                <Text style={[styles.uploadSub, { color: theme.secondary }]}>PDF, JPG or PNG — max 10 MB</Text>
              </TouchableOpacity>
            </View>

            {/* Submit */}
            <TouchableOpacity style={styles.submitBtnWrapper} onPress={handleSubmit} activeOpacity={0.85}>
              <LinearGradient
                colors={[theme.primary, '#8B0010']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.submitBtn}
              >
                <Text style={[styles.submitBtnText, { fontFamily: fonts.display }]}>Submit application</Text>
                <MaterialCommunityIcons name="send" size={18} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Features */}
          <View style={styles.featuresRow}>
            {FEATURES.map((f, i) => (
              <View key={i} style={[styles.featureCard, { backgroundColor: theme.surfaceContainerLow }]}>
                <View style={[styles.featureIconWrap, { backgroundColor: theme.primary + '18' }]}>
                  <MaterialCommunityIcons name={f.icon} size={22} color={theme.primary} />
                </View>
                <Text style={[styles.featureTitle, { color: theme.text }]}>{f.title}</Text>
                <Text style={[styles.featureDesc, { color: theme.secondary }]}>{f.desc}</Text>
              </View>
            ))}
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 120, paddingTop: 12 },

  editorialCard: {
    borderRadius: 24, padding: 24, paddingTop: 28,
    overflow: 'hidden', position: 'relative', marginBottom: 20,
  },
  badgePill: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  editorialTitle: { fontSize: 34, fontWeight: '700', lineHeight: 40, letterSpacing: -0.8, marginBottom: 10 },
  editorialDesc: { fontSize: 14, lineHeight: 21, maxWidth: '88%' },
  bgIcon: { position: 'absolute', right: -16, bottom: -20, zIndex: 1 },

  formCard: { borderRadius: 24, padding: 24, marginBottom: 24, borderWidth: 1 },
  formSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  sectionAccent: { width: 4, height: 24, borderRadius: 2 },
  formSectionTitle: { fontSize: 20, fontWeight: '700' },

  typeToggleRow: { flexDirection: 'row', padding: 4 },
  typeBtn: { flex: 1, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  typeBtnText: { fontSize: 13, fontWeight: '600' },

  row: { flexDirection: 'row', gap: 12 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13,
  },
  input: { flex: 1, fontSize: 15, fontWeight: '500' },

  uploadBox: {
    borderWidth: 1, borderStyle: 'dashed', borderRadius: 16,
    paddingVertical: 28, alignItems: 'center', gap: 6,
  },
  uploadTitle: { fontSize: 14, fontWeight: '700' },
  uploadSub: { fontSize: 12, opacity: 0.65 },

  submitBtnWrapper: { borderRadius: 14, overflow: 'hidden', marginTop: 4 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: 10 },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  featuresRow: { flexDirection: 'row', gap: 12 },
  featureCard: { flex: 1, borderRadius: 18, padding: 14, alignItems: 'center', gap: 8 },
  featureIconWrap: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 2 },
  featureTitle: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  featureDesc: { fontSize: 10, textAlign: 'center', lineHeight: 15, opacity: 0.8 },
});
