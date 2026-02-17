import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, ScrollView, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/lib/auth-context';
import { getApiUrl } from '@/lib/query-client';
import { fetch } from 'expo/fetch';
import Colors from '@/constants/colors';

export default function DbSettingsScreen() {
  const insets = useSafeAreaInsets();
  const { setDbConnected, checkDbStatus, isDbConnected } = useAuth();
  const [server, setServer] = useState('');
  const [database, setDatabase] = useState('KosharyRahmanyDB');
  const [dbUser, setDbUser] = useState('');
  const [dbPassword, setDbPassword] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  async function handleTest() {
    if (!server.trim() || !database.trim() || !dbUser.trim()) {
      setTestResult({ success: false, message: 'يرجى ملء جميع الحقول' });
      return;
    }
    setIsTesting(true);
    setTestResult(null);
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL('/api/db/test', baseUrl).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ server: server.trim(), database: database.trim(), user: dbUser.trim(), password: dbPassword }),
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || 'Connection failed' });
    } finally {
      setIsTesting(false);
    }
  }

  async function handleConnect() {
    if (!server.trim() || !database.trim() || !dbUser.trim()) {
      setTestResult({ success: false, message: 'يرجى ملء جميع الحقول' });
      return;
    }
    setIsConnecting(true);
    setTestResult(null);
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL('/api/db/connect', baseUrl).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ server: server.trim(), database: database.trim(), user: dbUser.trim(), password: dbPassword }),
      });
      const data = await res.json();
      if (data.success) {
        setDbConnected(true);
        setTestResult({ success: true, message: 'تم الاتصال بنجاح!' });
        setTimeout(() => router.replace('/login'), 1000);
      } else {
        setTestResult({ success: false, message: data.message || 'فشل الاتصال' });
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || 'فشل الاتصال' });
    } finally {
      setIsConnecting(false);
    }
  }

  async function handleDisconnect() {
    try {
      const baseUrl = getApiUrl();
      await fetch(new URL('/api/db/disconnect', baseUrl).toString(), { method: 'POST' });
      setDbConnected(false);
      setTestResult({ success: true, message: 'تم قطع الاتصال' });
    } catch (err: any) {
      setTestResult({ success: false, message: err.message });
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>إعدادات قاعدة البيانات</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.statusCard}>
          <View style={[styles.statusDot, { backgroundColor: isDbConnected ? Colors.success : Colors.error }]} />
          <Text style={styles.statusText}>
            {isDbConnected ? 'متصل بقاعدة البيانات' : 'غير متصل'}
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>اسم السيرفر</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="server-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.input}
                value={server}
                onChangeText={setServer}
                placeholder="مثال: 192.168.1.100"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                textAlign="right"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>اسم قاعدة البيانات</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="file-tray-full-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.input}
                value={database}
                onChangeText={setDatabase}
                placeholder="KosharyRahmanyDB"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                textAlign="right"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>اسم المستخدم SQL</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="person-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.input}
                value={dbUser}
                onChangeText={setDbUser}
                placeholder="ghoul"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                textAlign="right"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>كلمة المرور SQL</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.input}
                value={dbPassword}
                onChangeText={setDbPassword}
                placeholder="********"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry
                autoCapitalize="none"
                textAlign="right"
              />
            </View>
          </View>

          {testResult && (
            <View style={[styles.resultBox, { backgroundColor: testResult.success ? '#F0FDF4' : '#FEF2F2' }]}>
              <Ionicons
                name={testResult.success ? "checkmark-circle" : "alert-circle"}
                size={20}
                color={testResult.success ? Colors.success : Colors.error}
              />
              <Text style={[styles.resultText, { color: testResult.success ? Colors.success : Colors.error }]}>
                {testResult.message}
              </Text>
            </View>
          )}

          <View style={styles.buttonRow}>
            <Pressable
              style={({ pressed }) => [styles.testBtn, pressed && { opacity: 0.8 }]}
              onPress={handleTest}
              disabled={isTesting}
            >
              {isTesting ? (
                <ActivityIndicator color={Colors.primary} size="small" />
              ) : (
                <>
                  <Ionicons name="flash-outline" size={18} color={Colors.primary} />
                  <Text style={styles.testBtnText}>اختبار</Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.connectBtn, pressed && { opacity: 0.9 }]}
              onPress={handleConnect}
              disabled={isConnecting}
            >
              <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.connectBtnGradient}>
                {isConnecting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Ionicons name="link-outline" size={18} color="#fff" />
                    <Text style={styles.connectBtnText}>اتصال</Text>
                  </>
                )}
              </LinearGradient>
            </Pressable>
          </View>

          {isDbConnected && (
            <Pressable
              style={({ pressed }) => [styles.disconnectBtn, pressed && { opacity: 0.8 }]}
              onPress={handleDisconnect}
            >
              <Ionicons name="unlink-outline" size={18} color={Colors.error} />
              <Text style={styles.disconnectBtnText}>قطع الاتصال</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.white,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text },
  content: { padding: 16 },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  statusText: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  fieldGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text, marginBottom: 6, textAlign: 'right' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: 'Cairo_400Regular',
    color: Colors.text,
  },
  resultBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  resultText: { fontSize: 14, fontFamily: 'Cairo_400Regular', flex: 1, textAlign: 'right' },
  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  testBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  testBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.primary },
  connectBtn: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  connectBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
  },
  connectBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: '#fff' },
  disconnectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  disconnectBtnText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.error },
});
