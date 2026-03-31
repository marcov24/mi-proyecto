// ruta: src/pages/Tracking/index.tsx - Tracking

const message = useSocketTopicValue<TruckData[]>("marcobre/tracing/data");
// Datos en tiempo real de los camiones desde WebSocket/MQTT. Contiene ubicación, velocidad, estado, etc.
const parsedTruckData = useMemo(() => { ... }, [message]);
// Procesa y formatea los datos de message. Valida coordenadas, maneja valores nulos, filtra datos inválidos.
const [truckData, setTruckData] = useState<TruckLocationData[]>([]);
// Almacena los datos formateados de los camiones. Se actualiza desde parsedTruckData (línea 360).
const [truckHistory, setTruckHistory] = useState<TruckHistory>({});
// Historial de posiciones de cada camión para mostrar las trazas de movimiento en el mapa (líneas 362-405).
const [allRoutes, setAllRoutes] = useState<TruckRoutes[]>([]);
// Todas las rutas/geocercas obtenidas de la API /api/wialon/geofences (líneas 251-258).
const markers = useMemo(() => { ... }, [truckData, ...]);
// Genera los marcadores de camiones en el mapa a partir de truckData.
const trailComponents = useMemo(() => { ... }, [truckHistory, ...]);
// Genera las líneas de trayectoria de los camiones a partir de truckHistory.
const routeComponents = useMemo(() => { ... }, [allRoutes, ...]);
// Genera los componentes visuales de rutas/geocercas filtradas a partir de allRoutes.

// Flujo de datos:

// message (WebSocket) → parsedTruckData → truckData → markers → Mapa
// truckData → truckHistory → trailComponents → Trazas en el mapa
// allRoutes (API) → routeComponents → Rutas/geocercas en el mapa

// -------------------------------

// ruta: src/pages/Report/ReportTruck.tsx - Reporte de Camión

const {
  data = [],
  refetch,
  isFetching,
} = useFetchData<ICicleTripDataRaw[]>(
  "cycle-truck-rt",
  "cycle-raw",
  `startDate=${format(dateFilter, "yyyy-MM-dd")}&endDate=${format(
    dateFilter,
    "yyyy-MM-dd"
  )}&shift=${shiftFilter}&groupSupSup=${toCapitalize(material || "")}`,
  { refetchInterval: 10000 }
);
// Datos de ciclos/viajes de camiones del endpoint cycle-raw. Se actualiza cada 10 segundos. Contiene información de toneladas, viajes, timestamps, etc.
const {
  data: planData = [],
  refetch: refetchPlanData,
  isFetching: isFetchingPlanData,
} = useFetchData<PlanDay[]>(
  "plan-day",
  "plan-day",
  `startDate=${format(dateFilter, "yyyy-MM-dd")}&endDate=${format(
    dateFilter,
    "yyyy-MM-dd"
  )}&type=${material}&shift=${shiftFilter}`,
  { refetchInterval: 10000 }
);
// Datos del plan del día del endpoint plan-day. Se actualiza cada 10 segundos. Contiene las toneladas planificadas/objetivo.
const prediction = useMemo(() => {
  return calculateTripPrediction(data, 200);
}, [data, shiftFilter]);
// Cálculo de predicción de viajes basado en data.
const planDay = useMemo(() => {
  const totalTonnage = planData.reduce(
    (acc, item) => acc + (item.tonnage ?? 0),
    0
  );

  return {
    totalTonnage,
    totalTonnageBlending: totalTonnage,
    planDay: planData,
    planDataBlending: planData,
  };
}, [planData]);
// Procesa planData y calcula toneladas totales planificadas.
const baseStats = useMemo(() => {
  if (!data) {
    return { totalTM: 0 };
  }

  const trips = data;
  const totalTM = trips.reduce(
    (acc, trip) => acc + trip.toneladasSinCarryback,
    0
  );
  return { totalTM };
}, [data]);
// Calcula estadísticas base (toneladas totales) desde data.
const tripsByShift = useMemo(() => {
  if (!data) return [];
  // Agrupa viajes por hora y turno (día/noche)
  ...
}, [data, shiftFilter]);
// Agrupa los viajes de data por horas y turno (día/noche) para mostrar en gráficos.

// Variables de entrada/filtros:

