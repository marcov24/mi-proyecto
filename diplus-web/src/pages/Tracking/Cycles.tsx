/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { format, subDays, addHours } from "date-fns";
import { LatLng } from "leaflet";

import { Search } from "lucide-react";

// Hooks
import { useFetchData } from "../../hooks/useGlobalQueryV2";
import { useCreateData } from "../../hooks/useGlobalQueryV2";
import { deleteDataRequest } from "../../api/api";
import { useGlobalData } from "../../hooks/useGlobalConfig";
// Components
import { GeofenceStats } from "../../components/TrackingHistorical/GeofenceStats";
import { GeofenceListPanel } from "./components/Geofence/GeofenceListPanel";
import { GeofenceFormPanel } from "./components/Geofence/GeofenceFormPanel";
import { SearchPanel } from "./components/Search/SearchPanel";
import { CyclePanel } from "./components/Cycles/CyclePanel";
import { TrackingMap } from "./components/Map/TrackingMap";

// Types
import type {
  FilterProps,
  ITruckTrackingData,
} from "../../types/tracking";
import type { ICicleTripDataRaw } from "../../types/cicle";

// Utils
import {
  generateGeofenceName,
  geofenceColors,
} from "./utils/mapHelpers";
import type {
  PendingGeofence,
  GeofenceItem,
  CompareValues,
  TripSelection,
  MapConfig
} from './utils/types';

// Styles
import "leaflet-draw/dist/leaflet.draw.css";

