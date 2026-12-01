export type RawRow = Record<string, string | number | boolean | null | undefined>;

export type TabId =
  | 'pivot'
  | 'alerts'
  | 'clinical'
  | 'temporal'
  | 'hotspot'
  | 'map'
  | 'personnel'
  | 'raw';

export interface SecurityPolicy {
  isLocked: boolean;
  maskAddress: boolean;
  jitterCoords: boolean;
  stripPatientName: boolean;
}

export interface ColumnMapping {
  branch: string;
  date: string;
  disease: string;
  category: string;
  location: string;
  personnel: string;
}

export interface BranchRef {
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
}

export interface NormalizedCase {
  id: string;
  caseId: string;
  sysId: string;
  rawDate: string;
  year: string;
  month: string;
  day: string;
  weekday: string;
  hour: number | null;
  timeSlot: string;
  branch: string;
  rawUnit: string;
  disease: string;
  caseType: string;
  category: string;
  district: string;
  locationDisplay: string;
  locationClean: string;
  lat: number | null;
  lng: number | null;
  isApproxCoord: boolean;
  hospital: string;
  transportStatus: '已送醫' | '未送醫/拒送';
  nonTransportReason: string;
  isOhca: boolean;
  isMajorTrauma: boolean;
  isStroke: boolean;
  isMI: boolean;
  criticalCategory: string;
  ohcaLayer: string;
  isBystanderCpr: boolean;
  isPadUsed: boolean;
  isRosc: boolean;
  isCritical: boolean;
  bystanderCprLabel: string;
  roscLabel: string;
  criticalLabel: string;
  triageLevel: string;
  ageNum: number | null;
  ageGroup: string;
  turnoutMin: number | null;
  responseMin: number | null;
  onSceneMin: number | null;
  transportMin: number | null;
  hospitalTurnaroundMin: number | null;
  returnMin: number | null;
  totalMissionMin: number | null;
  hasTimeInversion: boolean;
  rawTimeAnomaly: string;
  timelineStr: string;
  responseBucket: string;
  hospitalBucket: string;
  totalMissionBucket: string;
  personnelList: string[];
  personnelDisplay: string;
}

export interface AlertTag {
  text: string;
  cls: string;
}

export interface AlertCase extends NormalizedCase {
  alertTags: AlertTag[];
}

export interface GlobalFilters {
  year: string;
  month: string;
  day: string;
  timeSlot: string;
  branch: string;
  disease: string;
  keyword: string;
}

export interface AlertThresholds {
  totalMissionMin: number;
  hospitalTurnaroundMin: number;
  responseMin: number;
  includeCritical: boolean;
  includeAnomaly: boolean;
  sortBy: 'tagsDesc' | 'totalDesc' | 'hospDesc' | 'respDesc';
}
