import type { AlertThresholds, GlobalFilters, SecurityPolicy } from '@/types/ems';

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholds = {
  totalMissionMin: 90,
  hospitalTurnaroundMin: 30,
  responseMin: 8,
  includeCritical: true,
  includeAnomaly: true,
  sortBy: 'tagsDesc',
};

export const DEFAULT_FILTERS: GlobalFilters = {
  year: 'ALL',
  month: 'ALL',
  day: 'ALL',
  timeSlot: 'ALL',
  branch: 'ALL',
  disease: 'ALL',
  keyword: '',
};

export const DEFAULT_SECURITY_POLICY: SecurityPolicy = {
  isLocked: false,
  maskAddress: true,
  jitterCoords: true,
  stripPatientName: true,
};

export const TIME_SLOT_ORDER = [
  '早班尖峰 (06-12時)',
  '午間時段 (12-18時)',
  '晚間尖峰 (18-24時)',
  '深夜凌晨 (00-06時)',
  '時段未詳',
];
