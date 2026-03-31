/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSocketTopicValue } from "../../hooks/useSocket";
import {
  validRoutes as permittedRoutes,
  validRoutes,
} from "../../store/DefaultRoutes";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  LayersControl,
  Polyline,
  CircleMarker,
  ImageOverlay,
  useMap
} from "react-leaflet";
import { useAxios } from "../../context/AxiosContext";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import TrackingStatus from "../../components/Tracking/TrackingStatus";
import TrackingConnection from "../../components/Tracking/TrackingConection";
import TimeAgo from "timeago-react";
import { RefreshCw, Trash2 } from "lucide-react";
import { ContainerExport } from "../../components/Tracking/ContainerExport";
import TruckStatusList from "../../components/TruckTable/TruckStatusList";
import { useGlobalData } from "../../hooks/useGlobalConfig";
// Geometry Types
import {
  CircleGeometryType,
  PolygonGeometryType,
  PolylineGeometryType
} from "../../components/Tracking/GeometryType";
// Types
import type { ITruckStatusORF } from "../../types/truck";

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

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

interface TruckLocationData {
  unit: string,
  speed: number,
  time: string,
  status: string,
  coordinates: {
    x: number,
    y: number,
  },
}

interface TruckPosition {
  position: [number, number];
  timestamp: number;
  speed: number;
  status: string;
}

interface TruckHistory {
  [unit: string]: TruckPosition[];
}

// ⭐ Tipos de geometría basados en el sufijo del nombre
type GeometryType = "circle" | "polyline" | "polygon" | "unknown";

const MapControls = ({ selectedTruckPosition }: { selectedTruckPosition: [number, number] | null }) => {
  const map = useMap();
  const lastPositionRef = useRef<[number, number] | null>(null);

  useEffect(() => {
    // Solo hacer zoom si la posición ha cambiado
    if (selectedTruckPosition &&
      (!lastPositionRef.current ||
        lastPositionRef.current[0] !== selectedTruckPosition[0] ||
        lastPositionRef.current[1] !== selectedTruckPosition[1])) {

      map.setView(selectedTruckPosition, 16, {
        animate: true,
        duration: 1.5,
      });

      // Actualizar la última posición conocida
      lastPositionRef.current = [...selectedTruckPosition] as [number, number];
    }
  }, [selectedTruckPosition, map]);

  return null;
};