// material (línea 20): Parámetro de URL para filtrar por tipo de material
// shiftFilter (línea 21): Filtro de turno actual (día/noche)
// dateFilter (línea 22): Fecha seleccionada para el reporte
// Flujo de datos:

// useFetchData → data → baseStats, tripsByShift, prediction → Gráficos
// useFetchData → planData → planDay → Indicador de progreso/objetivo

// -------------------------------

// ruta: src/pages/Report/ReportTruckWeek.tsx - Reporte Semanal

const {
  data = [],
  refetch,
  isFetching,
} = useFetchData<ICicleTripDataRaw[]>(
  "cycle-truck-rt",
  "cycle-raw",
  `startDate=${format(
    dateFilter[0].startDate,
    "yyyy-MM-dd"
  )}&endDate=${format(
    dateFilter[0].endDate,
    "yyyy-MM-dd"
  )}&groupSupSup=${toCapitalize(material || "")}`,
  { refetchInterval: 10000 }
);
// Datos de ciclos/viajes de camiones del endpoint cycle-raw. Se actualiza cada 10 segundos. Contiene información semanal de toneladas, viajes, timestamps, etc.
const {
  data: planData = [],
  refetch: refetchPlanData,
  isFetching: isFetchingPlanData,
} = useFetchData<PlanDay[]>(
  "plan-week",
  "plan-day",
  `startDate=${format(
    dateFilter[0].startDate,
    "yyyy-MM-dd"
  )}&endDate=${format(
    dateFilter[0].endDate,
    "yyyy-MM-dd"
  )}&type=${material}&shift=${shiftFilter}`,
  { refetchInterval: 10000 }
);
// Datos del plan de la semana del endpoint plan-day. Se actualiza cada 10 segundos. Contiene las toneladas planificadas por día.
const prediction = useMemo(() => {
  return calculateTripPrediction(data, 200);
}, [data, shiftFilter]);
// Cálculo de predicción de viajes basado en data.
const planWeek = useMemo(() => {
  const startDate = dateFilter[0].startDate;
  const endDate = dateFilter[0].endDate;

  const allDates = eachDayOfInterval({ start: startDate, end: endDate }).map(
    (d) => format(d, "yyyy-MM-dd")
  );

  const grouped = planData.reduce((acc, item) => {
    const date = item.date;
    if (!acc[date]) acc[date] = 0;
    acc[date] += item.tonnage ?? 0;
    return acc;
  }, {} as Record<string, number>);
  
  // ... genera array de toneladas por día
  const totalTonnage = planWeekArray.reduce((acc, i) => acc + i.tonnage, 0);
  ...
}, [planData, dateFilter]);
// Procesa planData y calcula toneladas totales planificadas por semana.
const baseStats = useMemo(() => {
  if (!data) {
    return { totalTM: 0 };
  }

  const trips = data;
  const totalTM = trips.reduce(
    (acc, trip) => acc + trip.toneladasSinCarryback,
    0
  );
  return { totalTM };
}, [data]);
// Calcula estadísticas base (toneladas totales) desde data.
const tripsByDate = useMemo(() => {
  if (!data) return [];

  const allTrips = data;

  const grouped = allTrips.reduce(
    (acc: Record<string, ICicleTripDataRawWithShift[]>, trip) => {
      // Agrupa viajes por fecha y turno
      ...
    }, {}
  );

  // Genera array con todas las fechas de la semana
  const result = allDatesInRange.map((date) => {
    return {
      date,
      label,
      trips: (grouped[date] || []) as ICicleTripDataRawWithShift[],
    };
  });

  return result;
}, [data, dateFilter]);
// Agrupa los viajes de data por fecha y turno (día/noche) para mostrar en gráficos semanales.

// Variables de entrada/filtros:

// material (línea 29): Parámetro de URL para filtrar por tipo de material
// shiftFilter (línea 30): Filtro de turno actual (día/noche)
// dateFilter (línea 31): Rango de fechas de la semana seleccionada
// Flujo de datos:

// useFetchData → data → baseStats, tripsByDate, prediction → Gráficos semanales
// useFetchData → planData → planWeek → Indicador de progreso/objetivo semanal

// -------------------------------

// ruta: src/pages/Report/ReportByScoop.tsx - Reporte de Palas

