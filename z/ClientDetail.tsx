import { useState, useEffect } from 'react';
import clsx from 'clsx';
import { useParams, useSearchParams } from 'react-router-dom';
import { useMqtt } from '../../hooks/useMqtt';
import { Activity, Bell, Clock, AlertTriangle, ChevronDown, Wifi, Radio, Filter, RefreshCcw, CheckCircle, XCircle, Gauge } from 'lucide-react';
import SensorAnalysis from './SensorAnalysis';
import { clientTopicConfig } from '../../data/mockData';
import type { Sensor } from '../../data/mockData';
import API_BASE from '../../config/api';

interface Section {
  _id: string;
  id?: number;
  title: string;
  subsections: {
    name: string;
    zone: string;
    device: string;
    display_name?: string;
    sensors: Sensor[];
  }[];
}

const generateMockAlerts = (clientCode: string) => {
  const locations: Record<string, string[]> = {
    'julcani': ['4. Achilla NV 560 - Veta Maria', '3. Esperanza NV 420', '5. Socavon Principal'],
    'uchucchacua': ['NV 3920 - Taller Trackless', 'NV 4010 - Chimenea 320', 'Rampla 210 - By Pass 410'],
    'mallay': ['Nivel 1200 - Galería 304', 'Nivel 1200 - Crucero 501']
  };

  const clientLocations = locations[clientCode.toLowerCase()] || ['Ubicación General', 'Taller Central'];

  return Array.from({ length: 15 }, (_, i) => ({
    id: i + 1,
    type: i % 3 === 0 ? 'warning' : 'normal',
    param: ['Oxigeno', 'Monoxido de Carbono', 'Oxido Nitroso', 'Dioxido de Carbono'][i % 4],
    location: clientLocations[i % clientLocations.length],
    message: 'no ha recibido datos',
    date: `0${(i % 5) + 1}/02/2026 1${i}:00:00`,
    value: 'ppm',
    status: 'unresolved',
    resolvedAt: undefined as string | undefined
  }));
};

