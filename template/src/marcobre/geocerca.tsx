// select / div
                  {/* <div className="mt-2  bg-zinc-800/50 rounded-lg w-full">
                    <label className="text-zinc-300 text-left text-xs font-medium">
                      Mostrar puntos por estado de carga:
                    </label>
                    <select
                      className="w-full bg-black px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={true}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                        setShowTruckType(e.target.value)
                      }
                    >
                      <option value="all">Todos</option>
                      <option value="full">Lleno</option>
                      <option value="empty">Vacío</option>
                    </select>
                  </div> */}

                  {/* <div className="flex flex-col bg-zinc-800/50 rounded-lg w-full py-2">
                    <div className="flex items-center justify-between">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        {showRoutes ? "Rutas visibles en el mapa" : "Rutas ocultas"}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowRoutes(!showRoutes)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                          showRoutes
                            ? 'bg-blue-500' 
                            : 'bg-zinc-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                            showRoutes ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col bg-zinc-800/50 rounded-lg w-full py-2">
                    <div className="flex items-center justify-between">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        {showAnalytics ? "Estadísticas visibles" : "Estadísticas ocultas"}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAnalytics(!showAnalytics)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                          showAnalytics
                            ? 'bg-blue-500' 
                            : 'bg-zinc-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                            showAnalytics ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col bg-zinc-800/50 rounded-lg w-full py-2">
                    <div className="flex items-center justify-between">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        {showHeatmap ? "Mapa de calor visible" : "Mapa de calor oculto"}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowHeatmap(!showHeatmap)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                          showHeatmap
                            ? 'bg-blue-500' 
                            : 'bg-zinc-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                            showHeatmap ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div> */}

                  {/* <div className="grid grid-cols-3 gap-2">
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
                  </div> */}

                  {/* <div className="mt-3">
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
                  </div> */}

                  {/* <p className="text-green-600">
                    <strong className="text-green-600">{pointCount}</strong>{" "}
                    Puntos válidos
                  </p> */}
// div / Form

