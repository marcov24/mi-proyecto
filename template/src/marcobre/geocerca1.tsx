/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";crea
import axios from "axios";
import RouteElements from "../../pages/Tracking/routeElement";
import { format, subDays } from "date-fns";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import clsx from "clsx";
import { useFetchData } from "@/hooks/useGlobalQueryV2";
// Types
import type {
  FilterProps,
  IGeofenceTrackingData,
  IGeofenceDescription,
} from "./types";
// Leaflet Draw
import {
  MapContainer,
  TileLayer,
  LayersControl,
  Circle,
  CircleMarker,
  Tooltip,
  FeatureGroup,
  Polygon,
  Polyline,
} from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import L, { LatLng } from "leaflet";
// import { GeofenceStats } from "../../components/TrackingHistorical/GeofenceStats";
import { Loader, Search } from "lucide-react";
import { ExportSelect } from "../../components/ExportSelect";
import GraphicTruck from "../../components/TrackingHistorical/GraphicTruck";
import { HeatmapLayer } from 'react-leaflet-heatmap-layer-v3';
import "leaflet-draw/dist/leaflet.draw.css";

import { useHandleFormSubmit } from "@/hooks/useMutation";
import { deleteDataRequest } from "@/api/api";

// Transformar datos para react-leaflet-heatmap-layer-v3
interface HeatmapPoint {
  lat: number;
  lng: number;
  intensity: number;
}

const transformHeatmapData = (data: Array<[number, number, number]>): HeatmapPoint[] => {
  return data.map(([lat, lng, intensity]) => ({
    lat,
    lng, 
    intensity
  }));
};

interface TruckRoutes {
  id: number;
  n: string;
  b: {
    min_x: number;
    min_y: number;
    max_x: number;
    max_y: number;
    cen_x: number;
    cen_y: number;
  };
  p: {
    x: number;
    y: number;
    r: number;
  }[];
}