const TruckTracking = () => {
  const [selectedTruck, setSelectedTruck] = useState<TruckLocationData | null>(null);
  const { get, isLoading: routesLoading, error: routesError } = useAxios();
  const [truckData, setTruckData] = useState<TruckLocationData[]>([]);
  const [truckHistory, setTruckHistory] = useState<TruckHistory>({});
  const [allRoutes, setAllRoutes] = useState<TruckRoutes[]>([]);
  const message = useSocketTopicValue<ITruckStatusORF[]>("miskimayo/tracing/data");
  console.log("message", message)
  const [showTrails, setShowTrails] = useState(true);
  const [maxHistoryPoints, setMaxHistoryPoints] = useState(50);
  const [showRoutes, setShowRoutes] = useState(true);
  const geocercasPermitidas: string[] = [
    "Stock_1030//polygon",
    "Route_PB1_PC1//polyline",
    "PC2//polyline",
    "PC3//polyline",
    "PB5//polyline",
    "PB7//polyline",
    "PB4//polyline",
    "PB2//polyline",
    "Route_PB6_PB7//polyline",
    "Route_PB3_PC3//polyline",
    "Route_PB2_PB4//polyline",
    "Route_PB4_PB7//polyline",
    "PD2//polyline",
    "PD1//polyline",
    "PB1//polyline",
    "Route_PD1_PD2//polyline",
    "Route_PB5_PD1//polyline",
    "Route_PB1_PB2//polyline",
    "PC1//polyline",
    "PB6//polyline",
    "Route_PB5_PB6//polyline",
    "Route_PB4_PB5//polyline",
    "PB3//polyline",
    "Parqueo_movil//polygon",
    "Unimaq//polygon",
    "Truck_Shop//polygon",
    "Grifo Principal",
    "Grifo Santos"
  ]

  const handleSelectTruck = useCallback(
    (truck: TruckLocationData) => {
      setSelectedTruck(truck);
    },
    []
  );

  const extractTramaFromRouteName = useCallback(
    (routeName: string): string | null => {
      const match = routeName.match(/^Route_([^/]+)/i);
      const trama = match ? match[1] : null;
      return trama;
    },
    []
  );

  const getRouteName = useCallback((routeName: string): string | null => {
    const validRouteName = validRoutes.find(
      (route) =>
        route.name.toLocaleLowerCase() === routeName.toLocaleLowerCase()
    );
    if (validRouteName) {
      return validRouteName.name.split("//polyline")[0];
    } else {
      return "";
    }
  }, []);

  const isRoutePermitted = useCallback(
    (routeName: string): boolean => {
      // console.log(routeName, " - Verificando si está permitido...");
      const trama = extractTramaFromRouteName(routeName);

      const validRouteName = permittedRoutes.some(
        (route) =>
          route.name.toLocaleLowerCase() === routeName.toLocaleLowerCase()
      );
      if (validRouteName) {
        return true;
      }

      if (!trama) return false;
      return permittedRoutes.some((route) =>
        route.tramas.some(
          (tramaPermitida) =>
            tramaPermitida.toLowerCase() === trama.toLowerCase()
        )
      );
    },
    [extractTramaFromRouteName]
  );

  // ⭐ Función para obtener información del tramo permitido
  const getPermittedRouteInfo = useCallback(
    (routeName: string) => {
      const trama = extractTramaFromRouteName(routeName);
      if (!trama) return null;

      return permittedRoutes.find((route) =>
        route.tramas.some(
          (tramaPermitida) =>
            tramaPermitida.toLowerCase() === trama.toLowerCase()
        )
      );
    },
    [extractTramaFromRouteName]
  );

  // ⭐ Función para detectar el tipo de geometría basándose en el nombre
  const getGeometryType = useCallback((routeName: string): GeometryType => {
    const lowerName = routeName.toLowerCase();

    if (lowerName.endsWith("//circle")) {
      return "circle";
    } else if (lowerName.endsWith("//polyline")) {
      return "polyline";
    } else if (lowerName.endsWith("//polygon")) {
      return "polygon";
    } else {
      return "unknown"; // Por defecto, o si no tiene sufijo específico
    }
  }, []);

  // ⭐ Función para limpiar el nombre quitando el sufijo
  const getCleanRouteName = useCallback((routeName: string): string => {
    return routeName
      .replace(/\/\/circle$/i, "")
      .replace(/\/\/polyline$/i, "")
      .replace(/\/\/polygon$/i, "");
  }, []);

  // ⭐ Función para cargar rutas/geomallas con filtrado
  const fetchRoutes = useCallback(async () => {
    try {
      const data = await get<TruckRoutes[]>("/api/wialon/geofences");
      const allRoutesData = data || [];
      setAllRoutes(allRoutesData);
    } catch (error) {
      console.error("Error fetching routes:", error);
      setAllRoutes([]);
    }
  }, [get, isRoutePermitted, extractTramaFromRouteName, getPermittedRouteInfo]);

  // ⭐ Cargar rutas al montar el componente
  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  const tramoColorMap: Record<string, string> = {
    "PC1//polyline": "#8B5CF6", // rojo
    "PC2//polyline": "#8B5CF6", // rojo
    "PC3//polyline": "#8B5CF6", // rojo
    "PB1//polyline": "#8B5CF6", // rojo
    "PB2//polyline": "#8B5CF6", // rojo
    "PB3//polyline": "#8B5CF6", // rojo
    "PB4//polyline": "#8B5CF6", // rojo
    "PB5//polyline": "#8B5CF6", // verde
    "PB6//polyline": "#8B5CF6", // rojo
    "PB7//polyline": "#8B5CF6", // verde
    "PD1//polyline": "#8B5CF6", // verde
    "PD2//polyline": "#8B5CF6", // verde
  };
  // ⭐ Función para obtener colores únicos para cada ruta
  const getRouteColor = useCallback((routeId: number, routeName: string) => {
    if (tramoColorMap[routeName]) {
      return tramoColorMap[routeName];
    }
    const colors = ["#F59E0B"];
    return colors[routeId % colors.length];
  }, []);

  // ⭐ Función para obtener color sólido para rellenos
  const getRouteFillColor = useCallback((routeId: number) => {
    const colors = [
      "#3b83f650", // Azul con transparencia
      "#EF444450", // Rojo con transparencia
      "#10B98150", // Verde con transparencia
      "#F59E0B50", // Amarillo con transparencia
      "#8B5CF650", // Púrpura con transparencia
      "#EC489950", // Rosa con transparencia
      "#06B6D450", // Cian con transparencia
      "#84CC1650", // Lima con transparencia
      "#F9731650", // Naranja con transparencia
      "#6365f150", // Índigo con transparencia
    ];
    return colors[routeId % colors.length];
  }, []);

  // Memoizar el parsing del mensaje para evitar re-renders innecesarios
  const parsedTruckData = useMemo(() => {
    if (!message) return [];

    try {
      const parsedData = message;

      // Validar que parsedData sea un array
      if (!Array.isArray(parsedData)) {
        console.warn("Los datos recibidos no son un array:", parsedData);
        return [];
      }

      const formattedData = parsedData
        .map((item: any) => {
          const coordsSource = (typeof item.coordinates?.x === "number" && typeof item.coordinates?.y === "number")
            ? item.coordinates
            : {
              x: Number(item.lastCoordinates?.x),
              y: Number(item.lastCoordinates?.y)
            };

          const getValidTime = (t: any) => {
            return (typeof t === "string" && t.trim() !== "" && t !== "-----") ? t : null;
          };

          return {
            unit: item.unit || "N/A",
            speed: item.speed,
            time: getValidTime(item.time) || getValidTime(item.lastSeen) || new Date().toISOString(),
            status: item.status || "detenido",
            coordinates: {
              x: typeof coordsSource.x === "number" && !isNaN(coordsSource.x) ? coordsSource.x : 0,
              y: typeof coordsSource.y === "number" && !isNaN(coordsSource.y) ? coordsSource.y : 0,
            },
          };
        })
        .filter(
          (truck) => truck.coordinates.x !== 0 && truck.coordinates.y !== 0
        );

      // console.log("Datos formateados:", formattedData);
      return formattedData;
    } catch (error) {
      console.error("Error parsing message:", error);
      return [];
    }
  }, [message]);

  // Actualizar el estado y el historial cuando cambien los datos
  useEffect(() => {
    if (parsedTruckData.length > 0) {
      setTruckData(parsedTruckData);

      // Actualizar historial de movimiento
      setTruckHistory((prevHistory) => {
        const newHistory = { ...prevHistory };

        parsedTruckData.forEach((truck) => {
          // Validar coordenadas válidas
          if (truck.coordinates.x === 0 && truck.coordinates.y === 0) {
            console.warn(
              `Coordenadas inválidas para ${truck.unit}:`,
              truck.coordinates.x,
              truck.coordinates.y
            );
            return;
          }

          if (!newHistory[truck.unit]) {
            newHistory[truck.unit] = [];
          }

          const currentPosition: TruckPosition = {
            position: [truck.coordinates.y, truck.coordinates.x], // Leaflet usa [lat, lng]
            timestamp: new Date(truck.time).getTime(),
            speed: truck.speed,
            status: truck.status,
          };

          // Verificar si la posición es diferente a la última
          const lastPosition =
            newHistory[truck.unit][newHistory[truck.unit].length - 1];
          const isNewPosition =
            !lastPosition ||
            Math.abs(lastPosition.position[0] - currentPosition.position[0]) >
            0.0001 ||
            Math.abs(lastPosition.position[1] - currentPosition.position[1]) >
            0.0001;

          if (isNewPosition) {
            newHistory[truck.unit].push(currentPosition);

            // Limitar el número de puntos en el historial
            if (newHistory[truck.unit].length > 200) {
              newHistory[truck.unit] = newHistory[truck.unit].slice(-200);
            }
          }
        });

        return newHistory;
      });
    }
  }, [parsedTruckData]);

  // Memoizar la función de creación de iconos
  const createCustomIcon = useCallback(
    (status: string, _speed: number, unitName: string) => {
      let color = "#6B7280"; // Gris por defecto

      const normalizedStatus = status.toLowerCase();

      if (normalizedStatus === "operando") {
        color = "#22C55E"; // Verde - En movimiento
      } else if (normalizedStatus === "demora") {
        color = "#F59E0B"; // Amarillo - Detenido
      } else if (normalizedStatus === "detenido") {
        color = "#EF4444"; // Rojo - Fuera de línea
      }

      return L.divIcon({
        html: `
        <div style="
          display: flex;
          flex-direction: column;
          align-items: center;
          font-family: 'Arial', sans-serif;
        ">
          <!-- Icono del camión -->
          <div style="
            background-color: ${color};
            width: 30px;
            height: 30px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            font-weight: bold;
            color: white;
            margin-bottom: 2px;
          ">
            <svg stroke="#000000" fill="#000000" stroke-width="0" viewBox="0 0 512 512" height="20px" width="20px" xmlns="http://www.w3.org/2000/svg"><path d="M102.5 70.4c-.8 0-1.7.1-2.5.22-30.99 5.31-62.08 74.08-72.4 98.98h226.8l11.9-23.9c-12.4-20-35.3-50.36-58.3-49.08-15.1.8-44 33.98-44 33.98s-35.4-60.51-61.5-60.2zm195.1 53.2l-32 64h-79.7l-40.7 95c22 3.3 41.4 14.7 55 31h87.6c4.8-5.8 10.3-10.9 16.4-15.3l28.6-128.7h48.9l16.3-46zM21 187.6v80l13.57 3.5 35.8-83.5zm68.91 0l-37.77 88.1 25.56 6.7 40.6-94.8zm47.99 0L95.28 287l3.7 1c8.42-3.4 17.52-5.6 27.02-6.2l40.3-94.2zm209.3 0l-22.1 99.5c9.6-3.5 20.1-5.5 30.9-5.5 40.3 0 74.6 27.1 85.4 64H491v-80.5l-46.5-15.5-15.5-62h-34.7zm17.8 14h46l12.5 50h-71l10.8-43.2zm-233 98c-39.32 0-71 31.7-71 71s31.68 71 71 71c39.3 0 71-31.7 71-71s-31.7-71-71-71zm224 0c-39.3 0-71 31.7-71 71s31.7 71 71 71 71-31.7 71-71-31.7-71-71-71zm-320.62 32l-12.4 62h23.05c-1.97-7.3-3.03-15.1-3.03-23 0-14 3.25-27.2 9.04-39zm176.62 0c5.7 11.8 9 25 9 39 0 7.9-1.1 15.7-3 23h52c-1.9-7.3-3-15.1-3-23 0-14 3.3-27.2 9-39zm-80 7a32 32 0 0 1 32 32 32 32 0 0 1-32 32 32 32 0 0 1-32-32 32 32 0 0 1 32-32zm224 0a32 32 0 0 1 32 32 32 32 0 0 1-32 32 32 32 0 0 1-32-32 32 32 0 0 1 32-32zm88.7 25c.2 2.3.3 4.6.3 7 0 10.7-1.9 20.9-5.4 30.5l51.4-20.6v-16.9z">
              </path>
            </svg>
          </div>
          <!-- Etiqueta con el nombre -->
          <div style="
            background-color: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 9px;
            font-weight: bold;
            white-space: nowrap;
            box-shadow: 0 1px 3px rgba(0,0,0,0.3);
            text-align: center;
            min-width: 40px;
            max-width: 80px;
          ">
            ${unitName}
          </div>
        </div>
      `,
        className: "custom-truck-icon-with-label",
        iconSize: [60, 45],
        iconAnchor: [30, 22],
        popupAnchor: [0, -22],
      });
    },
    []
  );

  // Memoizar la función de formateo de fecha
  const formatDateTime = useCallback((dateTimeString: string) => {
    try {
      const date = new Date(dateTimeString);
      if (isNaN(date.getTime())) {
        return "Fecha inválida";
      }
      return date.toLocaleString("es-ES", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return dateTimeString;
    }
  }, []);

  // Función para obtener color de la traza según el estado
  const getTrailColor = useCallback((status: string) => {
    const normalizedStatus = status.toLowerCase();

    if (normalizedStatus.includes("operando")) {
      return "#22c55e"; // Verde
    } else if (
      normalizedStatus.includes("descargando") ||
      normalizedStatus.includes("cargando")
    ) {
      return "#F59E0B"; // Amarillo
    } else if (normalizedStatus.includes("detenido")) {
      return "#EF4444"; // Rojo
    } else {
      return "#6B7280"; // Gris
    }
  }, []);

  const globalData = useGlobalData();
  const baseImageUrl = import.meta.env.VITE_URL_API_IMAGE;

  // Memoizar la configuración del mapa
  const mapConfig = useMemo(
    () => ({
      centerLat: -6.045,
      centerLng: -80.860738,
      // imageUrl: `${baseImageUrl}/${globalData.imagen}` || "../bayovar-actualizada_v4.jpg",
      imageUrl: "../bayovar-actualizada_v5.jpeg",
      imageScale: 1,
      zoom: 14.5,
    }),
    [globalData.imagen, baseImageUrl]
  );

  // ⭐ Memoizar los componentes de rutas/geomallas FILTRADAS con info adicional
  const routeComponents = useMemo(() => {
    if (allRoutes.length === 0) return [];
    const components: React.JSX.Element[] = [];
    const routeStats = { circles: 0, polylines: 0, polygons: 0, unknown: 0 };
    const filteredRoutes = allRoutes.filter((rt) => geocercasPermitidas.some(gr => rt.n.toLowerCase() === gr.toLowerCase()));

    filteredRoutes.forEach((route) => {
      const geometryType = getGeometryType(route.n);
      const cleanName = getCleanRouteName(route.n);
      const routeColor = getRouteColor(route.id, route.n);
      // const fillColor = getRouteFillColor(route.id);
      const trama = getRouteName(route.n);
      const routeInfo = getPermittedRouteInfo(route.n);

      // Convertir los puntos de la ruta a formato [lat, lng] para Leaflet
      const routePoints: [number, number][] = route.p.map((point) => [
        point.y,
        point.x,
      ]);

      // Estadísticas
      if (geometryType === "circle") {
        routeStats.circles++;
      } else if (geometryType === "polyline") {
        routeStats.polylines++;
      } else if (geometryType === "polygon") {
        routeStats.polygons++;
      } else {
        routeStats.unknown++;
      }

      switch (geometryType) {
        case "circle":
          if (routePoints.length > 0) {
            const centerPoint = routePoints[0];
            const avgRadius =
              route.p.reduce((sum, point) => sum + (point.r || 50), 0) /
              route.p.length;

            components.push(
              <CircleGeometryType
                key={`route-circle-${route.id}`}
                centerPoint={centerPoint}
                avgRadius={avgRadius}
                routeName={trama || cleanName}
                route={route}
              />
            )
          }
          break;

        case "polygon":
          if (routePoints.length >= 3) {
            components.push(
              <PolygonGeometryType
                key={`route-polygon-geomtype-${route.id}`}
                routePoints={routePoints}
                routeColor={routeColor}
                routeName={trama || cleanName}
                route={route}
                centerPoint={[0, 0]}
              />
            )
          }
          break;

        case "polyline":
          if (routePoints.length >= 2) {
            const avgRadius =
              route.p.reduce((sum, point) => sum + (point.r || 1), 0) /
              route.p.length;
            const strokeWidth = Math.max(3, Math.min(10, avgRadius / 8));

            components.push(
              <PolylineGeometryType
                key={`route-polyline-geomtype-${route.id}`}
                routePoints={routePoints}
                routeName={trama || ""}
                routeInfo={routeInfo?.name || cleanName}
                routeColor={routeColor}
                strokeWidth={strokeWidth}
                centerPoint={[0, 0]}
                route={route}
              />
            )
          }
          break;
        default:
          if (routePoints.length > 0) {
            const centerPoint = routePoints[0];
            const avgRadius =
              route.p.reduce((sum, point) => sum + (point.r || 50), 0) /
              route.p.length;

            components.push(
              <CircleGeometryType
                key={`route-circle-${route.id}`}
                centerPoint={centerPoint}
                avgRadius={avgRadius}
                routeName={trama || cleanName}
                route={route}
              />
            )
          } else {
            <></>
          }
          break;
      }
    });

    return components;
  }, [
    allRoutes,
    getGeometryType,
    getCleanRouteName,
    getRouteColor,
    getRouteFillColor,
    extractTramaFromRouteName,
    getPermittedRouteInfo,
  ]);

  // Memoizar los marcadores para evitar re-renders
  const markers = useMemo(() => {
    return truckData
      .filter((truck) => truck.coordinates.x !== 0 && truck.coordinates.y !== 0) // Filtrar coordenadas inválidas
      .map((truck, index) => (
        <Marker
          key={`${truck.unit}-${truck.time}-${index}`}
          position={[truck.coordinates.y, truck.coordinates.x]}
          icon={createCustomIcon(truck.status, truck.speed, truck.unit)}
          eventHandlers={{
            click: () => {
              setSelectedTruck(truck);
            },
          }}
        >
          <Popup>
            <div className="text-sm max-w-xs space-y-1">
              <div className="flex items-center gap-2 justify-start">
                <span className="font-black text-xl text-blue-600 px-3 py-1.5 bg-zinc-100 rounded-md">
                  {truck.unit}
                </span>
                <div className="flex flex-col items-start gap-1">
                  <span
                    className={`px-2 py-[2px] rounded-full text-[9px] leading-3 font-semibold ${truck.status.toLowerCase().includes("operando")
                      ? "bg-green-100 text-green-800"
                      : truck.status.toLowerCase().includes("descargando") ||
                        truck.status.toLowerCase().includes("cargando") ||
                        truck.status.toLowerCase().includes("demora")
                        ? "bg-orange-300 text-orange-800"
                        : "bg-red-100 text-red-800"
                      }`}
                  >
                    {truck.status}
                  </span>
                  <span className="text-blue-600 font-bold ml-1 leading-3">
                    {truck.speed} km/h
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between py-2 divide-x divide-zinc-200">
                <span className="text-center w-full">
                  <small>Longitud</small> <br />
                  <strong className="font-mono text-xs">
                    {truck.coordinates.x.toFixed(6)}
                  </strong>
                </span>
                <span className="text-center w-full">
                  <small>Latitud</small> <br />
                  <strong className="font-mono text-xs">
                    {truck.coordinates.y.toFixed(6)},{" "}
                  </strong>
                </span>
              </div>
              <div className="border-t border-zinc-200 pt-2 flex flex-col">
                <span className="text-[10px] leading-3 font-semibold">
                  Actualizado{" "}
                  {truck.time && !isNaN(new Date(truck.time).getTime()) ? (
                    <TimeAgo datetime={truck.time} locale="custom-es" />
                  ) : (
                    "----"
                  )}
                </span>
                <span className="text-[10px] leading-3 text-gray-500">
                  {truckHistory[truck.unit]?.length || 0} puntos de Historial
                </span>
              </div>
            </div>
          </Popup>
        </Marker>
      ));
  }, [truckData, createCustomIcon, formatDateTime, truckHistory, selectedTruck]);

  // Memoizar las trazas de movimiento
  const trailComponents = useMemo(() => {
    return Object.entries(truckHistory)
      .map(([unit, positions]) => {
        if (positions.length < 2) return null;

        const trailPath = positions.map((pos) => pos.position);
        const latestStatus =
          positions[positions.length - 1]?.status || "detenido";
        const trailColor = getTrailColor(latestStatus);

        return (
          <div key={`trail-${unit}`}>
            {/* Línea de trayectoria */}
            <Polyline
              positions={trailPath}
              color={trailColor}
              weight={4}
              opacity={0.8}
              smoothFactor={1}
              dashArray="5, 10"
            />

            {/* Puntos de historial */}
            {positions.slice(0, -1).map((pos, index) => (
              <CircleMarker
                key={`${unit}-history-${index}`}
                center={pos.position}
                radius={3}
                color={getTrailColor(pos.status)}
                fillColor={getTrailColor(pos.status)}
                fillOpacity={0.7}
                weight={2}
              >
                <Popup>
                  <div className="text-xs">
                    <p>
                      <strong>{unit}</strong>
                    </p>
                    <p>Velocidad: {pos.speed} km/h</p>
                    <p>
                      Hora:{" "}
                      {new Date(pos.timestamp).toLocaleTimeString("es-ES")}
                    </p>
                    <p>Estado: {pos.status}</p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </div>
        );
      })
      .filter(Boolean);
  }, [truckHistory, getTrailColor]);

  // Memoizar el componente del mapa
  const MapaCamiones = useMemo(() => {
    const { centerLat, centerLng, zoom } = mapConfig;

    const imageCenterLat = -6.03823;
    const imageCenterLng = -80.859;

    // Ajusta el área de la imagen para que se vea más pequeña y centrada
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
        >
          <ImageOverlay
            url={mapConfig.imageUrl}
            bounds={imageBounds}
            opacity={1}
          />
      
          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name="Vista Satelital">
              <TileLayer
                attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            </LayersControl.BaseLayer>

            <LayersControl.Overlay checked name="Rutas Permitidas (Filtradas)">
              {routeComponents}
            </LayersControl.Overlay>
          </LayersControl>

          {trailComponents}

          {markers}
          <MapControls selectedTruckPosition={selectedTruck ? [selectedTruck.coordinates.y, selectedTruck.coordinates.x] : null} />
        </MapContainer>
      </div>
    );
  }, [mapConfig, markers, trailComponents, routeComponents, selectedTruck]);

  // ⭐ Memoizar las estadísticas de conexión actualizadas con filtrado de rutas
  const connectionStats = useMemo(() => {
    const validTrucks = truckData.filter(
      (truck) => truck.coordinates.x !== 0 && truck.coordinates.y !== 0
    );

    // Contar tipos de rutas FILTRADAS
    const routeTypeCount = allRoutes.reduce((acc, route) => {
      const type = getGeometryType(route.n);
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      isConnected: validTrucks.length > 0,
      truckCount: validTrucks.length,
      totalTrucks: truckData.length,
      routeCount: allRoutes.length,
      totalRouteCount: allRoutes.length,
      routeTypes: routeTypeCount,
      lastUpdate: truckData.length > 0 ? "Ahora" : "N/A",
      totalHistoryPoints: Object.values(truckHistory).reduce(
        (sum, positions) => sum + positions.length,
        0
      ),
    };
  }, [truckData, truckHistory, allRoutes, allRoutes, getGeometryType]);

  // Función para limpiar historial
  const clearHistory = useCallback(() => {
    setTruckHistory({});
  }, []);


  return (
    <div className="h-full w-full bg-gray-50 relative">
      <div className="absolute top-3 left-3 bg-black/70 rounded-xl shadow-lg p-2 z-10 w-[200px]">
        <div className="bg-black/90 py-1 rounded-md text-zinc-400 mb-1.5 px-1.5">
          <h2 className="text-[9px] font-bold leading-none">
            Información del tráfico
          </h2>
        </div>
        <div className="text-xs text-left pl-2">
          <p className="text-green-600">
            <strong className="text-green-600">
              {connectionStats.truckCount}
            </strong>{" "}
            Camiones con ubicación
          </p>
          <p className="text-yellow-600">
            <strong className="text-yellow-600">
              {connectionStats.totalTrucks}
            </strong>{" "}
            Camiones en el área
          </p>
          <p className="text-sky-500">
            <strong className="text-sky-500">
              {connectionStats.routeCount}
            </strong>{" "}
            Rutas cargadas
          </p>
          <p className="text-rose-400">
            <strong className="text-rose-400">
              {connectionStats.totalHistoryPoints}
            </strong>{" "}
            Puntos de historial
          </p>
        </div>

        {/* Controles actualizados */}
        <div className="grid grid-cols-3 gap-2 py-3 mt-3 border-y border-zinc-500/50">
          <div className="flex flex-col text-left space-y-0.5 ">
            <span className="text-[9px] text-zinc-300 font-semibold">
              Mostrar trazas
            </span>
            <button
              onClick={() => setShowTrails(!showTrails)}
              className={`px-3 py-1 h-6 rounded-md text-xs font-medium cursor-pointer transition-colors ${showTrails
                ? "bg-[#04C286] text-white"
                : "bg-zinc-500/50 text-zinc-400 hover:bg-zinc-400/50"
                }`}
            >
              {showTrails ? "ON" : "OFF"}
            </button>
          </div>

          {/* ⭐ Nuevo control para mostrar/ocultar rutas */}
          <div className="flex flex-col text-left space-y-0.5">
            <span className="text-[9px] text-zinc-300 font-semibold">
              Mostrar rutas
            </span>
            <button
              onClick={() => setShowRoutes(!showRoutes)}
              className={`px-3 py-1 h-6 rounded-md text-xs font-medium cursor-pointer transition-colors ${showRoutes
                ? "bg-[#04C286] text-white"
                : "bg-zinc-500/50 text-zinc-400 hover:bg-zinc-400/50"
                }`}
            >
              {showRoutes ? "ON" : "OFF"}
            </button>
          </div>

          <div className="flex flex-col text-left space-y-0.5">
            <span className="text-[9px] text-zinc-300 font-semibold">
              Puntos máx
            </span>
            <select
              value={maxHistoryPoints}
              onChange={(e) => setMaxHistoryPoints(Number(e.target.value))}
              className="px-1 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-500 text-zinc-100"
            >
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
          </div>
        </div>
        <div className="space-y-1 mt-3">
          <button
            onClick={fetchRoutes}
            disabled={routesLoading}
            className="flex items-center justify-center gap-2 w-full px-2 py-1 text-xs bg-[#3B82F6] text-white rounded-md hover:bg-[#3B82F6]/80 transition-colors font-medium disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className="size-3" />
            {routesLoading ? "Cargando..." : "Recargar rutas"}
          </button>
          <button
            onClick={clearHistory}
            className="flex items-center justify-center gap-2 w-full px-2 py-1 text-xs bg-[#FF7B87] text-white rounded-md hover:bg-[#FF7B87]/80 transition-colors font-medium cursor-pointer"
          >
            <Trash2 className="size-3" /> Limpiar historial
          </button>
        </div>
        <ContainerExport />
      </div>

      {/* Leyenda actualizada */}
      <div className="space-y-1 text-xs absolute bottom-2 left-2 bg-black/70 rounded-xl py-2.5 px-3 z-10">
        <p className="font-normal text-zinc-300 text-left text-[10px]">
          Leyenda de camiones
        </p>
        <div className="flex justify-between text-white text-[11px] leading-[.9rem] gap-2">
          <div className="flex items-center">
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1"></div>
            <span className="text-green-500">Operando</span>
          </div>
          <div className="flex items-center">
            <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full mr-1"></div>
            <span className="text-yellow-500">Demora</span>
          </div>
          <div className="flex items-center">
            <div className="w-1.5 h-1.5 bg-red-500 rounded-full mr-1"></div>
            <span className="text-red-500">Detenido</span>
          </div>
          <div className="flex items-center">
            <div className="w-1.5 h-1.5 bg-zinc-400 rounded-full mr-1"></div>
            <span className="text-zinc-400">Ofline</span>
          </div>
        </div>
      </div>

      {/* ⭐ Panel de estado de conexión actualizado con información de filtrado */}
      <TrackingStatus
        truckData={message}
        connectionStats={connectionStats}
        routesError={routesError}
      />

      <TruckStatusList
        onTruckSelect={handleSelectTruck}
        data={message}
      />

      {/* Mapa principal memoizado */}
      {MapaCamiones}

      {/* ⭐ Mensaje actualizado cuando no hay datos */}
      {!connectionStats.isConnected && (
        <TrackingConnection connectionStats={connectionStats} />
      )}
    </div>
  );
};

// ⭐ Estilos CSS para los tooltips de rutas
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

export default TruckTracking;