const {
  data = [],
  refetch,
  isFetching,
} = useFetchData<ICicleTripDataRaw[]>(
  "cycle-truck-rt",
  "cycle-raw",
  `startDate=${format(dateFilter, "yyyy-MM-dd")}&endDate=${format(
    dateFilter,
    "yyyy-MM-dd"
  )}&shift=${shiftFilter}&groupSupSup=${toCapitalize(material || "")}`,
  { refetchInterval: 10000 }
);
// Datos de ciclos/viajes por pala del endpoint cycle-raw. Se actualiza cada 10 segundos. Contiene información de toneladas, viajes, timestamps de carga, etc.
const {
  data: planData = [],
  refetch: refetchPlanData,
  isFetching: isFetchingPlanData,
} = useFetchData<PlanDay[]>(
  "plan-day",
  "plan-day",
  `startDate=${format(dateFilter, "yyyy-MM-dd")}&endDate=${format(
    dateFilter,
    "yyyy-MM-dd"
  )}&type=${material}&shift=${shiftFilter}`,
  { refetchInterval: 10000 }
);
// Datos del plan del día del endpoint plan-day. Se actualiza cada 10 segundos. Contiene las toneladas planificadas/objetivo.
const prediction = useMemo(() => {
  return calculateTripPrediction(data, 200);
}, [data, shiftFilter]);
// Cálculo de predicción de viajes basado en data.
const planDay = useMemo(() => {
  const totalTonnage = planData.reduce(
    (acc, item) => acc + (item.tonnage ?? 0),
    0
  );

  return {
    totalTonnage,
    totalTonnageBlending: totalTonnage,
    planDay: planData,
    planDataBlending: planData,
  };
}, [planData]);
// Procesa planData y calcula toneladas totales planificadas.
const baseStats = useMemo(() => {
  if (!data) {
    return { totalTM: 0 };
  }

  const trips = data;
  const totalTM = trips.reduce(
    (acc, trip) => acc + trip.toneladasSinCarryback,
    0
  );
  return { totalTM };
}, [data]);
// Calcula estadísticas base (toneladas totales) desde data.
const tripsByShift = useMemo(() => {
  if (!data) return [];

  const trips = data;
  const hours = Array.from(
    { length: 24 },
    (_, i) => `${i < 10 ? `0${i}` : i}:00`
  );
  
  // Agrupa viajes por hora y turno (día/noche)
  // NOTA: Usa arriveTimestampLoad en lugar de arriveTimestamp (línea 110)
  ...
  
  return shiftFilter === "dia" ? grouped.dia : grouped.noche;
}, [data, shiftFilter]);
// Agrupa los viajes de data por horas y turno (día/noche) usando el timestamp de carga (arriveTimestampLoad) en lugar del timestamp de llegada.

// Variables de entrada/filtros:

// material (línea 20): Parámetro de URL para filtrar por tipo de material
// shiftFilter (línea 21): Filtro de turno actual (día/noche)
// dateFilter (línea 22): Fecha seleccionada para el reporte
// Diferencia clave con ReportTruck.tsx:
// Este archivo usa arriveTimestampLoad (timestamp de carga en la pala) en lugar de arriveTimestamp (timestamp de llegada), lo que lo hace específico para reportes por pala.

// Flujo de datos:

// useFetchData → data → baseStats, tripsByShift, prediction → Gráficos
// useFetchData → planData → planDay → Indicador de progreso/objetivo

// -------------------------------

// ruta: src/pages/Tracking/Historial.tsx - Tracking Histórico

