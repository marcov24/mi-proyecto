/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  LayersControl,
  ImageOverlay,
  CircleMarker,
  Tooltip,
  FeatureGroup,
  Polyline,
  Marker,
  Polygon,
  Circle
} from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import { format, parseISO } from "date-fns";
import { calculateCenter, createLabelIcon, calculateAngle, createArrowIcon } from '../../utils/mapHelpers';
import type { MapConfig, GeofenceItem, CompareValues, TripSelection } from '../../utils/types';
import type { FilterProps, ITruckTrackingData } from "../../../../types/tracking";

interface TrackingMapProps {
  mapRef: React.RefObject<any>;
  mapConfig: MapConfig;
  geofenceData: any[];
  geofences: GeofenceItem[];
  combinedData: ITruckTrackingData[];
  filters: FilterProps;
  appliedCompareValues: CompareValues;
  selectedTrip: TripSelection | null;
  onCreated: (e: any) => void;
  onEdited: (e: any) => void;
  onDeleted: (e: any) => void;
}

export const TrackingMap: React.FC<TrackingMapProps> = ({
  mapRef,
  mapConfig,
  geofenceData,
  geofences,
  combinedData,
  filters,
  appliedCompareValues,
  selectedTrip,
  onCreated,
  onEdited,
  onDeleted,
}) => {
  const trackingLine = useMemo(() => {
    const validPoints = combinedData.filter(
      (truck) => truck.x !== 0 && truck.y !== 0
    );

    if (validPoints.length < 2) return null;

    const getColor = (value: number) => {
      const { min, medium, max } = appliedCompareValues;

      if (filters.compareField === "caudalFlow") {
        if (value <= min) return "#00FF00";
        else if (value <= medium) return "#FFFF00";
        else if (value <= max) return "#FF8000";
        else return "#FF0000";
      } else {
        if (value <= min) return "#FF0000";
        else if (value <= medium) return "#FFFF00";
        else if (value <= max) return "#00FF00";
        else return "#00FF00";
      }
    };

    const pointsByUnit = validPoints.reduce((acc, point) => {
      if (!acc[point.unit]) {
        acc[point.unit] = [];
      }
      acc[point.unit].push(point);
      return acc;
    }, {} as Record<string, typeof validPoints>);

    const connectingLines: any[] = [];
    const directionArrows: any[] = [];
    const pointMarkers: any[] = [];

    Object.entries(pointsByUnit).forEach(([unit, unitPoints]) => {
      const sortedPoints = unitPoints.sort((a, b) =>
        new Date(a.datetime).getTime() - new Date(b.datetime).getTime()
      );

      const lineColor = "#3B82F6";

      for (let i = 0; i < sortedPoints.length - 1; i++) {
        const currentPoint = sortedPoints[i];
        const nextPoint = sortedPoints[i + 1];

        const timeDiff = new Date(nextPoint.datetime).getTime() - new Date(currentPoint.datetime).getTime();
        const maxTimeGapMs = 60 * 60 * 1000;

        if (timeDiff <= maxTimeGapMs) {
          const linePositions: [number, number][] = [
            [currentPoint.y, currentPoint.x],
            [nextPoint.y, nextPoint.x]
          ];

          const midLat = (currentPoint.y + nextPoint.y) / 2;
          const midLng = (currentPoint.x + nextPoint.x) / 2;

          const angle = calculateAngle([currentPoint.y, currentPoint.x], [nextPoint.y, nextPoint.x]);

          connectingLines.push(
            <Polyline
              key={`line-${unit}-${i}`}
              positions={linePositions}
              color={lineColor}
              weight={3}
              opacity={0.8}
              dashArray="5, 10"
              interactive={false}
            />
          );

          if (i % 3 === 0) {
            directionArrows.push(
              <Marker
                key={`arrow-${unit}-${i}`}
                position={[midLat, midLng]}
                icon={createArrowIcon(angle)}
                interactive={false}
              />
            );
          }
        }
      }

      sortedPoints.forEach((point, index) => {
        const fieldValue = point[
          filters.compareField as keyof ITruckTrackingData
        ] as number;
        const color = getColor(fieldValue);

        pointMarkers.push(
          <CircleMarker
            key={`point-${unit}-${index}-${filters.compareField}-${fieldValue}`}
            center={[point.y, point.x]}
            radius={5}
            fillColor={color}
            color="#00000050"
            weight={1}
            opacity={1}
            fillOpacity={1}
          >
            <Tooltip permanent={false} direction="top" offset={[0, -10]}>
              <div className="text-xs text-left">
                <div><strong>Unidad:</strong> {point.unit}</div>
                <div><strong>Velocidad:</strong> {point.speed} km/h</div>
                <div><strong>Caudal:</strong> {point.caudalFlow} gal/h</div>
                <div><strong>Coordenadas:</strong> {point.y.toFixed(6)}, {point.x.toFixed(6)}</div>
                <div><strong>Estado:</strong> {point.loadStatus === "full" ? "Viaje Lleno" : "Viaje Vacío"}</div>
                <div><strong>Fecha:</strong> {format(parseISO(point.datetime.replace('Z', '')), "dd-MM-yyyy, HH:mm")}</div>
                <div><strong>Orden en {unit}:</strong> {index + 1} de {sortedPoints.length}</div>
              </div>
            </Tooltip>
          </CircleMarker>
        );
      });
    });

    return (
      <>
        {connectingLines}
        {directionArrows}
        {pointMarkers}
      </>
    );
  }, [combinedData, appliedCompareValues, filters.unit, filters.compareField, selectedTrip]);

  const { centerLat, centerLng, zoom } = mapConfig;
  const imageCenterLat = -6.03823;
  const imageCenterLng = -80.859;
  const imageBounds: [[number, number], [number, number]] = [
    [imageCenterLat - 0.0399, imageCenterLng - 0.0259],
    [imageCenterLat + 0.00349, imageCenterLng + 0.0072],
  ];

  return (
    <div className="h-full w-full">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={zoom}
        style={{ height: "100%", width: "100%" }}
        className="z-0"
        attributionControl={false}
        ref={mapRef}
      >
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

        <FeatureGroup>
          {/* Renderizar geocercas guardadas desde la API */}
          {Array.isArray(geofenceData) && geofenceData.map((geo: any, idx: number) => {
            if (Array.isArray(geo.points) && geo.points.length > 1) {
              const color = geo.color || (geo.type === 'circle' ? 'purple' : geo.type === 'polyline' ? '#FFDB58' : 'blue');
              const fillColor = geo.color || (geo.type === 'circle' ? 'violet' : geo.type === 'polyline' ? '#FFDB58' : 'cyan');

              if (geo.type === 'circle' && geo.points.length === 2) {
                const center: [number, number] = [geo.points[0].y, geo.points[0].x];
                const radius = geo.points[0].r;
                return (
                  <React.Fragment key={geo.id || idx}>
                    <Circle
                      center={center}
                      radius={radius}
                      pathOptions={{ color, fillColor, fillOpacity: 0.3 }}
                      eventHandlers={{
                        add: (e) => {
                          const layer = e.target;
                          layer.geofenceId = geo.id;
                        }
                      }}
                    />
                    <Marker
                      position={center}
                      icon={createLabelIcon(geo.name, geo.type)}
                      interactive={false}
                    />
                  </React.Fragment>
                );
              } else if (geo.type === 'polyline') {
                const coords = geo.points.map((p: any) => [p.y, p.x]);
                const polylineWeight = geo.points[0]?.r || 20;
                const center = calculateCenter(coords, 'polyline');
                return (
                  <React.Fragment key={geo.id || idx}>
                    <Polyline
                      positions={coords}
                      pathOptions={{ color, weight: polylineWeight, fillOpacity: 0.3, opacity: 0.7 }}
                      eventHandlers={{
                        add: (e) => {
                          const layer = e.target;
                          layer.geofenceId = geo.id;
                        }
                      }}
                    />
                    <Marker
                      position={center}
                      icon={createLabelIcon(geo.name, geo.type)}
                      interactive={false}
                    />
                  </React.Fragment>
                );
              } else {
                const coords = geo.points.map((p: any) => [p.y, p.x]);
                const center = calculateCenter(coords, 'polygon');
                return (
                  <React.Fragment key={geo.id || idx}>
                    <Polygon
                      positions={coords}
                      pathOptions={{ color, fillColor, fillOpacity: 0.3 }}
                      eventHandlers={{
                        add: (e) => {
                          const layer = e.target;
                          layer.geofenceId = geo.id;
                        }
                      }}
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
          })}

          <EditControl
            position="bottomright"
            draw={{
              rectangle: false,
              circle: false,
              circlemarker: false,
              marker: false,
              polyline: {
                shapeOptions: {
                  color: "#FFDB58",
                  weight: 20,
                  fillOpacity: 0.3,
                },
              },
              polygon: {
                shapeOptions: {
                  color: '#3B82F6',
                  fillColor: '#3B82F6',
                  fillOpacity: 0.3,
                  weight: 2
                },
              },
            }}
            edit={{ remove: true }}
            onCreated={onCreated}
            onEdited={onEdited}
            onDeleted={onDeleted}
          />

          {/* Renderizar geocercas guardadas dentro del FeatureGroup para poder eliminarlas */}
          {geofences.map((geofence) => {
            const center = calculateCenter(geofence.coords, geofence.type);
            if (geofence.type === 'polyline') {
              return (
                <React.Fragment key={geofence.id}>
                  <Polyline
                    positions={geofence.coords}
                    pathOptions={{
                      color: geofence.color,
                      weight: 20,
                      opacity: 0.8
                    }}
                    eventHandlers={{
                      add: (e) => {
                        const layer = e.target;
                        layer.geofenceId = geofence.id;
                      }
                    }}
                  />
                  <Marker
                    position={center}
                    icon={createLabelIcon(geofence.name, 'polyline')}
                    interactive={false}
                  />
                </React.Fragment>
              );
            } else {
              return (
                <React.Fragment key={geofence.id}>
                  <Polygon
                    positions={geofence.coords}
                    pathOptions={{
                      color: geofence.color,
                      fillColor: geofence.color,
                      fillOpacity: 0.2,
                      weight: 2,
                      opacity: 0.8
                    }}
                    eventHandlers={{
                      add: (e) => {
                        const layer = e.target;
                        layer.geofenceId = geofence.id;
                      }
                    }}
                  />
                  <Marker
                    position={center}
                    icon={createLabelIcon(geofence.name, 'polygon')}
                    interactive={false}
                  />
                </React.Fragment>
              );
            }
          })}
        </FeatureGroup>
        {trackingLine}
      </MapContainer>
    </div>
  );
};