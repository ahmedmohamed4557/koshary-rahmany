import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput, Modal, Alert, ActivityIndicator, RefreshControl, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { onEvent } from '@/lib/socket';
import type { Report, Section, Branch } from '@shared/schema';
import { REPORT_STATUS_AR } from '@shared/schema';
import Colors from '@/constants/colors';

const STATUS_COLORS: Record<string, string> = {
  Pending: Colors.statusPending,
  InProgress: Colors.statusInProgress,
  Done: Colors.statusDone,
  Expired: Colors.statusExpired,
};

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const { user, selectedBranchId } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);
  const [expireMinutes, setExpireMinutes] = useState('30');
  const [isSaving, setIsSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [activeBranch, setActiveBranch] = useState<number | null>(selectedBranchId);

  const roleId = user?.RoleID || 7;
  const canCreate = roleId <= 4;
  const canChangeStatus = roleId <= 5;
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const loadData = useCallback(async () => {
    try {
      let path = '/api/reports?';
      if (activeBranch) path += `branchId=${activeBranch}&`;
      if (filterStatus) path += `status=${filterStatus}&`;

      const [reportData, sectionData, branchData] = await Promise.all([
        api.get<Report[]>(path),
        api.get<Section[]>(activeBranch ? `/api/sections?branchId=${activeBranch}` : '/api/sections'),
        roleId <= 2 ? api.get<Branch[]>('/api/branches') : Promise.resolve([]),
      ]);
      setReports(reportData);
      setSections(sectionData);
      setBranches(branchData);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [activeBranch, filterStatus, roleId]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    const unsub1 = onEvent('report-added', () => loadData());
    const unsub2 = onEvent('report-updated', () => loadData());
    const unsub3 = onEvent('report-expired', () => loadData());
    return () => { unsub1(); unsub2(); unsub3(); };
  }, [loadData]);

  async function handleCreateReport() {
    if (!title.trim() || !selectedSectionId || !activeBranch) {
      Alert.alert('تنبيه', 'يرجى ملء جميع الحقول واختيار الفرع والقسم');
      return;
    }
    setIsSaving(true);
    try {
      const mins = parseInt(expireMinutes) || 30;
      const expireTime = new Date(Date.now() + mins * 60000).toISOString();
      await api.post('/api/reports', {
        title: title.trim(),
        description: description.trim(),
        toSectionId: selectedSectionId,
        branchId: activeBranch,
        expireTime,
      });
      setShowModal(false);
      setTitle('');
      setDescription('');
      setSelectedSectionId(null);
      setExpireMinutes('30');
      loadData();
    } catch (err: any) {
      Alert.alert('خطأ', err.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleChangeStatus(report: Report, newStatus: string) {
    try {
      await api.put(`/api/reports/${report.ReportID}/status`, { status: newStatus });
      loadData();
    } catch (err: any) {
      Alert.alert('خطأ', err.message);
    }
  }

  const statusFilters = [null, 'Pending', 'InProgress', 'Done', 'Expired'];
  const statusFilterLabels = ['الكل', ...Object.values(REPORT_STATUS_AR)];

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>البلاغات</Text>
        {canCreate && (
          <Pressable style={styles.addBtn} onPress={() => setShowModal(true)}>
            <Ionicons name="add" size={24} color={Colors.white} />
          </Pressable>
        )}
      </View>

      {roleId <= 2 && branches.length > 0 && (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={branches}
          keyExtractor={(b) => b.BranchID.toString()}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.filterChip, activeBranch === item.BranchID && styles.filterChipActive]}
              onPress={() => setActiveBranch(item.BranchID)}
            >
              <Text style={[styles.filterChipText, activeBranch === item.BranchID && styles.filterChipTextActive]}>
                {item.BranchName}
              </Text>
            </Pressable>
          )}
        />
      )}

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={statusFilters}
        keyExtractor={(_, i) => i.toString()}
        contentContainerStyle={styles.statusFilters}
        renderItem={({ item, index }) => (
          <Pressable
            style={[styles.statusChip, filterStatus === item && styles.statusChipActive]}
            onPress={() => setFilterStatus(item)}
          >
            <Text style={[styles.statusChipText, filterStatus === item && styles.statusChipTextActive]}>
              {statusFilterLabels[index]}
            </Text>
          </Pressable>
        )}
      />

      {isLoading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(r) => r.ReportID.toString()}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} colors={[Colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>لا توجد بلاغات</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.reportCard}>
              <View style={styles.reportHeader}>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.Status] + '20' }]}>
                  <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[item.Status] }]} />
                  <Text style={[styles.statusText, { color: STATUS_COLORS[item.Status] }]}>
                    {REPORT_STATUS_AR[item.Status]}
                  </Text>
                </View>
                <Text style={styles.reportTime}>{new Date(item.CreatedAt).toLocaleString('ar-EG')}</Text>
              </View>
              <Text style={styles.reportTitle}>{item.Title}</Text>
              {item.Description ? <Text style={styles.reportDesc}>{item.Description}</Text> : null}
              <View style={styles.reportMeta}>
                {item.FromUserName && (
                  <View style={styles.metaItem}>
                    <Ionicons name="person-outline" size={14} color={Colors.textSecondary} />
                    <Text style={styles.metaText}>{item.FromUserName}</Text>
                  </View>
                )}
                {item.SectionName && (
                  <View style={styles.metaItem}>
                    <Ionicons name="layers-outline" size={14} color={Colors.textSecondary} />
                    <Text style={styles.metaText}>{item.SectionName}</Text>
                  </View>
                )}
              </View>
              {item.ExpireTime && (
                <Text style={styles.expireText}>
                  ينتهي: {new Date(item.ExpireTime).toLocaleString('ar-EG')}
                </Text>
              )}
              {canChangeStatus && item.Status !== 'Done' && item.Status !== 'Expired' && (
                <View style={styles.actionRow}>
                  {item.Status === 'Pending' && (
                    <Pressable style={[styles.statusBtn, { backgroundColor: Colors.info + '15' }]} onPress={() => handleChangeStatus(item, 'InProgress')}>
                      <Text style={[styles.statusBtnText, { color: Colors.info }]}>بدء التنفيذ</Text>
                    </Pressable>
                  )}
                  <Pressable style={[styles.statusBtn, { backgroundColor: Colors.success + '15' }]} onPress={() => handleChangeStatus(item, 'Done')}>
                    <Text style={[styles.statusBtnText, { color: Colors.success }]}>إنهاء</Text>
                  </Pressable>
                </View>
              )}
            </View>
          )}
        />
      )}

      <Modal visible={showModal} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>إنشاء بلاغ جديد</Text>

            <TextInput style={styles.modalInput} value={title} onChangeText={setTitle} placeholder="عنوان البلاغ" placeholderTextColor={Colors.textMuted} textAlign="right" />
            <TextInput
              style={[styles.modalInput, { height: 80, textAlignVertical: 'top' }]}
              value={description}
              onChangeText={setDescription}
              placeholder="وصف البلاغ"
              placeholderTextColor={Colors.textMuted}
              multiline
              textAlign="right"
            />

            <Text style={styles.fieldLabel}>القسم المستهدف</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={sections}
              keyExtractor={(s) => s.SectionID.toString()}
              contentContainerStyle={{ gap: 8, marginBottom: 12 }}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.sectionChip, selectedSectionId === item.SectionID && styles.sectionChipActive]}
                  onPress={() => setSelectedSectionId(item.SectionID)}
                >
                  <Text style={[styles.sectionChipText, selectedSectionId === item.SectionID && { color: Colors.white }]}>
                    {item.SectionName}
                  </Text>
                </Pressable>
              )}
            />

            <Text style={styles.fieldLabel}>مدة الانتهاء (بالدقائق)</Text>
            <TextInput style={styles.modalInput} value={expireMinutes} onChangeText={setExpireMinutes} keyboardType="numeric" textAlign="right" />

            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setShowModal(false)}><Text style={styles.cancelBtnText}>إلغاء</Text></Pressable>
              <Pressable style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} onPress={handleCreateReport} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>إرسال</Text>}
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  headerTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: Colors.text },
  addBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  filterRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 18, backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.borderLight },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  filterChipTextActive: { color: Colors.white },
  statusFilters: { paddingHorizontal: 16, paddingBottom: 8, gap: 8 },
  statusChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 18, backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.borderLight },
  statusChipActive: { backgroundColor: Colors.text, borderColor: Colors.text },
  statusChipText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  statusChipTextActive: { color: Colors.white },
  list: { padding: 16 },
  reportCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  reportHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  reportTime: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.textMuted },
  reportTitle: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right' },
  reportDesc: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.textSecondary, marginTop: 4, textAlign: 'right' },
  reportMeta: { flexDirection: 'row', gap: 16, marginTop: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.textSecondary },
  expireText: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.warning, marginTop: 6, textAlign: 'right' },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  statusBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  statusBtnText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: 'Cairo_400Regular', color: Colors.textMuted },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '85%' },
  modalTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'center', marginBottom: 20 },
  modalInput: { backgroundColor: Colors.surfaceAlt, borderRadius: 12, padding: 14, fontSize: 16, fontFamily: 'Cairo_400Regular', color: Colors.text, borderWidth: 1, borderColor: Colors.borderLight, marginBottom: 12 },
  fieldLabel: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text, marginBottom: 8, textAlign: 'right' },
  sectionChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.borderLight },
  sectionChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  sectionChipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.white },
});