const {
  data = [],
  refetch,
  isFetching,
} = useFetchData<ITruckTrackingData[]>(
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
// Datos históricos de tracking del endpoint tracing. Contiene posiciones GPS, velocidad, caudal, estado de carga de los camiones en el rango de fechas seleccionado.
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
}, []);
// Lista de nombres de camiones del endpoint /api/wialon/units. Se usa en el selector de filtros.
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
// Rutas y geocercas del endpoint /api/wialon/geofences. Se muestran en el mapa como referencia.
const heatmapData = useMemo(() => {
  if (data.length === 0) return [];
  
  return data
    .filter((truck) => filters.unit === "all" || truck.unit === filters.unit)
    .filter((truck) => truck.x !== 0 && truck.y !== 0)
    .map((point) => {
      const fieldValue = point[filters.compareField as keyof ITruckTrackingData] as number;
      const { min, medium, max } = appliedCompareValues;
      
      // Normaliza valores entre 0 y 1 basado en rangos
      let normalizedValue: number;
      // ... lógica de normalización ...
      
      return [point.y, point.x, normalizedValue] as [number, number, number];
    });
}, [data, filters.compareField, filters.unit, appliedCompareValues]);
// Procesa data para generar datos del mapa de calor con intensidades normalizadas según velocidad o caudal.
const trackingLine = useMemo(() => {
  if (truckLines.length < 2) return null;
  let validPoints = data.filter(
    (truck) => filters.unit === "all" || truck.unit === filters.unit
  ).filter(
    (truck) => truck.x !== 0 && truck.y !== 0
  );
  // ... filtra por tipo de camión y genera CircleMarkers ...
}, [truckLines, data, appliedCompareValues, showTruckType, filters.unit]);
// Genera los puntos coloreados en el mapa desde data, con colores según velocidad/caudal.
const [geofence, setGeofence] = useState<[number, number][]>([]);
// Almacena las coordenadas de la geocerca dibujada manualmente por el usuario usando el control de dibujo.

// Variables de estado/filtros:

// filters (línea 66): Rango de fechas, unidad, campo a comparar (velocidad/caudal), min/max
// showTruckType (línea 77): Filtro para viajes llenos/vacíos
// showRoutes (línea 78): Toggle para mostrar/ocultar rutas
// showHeatmap (línea 80): Toggle para mapa de calor vs puntos
// Flujo de datos:

// useFetchData → data → heatmapData o trackingLine → Mapa (calor o puntos)
// axios.get(/api/wialon/units) → truckList → Selector de camiones
// axios.get(/api/wialon/geofences) → allRoutes → Rutas en el mapa
// Usuario dibuja → geofence → Estadísticas de geocerca

// -------------------------------

// ruta: src/pages/Truck/index.tsx - Dashboard Truck

const { data: truckData = [] } = useFetchData<
  ITruck[],
  { value: string; label: string }[]
>("unit-data", "wialon/units", "", {
  select: (data) => [
    { value: "all", label: "Todos los camiones" },
    ...data.map((item) => ({
      value: item.nm,
      label: item.nm,
    })),
  ],
});
// Lista de camiones/unidades del endpoint wialon/units. Los datos se transforman automáticamente en opciones de selector { value, label } para usar en filtros.
const {
  data = [],
  isFetching,
  isError,
} = useFetchData(
  "trip-data",
  "trip",
  `startDate=${format(dateRange.from, "yyyy-MM-dd")}&endDate=${format(dateRange.to,"yyyy-MM-dd")}`
);
// Datos de viajes/trips del endpoint trip con filtros de rango de fechas. Contiene información de viajes: velocidad promedio, combustible, distancia, duración, toneladas, etc.
const excelData = useMemo(() => {
  if (!data || data.length === 0) return [];
  
  return data.map((item: Record<string, unknown>) => {
    const shiftDate = item.shiftDate as string | undefined;
    const avgSpeed = Number(item.avgSpeed) || 0;
    const fuel = Number(item.fuel) || 0;
    // ... más transformaciones ...
    
    return {
      "Fecha": shiftDate ? format(new Date(shiftDate), "dd/MM/yyyy") : "-",
      "Unidad": (item.unit as string) || "-",
      "Ruta": (item.direction as string) || "-",
      "Turno": (item.shift as string) || "-",
      // ... más campos formateados ...
    };
  });
}, [data]);
// Transforma data en formato para exportar a Excel con campos legibles.

// Variables de estado/filtros:

// dateRange (línea 39): Rango de fechas seleccionado (from/to)
// dashboardFilter (línea 45): Filtros de camión, ruta, turno, valores min/max, tipo de métrica
// Componentes que consumen los datos:

// TruckAreaChart: Visualiza tendencias de data
// HistogramaRatio: Histograma con distribución de datos de data
// TruckTable: Tabla con detalles de data
// ExcelExportButton: Exporta excelData
// Flujo de datos:

// useFetchData(wialon/units) → truckData → Selector de filtros de camiones
// useFetchData(trip) → data → excelData + gráficos + tabla
// Usuario cambia dateRange → Se actualiza data automáticamente

// -------------------------------

// ruta: src/pages/Truck/index.tsx - Dashboard Operador

const { data: truckData = [] } = useFetchData<
  ITruck[],
  { value: string; label: string }[]
