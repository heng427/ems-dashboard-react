import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.heat';
import { Crosshair, Download, Layers, Navigation } from 'lucide-react';
import { DEFAULT_BRANCH_COORDS } from '@/constants/landmarks';
import type { BranchRef, NormalizedCase } from '@/types/ems';

type TileKey = 'nlsc' | 'osm' | 'carto';
type PointFilter = 'ALL' | 'CRITICAL' | 'OHCA' | 'TRAUMA' | 'STROKE' | 'MI' | 'GENERAL';

const TILE_CONFIGS: Record<TileKey, { url: string; attribution: string }> = {
  nlsc: {
    url: 'https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}',
    attribution: '© 內政部國土測繪中心 (NLSC)',
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
  },
  carto: {
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '© CARTO',
  },
};

export function MapTab({
  cases,
  branchRefs,
  isActive,
}: {
  cases: NormalizedCase[];
  branchRefs: BranchRef[];
  isActive: boolean;
}) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const heatLayerRef = useRef<L.Layer | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const branchLayerRef = useRef<L.LayerGroup | null>(null);

  const [tileKey, setTileKey] = useState<TileKey>('nlsc');
  const [showHeat, setShowHeat] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);
  const [showBranches, setShowBranches] = useState(true);
  const [pointFilter, setPointFilter] = useState<PointFilter>('ALL');
  const [branchFilter, setBranchFilter] = useState('ALL');

  const branches = useMemo(() => Array.from(new Set(cases.map((d) => d.branch))).sort(), [cases]);

  const geoCases = useMemo(() => {
    return cases
      .filter((d) => d.lat !== null && d.lng !== null)
      .filter((d) => {
        if (branchFilter !== 'ALL' && d.branch !== branchFilter) return false;
        if (pointFilter === 'CRITICAL') return d.isOhca || d.isMajorTrauma || d.isStroke || d.isMI;
        if (pointFilter === 'OHCA') return d.isOhca;
        if (pointFilter === 'TRAUMA') return d.isMajorTrauma;
        if (pointFilter === 'STROKE') return d.isStroke;
        if (pointFilter === 'MI') return d.isMI;
        if (pointFilter === 'GENERAL') return !d.isOhca && !d.isMajorTrauma && !d.isStroke && !d.isMI;
        return true;
      })
      .slice(0, 1500);
  }, [cases, pointFilter, branchFilter]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [25.105, 121.515],
      zoom: 13,
    });
    mapRef.current = map;
    markerLayerRef.current = L.layerGroup().addTo(map);
    branchLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (isActive && mapRef.current) {
      setTimeout(() => mapRef.current?.invalidateSize(), 150);
    }
  }, [isActive]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_CONFIGS[tileKey];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [tileKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }
    const size = map.getSize();
    if (isActive && showHeat && geoCases.length && size.x > 0 && size.y > 0) {
      const heatPoints = geoCases.map((d) => [d.lat as number, d.lng as number, d.isOhca ? 1.0 : 0.55]);
      const heatFactory = (L as unknown as { heatLayer: (pts: number[][], opts: object) => L.Layer }).heatLayer;
      if (typeof heatFactory === 'function') {
        heatLayerRef.current = heatFactory(heatPoints, {
          radius: 24,
          blur: 18,
          maxZoom: 17,
        }).addTo(map);
      }
    }

    const markerGroup = markerLayerRef.current;
    if (markerGroup) {
      markerGroup.clearLayers();
      if (showMarkers) {
        geoCases.forEach((d) => {
          const color = d.isOhca
            ? '#e11d48'
            : d.isMajorTrauma
              ? '#f59e0b'
              : d.isStroke
                ? '#4f46e5'
                : d.isMI
                  ? '#db2777'
                  : '#3b82f6';
          const circle = L.circleMarker([d.lat as number, d.lng as number], {
            radius: d.isOhca ? 7 : 5,
            color: '#ffffff',
            weight: 1.5,
            fillColor: color,
            fillOpacity: 0.88,
          });
          circle.bindPopup(
            `<div style="font-size:12px;line-height:1.5">
              <strong>${d.branch} (${d.rawUnit})</strong><br/>
              原因：<b>${d.disease}</b> (${d.criticalCategory})<br/>
              日期：${d.rawDate} ${d.timeSlot}<br/>
              地點：${d.locationDisplay}${d.isApproxCoord ? ' (地標估算)' : ''}<br/>
              送醫：${d.hospital}
            </div>`
          );
          circle.addTo(markerGroup);
        });
      }
    }

    const branchGroup = branchLayerRef.current;
    if (branchGroup) {
      branchGroup.clearLayers();
      if (showBranches) {
        const refMap = new Map<string, { lat: number; lng: number; address: string }>();
        Object.entries(DEFAULT_BRANCH_COORDS).forEach(([k, v]) => refMap.set(k, v));
        branchRefs.forEach((b) => {
          if (b.lat && b.lng) refMap.set(b.name, { lat: b.lat, lng: b.lng, address: b.address });
        });

        refMap.forEach((info, name) => {
          const icon = L.divIcon({
            className: 'custom-branch-icon',
            html: `<div style="background:#0f172a;color:#fff;font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;border:2px solid #10b981;white-space:nowrap;box-shadow:0 2px 4px rgba(0,0,0,.3)">消 ${name}</div>`,
            iconSize: [48, 22],
          });
          L.marker([info.lat, info.lng], { icon })
            .bindPopup(`<b>${name}分隊</b><br/>${info.address}`)
            .addTo(branchGroup);
        });
      }
    }
  }, [geoCases, showHeat, showMarkers, showBranches, branchRefs]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map || !geoCases.length) return;
    const bounds = L.latLngBounds(geoCases.map((d) => [d.lat as number, d.lng as number]));
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
  };

  const handleExportMyMaps = () => {
    if (!geoCases.length) return;
    const header = ['名稱', '分隊', '急救原因', '分類', '緯度', '經度', '去識別化地點'];
    const lines = [
      header.join(','),
      ...geoCases.map((d) =>
        [
          `"${d.caseId || d.id}"`,
          `"${d.branch}"`,
          `"${d.disease}"`,
          `"${d.criticalCategory}"`,
          d.lat,
          d.lng,
          `"${d.locationDisplay.replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'EMS_GoogleMyMaps_熱點匯入.csv';
    a.click();
  };

  return (
    <div className="p-5 space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-blue-950">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            目前可於地圖定位 <strong>{geoCases.length.toLocaleString()}</strong> 筆案件（已啟用 GIS ±30m 微幅模糊保護）
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportMyMaps}
            disabled={!geoCases.length}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            匯出 Google My Maps CSV
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            disabled={!geoCases.length}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            自動縮放至案件熱區
          </button>
        </div>
      </div>

      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-blue-600" />
            底圖與圖層：
          </span>
          <select
            value={tileKey}
            onChange={(e) => setTileKey(e.target.value as TileKey)}
            className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-slate-800 outline-none"
          >
            <option value="nlsc">🇹🇼 臺灣通用電子地圖 (內政部國土測繪中心)</option>
            <option value="osm">🌍 OpenStreetMap 標準街道圖</option>
            <option value="carto">🗺️ Carto 簡潔淺色底圖</option>
          </select>
          <label className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={showHeat} onChange={(e) => setShowHeat(e.target.checked)} />
            <span>🔥 熱區密度圖</span>
          </label>
          <label className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={showMarkers} onChange={(e) => setShowMarkers(e.target.checked)} />
            <span>📍 案件分色點位</span>
          </label>
          <label className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={showBranches} onChange={(e) => setShowBranches(e.target.checked)} />
            <span>🚒 分隊駐地</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={pointFilter}
            onChange={(e) => setPointFilter(e.target.value as PointFilter)}
            className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 outline-none"
          >
            <option value="ALL">全部案件 (最多 1,500 點)</option>
            <option value="CRITICAL">四大急重症合計</option>
            <option value="OHCA">🔴 僅顯示 OHCA</option>
            <option value="TRAUMA">🟠 僅顯示重大創傷</option>
            <option value="STROKE">🟣 僅顯示腦中風</option>
            <option value="MI">🩷 僅顯示心肌梗塞</option>
            <option value="GENERAL">🔵 僅顯示一般救護</option>
          </select>
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 outline-none"
          >
            <option value="ALL">🚒 全部分隊</option>
            {branches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 px-3 py-2 bg-white rounded-lg border border-slate-200 text-xs text-slate-600">
        <span className="font-bold text-slate-800">圖例：</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-rose-600 inline-block" />
          OHCA
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
          重大創傷
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-indigo-600 inline-block" />
          腦中風
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-pink-600 inline-block" />
          心肌梗塞
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
          一般救護
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">消</span>
          分隊駐地
        </span>
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-slate-100">
        <div ref={mapContainerRef} style={{ height: '550px', width: '100%' }} />
      </div>
    </div>
  );
}
