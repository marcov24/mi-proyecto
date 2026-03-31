import React, { useMemo } from 'react';
import { MapContainer, TileLayer, LayersControl, ImageOverlay, Tooltip, Polyline, Polygon, Circle, Marker } from 'react-leaflet';
import L from 'leaflet';
import type { ITruckTrackingData } from '../../../../types/tracking';
import { calculateCenter, createLabelIcon } from '../../utils/mapHelpers';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon in React Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface PlaybackMapProps {
  currentData: ITruckTrackingData[];
  mapConfig: {
    centerLat: number;
    centerLng: number;
    imageUrl: string;
    zoom: number;
  };
  geofences?: any[]; // Using any to match HistorialMap flexible shape
  trails?: Record<string, [number, number][]>;
  showTooltips?: boolean;
}

const COLORS = [
  '#dc2626', // Red 600
  '#ea580c', // Orange 600
  '#d97706', // Amber 600
  '#16a34a', // Green 600
  '#0891b2', // Cyan 600
  '#2563eb', // Blue 600
  '#7c3aed', // Violet 600
  '#db2777', // Pink 600
  '#9333ea', // Purple 600
  '#ca8a04', // Yellow 600
];

// Helper to get consistent color from palette
const getStringColor = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % COLORS.length;
  return COLORS[index];
};

import { renderToStaticMarkup } from 'react-dom/server';
import { GiMineTruck } from "react-icons/gi";

// Custom Truck Icon (React Icon)
const createTruckIcon = (color: string, unit: string) => {
  const iconMarkup = renderToStaticMarkup(
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{
        width: '30px',
        height: '30px',
        borderRadius: '50%',
        backgroundColor: color,
        border: '3px solid white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
      }}>
        <GiMineTruck size={20} color="black" />
      </div>
      <span style={{
        backgroundColor: 'rgba(0,0,0,0.7)',
        color: 'white',
        padding: '1px 4px',
        borderRadius: '4px',
        fontSize: '10px',
        fontWeight: 'bold',
        marginTop: '2px',
        whiteSpace: 'nowrap'
      }}>
        {unit}
      </span>
    </div>
  );

  return L.divIcon({
    className: 'custom-truck-icon',
    html: iconMarkup,
    iconSize: [40, 50], // Adjusted/Increased size to fit label
    iconAnchor: [20, 25] // Center anchor
  });
};

const PlaybackMap: React.FC<PlaybackMapProps> = ({ currentData, mapConfig, geofences = [], trails = {}, showTooltips = false }) => {
  const { centerLat, centerLng, zoom, imageUrl } = mapConfig;

  // Configuración de la imagen de fondo (Mismos valores que en los otros mapas)
  const imageCenterLat = -6.03823;
  const imageCenterLng = -80.859;
  const imageBounds: [[number, number], [number, number]] = [
    [imageCenterLat - 0.0399, imageCenterLng - 0.0259],
    [imageCenterLat + 0.00349, imageCenterLng + 0.0072],
  ];

  const markers = useMemo(() => {
    return currentData.map((truck) => {
      if (truck.x === 0 && truck.y === 0) return null;

      // Status-based color for the truck icon
      const status = (truck.loadStatus || '').toLowerCase();
      const isFull = status === 'full' || status === 'lleno' || status === 'cargado';
      const statusColor = isFull ? '#ea580c' : '#10B981';

      return (
        <Marker
          key={`${truck.unit}-${showTooltips}`} // Force re-render on tooltip toggle
          position={[truck.y, truck.x]}
          icon={createTruckIcon(statusColor, truck.unit)}
          zIndexOffset={100}
        >
          <Tooltip direction="top" offset={[0, -20]} opacity={1} permanent={showTooltips}>
            <div className="text-xs font-semibold">
              {/* <div className="text-blue-500">{truck.unit}</div> */}
              <div>{truck.speed.toFixed(1)} km/h</div>
              {(truck as any).caudalFlow !== undefined && (
                <div className="text-zinc-600">
                  Caudal: {Number((truck as any).caudalFlow).toFixed(2)}
                </div>
              )}
            </div>
          </Tooltip>
        </Marker>
      );
    });
  }, [currentData, showTooltips]);

  const trailLayers = useMemo(() => {
    return Object.entries(trails).map(([unit, positions]) => {
      if (positions.length < 2) return null;
      // Unique color for the trail line
      const trailColor = getStringColor(unit);

      return (
        <Polyline
          key={`trail-${unit}`}
          positions={positions}
          pathOptions={{ color: trailColor, weight: 3, opacity: 0.7 }}
        />
      );
    });
  }, [trails]);

  const geofenceLayers = useMemo(() => {
    return geofences.map((geo, idx) => {
      // Logic copied from HistorialMap to ensure compatibility
      const isValid = geo.type === 'circle' ? (geo.points && geo.points.length >= 1) : (geo.points && geo.points.length > 1);

      if (Array.isArray(geo.points) && isValid) {
        const color = geo.color || (geo.type === 'circle' ? 'purple' : geo.type === 'polyline' ? '#FFDB58' : 'blue');
        const fillColor = geo.color || (geo.type === 'circle' ? 'violet' : geo.type === 'polyline' ? '#FFDB58' : 'cyan');

        if (geo.type === 'circle') {
          const center: [number, number] = [geo.points[0].y, geo.points[0].x];
          const radius = geo.points[0].r || 100;
          return (
            <React.Fragment key={geo.id || idx}>
              <Circle
                center={center}
                radius={radius}
                pathOptions={{ color, fillColor, fillOpacity: 0.3 }}
              />
              <Marker
                position={center}
                icon={createLabelIcon(geo.name, geo.type)}
                interactive={false}
              />
            </React.Fragment>
          );
        } else if (geo.type === 'polyline') {
          const coords = geo.points.map((p: any) => [p.y, p.x] as [number, number]);
          const polylineWeight = geo.points[0]?.r || 20;
          const center = calculateCenter(coords, 'polyline');
          return (
            <React.Fragment key={geo.id || idx}>
              <Polyline
                positions={coords}
                pathOptions={{ color, weight: polylineWeight, fillOpacity: 0.3, opacity: 0.7 }}
              />
              <Marker
                position={center}
                icon={createLabelIcon(geo.name, geo.type)}
                interactive={false}
              />
            </React.Fragment>
          );
        } else {
          const coords = geo.points.map((p: any) => [p.y, p.x] as [number, number]);
          const center = calculateCenter(coords, 'polygon');
          return (
            <React.Fragment key={geo.id || idx}>
              <Polygon
                positions={coords}
                pathOptions={{ color, fillColor, fillOpacity: 0.3 }}
              />
              <Marker
                position={center}
                icon={createLabelIcon(geo.name, geo.type)}
                interactive={false}
              />
            </React.Fragment>
          );
        }
      }
      return null;
    });
  }, [geofences]);

  return (
    <div className="h-full w-full relative bg-zinc-900 border border-zinc-700 shadow-lg">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={zoom}
        style={{ height: '100%', width: '100%', backgroundColor: '#202020' }}
        className="z-0"
        attributionControl={false}
        preferCanvas={true}
      >
        {/* Capa de Imagen siempre visible (como en Historial) */}
        <ImageOverlay
          url={imageUrl}
          bounds={imageBounds}
          opacity={1}
        />

        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Satélite">
            <TileLayer
              attribution='&copy; Esri'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          </LayersControl.BaseLayer>
        </LayersControl>

        {geofenceLayers}
        {trailLayers}
        {markers}
      </MapContainer>

    </div>
  );
};

export default PlaybackMap;
