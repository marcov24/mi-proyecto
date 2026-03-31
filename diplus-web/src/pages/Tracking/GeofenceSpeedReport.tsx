import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import type { SortingState } from "@tanstack/react-table";
import { format, subDays, getHours, differenceInSeconds } from "date-fns";
import { getDataRequest } from "../../api/api";
import { parseServerDate } from "../../utils/dateUtils";
import { Loader2 } from "lucide-react";
import { useFetchData } from "../../hooks/useGlobalQueryV2";
import type { FilterProps, ITruckTrackingData, StayData } from "../../types/tracking";
// Components
import GeofenceSpeedFilter from "../../components/Tracking/GeofenceSpeedReport/GeofenceSpeedFilter";
import GeofenceSpeedSummary from "../../components/Tracking/GeofenceSpeedReport/GeofenceSpeedSummary";
import GeofenceSpeedCharts from "../../components/Tracking/GeofenceSpeedReport/GeofenceSpeedCharts";
import GeofenceSpeedTable from "../../components/Tracking/GeofenceSpeedReport/GeofenceSpeedTable";

interface PaginatedResponse<T> {
  data: T[];
  pagination?: any;
}

export interface SpeedData {
  hour: number;
  avgSpeed: number;
  count: number;
  stays: StayData[];
}

