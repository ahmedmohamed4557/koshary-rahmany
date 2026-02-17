import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl, Platform, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { ROLE_NAMES_AR } from '@shared/schema';
import Colors from '@/constants/colors';

interface DashboardStats {
  branches: number;
  users: number;
  workers: number;
  pendingReports: number;
  sections: number;
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const data = await api.get<DashboardStats>('/api/dashboard/stats');
      setStats(data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadStats();
  }, [loadStats]);

  const roleId = user?.RoleID || 7;
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const statCards = [
    { label: 'الفروع', value: stats?.branches || 0, icon: 'business', color: Colors.primary, route: '/(main)/branches', minRole: 2 },
    { label: 'الأقسام', value: stats?.sections || 0, icon: 'layers', color: Colors.accent, route: '/(main)/sections', minRole: 4 },
    { label: 'المستخدمين', value: stats?.users || 0, icon: 'people', color: Colors.info, route: null, minRole: 2 },
    { label: 'العمال', value: stats?.workers || 0, icon: 'person', color: Colors.secondary, route: '/(main)/workers', minRole: 4 },
    { label: 'بلاغات معلقة', value: stats?.pendingReports || 0, icon: 'document-text', color: Colors.warning, route: '/(main)/reports', minRole: 6 },
  ];

  const quickActions = [
    { label: 'إضافة بلاغ', icon: 'add-circle', color: Colors.primary, route: '/(main)/reports', minRole: 4 },
    { label: 'تسجيل حضور', icon: 'checkmark-circle', color: Colors.success, route: '/(main)/workers', minRole: 7 },
    { label: 'الأقسام', icon: 'layers', color: Colors.accent, route: '/(main)/sections', minRole: 4 },
    { label: 'الإعدادات', icon: 'settings', color: Colors.textSecondary, route: '/(main)/settings', minRole: 7 },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={[styles.headerGradient, { paddingTop: insets.top + webTopInset + 16 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>مرحباً</Text>
            <Text style={styles.userName}>{user?.FullName || 'المستخدم'}</Text>
          </View>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{ROLE_NAMES_AR[roleId] || 'مستخدم'}</Text>
          </View>
        </View>
        {user?.BranchName && (
          <View style={styles.branchTag}>
            <Ionicons name="location" size={14} color="rgba(255,255,255,0.9)" />
            <Text style={styles.branchTagText}>{user.BranchName}</Text>
          </View>
        )}
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
      >
        {isLoading ? (
          <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <Text style={styles.sectionTitle}>نظرة عامة</Text>
            <View style={styles.statsGrid}>
              {statCards.filter(s => roleId <= s.minRole).map((stat, i) => (
                <Pressable
                  key={i}
                  style={({ pressed }) => [styles.statCard, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}
                  onPress={() => stat.route && router.push(stat.route as any)}
                >
                  <View style={[styles.statIconWrap, { backgroundColor: stat.color + '15' }]}>
                    <Ionicons name={stat.icon as any} size={24} color={stat.color} />
                  </View>
                  <Text style={styles.statValue}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>إجراءات سريعة</Text>
            <View style={styles.actionsGrid}>
              {quickActions.filter(a => roleId <= a.minRole).map((action, i) => (
                <Pressable
                  key={i}
                  style={({ pressed }) => [styles.actionCard, pressed && { opacity: 0.8 }]}
                  onPress={() => router.push(action.route as any)}
                >
                  <View style={[styles.actionIconWrap, { backgroundColor: action.color + '15' }]}>
                    <Ionicons name={action.icon as any} size={28} color={action.color} />
                  </View>
                  <Text style={styles.actionLabel}>{action.label}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerGradient: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {},
  greeting: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    color: 'rgba(255,255,255,0.8)',
  },
  userName: {
    fontSize: 24,
    fontFamily: 'Cairo_700Bold',
    color: Colors.white,
    marginTop: 2,
  },
  roleBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 12,
    fontFamily: 'Cairo_600SemiBold',
    color: Colors.white,
  },
  branchTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
  },
  branchTagText: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    color: 'rgba(255,255,255,0.9)',
  },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16 },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    color: Colors.text,
    marginBottom: 12,
    marginTop: 8,
    textAlign: 'right',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    width: '47%' as any,
    flexGrow: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    alignItems: 'center',
  },
  statIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 28,
    fontFamily: 'Cairo_700Bold',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 16,
    width: '47%' as any,
    flexGrow: 1,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  actionIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 13,
    fontFamily: 'Cairo_600SemiBold',
    color: Colors.text,
  },
});
