import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput, Modal, Alert, ActivityIndicator, RefreshControl, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { onEvent } from '@/lib/socket';
import type { Branch } from '@shared/schema';
import Colors from '@/constants/colors';

export default function BranchesScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editBranch, setEditBranch] = useState<Branch | null>(null);
  const [branchName, setBranchName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadBranches = useCallback(async () => {
    try {
      const data = await api.get<Branch[]>('/api/branches');
      setBranches(data);
    } catch (err) {
      console.error('Failed to load branches:', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBranches();
    const unsub1 = onEvent('branch-added', () => loadBranches());
    const unsub2 = onEvent('branch-updated', () => loadBranches());
    const unsub3 = onEvent('branch-deleted', () => loadBranches());
    return () => { unsub1(); unsub2(); unsub3(); };
  }, [loadBranches]);

  function openAdd() {
    setEditBranch(null);
    setBranchName('');
    setShowModal(true);
  }

  function openEdit(branch: Branch) {
    setEditBranch(branch);
    setBranchName(branch.BranchName);
    setShowModal(true);
  }

  async function handleSave() {
    if (!branchName.trim()) return;
    setIsSaving(true);
    try {
      if (editBranch) {
        await api.put(`/api/branches/${editBranch.BranchID}`, { branchName: branchName.trim() });
      } else {
        await api.post('/api/branches', { branchName: branchName.trim() });
      }
      setShowModal(false);
      loadBranches();
    } catch (err: any) {
      Alert.alert('خطأ', err.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(branch: Branch) {
    Alert.alert('تأكيد الحذف', `هل تريد حذف فرع "${branch.BranchName}"؟`, [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف', style: 'destructive', onPress: async () => {
          try {
            await api.delete(`/api/branches/${branch.BranchID}`);
            loadBranches();
          } catch (err: any) {
            Alert.alert('خطأ', err.message);
          }
        }
      },
    ]);
  }

  const isAdmin = user?.RoleID === 1;
  const canEdit = (user?.RoleID || 7) <= 2;
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>الفروع</Text>
        {canEdit && (
          <Pressable style={styles.addBtn} onPress={openAdd}>
            <Ionicons name="add" size={24} color={Colors.white} />
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={branches}
          keyExtractor={(item) => item.BranchID.toString()}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadBranches(); }} colors={[Colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="business-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>لا توجد فروع</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable style={({ pressed }) => [styles.branchCard, pressed && { opacity: 0.8 }]}>
              <View style={styles.branchIcon}>
                <Ionicons name="business" size={24} color={Colors.primary} />
              </View>
              <View style={styles.branchInfo}>
                <Text style={styles.branchName}>{item.BranchName}</Text>
                <Text style={styles.branchDate}>
                  {new Date(item.CreatedAt).toLocaleDateString('ar-EG')}
                </Text>
              </View>
              {canEdit && (
                <View style={styles.branchActions}>
                  <Pressable onPress={() => openEdit(item)} style={styles.actionBtn}>
                    <Ionicons name="create-outline" size={20} color={Colors.info} />
                  </Pressable>
                  {isAdmin && (
                    <Pressable onPress={() => handleDelete(item)} style={styles.actionBtn}>
                      <Ionicons name="trash-outline" size={20} color={Colors.error} />
                    </Pressable>
                  )}
                </View>
              )}
            </Pressable>
          )}
        />
      )}

      <Modal visible={showModal} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editBranch ? 'تعديل فرع' : 'إضافة فرع جديد'}</Text>
            <TextInput
              style={styles.modalInput}
              value={branchName}
              onChangeText={setBranchName}
              placeholder="اسم الفرع"
              placeholderTextColor={Colors.textMuted}
              textAlign="right"
            />
            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                <Text style={styles.cancelBtnText}>إلغاء</Text>
              </Pressable>
              <Pressable style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} onPress={handleSave} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>حفظ</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: Colors.text },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: { padding: 16 },
  branchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  branchIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  branchInfo: { flex: 1 },
  branchName: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text },
  branchDate: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.textSecondary, marginTop: 2 },
  branchActions: { flexDirection: 'row', gap: 8 },
  actionBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.surfaceAlt, justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: 'Cairo_400Regular', color: Colors.textMuted },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
  },
  modalTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'center', marginBottom: 20 },
  modalInput: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: 20,
  },
  modalBtns: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.white },
});
