import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from '../portal/portalRouter';
import { usePortal } from '../context/PortalContext';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import {
  ExternalLink,
  Maximize2,
  Minus,
  Plus,
  Scan,
  X,
} from 'lucide-react';
import { Survey, SURVEY_STATUS_LABELS, isRevisionStatus } from '../types/domain';

type MapStyleMode = 'STREETS' | 'HYBRID';

const GOOGLE_STREETS_URL = 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';
const GOOGLE_HYBRID_URL = 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';
const CARTO_FALLBACK_URL =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

const DEFAULT_CENTER: [number, number] = [-2.5, 118.0];
const DEFAULT_ZOOM = 5;
const CLUSTER_RADIUS_PX = 44;

type StatusGroup = 'DRAFT' | 'WAITING' | 'FIELD' | 'DONE';

const STATUS_GROUP_META: Record<StatusGroup, { color: string; label: string }> = {
  DRAFT: { color: '#D97706', label: 'Draf & Ditunda' },
  WAITING: { color: '#4F46E5', label: 'Menunggu Verifikasi' },
  FIELD: { color: '#059669', label: 'Di Lapangan' },
  DONE: { color: '#475569', label: 'Selesai' },
};

function getStatusGroup(status: string): StatusGroup {
  if (status === 'WAITING_ADMIN_VERIFY') return 'WAITING';
  if (status === 'ON_SURVEY') return 'FIELD';
  if (status === 'RETURN_CHECKED' || status === 'COMPLETED') return 'DONE';
  if (status === 'DRAFT' || status === 'POSTPONED' || isRevisionStatus(status)) return 'DRAFT';
  return 'DRAFT';
}

const pinIconCache = new Map<string, L.DivIcon>();