//-----------
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useCallback } from "react";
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
  CircleMarker,
  Tooltip,
  FeatureGroup
} from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import L, { LatLng } from "leaflet";
// import { GeofenceStats } from "../../components/TrackingHistorical/GeofenceStats";
import { Loader, Search } from "lucide-react";
import { ExportSelect } from "../../components/ExportSelect";
import GraphicTruck from "../../components/TrackingHistorical/GraphicTruck";
import { HeatmapLayer } from 'react-leaflet-heatmap-layer-v3';
import "leaflet-draw/dist/leaflet.draw.css";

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
    // ...existing useState declarations...

  // Declarar los estados de las figuras y mensajes ANTES de cualquier uso
  const [geofence, setGeofence] = useState<[number, number][]>([]);
  const [polyline, setPolyline] = useState<[number, number][]>([]);
  const [circle, setCircle] = useState<{ center: [number, number]; radius: number } | null>(null);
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
    try {
      await axios.post(`/api/geofence`, payload);
      setSaveMessage(`${tipo.charAt(0).toUpperCase() + tipo.slice(1)} guardado exitosamente.`);
    } catch (error) {
      setSaveMessage(`Error al guardar el ${tipo}.`);
      console.error("Error al guardar.", error);
    } finally {
      setSaving(false);
    }
  };

  // Determinar figura activa
  const figuraActiva = geofence.length > 0 ? 'geocerca' : circle ? 'círculo' : polyline.length > 0 ? 'polilínea' : null;

  // Formulario flotante para mostrar datos de la figura creada y guardar
  const FormularioFlotante = (
    <div style={{ position: 'fixed', top: 24, right: 24, zIndex: 50, minWidth: 280 }} className="bg-black/85 rounded-xl shadow-lg p-4">
      <div className="mb-2 text-white text-sm font-semibold">Datos de la figura creada:</div>
      {figuraActiva === 'geocerca' && (
        <div className="mb-2 text-xs text-white">
          <div><b>Tipo:</b> Geocerca (Polígono)</div>
          <div><b>Puntos:</b></div>
          <ul className="list-disc pl-4">
            {geofence.map(([lat, lng], i) => (
              <li key={i}>{lat.toFixed(6)}, {lng.toFixed(6)}</li>
            ))}
          </ul>
        </div>
      )}
      {figuraActiva === 'círculo' && circle && (
        <div className="mb-2 text-xs text-white">
          <div><b>Tipo:</b> Círculo</div>
          <div><b>Centro:</b> {circle.center[0].toFixed(6)}, {circle.center[1].toFixed(6)}</div>
          <div><b>Radio:</b> {circle.radius.toFixed(2)} metros</div>
        </div>
      )}
      {figuraActiva === 'polilínea' && (
        <div className="mb-2 text-xs text-white">
          <div><b>Tipo:</b> Polilínea</div>
          <div><b>Puntos:</b></div>
          <ul className="list-disc pl-4">
            {polyline.map(([lat, lng], i) => (
              <li key={i}>{lat.toFixed(6)}, {lng.toFixed(6)}</li>
            ))}
          </ul>
        </div>
      )}
      {!figuraActiva && (
        <div className="mb-2 text-xs text-yellow-300">No hay figura creada.</div>
      )}
      {figuraActiva && (
        <button
          onClick={handleSaveGeofence}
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
          <span>Guardar Geocerca</span>
        </button>
      )}
      {saveMessage && (
        <div className={`text-xs mt-2 ${saveMessage.includes("exitosamente") ? "text-green-400" : "text-red-400"}`}>
          {saveMessage}
        </div>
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
  console.log("Datos obtenidos:", data);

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

  const _onDeleted = () => {
    setGeofence([]);
    setPolyline([]);
    setCircle(null);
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
          {/* <ImageOverlay
            url={mapConfig.imageUrl}
            bounds={imageBounds}
            opacity={1}
          /> */}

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
            <EditControl
              position="bottomright"
              draw={{
                rectangle: false,
                circle: {
                  shapeOptions: {
                    color: "purple",
                    fillColor: "violet",
                    fillOpacity: 0.3,
                  },
                },
                circlemarker: false,
                marker: false,
                polyline: {
                  shapeOptions: {
                    color: "red",
                  },
                },
                polygon: {
                  shapeOptions: {
                    color: "blue", // geocerca
                    fillColor: "cyan",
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
                    <ExportSelect
                      data={data}
                      fileName="historial"
                      disabled={!pointCount || isFetching}
                      className="w-full mt-1 justify-center !bg-warning-500 !text-white"
                    />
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

                  {/* <div className="mt-2  bg-zinc-800/50 rounded-lg w-full">
                    <label className="text-zinc-300 text-left text-xs font-medium">
                      Mostrar puntos por estado de carga:
                    </label>
                    <select
                      className="w-full bg-black px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={true}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                        setShowTruckType(e.target.value)
                      }
                    >
                      <option value="all">Todos</option>
                      <option value="full">Lleno</option>
                      <option value="empty">Vacío</option>
                    </select>
                  </div> */}

                  {/* <div className="flex flex-col bg-zinc-800/50 rounded-lg w-full py-2">
                    <div className="flex items-center justify-between">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        {showRoutes ? "Rutas visibles en el mapa" : "Rutas ocultas"}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowRoutes(!showRoutes)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                          showRoutes
                            ? 'bg-blue-500' 
                            : 'bg-zinc-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                            showRoutes ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col bg-zinc-800/50 rounded-lg w-full py-2">
                    <div className="flex items-center justify-between">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        {showAnalytics ? "Estadísticas visibles" : "Estadísticas ocultas"}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAnalytics(!showAnalytics)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                          showAnalytics
                            ? 'bg-blue-500' 
                            : 'bg-zinc-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                            showAnalytics ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col bg-zinc-800/50 rounded-lg w-full py-2">
                    <div className="flex items-center justify-between">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        {showHeatmap ? "Mapa de calor visible" : "Mapa de calor oculto"}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowHeatmap(!showHeatmap)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                          showHeatmap
                            ? 'bg-blue-500' 
                            : 'bg-zinc-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${
                            showHeatmap ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div> */}

                  {/* <div className="grid grid-cols-3 gap-2">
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
                  </div> */}

                  {/* <div className="mt-3">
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
                  </div> */}

                  {/* <p className="text-green-600">
                    <strong className="text-green-600">{pointCount}</strong>{" "}
                    Puntos válidos
                  </p> */}
                </div>
              </Form>
            )}
          </Formik>
        </div>
        {MapaCamiones}
        {/* <GeofenceStats
          truckData={data}
          geofence={geofence}
          compareField={filters.compareField}
          selectedUnit={filters.unit}
          startDate={filters.startDate}
          endDate={filters.endDate}
        /> */}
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