>("unit-data", "wialon/units", "", {
  select: (data) => [
    { value: "all", label: "Todos los camiones" },
    ...data.map((item) => ({
      value: item.nm,
      label: item.nm,
    })),
  ],
});
// Lista de camiones/unidades del endpoint wialon/units. Los datos se transforman automáticamente en opciones de selector { value, label } para usar en filtros.
const {
  data = [],
  isFetching,
  isError,
} = useFetchData(
  "trip-data",
  "trip",
  `startDate=${format(dateRange.from, "yyyy-MM-dd")}&endDate=${format(dateRange.to,"yyyy-MM-dd")}`
);
// Datos de viajes/trips del endpoint trip con filtros de rango de fechas. Contiene información de viajes: velocidad promedio, combustible, distancia, duración, toneladas, etc.
const excelData = useMemo(() => {
  if (!data || data.length === 0) return [];
  
  return data.map((item: Record<string, unknown>) => {
    const shiftDate = item.shiftDate as string | undefined;
    const avgSpeed = Number(item.avgSpeed) || 0;
    const fuel = Number(item.fuel) || 0;
    // ... más transformaciones ...
    
    return {
      "Fecha": shiftDate ? format(new Date(shiftDate), "dd/MM/yyyy") : "-",
      "Unidad": (item.unit as string) || "-",
      "Ruta": (item.direction as string) || "-",
      "Turno": (item.shift as string) || "-",
      // ... más campos formateados ...
    };
  });
}, [data]);
// Transforma data en formato para exportar a Excel con campos legibles.

// Variables de estado/filtros:

// dateRange (línea 39): Rango de fechas seleccionado (from/to)
// dashboardFilter (línea 45): Filtros de camión, ruta, turno, valores min/max, tipo de métrica
// Componentes que consumen los datos:

// TruckAreaChart: Visualiza tendencias de data
// HistogramaRatio: Histograma con distribución de datos de data
// TruckTable: Tabla con detalles de data
// ExcelExportButton: Exporta excelData
// Flujo de datos:

// useFetchData(wialon/units) → truckData → Selector de filtros de camiones
// useFetchData(trip) → data → excelData + gráficos + tabla
// Usuario cambia dateRange → Se actualiza data automáticamente

// -------------------------------

// ruta: src/pages/Truck/ComparationByDay.tsx - Comparación por Día

const [originalData, setOriginalData] = useState<ITruckDataByGroup[]>([]);
// Almacena los datos procesados de viajes obtenidos desde la función fetchData.
const fetchData = useCallback(async () => {
  setIsLoading(true);
  setError(null);

  try {
    const response = await axios.get<ICicleData[]>(
      `${baseUrl}/api/trip?startDate=${dashboardFilter.dateFilter.startDate}&endDate=${dashboardFilter.dateFilter.endDate}`
    );
    
    if (response.data && Array.isArray(response.data) && response.data.length > 0) {
      const formattedData = response.data.map((item) => {
        const durationHours = item.durationMin / 60;
        const distanceKm = item.distanceM / 1000;
        return {
          avgSpeed: item.avgSpeed,
          avgFuel: Number(item.fuel.toFixed(2)),
          avgDistance: item.distanceM,
          avgDuration: item.durationInMin - item.parkingMin,
          avgTonnage: item.tonnage,
          avgRatio: item.fuel / durationHours,
          avgRank1: (item.fuel * 1000) / item.tonnage,
          avgRank2: (item.fuel * 1000) / (item.tonnage * distanceKm),
          // ... más campos ...
        };
      });
      setOriginalData(formattedData);
    } else {
      setOriginalData([]);
    }
  } catch (error) {
    console.error("❌ Error fetching data:", error);
    setError("Error al cargar los datos");
    setOriginalData([]);
  } finally {
    setIsLoading(false);
  }
}, [dashboardFilter.dateFilter.startDate, dashboardFilter.dateFilter.endDate, baseUrl]);
// Función que hace la petición GET al endpoint /api/trip con filtros de fecha. Transforma los datos calculando métricas derivadas (ratios, ranks, etc.) y los almacena en originalData.

// Variables de estado/filtros:

