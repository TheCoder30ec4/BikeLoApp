import React from 'react';
import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { Ionicons, MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Typography, Colors } from '@/constants/theme';

export interface EditorialHeroProps {
  badgeText: string;
  badgeTextColor?: string;
  title: string;
  description: string;
  iconName: string;
  iconFamily?: 'Ionicons' | 'MaterialIcons' | 'MaterialCommunityIcons';
  surfaceContainerLowColor: string;
  primaryColor?: string;
  titleColor?: string;
  descriptionColor?: string;
}

export function EditorialHero({
  badgeText,
  badgeTextColor,
  title,
  description,
  iconName,
  iconFamily = 'Ionicons',
  surfaceContainerLowColor,
  primaryColor,
  titleColor,
  descriptionColor,
}: EditorialHeroProps) {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];

  const resolvedPrimary = primaryColor ?? theme.primary;
  const resolvedBadgeText = badgeTextColor ?? theme.primary;
  const resolvedTitle = titleColor ?? theme.text;
  const resolvedDesc = descriptionColor ?? theme.secondary;
  const iconColor = colorScheme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const badgeBorder = colorScheme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)';

  const renderIcon = () => {
    switch (iconFamily) {
      case 'MaterialIcons':
        return <MaterialIcons name={iconName as any} size={130} color={iconColor} style={styles.bgIcon} />;
      case 'MaterialCommunityIcons':
        return <MaterialCommunityIcons name={iconName as any} size={130} color={iconColor} style={styles.bgIcon} />;
      case 'Ionicons':
      default:
        return <Ionicons name={iconName as any} size={130} color={iconColor} style={styles.bgIcon} />;
    }
  };

  return (
    <View style={[styles.editorialCard, { backgroundColor: surfaceContainerLowColor }]}>
      <View style={styles.editorialTextContainer}>
        <View style={[styles.badgePill, { borderColor: resolvedPrimary + '40' }]}>
          <View style={[styles.badgeDot, { backgroundColor: resolvedPrimary }]} />
          <Text style={[styles.badge, { color: resolvedBadgeText }]}>{badgeText}</Text>
        </View>
        <Text style={[styles.editorialTitle, { color: resolvedTitle, fontFamily: Typography.headline }]}>
          {title}
        </Text>
        <Text style={[styles.editorialDesc, { color: resolvedDesc }]}>
          {description}
        </Text>
      </View>
      {renderIcon()}
    </View>
  );
}

const styles = StyleSheet.create({
  editorialCard: {
    borderRadius: 24,
    padding: 24,
    paddingTop: 28,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 20,
    marginTop: 12,
  },
  editorialTextContainer: { zIndex: 2 },
  badgePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 16,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  editorialTitle: {
    fontSize: 30,
    fontWeight: '700',
    marginBottom: 12,
    lineHeight: 34,
    letterSpacing: -0.5,
    maxWidth: '85%',
  },
  editorialDesc: {
    fontSize: 14,
    lineHeight: 21,
    maxWidth: '88%',
  },
  bgIcon: {
    position: 'absolute',
    right: -16,
    bottom: -24,
    zIndex: 1,
  },
});
