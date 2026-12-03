'use client';

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import Link from 'next/link';
import { Place, CategoryType } from '../../types';
import { Navigation, Star, MapPin, Eye, ExternalLink } from 'lucide-react';

interface JakartaMapProps {
  places: Place[];
  selectedPlaceId?: string | null;
  onSelectPlace?: (place: Place) => void;
  heightClass?: string;
}

// Category color and clean SVG mappings
const CATEGORY_COLORS: Record<string, { bg: string; svg: string }> = {
  'Cafe': {
    bg: '#7A5C43',
    svg: '<path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>',
  },
  'Kuliner': {
    bg: '#C05646',
    svg: '<path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2M15 2v19M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20"/>',
  },
  'Taman': {
    bg: '#3D5238',
    svg: '<path d="M10 10v.2A3 3 0 0 1 8.9 16v0H5v0h0a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0zM7 16v6M13 14v8M18 10a3 3 0 0 0-3-3v0a3 3 0 0 0-3 3v.2a3 3 0 0 0 1.1 5.8H18a3 3 0 0 0 0-6z"/>',
  },
  'Museum': {
    bg: '#4A6B82',
    svg: '<path d="M3 21h18M3 10h18M5 10v11M19 10v11M10 10v11M14 10v11M12 2l8 5H4l8-5z"/>',
  },
  'Hidden Gem': {
    bg: '#6B4E71',
    svg: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  },
  'Tempat Foto': {
    bg: '#A85A75',
    svg: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  },
  'Belanja': {
    bg: '#9E7238',
    svg: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0"/>',
  },
  'Hiburan': {
    bg: '#4E7D65',
    svg: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4m-2-2v4m7-1h.01m3-2h.01"/>',
  },
  'Keluarga': {
    bg: '#3A7A89',
    svg: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  },
  'Night Spot': {
    bg: '#2C3E50',
    svg: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  },
};

function createCustomIcon(category: string, isSelected: boolean) {
  const catStyle = CATEGORY_COLORS[category] || {
    bg: '#3D5238',
    svg: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  };
  const size = isSelected ? 40 : 32;
  const iconSize = isSelected ? 18 : 14;
  const pulseClass = isSelected ? 'ring-4 ring-[#3D5238]/30 scale-110' : '';

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${catStyle.bg};
        width: ${size}px;
        height: ${size}px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 10px rgba(0,0,0,0.22);
        border: 2px solid #ffffff;
        transition: transform 0.2s ease;
      " class="${pulseClass}">
        <div style="
          transform: rotate(45deg);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
        ">
          <svg width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            ${catStyle.svg}
          </svg>
        </div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
}

// Controller to smoothly pan map when a place is selected
const MapCenterController: React.FC<{ targetPlace?: Place | null }> = ({ targetPlace }) => {
  const map = useMap();

  useEffect(() => {
    if (targetPlace) {
      map.flyTo([targetPlace.lat, targetPlace.lng], 15, {
        duration: 1.2,
      });
    }
  }, [targetPlace, map]);

  return null;
};

// User Location Button component inside Map
const LocateMeButton: React.FC = () => {
  const map = useMap();
  const [locating, setLocating] = useState(false);

  const handleLocate = () => {
    setLocating(true);
    map.locate({ setView: true, maxZoom: 14 });
    map.once('locationfound', (e) => {
      setLocating(false);
      L.popup()
        .setLatLng(e.latlng)
        .setContent('<div class="p-2 font-bold text-xs text-stone-800 flex items-center gap-1.5"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3D5238" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg> Lokasi Anda Saat Ini</div>')
        .openOn(map);
    });
    map.once('locationerror', () => {
      setLocating(false);
      alert('Izin lokasi tidak diberikan atau GPS tidak aktif.');
    });
  };

  return (
    <div className="leaflet-top leaflet-right" style={{ marginTop: '70px', marginRight: '10px' }}>
      <div className="leaflet-control">
        <button
          onClick={handleLocate}
          disabled={locating}
          title="Tampilkan Lokasi Saya"
          className="bg-white hover:bg-stone-50 text-stone-800 p-2.5 rounded-xl shadow-md border border-stone-200 flex items-center justify-center transition-colors"
        >
          <Navigation size={17} className={locating ? 'animate-spin text-[#4E6548]' : 'text-stone-700'} />
        </button>
      </div>
    </div>
  );
};

export const JakartaMap: React.FC<JakartaMapProps> = ({
  places,
  selectedPlaceId,
  onSelectPlace,
  heightClass = 'h-[500px]',
}) => {
  // Center of DKI Jakarta: Monas area
  const JAKARTA_CENTER: [number, number] = [-6.2088, 106.8456];
  const targetPlace = places.find((p) => p.id === selectedPlaceId);

  return (
    <div className={`relative w-full ${heightClass} rounded-3xl overflow-hidden shadow-inner border border-stone-200 z-10`}>
      <MapContainer
        center={targetPlace ? [targetPlace.lat, targetPlace.lng] : JAKARTA_CENTER}
        zoom={12}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapCenterController targetPlace={targetPlace} />
        <LocateMeButton />

        {places.map((place) => {
          const isSelected = place.id === selectedPlaceId;
          const customIcon = createCustomIcon(place.category, isSelected);

          return (
            <Marker
              key={place.id}
              position={[place.lat, place.lng]}
              icon={customIcon}
              eventHandlers={{
                click: () => {
                  if (onSelectPlace) onSelectPlace(place);
                },
              }}
            >
              <Popup className="loka-popup">
                <div className="w-64 max-w-[280px] p-0 font-sans">
                  {/* Photo */}
                  <div className="h-32 w-full overflow-hidden bg-stone-100 relative">
                    <img
                      src={place.photos[0] || 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=400&q=80'}
                      alt={place.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 bg-white/95 text-stone-900 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                      {place.category}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="p-3">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[11px] font-semibold text-[#4E6548] flex items-center gap-1">
                        <MapPin size={11} />
                        {place.district}
                      </span>
                      <div className="flex items-center gap-0.5 text-xs font-bold text-amber-500">
                        <Star size={11} className="fill-amber-500" />
                        <span>{place.rating.toFixed(1)}</span>
                      </div>
                    </div>

                    <h4 className="font-bold text-sm text-stone-900 line-clamp-1">
                      {place.name}
                    </h4>

                    <p className="text-[11px] text-stone-500 line-clamp-2 mt-1">
                      {place.address}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center gap-1.5">
                      <Link
                        href={`/place/${place.id}`}
                        className="flex-1 text-center bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold py-1.5 px-3 rounded-xl transition-colors flex items-center justify-center gap-1"
                      >
                        <Eye size={12} />
                        Lihat Detail
                      </Link>

                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 bg-[#EBF1EA] hover:bg-[#dfe8dc] text-[#4E6548] rounded-xl transition-colors"
                        title="Petunjuk Arah (Google Maps)"
                      >
                        <ExternalLink size={14} />
                      </a>
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
