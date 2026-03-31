/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import axios from "axios";
import { format, subDays } from "date-fns";
import { getDataRequest } from "../../api/api";
import { Loader2 } from "lucide-react";
import { useGlobalData } from "../../hooks/useGlobalConfig";
import { HeatmapFilter } from "./components/Heatmap/HeatmapFilter";
import { HeatmapMap } from "./components/Heatmap/HeatmapMap";
import { HeatmapAnalyticsStats } from "./components/Heatmap/HeatmapAnalyticsStats";

import { calculateZones, type ZoneCluster } from "./utils/analytics";
import type { ITruckTrackingData, ITruckDescription } from "../../types/tracking";

interface PaginatedResponse<T> {
  data: T[];
  pagination?: any;
}

const Heatmap = () => {
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

  const [filters, setFilters] = useState({
    startDate: format(subDays(new Date(), 1), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
    unit: "all",
  });

  const [visualField, setVisualField] = useState("speed"); // "speed" or "caudalFlow"
  const [loadStatus, setLoadStatus] = useState<'all' | 'full' | 'empty'>('all');

  const [truckList, setTruckList] = useState<string[]>([]);
  const [accumulatedData, setAccumulatedData] = useState<ITruckTrackingData[]>([]);
  const [fetchingProgress, setFetchingProgress] = useState(0);
  const [isFetching, setIsFetching] = useState(false);
  const cancelFetchRef = useRef(false);

  // New State for Focused Zone
  const [focusedZone, setFocusedZone] = useState<ZoneCluster | null>(null);
  const [bottleneckThreshold, setBottleneckThreshold] = useState<number>(5);
  const [minBottleneckSpeed, setMinBottleneckSpeed] = useState<number>(0); // NEW
  const [bottleneckRadius, setBottleneckRadius] = useState<number>(200);

  const [minFlow, setMinFlow] = useState<number>(0);
  const [maxFlow, setMaxFlow] = useState<number>(80);

  const fetchPaginatedData = useCallback(async (filterParams: any) => {
    setIsFetching(true);
    setFetchingProgress(0);
    setAccumulatedData([]);
    cancelFetchRef.current = false;

    let allData: ITruckTrackingData[] = [];
    const pageSize = 5000; // Larger page size for efficiency

    try {
      let currentPage = 1;
      let totalPages = 1;

      do {
        if (cancelFetchRef.current) break;

        const formattedStart = filterParams.startDate;
        const formattedEnd = filterParams.endDate;

        let queryParams = `startDate=${formattedStart}&endDate=${formattedEnd}&limit=${pageSize}&page=${currentPage}`;

        if (filterParams.unit !== "all") {
          queryParams += `&unit=${filterParams.unit}`;
        }

        // Removed minSpeed and maxSpeed as requested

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
      console.error("Error fetching data:", error);
    } finally {
      setIsFetching(false);
    }
  }, []);

  const filteredAccumulatedData = useMemo(() => {
    if (loadStatus === 'all') return accumulatedData;
    return accumulatedData.filter(d => d.loadStatus === loadStatus);
  }, [accumulatedData, loadStatus]);

  const heatmapData = useMemo(() => {
    // Basic structure check
    if (filteredAccumulatedData.length === 0) {
      if (visualField === 'caudalFlow') return { points: [], min: minFlow, max: maxFlow };
      return { points: [], min: 0, max: 100 };
    }

    const filteredData = filteredAccumulatedData
      .filter((truck) => truck.x !== 0 && truck.y !== 0);

    // If no filtered data for points, return empty but with correct range if in caudal mode
    if (filteredData.length === 0) {
      if (visualField === 'caudalFlow') return { points: [], min: minFlow, max: maxFlow };
      return { points: [], min: 0, max: 100 };
    }

    // Calculate min/max for the current dataset and field
    const values = filteredData.map(d => Number(d[visualField as keyof ITruckTrackingData] || 0));

    let min = Math.min(...values);
    let max = Math.max(...values);

    // Safety check: Avoid infinity or NaN
    if (!isFinite(min)) min = 0;
    if (!isFinite(max)) max = 100;

    // Override if in caudalFlow mode
    if (visualField === 'caudalFlow') {
      min = minFlow;
      max = maxFlow;
    }

    if (min === max) {
      // Create artificial range to avoid division by zero issues in visualization or flat color
      max = min + 100;
    }

    const points = filteredData.map((point) => {
      const value = Number(point[visualField as keyof ITruckTrackingData] || 0);
      return {
        lat: point.y,
        lng: point.x,
        value
      };
    });

    return { points, min, max };
  }, [filteredAccumulatedData, visualField, minFlow, maxFlow]);

  const fetchTruckList = useCallback(async () => {
    try {
      const response = await axios.get<ITruckDescription[]>(
        `${baseUrl}/api/wialon/units`
      );
      setTruckList(response.data.map((truck: ITruckDescription) => truck.nm));
    } catch (error) {
      console.error("Error fetching truck list:", error);
      setTruckList([]);
    }
  }, [baseUrl]);

  useEffect(() => {
    fetchTruckList();
    fetchPaginatedData(filters);
    return () => {
      cancelFetchRef.current = true;
    };
  }, []);

  const handleFormSubmit = (values: any) => {
    setFilters(values);
    fetchPaginatedData(values);
  };

  const globalData = useGlobalData();
  const baseImageUrl = import.meta.env.VITE_URL_API_IMAGE;

  const mapConfig = useMemo(
    () => ({
      centerLat: -6.045,
      centerLng: -80.860738,
      imageUrl: "../bayovar-actualizada_v5.jpeg",
      imageScale: 1,
      zoom: 14.5,
    }), [globalData.imagen, baseImageUrl]);

  const [showBottlenecks, setShowBottlenecks] = useState(false);

  const analysisZones = useMemo(() => {
    // If bottlenecks are off, return empty
    if (!showBottlenecks) return [];
    if (filteredAccumulatedData.length === 0) return [];

    const validData = filteredAccumulatedData.filter(d => d.x !== 0 && d.y !== 0);
    let allZones: ZoneCluster[] = [];

    // Calculate Bottlenecks if enabled
    if (showBottlenecks) {
      const bottleneckZones = calculateZones(
        validData,
        'bottleneck',
        bottleneckThreshold,
        bottleneckRadius,
        5, // consumptionThreshold default/ignored
        minBottleneckSpeed,
        2000 // maxLineLength default/ignored
      );
      allZones = [...allZones, ...bottleneckZones];
    }

    return allZones;
  }, [filteredAccumulatedData, showBottlenecks, bottleneckThreshold, bottleneckRadius, minBottleneckSpeed]);

  const pointCount = filteredAccumulatedData.length;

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
                  <span className="text-lg font-bold tracking-widest uppercase">Cargando Heatmap</span>
                  <span className="text-xs text-blue-400 font-medium animate-pulse">Obteniendo datos...</span>
                </div>

                <div className="w-full bg-gray-800/50 rounded-full h-1.5 overflow-hidden border border-white/10">
                  <div
                    className="bg-blue-500 h-full rounded-full transition-all duration-500 ease-out shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                    style={{ width: `${fetchingProgress}%` }}
                  ></div>
                </div>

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

        <HeatmapFilter
          filters={filters}
          isFetching={isFetching}
          pointCount={pointCount}
          truckList={truckList}
          onSubmit={handleFormSubmit}
          visualField={visualField}
          setVisualField={setVisualField}
          showBottlenecks={showBottlenecks}
          setShowBottlenecks={setShowBottlenecks}
          loadStatus={loadStatus}
          setLoadStatus={setLoadStatus}
          min={heatmapData.min}
          max={heatmapData.max}
          bottleneckThreshold={bottleneckThreshold}
          setBottleneckThreshold={setBottleneckThreshold}
          minBottleneckSpeed={minBottleneckSpeed}
          setMinBottleneckSpeed={setMinBottleneckSpeed}
          bottleneckRadius={bottleneckRadius}
          setBottleneckRadius={setBottleneckRadius}
          minFlow={minFlow}
          setMinFlow={setMinFlow}
          maxFlow={maxFlow}
          setMaxFlow={setMaxFlow}
        />

        <HeatmapMap
          mapConfig={mapConfig}
          data={heatmapData}
          compareField={visualField}
          analysisZones={analysisZones}
          showAnalytics={showBottlenecks}
          focusedZone={focusedZone}
        />

        <HeatmapAnalyticsStats
          zones={analysisZones}
          visualField={visualField}
          onZoneClick={setFocusedZone}
        />
      </div>
    </div>
  );
};

export default Heatmap;
