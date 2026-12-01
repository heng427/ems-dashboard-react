import { useMemo, useState } from 'react';
import {
  BellRing,
  Clock,
  FlameKindling,
  HeartPulse,
  ListFilter,
  Map as MapIcon,
  Table2,
  Users,
} from 'lucide-react';
import { DataSourceBar } from '@/components/layout/DataSourceBar';
import { GlobalFilterBar } from '@/components/layout/GlobalFilterBar';
import { Header } from '@/components/layout/Header';
import { KpiGrid } from '@/components/layout/KpiGrid';
import { AlertBanner } from '@/components/modals/AlertBanner';
import { SecurityGateModal } from '@/components/modals/SecurityGateModal';
import { AlertsTab } from '@/features/alerts/AlertsTab';
import { ClinicalTab } from '@/features/clinical/ClinicalTab';
import { HotspotTab } from '@/features/hotspot/HotspotTab';
import { MapTab } from '@/features/map/MapTab';
import { PersonnelTab } from '@/features/personnel/PersonnelTab';
import { PivotTab } from '@/features/pivot/PivotTab';
import { RawTab } from '@/features/raw/RawTab';
import { TemporalTab } from '@/features/temporal/TemporalTab';
import { selectFilteredCases, useEmsStore } from '@/store/useEmsStore';
import type { TabId } from '@/types/ems';
import { computeAlertCases } from '@/utils/stats';

export default function App() {
  const {
    normalizedCases,
    branchRefs,
    filters,
    alertThresholds,
    activeTab,
    setActiveTab,
    toastMsg,
  } = useEmsStore();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingSyncAction, setPendingSyncAction] = useState<(() => Promise<void>) | null>(null);

  const filteredCases = useMemo(
    () => selectFilteredCases(normalizedCases, filters),
    [normalizedCases, filters]
  );

  const alertSummary = useMemo(
    () => computeAlertCases(filteredCases, alertThresholds),
    [filteredCases, alertThresholds]
  );

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'pivot', label: '多維度動態樞紐分析', icon: <Table2 className="w-4 h-4" /> },
    {
      id: 'alerts',
      label: '特殊個案與極端時間警示',
      icon: <BellRing className="w-4 h-4 text-red-600" />,
      badge: alertSummary.flagged.length,
    },
    { id: 'clinical', label: '四大急重症與醫院流向', icon: <HeartPulse className="w-4 h-4 text-rose-600" /> },
    { id: 'temporal', label: '24H尖峰與P10/P90時間稽核', icon: <Clock className="w-4 h-4 text-blue-600" /> },
    { id: 'hotspot', label: '地點熱點與趨勢圖表', icon: <FlameKindling className="w-4 h-4 text-amber-600" /> },
    { id: 'map', label: '空間熱區地圖 (GIS)', icon: <MapIcon className="w-4 h-4 text-red-600" /> },
    { id: 'personnel', label: '人員出勤負荷', icon: <Users className="w-4 h-4 text-emerald-600" /> },
    { id: 'raw', label: '原始案件明細', icon: <ListFilter className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-800">
      <Header />

      <main className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 flex-grow space-y-5">
        <DataSourceBar
          onRequireAuth={(action) => {
            setPendingSyncAction(() => action);
            setAuthModalOpen(true);
          }}
        />

        <AlertBanner flaggedCount={alertSummary.flagged.length} counts={alertSummary.counts} />

        <GlobalFilterBar />

        <KpiGrid filteredCases={filteredCases} totalCount={normalizedCases.length} />

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="border-b border-slate-200 px-4 sm:px-6 flex overflow-x-auto gap-3 sm:gap-4 bg-slate-50/80">
            {tabs.map((t) => {
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`py-3.5 px-2 text-xs sm:text-sm whitespace-nowrap flex items-center gap-1.5 cursor-pointer border-b-[3px] transition ${
                    isActive
                      ? 'border-red-600 text-slate-900 font-bold bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                  {t.badge !== undefined && (
                    <span className="bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === 'pivot' && <PivotTab cases={filteredCases} />}
          {activeTab === 'alerts' && (
            <AlertsTab flagged={alertSummary.flagged} counts={alertSummary.counts} />
          )}
          {activeTab === 'clinical' && <ClinicalTab cases={filteredCases} />}
          {activeTab === 'temporal' && <TemporalTab cases={filteredCases} />}
          {activeTab === 'hotspot' && <HotspotTab cases={filteredCases} branchRefs={branchRefs} />}
          <div className={activeTab === 'map' ? 'block' : 'hidden'}>
            {activeTab === 'map' && (
              <MapTab cases={filteredCases} branchRefs={branchRefs} isActive={true} />
            )}
          </div>
          {activeTab === 'personnel' && <PersonnelTab cases={filteredCases} />}
          {activeTab === 'raw' && <RawTab cases={filteredCases} />}
        </div>
      </main>

      <SecurityGateModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={async () => {
          if (pendingSyncAction) await pendingSyncAction();
        }}
      />

      {toastMsg && (
        <div className="fixed bottom-5 right-5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-xs sm:text-sm z-50">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
