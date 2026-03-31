/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  LayersControl,
  ImageOverlay,
  CircleMarker,
  Circle,
  Polyline,
  Popup,
  useMap
} from "react-leaflet";
// Internal component to handle programmatic map moves
const MapController = ({ focusedZone }: { focusedZone?: ZoneCluster | null }) => {
  const map = useMap();

  React.useEffect(() => {
    if (focusedZone) {
      map.flyTo([focusedZone.lat, focusedZone.lng], 16, {
        animate: true,
        duration: 1.5
      });
    }
  }, [focusedZone, map]);

  return null;
};
import type { ZoneCluster } from '../../utils/analytics';

interface HeatmapPoint {
  lat: number;
  lng: number;
  value: number;
}

interface HeatmapMapProps {
  mapConfig: {
    centerLat: number;
    centerLng: number;
    imageUrl: string;
    zoom: number;
  };
  data: {
    points: HeatmapPoint[];
    min: number;
    max: number;
  };
  compareField: string;
  analysisZones?: ZoneCluster[];
  showAnalytics?: boolean;
  focusedZone?: ZoneCluster | null; // NEW
}

// Function to interpolate colors
const getColor = (value: number, min: number, max: number, type: string) => {
  let normalized = (value - min) / (max - min);
  if (min === max) normalized = 0.5; // Default if no range
  normalized = Math.min(Math.max(normalized, 0), 1); // Clamp 0-1

  // Color Stops: Blue (0.0) -> Cyan (0.25) -> Green (0.5) -> Yellow (0.75) -> Red (1.0)
  const stops = [
    { pos: 0.0, r: 0, g: 0, b: 255 },     // Blue
    { pos: 0.25, r: 0, g: 255, b: 255 },  // Cyan
    { pos: 0.5, r: 0, g: 255, b: 0 },     // Green
    { pos: 0.75, r: 255, g: 255, b: 0 },  // Yellow
    { pos: 1.0, r: 255, g: 0, b: 0 }      // Red
  ];

  /* 
    Logic Requested:
    - Caudal: Blue (min) -> Red (max)
      => Uses stops 0.0 -> 1.0 directly.
    
    - Speed: Red (min) -> Blue (max)
      => Start at Red (1.0) -> End at Blue (0.0).
      => We just invert normalized value: normalized = 1 - normalized.
  */

  if (type === 'speed') {
    normalized = 1 - normalized;
  }

  // Find segments
  let start = stops[0];
  let end = stops[stops.length - 1];

  for (let i = 0; i < stops.length - 1; i++) {
    if (normalized >= stops[i].pos && normalized <= stops[i + 1].pos) {
      start = stops[i];
      end = stops[i + 1];
      break;
    }
  }

  // Local interpolation within segment
  const range = end.pos - start.pos;
  const localT = (normalized - start.pos) / range;

  const r = Math.round(start.r + (end.r - start.r) * localT);
  const g = Math.round(start.g + (end.g - start.g) * localT);
  const b = Math.round(start.b + (end.b - start.b) * localT);

  return `rgb(${r},${g},${b})`;
};

export const HeatmapMap: React.FC<HeatmapMapProps> = ({
  mapConfig,
  data,
  compareField,
  analysisZones = [],
  showAnalytics = false,
  focusedZone
}) => {
  const { centerLat, centerLng, zoom } = mapConfig;

  // MARC/Mina Justa Config
  const imageCenterLat = -6.03823;
  const imageCenterLng = -80.859;
  const imageBounds: [[number, number], [number, number]] = [
    [imageCenterLat - 0.0399, imageCenterLng - 0.0259],
    [imageCenterLat + 0.00349, imageCenterLng + 0.0072],
  ];

  const markers = useMemo(() => {
    return data.points.map((p, i) => (
      <CircleMarker
        key={`${i}-${compareField}`}
        center={[p.lat, p.lng]}
        radius={2}
        fillOpacity={showAnalytics ? 0.3 : 0.8}
        stroke={false}
        color={getColor(p.value, data.min, data.max, compareField)}
        fillColor={getColor(p.value, data.min, data.max, compareField)}
      />
    ));
  }, [data, compareField, showAnalytics]);

  const zoneOverlays = useMemo(() => {
    if (!showAnalytics || !analysisZones.length) return null;

    // Separate zones to control rendering order (Circles under Lines)
    const bottlenecks = analysisZones.filter(z => z.type === 'bottleneck');
    const consumptions = analysisZones.filter(z => z.type === 'consumption');

    const bottleneckOverlays = bottlenecks.map(zone => (
      <Circle
        key={`${zone.id}-circle`}
        center={[zone.lat, zone.lng]}
        radius={zone.radius}
        pathOptions={{
          color: '#FF8C00',
          fillColor: '#FF8C00',
          fillOpacity: 0.4,
          weight: 1,
          dashArray: '2, 4'
        }}
      >
        <Popup>
          <div className="p-1">
            <h4 className="font-bold text-sm mb-1 text-zinc-800">Cuello de Botella</h4>
            <div className="flex flex-col gap-1 text-xs text-zinc-600">
              <p><b>Velocidad Promedio:</b> {zone.avgValue.toFixed(1)} km/h</p>
              <p><b>Unidades Detectadas:</b> {zone.units}</p>
              <p><b>Puntos Agrupados:</b> {zone.pointCount}</p>
            </div>
          </div>
        </Popup>
      </Circle>
    ));

    const consumptionOverlays = consumptions.map(zone => {
      if (!zone.polygon || zone.polygon.length < 2) return null;
      return (
        <Polyline
          key={`${zone.id}-poly`}
          positions={zone.polygon}
          pathOptions={{
            color: '#FF0000',
            weight: 24, // Very thick line to cover points
            opacity: 0.9,
            lineCap: 'round',
            lineJoin: 'round'
          }}
        >
          <Popup>
            <div className="p-1">
              <h4 className="font-bold text-sm mb-1 text-zinc-800">Ruta Alto Consumo</h4>
              <div className="flex flex-col gap-1 text-xs text-zinc-600">
                <p><b>Consumo Promedio:</b> {zone.avgValue.toFixed(1)} g/h</p>
                <p><b>Unidades Detectadas:</b> {zone.units}</p>
                <p><b>Puntos Agrupados:</b> {zone.pointCount}</p>
                <p><b>Consumo Total:</b> {zone.totalConsumption.toFixed(0)} gal</p>
              </div>
            </div>
          </Popup>
        </Polyline>
      )
    });

    return [...bottleneckOverlays, ...consumptionOverlays];
  }, [analysisZones, showAnalytics]);

  return (
    <div className="h-full w-full">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={zoom}
        style={{ height: "100%", width: "100%" }}
        className="z-0"
        attributionControl={false}
        preferCanvas={true}
      >
        <MapController focusedZone={focusedZone} />

        <ImageOverlay
          url={mapConfig.imageUrl}
          bounds={imageBounds}
          opacity={1}
        />

        <LayersControl position="bottomright">
          <LayersControl.BaseLayer checked name="Vista Satelital">
            <TileLayer
              attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          </LayersControl.BaseLayer>
        </LayersControl>

        {markers}
        {zoneOverlays}
      </MapContainer>
    </div>
  );
};
