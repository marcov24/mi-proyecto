import { useMemo } from 'react';

interface GeofenceSpeedSummaryProps {
  data: { hour: number; avgSpeed: number; count: number }[];
  totalRecords: number;
}

const GeofenceSpeedSummary = ({ data, totalRecords }: GeofenceSpeedSummaryProps) => {
  const summaryMetrics = useMemo(() => {
    if (data.length === 0) return null;

    // Calculate overall average speed (weighted by count)
    const totalSpeedSum = data.reduce((acc, curr) => acc + (curr.avgSpeed * curr.count), 0);
    const avgSpeed = totalSpeedSum / totalRecords;

    // Find max avg hourly speed
    const maxHourlySpeed = Math.max(...data.map(d => d.avgSpeed));

    // Find busiest hour (most records)
    const busiestHourData = data.reduce((prev, current) => (prev.count > current.count) ? prev : current, data[0]);

    // Find fastest hour
    const fastestHourData = data.reduce((prev, current) => (prev.avgSpeed > current.avgSpeed) ? prev : current, data[0]);


    return {
      avgSpeed: avgSpeed,
      maxHourlySpeed: maxHourlySpeed,
      busiestHour: busiestHourData.hour,
      busiestHourCount: busiestHourData.count,
      fastestHour: fastestHourData.hour,
      totalRecords: totalRecords
    };
  }, [data, totalRecords]);

  if (!summaryMetrics) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-4 pb-0 mb-6">
      <div className="bg-white p-3 rounded shadow border border-gray-100 flex flex-col items-center justify-center">
        <span className="text-gray-500 text-xs font-medium uppercase tracking-wider">Velocidad Promedio</span>
        <span className="text-lg font-bold text-blue-700">{summaryMetrics.avgSpeed.toFixed(1)} <span className="text-xs">km/h</span></span>
      </div>
      <div className="bg-white p-3 rounded shadow border border-gray-100 flex flex-col items-center justify-center">
        <span className="text-gray-500 text-xs font-medium uppercase tracking-wider">Máx. Vel. Horaria</span>
        <span className="text-lg font-bold text-red-600">{summaryMetrics.maxHourlySpeed.toFixed(1)} <span className="text-xs">km/h</span></span>
      </div>
      <div className="bg-white p-3 rounded shadow border border-gray-100 flex flex-col items-center justify-center">
        <span className="text-gray-500 text-xs font-medium uppercase tracking-wider">Hora Más Rápida</span>
        <span className="text-lg font-bold text-gray-800">{summaryMetrics.fastestHour}:00 <span className="text-xs text-gray-500">hrs</span></span>
      </div>
      <div className="bg-white p-3 rounded shadow border border-gray-100 flex flex-col items-center justify-center">
        <span className="text-gray-500 text-xs font-medium uppercase tracking-wider">Hora Más Tránsito</span>
        <span className="text-lg font-bold text-orange-600">{summaryMetrics.busiestHour}:00 <span className="text-xs text-gray-500">hrs</span></span>
      </div>
      <div className="bg-white p-3 rounded shadow border border-gray-100 flex flex-col items-center justify-center">
        <span className="text-gray-500 text-xs font-medium uppercase tracking-wider">Total Registros</span>
        <span className="text-lg font-bold text-gray-600">{summaryMetrics.totalRecords.toLocaleString()}</span>
      </div>
    </div>
  );
};

export default GeofenceSpeedSummary;
