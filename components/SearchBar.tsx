import React from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  surfaceContainerLowColor: string;
  textColor: string;
  secondaryColor: string;
  primaryColor?: string;
  onFilterPress?: () => void;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder,
  surfaceContainerLowColor,
  textColor,
  secondaryColor,
  primaryColor = '#1e1e1e',
  onFilterPress
}: SearchBarProps) {
  return (
    <View style={styles.searchContainer}>
      <View style={[styles.searchInputWrapper, { backgroundColor: surfaceContainerLowColor }]}>
        <Ionicons name="search" size={20} color={secondaryColor} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, { color: textColor }]}
          placeholder={placeholder}
          placeholderTextColor={secondaryColor}
          value={value}
          onChangeText={onChangeText}
        />
      </View>
      {onFilterPress && (
        <TouchableOpacity onPress={onFilterPress}>
          <LinearGradient
            colors={[primaryColor, '#8B0010']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.filterBtn}
          >
            <Ionicons name="options" size={20} color="#fff" />
            <Text style={[styles.filterText, { color: '#fff' }]}>Filters</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: 16,
    minHeight: 52,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 16,
    gap: 8,
  },
  filterText: {
    fontWeight: '700',
    fontSize: 15,
  },
});
