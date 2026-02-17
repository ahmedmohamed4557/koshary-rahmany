import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import Colors from '@/constants/colors';

export default function IndexScreen() {
  const { user, isLoading, isDbConnected } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (!isDbConnected) {
      router.replace('/db-settings');
    } else if (!user) {
      router.replace('/login');
    } else {
      router.replace('/(main)/dashboard');
    }
  }, [isLoading, isDbConnected, user]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
});
