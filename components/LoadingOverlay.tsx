import React from 'react';
import { ActivityIndicator, StyleSheet, View, Modal } from 'react-native';
import { useLoading } from '@/contexts/LoadingContext';
import { BlurView } from 'expo-blur';

const LoadingOverlay = () => {
  const { isLoading } = useLoading();

  return (
    <Modal 
      transparent 
      animationType="fade" 
      visible={isLoading}
      statusBarTranslucent
    >
      <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill}>
        <View style={styles.container}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      </BlurView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default LoadingOverlay;