const CyclesTracking = () => {
  const createGeofence = useCreateData("geofence");

  // Estados principales
  const [filters, setFilters] = useState<FilterProps>({
    startDate: format(subDays(new Date(), 3).setHours(0, 0, 0, 0), "yyyy-MM-dd'T'HH:mm"),
    endDate: format(subDays(new Date(), 3).setHours(0, 0, 0, 0), "yyyy-MM-dd'T'HH:mm"),
    unit: "HT-04",
    compareField: "caudalFlow",
    min: 0,
    max: 100,
  });

  const [geofences, setGeofences] = useState<GeofenceItem[]>([]);
  const [pendingGeofences, setPendingGeofences] = useState<PendingGeofence[]>([]);
  const [saving, setSaving] = useState(false);
  const [selectedGeofenceId, setSelectedGeofenceId] = useState<string>("");

  const [tempCompareValues, setTempCompareValues] = useState<CompareValues>({
    min: 25,
    medium: 60,
    max: 80,
  });

  const [appliedCompareValues, setAppliedCompareValues] = useState<CompareValues>({
    min: 25,
    medium: 60,
    max: 80,
  });

  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({});
  const [selectedTrip, setSelectedTrip] = useState<TripSelection | null>(null);
  const [isLoadingTrip, setIsLoadingTrip] = useState(false);
  const [originalFilters, setOriginalFilters] = useState<FilterProps | null>(null);
  const [showSearchPanel, setShowSearchPanel] = useState(true);
  const mapRef = useRef<any>(null);

  // Queries
  const {
    data: cycleData = [],
    refetch: refetchCycleData,
  } = useFetchData<ICicleTripDataRaw[]>(
    "cycle-truck-tracking",
    "cycle-raw",
    `startDate=${filters.startDate.split('T')[0]}&endDate=${filters.endDate.split('T')[0]}`
  );

  const {
    data: geofenceData = [],
    refetch: refetchGeofenceData,
  } = useFetchData(
    "geofence",
    "geofence",
    ""
  );

  const trackingQuery = useMemo(() =>
    `startDate=${new Date(filters.startDate.replace('T', ' ')).getTime()}&endDate=${new Date(filters.endDate.replace('T', ' ')).getTime()}&unit=${filters.unit}`,
    [filters.startDate, filters.endDate, filters.unit]
  );

  const {
    data = [],
    refetch,
    isFetching,
  } = useFetchData<ITruckTrackingData[]>(
    "truck-historical-bd",
    "tracing",
    trackingQuery,
    { enabled: false }
  );

  // Computed values
  const cyclesByUnit = useMemo(() => {
    if (!cycleData || cycleData.length === 0) return {};

    const grouped = cycleData.reduce((acc, cycle) => {
      const unit = cycle.truck;

      if (!unit || unit.trim() === '') {
        return acc;
      }

      if (!acc[unit]) {
        acc[unit] = [];
      }
      acc[unit].push({
        truck: cycle.truck.length >= 2 ? cycle.truck.slice(0, 2) + '-' + cycle.truck.slice(2) : cycle.truck,
        startTime: addHours(new Date(cycle.arriveTimestampLoad), 5).toISOString(),
        endTime: addHours(new Date(cycle.emptyTimestamp), 5).toISOString(),
        loadLocation: cycle.loadLocation,
        dumpLocation: cycle.dumpLocation,
        tonnage: cycle.toneladasSinCarryback,
        operator: cycle.truckOperatorName
      });
      return acc;
    }, {} as Record<string, any[]>);

    Object.keys(grouped).forEach(unit => {
      grouped[unit].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    });

    const orderedGrouped: Record<string, any[]> = {};
    Object.keys(grouped).sort().forEach(unit => {
      orderedGrouped[unit] = grouped[unit];
    });

    return orderedGrouped;
  }, [cycleData]);

  const combinedData = data;

  const pointCount = combinedData.filter(
    (truck) => {
      const hasValidCoords = truck.x !== 0 && truck.y !== 0;
      if (selectedTrip) {
        return hasValidCoords && truck.unit === selectedTrip.unit;
      }
      return hasValidCoords && (filters.unit === "all" || truck.unit === filters.unit);
    }
  ).length;

  const globalData = useGlobalData();
  const baseImageUrl = import.meta.env.VITE_URL_API_IMAGE;

  const mapConfig: MapConfig = useMemo(
    () => ({
      centerLat: -6.045,
      centerLng: -80.860738,
      // imageUrl: (globalData.imagen && baseImageUrl)
      //   ? `${baseImageUrl}/${globalData.imagen}`
      //   : "../bayovar-actualizada_v3.png",
      imageUrl: "../bayovar-actualizada_v5.jpeg",
      imageScale: 1,
      zoom: 14.5,
    }), [globalData.imagen, baseImageUrl]
  );

  // Handlers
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
        type: 'polygon',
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
        type: 'polyline',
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
      // Coords updated in pending geofences via layer reference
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
    if (geofenceToSave.coords.length <= (geofenceToSave.type === 'polyline' ? 1 : 2)) return;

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
      type: geofenceToSave.type === 'polyline' ? "polyline" : "polygon",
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
        type: geofenceToSave.type === 'polyline' ? 'polyline' : 'polygon'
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
    if (!mapRef.current || !geofence.points || geofence.points.length === 0) return;

    try {
      const map = mapRef.current;

      if (geofence.type === 'circle' && geofence.points.length >= 1) {
        const center = [geofence.points[0].y, geofence.points[0].x];
        const radius = geofence.points[0].r;

        map.setView(center, 16);

        setTimeout(() => {
          const radiusInKm = radius / 1000;
          let zoomLevel = 16;
          if (radiusInKm > 2) zoomLevel = 14;
          else if (radiusInKm > 1) zoomLevel = 15;
          else if (radiusInKm > 0.5) zoomLevel = 16;
          else zoomLevel = 17;

          map.setZoom(zoomLevel);
        }, 100);
      } else {
        const lats = geofence.points.map((p: any) => p.y);
        const lngs = geofence.points.map((p: any) => p.x);

        const bounds = [
          [Math.min(...lats), Math.min(...lngs)],
          [Math.max(...lats), Math.max(...lngs)]
        ];

        map.fitBounds(bounds, {
          padding: [20, 20],
          maxZoom: 17
        });
      }
    } catch (error) {
      console.error('Error enfocando geocerca:', error);
    }
  }, []);

  const applyRangeChanges = useCallback(() => {
    setAppliedCompareValues({ ...tempCompareValues });

    if (selectedTrip || data.length > 0) {
      refetch();
    }
  }, [tempCompareValues, selectedTrip, data, refetch]);

  const handleTripSelection = useCallback((trip: any, tripIndex: number) => {
    const newTrip: TripSelection = {
      unit: trip.truck,
      startTime: trip.startTime,
      endTime: trip.endTime,
      operator: trip.operator,
      tripIndex: tripIndex + 1
    };

    if (selectedTrip &&
      selectedTrip.unit === newTrip.unit &&
      selectedTrip.startTime === newTrip.startTime &&
      selectedTrip.tripIndex === newTrip.tripIndex) {
      setSelectedTrip(null);
      setIsLoadingTrip(false);

      if (originalFilters) {
        setFilters(originalFilters);
        setOriginalFilters(null);
      }
    } else {
      if (!selectedTrip && !originalFilters) {
        setOriginalFilters({ ...filters });
      }

      setSelectedTrip(newTrip);
      setIsLoadingTrip(true);

      const newFilters = {
        ...filters,
        startDate: format(new Date(newTrip.startTime), "yyyy-MM-dd'T'HH:mm"),
        endDate: format(new Date(newTrip.endTime), "yyyy-MM-dd'T'HH:mm"),
        unit: newTrip.unit
      };

      setFilters(newFilters);
      setTimeout(() => {
        refetch()
          .then(() => setIsLoadingTrip(false))
          .catch((error) => {
            console.error('Error loading trip data:', error);
            setIsLoadingTrip(false);
          });
      }, 100);
    }
  }, [selectedTrip, refetch, filters, originalFilters]);

  const clearTripSelection = useCallback(() => {
    setSelectedTrip(null);

    if (originalFilters) {
      setFilters(originalFilters);
      setOriginalFilters(null);
    }
  }, [originalFilters]);

  const handleFormSubmit = useCallback((values: any) => {
    const [year, month, day] = values.selectedDate.split('T')[0].split('-').map(Number);
    const startDate = format(new Date(year, month - 1, day, 0, 0, 0), "yyyy-MM-dd'T'HH:mm");
    const endDate = format(new Date(year, month - 1, day, 23, 59, 59), "yyyy-MM-dd'T'HH:mm");

    setFilters({
      ...values,
      startDate,
      endDate,
      unit: filters.unit
    });
    refetchCycleData();
  }, [filters.unit, refetchCycleData]);

  const handleFieldChange = useCallback((field: string, value: any) => {
    setFilters(prevFilters => ({
      ...prevFilters,
      [field]: value
    }));
  }, []);

  // Effects


  // Auto-seleccionar primera geocerca si no hay ninguna seleccionada
  useEffect(() => {
    if (geofenceData.length > 0 && !selectedGeofenceId) {
      setSelectedGeofenceId(geofenceData[0].id);
    }
  }, [geofenceData, selectedGeofenceId]);


  return (
    <div className="h-full w-full flex flex-col xl:flex-row">
      <div className="h-full flex-1 relative">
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

        <div className="absolute top-3 left-3 bg-black/85 rounded-xl shadow-lg z-10 flex max-h-[650px]">
          <SearchPanel
            filters={filters}
            isFetching={isFetching}
            isLoadingTrip={isLoadingTrip}
            pointCount={pointCount}
            tempCompareValues={tempCompareValues}
            appliedCompareValues={appliedCompareValues}
            selectedTrip={selectedTrip}
            combinedData={combinedData}
            showSearchPanel={showSearchPanel}
            onSubmit={handleFormSubmit}
            onFieldChange={handleFieldChange}
            onApplyRangeChanges={applyRangeChanges}
            onClearTripSelection={clearTripSelection}
            onSetTempCompareValues={setTempCompareValues}
            onSetShowSearchPanel={setShowSearchPanel}
            onRefetch={refetch}
          />

          <CyclePanel
            cyclesByUnit={cyclesByUnit}
            expandedUnits={expandedUnits}
            selectedTrip={selectedTrip}
            onToggleUnit={(unit) => setExpandedUnits(prev => ({
              ...prev,
              [unit]: !prev[unit]
            }))}
            onTripSelection={handleTripSelection}
          />
        </div>

        <TrackingMap
          mapRef={mapRef}
          mapConfig={mapConfig}
          geofenceData={geofenceData}
          geofences={geofences}
          combinedData={combinedData}
          filters={filters}
          appliedCompareValues={appliedCompareValues}
          selectedTrip={selectedTrip}
          onCreated={_onCreated}
          onEdited={_onEdited}
          onDeleted={_onDeleted}
        />

        {combinedData.length > 0 && (
          <GeofenceStats
            truckData={combinedData}
            geofences={geofenceData}
            selectedGeofenceId={selectedGeofenceId}
            compareField={filters.compareField}
            selectedUnit={filters.unit}
            startDate={filters.startDate}
            endDate={filters.endDate}
          />
        )}

        {!showSearchPanel && (
          <button
            onClick={() => setShowSearchPanel(true)}
            className="absolute top-[14px] left-3 bg-zinc-700 hover:bg-zinc-600 text-white rounded-md p-1 cursor-pointer flex items-center justify-center transition-colors z-20 shadow-lg"
            title="Mostrar panel de búsqueda"
          >
            <Search className="size-3" />
          </button>
        )}
      </div>
    </div>
  );
};

export default CyclesTracking;