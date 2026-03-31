/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import axios from "axios";
import { format, subDays } from "date-fns";
import clsx from "clsx";
import { useFetchData, useCreateData } from "@/hooks/useGlobalQueryV2";
import { useGlobalData } from "@/hooks/useGlobalConfig";
import { deleteDataRequest, getDataRequest } from "@/api/api";
import { LatLng } from "leaflet";
import { GeofenceStats } from "../../components/TrackingHistorical/GeofenceStats";
import GraphicTruck from "../../components/TrackingHistorical/GraphicTruck";
import { GeofenceListPanel } from "./components/Geofence/GeofenceListPanel";
import { GeofenceFormPanel } from "./components/Geofence/GeofenceFormPanel";
import { SearchPanel, HistorialMap } from "./components/Historial";
import { Loader2 } from "lucide-react";
import { generateGeofenceName, geofenceColors } from "./utils/mapHelpers";
import type { FilterProps, ITruckTrackingData, ITruckDescription } from "../../types/tracking";
import type { PendingGeofence, GeofenceItem } from './utils/types';
import "leaflet-draw/dist/leaflet.draw.css";

interface PaginationMetadata {
  total: number;
  limit: number;
  page: number;
  totalPages: number;
  currentPage: number;
}

interface PaginatedResponse<T> {
  data: T[];
  pagination?: PaginationMetadata;
}

