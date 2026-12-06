import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { useTheme } from '@/src/theme';
import { MaterialIcons, Feather, Ionicons } from '@expo/vector-icons';
import type { AdminUserCreateBody, AdminUserUpdateBody, Role, User, UserStatus } from '@/src/api/types';

export type UserFormValues = AdminUserCreateBody | AdminUserUpdateBody;

interface UserFormProps {
  initialData?: User | null;
  onSubmit: (data: UserFormValues) => void;
  isLoading: boolean;
  onCancel: () => void;
  isEdit?: boolean;
}

export default function UserForm({ initialData, onSubmit, isLoading, onCancel, isEdit }: UserFormProps) {
  const { colors } = useTheme();
  const theme = {
    background: colors.bg, surface: colors.surface, text: colors.text, secondary: colors.muted,
    primary: colors.primary, error: colors.danger, outlineVariant: colors.line,
    surfaceContainerLow: colors.surface2, surfaceContainerHigh: colors.surface2,
    surfaceContainerHighest: colors.line, primaryContainer: colors.primary, tertiary: colors.accentText,
  };

  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    email: initialData?.email || '',
    password: '', // Only for creation usually
    phone: initialData?.phone || '',
    role: (initialData?.role ?? 'user') as Role,
    status: (initialData?.status ?? 'active') as UserStatus,
  });

  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);

  const roles: { label: string; value: Role }[] = [
    { label: 'Standard Agent', value: 'user' },
    { label: 'Platform Admin', value: 'admin' },
  ];

  const statuses: { label: string; value: UserStatus }[] = [
    { label: 'Active Entry', value: 'active' },
    { label: 'Access Revoked', value: 'inactive' },
  ];

  const currentRoleLabel = roles.find(r => r.value === formData.role)?.label || formData.role;
  const currentStatusLabel = statuses.find(s => s.value === formData.status)?.label || formData.status;

  const handleSubmit = () => {
    if (!formData.name || !formData.email || !formData.phone) {
      Alert.alert('Incomplete Data', 'Please fill in all required operational nodes.');
      return;
    }
    if (!isEdit && !formData.password) {
      Alert.alert('Security Hash Missing', 'An Access Key (Password) is required for new personnel.');
      return;
    }

    if (isEdit) {
      onSubmit({ name: formData.name, phone: formData.phone, role: formData.role, status: formData.status });
      return;
    }
    onSubmit(formData);
  };

  const renderInput = (label: string, value: string, onChange: (t: string) => void, placeholder: string, secure = false, keyboardText = 'default', editable = true) => (
    <View style={styles.inputContainer}>
      <Text style={[styles.label, { color: theme.secondary }]}>{label}</Text>
      <TextInput
        style={[styles.input, { backgroundColor: 'rgba(255,255,255,0.05)', color: theme.text, borderColor: 'rgba(255,255,255,0.1)' }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.secondary + '60'}
        secureTextEntry={secure}
        editable={editable}
        keyboardType={keyboardText as any}
      />
    </View>
  );

  return (
    <View style={[styles.modalContent, { backgroundColor: '#1A1A1A' }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          {isEdit ? 'Modify Personnel Record' : 'Initialize New Personnel Profile'}
        </Text>
        <TouchableOpacity onPress={onCancel}>
          <Ionicons name="close" size={24} color={theme.secondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.formGrid}>
        <View style={styles.row}>
          {renderInput('Full Operational Name', formData.name, (val) => setFormData({...formData, name: val}), 'Ex: John Doe')}
          {renderInput('Contact Identifier (Email)', formData.email, (val) => setFormData({...formData, email: val}), 'johndoe@example.com', false, 'email-address', !isEdit)}
        </View>

        <View style={styles.row}>
          {!isEdit ? (
            renderInput('Access Key (Password)', formData.password, (val) => setFormData({...formData, password: val}), '********', true)
          ) : (
             <View style={styles.inputContainer}>
                <Text style={[styles.label, { color: theme.secondary }]}>Access Key (Encrypted)</Text>
                <View style={[styles.input, styles.disabledInput, { backgroundColor: 'rgba(255,255,255,0.02)', borderColor: 'rgba(255,255,255,0.05)' }]}>
                  <Text style={{ color: theme.secondary + '80' }}>••••••••••••</Text>
                  <Feather name="lock" size={14} color={theme.secondary + '40'} />
                </View>
             </View>
          )}
          {renderInput('Direct Secondary Node (Phone)', formData.phone, (val) => setFormData({...formData, phone: val}), '+91 XXXXX XXXXX', false, 'phone-pad')}
        </View>

        <View style={styles.row}>
          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: theme.secondary }]}>Clearance Level (Role)</Text>
            <TouchableOpacity 
              style={[styles.input, styles.pickerInput, { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)' }]}
              onPress={() => setShowRoleMenu(true)}
            >
              <Text style={{ color: theme.text }}>{currentRoleLabel}</Text>
              <MaterialIcons name="keyboard-arrow-down" size={20} color={theme.secondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: theme.secondary }]}>Initial Activation Status</Text>
            <TouchableOpacity 
              style={[styles.input, styles.pickerInput, { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)' }]}
              onPress={() => setShowStatusMenu(true)}
            >
              <Text style={{ color: theme.text }}>{currentStatusLabel}</Text>
              <MaterialIcons name="keyboard-arrow-down" size={20} color={theme.secondary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <TouchableOpacity 
        style={[styles.submitBtn, { backgroundColor: theme.primary }]}
        onPress={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Ionicons name="checkmark-circle-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.submitText}>{isEdit ? 'Update Personnel Record' : 'Finalize Personnel Record'}</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Role Picker */}
      <Modal visible={showRoleMenu} transparent animationType="fade">
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowRoleMenu(false)}>
          <View style={[styles.dropdown, { backgroundColor: theme.surfaceContainerHigh }]}>
            {roles.map(r => (
              <TouchableOpacity 
                key={r.value} 
                style={styles.dropdownItem} 
                onPress={() => { setFormData({...formData, role: r.value}); setShowRoleMenu(false); }}
              >
                <Text style={{ color: theme.text, fontSize: 16 }}>{r.label}</Text>
                {formData.role === r.value && <MaterialIcons name="check" size={20} color={theme.primary} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Status Picker */}
      <Modal visible={showStatusMenu} transparent animationType="fade">
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowStatusMenu(false)}>
          <View style={[styles.dropdown, { backgroundColor: theme.surfaceContainerHigh }]}>
            {statuses.map(s => (
              <TouchableOpacity 
                key={s.value} 
                style={styles.dropdownItem} 
                onPress={() => { setFormData({...formData, status: s.value}); setShowStatusMenu(false); }}
              >
                <Text style={{ color: theme.text, fontSize: 16 }}>{s.label}</Text>
                {formData.status === s.value && <MaterialIcons name="check" size={20} color={theme.primary} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  modalContent: {
    padding: 32,
    borderRadius: 24,
    width: '100%',
    maxWidth: 700,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  formGrid: {
    gap: 20,
    marginBottom: 40,
  },
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  inputContainer: {
    flex: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 4,
  },
  input: {
    height: 52,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    borderWidth: 1,
  },
  disabledInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  submitBtn: {
    height: 56,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dropdown: {
    width: '80%',
    borderRadius: 16,
    padding: 8,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
  },
});