const ReportByGeofence = () => {
  const handleFormSubmit = useHandleFormSubmit();
  const [loadingGlobal, setLoadingGlobal] = useState(false);

  const polygonRefs = useRef<{ [key: string]: L.Polygon}>({});
  const polylineRefs = useRef<{ [key: string]: L.Polyline}>({});
  const circleRefs = useRef<{ [key: string]: L.Circle}>({});
  // ...existing useState declarations...
  // Declaración única de geofenceData
  const {
    data: geofenceData = [],
    refetch: refetchGeofence,
    isFetching: isFetchingGeofence,
  } = useFetchData(
    "geofence",
    "geofence",
    ""
  );

  // Declarar los estados de las figuras y mensajes ANTES de cualquier uso
  const [geofence, setGeofence] = useState<[number, number][]>([]);
  const [polyline, setPolyline] = useState<[number, number][]>([]);
  const [circle, setCircle] = useState<{ center: [number, number]; radius: number } | null>(null);
  // Nuevo: estado para id de figura en edición
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [editingName, setEditingName] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Handler para guardar la figura (solo una declaración)
  const handleSaveGeofence = async () => {
    let payload = null;
    let tipo = "";
    if (geofence && geofence.length > 0) {
      payload = { geofence };
      tipo = "geocerca";
    } else if (circle) {
      payload = { circle };
      tipo = "polígono";
    } else if (polyline && polyline.length > 0) {
      payload = { polyline };
      tipo = "polilínea";
    }
    if (!payload) {
      setSaveMessage("No hay geocerca, polilínea o círculo para guardar.");
      return;
    }
    setSaving(true);
    setSaveMessage(null);
  };

  // Determinar figura activa
  const figuraActiva = geofence.length > 0 ? 'geocerca' : circle ? 'círculo' : polyline.length > 0 ? 'polilínea' : null;

  // Formulario flotante para mostrar datos de la figura creada y guardar
  const FormularioFlotante = (
    <div style={{ position: 'fixed', top: 24, right: 24, zIndex: 50, minWidth: 320 }} className="bg-black/85 rounded-xl shadow-lg p-4">
      <div className="mb-2 text-white text-sm font-semibold">Figura seleccionada:</div>
      <div className="mb-2 max-h-40 overflow-y-auto">
        {editingId ? (
          (() => {
            const geo = Array.isArray(geofenceData) ? geofenceData.find((g: any) => g.id === editingId) : null;
            if (!geo) return <div className="text-xs text-yellow-300">No hay figura seleccionada.</div>;
            return (
              <div className="py-1 px-2 rounded flex items-center gap-2 bg-green-700/60">
                <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: '#1976d2' }}></span>
                <span className="truncate max-w-[120px]">{geo.name}</span>
                <span className="ml-auto text-[10px] text-zinc-400">{geo.type}</span>
              </div>
            );
          })()
        ) : (
          <div className="text-xs text-yellow-300">No hay figura seleccionada.</div>
        )}
      </div>
      {(figuraActiva && (editingId || geofence.length > 0 || circle || polyline.length > 0)) && (
        <div className="mb-2 text-xs text-white flex flex-col gap-2">
          <div>
            <b>Nombre:</b>
            <input
              type="text"
              className="ml-2 px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600"
              value={editingName}
              onChange={e => setEditingName(e.target.value)}
              placeholder="Nombre de la figura"
              style={{ width: '70%' }}
            />
          </div>
        </div>
      )}
      {figuraActiva && (
        <button
          onClick={async () => {
            // Forzar finalizar edición antes de guardar
            if (editingId) {
              // Buscar la figura en edición y deshabilitar edición
              if (polygonRefs.current[editingId]) {
                polygonRefs.current[editingId].editing?.disable();
              } else if (polylineRefs.current[editingId]) {
                polylineRefs.current[editingId].editing?.disable();
              } else if (circleRefs.current[editingId]) {
                circleRefs.current[editingId].editing?.disable();
              }
            }
            // Esperar un ciclo para que el estado se actualice
            await new Promise((resolve) => setTimeout(resolve, 0));

            let payload = null;
            let tipo = "";
            let name = editingName.trim();
            if (!name) {
              setSaveMessage("El nombre no puede estar vacío.");
              return;
            }
            if (geofence && Array.isArray(geofence) && geofence.length > 2) {
              const xs = geofence.map(p => p[1]);
              const ys = geofence.map(p => p[0]);
              const bounds = {
                min_x: Math.min(...xs),
                min_y: Math.min(...ys),
                max_x: Math.max(...xs),
                max_y: Math.max(...ys),
                cen_x: xs.reduce((a, b) => a + b, 0) / xs.length,
                cen_y: ys.reduce((a, b) => a + b, 0) / ys.length,
              };
              const points = geofence.map(([y, x]) => ({ x, y, r: 50 }));
              payload = {
                name,
                bounds,
                points,
                type: "geofence"
              };
              tipo = "geocerca";
            }
            else if (circle && circle.center && typeof circle.radius === "number") {
              const { center, radius } = circle;
              const bounds = {
                min_x: center[1] - radius,
                min_y: center[0] - radius,
                max_x: center[1] + radius,
                max_y: center[0] + radius,
                cen_x: center[1],
                cen_y: center[0],
              };
              const points = [
                { x: center[1], y: center[0], r: radius },
                { x: center[1] + radius / 111320, y: center[0], r: radius }
              ];
              payload = {
                name,
                bounds,
                points,
                type: "circle"
              };
              tipo = "círculo";
            }
            else if (polyline && Array.isArray(polyline) && polyline.length > 1) {
              const xs = polyline.map(p => p[1]);
              const ys = polyline.map(p => p[0]);
              const bounds = {
                min_x: Math.min(...xs),
                min_y: Math.min(...ys),
                max_x: Math.max(...xs),
                max_y: Math.max(...ys),
                cen_x: xs.reduce((a, b) => a + b, 0) / xs.length,
                cen_y: ys.reduce((a, b) => a + b, 0) / ys.length,
              };
              const points = polyline.map(([y, x]) => ({ x, y, r: 50 }));
              payload = {
                name,
                bounds,
                points,
                type: "polyline"
              };
              tipo = "polilínea";
            }
            if (!payload || !payload.name || !payload.type || !payload.bounds || !Array.isArray(payload.points) || !payload.points.length) {
              setSaveMessage("No hay geocerca, polilínea o círculo para guardar, o faltan datos requeridos.");
              return;
            }
            setSaving(true);
            setSaveMessage(null);
            try {
              if (editingId) {
                await handleFormSubmit({
                  isEdit: true,
                  isPatch: true,
                  endpoint: "geofence",
                  id: editingId,
                  data: payload,
                  setLoadingGlobal,
                });
                setSaveMessage(`${tipo.charAt(0).toUpperCase() + tipo.slice(1)} editado exitosamente.`);
              } else {
                await handleFormSubmit({
                  isEdit: false,
                  isPatch: false,
                  endpoint: "geofence",
                  data: payload,
                  setLoadingGlobal,
                });
                setSaveMessage(`${tipo.charAt(0).toUpperCase() + tipo.slice(1)} guardado exitosamente.`);
              }
              setEditingId(null);
            } catch (error) {
              setSaveMessage(`Error al guardar el ${tipo}.`);
              console.error("Error al guardar.", error);
            } finally {
              setSaving(false);
            }
          }}
          disabled={saving}
          className={`w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-colors font-medium cursor-pointer ${
            saving
              ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
              : "bg-green-600 hover:bg-green-700"
          }`}
          style={{ marginTop: 8 }}
        >
          {saving ? (
            <Loader className="size-3 text-white animate-spin" />
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-3">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          )}
          <span>{editingId ? 'Editar' : 'Guardar'} Geocerca</span>
        </button>
      )}
      {saveMessage && (
        <div className={`text-xs mt-2 ${saveMessage.includes("exitosamente") ? "text-green-400" : "text-red-400"}`}>
          {saveMessage}
        </div>
      )}
      {editingId && (
        <button
          onClick={async () => {
            try {
              await deleteDataRequest(`geofence/${editingId}`);
              setEditingId(null);
              setEditingName("");
              setGeofence([]);
              setPolyline([]);
              setCircle(null);
              setSaveMessage("Geocerca eliminada exitosamente.");
              if (typeof refetchGeofence === 'function') refetchGeofence();
            } catch (error) {
              setSaveMessage("Error al eliminar la geocerca.");
              console.error("Error deleting geofence:", error);
            }
          }}
          className="w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-colors font-medium cursor-pointer bg-red-600 hover:bg-red-700 mt-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-3">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
          <span>Eliminar Geocerca</span>
        </button>
      )}
    </div>
  );
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
  const [filters, setFilters] = useState<FilterProps>({
    startDate: format(subDays(new Date(), 1).setHours(0, 0, 0, 0), "yyyy-MM-dd'T'HH:mm"),
    endDate: format(new Date().setHours(0, 0, 0, 0), "yyyy-MM-dd'T'HH:mm"),
    unit: "all",
    compareField: "caudalFlow",
    min: 60,
    max: 100,
  });
  const [allRoutes, setAllRoutes] = useState<TruckRoutes[]>([]);
  const [truckList, setTruckList] = useState<string[]>([]);
  const [showTruckType, setShowTruckType] = useState<string>("all");
  const [showRoutes, setShowRoutes] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  // ...existing code...
  const [tempCompareValues, setTempCompareValues] = useState({
    min: 25,
    medium: 60,
    max: 80,
  });

  // ...existing code...


  const [appliedCompareValues, setAppliedCompareValues] = useState({
    min: 25,
    medium: 60,
    max: 80,
  });

  const {
    data = [],
    refetch,
    isFetching,
  } = useFetchData<IGeofenceTrackingData[]>(
    "truck-historical-bd",
    "tracing",
    `startDate=${new Date(
        filters.startDate
      ).getTime()}&endDate=${new Date(filters.endDate).getTime()}${
        filters.compareField === "speed"
          ? `&minSpeed=${filters.min}&maxSpeed=${filters.max}`
          : `&minCaudal=${filters.min}&maxCaudal=${filters.max}`
    }`
  );
  console.log("Datos de geocerca:", geofenceData);

  // Generar datos para el heatmap
  const heatmapData = useMemo(() => {
    if (data.length === 0) return [];
  
    return data
      .filter((truck) => filters.unit === "all" || truck.unit === filters.unit)
      .filter((truck) => truck.x !== 0 && truck.y !== 0)
      .map((point) => {
        const fieldValue = point[filters.compareField as keyof IGeofenceTrackingData] as number;
        const { min, medium, max } = appliedCompareValues;
        
        // Normalizar el valor entre 0 y 1 basado en los rangos
        let normalizedValue: number;
        
        if (filters.compareField === "caudalFlow") {
          // Para caudal: valores bajos = bueno (hacia 0), valores altos = malo (hacia 1)
          if (fieldValue <= min) {
            normalizedValue = 0.0;  // Verde (bueno - caudal bajo es BUENO)
          } else if (fieldValue <= medium) {
            normalizedValue = 0.3;  // Amarillo 
          } else if (fieldValue <= max) {
            normalizedValue = 0.7;  // Naranja
          } else {
            normalizedValue = 1.0;  // Rojo (malo - caudal alto es MALO)
          }
        } else {
          // Para velocidad: valores bajos = malo (hacia 1), valores altos = bueno (hacia 0)
          if (fieldValue <= min) {
            normalizedValue = 1.0;  // Rojo (malo - muy lento)
          } else if (fieldValue <= medium) {
            normalizedValue = 0.7;  // Naranja
          } else if (fieldValue <= max) {
            normalizedValue = 0.3;  // Amarillo  
          } else {
            normalizedValue = 0.0;  // Verde (bueno - rápido)
          }
        }
        
        // Usar el valor normalizado como intensidad
        return [point.y, point.x, normalizedValue] as [number, number, number];
    });
  }, [data, filters.compareField, filters.unit, appliedCompareValues]);

  const _onCreated = (e: any) => {
    if (e.layerType === "polygon") {
      const latlngs = e.layer.getLatLngs()[0] as LatLng[];
      const coords = latlngs.map((latlng: LatLng): [number, number] => [
        latlng.lat,
        latlng.lng,
      ]);
      setGeofence(coords);
      setPolyline([]);
      setCircle(null);
    }
    if (e.layerType === "polyline") {
      const latlngs = e.layer.getLatLngs() as LatLng[];
      const coords = latlngs.map((latlng: LatLng): [number, number] => [
        latlng.lat,
        latlng.lng,
      ]);
      setPolyline(coords);
      setGeofence([]);
      setCircle(null);
    }
    if (e.layerType === "circle") {
      const center = [e.layer.getLatLng().lat, e.layer.getLatLng().lng] as [number, number];
      const radius = e.layer.getRadius();
      setCircle({ center, radius });
      setGeofence([]);
      setPolyline([]);
    }
  };

  const _onEdited = (e: any) => {
    e.layers.eachLayer((layer: any) => {
      if (layer instanceof L.Polygon) {
        const latlngs = layer.getLatLngs()[0] as LatLng[];
        const coords = latlngs.map((latlng: LatLng): [number, number] => [
          latlng.lat,
          latlng.lng,
        ]);
        setGeofence(coords);
        setPolyline([]);
        setCircle(null);
      }
      if (layer instanceof L.Polyline && !(layer instanceof L.Polygon)) {
        const latlngs = layer.getLatLngs() as LatLng[];
        const coords = latlngs.map((latlng: LatLng): [number, number] => [
          latlng.lat,
          latlng.lng,
        ]);
        setPolyline(coords);
        setGeofence([]);
        setCircle(null);
      }
      if (layer instanceof L.Circle) {
        const center = [layer.getLatLng().lat, layer.getLatLng().lng] as [number, number];
        const radius = layer.getRadius();
        setCircle({ center, radius });
        setGeofence([]);
        setPolyline([]);
      }
    });
  };

  const _onDeleted = (e: any) => {
    setGeofence([]);
    setPolyline([]);
    setCircle(null);

    e.layers.eachLayer(async (layer: any) => {
      try {
        await deleteDataRequest(`geofence/${layer.options.id}`);
      } catch (error) {
        console.error("Error deleting geofence:", error);
      }
    });
  };

  const applyRangeChanges = useCallback(() => {
    setAppliedCompareValues({ ...tempCompareValues });
  }, [tempCompareValues]);

  const fetchTruckList = useCallback(async () => {
    try {
      const response = await axios.get<IGeofenceDescription[]>(
        `${baseUrl}/api/wialon/units`
      );
      setTruckList(response.data.map((truck: IGeofenceDescription) => truck.nm));
      console.log(response.data);
    } catch (error) {
      console.error("Error fetching truck tracking data:", error);
      setTruckList([]);
    }
  }, []);

  const fetchRoutes = useCallback(async () => {
    try {
      const response = await axios.get<TruckRoutes[]>(
        `${baseUrl}/api/wialon/geofences`
      );
      const allRoutesData = response.data || [];
      setAllRoutes(allRoutesData);
    } catch (error) {
      console.error("Error fetching routes:", error);
      setAllRoutes([]);
    }
  }, []);

  useEffect(() => {
    fetchTruckList();
  }, [fetchTruckList]);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  const truckLines = useMemo(() => {
    if (data.length === 0) return [];
    const validPoints = data
      .filter((truck) => truck.x !== 0 && truck.y !== 0)
      .filter((truck) => filters.unit === "all" || truck.unit === filters.unit)
      .map((truck) => [truck.y, truck.x] as [number, number]);

    return validPoints;
  }, [data, filters.unit]);

    const mapConfig = useMemo(
    () => ({
      centerLat: -15.149966,
      centerLng: -75.068906,
      imageUrl: "./bayovar-actualizada_v3.png",
      imageScale: 2,
      zoom: 14.5,
    }),
    []
  );

  const trackingLine = useMemo(() => {
    if (truckLines.length < 2) return null;
    let validPoints = data.filter(
      (truck) => filters.unit === "all" || truck.unit === filters.unit
    ).filter(
      (truck) => truck.x !== 0 && truck.y !== 0
    );
    if (showTruckType !== "all") {
      // console.log("Filtrando full", validPoints.map((truck) => truck.loadStatus));
      validPoints = validPoints.filter(
        (truck) => truck.loadStatus === showTruckType
      );
    }
    if (validPoints.length < 2) return null;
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

    const pointMarkers = validPoints.map((point, index) => {
      const fieldValue = point[
        filters.compareField as keyof IGeofenceTrackingData
      ] as number;
      const color = getColor(fieldValue);

      return (
        <CircleMarker
          key={`point-${index}-${filters.compareField}-${fieldValue}-${color}`}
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
              <div>
                <strong>Unidad:</strong> {point.unit}
              </div>
              <div>
                <strong>Velocidad:</strong> {point.speed} km/h
              </div>
              <div>
                <strong>Caudal:</strong> {point.caudalFlow} gal/h
              </div>
              <div>
                <strong>Coordenadas:</strong> {point.y.toFixed(6)},{" "}
                {point.x.toFixed(6)}
              </div>
              <div>
                <strong>Estado:</strong>{" "}
                {point.loadStatus === "full" ? "Viaje Lleno" : "Viaje Vacío"}
              </div>
              <div>
                <strong>Fecha:</strong>{" "}
                {format(new Date(point.datetime), "dd-MM-yyyy, HH:mm")}
              </div>
            </div>
          </Tooltip>
        </CircleMarker>
      );
    });

    return <>{pointMarkers}</>;
  }, [
    truckLines,
    data,
    appliedCompareValues,
    showTruckType,
    filters.unit
  ]);

  // Memoizar el componente del mapa
  const MapaCamiones = useMemo(() => {
    const { centerLat, centerLng, zoom } = mapConfig;

    return (
      <div className="h-full w-full">
        <MapContainer
          center={[centerLat, centerLng]}
          zoom={zoom}
          style={{ height: "100%", width: "100%" }}
          className="z-0"
          attributionControl={false}
        >
          <LayersControl position="bottomright">
            <LayersControl.BaseLayer checked name="Vista Satelital">
              <TileLayer
                attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            </LayersControl.BaseLayer>
          </LayersControl>
          {showRoutes && 
            <RouteElements allRoutes={allRoutes}
          />}

          {showHeatmap ?
            <HeatmapLayer
              fitBoundsOnLoad
              fitBoundsOnUpdate
              points={transformHeatmapData(heatmapData)}
              longitudeExtractor={(point: HeatmapPoint) => point.lng}
              latitudeExtractor={(point: HeatmapPoint) => point.lat}
              intensityExtractor={(point: HeatmapPoint) => point.intensity}
              gradient={{
                0.0: '#00FF00',  // Verde para valores buenos
                0.3: '#FFFF00',  // Amarillo para valores medios
                0.7: '#FF8000',  // Naranja para valores regulares
                1.0: '#FF0000'   // Rojo para valores malos
              }}
              radius={15}
              blur={10}
              maxZoom={17}
              max={1.0}
              minOpacity={0.6}
            />:
            trackingLine
          }

          <FeatureGroup>
            {/* Mostrar geocercas de la data obtenida */}
            {Array.isArray(geofenceData) && geofenceData.map((geo: any, idx: number) => {
              if (Array.isArray(geo.points) && geo.points.length > 1) {
                // Usar color visual solo si está editando esta figura
                const isEditing = editingId === geo.id;
                // Color fijo para resaltar figura en edición
                const color = isEditing ? '#1976d2' : (geo.type === 'circle' ? 'purple' : geo.type === 'polyline' ? 'red' : 'blue');
                const fillColor = isEditing ? '#1976d2' : (geo.type === 'circle' ? 'violet' : geo.type === 'polyline' ? 'red' : 'cyan');
                if (geo.type === 'circle' && geo.points.length === 2) {
                  const center = [geo.points[0].y, geo.points[0].x];
                  const radius = geo.points[0].r;
                  return (
                    <Circle
                      key={geo.id || idx}
                      center={center}
                      radius={radius}
                      pathOptions={{ color, fillColor, fillOpacity: 0.3, id: geo.id } as any}
                      ref={(ref) => {
                        if (ref) circleRefs.current[geo.id] = ref;
                      }}
                      eventHandlers={{
                        click: () => {
                          setCircle({ center, radius });
                          setGeofence([]);
                          setPolyline([]);
                          setEditingId(geo.id || null);
                          setEditingName(geo.name || "");
                          const circle = circleRefs.current[geo.id];
                          if (circle && circle.editing) {
                            circle.editing.enable();
                          }
                        }
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -10]}>
                        <div style={{ minWidth: 120 }}>
                          <div><b>{geo.name}</b></div>
                        </div>
                      </Tooltip>
                    </Circle>
                  );
                } else if (geo.type === 'polyline') {
                  const coords = geo.points.map((p: any) => [p.y, p.x]);
                  return (
                    <Polyline
                      key={geo.id || idx}
                      positions={coords}
                      pathOptions={{ color, weight: 20, fillOpacity: 0.3, id: geo.id } as any}
                      ref={(ref) => {
                        if (ref) polylineRefs.current[geo.id] = ref;
                      }}
                      eventHandlers={{
                        click: () => {
                          setPolyline(coords);
                          setGeofence([]);
                          setCircle(null);
                          setEditingId(geo.id || null);
                          setEditingName(geo.name || "");
                          const polyline = polylineRefs.current[geo.id];
                          if (polyline && polyline.editing) {
                            polyline.editing.enable();
                          }
                        }
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -10]}>
                        <div style={{ minWidth: 120 }}>
                          <div><b>{geo.name}</b></div>
                        </div>
                      </Tooltip>
                    </Polyline>
                  );
                } else {
                  const coords = geo.points.map((p: any) => [p.y, p.x]);
                  return (
                    <Polygon
                      key={geo.id || idx}
                      positions={coords}
                      pathOptions={{ color, fillColor, fillOpacity: 0.3, id: geo.id } as any}
                      ref={(ref) => {
                        if (ref) polygonRefs.current[geo.id] = ref;
                      }}
                      eventHandlers={{
                        click: () => {
                          setGeofence(coords);
                          setCircle(null);
                          setPolyline([]);
                          setEditingId(geo.id || null);
                          setEditingName(geo.name || "");
                          const polygon = polygonRefs.current[geo.id];
                          if (polygon && polygon.editing) {
                            polygon.editing.enable();
                          }
                        }
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -10]}>
                        <div style={{ minWidth: 120 }}>
                          <div><b>{geo.name}</b></div>
                        </div>
                      </Tooltip>
                    </Polygon>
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
                    color: "purple",
                    fillColor: "purple",
                    fillOpacity: 0.3,
                  },
                },
                circlemarker: false,
                marker: false,
                polyline: {
                  shapeOptions: {
                    color: "#FFDB58",
                    weight: 20,
                  },
                },
                polygon: {
                  shapeOptions: {
                    color: "blue",
                    fillColor: "blue",
                    fillOpacity: 0.3,
                  },
                },
              }}
              edit={{ remove: true }}
              onCreated={_onCreated}
              onEdited={_onEdited}
              onDeleted={_onDeleted}
            />
          </FeatureGroup>
        </MapContainer>
      </div>
    );
  }, [mapConfig, trackingLine, showRoutes, allRoutes, heatmapData, showHeatmap, filters.compareField]);

  const pointCount = data.filter(
    (truck) => truck.x !== 0 && truck.y !== 0 && (filters.unit === "all" || truck.unit === filters.unit)
  ).length;

  return (
    <>
      {FormularioFlotante}
      <div className="h-full w-full flex flex-row">
      <div className="h-full flex-1 relative">
        <div className="absolute top-3 left-12 bg-black/85 rounded-xl shadow-lg p-3 z-10 max-w-[250px]">
          <div className="flex justify-between gap-2">
            <div className="rounded-[8px] py-1 px-2 font-semibold text-xs leading-4 text-blue-400 mb-2 text-left">
              Búsqueda |{" "}
              <span className="text-blue-400">{pointCount} Puntos</span>
            </div>
          </div>
          <Formik
            initialValues={{
              startDate: filters.startDate,
              endDate: filters.endDate,
              compareField: "caudalFlow",
              min: 60,
              max: 100,
              trama: "",
            }}
            validationSchema={Yup.object({
              startDate: Yup.string().required("Campo requerido"),
              endDate: Yup.string()
                .required("Campo requerido")
                .test(
                  "is-greater",
                  "La fecha de fin debe ser mayor que la fecha de inicio",
                  function (value) {
                    const { startDate } = this.parent;
                    return new Date(value) > new Date(startDate);
                  }
                )
                .test(
                  "is-less-or-equal-now",
                  "La fecha de fin no puede ser mayor que la fecha actual",
                  function (value) {
                    return new Date(value) <= new Date();
                  }
                )
                .test(
                  "max-3-days",
                  "El rango máximo permitido es de 3 días",
                  function (value) {
                    const { startDate } = this.parent;
                    const start = new Date(startDate);
                    const end = new Date(value);
                    const diffTime = Math.abs(end.getTime() - start.getTime());
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    return diffDays <= 3;
                  }
                ),
              compareField: Yup.string().required("Campo requerido"),
              min: Yup.number().min(0, "Mínimo 0").required("Campo requerido"),
              max: Yup.number().min(0, "Mínimo 0").required("Campo requerido"),
            })}
            onSubmit={(values) => {
              setFilters({...values, unit: filters.unit});
              refetch();
            }}
          >
            {({ setFieldValue }) => (
              <Form>
                <div className="flex flex-col gap-2 pl-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-300 text-left text-xs font-medium">
                      Fecha y hora de inicio:
                    </label>
                    <Field
                      type="datetime-local"
                      name="startDate"
                      className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={isFetching}
                    />
                    <ErrorMessage
                      name="startDate"
                      component="p"
                      className="text-red-500 text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-300 text-left text-xs font-medium">
                      Fecha y hora de fin:
                    </label>
                    <Field
                      type="datetime-local"
                      name="endDate"
                      className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={isFetching}
                    />
                    <ErrorMessage
                      name="endDate"
                      component="p"
                      className="text-red-500 text-xs text-left"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-300 text-left text-xs font-medium">
                      Seleccione Campo a comparar
                    </label>
                    <Field
                      as="select"
                      name="compareField"
                      className="bg-black px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={isFetching}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                        const value = e.target.value;
                        setFieldValue("compareField", value);

                        if (value === "speed") {
                          setFieldValue("min", 30);
                          setFieldValue("max", 50);
                          setTempCompareValues((prev) => ({
                            ...prev,
                            min: 30,
                            medium: 40,
                            max: 50,
                          }));
                        } else {
                          setFieldValue("min", 60);
                          setFieldValue("max", 100);
                          setTempCompareValues((prev) => ({
                            ...prev,
                            min: 60,
                            medium: 80,
                            max: 100,
                          }));
                        }
                      }}
                    >
                      <option value="speed">Velocidad</option>
                      <option value="caudalFlow">Caudal</option>
                    </Field>
                    <ErrorMessage
                      name="compareField"
                      component="p"
                      className="text-red-500 text-xs text-left"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        Mín:
                      </label>
                      <Field
                        type="number"
                        name="min"
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                      <ErrorMessage
                        name="min"
                        component="p"
                        className="text-red-500 text-xs text-left"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        Máx:
                      </label>
                      <Field
                        type="number"
                        name="max"
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                      <ErrorMessage
                        name="max"
                        component="p"
                        className="text-red-500 text-xs text-left"
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col">
                    <button
                      type="submit"
                      disabled={isFetching}
                      className={`w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-colors font-medium cursor-pointer ${
                        isFetching
                          ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                          : "bg-[#3B82F6] hover:bg-[#3B82F6]/80"
                      }`}
                    >
                      {isFetching ? (
                        <>
                          <Loader className="size-3 text-white animate-spin" />{" "}
                          <p>Buscando...</p>
                        </>
                      ) : (
                        <>
                          <Search className="size-3 text-white" />
                          <p>Buscar Historial</p>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveGeofence}
                      disabled={saving || (!geofence.length && !circle && !polyline.length)}
                      className={`w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-colors font-medium cursor-pointer ${
                        saving || (!geofence.length && !circle && !polyline.length)
                          ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                          : "bg-green-500 hover:bg-green-500/80"  
                      }`}
                      style={{ marginTop: 4 }}
                    >
                      {saving ? (
                        <Loader className="size-3 text-white animate-spin" />
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                      )}
                      <span>Guardar Geocerca</span>
                    </button>
                    {saveMessage && (
                      <div className={`text-xs mt-1 ${saveMessage.includes("exito") ? "text-green-400" : "text-red-400"}`}>
                        {saveMessage}
                      </div>
                    )}
                    {pointCount === 0 && (
                      <div className="mt-1 py-2 bg-rose-500/[0.3]  rounded-lg px-2">
                        <p className="text-[10.5px] text-rose-400 leading-none">
                          No se encontraron registros para el período y filtros
                          seleccionados
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-2 bg-zinc-800/50 rounded-lg w-full">
                    <label className="block w-full text-zinc-300 text-left text-xs font-medium">
                      Unidad (Truck):
                    </label>
                    <select
                      className="w-full bg-black px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      value={filters.unit}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                        setFilters((values) => ({
                          ...values,
                          unit: e.target.value,
                        }))
                      }
                    >
                      <option value="all">Todas las unidades</option>
                      {truckList.map((truck, i) => (
                        <option key={i} value={truck}>
                          {truck}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        {filters.compareField === "caudalFlow" ? (
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        ) : (
                          <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        )}
                        <label className="text-zinc-300 text-xs font-medium">
                          Mín
                        </label>
                      </div>
                      <input
                        type="number"
                        value={tempCompareValues.min}
                        onChange={(e) =>
                          setTempCompareValues({
                            ...tempCompareValues,
                            min: Number(e.target.value),
                          })
                        }
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-transparent border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                        <label className="text-zinc-300 text-xs font-medium">
                          Med
                        </label>
                      </div>
                      <input
                        type="number"
                        value={tempCompareValues.medium}
                        onChange={(e) =>
                          setTempCompareValues({
                            ...tempCompareValues,
                            medium: Number(e.target.value),
                          })
                        }
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-transparent border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        {filters.compareField === "caudalFlow" ? (
                          <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        ) : (
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        )}
                        <label className="text-zinc-300 text-xs font-medium">
                          Máx
                        </label>
                      </div>
                      <input
                        type="number"
                        value={tempCompareValues.max}
                        onChange={(e) =>
                          setTempCompareValues({
                            ...tempCompareValues,
                            max: Number(e.target.value),
                          })
                        }
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                    </div>
                  </div>
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={applyRangeChanges}
                      className="w-full px-2 py-1 text-xs bg-[#10B981] text-white rounded-md hover:bg-[#10B981]/80 transition-colors font-medium cursor-pointer"
                    >
                      ✅ Aplicar Cambios de Rangos
                    </button>
                  </div>
                  <div className="mt-2  bg-zinc-800/50 rounded-lg w-full">
                    <div className="text-zinc-300 text-xs font-medium mb-2">
                      Leyenda de colores
                    </div>
                    {filters.compareField === "caudalFlow" ? (
                      <div className="grid grid-cols-4 w-full text-xs ">
                        <div className="flex flex-col items-center ">
                          <div className="w-full h-2 bg-green-500 mb-1"></div>
                          <span className="text-green-400 text-[9px]">
                            ≤ Mínimo
                          </span>
                          <span className="text-green-400 font-medium">
                            0 - {appliedCompareValues.min}
                          </span>
                        </div>
                        <div className="flex flex-col items-center ">
                          <div className="w-full h-2 bg-yellow-500 mb-1"></div>
                          <span className="text-yellow-400 text-[9px]">
                            ≤ Medio
                          </span>
                          <span className="text-yellow-400 font-medium">
                            {appliedCompareValues.min + 1} -{" "}
                            {appliedCompareValues.medium}
                          </span>
                        </div>
                        <div className="flex flex-col items-center ">
                          <div className="w-full h-2 bg-orange-500 mb-1"></div>
                          <span className="text-orange-400 text-[9px]">
                            ≤ Máximo
                          </span>
                          <span className="text-orange-400 font-medium">
                            {appliedCompareValues.medium + 1} -{" "}
                            {appliedCompareValues.max}
                          </span>
                        </div>
                        <div className="flex flex-col items-center ">
                          <div className="w-full h-2 bg-red-500 mb-1"></div>
                          <span className="text-red-400 text-[9px]">
                            {">"} Máximo
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 w-full text-xs ">
                        <div className="flex flex-col items-center ">
                          <div className="w-full h-2 bg-red-500 mb-1"></div>
                          <span className="text-red-400 text-[9px]">
                            ≤ Mínimo
                          </span>
                          <span className="text-red-400 font-medium">
                            0 - {appliedCompareValues.min}
                          </span>
                        </div>
                        <div className="flex flex-col items-center ">
                          <div className="w-full h-2 bg-orange-500 mb-1"></div>
                          <span className="text-orange-400 text-[9px]">
                            ≤ Medio
                          </span>
                          <span className="text-orange-400 font-medium">
                            {appliedCompareValues.min + 1} -{" "}
                            {appliedCompareValues.medium}
                          </span>
                        </div>
                        <div className="flex flex-col items-center ">
                          <div className="w-full h-2 bg-yellow-500 mb-1"></div>
                          <span className="text-yellow-400 text-[9px]">
                            ≤ Máximo
                          </span>
                          <span className="text-yellow-400 font-medium">
                            {appliedCompareValues.medium + 1} -{" "}
                            {appliedCompareValues.max}
                          </span>
                        </div>
                        <div className="flex flex-col items-center ">
                          <div className="w-full h-2 bg-green-500 mb-1"></div>
                          <span className="text-green-400 text-[9px]">
                            {">"} Máximo
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Form>
            )}
          </Formik>
        </div>
        {MapaCamiones}
      </div>
      <div className={clsx(`bg-white flex-1 transition-all duration-1000 ease-linear ${showAnalytics ? 'max-w-full' : 'max-w-0'} `)}>
        <GraphicTruck
          startDate={filters.startDate}
          endDate={filters.endDate}
        />
      </div>
    </div>
    </>
  );
};

// Estilos CSS para los tooltips de rutas
const routeTooltipStyles = `
  .route-tooltip {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  
  .route-tooltip .leaflet-tooltip-content {
    background: transparent !important;
    border: none !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  
  .route-tooltip::before {
    display: none !important;
  }
`;

// ⭐ Inyectar estilos si no existen
if (!document.querySelector("#route-tooltip-styles")) {
  const styleSheet = document.createElement("style");
  styleSheet.id = "route-tooltip-styles";
  styleSheet.textContent = routeTooltipStyles;
  document.head.appendChild(styleSheet);
}

export default ReportByGeofence;
