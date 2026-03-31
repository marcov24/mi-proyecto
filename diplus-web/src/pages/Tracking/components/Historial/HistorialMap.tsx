/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  LayersControl,
  ImageOverlay,
  CircleMarker,
  FeatureGroup,
  Polygon,
  Polyline,
  Marker,
  Circle
} from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import { calculateCenter, createLabelIcon } from "../../utils/mapHelpers";
import type { FilterProps, ITruckTrackingData } from "../../../../types/tracking";

interface HistorialMapProps {
  mapConfig: {
    centerLat: number;
    centerLng: number;
    imageUrl: string;
    zoom: number;
  };
  filters: FilterProps;
  appliedCompareValues: {
    min: number;
    medium: number;
    max: number;
  };
  data: ITruckTrackingData[];
  showHeatmap?: boolean; // Optional if needed for compatibility/removal later
  heatmapData?: Array<[number, number, number]>;
  geofenceData: any[];
  geofences: any[];
  onCreated: (e: any) => void;
  onEdited: (e: any) => void;
  onDeleted: (e: any) => void;
}

export const HistorialMap: React.FC<HistorialMapProps> = ({
  mapConfig,
  filters,
  appliedCompareValues,
  data,
  geofenceData,
  geofences,
  onCreated,
  onEdited,
  onDeleted,
}) => {
  const trackingLine = useMemo(() => {
    if (data.length === 0) return null;

    let validPoints = data.filter(
      (truck) => filters.unit === "all" || truck.unit === filters.unit
    );
    // Removed coordinate filter for debugging
    // .filter((truck) => truck.x !== 0 && truck.y !== 0);

    if (validPoints.length === 0) return null;

    if (validPoints.length < 1) return null;

    const getColor = (value: number) => {
      const { min, medium, max } = appliedCompareValues;

      if (filters.compareField === "caudalFlow") {
        if (value <= min) {
          return "#00FF00";
        } else if (value <= medium) {
          return "#FFFF00";
        } else if (value <= max) {
          return "#FF8000";
        } else {
          return "#FF0000";
        }
      } else {
        if (value <= min) {
          return "#FF0000";
        } else if (value <= medium) {
          return "#FFFF00";
        } else if (value <= max) {
          return "#00FF00";
        } else {
          return "#00FF00";
        }
      }
    };

    if (validPoints.length > 0) {
      console.log("First point coords:", validPoints[0].y, validPoints[0].x);
    }

    const pointMarkers = validPoints.map((point, index) => {
      const fieldValue = point[
        filters.compareField as keyof ITruckTrackingData
      ] as number;
      const color = getColor(fieldValue);

      // Safeguard against missing coordinates
      const lat = typeof point.y === 'number' ? point.y : 0;
      const lng = typeof point.x === 'number' ? point.x : 0;

      if (lat === 0 && lng === 0) return null;

      return (
        <CircleMarker
          key={`point-${index}-${filters.compareField}-${fieldValue}-${color}`}
          center={[lat, lng]}
          radius={3} // Reducido para mejor visualización
          fillColor={color}
          color={color}
          weight={1}
          opacity={1}
          fillOpacity={0.8}
          interactive={false}
        />
      );
    });

    return <>{pointMarkers}</>;
  }, [data, appliedCompareValues, filters.unit, filters.compareField]);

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
        preferCanvas={true} // Optimizado para miles de puntos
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

        {trackingLine}

        <FeatureGroup>
          {/* Renderizar geocercas guardadas desde la API */}
          {Array.isArray(geofenceData) && geofenceData.map((geo: any, idx: number) => {
            // Permitir 1 punto si es círculo, sino requerir > 1
            const isValid = geo.type === 'circle' ? geo.points.length >= 1 : geo.points.length > 1;

            if (Array.isArray(geo.points) && isValid) {
              const color = geo.color || (geo.type === 'circle' ? 'purple' : geo.type === 'polyline' ? '#FFDB58' : 'blue');
              const fillColor = geo.color || (geo.type === 'circle' ? 'violet' : geo.type === 'polyline' ? '#FFDB58' : 'cyan');

              if (geo.type === 'circle' && geo.points.length >= 1) {
                const center: [number, number] = [geo.points[0].y, geo.points[0].x];
                const radius = geo.points[0].r || 100; // Default radius if missing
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
              circle: {
                shapeOptions: {
                  color: '#A855F7', // purple-500
                  fillColor: '#A855F7',
                  fillOpacity: 0.3,
                  weight: 2
                }
              },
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
            // Handle circle type manually if not handled by standard components
            if (geofence.type === 'circle') {
              // For local geofences, coords might be [[lat,lng]] and we need radius from somewhere else?
              // Or we store radius in the geofence object directly.
              // let's assume geofence.radius exists or is in props.
              const center = geofence.coords[0];
              // If coords is [[lat,lng]], center is that.
              return (
                <React.Fragment key={geofence.id}>
                  <Circle
                    center={center}
                    radius={geofence.radius || 100}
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
                    icon={createLabelIcon(geofence.name, 'circle')}
                    interactive={false}
                  />
                </React.Fragment>
              )
            }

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
      </MapContainer>
    </div>
  );
};
