/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo } from 'react';
import { format, subDays, startOfWeek, getWeek, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { Loader2, Calendar } from 'lucide-react';
// Using global hook if available, or just axios. FuelByDate uses useFetchData.
// useFetchData is in ../../hooks/useGlobalQueryV2
import { useFetchData } from '../../hooks/useGlobalQueryV2';

// Types (inferred from FuelByDate)
interface ResumeItem {
  Grouping: string;
  fuel: number;
  distance_m: number;
  engineHour: number;
}

interface ORFResume {
  date: string;
  resumeData: ResumeItem[];
}

type MetricType = 'fuel' | 'efficiency' | 'distance' | 'hours';

const METRIC_LABELS: Record<MetricType, string> = {
  fuel: 'Consumo (Gal)',
  efficiency: 'Eficiencia (Gal/h)',
  distance: 'Distancia (km)',
  hours: 'Horas Motor (h)'
};

const METRIC_COLORS: Record<MetricType, string> = {
  fuel: '#3b82f6',      // Blue
  efficiency: '#10b981', // Emerald
  distance: '#f59e0b',   // Amber
  hours: '#8b5cf6'       // Violet
};

const getChartOptions = (title: string, categories: string[], series: any[], leftTitle: string, rightTitle: string): Highcharts.Options => ({
  chart: { type: 'column', backgroundColor: 'transparent', height: 350 },
  title: { text: title, align: 'left', style: { fontSize: '16px', fontWeight: 'bold' } },
  xAxis: { categories, crosshair: true },
  yAxis: [
    { title: { text: leftTitle }, opposite: false },
    { title: { text: rightTitle }, opposite: true }
  ],
  tooltip: { shared: true },
  plotOptions: { column: { borderRadius: 4 } },
  credits: { enabled: false },
  series
});

const TemporalSummary = () => {
  const [filters, setFilters] = useState({
    startDate: subDays(new Date(), 30),
    endDate: new Date(),
    unit: 'all' // Client-side filter
  });

  const [metrics, setMetrics] = useState<{ left: MetricType, right: MetricType }>({
    left: 'fuel',
    right: 'efficiency'
  });

  // Query Params
  const queryParams = `start=${format(filters.startDate, "yyyy-MM-dd")}&end=${format(filters.endDate, "yyyy-MM-dd")}`;

  const { data, isFetching } = useFetchData<ORFResume[]>(
    "temporal-summary",
    "wialon/resume-group-dates",
    queryParams
  );

  // Extract Units for Filter
  const availableUnits = useMemo(() => {
    if (!data) return [];
    const units = new Set<string>();
    data.forEach(d => {
      d.resumeData.forEach(r => units.add(r.Grouping));
    });
    return Array.from(units).sort();
  }, [data]);

  const aggregations = useMemo(() => {
    if (!data || data.length === 0) return null;

    const createBucket = (order: number) => ({
      cons: 0,
      hours: 0,
      dist: 0,
      order
    });

    const dayMap: Record<string, ReturnType<typeof createBucket>> = {};
    const weekMap: Record<string, ReturnType<typeof createBucket>> = {};
    const monthMap: Record<string, ReturnType<typeof createBucket>> = {};

    data.forEach(item => {
      // Parse Date (YYYY-MM-DDT...)
      const d = parseISO(item.date);

      let dailyCons = 0;
      let dailyHours = 0;
      let dailyDist = 0;

      item.resumeData.forEach(r => {
        if (filters.unit !== 'all' && r.Grouping !== filters.unit) return;

        dailyCons += (r.fuel || 0);
        dailyHours += (r.engineHour || 0); // Assuming already hours as per FuelByDate analysis
        dailyDist += (r.distance_m || 0);
      });

      if (dailyCons === 0 && dailyHours === 0 && dailyDist === 0) return;

      const dateStr = format(d, 'yyyy-MM-dd');
      const weekStr = `Sem ${getWeek(d)} - ${format(startOfWeek(d), 'MMM')}`;
      const monthStr = format(d, 'MMMM yyyy', { locale: es });

      // Daily
      if (!dayMap[dateStr]) dayMap[dateStr] = createBucket(d.getTime());
      dayMap[dateStr].cons += dailyCons;
      dayMap[dateStr].hours += dailyHours;
      dayMap[dateStr].dist += dailyDist;

      // Weekly
      if (!weekMap[weekStr]) weekMap[weekStr] = createBucket(d.getTime());
      weekMap[weekStr].cons += dailyCons;
      weekMap[weekStr].hours += dailyHours;
      weekMap[weekStr].dist += dailyDist;

      // Monthly
      if (!monthMap[monthStr]) monthMap[monthStr] = createBucket(d.getTime());
      monthMap[monthStr].cons += dailyCons;
      monthMap[monthStr].hours += dailyHours;
      monthMap[monthStr].dist += dailyDist;
    });

    const getMetricValue = (bucket: ReturnType<typeof createBucket>, metric: MetricType) => {
      switch (metric) {
        case 'fuel': return parseFloat(bucket.cons.toFixed(2));
        case 'distance': return parseFloat((bucket.dist / 1000).toFixed(2)); // km
        case 'hours': return parseFloat(bucket.hours.toFixed(2));
        case 'efficiency':
          return bucket.hours > 0 ? parseFloat((bucket.cons / bucket.hours).toFixed(2)) : 0;
      }
    };

    const formatSeries = (map: Record<string, ReturnType<typeof createBucket>>) => {
      const keys = Object.keys(map).sort((a, b) => map[a].order - map[b].order);

      const leftData = keys.map(k => getMetricValue(map[k], metrics.left));
      const rightData = keys.map(k => getMetricValue(map[k], metrics.right));

      return {
        categories: keys,
        series: [
          {
            name: METRIC_LABELS[metrics.left],
            type: 'column',
            data: leftData,
            yAxis: 0,
            color: METRIC_COLORS[metrics.left]
          },
          {
            name: METRIC_LABELS[metrics.right],
            type: 'spline',
            data: rightData,
            yAxis: 1,
            color: METRIC_COLORS[metrics.right]
          }
        ]
      };
    };

    return {
      daily: formatSeries(dayMap),
      weekly: formatSeries(weekMap),
      monthly: formatSeries(monthMap)
    };
  }, [data, filters.unit, metrics.left, metrics.right]);

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="bg-white p-4 rounded-xl shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-end md:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Resumen Temporal</h1>
          <p className="text-slate-500 text-sm">Análisis de consumo y eficiencia por fecha</p>
        </div>

        <div className="flex flex-wrap gap-4 items-center bg-slate-50 p-3 rounded-lg border border-slate-200">

          <div className="flex flex-col gap-1 border-r border-slate-300 pr-4 mr-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ejes</span>
            <div className="flex gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-semibold text-slate-500">Eje Izquierdo (Barras)</label>
                <select
                  className="bg-white border text-xs rounded px-2 py-1.5 w-32 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={metrics.left}
                  onChange={e => setMetrics(m => ({ ...m, left: e.target.value as MetricType }))}
                >
                  {Object.entries(METRIC_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-semibold text-slate-500">Eje Derecho (Línea)</label>
                <select
                  className="bg-white border text-xs rounded px-2 py-1.5 w-32 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={metrics.right}
                  onChange={e => setMetrics(m => ({ ...m, right: e.target.value as MetricType }))}
                >
                  {Object.entries(METRIC_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Unit Selector */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Unidad</label>
            <select
              className="bg-white border text-sm rounded px-3 py-1.5 w-32 focus:ring-2 focus:ring-blue-500 outline-none"
              value={filters.unit}
              onChange={e => setFilters({ ...filters, unit: e.target.value })}
            >
              <option value="all">Todas</option>
              {availableUnits.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Desde</label>
            <input
              type="date"
              className="bg-white border text-sm rounded px-3 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
              value={format(filters.startDate, 'yyyy-MM-dd')}
              onChange={e => setFilters({ ...filters, startDate: parseISO(e.target.value) })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Hasta</label>
            <input
              type="date"
              className="bg-white border text-sm rounded px-3 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
              value={format(filters.endDate, 'yyyy-MM-dd')}
              onChange={e => setFilters({ ...filters, endDate: parseISO(e.target.value) })}
            />
          </div>
        </div>
      </div>

      {isFetching && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin w-10 h-10 text-blue-500" />
        </div>
      )}

      {!isFetching && aggregations && (
        <div className="grid grid-cols-1 gap-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <HighchartsReact highcharts={Highcharts} options={getChartOptions('Resumen Diario', aggregations.daily.categories, aggregations.daily.series, METRIC_LABELS[metrics.left], METRIC_LABELS[metrics.right])} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
              <HighchartsReact highcharts={Highcharts} options={getChartOptions('Resumen Semanal', aggregations.weekly.categories, aggregations.weekly.series, METRIC_LABELS[metrics.left], METRIC_LABELS[metrics.right])} />
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
              <HighchartsReact highcharts={Highcharts} options={getChartOptions('Resumen Mensual', aggregations.monthly.categories, aggregations.monthly.series, METRIC_LABELS[metrics.left], METRIC_LABELS[metrics.right])} />
            </div>
          </div>
        </div>
      )}


      {!isFetching && (!data || data.length === 0) && (
        <div className="text-center py-20 text-slate-400">
          <Calendar className="w-16 h-16 mx-auto mb-4 opacity-20" />
          <p>No hay datos disponibles en el rango seleccionado.</p>
        </div>
      )}
    </div>
  )
}

export default TemporalSummary;
