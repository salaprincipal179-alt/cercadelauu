import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { AppSettings, Residence, University } from '../../types/domain';
import { calculateDistanceKm, formatCurrency, formatDistance } from '../../utils/formatters';

interface ResidenceMapProps {
  residences: Residence[];
  universities: University[];
  selectedUniversityId?: string;
  settings?: AppSettings;
  heightClass?: string;
  onSelectResidence?: (residenceId: string) => void;
  pickerCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (lat: number, lng: number) => void;
}

function createPinIcon(color: string, label: string): L.DivIcon {
  return L.divIcon({
    className: 'custom-cerca-pin',
    html: `<div style="display:flex;align-items:center;gap:4px;background:${color};color:#fff;padding:4px 8px;border-radius:9999px;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.25);white-space:nowrap;">${label}</div>`,
    iconSize: [120, 28],
    iconAnchor: [24, 14],
  });
}

export const ResidenceMap: React.FC<ResidenceMapProps> = ({
  residences,
  universities,
  selectedUniversityId,
  settings,
  heightClass = 'h-80',
  onSelectResidence,
  pickerCoords,
  onPickCoords,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const defaultCenter: [number, number] = pickerCoords
      ? [pickerCoords.lat, pickerCoords.lng]
      : universities[0]
      ? [universities[0].latitude, universities[0].longitude]
      : [4.638194, -74.084047];

    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: 14,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onPickCoords) return;

    const handler = (e: L.LeafletMouseEvent) => {
      onPickCoords(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    };
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, [onPickCoords]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: L.LatLngTuple[] = [];

    const activeUni =
      universities.find((u) => u.id === selectedUniversityId) || universities[0] || null;

    universities.forEach((uni) => {
      const marker = L.marker([uni.latitude, uni.longitude], {
        icon: createPinIcon('#123C68', `🎓 ${uni.short_name}`),
      });
      marker.bindPopup(
        `<div style="min-width:170px"><strong>${uni.name}</strong><br/><span style="font-size:12px;color:#475569">${uni.address}</span></div>`
      );
      marker.addTo(group);
      boundsPoints.push([uni.latitude, uni.longitude]);
    });

    residences.forEach((res) => {
      const distKm = activeUni
        ? calculateDistanceKm(res.latitude, res.longitude, activeUni.latitude, activeUni.longitude)
        : null;
      const priceLabel = formatCurrency(res.base_price, settings);
      const marker = L.marker([res.latitude, res.longitude], {
        icon: createPinIcon('#2875B9', `🏠 ${res.name.slice(0, 18)}`),
      });

      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '190px';
      popupEl.innerHTML = `
        <strong style="color:#123C68;font-size:13px">${res.name}</strong>
        <p style="margin:4px 0;font-size:12px;color:#475569">${res.address}</p>
        <p style="margin:4px 0;font-size:12px;font-weight:700;color:#2875B9">Desde ${priceLabel} / mes</p>
        ${
          distKm !== null && activeUni
            ? `<p style="margin:2px 0 6px;font-size:11px;color:#0f766e">A ${formatDistance(distKm)} de ${activeUni.short_name}</p>`
            : ''
        }
      `;
      if (onSelectResidence) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'Ver residencia';
        btn.style.cssText =
          'background:#123C68;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:600;cursor:pointer;width:100%';
        btn.onclick = () => onSelectResidence(res.id);
        popupEl.appendChild(btn);
      }
      marker.bindPopup(popupEl);
      marker.addTo(group);
      boundsPoints.push([res.latitude, res.longitude]);
    });

    if (pickerCoords) {
      const pickerMarker = L.marker([pickerCoords.lat, pickerCoords.lng], {
        icon: createPinIcon('#DC2626', '📍 Ubicación seleccionada'),
      });
      pickerMarker.addTo(group);
      boundsPoints.push([pickerCoords.lat, pickerCoords.lng]);
    }

    if (boundsPoints.length > 1) {
      map.fitBounds(boundsPoints, { padding: [40, 40], maxZoom: 15 });
    } else if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 15);
    }
  }, [residences, universities, selectedUniversityId, settings, onSelectResidence, pickerCoords]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-card">
      <div ref={containerRef} className={`w-full ${heightClass}`} />
      {onPickCoords && (
        <div className="border-t border-slate-200 bg-[#EAF2F8] px-3 py-2 text-xs font-medium text-[#123C68]">
          Haz clic en cualquier punto del mapa para fijar las coordenadas exactas de la residencia.
        </div>
      )}
    </div>
  );
};