const GeofenceSpeedReport = () => {
  const [viewMode, setViewMode] = useState<'table' | 'charts'>('charts');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filters, setFilters] = useState<FilterProps>({
    startDate: format(subDays(new Date(), 3), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
    unit: "all",
    compareField: "speed",
    min: 0,
    max: 100,
    geofenceId: [],
    loadStatus: "all",
    materialType: "all",
    groupSupSup: "all",
    turno: "all",
  });

  const [rawData, setRawData] = useState<ITruckTrackingData[]>([]);
  const [isPaginatedFetching, setIsPaginatedFetching] = useState(false);
  const [fetchingProgress, setFetchingProgress] = useState(0);
  const cancelFetchRef = useRef(false);

  // Fetch Geofences
  const { data: geofenceData = [] } = useFetchData("geofence", "geofence", "");

  // Set default geofence when data loads
  useEffect(() => {
    if (geofenceData.length > 0 && Array.isArray(filters.geofenceId) && filters.geofenceId.length === 0) {
      setFilters(prev => ({ ...prev, geofenceId: [geofenceData[0].id] }));
    }
  }, [geofenceData, filters.geofenceId]);

  // Fetch Units
  const { data: trucksResponse } = useFetchData("trucks-list", "truck");

  const truckList = useMemo(() => {
    if (!trucksResponse) return [];
    if (Array.isArray(trucksResponse)) {
      return trucksResponse.map((t: any) => t.unit).sort();
    }
    return [];
  }, [trucksResponse]);

  // Manual Fetch Implementation
  const fetchPaginatedData = useCallback(async () => {
    if (!filters.geofenceId || filters.geofenceId.length === 0) return;

    setIsPaginatedFetching(true);
    setFetchingProgress(0);
    cancelFetchRef.current = false;
    setRawData([]);

    let allData: ITruckTrackingData[] = [];

    try {
      const formattedStart = filters.startDate;
      const formattedEnd = filters.endDate;

      // Ignoring unit/load filters for the fetch to allow client-side filtering later
      const queryParams = `startDate=${formattedStart}&endDate=${formattedEnd}&geofenceIds=${Array.isArray(filters.geofenceId) ? filters.geofenceId.join(",") : filters.geofenceId}`;

      // Query without limit as requested
      const fullUrl = `tracing/geofence-points?${queryParams}`;
      const res = await getDataRequest(fullUrl, {
        onDownloadProgress: (progressEvent: any) => {
          const total = progressEvent.total;
          if (total) {
            const current = Math.round((progressEvent.loaded * 100) / total);
            setFetchingProgress(current);
          }
        }
      });
      const responseData = res.data as PaginatedResponse<ITruckTrackingData>;

      if (responseData && Array.isArray(responseData.data)) {
        allData = responseData.data;
      } else if (Array.isArray(responseData)) {
        allData = responseData as any;
      }

      setFetchingProgress(100);
      setRawData(allData);

    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsPaginatedFetching(false);
    }
  }, [filters.startDate, filters.endDate, filters.geofenceId]); // Only dependencies that affect the API call

  // Client-side Processing: Sort, Calculate Stays, Filter, Aggregate
  const speedData = useMemo(() => {
    if (!rawData || rawData.length === 0) return [];

    // Create a map for Geofence Names
    const geofenceMap: Record<string, string> = {};
    if (Array.isArray(geofenceData)) {
      geofenceData.forEach((g: any) => {
        geofenceMap[g.id] = g.name;
      });
    }

    // 1. Sort Data (by Unit then Time)
    const sortedData = [...rawData].sort((a, b) => {
      if (a.unit !== b.unit) return a.unit.localeCompare(b.unit);
      return parseServerDate(a.datetime).getTime() - parseServerDate(b.datetime).getTime();
    });

    const stays: StayData[] = [];

    let currentStay: Partial<StayData> & {
      tempSpeedSum: number;
      pointCount: number;
      points: ITruckTrackingData[];
    } | null = null;

    sortedData.forEach((point, index) => {
      const pointTime = parseServerDate(point.datetime);

      if (!currentStay) {
        // Start new stay
        currentStay = {
          unit: point.unit,
          geofenceId: String(point.geofenceId),
          geofenceName: geofenceMap[point.geofenceId] || 'Desconocido',
          cycleId: point.cycleId || 0,
          loadStatus: point.loadStatus || 'Desconocido',
          startTime: pointTime,
          endTime: pointTime,
          tempSpeedSum: point.speed || 0,
          pointCount: 1,
          points: [point],
          materialType: point.materialType || 'Desconocido',
          turno: point.turno || 'Desconocido'
        };
      } else {
        const prevPoint = currentStay.points![currentStay.points!.length - 1];
        const timeDiff = differenceInSeconds(pointTime, parseServerDate(prevPoint.datetime));
        const isSameCycle = currentStay.cycleId === (point.cycleId || 0);
        const isSameGeofence = currentStay.geofenceId === String(point.geofenceId);
        const isContinuousTime = timeDiff < 60; // 1 minute threshold as requested

        // Check continuity
        if (point.unit === currentStay.unit && isSameGeofence && isSameCycle && point.loadStatus === currentStay.loadStatus && point.turno === currentStay.turno && isContinuousTime) {
          // Continue stay
          currentStay.endTime = pointTime;
          currentStay.tempSpeedSum! += point.speed || 0;
          currentStay.pointCount! += 1;
          currentStay.points!.push(point);
        } else {
          // Close current stay and push
          if (currentStay) {
            const duration = differenceInSeconds(currentStay.endTime!, currentStay.startTime!);
            stays.push({
              unit: currentStay.unit!,
              startTime: currentStay.startTime!,
              avgSpeed: currentStay.tempSpeedSum! / currentStay.pointCount!,
              loadStatus: currentStay.loadStatus!,
              materialType: currentStay.materialType!,
              groupSupSup: currentStay.groupSupSup!,
              turno: currentStay.turno!,
              geofenceName: currentStay.geofenceName!,
              geofenceId: currentStay.geofenceId!,
              cycleId: 0, operator: '', endTime: currentStay.endTime!, durationSeconds: duration, totalConsumption: 0, idleTimeSeconds: 0, idleConsumption: 0, toneladasConCarryBack: 0, toneladasSinCarryBack: 0, pointCount: currentStay.pointCount!
            });
          }

          // Start new stay
          currentStay = {
            unit: point.unit,
            geofenceId: String(point.geofenceId),
            geofenceName: geofenceMap[point.geofenceId] || 'Desconocido',
            cycleId: point.cycleId || 0,
            loadStatus: point.loadStatus || 'Desconocido',
            startTime: pointTime,
            endTime: pointTime,
            tempSpeedSum: point.speed || 0,
            pointCount: 1,
            points: [point],
            materialType: point.materialType || 'Desconocido',
            groupSupSup: point.groupSupSup || 'Desconocido',
            turno: point.turno || 'Desconocido'
          };
        }
      }

      // Handle last point
      if (index === sortedData.length - 1 && currentStay) {
        const duration = differenceInSeconds(currentStay.endTime!, currentStay.startTime!);
        stays.push({
          unit: currentStay.unit!,
          startTime: currentStay.startTime!,
          avgSpeed: currentStay.tempSpeedSum! / currentStay.pointCount!,
          loadStatus: currentStay.loadStatus!,
          materialType: currentStay.materialType!,
          groupSupSup: currentStay.groupSupSup!,
          turno: currentStay.turno!,
          geofenceName: currentStay.geofenceName!,
          geofenceId: currentStay.geofenceId!,
          cycleId: 0, operator: '', endTime: currentStay.endTime!, durationSeconds: duration, totalConsumption: 0, idleTimeSeconds: 0, idleConsumption: 0, toneladasConCarryBack: 0, toneladasSinCarryBack: 0, pointCount: currentStay.pointCount!
        });
      }
    });

    // 2. Client-side Filtering of STAYS
    const filteredStays = stays.filter(s => {
      const matchUnit = filters.unit === "all" || s.unit === filters.unit;
      const matchLoad = filters.loadStatus === "all" || s.loadStatus === filters.loadStatus;
      const matchMaterial = !filters.materialType || filters.materialType === "all" || s.materialType === filters.materialType;
      const matchGroup = !filters.groupSupSup || filters.groupSupSup === "all" || s.groupSupSup === filters.groupSupSup;
      const matchTurno = !filters.turno || filters.turno === "all" || s.turno === filters.turno;
      return matchUnit && matchLoad && matchMaterial && matchGroup && matchTurno;
    });

    // 3. Process Data for Hourly Speed
    if (filteredStays.length > 0) {
      const hourlyStats: Record<number, { sumAvgSpeed: number; count: number; stays: StayData[] }> = {};

      filteredStays.forEach(stay => {
        const date = new Date(stay.startTime);
        const hour = getHours(date);
        const staySpeed = stay.avgSpeed || 0;

        if (!hourlyStats[hour]) {
          hourlyStats[hour] = { sumAvgSpeed: 0, count: 0, stays: [] };
        }
        hourlyStats[hour].sumAvgSpeed += staySpeed;
        hourlyStats[hour].count += 1;
        hourlyStats[hour].stays.push(stay);
      });

      const processedData = Object.entries(hourlyStats).map(([hour, stats]) => ({
        hour: parseInt(hour),
        avgSpeed: stats.sumAvgSpeed / stats.count,
        count: stats.count,
        stays: stats.stays.sort((a, b) => b.startTime.getTime() - a.startTime.getTime())
      })).sort((a, b) => a.hour - b.hour);

      return processedData;
    } else {
      return [];
    }
  }, [rawData, filters.unit, filters.loadStatus, filters.materialType, filters.groupSupSup, filters.turno, geofenceData]);

  // Derive total records from the aggregated speed data
  const totalRecords = useMemo(() => {
    if (!speedData) return 0;
    return speedData.reduce((acc, curr) => acc + curr.count, 0);
  }, [speedData]);


  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="p-4 bg-gray-50 min-h-screen font-sans text-gray-800">
      <h1 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <span className="bg-emerald-600 w-2 h-8 rounded-sm"></span>
        Reporte Velocidad en Geocerca
      </h1>

      <GeofenceSpeedFilter
        filters={filters}
        handleInputChange={handleInputChange}
        setFilters={setFilters}
        fetchPaginatedData={fetchPaginatedData}
        isPaginatedFetching={isPaginatedFetching}
        viewMode={viewMode}
        setViewMode={setViewMode}
        truckList={truckList}
        geofenceData={geofenceData}
      />

      <GeofenceSpeedSummary data={speedData || []} totalRecords={totalRecords} />

      <div className="pb-4 pt-4">
        {isPaginatedFetching ? (
          <div className="flex flex-col justify-center items-center h-full gap-2">
            <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
            <span className="font-semibold text-gray-600">Procesando registros de velocidad... {fetchingProgress}%</span>
          </div>
        ) : viewMode === 'table' ? (
          <GeofenceSpeedTable
            data={speedData || []}
            sorting={sorting}
            setSorting={setSorting}
          />
        ) : (
          <GeofenceSpeedCharts data={speedData || []} />
        )}
      </div>
    </div>
  );
};

export default GeofenceSpeedReport;