// dashboardFilter (línea 274): Filtros de camión, ruta, turno, rango de fechas, valores min/max, tipo de métrica, material
// metricType (línea 272): Tipo de métrica a visualizar (avgTonnage, avgFuel, avgRatio, avgRank1, avgRank2)
// isLoading (línea 270): Estado de carga
// error (línea 271): Errores en la petición
// Flujo de datos:

// Usuario cambia filtros de fecha → dashboardFilter.dateFilter
// useEffect detecta cambio → Ejecuta fetchData()
// axios.get(/api/trip) → Obtiene datos crudos
// Se transforman/calculan métricas → originalData
// originalData → Se filtra/agrupa → Gráficos (ComparationByDayBarChart) + Tabla (AgGridReact)

// -------------------------------

// ruta: src/pages/Charts/CorrelationChart.tsx - Análisis Correlación

const [rawData, setRawData] = useState<ITruckDataByGroup[]>([]);
// Almacena los datos procesados de viajes sin filtrar por trama.
const [data, setData] = useState<ITruckDataByGroup[]>([]);
// Almacena los datos filtrados por trama/dirección (se actualiza desde rawData en líneas 111-116).
const loadData = useCallback(async () => {
  setIsLoading(true);
  setError(null);
  try {
    const response = await axios.get<ICicleData[]>(
      `${baseUrl}/api/trip?startDate=${dashboardFilter.dateFilter.startDate}&endDate=${dashboardFilter.dateFilter.endDate}`
    );
    
    if (response.data && Array.isArray(response.data) && response.data.length > 0) {
      const formattedData = response.data.map(item => {
        const durationHours = item.durationMin/60;
        const distanceKm = item.distanceM/1000;
        return {
          avgSpeed: item.avgSpeed,
          avgFuel: Number(item.fuel.toFixed(2)),
          avgDistance: item.distanceM,
          avgDuration: item.durationInMin - item.parkingMin,
          avgTonnage: item.tonnage,
          avgRatio: item.fuel/durationHours,
          avgRank1: (item.fuel*1000)/item.tonnage,
          avgRank2: (item.fuel*1000)/(item.tonnage*distanceKm),
          // ... más campos ...
        };
      });
      setRawData(formattedData);
    } else {
      setRawData([]);
    }
  } catch (error) {
    console.error("Error fetching data:", error);
    setError("Error al cargar los datos");
    setRawData([]);
  } finally {
    setIsLoading(false);
  }
}, [dashboardFilter.dateFilter, baseUrl]);
// Función que hace la petición GET a /api/trip con filtros de fecha. Transforma los datos calculando métricas derivadas (ratios, ranks, etc.) y los almacena en rawData.

// Variables de estado/filtros:

// dashboardFilter (línea 42): Filtros de rango de fechas y ruta/trama seleccionada
// selectedXAxis (línea 37): Métrica seleccionada para el eje X (avgSpeed, avgFuel, etc.)
// selectedYAxis (línea 38): Métrica seleccionada para el eje Y
// isLoading (línea 39): Estado de carga
// error (línea 40): Errores en la petición
// Flujo de datos:

// Usuario cambia filtros de fecha → dashboardFilter.dateFilter
// useEffect (línea 106) ejecuta loadData()
// axios.get(/api/trip) → Obtiene datos crudos
// Se transforman/calculan métricas → rawData
// useEffect (línea 110) filtra por trama → data
// data → Gráfico de dispersión de Highcharts para análisis de correlación

// -------------------------------

// ruta: src/pages/Cycles/CyclesDay.tsx - Monitoreo de Ciclos Diario

