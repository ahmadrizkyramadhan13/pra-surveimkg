import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  Check,
  ExternalLink,
  LocateFixed,
  MapPin,
  Maximize2,
  Minus,
  Plus,
} from 'lucide-react';

type MapStyleMode = 'STREETS' | 'HYBRID';

const GOOGLE_STREETS_URL = 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';
const GOOGLE_HYBRID_URL = 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';
const CARTO_FALLBACK_URL =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

/**
 * Modern Google-Maps-style SVG teardrop pin (Indigo / Red-Indigo with subtle drop shadow).
 * Exact dimensions: 36x46 with iconAnchor [18, 46] at the bottom pointed apex.
 * Zero extra margin/transform offset so Leaflet locks the tip strictly to [lat, lng] at all zoom levels.
 */
const customPinIcon = L.divIcon({
  className: 'custom-leaflet-pin',
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46" style="display:block;overflow:visible;filter:drop-shadow(0 3px 5px rgba(15,23,42,0.32));">
    <ellipse cx="18" cy="45.2" rx="5.5" ry="1.8" fill="rgba(15,23,42,0.28)" />
    <path d="M18 2C10.268 2 4 8.268 4 16c0 10.5 11.4 22.8 13.6 29.5Q18 46.3 18.4 45.5C20.6 38.8 32 26.5 32 16 32 8.268 25.732 2 18 2Z" fill="#4F46E5" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round" />
    <path d="M18 4.2c-6.4 0-11.6 5.1-11.8 11.5 1.8-4.7 6.3-8 11.8-8 5.5 0 10 3.3 11.8 8C29.6 9.3 24.4 4.2 18 4.2Z" fill="rgba(255,255,255,0.18)" />
    <circle cx="18" cy="16" r="5.6" fill="#FFFFFF" />
    <circle cx="18" cy="16" r="2.4" fill="#DC2626" />
  </svg>`,
  iconSize: [36, 46],
  iconAnchor: [18, 46],
});

interface MapBridgeAndEventsProps {
  latitude: number;
  longitude: number;
  targetZoom?: number;
  flyToSeq?: number;
  invalidateSeq?: number;
  onChangeCoordinates: (lat: number, lng: number) => void;
  onMapReady: (map: L.Map | null) => void;
  onZoomChange?: (zoom: number) => void;
}

const MapBridgeAndEvents: React.FC<MapBridgeAndEventsProps> = ({
  latitude,
  longitude,
  targetZoom,
  flyToSeq = 0,
  invalidateSeq = 0,
  onChangeCoordinates,
  onMapReady,
  onZoomChange,
}) => {
  const map = useMap();
  const isInitialMountRef = useRef<boolean>(true);
  const lastFlySeqRef = useRef<number>(flyToSeq);
  const lastCoordsRef = useRef<{ lat: number; lng: number }>({
    lat: latitude,
    lng: longitude,
  });

  // Expose map instance & observe container size changes to keep tiles and projection aligned
  useEffect(() => {
    onMapReady(map);

    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
    });
    const timerId = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 250);

    let resizeObserver: ResizeObserver | null = null;
    const container = map.getContainer();
    if (typeof ResizeObserver !== 'undefined' && container) {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      resizeObserver.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      onMapReady(null);
    };
  }, [map, onMapReady]);

  // Explicit invalidateSize trigger (e.g., when closing fullscreen modal)
  useEffect(() => {
    if (invalidateSeq === 0) return;
    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
    });
    const timerId = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 180);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [invalidateSeq, map]);

  // Fly-to on auto-geocoding or pan smoothly when coordinates change externally/interactively
  useEffect(() => {
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return;

    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      lastCoordsRef.current = { lat: latitude, lng: longitude };
      return;
    }

    if (flyToSeq > lastFlySeqRef.current) {
      lastFlySeqRef.current = flyToSeq;
      lastCoordsRef.current = { lat: latitude, lng: longitude };
      map.flyTo([latitude, longitude], targetZoom ?? map.getZoom(), {
        duration: 1.2,
      });
      return;
    }

    if (
      lastCoordsRef.current.lat !== latitude ||
      lastCoordsRef.current.lng !== longitude
    ) {
      lastCoordsRef.current = { lat: latitude, lng: longitude };
      map.panTo([latitude, longitude], { animate: true });
    }
  }, [latitude, longitude, targetZoom, flyToSeq, map]);

  useMapEvents({
    click(e) {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      onChangeCoordinates(nextLat, nextLng);
    },
    zoomend() {
      onZoomChange?.(map.getZoom());
    },
  });

  return null;
};

interface LeafletMapPickerProps {
  latitude: number;
  longitude: number;
  locationName: string;
  targetZoom?: number;
  flyToSeq?: number;
  isGeocoding?: boolean;
  onChangeCoordinates: (lat: number, lng: number) => void;
}

export const LeafletMapPicker: React.FC<LeafletMapPickerProps> = ({
  latitude,
  longitude,
  locationName,
  targetZoom,
  flyToSeq = 0,
  isGeocoding = false,
  onChangeCoordinates,
}) => {
  const [mapMode, setMapMode] = useState<MapStyleMode>('STREETS');
  const [useFallback, setUseFallback] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [inlineInvalidateSeq, setInlineInvalidateSeq] = useState<number>(0);

  const inlineMapRef = useRef<L.Map | null>(null);
  const modalMapRef = useRef<L.Map | null>(null);
  const sharedZoomRef = useRef<number>(targetZoom ?? 14);

  const safeLat = Number.isNaN(Number(latitude)) ? -6.1558 : Number(latitude);
  const safeLng = Number.isNaN(Number(longitude)) ? 106.8414 : Number(longitude);

  const activeTileUrl = useFallback
    ? CARTO_FALLBACK_URL
    : mapMode === 'HYBRID'
    ? GOOGLE_HYBRID_URL
    : GOOGLE_STREETS_URL;

  const activeAttribution = useFallback
    ? '&copy; OpenStreetMap &copy; CARTO'
    : '&copy; Google Maps';

  const displayLabel = locationName?.trim() || 'Titik Lokasi Survei';
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${safeLat},${safeLng}`;

  const handleInlineMapReady = useCallback((map: L.Map | null) => {
    inlineMapRef.current = map;
  }, []);

  const handleModalMapReady = useCallback((map: L.Map | null) => {
    modalMapRef.current = map;
  }, []);

  const handleZoomChange = useCallback((zoom: number) => {
    sharedZoomRef.current = zoom;
  }, []);

  const handleOpenFullscreen = useCallback(() => {
    if (inlineMapRef.current) {
      sharedZoomRef.current = inlineMapRef.current.getZoom();
    }
    setIsFullscreen(true);
  }, []);

  const handleCloseFullscreen = useCallback(() => {
    if (modalMapRef.current) {
      sharedZoomRef.current = modalMapRef.current.getZoom();
    }
    setIsFullscreen(false);
    setInlineInvalidateSeq((prev) => prev + 1);
    window.requestAnimationFrame(() => {
      if (inlineMapRef.current) {
        inlineMapRef.current.invalidateSize({ animate: false });
        inlineMapRef.current.setView([safeLat, safeLng], sharedZoomRef.current, {
          animate: false,
        });
      }
    });
  }, [safeLat, safeLng]);

  // Close fullscreen on Escape key & lock body scroll while modal is open
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen, handleCloseFullscreen]);

  const handleZoomIn = (targetRef: React.MutableRefObject<L.Map | null>) => {
    targetRef.current?.zoomIn();
  };

  const handleZoomOut = (targetRef: React.MutableRefObject<L.Map | null>) => {
    targetRef.current?.zoomOut();
  };

  const handleRecenter = (targetRef: React.MutableRefObject<L.Map | null>) => {
    const map = targetRef.current;
    if (!map) return;
    map.flyTo([safeLat, safeLng], map.getZoom(), { duration: 0.65 });
  };

  const renderMapStyleSwitcher = () => (
    <div className="flex items-center gap-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
      <button
        type="button"
        onClick={() => {
          setUseFallback(false);
          setMapMode('STREETS');
        }}
        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap ${
          mapMode === 'STREETS'
            ? 'bg-indigo-600 text-white shadow-xs'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        Peta Jalan
      </button>
      <button
        type="button"
        onClick={() => {
          setUseFallback(false);
          setMapMode('HYBRID');
        }}
        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap ${
          mapMode === 'HYBRID'
            ? 'bg-indigo-600 text-white shadow-xs'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        Satelit Hibrida
      </button>
    </div>
  );

  const renderNavigationControls = (
    targetRef: React.MutableRefObject<L.Map | null>
  ) => (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-col bg-white/95 dark:bg-slate-900/95 backdrop-blur rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => handleZoomIn(targetRef)}
          title="Perbesar zoom (+)"
          aria-label="Perbesar zoom"
          className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition border-b border-slate-200/80 dark:border-slate-700/80"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => handleZoomOut(targetRef)}
          title="Perkecil zoom (-)"
          aria-label="Perkecil zoom"
          className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
        >
          <Minus className="w-4 h-4" />
        </button>
      </div>
      <button
        type="button"
        onClick={() => handleRecenter(targetRef)}
        title="Pusatkan ke Pin"
        aria-label="Pusatkan ke Pin"
        className="w-8 h-8 flex items-center justify-center bg-white/95 dark:bg-slate-900/95 backdrop-blur rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white dark:hover:text-white hover:border-indigo-600 transition"
      >
        <LocateFixed className="w-4 h-4" />
      </button>
    </div>
  );

  const fullscreenModal =
    isFullscreen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[9998] bg-slate-900/75 backdrop-blur-sm"
            onClick={handleCloseFullscreen}
            role="dialog"
            aria-modal="true"
            aria-label="Peta Interaktif Layar Penuh"
          >
            <div
              className="fixed inset-4 z-[9999] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-100 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        Peta Interaktif Layar Penuh
                      </h3>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-500/30 text-[11px] font-semibold truncate max-w-[280px]">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span className="truncate">{displayLabel}</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      Lat: {safeLat.toFixed(6)}° &bull; Long: {safeLng.toFixed(6)}°
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-indigo-300 dark:hover:border-indigo-500 text-slate-700 dark:text-slate-200 hover:text-indigo-700 dark:hover:text-indigo-300 text-xs font-semibold transition shadow-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Buka di Google Maps</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCloseFullscreen}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Terapkan &amp; Tutup</span>
                  </button>
                </div>
              </div>

              {/* Fullscreen Interactive Map */}
              <div className="relative flex-1 min-h-0 bg-slate-100 dark:bg-slate-950">
                <MapContainer
                  center={[safeLat, safeLng]}
                  zoom={sharedZoomRef.current}
                  scrollWheelZoom={true}
                  zoomControl={false}
                  className="w-full h-full z-0"
                >
                  <TileLayer
                    key={`modal-${mapMode}-${useFallback ? 'fallback' : 'primary'}`}
                    attribution={activeAttribution}
                    url={activeTileUrl}
                    eventHandlers={{
                      tileerror: () => {
                        if (!useFallback) {
                          setUseFallback(true);
                        }
                      },
                    }}
                  />
                  <Marker
                    position={[safeLat, safeLng]}
                    icon={customPinIcon}
                    draggable={true}
                    eventHandlers={{
                      dragend: (e) => {
                        const marker = e.target as L.Marker;
                        const pos = marker.getLatLng();
                        onChangeCoordinates(
                          Number(pos.lat.toFixed(6)),
                          Number(pos.lng.toFixed(6))
                        );
                      },
                    }}
                  />
                  <MapBridgeAndEvents
                    latitude={safeLat}
                    longitude={safeLng}
                    targetZoom={targetZoom}
                    flyToSeq={flyToSeq}
                    onChangeCoordinates={onChangeCoordinates}
                    onMapReady={handleModalMapReady}
                    onZoomChange={handleZoomChange}
                  />
                </MapContainer>

                {/* Top-Left Switcher */}
                <div className="absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-2">
                  {renderMapStyleSwitcher()}
                </div>

                {/* Top-Right Zoom & Recenter Controls */}
                <div className="absolute top-3 right-3 z-[400]">
                  {renderNavigationControls(modalMapRef)}
                </div>

                {/* Bottom-Left Live Coordinate & Status Badges */}
                <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-2 pointer-events-none">
                  <span className="text-[11px] font-mono font-semibold text-slate-800 dark:text-slate-100 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-3 py-1.5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    Lat: {safeLat.toFixed(6)}°
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-slate-800 dark:text-slate-100 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-3 py-1.5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    Long: {safeLng.toFixed(6)}°
                  </span>
                  {useFallback && (
                    <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50/95 dark:bg-amber-950/90 backdrop-blur px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-500/40">
                      Mode Cadangan (CartoDB)
                    </span>
                  )}
                </div>

                {/* Bottom-Right Interactive Hint */}
                <div className="absolute bottom-6 right-3 z-[400] pointer-events-none hidden sm:block">
                  <div className="bg-slate-900/85 backdrop-blur text-white text-[11px] font-medium px-3 py-1.5 rounded-xl shadow-md border border-slate-700">
                    Klik titik mana saja atau geser pin &bull; Tekan <kbd className="font-mono text-indigo-300">Esc</kbd> untuk menutup
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-2">
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shadow-inner h-72 sm:h-80">
        <MapContainer
          center={[safeLat, safeLng]}
          zoom={14}
          scrollWheelZoom={true}
          zoomControl={false}
          className="w-full h-full z-0"
        >
          <TileLayer
            key={`inline-${mapMode}-${useFallback ? 'fallback' : 'primary'}`}
            attribution={activeAttribution}
            url={activeTileUrl}
            eventHandlers={{
              tileerror: () => {
                if (!useFallback) {
                  setUseFallback(true);
                }
              },
            }}
          />
          <Marker
            position={[safeLat, safeLng]}
            icon={customPinIcon}
            draggable={true}
            eventHandlers={{
              dragend: (e) => {
                const marker = e.target as L.Marker;
                const pos = marker.getLatLng();
                onChangeCoordinates(
                  Number(pos.lat.toFixed(6)),
                  Number(pos.lng.toFixed(6))
                );
              },
            }}
          />
          <MapBridgeAndEvents
            latitude={safeLat}
            longitude={safeLng}
            targetZoom={targetZoom}
            flyToSeq={flyToSeq}
            invalidateSeq={inlineInvalidateSeq}
            onChangeCoordinates={onChangeCoordinates}
            onMapReady={handleInlineMapReady}
            onZoomChange={handleZoomChange}
          />
        </MapContainer>

        {/* Top-Left Controls: Peta Jalan / Satelit Hibrida + Perbesar Peta */}
        <div className="absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-1.5 max-w-[calc(100%-64px)]">
          {renderMapStyleSwitcher()}
          <button
            type="button"
            onClick={handleOpenFullscreen}
            title="Perbesar Peta ke Layar Penuh"
            className="inline-flex items-center gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-700 dark:hover:text-indigo-300 hover:border-indigo-200 dark:hover:border-indigo-500/40 transition whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Perbesar Peta</span>
          </button>
        </div>

        {/* Subtle Auto-Geocoding Loading Indicator */}
        {isGeocoding && (
          <div className="absolute top-14 left-3 z-[400] pointer-events-none">
            <div className="inline-flex items-center gap-2 bg-indigo-600/95 backdrop-blur text-white text-[11px] font-semibold px-3 py-1.5 rounded-xl shadow-md border border-indigo-400">
              <span className="w-3 h-3 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              <span>Mengarahkan peta ke wilayah terpilih...</span>
            </div>
          </div>
        )}

        {/* Top-Right Navigation Controls: Zoom In (+), Zoom Out (-), Recenter */}
        <div className="absolute top-3 right-3 z-[400]">
          {renderNavigationControls(inlineMapRef)}
        </div>

        {/* Bottom-Left Coordinate & Fallback Badges */}
        <div className="absolute bottom-2.5 left-3 z-[400] flex flex-wrap items-center gap-1.5 pointer-events-none max-w-[calc(100%-190px)]">
          <span className="text-[10px] font-mono font-medium text-slate-800 dark:text-slate-100 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-2.5 py-1 rounded-lg shadow-xs border border-slate-200 dark:border-slate-700">
            Lat: {safeLat.toFixed(6)}°
          </span>
          <span className="text-[10px] font-mono font-medium text-slate-800 dark:text-slate-100 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-2.5 py-1 rounded-lg shadow-xs border border-slate-200 dark:border-slate-700">
            Long: {safeLng.toFixed(6)}°
          </span>
          {useFallback && (
            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50/95 dark:bg-amber-950/90 backdrop-blur px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-500/40">
              Mode Cadangan (CartoDB)
            </span>
          )}
        </div>

        {/* Bottom-Right Google Maps External Button */}
        <div className="absolute bottom-6 right-3 z-[400]">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur hover:bg-indigo-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-indigo-300 text-[11px] font-semibold px-3 py-1.5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Buka di Google Maps</span>
          </a>
        </div>
      </div>

      {/* Footer Info Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <svg
            className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
          </svg>
          <span>
            Klik titik mana saja pada peta atau geser pin marker untuk memperbarui koordinat secara interaktif
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100/90 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700 max-w-full truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
          <span className="truncate">{displayLabel}</span>
        </span>
      </div>

      {fullscreenModal}
    </div>
  );
};

export default LeafletMapPicker;
