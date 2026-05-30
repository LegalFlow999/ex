import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchCaseData, generateClientReport, fetchContractByCaseId, fetchRawIntake, generateStatement, fetchSettings, updateCaseStatus, updateIntake, createCalendarEvent, fetchCalendarEvents, deleteCalendarEvent } from '../services/api';
import { ComputeResponse, Contract, StatementPromptData, IntakeData, AppSettings, ConsultationLog, CalendarEvent, User } from '../types';
import { formatKoreanCurrency, formatNumber } from '../utils';
import { ArrowLeft, RefreshCw, AlertTriangle, Info, BadgeAlert, Copy, User as UserIcon, MapPin, Scale, Users, Sparkles, X, FileBarChart2, PenTool, CheckCircle, Clock, Edit, Feather, FileText, Calendar, Gavel, List, Plus, Loader2, XCircle, Edit2, Trash2, BookOpen } from 'lucide-react';
import Top3Cards from '../components/Top3Cards';
import CallLogSection from '../components/CallLogSection';
import ComparisonChart from '../components/ComparisonChart';
import { useAuth } from '../contexts/AuthContext';
import ConfirmationModal from '../components/ConfirmationModal';

const CaseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [data, setData] = useState<(ComputeResponse & { rawIntake: IntakeData | null }) | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Log Editing State
  const [editingLog, setEditingLog] = useState<{ id: string; content: string } | null>(null);
  const [isSavingLog, setIsSavingLog] = useState(false);
  
  // New Log State
  const [newLogContent, setNewLogContent] = useState('');
  const [isAddingLog, setIsAddingLog] = useState(false);
  
  // Events State
  const [caseEvents, setCaseEvents] = useState<CalendarEvent[]>([]);

  // Schedule State
  const [scheduleFollowUp, setScheduleFollowUp] = useState(false);
  const [followUp, setFollowUp] = useState({
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    title: ''
  });
  const [isScheduling, setIsScheduling] = useState(false);

  // Report State
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [generatedReport, setGeneratedReport] = useState('');

  // AI Statement State
  const [statementModalOpen, setStatementModalOpen] = useState(false);
  const [statementLoading, setStatementLoading] = useState(false);
  const [generatedStatement, setGeneratedStatement] = useState('');
  const [statementInputs, setStatementInputs] = useState({ debtReason: '', background: '' });

  // Modal State
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    isDestructive: false,
    confirmText: '확인'
  });

  const closeModal = () => setModalState({ ...modalState, isOpen: false });

  useEffect(() => {
    const loadData = async () => {
      if (!id || !currentUser) return;
      setLoading(true);
      setError(null);
      try {
        const [response, settingsResponse, allEvents] = await Promise.all([
            fetchCaseData(id),
            fetchSettings(),
            fetchCalendarEvents((currentUser as User).id)
        ]);
        
        setData(response);
        setSettings(settingsResponse);

        if (response?.client?.name) {
          const filteredEvents = allEvents.filter(event => event.clientName === response.client.name);
          setCaseEvents(filteredEvents);
        }

        const contractData = await fetchContractByCaseId(id);
        setContract(contractData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id, currentUser]);

  const handleStatusChange = async (newStatus: string) => {
      if (!data || !id) return;
      
      const oldStatus = data.status;
      // Optimistically update the UI
      setData({ ...data, status: newStatus });

      try {
          const success = await updateCaseStatus(id, newStatus);
          if (!success) throw new Error('API returned false');
      } catch(e) {
          console.error("Failed to update status", e);
          setData({ ...data, status: oldStatus });
          alert('상태 업데이트에 실패했습니다.');
      }
  };
  
  const handleCancelConsultation = (eventToCancel: CalendarEvent) => {
    setModalState({
      isOpen: true,
      title: '상담 취소 확인',
      message: `'${eventToCancel.title}' 상담을 취소하시겠습니까? 이 작업은 되돌릴 수 없습니다.`,
      onConfirm: async () => {
        closeModal();
        
        const originalEvents = caseEvents;
        setCaseEvents(prevEvents => prevEvents.filter(e => e.id !== eventToCancel.id));

        try {
          await handleStatusChange('client_cancelled');
          const success = await deleteCalendarEvent(eventToCancel.id);
          if (!success) {
            throw new Error('Failed to delete calendar event.');
          }
          alert('상담이 취소되었습니다.');
        } catch (error) {
          console.error("Error cancelling consultation:", error);
          alert('상담 취소에 실패했습니다.');
          setCaseEvents(originalEvents);
        }
      },
      isDestructive: true,
      confirmText: '상담 취소'
    });
  };

  const handleGenerateReport = async () => {
    if (!data) return;
    setReportModalOpen(true);
    if (generatedReport) return; 
    
    setReportLoading(true);
    try {
      const res = await generateClientReport({ caseId: data.caseId });
      setGeneratedReport(res.reportText);
    } catch (e) {
      setGeneratedReport("보고서 생성 중 오류가 발생했습니다.");
    } finally {
      setReportLoading(false);
    }
  };
  
  const handleGenerateStatement = async () => {
    if (!data || !statementInputs.debtReason || !statementInputs.background) {
      alert("핵심 내용을 모두 입력해주세요.");
      return;
    }
    setStatementLoading(true);
    try {
      const promptData: StatementPromptData = {
        caseId: data.caseId,
        debtReason: statementInputs.debtReason,
        background: statementInputs.background
      };
      const result = await generateStatement(promptData);
      setGeneratedStatement(result);
    } catch (e) {
      setGeneratedStatement("진술서 생성 중 오류가 발생했습니다: " + (e as Error).message);
    } finally {
      setStatementLoading(false);
    }
  };

  const handleEditInfo = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const rawData = await fetchRawIntake(id);
      if (rawData) {
        navigate('/intake', { state: { editMode: