import { create } from 'zustand';
import {
  DEFAULT_ALERT_THRESHOLDS,
  DEFAULT_FILTERS,
  DEFAULT_SECURITY_POLICY,
} from '@/constants/alertDefaults';
import type {
  AlertThresholds,
  BranchRef,
  ColumnMapping,
  GlobalFilters,
  NormalizedCase,
  RawRow,
  SecurityPolicy,
  TabId,
} from '@/types/ems';
import { autoDetectColumns, normalizeCases } from '@/utils/normalizer';

interface EmsState {
  // 資料來源與狀態
  rawRows: RawRow[];
  headers: string[];
  normalizedCases: NormalizedCase[];
  branchRefs: BranchRef[];
  dataBadge: { text: string; tone: 'slate' | 'emerald' | 'amber' | 'blue' };
  sourceMode: 'none' | 'demo' | 'gas' | 'csv' | 'local' | 'paste';

  // 設定與對應
  activeTab: TabId;
  mergeVehicleNum: boolean;
  mapping: ColumnMapping;
  filters: GlobalFilters;
  alertThresholds: AlertThresholds;
  securityPolicy: SecurityPolicy;

  // GAS 連線與驗證狀態
  gasApiUrl: string;
  authToken: string;
  isGateUnlocked: boolean;

  // UI 狀態
  toastMsg: string | null;
  showAdvancedPanel: boolean;

  // Actions
  setActiveTab: (tab: TabId) => void;
  setMergeVehicleNum: (val: boolean) => void;
  setMapping: (mapping: ColumnMapping) => void;
  setFilter: <K extends keyof GlobalFilters>(key: K, value: GlobalFilters[K]) => void;
  resetFilters: () => void;
  setAlertThreshold: <K extends keyof AlertThresholds>(key: K, value: AlertThresholds[K]) => void;
  setBranchRefs: (refs: BranchRef[]) => void;
  setGasApiUrl: (url: string) => void;
  setAuthSession: (token: string, policy?: SecurityPolicy) => void;
  setSecurityPolicy: (policy: SecurityPolicy) => void;
  setShowAdvancedPanel: (show: boolean) => void;
  showToast: (msg: string) => void;

  loadRawDataset: (
    rows: RawRow[],
    headers: string[],
    badgeText: string,
    tone: 'slate' | 'emerald' | 'amber' | 'blue',
    sourceMode: EmsState['sourceMode']
  ) => void;
  reprocessNormalization: () => void;
  clearAllData: () => void;
}

const initialGasUrl =
  (import.meta.env.VITE_GAS_API_URL as string | undefined) ||
  (typeof localStorage !== 'undefined' ? localStorage.getItem('ems_gas_api_url') || '' : '');

export const useEmsStore = create<EmsState>((set, get) => ({
  rawRows: [],
  headers: [],
  normalizedCases: [],
  branchRefs: [],
  dataBadge: { text: '尚未載入資料', tone: 'slate' },
  sourceMode: 'none',

  activeTab: 'pivot',
  mergeVehicleNum: true,
  mapping: { branch: '', date: '', disease: '', category: '', location: '', personnel: '' },
  filters: { ...DEFAULT_FILTERS },
  alertThresholds: { ...DEFAULT_ALERT_THRESHOLDS },
  securityPolicy: { ...DEFAULT_SECURITY_POLICY },

  gasApiUrl: initialGasUrl,
  authToken: '',
  isGateUnlocked: true,

  toastMsg: null,
  showAdvancedPanel: false,

  setActiveTab: (tab) => set({ activeTab: tab }),

  setMergeVehicleNum: (val) => {
    set({ mergeVehicleNum: val });
    get().reprocessNormalization();
  },

  setMapping: (mapping) => {
    set({ mapping });
    get().reprocessNormalization();
  },

  setFilter: (key, value) =>
    set((state) => ({
      filters: { ...state.filters, [key]: value },
    })),

  resetFilters: () => set({ filters: { ...DEFAULT_FILTERS } }),

  setAlertThreshold: (key, value) =>
    set((state) => ({
      alertThresholds: { ...state.alertThresholds, [key]: value },
    })),

  setBranchRefs: (branchRefs) => set({ branchRefs }),

  setGasApiUrl: (url) => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('ems_gas_api_url', url);
    }
    set({ gasApiUrl: url });
  },

  setAuthSession: (token, policy) =>
    set((state) => ({
      authToken: token,
      isGateUnlocked: true,
      securityPolicy: policy ? { ...policy } : state.securityPolicy,
    })),

  setSecurityPolicy: (policy) => {
    set({ securityPolicy: policy, isGateUnlocked: !policy.isLocked || Boolean(get().authToken) });
    get().reprocessNormalization();
  },

  setShowAdvancedPanel: (show) => set({ showAdvancedPanel: show }),

  showToast: (msg) => {
    set({ toastMsg: msg });
    setTimeout(() => {
      if (get().toastMsg === msg) {
        set({ toastMsg: null });
      }
    }, 3200);
  },

  loadRawDataset: (rows, headers, badgeText, tone, sourceMode) => {
    const cleanHeaders = headers.length ? headers : rows.length ? Object.keys(rows[0]) : [];
    const mapping = autoDetectColumns(cleanHeaders);
    const { mergeVehicleNum, securityPolicy } = get();
    const normalizedCases = normalizeCases(rows, cleanHeaders, mapping, mergeVehicleNum, securityPolicy);
    set({
      rawRows: rows,
      headers: cleanHeaders,
      mapping,
      normalizedCases,
      filters: { ...DEFAULT_FILTERS },
      dataBadge: { text: badgeText, tone },
      sourceMode,
    });
  },

  reprocessNormalization: () => {
    const { rawRows, headers, mapping, mergeVehicleNum, securityPolicy } = get();
    if (!rawRows.length) return;
    const normalizedCases = normalizeCases(rawRows, headers, mapping, mergeVehicleNum, securityPolicy);
    set({ normalizedCases });
  },

  clearAllData: () =>
    set({
      rawRows: [],
      headers: [],
      normalizedCases: [],
      filters: { ...DEFAULT_FILTERS },
      dataBadge: { text: '尚未載入資料', tone: 'slate' },
      sourceMode: 'none',
    }),
}));

export function selectFilteredCases(
  cases: NormalizedCase[],
  filters: GlobalFilters
): NormalizedCase[] {
  const kw = filters.keyword.trim().toLowerCase();
  return cases.filter((item) => {
    if (filters.year !== 'ALL' && item.year !== filters.year) return false;
    if (filters.month !== 'ALL' && item.month !== filters.month) return false;
    if (filters.day !== 'ALL' && item.day !== filters.day) return false;
    if (filters.timeSlot !== 'ALL' && item.timeSlot !== filters.timeSlot) return false;
    if (filters.branch !== 'ALL' && item.branch !== filters.branch) return false;
    if (filters.disease !== 'ALL' && item.disease !== filters.disease) return false;
    if (kw) {
      const hay = `${item.year} ${item.month} ${item.day} ${item.branch} ${item.rawUnit} ${item.disease} ${item.hospital} ${item.locationDisplay} ${item.personnelDisplay} ${item.caseId}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
}
