import React from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ScrollView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { ROLE_NAMES_AR } from '@shared/schema';
import { disconnectSocket } from '@/lib/socket';
import Colors from '@/constants/colors';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout, isDbConnected } = useAuth();
  const roleId = user?.RoleID || 7;
  const isAdmin = roleId === 1;
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  async function handleLogout() {
    Alert.alert('تسجيل خروج', 'هل تريد تسجيل الخروج؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'خروج', style: 'destructive', onPress: async () => {
          disconnectSocket();
          await logout();
          router.replace('/login');
        }
      },
    ]);
  }

  const menuItems = [
    ...(isAdmin ? [{
      icon: 'server-outline',
      label: 'إعدادات قاعدة البيانات',
      subtitle: isDbConnected ? 'متصل' : 'غير متصل',
      color: Colors.info,
      onPress: () => router.push('/db-settings'),
    }] : []),
    {
      icon: 'person-circle-outline',
      label: 'معلومات الحساب',
      subtitle: user?.Username || '',
      color: Colors.primary,
      onPress: () => {},
    },
    {
      icon: 'shield-checkmark-outline',
      label: 'الصلاحية',
      subtitle: ROLE_NAMES_AR[roleId] || '',
      color: Colors.accent,
      onPress: () => {},
    },
    ...(user?.BranchName ? [{
      icon: 'location-outline',
      label: 'الفرع',
      subtitle: user.BranchName,
      color: Colors.secondary,
      onPress: () => {},
    }] : []),
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>الإعدادات</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}>
        <View style={styles.profileCard}>
          <View style={styles.profileAvatar}>
            <Ionicons name="person" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.profileName}>{user?.FullName || 'المستخدم'}</Text>
          <Text style={styles.profileRole}>{ROLE_NAMES_AR[roleId]}</Text>
        </View>

        <View style={styles.menuCard}>
          {menuItems.map((item, index) => (
            <Pressable
              key={index}
              style={({ pressed }) => [styles.menuItem, pressed && { opacity: 0.7 }, index < menuItems.length - 1 && styles.menuItemBorder]}
              onPress={item.onPress}
            >
              <View style={[styles.menuIcon, { backgroundColor: item.color + '15' }]}>
                <Ionicons name={item.icon as any} size={22} color={item.color} />
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                {item.subtitle ? <Text style={styles.menuSubtitle}>{item.subtitle}</Text> : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </Pressable>
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.8 }]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          <Text style={styles.logoutText}>تسجيل الخروج</Text>
        </Pressable>

        <Text style={styles.version}>كشري الرحماني - نسخة 1.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 14, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  headerTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: Colors.text },
  content: { padding: 16 },
  profileCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  profileAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  profileName: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  profileRole: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.textSecondary, marginTop: 4 },
  menuCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  menuIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  menuInfo: { flex: 1 },
  menuLabel: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  menuSubtitle: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.textSecondary, marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: Colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.error + '30',
  },
  logoutText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.error },
  version: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.textMuted, textAlign: 'center', marginTop: 24 },
});
