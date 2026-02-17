import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput, Modal, Alert, ActivityIndicator, RefreshControl, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { onEvent } from '@/lib/socket';
import type { Worker, Branch, Section, Attendance, Penalty, Leave } from '@shared/schema';
import { ATTENDANCE_STATUS_AR } from '@shared/schema';
import Colors from '@/constants/colors';

type TabType = 'workers' | 'attendance' | 'penalties' | 'leaves';

export default function WorkersScreen() {
  const insets = useSafeAreaInsets();
  const { user, selectedBranchId } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('workers');
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [penalties, setPenalties] = useState<Penalty[]>([]);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeBranch, setActiveBranch] = useState<number | null>(selectedBranchId);
  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showPenaltyModal, setShowPenaltyModal] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [workerName, setWorkerName] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<number | null>(null);
  const [attendanceStatus, setAttendanceStatus] = useState<string>('Present');
  const [penaltyAmount, setPenaltyAmount] = useState('');
  const [penaltyReason, setPenaltyReason] = useState('');
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const roleId = user?.RoleID || 7;
  const isAdmin = roleId <= 2;
  const canManage = roleId <= 4;
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const today = new Date().toISOString().split('T')[0];

  const loadData = useCallback(async () => {
    try {
      const branchParam = activeBranch ? `branchId=${activeBranch}` : '';
      const [workerData, branchData, sectionData] = await Promise.all([
        api.get<Worker[]>(`/api/workers?${branchParam}`),
        isAdmin ? api.get<Branch[]>('/api/branches') : Promise.resolve([]),
        api.get<Section[]>(activeBranch ? `/api/sections?branchId=${activeBranch}` : '/api/sections'),
      ]);
      setWorkers(workerData);
      setBranches(branchData);
      setSections(sectionData);

      if (activeTab === 'attendance') {
        const attData = await api.get<Attendance[]>(`/api/attendance?date=${today}&${branchParam}`);
        setAttendance(attData);
      } else if (activeTab === 'penalties') {
        const penData = await api.get<Penalty[]>(`/api/penalties?${branchParam}`);
        setPenalties(penData);
      } else if (activeTab === 'leaves') {
        const leaveData = await api.get<Leave[]>(`/api/leaves?${branchParam}`);
        setLeaves(leaveData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [activeBranch, isAdmin, activeTab, today]);

  useEffect(() => { setIsLoading(true); loadData(); }, [loadData]);

  useEffect(() => {
    const unsub = onEvent('worker-added', () => loadData());
    const unsub2 = onEvent('attendance-updated', () => loadData());
    return () => { unsub(); unsub2(); };
  }, [loadData]);

  async function handleAddWorker() {
    if (!workerName.trim() || !selectedSectionId || !activeBranch) return;
    setIsSaving(true);
    try {
      await api.post('/api/workers', { workerName: workerName.trim(), branchId: activeBranch, sectionId: selectedSectionId, hireDate: today });
      setShowWorkerModal(false);
      setWorkerName('');
      setSelectedSectionId(null);
      loadData();
    } catch (err: any) { Alert.alert('خطأ', err.message); }
    finally { setIsSaving(false); }
  }

  async function handleMarkAttendance() {
    if (!selectedWorkerId) return;
    setIsSaving(true);
    try {
      await api.post('/api/attendance', { workerId: selectedWorkerId, date: today, status: attendanceStatus, notes: '' });
      setShowAttendanceModal(false);
      loadData();
    } catch (err: any) { Alert.alert('خطأ', err.message); }
    finally { setIsSaving(false); }
  }

  async function handleAddPenalty() {
    if (!selectedWorkerId || !penaltyAmount || !penaltyReason.trim()) return;
    setIsSaving(true);
    try {
      await api.post('/api/penalties', { workerId: selectedWorkerId, amount: parseFloat(penaltyAmount), reason: penaltyReason.trim(), date: today });
      setShowPenaltyModal(false);
      setPenaltyAmount('');
      setPenaltyReason('');
      loadData();
    } catch (err: any) { Alert.alert('خطأ', err.message); }
    finally { setIsSaving(false); }
  }

  async function handleAddLeave() {
    if (!selectedWorkerId || !leaveStart || !leaveEnd) return;
    setIsSaving(true);
    try {
      await api.post('/api/leaves', { workerId: selectedWorkerId, startDate: leaveStart, endDate: leaveEnd, reason: leaveReason.trim() });
      setShowLeaveModal(false);
      setLeaveStart('');
      setLeaveEnd('');
      setLeaveReason('');
      loadData();
    } catch (err: any) { Alert.alert('خطأ', err.message); }
    finally { setIsSaving(false); }
  }

  const tabs: { key: TabType; label: string; icon: string }[] = [
    { key: 'workers', label: 'العمال', icon: 'people' },
    { key: 'attendance', label: 'الحضور', icon: 'checkmark-circle' },
    { key: 'penalties', label: 'الخصومات', icon: 'warning' },
    { key: 'leaves', label: 'الإجازات', icon: 'calendar' },
  ];

  const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Leave', 'Permission'];

  const renderContent = () => {
    if (isLoading) return <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />;

    switch (activeTab) {
      case 'workers':
        return (
          <FlatList
            data={workers}
            keyExtractor={(w) => w.WorkerID.toString()}
            contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} colors={[Colors.primary]} />}
            ListEmptyComponent={<View style={styles.emptyState}><Ionicons name="people-outline" size={48} color={Colors.textMuted} /><Text style={styles.emptyText}>لا يوجد عمال</Text></View>}
            renderItem={({ item }) => (
              <View style={styles.workerCard}>
                <View style={[styles.workerAvatar, { backgroundColor: item.IsActive ? Colors.primary + '15' : Colors.textMuted + '15' }]}>
                  <Ionicons name="person" size={24} color={item.IsActive ? Colors.primary : Colors.textMuted} />
                </View>
                <View style={styles.workerInfo}>
                  <Text style={styles.workerName}>{item.WorkerName}</Text>
                  <Text style={styles.workerSection}>{item.SectionName || '-'}</Text>
                </View>
                <View style={[styles.activeBadge, { backgroundColor: item.IsActive ? Colors.success + '15' : Colors.textMuted + '15' }]}>
                  <Text style={[styles.activeText, { color: item.IsActive ? Colors.success : Colors.textMuted }]}>
                    {item.IsActive ? 'نشط' : 'معطل'}
                  </Text>
                </View>
              </View>
            )}
          />
        );

      case 'attendance':
        return (
          <FlatList
            data={workers}
            keyExtractor={(w) => w.WorkerID.toString()}
            contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} colors={[Colors.primary]} />}
            ListHeaderComponent={<Text style={styles.dateHeader}>{today}</Text>}
            renderItem={({ item }) => {
              const att = attendance.find(a => a.WorkerID === item.WorkerID);
              return (
                <Pressable
                  style={styles.attendanceCard}
                  onPress={() => { setSelectedWorkerId(item.WorkerID); setAttendanceStatus(att?.Status || 'Present'); setShowAttendanceModal(true); }}
                >
                  <View style={styles.workerInfo}>
                    <Text style={styles.workerName}>{item.WorkerName}</Text>
                    <Text style={styles.workerSection}>{item.SectionName || '-'}</Text>
                  </View>
                  {att ? (
                    <View style={[styles.attBadge, { backgroundColor: att.Status === 'Present' ? Colors.success + '15' : att.Status === 'Absent' ? Colors.error + '15' : Colors.warning + '15' }]}>
                      <Text style={[styles.attText, { color: att.Status === 'Present' ? Colors.success : att.Status === 'Absent' ? Colors.error : Colors.warning }]}>
                        {ATTENDANCE_STATUS_AR[att.Status]}
                      </Text>
                    </View>
                  ) : (
                    <Ionicons name="radio-button-off" size={24} color={Colors.textMuted} />
                  )}
                </Pressable>
              );
            }}
          />
        );

      case 'penalties':
        return (
          <FlatList
            data={penalties}
            keyExtractor={(p) => p.PenaltyID.toString()}
            contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} colors={[Colors.primary]} />}
            ListEmptyComponent={<View style={styles.emptyState}><Ionicons name="warning-outline" size={48} color={Colors.textMuted} /><Text style={styles.emptyText}>لا توجد خصومات</Text></View>}
            renderItem={({ item }) => (
              <View style={styles.penaltyCard}>
                <View style={styles.penaltyHeader}>
                  <Text style={styles.penaltyWorker}>{item.WorkerName}</Text>
                  <Text style={styles.penaltyAmount}>{item.Amount} ج.م</Text>
                </View>
                <Text style={styles.penaltyReason}>{item.Reason}</Text>
                <Text style={styles.penaltyDate}>{new Date(item.Date).toLocaleDateString('ar-EG')}</Text>
              </View>
            )}
          />
        );

      case 'leaves':
        return (
          <FlatList
            data={leaves}
            keyExtractor={(l) => l.LeaveID.toString()}
            contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} colors={[Colors.primary]} />}
            ListEmptyComponent={<View style={styles.emptyState}><Ionicons name="calendar-outline" size={48} color={Colors.textMuted} /><Text style={styles.emptyText}>لا توجد إجازات</Text></View>}
            renderItem={({ item }) => (
              <View style={styles.leaveCard}>
                <Text style={styles.leaveWorker}>{item.WorkerName}</Text>
                <Text style={styles.leaveReason}>{item.Reason || 'بدون سبب'}</Text>
                <View style={styles.leaveDates}>
                  <Text style={styles.leaveDate}>من: {new Date(item.StartDate).toLocaleDateString('ar-EG')}</Text>
                  <Text style={styles.leaveDate}>إلى: {new Date(item.EndDate).toLocaleDateString('ar-EG')}</Text>
                </View>
                {item.ApprovedByName && <Text style={styles.leaveApproved}>معتمد من: {item.ApprovedByName}</Text>}
              </View>
            )}
          />
        );
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>إدارة العمال</Text>
        {canManage && (
          <Pressable style={styles.addBtn} onPress={() => {
            if (activeTab === 'workers') { setWorkerName(''); setSelectedSectionId(null); setShowWorkerModal(true); }
            else if (activeTab === 'penalties') { setSelectedWorkerId(null); setPenaltyAmount(''); setPenaltyReason(''); setShowPenaltyModal(true); }
            else if (activeTab === 'leaves') { setSelectedWorkerId(null); setLeaveStart(''); setLeaveEnd(''); setLeaveReason(''); setShowLeaveModal(true); }
          }}>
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
              <Text style={[styles.branchTabText, activeBranch === item.BranchID && styles.branchTabTextActive]}>{item.BranchName}</Text>
            </Pressable>
          )}
        />
      )}

      <View style={styles.tabRow}>
        {tabs.map((tab) => (
          <Pressable
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Ionicons name={tab.icon as any} size={18} color={activeTab === tab.key ? Colors.primary : Colors.textMuted} />
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>

      {renderContent()}

      {/* Worker Modal */}
      <Modal visible={showWorkerModal} transparent animationType="slide" onRequestClose={() => setShowWorkerModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>إضافة عامل جديد</Text>
            <TextInput style={styles.modalInput} value={workerName} onChangeText={setWorkerName} placeholder="اسم العامل" placeholderTextColor={Colors.textMuted} textAlign="right" />
            <Text style={styles.fieldLabel}>القسم</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 8 }}>
              {sections.map((s) => (
                <Pressable
                  key={s.SectionID}
                  style={[styles.sectionChip, selectedSectionId === s.SectionID && styles.sectionChipActive]}
                  onPress={() => setSelectedSectionId(s.SectionID)}
                >
                  <Text style={[styles.sectionChipText, selectedSectionId === s.SectionID && { color: Colors.white }]}>{s.SectionName}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setShowWorkerModal(false)}><Text style={styles.cancelBtnText}>إلغاء</Text></Pressable>
              <Pressable style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} onPress={handleAddWorker} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>حفظ</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Attendance Modal */}
      <Modal visible={showAttendanceModal} transparent animationType="slide" onRequestClose={() => setShowAttendanceModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>تسجيل الحضور</Text>
            <View style={styles.attOptions}>
              {ATTENDANCE_STATUSES.map((s) => (
                <Pressable
                  key={s}
                  style={[styles.attOption, attendanceStatus === s && styles.attOptionActive]}
                  onPress={() => setAttendanceStatus(s)}
                >
                  <Text style={[styles.attOptionText, attendanceStatus === s && { color: Colors.white }]}>{ATTENDANCE_STATUS_AR[s]}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setShowAttendanceModal(false)}><Text style={styles.cancelBtnText}>إلغاء</Text></Pressable>
              <Pressable style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} onPress={handleMarkAttendance} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>حفظ</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Penalty Modal */}
      <Modal visible={showPenaltyModal} transparent animationType="slide" onRequestClose={() => setShowPenaltyModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>إضافة خصم</Text>
            <Text style={styles.fieldLabel}>العامل</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 8 }}>
              {workers.map((w) => (
                <Pressable key={w.WorkerID} style={[styles.sectionChip, selectedWorkerId === w.WorkerID && styles.sectionChipActive]} onPress={() => setSelectedWorkerId(w.WorkerID)}>
                  <Text style={[styles.sectionChipText, selectedWorkerId === w.WorkerID && { color: Colors.white }]}>{w.WorkerName}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput style={styles.modalInput} value={penaltyAmount} onChangeText={setPenaltyAmount} placeholder="المبلغ" placeholderTextColor={Colors.textMuted} keyboardType="numeric" textAlign="right" />
            <TextInput style={styles.modalInput} value={penaltyReason} onChangeText={setPenaltyReason} placeholder="السبب" placeholderTextColor={Colors.textMuted} textAlign="right" />
            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setShowPenaltyModal(false)}><Text style={styles.cancelBtnText}>إلغاء</Text></Pressable>
              <Pressable style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} onPress={handleAddPenalty} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>حفظ</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Leave Modal */}
      <Modal visible={showLeaveModal} transparent animationType="slide" onRequestClose={() => setShowLeaveModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>تسجيل إجازة</Text>
            <Text style={styles.fieldLabel}>العامل</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 8 }}>
              {workers.map((w) => (
                <Pressable key={w.WorkerID} style={[styles.sectionChip, selectedWorkerId === w.WorkerID && styles.sectionChipActive]} onPress={() => setSelectedWorkerId(w.WorkerID)}>
                  <Text style={[styles.sectionChipText, selectedWorkerId === w.WorkerID && { color: Colors.white }]}>{w.WorkerName}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput style={styles.modalInput} value={leaveStart} onChangeText={setLeaveStart} placeholder="تاريخ البداية (YYYY-MM-DD)" placeholderTextColor={Colors.textMuted} textAlign="right" />
            <TextInput style={styles.modalInput} value={leaveEnd} onChangeText={setLeaveEnd} placeholder="تاريخ النهاية (YYYY-MM-DD)" placeholderTextColor={Colors.textMuted} textAlign="right" />
            <TextInput style={styles.modalInput} value={leaveReason} onChangeText={setLeaveReason} placeholder="السبب" placeholderTextColor={Colors.textMuted} textAlign="right" />
            <View style={styles.modalBtns}>
              <Pressable style={styles.cancelBtn} onPress={() => setShowLeaveModal(false)}><Text style={styles.cancelBtnText}>إلغاء</Text></Pressable>
              <Pressable style={[styles.saveBtn, isSaving && { opacity: 0.7 }]} onPress={handleAddLeave} disabled={isSaving}>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  headerTitle: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: Colors.text },
  addBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  branchTabs: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  branchTab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 18, backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.borderLight },
  branchTabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  branchTabText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  branchTabTextActive: { color: Colors.white },
  tabRow: { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.borderLight, paddingHorizontal: 8 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 12 },
  tabActive: { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: Colors.textMuted },
  tabTextActive: { color: Colors.primary },
  list: { padding: 16 },
  workerCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 2 },
  workerAvatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  workerInfo: { flex: 1 },
  workerName: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text },
  workerSection: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.textSecondary, marginTop: 2 },
  activeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  activeText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  attendanceCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 12, padding: 14, marginBottom: 8 },
  attBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10 },
  attText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  dateHeader: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary, textAlign: 'center', marginBottom: 12 },
  penaltyCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 14, marginBottom: 10, borderLeftWidth: 3, borderLeftColor: Colors.error },
  penaltyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  penaltyWorker: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text },
  penaltyAmount: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.error },
  penaltyReason: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.textSecondary },
  penaltyDate: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.textMuted, marginTop: 4 },
  leaveCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 14, marginBottom: 10, borderLeftWidth: 3, borderLeftColor: Colors.info },
  leaveWorker: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text, marginBottom: 4 },
  leaveReason: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.textSecondary },
  leaveDates: { flexDirection: 'row', gap: 16, marginTop: 8 },
  leaveDate: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.textMuted },
  leaveApproved: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.success, marginTop: 6 },
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: 'Cairo_400Regular', color: Colors.textMuted },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '80%' },
  modalTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'center', marginBottom: 20 },
  modalInput: { backgroundColor: Colors.surfaceAlt, borderRadius: 12, padding: 14, fontSize: 16, fontFamily: 'Cairo_400Regular', color: Colors.text, borderWidth: 1, borderColor: Colors.borderLight, marginBottom: 12 },
  fieldLabel: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text, marginBottom: 8, textAlign: 'right' },
  sectionChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.borderLight },
  sectionChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  sectionChipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  attOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  attOption: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.borderLight },
  attOptionActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  attOptionText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.textSecondary },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.white },
});
