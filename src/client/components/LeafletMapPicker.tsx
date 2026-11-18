import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';

type MapStyleMode = 'STREETS' | 'HYBRID';

const GOOGLE_STREETS_URL = 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';
const GOOGLE_HYBRID_URL = 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';
const CARTO_FALLBACK_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

const customPinIcon = L.divIcon({
  className: 'bmkg-custom-leaflet-pin',
  html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-18px,-36px);">
    <div style="width:36px;height:36px;border-radius:9999px;background:#4F46E5;border:2px solid #FFFFFF;box-shadow:0 10px 15px -3px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;color:#FFFFFF;">
      <svg style="width:16px;height:16px;" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"></path>
      </svg>
    </div>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
});

interface MapClickAndViewHandlerProps {
  latitude: number;
  longitude: number;
  onChangeCoordinates: (lat: number, lng: number) => void;
}

const MapClickAndViewHandler: React.FC<MapClickAndViewHandlerProps> = ({
  latitude,
  longitude,
  onChangeCoordinates,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!Number.isNaN(latitude) && !Number.isNaN(longitude)) {
      map.setView([latitude, longitude], map.getZoom(), { animate: true });
    }
  }, [latitude, longitude, map]);

  useMapEvents({
    click(e) {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      onChangeCoordinates(nextLat, nextLng);
    },
  });

  return null;
};

interface LeafletMapPickerProps {
  latitude: number;
  longitude: number;
  locationName: string;
  onChangeCoordinates: (lat: number, lng: number) => void;
}

export const LeafletMapPicker: React.FC<LeafletMapPickerProps> = ({
  latitude,
  longitude,
  locationName,
  onChangeCoordinates,
}) => {
  const [mapMode, setMapMode] = useState<MapStyleMode>('STREETS');
  const [useFallback, setUseFallback] = useState<boolean>(false);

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

  return (
    <div className="space-y-2">
      <div className="relative rounded-2xl overflow-hidden border border-[#ECEEF2] bg-slate-100 shadow-inner h-72">
        <MapContainer
          center={[safeLat, safeLng]}
          zoom={14}
          scrollWheelZoom={true}
          zoomControl={false}
          className="w-full h-full z-0"
        >
          <TileLayer
            key={`${mapMode}-${useFallback ? 'fallback' : 'primary'}`}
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
                onChangeCoordinates(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
              },
            }}
          />
          <MapClickAndViewHandler
            latitude={safeLat}
            longitude={safeLng}
            onChangeCoordinates={onChangeCoordinates}
          />
        </MapContainer>

        {/* Top-Left Switcher: Peta Jalan vs Satelit Hibrida */}
        <div className="absolute top-3 left-3 z-[400] flex items-center gap-1 bg-white/95 backdrop-blur p-1 rounded-xl border border-slate-200 shadow-sm">
          <button
            type="button"
            onClick={() => {
              setUseFallback(false);
              setMapMode('STREETS');
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap ${
              mapMode === 'STREETS'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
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
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Satelit Hibrida
          </button>
        </div>

        {/* Top-Right Active Pin Tooltip */}
        <div className="absolute top-3 right-3 z-[400] pointer-events-none hidden sm:block">
          <div className="bg-slate-900/90 backdrop-blur text-white text-[11px] font-medium px-3 py-1.5 rounded-xl shadow-lg border border-indigo-400 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="truncate max-w-[200px]">
              {locationName || 'Titik Lokasi Survei'}
            </span>
            <span className="text-indigo-200 font-mono text-[10px] pl-1 border-l border-slate-700">
              {safeLat.toFixed(6)}, {safeLng.toFixed(6)}
            </span>
          </div>
        </div>

        {/* Bottom overlay badges */}
        <div className="absolute bottom-2.5 left-3 z-[400] flex flex-wrap gap-2 pointer-events-none">
          <span className="text-[10px] font-mono font-medium text-slate-800 bg-white/95 backdrop-blur px-2.5 py-1 rounded-lg shadow-xs border border-slate-200">
            Lat: {safeLat.toFixed(6)}°
          </span>
          <span className="text-[10px] font-mono font-medium text-slate-800 bg-white/95 backdrop-blur px-2.5 py-1 rounded-lg shadow-xs border border-slate-200">
            Long: {safeLng.toFixed(6)}°
          </span>
          {useFallback && (
            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50/95 backdrop-blur px-2.5 py-1 rounded-lg border border-amber-200">
              Mode Cadangan (CartoDB)
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 text-[11px] text-slate-500 px-1">
        <svg
          className="w-4 h-4 text-indigo-600 shrink-0"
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
    </div>
  );
};

export default LeafletMapPicker;
