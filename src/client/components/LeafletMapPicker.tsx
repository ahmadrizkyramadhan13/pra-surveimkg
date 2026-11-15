import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';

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
  const safeLat = Number.isNaN(Number(latitude)) ? -6.1558 : Number(latitude);
  const safeLng = Number.isNaN(Number(longitude)) ? 106.8414 : Number(longitude);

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
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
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

        {/* Top-Left OpenStreetMap Badge */}
        <div className="absolute top-3 left-3 z-[400] flex flex-col gap-1.5 pointer-events-none">
          <div className="bg-white/95 backdrop-blur px-2.5 py-1 rounded-lg border border-slate-200 text-[10px] font-semibold text-slate-700 shadow-sm flex items-center gap-1.5">
            <svg
              className="w-3.5 h-3.5 text-indigo-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
            <span>OpenStreetMap Standard</span>
          </div>
        </div>

        {/* Top-Right Active Pin Tooltip */}
        <div className="absolute top-3 right-3 z-[400] pointer-events-none">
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
            Lat: {safeLat.toFixed(6)}° LS
          </span>
          <span className="text-[10px] font-mono font-medium text-slate-800 bg-white/95 backdrop-blur px-2.5 py-1 rounded-lg shadow-xs border border-slate-200">
            Long: {safeLng.toFixed(6)}° BT
          </span>
          <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50/95 backdrop-blur px-2.5 py-1 rounded-lg border border-indigo-200">
            {locationName || 'Koordinat Aktif'}
          </span>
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