const TruckTracking = () => {
  const createGeofence = useCreateData("geofence");
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

  const [filters, setFilters] = useState<FilterProps>({
    startDate: format(subDays(new Date(), 1).setHours(0, 0, 0, 0), "yyyy-MM-dd'T'HH:mm"),
    endDate: format(new Date().setHours(0, 0, 0, 0), "yyyy-MM-dd'T'HH:mm"),
    unit: "all",
    compareField: "caudalFlow",
    min: 60,
    max: 100,
  });

  const [truckList, setTruckList] = useState<string[]>([]);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [geofences, setGeofences] = useState<GeofenceItem[]>([]);
  const [pendingGeofences, setPendingGeofences] = useState<PendingGeofence[]>([]);
  const [saving, setSaving] = useState(false);
  const [selectedGeofenceId, setSelectedGeofenceId] = useState<string>("");
  const [tempCompareValues, setTempCompareValues] = useState({
    min: 25,
    medium: 60,
    max: 80,
  });
  const [appliedCompareValues, setAppliedCompareValues] = useState({
    min: 25,
    medium: 60,
    max: 80,
  });

  const [visualizationState, setVisualizationState] = useState({
    loadStatus: "all",
    filterMin: 0,
    filterMax: 1000,
  });

  // const {
  //   data = [],
  //   refetch,
  //   isFetching,
  // } = useFetchData<ITruckTrackingData[]>(
  //   "truck-historical-bd",
  //   "tracing",
  //   `startDate=${new Date(filters.startDate).getTime()}&endDate=${new Date(filters.endDate).getTime()}${filters.compareField === "speed"
  //     ? `&minSpeed=${filters.min}&maxSpeed=${filters.max}`
  //     : `&minCaudal=${filters.min}&maxCaudal=${filters.max}`
  //   }`
  // );

  const [accumulatedData, setAccumulatedData] = useState<ITruckTrackingData[]>([]);
  const [fetchingProgress, setFetchingProgress] = useState(0);
  const [isPaginatedFetching, setIsPaginatedFetching] = useState(false);
  const cancelFetchRef = useRef(false);

  const {
    data: geofenceData = [],
    refetch: refetchGeofenceData,
  } = useFetchData(
    "geofence",
    "geofence",
    ""
  );

  const fetchPaginatedData = useCallback(async (filterParams: FilterProps) => {
    setIsPaginatedFetching(true);
    setFetchingProgress(0);
    setAccumulatedData([]);
    cancelFetchRef.current = false;

    let allData: ITruckTrackingData[] = [];
    const pageSize = 2000; // Aumentamos el tamaño de página para mayor eficiencia en el mapa

    try {
      let currentPage = 1;
      let totalPages = 1;

      do {
        if (cancelFetchRef.current) break;

        const formattedStart = format(new Date(filterParams.startDate), "yyyy-MM-dd");
        const formattedEnd = format(new Date(filterParams.endDate), "yyyy-MM-dd");

        let queryParams = `startDate=${formattedStart}&endDate=${formattedEnd}&limit=${pageSize}&page=${currentPage}`;

        if (filterParams.compareField === "speed") {
          queryParams += `&minSpeed=${filterParams.min}&maxSpeed=${filterParams.max}`;
        } else {
          queryParams += `&minCaudal=${filterParams.min}&maxCaudal=${filterParams.max}`;
        }

        if (filterParams.unit !== "all") {
          queryParams += `&unit=${filterParams.unit}`;
        }

        const res = await getDataRequest(`tracing/paginated?${queryParams}`);
        const responseData = res.data as PaginatedResponse<ITruckTrackingData>;

        if (responseData && Array.isArray(responseData.data)) {
          allData = [...allData, ...responseData.data];
          setAccumulatedData([...allData]);
          totalPages = responseData.pagination?.totalPages || 1;
          setFetchingProgress(Math.round((currentPage / totalPages) * 100));
          currentPage++;
        } else {
          break;
        }
      } while (currentPage <= totalPages);

    } catch (error) {
      console.error("Error fetching paginated data:", error);
    } finally {
      setIsPaginatedFetching(false);
    }
  }, []);

  const data = accumulatedData;
  const isFetching = isPaginatedFetching;

  const heatmapData = useMemo(() => {
    if (data.length === 0) return [];

    const filteredData = data
      .filter((truck) => filters.unit === "all" || truck.unit === filters.unit)
      .filter((truck) => truck.x !== 0 && truck.y !== 0);

    return filteredData.map((point) => {
      const fieldValue = point[filters.compareField as keyof ITruckTrackingData] as number;
      const { min, max } = appliedCompareValues;

      // Cálculo de intensidad más fluido (0 a 1)
      const range = max - min;
      const normalizedValue = Math.min(Math.max((fieldValue - min) / (range || 1), 0), 1);

      return [point.y, point.x, normalizedValue] as [number, number, number];
    });
  }, [data, filters.compareField, filters.unit, appliedCompareValues]);

  const _onCreated = useCallback((e: any) => {
    if (e.layerType === "polygon") {
      const latlngs = e.layer.getLatLngs()[0] as LatLng[];
      const coords = latlngs.map((latlng: LatLng): [number, number] => [
        latlng.lat,
        latlng.lng,
      ]);

      const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const pendingGeofence: PendingGeofence = {
        tempId,
        type: 'geocerca',
        coords,
        layer: e.layer,
        name: generateGeofenceName(coords),
        category: 'Área de Trabajo',
        color: geofenceColors[geofences.length % geofenceColors.length],
        radius: 50
      };

      setPendingGeofences(prev => [...prev, pendingGeofence]);
    } else if (e.layerType === "polyline") {
      const latlngs = e.layer.getLatLngs() as LatLng[];
      const coords = latlngs.map((latlng: LatLng): [number, number] => [
        latlng.lat,
        latlng.lng,
      ]);

      const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const pendingGeofence: PendingGeofence = {
        tempId,
        type: 'polilínea',
        coords,
        layer: e.layer,
        name: generateGeofenceName(coords),
        category: 'Ruta de Trabajo',
        color: '#FFDB58',
        radius: 20
      };

      setPendingGeofences(prev => [...prev, pendingGeofence]);
    }
  }, [geofences.length]);

  const _onEdited = useCallback((e: any) => {
    e.layers.eachLayer(() => {
      // Coords are managed in pending geofences state
    });
  }, []);

  const _onDeleted = useCallback(async (e: any) => {
    e.layers.eachLayer(async (layer: any) => {
      const pending = pendingGeofences.find(p => p.layer._leaflet_id === layer._leaflet_id);
      if (pending) {
        setPendingGeofences(prev => prev.filter(p => p.tempId !== pending.tempId));
        return;
      }

      if (layer.geofenceId) {
        try {
          await deleteDataRequest(`geofence/${layer.geofenceId}`);
          setGeofences(prev => prev.filter(g => g.id !== layer.geofenceId));
          refetchGeofenceData();
        } catch (error) {
          console.error("Error eliminando geocerca:", error);
        }
      }
    });
  }, [pendingGeofences, refetchGeofenceData]);

  const handleSaveGeofence = useCallback(async (tempId: string) => {
    const geofenceToSave = pendingGeofences.find(g => g.tempId === tempId);
    if (!geofenceToSave) return;

    const name = geofenceToSave.name.trim();
    const category = geofenceToSave.category.trim();

    if (!name || !category) return;
    if (geofenceToSave.coords.length <= (geofenceToSave.type === 'polilínea' ? 1 : 2)) return;

    const xs = geofenceToSave.coords.map(p => p[1]);
    const ys = geofenceToSave.coords.map(p => p[0]);

    const bounds = {
      min_x: Math.min(...xs),
      min_y: Math.min(...ys),
      max_x: Math.max(...xs),
      max_y: Math.max(...ys),
      cen_x: xs.reduce((a, b) => a + b, 0) / xs.length,
      cen_y: ys.reduce((a, b) => a + b, 0) / ys.length,
    };

    const points = geofenceToSave.coords.map(([y, x]) => ({
      x,
      y,
      r: geofenceToSave.radius
    }));

    const payload = {
      name,
      bounds,
      points,
      type: geofenceToSave.type === 'polilínea' ? "polyline" : "geofence",
      category,
      color: geofenceToSave.color
    };

    setSaving(true);

    try {
      await createGeofence.mutateAsync(payload);

      if (geofenceToSave.layer) {
        geofenceToSave.layer.remove();
      }

      setPendingGeofences(prev => prev.filter(g => g.tempId !== tempId));

      const newGeofence: GeofenceItem = {
        id: `geofence_${Date.now()}`,
        name,
        coords: geofenceToSave.coords,
        createdAt: new Date(),
        color: geofenceToSave.color,
        type: geofenceToSave.type === 'polilínea' ? 'polyline' : 'geofence'
      };
      setGeofences(prev => [...prev, newGeofence]);

      refetchGeofenceData();

    } catch (error) {
      console.error("Error guardando geocerca:", error);
    } finally {
      setSaving(false);
    }
  }, [pendingGeofences, createGeofence, refetchGeofenceData]);

  const handleRemovePendingGeofence = useCallback((tempId: string) => {
    const geofence = pendingGeofences.find(g => g.tempId === tempId);
    if (geofence && geofence.layer) {
      geofence.layer.remove();
    }
    setPendingGeofences(prev => prev.filter(g => g.tempId !== tempId));
  }, [pendingGeofences]);

  const handleUpdateGeofence = useCallback((tempId: string, updates: Partial<PendingGeofence>) => {
    setPendingGeofences(prev => prev.map(g =>
      g.tempId === tempId ? { ...g, ...updates } : g
    ));
  }, []);

  const focusOnGeofence = useCallback((geofence: any) => {
    console.log('Focus on geofence:', geofence);
  }, []);

  const applyRangeChanges = useCallback(() => {
    setAppliedCompareValues({ ...tempCompareValues });
  }, [tempCompareValues]);

  const fetchTruckList = useCallback(async () => {
    try {
      const response = await axios.get<ITruckDescription[]>(
        `${baseUrl}/api/wialon/units`
      );
      setTruckList(response.data.map((truck: ITruckDescription) => truck.nm));
    } catch (error) {
      console.error("Error fetching truck tracking data:", error);
      setTruckList([]);
    }
  }, [baseUrl]);

  useEffect(() => {
    fetchTruckList();
  }, [fetchTruckList]);

  useEffect(() => {
    if (geofenceData.length > 0 && !selectedGeofenceId) {
      setSelectedGeofenceId(geofenceData[0].id);
    }
  }, [geofenceData, selectedGeofenceId]);

  useEffect(() => {
    fetchPaginatedData(filters);
    return () => {
      cancelFetchRef.current = true;
    };
  }, []); // Carga inicial con los filtros por defecto

  useEffect(() => {
    refetchGeofenceData();
  }, [refetchGeofenceData]);

  const globalData = useGlobalData();
  const baseImageUrl = import.meta.env.VITE_URL_API_IMAGE;

  const mapConfig = useMemo(
    () => ({
      centerLat: -15.149966,
      centerLng: -75.068906,
      imageUrl: `${baseImageUrl}/${globalData.imagen}` || "../bayovar-actualizada_v3.png",
      imageScale: 1,
      zoom: 14.5,
    }), [globalData.imagen, baseImageUrl]);

  const pointCount = data.filter(
    (truck) => truck.x !== 0 && truck.y !== 0 && (filters.unit === "all" || truck.unit === filters.unit)
  ).length;

  const handleFormSubmit = (values: any) => {
    setFilters({ ...values, unit: filters.unit });
    fetchPaginatedData({ ...values, unit: filters.unit });
    // refetch();
  };

  return (
    <div className="h-full w-full flex flex-row">
      <div className="h-full flex-1 relative">
        {isFetching && (
          <div className="absolute inset-0 bg-black/60 z-[200] flex flex-col items-center justify-center backdrop-blur-sm transition-all duration-300">
            <div className="flex flex-col items-center gap-6 text-white w-80">
              <div className="relative">
                <Loader2 className="w-16 h-16 text-blue-500 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-blue-400">{fetchingProgress}%</span>
                </div>
              </div>
              <div className="flex flex-col items-center space-y-3 w-full">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-lg font-bold tracking-widest uppercase">Cargando Historial</span>
                  <span className="text-xs text-blue-400 font-medium animate-pulse">Obteniendo miles de puntos del servidor...</span>
                </div>

                <div className="w-full bg-gray-800/50 rounded-full h-1.5 overflow-hidden border border-white/10">
                  <div
                    className="bg-blue-500 h-full rounded-full transition-all duration-500 ease-out shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                    style={{ width: `${fetchingProgress}%` }}
                  ></div>
                </div>

                <span className="text-[10px] text-gray-400 uppercase tracking-widest">
                  {data.length.toLocaleString()} puntos cargados
                </span>

                <button
                  onClick={() => cancelFetchRef.current = true}
                  className="mt-2 text-[10px] text-red-400 hover:text-red-300 transition-colors uppercase font-bold tracking-tighter"
                >
                  Cancelar Carga
                </button>
              </div>
            </div>
          </div>
        )}

        <GeofenceListPanel
          geofenceData={geofenceData}
          selectedGeofenceId={selectedGeofenceId}
          onFocusGeofence={focusOnGeofence}
          onSelectGeofence={setSelectedGeofenceId}
        />

        <GeofenceFormPanel
          pendingGeofences={pendingGeofences}
          saving={saving}
          onRemovePendingGeofence={handleRemovePendingGeofence}
          onSaveGeofence={handleSaveGeofence}
          onUpdateGeofence={handleUpdateGeofence}
        />

        <SearchPanel
          filters={filters}
          isFetching={isFetching}
          pointCount={pointCount}
          tempCompareValues={tempCompareValues}
          appliedCompareValues={appliedCompareValues}
          visualizationState={visualizationState}
          onApplyVisualizationChanges={setVisualizationState}
          data={data}
          truckList={truckList}
          showAnalytics={showAnalytics}
          showHeatmap={showHeatmap}
          onSubmit={handleFormSubmit}
          onApplyRangeChanges={applyRangeChanges}
          onSetTempCompareValues={setTempCompareValues}
          onSetShowAnalytics={setShowAnalytics}
          onSetShowHeatmap={setShowHeatmap}
          geofenceListData={geofenceData}
          showGeofenceFilter={true}
        />

        <HistorialMap
          mapConfig={mapConfig}
          filters={filters}
          appliedCompareValues={appliedCompareValues}
          data={data}
          showHeatmap={showHeatmap}
          heatmapData={heatmapData}
          geofenceData={geofenceData}
          geofences={geofences}
          onCreated={_onCreated}
          onEdited={_onEdited}
          onDeleted={_onDeleted}
        />

        {data.length > 0 && (
          <GeofenceStats
            truckData={data}
            geofences={geofenceData}
            selectedGeofenceId={selectedGeofenceId}
            compareField={filters.compareField}
            selectedUnit={filters.unit}
            startDate={filters.startDate}
            endDate={filters.endDate}
          />
        )}
      </div>
      <div className={clsx(`bg-white flex-1 transition-all duration-1000 ease-linear ${showAnalytics ? 'max-w-full' : 'max-w-0'} `)}>
        <GraphicTruck
          startDate={filters.startDate}
          endDate={filters.endDate}
        />
      </div>
    </div>
  );
};

export default TruckTracking;