function getPinIcon(color: string): L.DivIcon {
  const cached = pinIconCache.get(color);
  if (cached) return cached;
  const icon = L.divIcon({
    className: 'custom-leaflet-pin',
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 36 46" style="display:block;overflow:visible;filter:drop-shadow(0 3px 4px rgba(15,23,42,0.32));">
      <path d="M18 2C10.268 2 4 8.268 4 16c0 10.5 11.4 22.8 13.6 29.5Q18 46.3 18.4 45.5C20.6 38.8 32 26.5 32 16 32 8.268 25.732 2 18 2Z" fill="${color}" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" />
      <circle cx="18" cy="16" r="6" fill="#FFFFFF" />
    </svg>`,
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -38],
  });
  pinIconCache.set(color, icon);
  return icon;
}

function getClusterIcon(count: number): L.DivIcon {
  const size = count >= 100 ? 50 : count >= 10 ? 44 : 38;
  return L.divIcon({
    className: 'custom-leaflet-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:#4F46E5;border:3px solid #FFFFFF;box-shadow:0 0 0 4px rgba(79,70,229,0.28),0 4px 10px rgba(15,23,42,0.35);color:#FFFFFF;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center;font-family:Inter,sans-serif;">${count}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

interface ClusterItem {
  key: string;
  lat: number;
  lng: number;
  surveys: Survey[];
}

function buildClusters(surveys: Survey[], map: L.Map, zoom: number): ClusterItem[] {
  const clusters: Array<{
    px: L.Point;
    surveys: Survey[];
    sumLat: number;
    sumLng: number;
  }> = [];

  for (const s of surveys) {
    const pt = map.project([s.latitude, s.longitude], zoom);
    let target: (typeof clusters)[number] | null = null;
    for (const c of clusters) {
      if (c.px.distanceTo(pt) <= CLUSTER_RADIUS_PX) {
        target = c;
        break;
      }
    }
    if (target) {
      target.surveys.push(s);
      target.sumLat += s.latitude;
      target.sumLng += s.longitude;
      const n = target.surveys.length;
      target.px = L.point(
        (target.px.x * (n - 1) + pt.x) / n,
        (target.px.y * (n - 1) + pt.y) / n
      );
    } else {
      clusters.push({ px: pt, surveys: [s], sumLat: s.latitude, sumLng: s.longitude });
    }
  }

  return clusters.map((c) => ({
    key: c.surveys.map((s) => s.id).join('-'),
    lat: c.sumLat / c.surveys.length,
    lng: c.sumLng / c.surveys.length,
    surveys: c.surveys,
  }));
}

interface MapBridgeProps {
  points: Survey[];
  onMapReady: (map: L.Map | null) => void;
  onZoomChange: (zoom: number) => void;
  fitSignal: number;
}

const MapBridge: React.FC<MapBridgeProps> = ({ points, onMapReady, onZoomChange, fitSignal }) => {
  const map = useMap();

  const pointsKey = useMemo(
    () => points.map((p) => `${p.id}:${p.latitude},${p.longitude}`).join('|'),
    [points]
  );

  useEffect(() => {
    onMapReady(map);
    onZoomChange(map.getZoom());
    const rafId = window.requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    const timerId = window.setTimeout(() => map.invalidateSize({ animate: false }), 250);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => map.invalidateSize({ animate: false }));
      observer.observe(map.getContainer());
    }
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      observer?.disconnect();
      onMapReady(null);
    };
  }, [map, onMapReady, onZoomChange]);

  // Auto-fit bounds saat data dimuat / berubah, serta saat "Lihat Semua Titik" ditekan
  useEffect(() => {
    if (points.length === 0) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: false });
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.latitude, p.longitude] as [number, number]));
    map.invalidateSize({ animate: false });
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 12 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointsKey, fitSignal, map]);

  useMapEvents({
    zoomend() {
      onZoomChange(map.getZoom());
    },
  });

  return null;
};

interface TicketListPopupProps {
  surveys: Survey[];
  onOpen: (s: Survey) => void;
}

const TicketListContent: React.FC<TicketListPopupProps> = ({ surveys, onOpen }) => (
  <div className="text-xs min-w-[220px] max-w-[260px]">
    {surveys.length > 1 && (
      <div className="font-bold text-slate-700 dark:text-slate-200 mb-1.5">
        {surveys.length} Tiket di Lokasi Ini
      </div>
    )}
    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
      {surveys.map((s) => {
        const group = STATUS_GROUP_META[getStatusGroup(s.status)];
        return (
          <div
            key={s.id}
            className="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-700/80 last:border-b-0 last:pb-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                {s.surveyCode}
              </span>
              <span
                className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                title={SURVEY_STATUS_LABELS[s.status] || s.status}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: group.color }}
                />
                {group.label}
              </span>
            </div>
            <div className="font-bold text-slate-900 dark:text-slate-100 leading-snug">
              {s.title}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {[s.district, s.city, s.province].filter(Boolean).join(', ') || s.locationName}
            </div>
            <button
              type="button"
              onClick={() => onOpen(s)}
              className="w-full px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold text-[11px] hover:bg-indigo-700 dark:hover:bg-indigo-500 transition"
            >
              Buka Detail Survei →
            </button>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${s.latitude},${s.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
            >
              <ExternalLink className="w-3 h-3" />
              Buka di Google Maps
            </a>
          </div>
        );
      })}
    </div>
  </div>
);

interface MapViewProps {
  surveys: Survey[];
  mapMode: MapStyleMode;
  useFallback: boolean;
  onFallback: () => void;
  onChangeMode: (mode: MapStyleMode) => void;
  onExpand?: () => void;
  onClose?: () => void;
  className?: string;
}

const MapView: React.FC<MapViewProps> = ({
  surveys,
  mapMode,
  useFallback,
  onFallback,
  onChangeMode,
  onExpand,
  onClose,
  className = 'w-full h-full',
}) => {
  const navigate = useNavigate();
  const { isAdminPortal } = usePortal();
  const mapRef = useRef<L.Map | null>(null);
  const [zoom, setZoom] = useState<number>(DEFAULT_ZOOM);
  const [fitSignal, setFitSignal] = useState<number>(0);
  const [ready, setReady] = useState<boolean>(false);
  const [listCluster, setListCluster] = useState<ClusterItem | null>(null);

  const validPoints = useMemo(
    () =>
      surveys.filter(
        (s) =>
          typeof s.latitude === 'number' &&
          typeof s.longitude === 'number' &&
          !Number.isNaN(s.latitude) &&
          !Number.isNaN(s.longitude)
      ),
    [surveys]
  );

  const handleMapReady = useCallback((m: L.Map | null) => {
    mapRef.current = m;
    setReady(!!m);
  }, []);

  const handleZoomChange = useCallback((z: number) => {
    setZoom(z);
    setListCluster(null);
  }, []);

  const clusters = useMemo(() => {
    const m = mapRef.current;
    if (!m || !ready) return [] as ClusterItem[];
    return buildClusters(validPoints, m, zoom);
  }, [validPoints, zoom, ready]);

  const openSurvey = (s: Survey) => {
    if (isAdminPortal) {
      if (s.status === 'WAITING_ADMIN_VERIFY') {
        navigate(`/portal/admin/verification/${s.surveyCode}`);
      } else if (s.status === 'RETURN_CHECKED' || s.status === 'COMPLETED') {
        navigate(`/portal/admin/surveys/${s.surveyCode}/confirm-return`);
      } else if (s.status === 'ON_SURVEY') {
        navigate(`/portal/admin/surveys/${s.surveyCode}/approved`);
      } else {
        navigate(`/portal/admin/surveys/${s.surveyCode}/print-checklist`);
      }
      return;
    }

    if (s.status === 'ON_SURVEY') {
      navigate(`/portal/user/surveys/${s.surveyCode}/approved`);
    } else if (s.status === 'WAITING_ADMIN_VERIFY') {
      navigate(`/portal/user/surveys/${s.surveyCode}/step4`);
    } else if (s.status === 'RETURN_CHECKED') {
      navigate(`/portal/user/surveys/${s.surveyCode}/return-checklist`);
    } else if (s.status === 'COMPLETED') {
      navigate(`/portal/user/surveys/${s.surveyCode}/print-checklist`);
    } else if (isRevisionStatus(s.status)) {
      navigate(`/portal/user/surveys/${s.surveyCode}/revision`);
    } else {
      navigate(`/portal/user/surveys/${s.surveyCode}/step3`);
    }
  };

  const handleClusterClick = (c: ClusterItem) => {
    const m = mapRef.current;
    if (!m) return;
    const identical = c.surveys.every(
      (s) =>
        Math.abs(s.latitude - c.surveys[0].latitude) < 1e-5 &&
        Math.abs(s.longitude - c.surveys[0].longitude) < 1e-5
    );
    if (identical || m.getZoom() >= 17) {
      setListCluster(c);
      return;
    }
    const bounds = L.latLngBounds(c.surveys.map((s) => [s.latitude, s.longitude] as [number, number]));
    m.fitBounds(bounds, { padding: [60, 60], maxZoom: 18 });
  };

  const tileUrl = useFallback
    ? CARTO_FALLBACK_URL
    : mapMode === 'HYBRID'
    ? GOOGLE_HYBRID_URL
    : GOOGLE_STREETS_URL;

  const btnCls =
    'w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition';

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom={true}
        zoomControl={false}
        className={`${className} z-0`}
      >
        <TileLayer
          key={`${mapMode}-${useFallback ? 'fallback' : 'primary'}`}
          attribution={useFallback ? '&copy; OpenStreetMap &copy; CARTO' : '&copy; Google Maps'}
          url={tileUrl}
          eventHandlers={{ tileerror: onFallback }}
        />
        <MapBridge
          points={validPoints}
          onMapReady={handleMapReady}
          onZoomChange={handleZoomChange}
          fitSignal={fitSignal}
        />
        {clusters.map((c) =>
          c.surveys.length === 1 ? (
            <Marker
              key={c.key}
              position={[c.surveys[0].latitude, c.surveys[0].longitude]}
              icon={getPinIcon(STATUS_GROUP_META[getStatusGroup(c.surveys[0].status)].color)}
            >
              <Popup>
                <TicketListContent surveys={c.surveys} onOpen={openSurvey} />
              </Popup>
            </Marker>
          ) : (
            <Marker
              key={`cluster-${c.key}`}
              position={[c.lat, c.lng]}
              icon={getClusterIcon(c.surveys.length)}
              eventHandlers={{ click: () => handleClusterClick(c) }}
            />
          )
        )}
        {listCluster && (
          <Popup
            position={[listCluster.lat, listCluster.lng]}
            eventHandlers={{ remove: () => setListCluster(null) }}
          >
            <TicketListContent surveys={listCluster.surveys} onOpen={openSurvey} />
          </Popup>
        )}
      </MapContainer>

      {/* Top-Left: Switcher */}
      <div className="absolute top-3 left-3 z-[400] flex items-center gap-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        {(['STREETS', 'HYBRID'] as MapStyleMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onChangeMode(mode)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap ${
              mapMode === mode
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {mode === 'STREETS' ? 'Peta Jalan' : 'Satelit Hibrida'}
          </button>
        ))}
      </div>

      {/* Top-Right: Expand/Close + Zoom + Fit All */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col gap-1.5 items-end">
        {onExpand && (
          <button
            type="button"
            onClick={onExpand}
            title="Perbesar Peta"
            aria-label="Perbesar Peta"
            className="w-8 h-8 flex items-center justify-center bg-white/95 dark:bg-slate-900/95 backdrop-blur rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 dark:hover:bg-indigo-600 hover:text-white dark:hover:text-white transition"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Tutup (Esc)"
            aria-label="Tutup peta"
            className="w-8 h-8 flex items-center justify-center bg-white/95 dark:bg-slate-900/95 backdrop-blur rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-slate-700 dark:text-slate-200 hover:bg-rose-600 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <div className="flex flex-col bg-white/95 dark:bg-slate-900/95 backdrop-blur rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            title="Perbesar zoom"
            aria-label="Perbesar zoom"
            className={`${btnCls} border-b border-slate-200/80 dark:border-slate-700/80`}
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            title="Perkecil zoom"
            aria-label="Perkecil zoom"
            className={btnCls}
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setFitSignal((n) => n + 1)}
          title="Lihat Semua Titik"
          aria-label="Lihat Semua Titik"
          className="w-8 h-8 flex items-center justify-center bg-white/95 dark:bg-slate-900/95 backdrop-blur rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white dark:hover:text-white transition"
        >
          <Scan className="w-4 h-4" />
        </button>
      </div>

      {/* Top-Left second row: Lihat Semua Titik label (desktop) */}
      <button
        type="button"
        onClick={() => setFitSignal((n) => n + 1)}
        className="absolute top-14 left-3 z-[400] hidden sm:inline-flex items-center gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-700 dark:hover:text-indigo-300 transition"
      >
        <Scan className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
        Lihat Semua Titik
      </button>

      {/* Legend */}
      <div className="absolute bottom-6 left-3 z-[400] bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm shadow-sm border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 max-w-[calc(100%-24px)]">
        {(Object.keys(STATUS_GROUP_META) as StatusGroup[]).map((g) => (
          <span
            key={g}
            className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-white dark:border-slate-900 shadow-sm"
              style={{ background: STATUS_GROUP_META[g].color }}
            />
            {STATUS_GROUP_META[g].label}
          </span>
        ))}
      </div>
    </div>
  );
};

interface DashboardSurveyMapProps {
  surveys: Survey[];
  heightClass?: string;
}

export const DashboardSurveyMap: React.FC<DashboardSurveyMapProps> = ({
  surveys,
  heightClass = 'h-80',
}) => {
  const [mapMode, setMapMode] = useState<MapStyleMode>('STREETS');
  const [useFallback, setUseFallback] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const changeMode = useCallback((mode: MapStyleMode) => {
    setUseFallback(false);
    setMapMode(mode);
  }, []);
  const markFallback = useCallback(() => setUseFallback(true), []);

  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  const modal =
    isFullscreen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[9998] bg-slate-900/75 backdrop-blur-sm"
            onClick={() => setIsFullscreen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Peta Sebaran Layar Penuh"
          >
            <div
              className="fixed inset-4 z-[9999] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Peta Sebaran Lokasi Survei BMKG
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                    {surveys.length} Titik Survei
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                  Tekan <kbd className="font-mono text-indigo-600 dark:text-indigo-400">Esc</kbd> untuk menutup
                </span>
              </div>
              <div className="flex-1 min-h-0 bg-slate-100 dark:bg-slate-950">
                <MapView
                  surveys={surveys}
                  mapMode={mapMode}
                  useFallback={useFallback}
                  onFallback={markFallback}
                  onChangeMode={changeMode}
                  onClose={() => setIsFullscreen(false)}
                />
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div className={`relative w-full ${heightClass} bg-slate-100 dark:bg-slate-950 overflow-hidden`}>
        <MapView
          surveys={surveys}
          mapMode={mapMode}
          useFallback={useFallback}
          onFallback={markFallback}
          onChangeMode={changeMode}
          onExpand={() => setIsFullscreen(true)}
        />
      </div>
      {modal}
    </>
  );
};

export default DashboardSurveyMap;
