/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useMemo, useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { Download, Search, Gauge, Droplets, Fuel, Clock, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface GeofenceDataTableProps {
  data: any[];
  selectedField: 'speed' | 'caudalFlow' | 'consumption';
  geofenceName?: string;
}

export const GeofenceDataTable: React.FC<GeofenceDataTableProps> = ({
  data,
  selectedField,
  geofenceName = 'Geocerca'
}) => {
  const [sortConfig, setSortConfig] = useState<{
    field: string;
    direction: 'asc' | 'desc';
  } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const filteredData = useMemo(() => {
    return data;
  }, [data]);

  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aValue = a[sortConfig.field];
      const bValue = b[sortConfig.field];

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [filteredData, sortConfig]);

  const totalPages = Math.ceil(sortedData.length / pageSize);
  const currentData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  // Reset page when search or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [sortConfig, pageSize]);

  // Calcular estadísticas resumidas
  const summaryStats = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        avgSpeed: 0,
        avgCaudal: 0,
        totalFuelConsumption: 0,
        totalPoints: 0,
        uniqueUnits: 0,
        stayDuration: 0,
        stayDurationFormatted: '0h 0m'
      };
    }

    const speeds = filteredData.map(item => item.speed || 0);
    const caudals = filteredData.map(item => item.caudalFlow || 0);
    const uniqueUnits = new Set(filteredData.map(item => item.unit)).size;

    let totalFuelConsumption = 0;
    const sortedByTime = [...filteredData].sort((a, b) =>
      new Date(a.datetime).getTime() - new Date(b.datetime).getTime()
    );

    for (let i = 0; i < sortedByTime.length - 1; i++) {
      const currentPoint = sortedByTime[i];
      const nextPoint = sortedByTime[i + 1];
      const timeDiffHours = (new Date(nextPoint.datetime).getTime() - new Date(currentPoint.datetime).getTime()) / (1000 * 60 * 60);
      if (timeDiffHours <= 2 && timeDiffHours > 0) {
        const avgCaudalForInterval = (currentPoint.caudalFlow + nextPoint.caudalFlow) / 2;
        totalFuelConsumption += avgCaudalForInterval * timeDiffHours;
      }
    }

    if (totalFuelConsumption === 0 && filteredData.length > 0) {
      const estimatedIntervalHours = 5 / 60;
      const avgCaudal = caudals.reduce((a, b) => a + b, 0) / caudals.length;
      totalFuelConsumption = avgCaudal * estimatedIntervalHours * filteredData.length;
    }

    const timestamps = sortedByTime.map(item => new Date(item.datetime).getTime());
    const firstTimestamp = Math.min(...timestamps);
    const lastTimestamp = Math.max(...timestamps);
    const stayDurationMs = lastTimestamp - firstTimestamp;
    const stayDurationHours = stayDurationMs / (1000 * 60 * 60);

    const formatDuration = (hours: number) => {
      const totalMinutes = Math.round(hours * 60);
      const displayHours = Math.floor(totalMinutes / 60);
      const displayMinutes = totalMinutes % 60;
      return `${displayHours}h ${displayMinutes}m`;
    };

    return {
      avgSpeed: speeds.reduce((a, b) => a + b, 0) / speeds.length,
      avgCaudal: caudals.reduce((a, b) => a + b, 0) / caudals.length,
      totalFuelConsumption: totalFuelConsumption,
      totalPoints: filteredData.length,
      uniqueUnits,
      stayDuration: stayDurationHours,
      stayDurationFormatted: formatDuration(stayDurationHours)
    };
  }, [filteredData]);

  const handleSort = (field: string) => {
    setSortConfig(current => {
      if (!current || current.field !== field) {
        return { field, direction: 'asc' };
      }
      if (current.direction === 'asc') {
        return { field, direction: 'desc' };
      }
      return null;
    });
  };

  const exportToCSV = () => {
    const summaryRows = [
      '=== RESUMEN DE ESTADÍSTICAS ===',
      `Geocerca,${geofenceName}`,
      `Velocidad Promedio (km/h),${summaryStats.avgSpeed.toFixed(2)}`,
      `Caudal Promedio (gal/h),${summaryStats.avgCaudal.toFixed(2)}`,
      `Consumo Total Estimado (gal),${summaryStats.totalFuelConsumption.toFixed(2)}`,
      `Tiempo de Estadía,${summaryStats.stayDurationFormatted}`,
      `Unidades Únicas,${summaryStats.uniqueUnits}`,
      `Total de Puntos,${summaryStats.totalPoints}`,
      '',
      '=== DATOS DETALLADOS ==='
    ];

    const headers = ['Unidad', 'Velocidad (km/h)', 'Caudal (gal/h)', 'Estado', 'Fecha', 'Coordenadas'];
    const csvData = [
      ...summaryRows,
      headers.join(','),
      ...sortedData.map(item => [
        item.unit,
        item.speed,
        item.caudalFlow,
        item.loadStatus === 'full' ? 'Viaje Lleno' : 'Viaje Vacío',
        format(parseISO(item.datetime.replace('Z', '')), "dd-MM-yyyy HH:mm:ss"),
        `"${item.y.toFixed(6)}, ${item.x.toFixed(6)}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `datos_${geofenceName}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
  };

  const getSortIcon = (field: string) => {
    if (!sortConfig || sortConfig.field !== field) return '↕️';
    return sortConfig.direction === 'asc' ? '↑' : '↓';
  };

  const getFieldValue = (item: any) => {
    if (selectedField === 'speed') return `${item.speed} km/h`;
    if (selectedField === 'consumption') return `${Number(item.computedValue || 0).toFixed(2)} gal/h`;
    return `${item.caudalFlow} gal/h`;
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Resumen de estadísticas */}
      <div className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-gray-200 p-3">
        <h3 className="text-[11px] font-bold text-gray-800 mb-2 flex items-center gap-2 uppercase tracking-tight">
          📊 Resumen de Datos - {geofenceName}
        </h3>
        <div className="grid grid-cols-5 gap-2">
          <div className="bg-white rounded-lg p-2 shadow-sm border border-blue-200">
            <div className="flex items-center gap-2 mb-1">
              <Gauge className="w-4 h-4 text-blue-600" />
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Vel. Promedio</span>
            </div>
            <div className="text-lg font-black text-blue-900">
              {summaryStats.avgSpeed.toFixed(1)} <span className="text-xs text-blue-400 font-normal">km/h</span>
            </div>
          </div>

          <div className="bg-white rounded-lg p-3 shadow-sm border border-emerald-200">
            <div className="flex items-center gap-2 mb-1">
              <Droplets className="w-4 h-4 text-emerald-600" />
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Caudal Prom.</span>
            </div>
            <div className="text-lg font-black text-emerald-900">
              {summaryStats.avgCaudal.toFixed(1)} <span className="text-xs text-emerald-400 font-normal">gal/h</span>
            </div>
          </div>

          <div className="bg-white rounded-lg p-3 shadow-sm border border-amber-200">
            <div className="flex items-center gap-2 mb-1">
              <Fuel className="w-4 h-4 text-amber-600" />
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Consumo Total</span>
            </div>
            <div className="text-lg font-black text-amber-900">
              {summaryStats.totalFuelConsumption.toFixed(1)} <span className="text-xs text-amber-400 font-normal">gal</span>
            </div>
          </div>

          <div className="bg-white rounded-lg p-3 shadow-sm border border-indigo-200">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Estadía</span>
            </div>
            <div className="text-lg font-black text-indigo-900">
              {summaryStats.stayDurationFormatted}
            </div>
          </div>

          <div className="bg-white rounded-lg p-3 shadow-sm border border-purple-200">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm">🚛</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Unidades / Puntos</span>
            </div>
            <div className="text-lg font-black text-purple-900">
              {summaryStats.uniqueUnits} <span className="text-xs text-purple-400 font-normal">/ {summaryStats.totalPoints}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Controles */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-4">
          <span className="text-xs font-bold text-gray-400 uppercase">
            Total de {data.length} registros
          </span>
        </div>

        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 bg-[#111827] text-white rounded-lg hover:bg-gray-800 transition-all text-xs font-bold uppercase tracking-widest shadow-lg shadow-gray-200 active:scale-95"
        >
          <Download className="w-3.5 h-3.5" />
          Exportar CSV
        </button>
      </div>

      {/* Tabla */}
      <div className="flex-1 overflow-auto border-b border-gray-200">
        <table className="w-full text-xs">
          <thead className="bg-[#111827] text-white sticky top-0 z-10 transition-all">
            <tr>
              <th
                className="px-4 py-3 text-left font-bold uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('unit')}
              >
                Unidad {getSortIcon('unit')}
              </th>
              <th
                className="px-4 py-3 text-left font-bold uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('speed')}
              >
                Velocidad {getSortIcon('speed')}
              </th>
              <th
                className="px-4 py-3 text-left font-bold uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('caudalFlow')}
              >
                Caudal {getSortIcon('caudalFlow')}
              </th>
              <th
                className="px-4 py-3 text-left font-bold uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('loadStatus')}
              >
                Estado {getSortIcon('loadStatus')}
              </th>
              <th
                className="px-4 py-3 text-left font-bold uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('datetime')}
              >
                Fecha {getSortIcon('datetime')}
              </th>
              <th className="px-4 py-3 text-left font-bold uppercase tracking-wider">
                Coordenadas
              </th>
              <th
                className="px-4 py-3 text-left font-bold uppercase tracking-wider"
                style={{ backgroundColor: selectedField === 'speed' ? '#1E40AF' : selectedField === 'consumption' ? '#BE185D' : '#D97706' }}
              >
                {selectedField === 'speed' ? 'Velocidad' : selectedField === 'consumption' ? 'Consumo' : 'Caudal'}
                <span className="text-[9px] opacity-70 ml-1">(Métrica)</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {currentData.map((item, index) => (
              <tr
                key={`${item.unit}-${item.datetime}-${index}`}
                className={`hover:bg-blue-50/30 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                  }`}
              >
                <td className="px-4 py-1.5 font-semibold text-gray-900 border-l-4 border-transparent hover:border-blue-500 transition-all">
                  {item.unit}
                </td>
                <td className="px-4 py-1.5 text-gray-700">
                  <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-800">{item.speed} km/h</span>
                </td>
                <td className="px-4 py-1.5 text-gray-700 font-medium">
                  {item.caudalFlow} gal/h
                </td>
                <td className="px-4 py-1.5">
                  <span className={`px-2 py-0.5 rounded inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-tight ${item.loadStatus === 'full'
                    ? 'bg-green-100 text-green-800 border border-green-200'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${item.loadStatus === 'full' ? 'bg-green-500' : 'bg-amber-500'}`} />
                    {item.loadStatus === 'full' ? 'Lleno' : 'Vacío'}
                  </span>
                </td>
                <td className="px-4 py-1.5 text-gray-600">
                  {format(parseISO(item.datetime.replace('Z', '')), "dd-MM-yyyy HH:mm:ss")}
                </td>
                <td className="px-4 py-1.5 text-gray-500 font-mono text-[10px] bg-gray-50/30">
                  {item.y.toFixed(6)}, {item.x.toFixed(6)}
                </td>
                <td
                  className="px-4 py-1.5 font-bold border-r-4 border-transparent"
                  style={{
                    color: selectedField === 'speed' ? '#1e40af' : selectedField === 'consumption' ? '#BE185D' : '#d97706',
                    backgroundColor: selectedField === 'speed' ? 'rgba(219, 234, 254, 0.3)' : selectedField === 'consumption' ? 'rgba(251, 207, 232, 0.3)' : 'rgba(254, 243, 199, 0.3)'
                  }}
                >
                  {getFieldValue(item)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {currentData.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 bg-gray-50">
            <Search className="w-12 h-12 text-gray-300 mb-2" />
            <p className="text-gray-500 font-medium italic">No se encontraron datos para mostrar</p>
          </div>
        )}
      </div>

      {/* Footer con Paginación */}
      <div className="p-2 px-4 bg-white flex items-center justify-between border-t border-gray-100 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Mostrar</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-gray-50 border border-gray-300 rounded px-2 py-1 text-xs text-gray-700 focus:outline-none focus:border-blue-500 transition-all font-semibold"
            >
              {[15, 50, 100, 250, 500].map(size => (
                <option key={size} value={size}>{size} filas</option>
              ))}
            </select>
          </div>
          <span className="text-xs text-gray-400">
            Mostrando <span className="text-gray-900 font-bold">{Math.min(filteredData.length, (currentPage - 1) * pageSize + 1)}-{Math.min(filteredData.length, currentPage * pageSize)}</span> de <span className="text-gray-900 font-bold">{filteredData.length}</span> registros
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 transition-colors"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-4 py-1.5 bg-gray-50 rounded mx-2 border border-gray-200">
            <span className="text-xs font-bold text-gray-700">
              Página {currentPage} de {totalPages || 1}
            </span>
          </div>

          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages || totalPages === 0}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 transition-colors"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};