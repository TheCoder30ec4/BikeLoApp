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
    iconLib: 'community' as const,
    title: 'Quick Valuation',
    desc: 'Get the best market price for your bike within minutes.',
  },
  {
    icon: 'cash-fast' as const,
    iconLib: 'community' as const,
    title: 'Instant Payment',
    desc: 'Fast and secure payment directly to your bank account.',
  },
  {
    icon: 'lifebuoy' as const,
    iconLib: 'community' as const,
    title: 'Full Support',
    desc: 'We handle all the paperwork and RC transfer for you.',
  },
];

export default function SellBikeScreen() {
  const { colors, scheme: colorScheme } = useTheme();
  const { status, requireAuth } = useAuth();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };

  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [owners, setOwners] = useState('1');
  const [insurance, setInsurance] = useState('No');
  const [finance, setFinance] = useState('No');
  const [rc, setRc] = useState('No');

  const router = useRouter();

  const handleSubmit = () => {
    Alert.alert(
      'Bike Listed',
      'Your bike has been submitted. Our experts will review it promptly.',
      [{ text: 'Great', onPress: () => router.push('/(tabs)/home') }]
    );
  };

  const resetForm = () => {
    setModel('');
    setYear('');
    setOwners('1');
    setInsurance('No');
    setFinance('No');
    setRc('No');
  };

  const ToggleChip = ({ value, onToggle }: { value: string; onToggle: () => void }) => (
    <TouchableOpacity
      style={[styles.toggleChip, { backgroundColor: value === 'Yes' ? theme.primary : theme.surfaceContainerLow }]}
      onPress={onToggle}
      activeOpacity={0.8}
    >
      <MaterialIcons
        name={value === 'Yes' ? 'check-circle' : 'radio-button-unchecked'}
        size={16}
        color={value === 'Yes' ? '#fff' : theme.secondary}
      />
      <Text style={[styles.toggleChipText, { color: value === 'Yes' ? '#fff' : theme.secondary }]}>
        {value}
      </Text>
    </TouchableOpacity>
  );

  if (status === 'guest') {
    return (
      <View style={[styles.container, { backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }]}>
        <Text style={{ color: theme.text, fontFamily: fonts.body, fontSize: 16 }}>Log in to sell your bike.</Text>
        <Button title="Log in" onPress={() => requireAuth('/(tabs)/sell')} />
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
              <Text style={[styles.badgeText, { color: theme.primary }]}>Sell your vehicle</Text>
            </View>
            <Text style={[styles.editorialTitle, { color: theme.text, fontFamily: fonts.display }]}>
              List it.{'\n'}Get paid.
            </Text>
            <Text style={[styles.editorialDesc, { color: theme.secondary }]}>
              Sell your bike, scooter or any two-wheeler. Reach thousands of verified buyers — we handle everything from valuation to transfer.
            </Text>
            <MaterialIcons name="payments" size={120} color={colorScheme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} style={styles.bgIcon} />
          </View>

          {/* Form Card */}
          <View style={[styles.formCard, { backgroundColor: theme.surfaceContainerLow, borderColor: theme.outlineVariant }]}>

            <View style={styles.formSectionHeader}>
              <LinearGradient colors={[theme.primary, '#8B0010']} style={styles.sectionAccent} />
              <Text style={[styles.formSectionTitle, { color: theme.text, fontFamily: fonts.display }]}>
                Bike details
              </Text>
            </View>

            {/* Model */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.secondary }]}>Model name</Text>
              <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceContainerHigh }]}>
                <MaterialIcons name="motorcycle" size={18} color={theme.secondary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  placeholder="e.g. Activa 6G, Classic 350"
                  placeholderTextColor={theme.secondary + '80'}
                  value={model}
                  onChangeText={setModel}
                />
              </View>
            </View>

            {/* Year & Owners */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: theme.secondary }]}>Year</Text>
                <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceContainerHigh }]}>
                  <MaterialIcons name="calendar-today" size={16} color={theme.secondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="2024"
                    placeholderTextColor={theme.secondary + '80'}
                    value={year}
                    onChangeText={setYear}
                    keyboardType="numeric"
                    maxLength={4}
                  />
                </View>
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: theme.secondary }]}>No. of owners</Text>
                <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceContainerHigh }]}>
                  <MaterialIcons name="person" size={16} color={theme.secondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="1"
                    placeholderTextColor={theme.secondary + '80'}
                    value={owners}
                    onChangeText={setOwners}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>

            {/* Documents */}
            <View style={[styles.docSection, { borderTopColor: theme.outlineVariant }]}>
              <Text style={[styles.docSectionTitle, { color: theme.secondary }]}>Documents available</Text>
              <View style={styles.docRow}>
                <View style={styles.docItem}>
                  <Text style={[styles.docLabel, { color: theme.text }]}>Insurance</Text>
                  <ToggleChip value={insurance} onToggle={() => setInsurance(p => p === 'No' ? 'Yes' : 'No')} />
                </View>
                <View style={styles.docItem}>
                  <Text style={[styles.docLabel, { color: theme.text }]}>Finance clear</Text>
                  <ToggleChip value={finance} onToggle={() => setFinance(p => p === 'No' ? 'Yes' : 'No')} />
                </View>
                <View style={styles.docItem}>
                  <Text style={[styles.docLabel, { color: theme.text }]}>Original RC</Text>
                  <ToggleChip value={rc} onToggle={() => setRc(p => p === 'No' ? 'Yes' : 'No')} />
                </View>
              </View>
            </View>

            {/* Actions */}
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.resetBtn, { backgroundColor: theme.surfaceContainerHigh }]} onPress={resetForm}>
                <Text style={[styles.resetBtnText, { color: theme.secondary }]}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtnWrapper} onPress={handleSubmit} activeOpacity={0.85}>
                <LinearGradient
                  colors={[theme.primary, '#8B0010']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={styles.submitBtn}
                >
                  <Text style={[styles.submitBtnText, { fontFamily: fonts.display }]}>List my bike</Text>
                  <MaterialIcons name="arrow-forward" size={18} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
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

  formCard: {
    borderRadius: 24, padding: 24, marginBottom: 24,
    borderWidth: 1,
  },
  formSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  sectionAccent: { width: 4, height: 24, borderRadius: 2 },
  formSectionTitle: { fontSize: 20, fontWeight: '700' },

  inputGroup: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13,
  },
  input: { flex: 1, fontSize: 15, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 12 },

  docSection: { borderTopWidth: 1, paddingTop: 20, marginTop: 4, marginBottom: 20 },
  docSectionTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 14 },
  docRow: { flexDirection: 'row', gap: 10 },
  docItem: { flex: 1, alignItems: 'center', gap: 8 },
  docLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  toggleChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10,
  },
  toggleChipText: { fontSize: 12, fontWeight: '700' },

  actionsRow: { flexDirection: 'row', gap: 12 },
  resetBtn: { paddingVertical: 15, paddingHorizontal: 20, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  resetBtnText: { fontSize: 14, fontWeight: '600' },
  submitBtnWrapper: { flex: 1, borderRadius: 14, overflow: 'hidden' },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15, gap: 8 },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  featuresRow: { flexDirection: 'row', gap: 12 },
  featureCard: { flex: 1, borderRadius: 18, padding: 16, alignItems: 'center', gap: 8 },
  featureIconWrap: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  featureTitle: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  featureDesc: { fontSize: 11, textAlign: 'center', lineHeight: 16, opacity: 0.8 },
});
