
import { useState, useEffect, useMemo, useRef } from 'react';
import { useFetchData } from '../../hooks/useGlobalQueryV2';
import { format, subHours } from 'date-fns';
import { Loader2, Filter, Search, ToggleLeft, ToggleRight } from 'lucide-react';
import PlaybackMap from './components/Playback/PlaybackMap';
import PlaybackControls from './components/Playback/PlaybackControls';
import TruckStatusList from '../../components/TruckTable/TruckStatusList';
import type { ITruckTrackingData, TruckRoutes } from '../../types/tracking';
import type { ITruckStatusORF } from '../../types/truck';

const Playback = () => {
  // --- ESTADOS DE FILTROS (APLICADOS) ---
  const [startDate, setStartDate] = useState(format(subHours(new Date(), 4), "yyyy-MM-dd'T'HH:mm"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd'T'HH:mm"));
  const [selectedUnit, setSelectedUnit] = useState<string>("all");
  // const [showFilters, setShowFilters] = useState(true); // Always true now

  // --- ESTADOS DE FORMULARIO (INTERNOS) ---
  const [formStartDate, setFormStartDate] = useState(startDate);
  const [formEndDate, setFormEndDate] = useState(endDate);
  const [formSelectedUnit, setFormSelectedUnit] = useState(selectedUnit);

  // Sync form with applied if needed (optional, but good for reset)
  // For now, we initialize them same.

  const handleSearch = () => {
    setStartDate(formStartDate);
    setEndDate(formEndDate);
    setSelectedUnit(formSelectedUnit);
  };

  // --- ESTADOS DE REPRODUCCIÓN ---
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(0.5);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [showTooltips, setShowTooltips] = useState(false);

  // --- DATOS ---
  const queryParams = useMemo(() => {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    return `startDate=${start}&endDate=${end}`;
  }, [startDate, endDate]);

  // 1. Historia de camiones
  const { data: rawData = [], isFetching } = useFetchData<ITruckTrackingData[]>(
    "truck-history-playback",
    "tracing",
    queryParams
  );

  // 2. Geocercas
  const { data: geofenceData = [] } = useFetchData<TruckRoutes[]>(
    "geofence",
    "geofence"
  );

  // Lista de unidades
  const units = useMemo(() => {
    if (!Array.isArray(rawData)) return [];
    return Array.from(new Set(rawData.map(d => d.unit))).sort();
  }, [rawData]);

  // Datos ordenados
  const sortedData = useMemo(() => {
    if (!Array.isArray(rawData)) return [];
    let filtered = rawData;
    if (selectedUnit !== "all") {
      filtered = rawData.filter(d => d.unit === selectedUnit);
    }
    return filtered.sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
  }, [rawData, selectedUnit]);

  // Rango de tiempo
  const { startTime, endTime } = useMemo(() => {
    if (sortedData.length === 0) return { startTime: 0, endTime: 0 };
    const start = new Date(sortedData[0].datetime).getTime();
    const end = new Date(sortedData[sortedData.length - 1].datetime).getTime();
    return { startTime: start, endTime: end };
  }, [sortedData]);

  // Inicializar currentTime
  useEffect(() => {
    if (startTime > 0 && currentTime === 0) {
      setCurrentTime(startTime);
    }
  }, [startTime]);

  // --- LÓGICA DE ANIMACIÓN ---
  const animationRef = useRef<number | undefined>(undefined);
  const lastFrameTimeRef = useRef<number>(0);

  const step = (timestamp: number) => {
    if (!lastFrameTimeRef.current) lastFrameTimeRef.current = timestamp;
    const deltaTime = timestamp - lastFrameTimeRef.current;
    lastFrameTimeRef.current = timestamp;

    if (isPlaying) {
      setCurrentTime(prev => {
        const next = prev + (deltaTime * playbackSpeed * 100); // Ajuste de velocidad
        if (next >= endTime) {
          setIsPlaying(false);
          return endTime;
        }
        return next;
      });
      animationRef.current = requestAnimationFrame(step);
    }
  };

  useEffect(() => {
    if (isPlaying) {
      lastFrameTimeRef.current = 0;
      animationRef.current = requestAnimationFrame(step);
    } else {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    }
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, endTime, playbackSpeed]);

  // --- DATOS ACTUALES E HISTÓRICOS (TRAILS) ---
  const { currentFrameData, trails } = useMemo(() => {
    if (!sortedData.length) return { currentFrameData: [], trails: {} };

    // Filtrar puntos hasta currentTime
    const relevantPoints = sortedData.filter(d => new Date(d.datetime).getTime() <= currentTime);

    const activeUnits = new Map<string, ITruckTrackingData>();
    const calculatedTrails: Record<string, [number, number][]> = {};

    relevantPoints.forEach(p => {
      // Guardar último punto para marcadores
      activeUnits.set(p.unit, p);

      // Construir trail
      if (!calculatedTrails[p.unit]) {
        calculatedTrails[p.unit] = [];
      }
      // Solo añadir si tiene coordenadas válidas
      if (p.x !== 0 && p.y !== 0) {
        calculatedTrails[p.unit].push([p.y, p.x]);
      }
    });

    return {
      currentFrameData: Array.from(activeUnits.values()),
      trails: calculatedTrails
    };
  }, [sortedData, currentTime]);


  // Mapear a formato TruckStatusList
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const truckStatusData: ITruckStatusORF[] = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return currentFrameData.map((d: any) => ({
      unit: d.unit,
      status: Number(d.speed) > 0.5 ? 'OPERANDO' : 'DETENIDO',
      speed: d.speed,
      lastSeen: d.datetime,
      coordinates: { x: d.x, y: d.y },
      location: d.geofenceName || '',
      driver: '',
      loadStatus: d.loadStatus
    } as unknown as ITruckStatusORF));
  }, [currentFrameData]);

  // --- HANDLERS ---
  const handleSeek = (time: number) => {
    setCurrentTime(time);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleTruckSelect = (truck: any) => {
    console.log("Seleccionado:", truck.unit);
  };

  return (
    <div className="relative w-full h-full bg-[#1e1e1e] overflow-hidden flex flex-col">
      {/* MAPA (Fondo) */}
      <div className="absolute inset-0 z-0">
        <PlaybackMap
          currentData={currentFrameData}
          geofences={geofenceData}
          trails={trails}
          showTooltips={showTooltips}
          mapConfig={{
            centerLat: -6.045,
            centerLng: -80.860738,
            zoom: 14,
            imageUrl: "../bayovar-actualizada_v5.jpeg"
          }}
        />
      </div>

      {/* MENU FLOTANTE DE FILTROS (Top Left) */}
      <div className="absolute top-4 left-4 z-50">

        {true && (
          <div className="mt-2 bg-zinc-900/95 backdrop-blur-md border border-zinc-700 rounded-xl p-4 shadow-xl w-72 flex flex-col gap-4">
            <div className="flex items-center justify-between mb-3 border-b border-zinc-700 pb-2">
              <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                <Filter size={16} />
                Seleccionar periodo
              </h2>
            </div>

            <div className="flex flex-col gap-1 items-start w-full">
              <label className="text-xs text-zinc-400">Inicio</label>
              <input
                type="datetime-local"
                value={formStartDate}
                onChange={(e) => setFormStartDate(e.target.value)}
                className="w-full bg-zinc-800 border-zinc-700 text-white text-xs rounded p-2 outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col gap-1 items-start w-full">
              <label className="text-xs text-zinc-400">Fin</label>
              <input
                type="datetime-local"
                value={formEndDate}
                onChange={(e) => setFormEndDate(e.target.value)}
                className="w-full bg-zinc-800 border-zinc-700 text-white text-xs rounded p-2 outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col gap-1 items-start w-full">
              <label className="text-xs text-zinc-400">Unidad</label>
              <select
                value={formSelectedUnit}
                onChange={(e) => setFormSelectedUnit(e.target.value)}
                className="w-full bg-zinc-800 border-zinc-700 text-white text-xs rounded p-2 outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">Todas las Unidades</option>
                {units.map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>

            <button
              className="w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2 rounded mt-2 transition-colors flex items-center justify-center gap-2"
              onClick={handleSearch}
            >
              <Search size={14} />
              Buscar
            </button>

            {/* Tooltip Toggle - Moved Here */}
            <div className="w-full flex items-center justify-between mt-2 px-1">
              <span className="text-xs text-zinc-400">Mostrar Etiquetas</span>
              <button
                onClick={() => setShowTooltips(!showTooltips)}
                className="flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors"
                title="Mostrar etiquetas siempre"
              >
                {showTooltips ? (
                  <ToggleRight className="w-5 h-5 text-blue-500" />
                ) : (
                  <ToggleLeft className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Separator */}
            <div className="w-full h-px bg-zinc-700 my-2"></div>

            {/* Legend Section Merged */}
            <div className="w-full flex flex-col gap-2">
              <label className="text-[10px] uppercase font-bold text-zinc-500">Leyenda</label>
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#ea580c] border border-white shadow-sm"></span>
                  <span className="text-zinc-300">Cargado</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#10B981] border border-white shadow-sm"></span>
                  <span className="text-zinc-300">Vacío</span>
                </div>
              </div>
            </div>

            {isFetching && (
              <div className="flex items-center gap-2 text-blue-400 text-xs mt-2">
                <Loader2 size={12} className="animate-spin" />
                Cargando datos...
              </div>
            )}
          </div>
        )}
      </div>

      {/* CONTROLES FLOTANTES (Bottom Center/Left) */}
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-50 w-[90%] max-w-3xl">
        <div className="bg-zinc-900/90 backdrop-blur-md border border-zinc-700 rounded-2xl shadow-2xl">
          <PlaybackControls
            isPlaying={isPlaying}
            onPlayPause={() => setIsPlaying(!isPlaying)}
            onStop={() => { setIsPlaying(false); setCurrentTime(startTime); }}
            currentTime={currentTime}
            startTime={startTime}
            endTime={endTime}
            onSeek={handleSeek}
            playbackSpeed={playbackSpeed}
            setPlaybackSpeed={setPlaybackSpeed}
            totalPoints={sortedData.length}
            currentPointIndex={0}
          />
        </div>
      </div>

      {/* TRUCK LIST FLOTANTE (Right) */}
      <div className="z-50">
        <TruckStatusList
          data={truckStatusData}
          onTruckSelect={handleTruckSelect}
        />
      </div>
    </div>
  );
};

export default Playback;