const ClientDetail = () => {
  const { code } = useParams<{ code: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentView = searchParams.get('view') || 'dashboard';

  const { isConnected, messages } = useMqtt();
  const [isTwoColumnView] = useState(false);
  const [selectedSensor, setSelectedSensor] = useState<any>(null);

  const clientName = code ? (code.charAt(0).toUpperCase() + code.slice(1)) : 'Cliente';
  const [sensorData, setSensorData] = useState<Record<string, any>>({});
  const [alerts, setAlerts] = useState(() => generateMockAlerts(code || ''));

  const alertStats = {
    total: alerts.length,
    unresolved: alerts.filter(a => a.status === 'unresolved').length,
    resolved: alerts.filter(a => a.status === 'resolved').length,
    today: alerts.filter(a => {
      const alertDate = new Date(a.date.split(' ')[0].split('/').reverse().join('-'));
      const today = new Date();
      return alertDate.toDateString() === today.toDateString();
    }).length
  };

  const handleResolveAlert = (id: number) => {
    setAlerts(prev => prev.map(alert =>
      alert.id === id
        ? { ...alert, status: 'resolved', resolvedAt: new Date().toLocaleString() }
        : alert
    ));
  };

  useEffect(() => {
    setAlerts(generateMockAlerts(code || ''));
  }, [code]);

  const topicCfg = clientTopicConfig[code || ''] || clientTopicConfig['julcani'];

  useEffect(() => {
    if (messages) {
      messages.forEach((msg) => {
        const topic = msg.topic;
        const payload = msg.message;

        if (topic.startsWith(topicCfg.matchPrefix)) {
          try {
            const parts = topic.split('/');
            if (parts.length < topicCfg.sensorIndex + 1) return;

            const zone = parts[topicCfg.zoneIndex];
            const device = parts[topicCfg.deviceIndex];
            const sensor = parts[topicCfg.sensorIndex];
            const key = `${zone}/${device}/${sensor}`;
            const data = typeof payload === 'string' ? JSON.parse(payload) : payload;

            setSensorData(prev => {
              if (prev[key]?.timestamp !== data.timestamp) {
                return { ...prev, [key]: data };
              }
              return prev;
            });

            if (selectedSensor && selectedSensor.topic === topic) {
            }
          } catch (e) {
            console.error("Error parsing MQTT message:", e);
          }
        }
      });
    }
  }, [messages, topicCfg, selectedSensor]);

  const getSensorValue = (zone: string, device: string, sensorType: string, defaultVal: string = "--") => {
    const key = `${zone}/${device}/${sensorType}`;
    const data = sensorData[key];
    return data ? data.value : defaultVal;
  };

  const getSensorTime = (zone: string, device: string, sensorType: string) => {
    const key = `${zone}/${device}/${sensorType}`;
    const data = sensorData[key];
    return data && data.timestamp ? new Date(data.timestamp).toLocaleTimeString() : "";
  };

  const getTopic = (zone: string, device: string, sensorType: string) => {
    return `${topicCfg.prefix}/${zone}/${device}/sensor/${sensorType}`;
  };

  const [sections, setSections] = useState<Section[]>([]);

  useEffect(() => {
    if (code) {
      fetch(`${API_BASE}/api/sections?clientCode=${code}`)
        .then(res => res.ok ? res.json() : [])
        .then(data => setSections(data))
        .catch(err => console.error("Error fetching sections:", err));
    }
  }, [code]);

  useEffect(() => {
    if (sections.length > 0) {
      const pendingTopic = localStorage.getItem('pending_sensor_topic');
      if (pendingTopic) {
        let found = false;
        for (const section of sections) {
          for (const sub of section.subsections) {
            for (const sensor of sub.sensors) {
              const topic = getTopic(sub.zone, sub.device, sensor.type);
              if (topic === pendingTopic) {
                setSelectedSensor({
                  name: sensor.name,
                  topic: topic,
                  unit: sensor.unit,
                  data: getSensorValue(sub.zone, sub.device, sensor.type),
                  location: sub.display_name || sub.name
                });
                localStorage.removeItem('pending_sensor_topic');
                found = true;
                break;
              }
            }
            if (found) break;
          }
          if (found) break;
        }
      }
    }
  }, [sections]);

  const [selectedMapLocation, setSelectedMapLocation] = useState('');
  const [alertWidgetState, setAlertWidgetState] = useState<'open' | 'minimized' | 'closed'>('minimized');
  const [mapImage, setMapImage] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    fetch(`${API_BASE}/api/map/${code}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.imageData) setMapImage(data.imageData);
      })
      .catch(() => { });
  }, [code]);

  const [filterStatus, setFilterStatus] = useState('Sin Resolver');
  const [filterCondition, setFilterCondition] = useState('Todas');
  const [filterDateStart, setFilterDateStart] = useState('');
  const [filterDateEnd, setFilterDateEnd] = useState('');

  const handleResetFilters = () => {
    setFilterStatus('Sin Resolver');
    setFilterCondition('Todas');
    setFilterDateStart('');
    setFilterDateEnd('');
  };

  const filteredAlerts = alerts.filter(alert => {
    if (filterStatus === 'Sin Resolver' && alert.status !== 'unresolved') return false;
    if (filterStatus === 'Resueltos' && alert.status !== 'resolved') return false;

    if (filterCondition !== 'Todas') {
      const typeMap: Record<string, string> = { 'Advertencia': 'warning', 'Crítico': 'critical', 'Normal': 'normal' };
      if (alert.type !== typeMap[filterCondition]) return false;
    }
    if (filterDateStart || filterDateEnd) {
      const [day, month, yearPart] = alert.date.split(' ')[0].split('/');
      const [hour, minute, second] = alert.date.split(' ')[1].split(':');
      const alertDate = new Date(parseInt(yearPart), parseInt(month) - 1, parseInt(day), parseInt(hour), parseInt(minute), parseInt(second));

      if (filterDateStart) {
        const start = new Date(filterDateStart);
        start.setHours(0, 0, 0, 0);
        if (alertDate < start) return false;
      }

      if (filterDateEnd) {
        const end = new Date(filterDateEnd);
        end.setHours(23, 59, 59, 999);
        if (alertDate > end) return false;
      }
    }

    return true;
  });

  return (
    <div className="bg-white dark:bg-gray-950 font-sans transition-colors duration-200 min-h-full">
      <div className="p-4 md:p-8">
        <h1 className="text-2xl md:text-3xl font-bold text-green-500 border-b border-gray-100 dark:border-gray-700 mb-6 py-2">
          {clientName}
        </h1>
        {currentView === 'dashboard' ? (
          <>
            {selectedSensor ? (
              <SensorAnalysis
                sensorName={selectedSensor.name}
                sensorTopic={selectedSensor.topic}
                sensorUnit={selectedSensor.unit}
                sensorData={selectedSensor.data}
                sensorLocation={selectedSensor.location}
                onBack={() => setSelectedSensor(null)}
              />
            ) : (
              <>
                <div className="bg-white dark:bg-gray-800 p-4 border-b border-gray-100 dark:border-gray-700 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center rounded-lg shadow-sm gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h1 className="text-xl md:text-3xl font-bold text-green-500">
                        <span className="text-black dark:text-white">Dashboard SCADA</span>
                      </h1>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-2 border ${isConnected
                        ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800"
                        : "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800"
                        }`}>
                        <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`}></div>
                        {isConnected ? "Conectado" : "Desc."}
                      </span>
                    </div>

                    <div className="flex space-x-3 w-full md:w-auto">
                      <button
                        onClick={() => setSearchParams({ view: 'alerts' })}
                        className="flex-1 md:flex-none justify-center flex items-center space-x-2 px-4 py-2 border border-green-500 rounded-md text-sm font-medium text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20 transition-colors"
                      >
                        <Bell size={16} />
                        <span className="hidden md:inline">Ver Todas las Alertas</span>
                        <span className="md:hidden">Alertas</span>
                      </button>
                    </div>

                    <div className={clsx(
                      "grid gap-8 transition-all duration-300",
                      isTwoColumnView ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
                    )}>
                      {sections.map((section) => (
                        <div key={section.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden h-full w-full max-w-7xl mx-auto">
                          <div className="bg-cyan-50/70 dark:bg-cyan-900/20 border-b border-cyan-100 dark:border-cyan-800 px-4 md:px-6 py-4">
                            <h3 className="text-xl font-bold text-cyan-600 dark:text-cyan-400">
                              {section.title}
                            </h3>
                          </div>

                          <div className="p-4 md:p-6 space-y-6 md:space-y-8">
                            {section.subsections.map((sub, idx) => (
                              <div key={idx}>
                                <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4 border-l-4 border-cyan-400 pl-3">
                                  {sub.display_name || sub.name}
                                </h4>

                                <div className={clsx(
                                  "grid gap-4",
                                  isTwoColumnView
                                    ? "grid-cols-2"
                                    : "grid-cols-2 md:grid-cols-2 lg:grid-cols-4"
                                )}>
                                  {sub.sensors.map((sensor, sIdx) => {
                                    const value = getSensorValue(sub.zone || '', sub.device || '', sensor.type || '');
                                    const time = getSensorTime(sub.zone || '', sub.device || '', sensor.type || '');
                                    const hasError = sensor.error || (value === "--" && !sensor.value);
                                    const topic = getTopic(sub.zone || '', sub.device || '', sensor.type || '');

                                    return (
                                      <div
                                        key={sIdx}
                                        onClick={() => setSelectedSensor({
                                          name: sensor.name,
                                          topic: topic,
                                          unit: sensor.unit,
                                          data: value,
                                          location: sub.display_name || sub.name
                                        })}
                                        className={clsx(
                                          "p-4 rounded-md border transition-shadow cursor-pointer relative overflow-hidden",
                                          !hasError
                                            ? "bg-emerald-50 dark:bg-emerald-900/10 border-green-400 dark:border-green-600 shadow-sm hover:shadow-md"
                                            : "bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:shadow-md"
                                        )}>
                                        <div className="flex justify-between items-start mb-2">
                                          <span className="text-[13px] font-bold text-gray-800 dark:text-gray-200 leading-tight w-2/3">
                                            {sensor.name}
                                          </span>
                                          <div className="flex items-center text-[10px] text-gray-500 dark:text-gray-400">
                                            {!hasError && <Clock size={10} className="mr-1" />}
                                            {time || sensor.time || "--:--:--"}
                                          </div>
                                        </div>

                                        {!hasError ? (
                                          <>
                                            <div className="flex items-end justify-between mt-2">
                                              <div>
                                                <div className="text-3xl font-bold text-green-500 dark:text-green-400 tracking-tight">
                                                  {value !== "--" ? Number(value).toFixed(3) : sensor.value}
                                                  <span className="text-sm text-green-600 dark:text-green-500 font-medium ml-1">{sensor.unit}</span>
                                                </div>
                                              </div>
                                              <div className="mb-1 opacity-60">
                                                <svg width="40" height="20" viewBox="0 0 40 20" className="text-green-500 dark:text-green-400 fill-current">
                                                  <path d="M0,20 L5,15 L10,18 L15,10 L20,12 L25,5 L30,10 L35,8 L40,15 L40,20 Z" opacity="0.3" />
                                                  <path d="M0,20 L5,15 L10,18 L15,10 L20,12 L25,5 L30,10 L35,8 L40,15" fill="none" stroke="currentColor" strokeWidth="1.5" />
                                                </svg>
                                              </div>
                                            </div>

                                            <div className="mt-3 text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                              <Activity size={10} className="text-green-600 dark:text-green-400" />
                                              Click para análisis
                                            </div>
                                          </>
                                        ) : (
                                          <>
                                            <div className="mt-2 mb-2">
                                              <div className="text-3xl font-bold text-gray-400 dark:text-gray-600">
                                                --- <span className="text-sm font-normal">{sensor.unit}</span>
                                              </div>
                                              <div className="h-[20px]"></div>
                                            </div>
                                            <div className="mt-2 text-[10px] text-gray-600 dark:text-gray-300 flex items-center gap-1 bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded w-fit">
                                              <AlertTriangle size={10} />
                                              {sensor.error || "Alerta equipo sin conexion"}
                                            </div>
                                            <div className="mt-2 text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                              <Activity size={10} className="text-gray-400" />
                                              Click para análisis
                                            </div>
                                          </>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>  
            )}
                </>
                ) : currentView === 'map' ? (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-green-500 mb-1">Mapa</h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                      Seleccione una ubicación y haga doble clic sobre el mapa para ver sus parámetros.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden min-h-[70vh] flex flex-col">
                    <div className="bg-cyan-50/50 dark:bg-cyan-900/10 border-b border-cyan-100 dark:border-cyan-800 px-6 py-4 flex justify-between items-center">
                      <div>
                        <h2 className="text-lg font-bold text-gray-800 dark:text-white leading-tight">
                          Mapa del Cliente
                        </h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-medium">
                          {clientName}
                        </p>
                      </div>

                      <div className="flex flex-col items-end">
                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 mb-1">
                          Ubicaciones
                        </label>
                        <div className="relative">
                          <select
                            className="appearance-none bg-cyan-50/50 dark:bg-cyan-900/10 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 py-1.5 pl-3 pr-8 rounded text-xs w-56 focus:outline-none transition-all shadow-sm"
                            value={selectedMapLocation}
                            onChange={(e) => setSelectedMapLocation(e.target.value)}
                          >
                            <option value="">Seleccione ubicación</option>
                            {sections.flatMap(s => s.subsections).map((sub, idx) => (
                            <option key={idx} value={sub.name}>{sub.name}</option>
                      ))}
                          </select>
                          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-gray-400">
                            <ChevronDown size={14} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 relative bg-white dark:bg-gray-900 overflow-auto">
                      {mapImage ? (
                      <>
                        <img src={mapImage} alt="Mapa del cliente" className="max-w-[85%] h-auto object-contain mx-auto block" />
                        <div className="absolute top-4 left-4 right-4 flex flex-wrap gap-3 pointer-events-none">
                          {sections.flatMap(section =>
                          section.subsections
                          .filter(sub => !selectedMapLocation || sub.name === selectedMapLocation)
                          .map((sub, idx) => {
                            return (
                          <div key={`${section.id}-${idx}`} className="pointer-events-auto bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-lg shadow-lg border border-gray-200 dark:border-gray-600 p-3 min-w-[200px] max-w-[280px]">
                            <h4 className="text-xs font-bold text-gray-700 dark:text-gray-200 mb-2 border-b border-gray-200 dark:border-gray-600 pb-1">
                              {sub.name}
                            </h4>
                            <div className="space-y-1.5">
                              {sub.sensors.map((sensor, sIdx) => {
                                    const value = getSensorValue(sub.zone, sub.device, sensor.type);
                                    const hasError = sensor.error && value === '--';
                                    const formattedValue = value !== '--' && !isNaN(Number(value)) ? Number(value).toFixed(3) : value;

                                    return(
                                <div
                                  key={sIdx}
                                  onClick={() => {
                                          const topic = getTopic(sub.zone, sub.device, sensor.type);
                                          setSelectedSensor({
                                    name: sensor.name,
                                    topic: topic,
                                    unit: sensor.unit,
                                    data: value,
                                    location: sub.display_name || sub.name
                                  });      
                                          setSearchParams({ view: 'dashboard' });
                                  }}
                                  className={`flex items-center justify-between rounded px-2 py-1 text-xs cursor-pointer hover:brightness-95 transition-all ${hasError
                                    ? 'bg-red-50/80 dark:bg-red-900/40 border border-red-200 dark:border-red-800'
                                    : 'bg-green-50/80 dark:bg-green-900/40 border border-green-200 dark:border-green-800'
                                    }`}>
                                  <span className={`font-medium truncate mr-2 ${hasError ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-200'
                                    }`}>
                                    {sensor.name}
                                  </span>
                                  <div className="flex items-center text-[10px] text-gray-500 dark:text-gray-400">
                                    {!hasError && <Clock size={10} className="mr-1" />}
                                    {time || sensor.time || "--:--:--"}
                                  </div>
                                </div>

                                      {!hasError ? (
                                <>
                                  <div className="flex items-end justify-between mt-2">
                                    <div>
                                      <div className="text-3xl font-bold text-green-500 dark:text-green-400 tracking-tight">
                                        {value !== "--" ? Number(value).toFixed(3) : sensor.value}
                                        <span className="text-sm text-green-600 dark:text-green-500 font-medium ml-1">{sensor.unit}</span>
                                      </div>
                                    </div>
                                    <div className="mb-1 opacity-60">
                                      <svg width="40" height="20" viewBox="0 0 40 20" className="text-green-500 dark:text-green-400 fill-current">
                                        <path d="M0,20 L5,15 L10,18 L15,10 L20,12 L25,5 L30,10 L35,8 L40,15 L40,20 Z" opacity="0.3" />
                                        <path d="M0,20 L5,15 L10,18 L15,10 L20,12 L25,5 L30,10 L35,8 L40,15" fill="none" stroke="currentColor" strokeWidth="1.5" />
                                      </svg>
                                    </div>
                                  </div>

                                  <div className="mt-3 text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                    <Activity size={10} className="text-green-600 dark:text-green-400" />
                                    Click para análisis
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div className="mt-2 mb-2">
                                    <div className="text-3xl font-bold text-gray-400 dark:text-gray-600">
                                      --- <span className="text-sm font-normal">{sensor.unit}</span>
                                    </div>
                                    <div className="h-[20px]"></div>
                                  </div>
                                  <div className="mt-2 text-[10px] text-gray-600 dark:text-gray-300 flex items-center gap-1 bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded w-fit">
                                    <AlertTriangle size={10} />
                                    {sensor.error || "Alerta equipo sin conexion"}
                                  </div>
                                  <div className="mt-2 text-[10px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                    <Activity size={10} className="text-gray-400" />
                                    Click para análisis
                                  </div>
                                </>
                              )}
                                    </div>
                            );
                                })}
                          </div>
                        </div>
                          ))}
                      </div>
                    </div>
                    ))}
                  </div>
                </>
              )}
              </>
            ) : currentView === 'map' ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-green-500 mb-1">Mapa</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">
                  Seleccione una ubicación y haga doble clic sobre el mapa para ver sus parámetros.
                </p>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden min-h-[70vh] flex flex-col">
                <div className="bg-cyan-50/50 dark:bg-cyan-900/10 border-b border-cyan-100 dark:border-cyan-800 px-6 py-4 flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-bold text-gray-800 dark:text-white leading-tight">
                      Mapa del Cliente
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-medium">
                      {clientName}
                    </p>
                  </div>

                  <div className="flex flex-col items-end">
                    <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 mb-1">
                      Ubicaciones
                    </label>
                    <div className="relative">
                      <select
                        className="appearance-none bg-cyan-50/50 dark:bg-cyan-900/10 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 py-1.5 pl-3 pr-8 rounded text-xs w-56 focus:outline-none transition-all shadow-sm"
                        value={selectedMapLocation}
                        onChange={(e) => setSelectedMapLocation(e.target.value)}
                      >
                        <option value="">Seleccione ubicación</option>
                        {sections.flatMap(s => s.subsections).map((sub, idx) => (
                          <option key={idx} value={sub.name}>{sub.name}</option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-gray-400">
                        <ChevronDown size={14} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex-1 relative bg-white dark:bg-gray-900 overflow-auto">
                  {mapImage ? (
                    <>
                      <img src={mapImage} alt="Mapa del cliente" className="max-w-[85%] h-auto object-contain mx-auto block" />
                      <div className="absolute top-4 left-4 right-4 flex flex-wrap gap-3 pointer-events-none">
                        {sections.flatMap(section =>
                          section.subsections
                            .filter(sub => !selectedMapLocation || sub.name === selectedMapLocation)
                            .map((sub, idx) => {
                              return (
                                <div key={`${section.id}-${idx}`} className="pointer-events-auto bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-lg shadow-lg border border-gray-200 dark:border-gray-600 p-3 min-w-[200px] max-w-[280px]">
                                  <h4 className="text-xs font-bold text-gray-700 dark:text-gray-200 mb-2 border-b border-gray-200 dark:border-gray-600 pb-1">
                                    {sub.name}
                                  </h4>
                                  <div className="space-y-1.5">
                                    {sub.sensors.map((sensor, sIdx) => {
                                      const value = getSensorValue(sub.zone, sub.device, sensor.type);
                                      const hasError = sensor.error && value === '--';
                                      const formattedValue = value !== '--' && !isNaN(Number(value)) ? Number(value).toFixed(3) : value;

                                      return (
                                        <div
                                          key={sIdx}
                                          onClick={() => {
                                            const topic = getTopic(sub.zone, sub.device, sensor.type);
                                            setSelectedSensor({
                                              name: sensor.name,
                                              topic: topic,
                                              unit: sensor.unit,
                                              data: value,
                                              location: sub.display_name || sub.name
                                            });
                                            setCurrentView('dashboard');
                                          }}
                                          cl assName={`flex items-center justify-between rounded px-2 py-1 text-xs cursor-pointer hover:brightness-95 transition-all ${hasError
                                            ? 'bg-red-50/80 dark:bg-red-900/40 border border-red-200 dark:border-red-800'
                                            : 'bg-green-50/80 dark:bg-green-900/40 border border-green-200 dark:border-green-800'
                                            }`}>
                                          <span className={`font-medium truncate mr-2 ${hasError ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-200'
                                            }`}>
                                            {sensor.name}
                                          </span>
                                          <span className={`font-bold whitespace-nowrap ${hasError ? 'text-red-500' : 'text-green-600 dark:text-green-400'
                                            }`}>
                                            {formattedValue !== '--' ? `${formattedValue} ${sensor.unit}` : '---'}
                                            {!hasError && <span className="ml-1">→</span>}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center p-6 min-h-[400px]">
                      <p className="text-sm font-medium text-gray-400 dark:text-gray-500">
                        No hay mapa cargado para este cliente.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {!mapImage && (
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                  <div className="bg-cyan-50/50 dark:bg-cyan-900/10 border-b border-cyan-100 dark:border-cyan-800 p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Gauge size={18} className="text-gray-700 dark:text-gray-300" />
                      <h3 className="font-bold text-gray-800 dark:text-gray-200 text-base">
                        Parámetros en el mapa
                      </h3>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 ml-[26px]">
                      Asigne ubicaciones al mapa con doble clic.
                    </p>
                  </div>

                  <div className="p-4 text-sm text-gray-600 dark:text-gray-300">
                    Seleccione una ubicación y haga doble clic sobre el mapa para fijar su posición y visualizar sus parámetros.
                  </div>
                </div>
              )}
            </div>
          ) : currentView === 'topics' ? (
            <div className="max-w-5xl w-full mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-green-500 mb-1">Tópicos MQTT Activos</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            Lista de tópicos MQTT que han recibido datos en los últimos 5 minutos
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="bg-cyan-50/50 dark:bg-cyan-900/10 border-b border-cyan-100 dark:border-cyan-800 px-6 py-4">
            <h3 className="font-bold text-gray-800 dark:text-gray-200 text-base">Tópicos Activos</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{Object.keys(sensorData).length} tópicos activos</p>
          </div>

          <div className="p-6">
            <div className="w-full">
              <div className="flex text-xs font-bold text-gray-500 dark:text-gray-400 mb-4 px-4">
                <div className="w-12 text-center">#</div>
                <div className="flex-1">Tópico MQTT</div>
              </div>
              <div className="space-y-2">
                {Object.keys(sensorData).length > 0 ? (
                  Object.keys(sensorData).map((key, index) => {
                    const [zone, device, sensor] = key.split('/');
                    const fullTopic = `${code}/ventilacion/${zone}/${device}/sensor/${sensor}`;
                    return (
                      <div key={key} className="flex items-center text-sm py-3 border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-md px-4 transition-colors">
                        <div className="w-12 text-center font-medium text-gray-500 dark:text-gray-400 flex-shrink-0">{index + 1}</div>
                        <div className="flex-1 flex items-center gap-3 font-mono text-gray-600 dark:text-gray-300 min-w-0">
                          <Radio className="w-4 h-4 text-green-600 flex-shrink-0" />
                          <span className="break-all">{fullTopic}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-12 border-2 border-dashed border-gray-100 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900/50">
                    <div className="flex flex-col items-center justify-center text-gray-400 dark:text-gray-500">
                      <Wifi size={24} className="mb-2 opacity-50" />
                      <p className="text-sm px-4">No se han detectado tópicos activos aún.</p>
                      <p className="text-xs mt-1 px-4">Espere a que lleguen los primeros mensajes MQTT.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      )         : (
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-green-500 mb-1">Histórico de Alertas</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            Visualice y gestione todas las alertas del sistema
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-cyan-50 dark:bg-cyan-900/20 p-4 rounded-lg border border-cyan-100 dark:border-cyan-800">
            <div className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase mb-1">Total</div>
            <div className="text-3xl font-bold text-cyan-700 dark:text-cyan-300">{alertStats.total}</div>
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-100 dark:border-red-800">
            <div className="text-xs font-bold text-red-600 dark:text-red-400 uppercase mb-1">Sin Resolver</div>
            <div className="text-3xl font-bold text-red-700 dark:text-red-300">{alertStats.unresolved}</div>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-100 dark:border-green-800">
            <div className="text-xs font-bold text-green-600 dark:text-green-400 uppercase mb-1">Resueltas</div>
            <div className="text-3xl font-bold text-green-700 dark:text-green-300">{alertStats.resolved}</div>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800">
            <div className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase mb-1">Hoy</div>
            <div className="text-3xl font-bold text-blue-700 dark:text-blue-300">{alertStats.today}</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Filter size={18} className="text-gray-500" />
            <h3 className="font-bold text-gray-800 dark:text-gray-200">Filtros</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Estado</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-green-500"
              >
                <option>Todos</option>
                <option>Sin Resolver</option>
                <option>Resueltos</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Condición</label>
              <select
                value={filterCondition}
                onChange={(e) => setFilterCondition(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-green-500"
              >
                <option>Todas</option>
                <option>Crítico</option>
                <option>Advertencia</option>
                <option>Normal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Fecha Inicio</label>
              <div className="relative">
                <input
                  type="date"
                  value={filterDateStart}
                  onChange={(e) => setFilterDateStart(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-green-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Fecha Fin</label>
              <div className="relative">
                <input
                  type="date"
                  value={filterDateEnd}
                  onChange={(e) => setFilterDateEnd(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-green-500"
                />
              </div>
            </div>
          </div>

          <div className="mt-4">
            <button
              onClick={handleResetFilters}
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <RefreshCcw size={14} />
              <span>Limpiar Filtros</span>
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700 px-6 py-4">
            <h3 className="font-bold text-gray-800 dark:text-gray-200 text-base">Alertas ({filteredAlerts.length})</h3>
          </div>
          <div className="p-4 space-y-3">
            {filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className={clsx(
                  "border rounded-lg p-4 transition-all hover:shadow-sm",
                  alert.status === 'unresolved'
                    ? "border-yellow-400 bg-yellow-50 dark:bg-yellow-900/10 dark:border-yellow-600"
                    : "border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-700"
                )}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={clsx(
                        "text-[10px] font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1",
                        alert.status === 'unresolved'
                          ? "bg-yellow-400 text-yellow-900 dark:bg-yellow-700 dark:text-yellow-100"
                          : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600"
                      )}>
                        {alert.status === 'unresolved' ? <AlertTriangle size={10} /> : <CheckCircle size={10} />}
                        {alert.type === 'warning' ? 'WARNING' : 'NORMAL'}
                      </span>
                      {alert.location && (
                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{alert.location}</span>
                      )}
                    </div>
                    <p className={clsx("text-sm", alert.status === 'unresolved' ? "text-gray-900 dark:text-gray-100" : "text-gray-500 dark:text-gray-400")}>
                      Parámetro <span className="font-semibold">"{alert.param}"</span> {alert.message}
                    </p>
                    <div className="text-xs text-gray-500 dark:text-gray-400 flex gap-4">
                      <span>Valor: <span className="font-mono">{alert.date}</span></span>
                      {alert.status === 'resolved' && (
                        <span className="text-green-600 dark:text-green-400">Resuelta: {alert.resolvedAt || 'Ahora'}</span>
                      )}
                    </div>
                  </div>

                  {alert.status === 'unresolved' && (
                    <button
                      onClick={() => handleResolveAlert(alert.id)}
                      className="flex items-center justify-center space-x-1 px-4 py-1.5 border border-green-500 text-green-600 dark:text-green-400 rounded-md text-xs font-bold hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors self-start md:self-center w-full md:w-auto"
                    >
                      <CheckCircle size={14} />
                      <span>Resolver</span>
                    </button>
                  )}
                </div>
              </div>
            ))}

            <div className="text-center pt-4 text-xs text-gray-400">
              {filteredAlerts.length === 0 ? "No hay alertas disponibles" : "No hay más alertas"}
            </div>
          </div>
        </div>

      </div>
          )}
      {currentView === 'dashboard' && (
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">

        {alertWidgetState === 'open' && (
        <div className="mb-4 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-orange-200 dark:border-orange-800 overflow-hidden transform transition-all duration-200 origin-bottom-right animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-orange-50 dark:bg-orange-900/20 border-b border-orange-100 dark:border-orange-800 px-4 py-2 flex justify-between items-center">
            <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
              <div className="relative">
                <AlertTriangle size={18} className="fill-orange-100" />
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-red-500 text-[8px] text-white">
                  {alertStats.unresolved}
                </span>
              </div>
              <h3 className="font-bold text-sm">Alertas ({alertStats.total})</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setAlertWidgetState('minimized')}
              className="p-1 hover:bg-orange-100 dark:hover:bg-orange-900/30 rounded text-orange-400 hover:text-orange-600 transition-colors"
              title="Minimizar"
            >
              <ChevronDown size={18} />
            </button>
            <button
              onClick={() => setAlertWidgetState('closed')}
              className="p-1 hover:bg-orange-100 dark:hover:bg-orange-900/30 rounded text-orange-400 hover:text-orange-600 transition-colors"
              title="Cerrar"
            >
              <XCircle size={16} />
            </button>
          </div>
        </div>
        <div className="max-h-96 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {alerts.filter(a => a.status === 'unresolved').map((alert) => (
          <div key={alert.id} className="border border-yellow-200 bg-yellow-50/30 dark:bg-yellow-900/5 rounded-lg p-3 text-xs shadow-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <AlertTriangle size={14} className="text-yellow-600 dark:text-yellow-500" />
              <span className="bg-yellow-200 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">
                WARN
              </span>
              {alert.location && (
              <span className="text-[10px] font-semibold text-gray-400 ml-auto truncate max-w-[80px]">{alert.location}</span>
              )}
            </div>
            <div className="text-gray-700 dark:text-gray-300 font-medium leading-tight">
              Parámetro "{alert.param}" {alert.message}
            </div>
            <div className="text-gray-400 mt-2 text-[10px] font-mono">
              {alert.date.split(' ')[1].substring(0, 5)}
            </div>
          </div>
        ))}
        </div>
    </div>
  )
}

{alertWidgetState === 'minimized' && (
  <button
    onClick={() => setAlertWidgetState('open')}
    className="w-8 h-8 bg-orange-50 border border-orange-400 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-105 flex items-center justify-center p-0"
    title="Ver Alertas"
  >
    <div className="relative">
      <AlertTriangle size={24} className="text-orange-500 stroke-[1.5]" />
      <span className="absolute -top-2 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm border border-white">
        {alertStats.unresolved}
      </span>
    </div>
  </button>
)
}

{alertWidgetState === 'closed' && (
  <button
    onClick={() => setAlertWidgetState('open')}
    className="w-8 h-8 rounded-full shadow-lg transition-all duration-200 flex items-center justify-center bg-orange-500 text-white hover:bg-orange-600 hover:scale-110 p-0"
    title="Alertas"
  >
    <div className="relative">
      <Bell size={24} />
      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm border border-orange-500">
        {alertStats.unresolved}
      </span>
    </div>
  </button>
)
}        
            </div >
          )}        
        </div>
                    </div >
                  </div >
              );
};

export default ClientDetail;