const [cycles, setCycles] = useState<ICicleDataGeneral[]>([]);
// Almacena los datos de ciclos diarios obtenidos desde fetchData.
const fetchData = async () => {
  if (!dateRange[0] || !dateRange[1]) return;

  const start = format(dateRange[0], "yyyy-MM-dd");
  const end = format(dateRange[1], "yyyy-MM-dd");
  try {
    setIsLoading(true);
    const response = await get(
      `${baseUrl}/api/cycle?startDate=${start}&endDate=${end}`
    );
    setCycles(response);
  } catch (error) {
    console.error("Error fetching data:", error);
  } finally {
    setIsLoading(false);
  }
};
// Función que hace la petición GET al endpoint /api/cycle con filtros de rango de fechas usando el hook useAxios() (línea 26). Los datos se almacenan en cycles.
const [truckData, setTruckData] = useState<{ value: string; label: string }[]>([
  { value: "all", label: "Todos los camiones" }
]);
// Almacena la lista de camiones disponibles en formato de opciones para el selector.
const fetchUnitData = async () => {
  try {
    const data = await get<ITruck[]>(`/api/wialon/units`);

    if (data && data.length > 0) {
      const formattedTrucks = [
        { value: "all", label: "Todos los camiones" },
        ...data.map((item) => ({
          value: item.nm,
          label: item.nm,
        })),
      ];
      setTruckData(formattedTrucks);
    }
  } catch (error) {
    console.error("Error fetching data:", error);
  }
};
// Función que hace la petición GET al endpoint /api/wialon/units para obtener la lista de camiones. Los datos se transforman y se almacenan en truckData.
const [chartData, setChartData] = useState<ICicleDataGeneral[]>([]);
// Almacena los datos filtrados por camión desde cycles. Se actualiza mediante la función filterData (líneas 73-81).

// Variables de estado/filtros:

// dateRange (línea 33): Rango de fechas seleccionado
// truckFilter (línea 30): Filtro de camiones seleccionados
// isLoading (línea 27): Estado de carga
// Flujo de datos:

// Usuario cambia dateRange → useEffect (línea 92) ejecuta fetchData()
// get(/api/cycle) → cycles
// Usuario cambia truckFilter o llegan datos → useEffect (línea 96) ejecuta filterData()
// filterData() filtra cycles → chartData
// chartData → Se muestra en componentes: Card, ConsumptionChart, LoadSummary, LoadBalance, RankingCarryback, AverageTimeTable, CorrelationChart
// Al montar el componente → useEffect (línea 99) ejecuta fetchUnitData()
// get(/api/wialon/units) → truckData → Selector de filtros

// -------------------------------

// ruta: src/pages/Cycles/CyclesMonthly.tsx - Monitoreo de Ciclos Mensual

const {
  data = [],
  isLoading,
  isFetching,
  refetch,
} = useQuery<RawDayData[], Error>({
  queryKey: ["cycles-monthly", "cycle-monthly-data"],
  queryFn: async () => {
    return await get(
      `${baseUrl}/api/cycle/total?startDate=&endDate=&groupBy=${truckFilter.includes("all") ? "dateMonthStr":"dateMonthStr,truck"},shift`
    );
  },
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  refetchOnMount: false,
});
// Obtiene los datos de ciclos mensuales agregados del endpoint /api/cycle/total usando useQuery de React Query junto con useAxios() (línea 22). Los datos se agrupan por mes (dateMonthStr), turno (shift) y opcionalmente por camión.
const [truckData, setTruckData] = useState<{ value: string; label: string }[]>([
  { value: "all", label: "Todos los camiones" }
]);
// Almacena la lista de camiones disponibles en formato de opciones para el selector.
const fetchUnitData = async () => {
  try {
    const data = await get<ITruck[]>(`/api/wialon/units`);

    if (data && data.length > 0) {
      const formattedTrucks = [
        { value: "all", label: "Todos los camiones" },
        ...data.map((item) => ({
          value: item.nm,
          label: item.nm,
        })),
      ];
      setTruckData(formattedTrucks);
    }
  } catch (error) {
    console.error("Error fetching data:", error);
  }
};
// Función que hace la petición GET al endpoint /api/wialon/units para obtener la lista de camiones. Los datos se almacenan en truckData.
const [chartData, setChartData] = useState<RawDayData[]>([]);
// Almacena los datos filtrados por camión desde data. Se actualiza mediante la función filterData (líneas 63-97).

// Variables de estado/filtros:

// truckFilter (línea 24): Filtro de camiones seleccionados
// fCosto (línea 25): Factor de costo del combustible
// fEmisiones (línea 26): Factor de emisiones
// Flujo de datos:

// Usuario cambia truckFilter → useEffect (línea 101) ejecuta refetch()
// useQuery ejecuta get(/api/cycle/total) → data
// Usuario cambia filtros o llegan datos → useEffect (línea 97) ejecuta filterData()
// filterData() agrupa y filtra data → chartData
// chartData → Se muestra en MonthlyStackedChart con factores de costo y emisiones
// Al montar el componente → useEffect (línea 105) ejecuta fetchUnitData()
// get(/api/wialon/units) → truckData → Selector de filtros

// -------------------------------