import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput, Modal, Alert, ActivityIndicator, RefreshControl, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { onEvent } from '@/lib/socket';
import type { Section, Item, Branch } from '@shared/schema';
import Colors from '@/constants/colors';

export default function SectionsScreen() {
  const insets = useSafeAreaInsets();
  const { user, selectedBranchId } = useAuth();
  const [sections, setSections] = useState<Section[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedSection, setSelectedSection] = useState<Section | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [showItemModal, setShowItemModal] = useState(false);
  const [sectionName, setSectionName] = useState('');
  const [itemName, setItemName] = useState('');
  const [editSection, setEditSection] = useState<Section | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [activeBranch, setActiveBranch] = useState<number | null>(selectedBranchId);

  const canEdit = (user?.RoleID || 7) <= 4;
  const isAdmin = (user?.RoleID || 7) <= 2;
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const loadData = useCallback(async () => {
    try {
      const [branchData, sectionData] = await Promise.all([
        isAdmin ? api.get<Branch[]>('/api/branches') : Promise.resolve([]),
        api.get<Section[]>(activeBranch ? `/api/sections?branchId=${activeBranch}` : '/api/sections'),
      ]);
      setBranches(branchData);
      setSections(sectionData);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [activeBranch, isAdmin]);

  const loadItems = useCallback(async (sectionId: number) => {
    try {
      const data = await api.get<Item[]>(`/api/items?sectionId=${sectionId}`);
      setItems(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    const unsub1 = onEvent('section-added', () => loadData());
    const unsub2 = onEvent('section-updated', () => loadData());
    const unsub3 = onEvent('item-added', () => { if (selectedSection) loadItems(selectedSection.SectionID); });
    return () => { unsub1(); unsub2(); unsub3(); };
  }, [loadData, loadItems, selectedSection]);

  function openSection(section: Section) {
    setSelectedSection(section);
    loadItems(section.SectionID);
  }

  async function handleSaveSection() {
    if (!sectionName.trim() || !activeBranch) return;
    setIsSaving(true);
    try {
      if (editSection) {
        await api.put(`/api/sections/${editSection.SectionID}`, { sectionName: sectionName.trim(), managerId: null });
      } else {
        await api.post('/api/sections', { sectionName: sectionName.trim(), branchId: activeBranch, managerId: null });
      }
      setShowSectionModal(false);
      loadData();
    } catch (err: any) {
      Alert.alert('خطأ', err.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveItem() {
    if (!itemName.trim() || !selectedSection) return;
    setIsSaving(true);
    try {
      await api.post('/api/items', { itemName: itemName.trim(), sectionId: selectedSection.SectionID, branchId: selectedSection.BranchID });
      setShowItemModal(false);
      setItemName('');
      loadItems(selectedSection.SectionID);
    } catch (err: any) {
      Alert.alert('خطأ', err.message);
    } finally {
      setIsSaving(false);
    }
  }

  if (selectedSection) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
        <View style={styles.header}>
          <Pressable onPress={() => { setSelectedSection(null); setItems([]); }} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>{selectedSection.SectionName}</Text>
          {canEdit && (
            <Pressable style={styles.addBtn} onPress={() => { setItemName(''); setShowItemModal(true); }}>
              <Ionicons name="add" size={24} color={Colors.white} />
            </Pressable>
          )}
        </View>
        <FlatList
          data={items}
          keyExtractor={(item) => item.ItemID.toString()}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="cube-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>لا توجد أصناف</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.itemCard}>
              <View style={[styles.itemDot, { backgroundColor: item.IsActive ? Colors.success : Colors.textMuted }]} />
              <Text style={styles.itemName}>{item.ItemName}</Text>
              <Text style={[styles.itemStatus, { color: item.IsActive ? Colors.success : Colors.textMuted }]}>
                {item.IsActive ? 'نشط' : 'معطل'}
              </Text>
            </View>
          )}
        />

        <Modal visible={showItemModal} transparent animationType="slide" onRequestClose={() => setShowItemModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>إضافة صنف جديد</Text>
              <TextInput style={styles.modalInput} value={itemName} onChangeText={setItemName} placeholder="اسم الصنف" placeholderTextColor={Colors.textMuted} textAlign="right" />
              <View style={styles.modalBtns}>
                <Pressable style={styles.cancelBtn} onPress={() => setShowItemModal(false)}><Text style={styles.cancelBtnText}>إلغاء</Text></Pressable>
                <Pressable style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} onPress={handleSaveItem} disabled={isSaving}>
                  {isSaving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>حفظ</Text>}
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>الأقسام</Text>
        {canEdit && activeBranch && (
          <Pressable style={styles.addBtn} onPress={() => { setEditSection(null); setSectionName(''); setShowSectionModal(true); }}>
            <Ionicons name="add" size={24} color={Colors.white} />
          </Pressable>
        )}
      </View>

      {isAdmin && branches.length > 0 && (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={branches}
          keyExtractor={(b) => b.BranchID.toString()}
          contentContainerStyle={styles.branchTabs}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.branchTab, activeBranch === item.BranchID && styles.branchTabActive]}
              onPress={() => setActiveBranch(item.BranchID)}
            >
              <Text style={[styles.branchTabText, activeBranch === item.BranchID && styles.branchTabTextActive]}>
                {item.BranchName}
              </Text>
            </Pressable>
          )}
        />
      )}

      {isLoading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={sections}
          keyExtractor={(s) => s.SectionID.toString()}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} colors={[Colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="layers-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>لا توجد أقسام</Text>
              {!activeBranch && <Text style={styles.emptyHint}>اختر فرع أولاً</Text>}
            </View>
          }
          renderItem={({ item }) => (
            <Pressable style={({ pressed }) => [styles.sectionCard, pressed && { opacity: 0.8 }]} onPress={() => openSection(item)}>
              <View style={styles.sectionIcon}>
                <Ionicons name="layers" size={24} color={Colors.accent} />
              </View>
              <View style={styles.sectionInfo}>
                <Text style={styles.sectionName}>{item.SectionName}</Text>
                {item.ManagerName && <Text style={styles.sectionManager}>{item.ManagerName}</Text>}
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
            </Pressable>
          )}
        />
      )}

      <Modal visible={showSectionModal} transparent animationType="slide" onRequestClose={() => setShowSectionModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editSection ? 'تعديل قسم' : 'إضافة قسم جديد'}</Text>
            <TextInput style={styles.modalInput} value={sectionName} onChangeText={setSectionName} placeholder="اسم القسم" placeholderTextColor={Colors.textMuted} textAlign="right" />
            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setShowSectionModal(false)}><Text style={styles.cancelBtnText}>إلغاء</Text></Pressable>
              <Pressable style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} onPress={handleSaveSection} disabled={isSaving}>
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
  headerTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: Colors.text, flex: 1, textAlign: 'center' },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  addBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  branchTabs: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  branchTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  branchTabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  branchTabText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  branchTabTextActive: { color: Colors.white },
  list: { padding: 16 },
  sectionCard: {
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
  sectionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.accent + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sectionInfo: { flex: 1 },
  sectionName: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text },
  sectionManager: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.textSecondary, marginTop: 2 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    gap: 10,
  },
  itemDot: { width: 10, height: 10, borderRadius: 5 },
  itemName: { flex: 1, fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  itemStatus: { fontSize: 12, fontFamily: 'Cairo_400Regular' },
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: 'Cairo_400Regular', color: Colors.textMuted },
  emptyHint: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.textMuted },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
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
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.white },
});
