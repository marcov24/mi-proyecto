
import React from 'react';
import type { ZoneCluster } from '../../utils/analytics';
import { Layers, ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import { format, parseISO, addMinutes } from 'date-fns';

interface HeatmapAnalyticsStatsProps {
  zones: ZoneCluster[];
  visualField: string;
  onZoneClick: (zone: ZoneCluster) => void;
}

export const HeatmapAnalyticsStats: React.FC<HeatmapAnalyticsStatsProps> = ({
  zones,
  visualField,
  onZoneClick
}) => {
  const openGpsReport = (stay: any) => {
    // Correct timezone offset for date/time params
    const entryDate = addMinutes(parseISO(stay.entryTime), parseISO(stay.entryTime).getTimezoneOffset());
    const exitDate = addMinutes(parseISO(stay.exitTime), parseISO(stay.exitTime).getTimezoneOffset());

    const dateStr = format(entryDate, 'yyyy-MM-dd');
    const startTimeStr = format(entryDate, 'HH:mm:ss');
    const endTimeStr = format(exitDate, 'HH:mm:ss');

    // Encode params
    const params = new URLSearchParams({
      unit: stay.unit,
      date: dateStr,
      startTime: startTimeStr,
      endTime: endTimeStr
    });

    window.open(`/dashboard/gps-report?${params.toString()}`, '_blank');
  };

  const [activeTab, setActiveTab] = React.useState<'bottleneck' | 'consumption'>('bottleneck');
  const [expandedZoneId, setExpandedZoneId] = React.useState<string | null>(null);

  const toggleExpand = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setExpandedZoneId(expandedZoneId === id ? null : id);
  };

  const bottlenecks = zones.filter(z => z.type === 'bottleneck');
  const consumptionZones = zones.filter(z => z.type === 'consumption');

  // Auto-switch tab if only one type is present (simple heuristic)
  React.useEffect(() => {
    if (bottlenecks.length === 0 && consumptionZones.length > 0) {
      setActiveTab('consumption');
    } else if (bottlenecks.length > 0 && consumptionZones.length === 0) {
      setActiveTab('bottleneck');
    }
  }, [bottlenecks.length, consumptionZones.length]);

  const activePoints = activeTab === 'bottleneck' ? bottlenecks : consumptionZones;

  return (
    <div className="absolute top-2 right-2 w-[500px] bg-black/90 backdrop-blur-sm rounded-lg shadow-xl border border-zinc-700 z-[10] flex flex-col max-h-[80vh]">

      {/* Header & Tabs */}
      <div className="flex flex-col border-b border-zinc-700 bg-zinc-800/50 rounded-t-lg">
        <div className="py-2 px-4 text-xs font-bold uppercase text-zinc-400 flex items-center justify-between">
          <span>Resultados de Análisis</span>
          <Layers className="w-3 h-3" />
        </div>
        <div className="flex">
          <button
            onClick={() => setActiveTab('bottleneck')}
            className={`flex-1 py-2 text-xs font-medium transition-colors border-b-2 ${activeTab === 'bottleneck'
              ? 'border-orange-500 text-orange-400 bg-orange-500/10'
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
          >
            Cuellos ({bottlenecks.length})
          </button>
          <button
            onClick={() => setActiveTab('consumption')}
            className={`flex-1 py-2 text-xs font-medium transition-colors border-b-2 ${activeTab === 'consumption'
              ? 'border-red-500 text-red-400 bg-red-500/10'
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
          >
            Consumo ({consumptionZones.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="overflow-y-auto flex-1 p-0 scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent">
        <div className="min-w-full">
          {activePoints.length === 0 ? (
            <div className="p-8 text-center text-zinc-500 text-xs">
              No se han detectado zonas de {activeTab === 'bottleneck' ? 'cuello de botella' : 'alto consumo'} con los filtros actuales.
            </div>
          ) : (
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-800/80 sticky top-0 z-10">
                <tr>
                  <th className="py-2 px-3 font-semibold text-zinc-400">Zona</th>
                  <th className="py-2 px-3 font-semibold text-zinc-400">Unds.</th>
                  <th className="py-2 px-3 font-semibold text-zinc-400 text-right">
                    {visualField === 'caudalFlow' || activeTab === 'consumption' ? 'Combust.' : 'Veloc.'}
                  </th>
                  <th className="py-2 px-3 font-semibold text-zinc-400 text-right">Cons. T.</th>
                  <th className="py-2 px-3 font-semibold text-zinc-400 text-right">Dur. T.</th>
                  <th className="py-2 px-3 font-semibold text-zinc-400 text-right">Dur. Prom.</th>
                  <th className="py-2 px-3 font-semibold text-zinc-400 text-right">Cons. Prom.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {activePoints.map((zone, idx) => (
                  <React.Fragment key={zone.id}>
                    <tr
                      className="hover:bg-zinc-700/50 transition-colors cursor-pointer group"
                      onClick={() => onZoneClick(zone)}
                    >
                      <td className={`py-2 px-3 font-medium transition-colors flex items-center gap-2 ${activeTab === 'bottleneck' ? 'text-orange-200 group-hover:text-orange-400' : 'text-red-200 group-hover:text-red-400'}`}>
                        <button
                          onClick={(e) => toggleExpand(e, zone.id)}
                          className="p-1 hover:bg-zinc-600 rounded"
                        >
                          {expandedZoneId === zone.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                        #{idx + 1}
                      </td>
                      <td className="py-2 px-3 text-zinc-400">{zone.units}</td>
                      <td className="py-2 px-3 text-right font-mono text-zinc-300">
                        {zone.avgValue.toFixed(1)} <span className="text-[10px] text-zinc-500">{activeTab === 'consumption' ? 'gal' : 'km/h'}</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-zinc-300">
                        {zone.totalConsumption.toFixed(0)} <span className="text-[10px] text-zinc-500">gal</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-zinc-300">
                        {Math.round(zone.totalDuration)} <span className="text-[10px] text-zinc-500">min</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-zinc-300">
                        {Math.round(zone.avgDuration)} <span className="text-[10px] text-zinc-500">min</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-zinc-300">
                        {zone.avgConsumption.toFixed(1)} <span className="text-[10px] text-zinc-500">gal</span>
                      </td>
                    </tr>
                    {expandedZoneId === zone.id && (
                      <tr>
                        <td colSpan={7} className="bg-zinc-900/50 p-2">
                          <div className="max-h-60 overflow-y-auto">
                            <table className="w-full text-[10px] text-zinc-400">
                              <thead>
                                <tr className="border-b border-zinc-700 text-zinc-500">
                                  <th className="py-1 px-2 text-left">Unidad</th>
                                  <th className="py-1 px-2 text-left">Entrada</th>
                                  <th className="py-1 px-2 text-left">Salida</th>
                                  <th className="py-1 px-2 text-right">Duración</th>
                                  <th className="py-1 px-2 text-right">Consumo</th>
                                  <th className="py-1 px-2 text-center">Acción</th>
                                </tr>
                              </thead>
                              <tbody>
                                {zone.stays.map((stay, sIdx) => (
                                  <tr key={sIdx} className="hover:bg-zinc-800/50">
                                    <td className="py-1 px-2 font-medium text-zinc-300">{stay.unit}</td>
                                    <td className="py-1 px-2">{format(addMinutes(parseISO(stay.entryTime), parseISO(stay.entryTime).getTimezoneOffset()), 'HH:mm:ss')}</td>
                                    <td className="py-1 px-2">{format(addMinutes(parseISO(stay.exitTime), parseISO(stay.exitTime).getTimezoneOffset()), 'HH:mm:ss')}</td>
                                    <td className="py-1 px-2 text-right">{stay.durationMinutes.toFixed(1)} min</td>
                                    <td className="py-1 px-2 text-right">{stay.fuelConsumption.toFixed(2)} gal</td>
                                    <td className="py-1 px-2 text-center">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openGpsReport(stay);
                                        }}
                                        className="p-1 hover:bg-blue-500/20 hover:text-blue-400 rounded transition-colors text-zinc-500"
                                        title="Abrir reporte en nueva pestaña"
                                      >
                                        <ExternalLink size={12} />
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                                {zone.stays.length === 0 && (
                                  <tr>
                                    <td colSpan={7} className="text-center py-2 italic text-zinc-600">No details available</td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="p-2 border-t border-zinc-700 bg-zinc-900 text-[10px] text-zinc-500 text-center rounded-b-lg">
        * Tiempo aprox. calculado por permanencia continua.
      </div>
    </div>
  );
};
