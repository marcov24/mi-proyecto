/* eslint-disable @typescript-eslint/no-explicit-any */
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { useEffect, useMemo, useState } from "react";
import * as turf from "@turf/turf";
import type { ITruckTrackingData } from "../../types/tracking";
import { StatsSummary } from "./StatsSummary";
import { DataTableModal } from "./DataTableModal";
import { GeofenceDataTable } from "./GeofenceDataTable";
import { Eye, EyeOff, History, Table } from "lucide-react";
// import { ExportSelect } from "../ExportSelect";

type GeofenceStatsProps = {
  truckData: ITruckTrackingData[];
  geofences?: Array<{
    id: string;
    name: string;
    coords?: [number, number][];
    points?: Array<{ x: number; y: number; r: number }>;
    createdAt: Date;
    color: string;
    type?: string;
  }>;
  selectedGeofenceId?: string;
  compareField: string;
  selectedUnit: string;
  startDate: string;
  endDate: string;
};

const buildRanges = (min: number, max: number, bins = 20, selectedField: string) => {
  const step = (max - min) / bins;

  const roundValue = (value: number) =>
    selectedField === "speed"
      ? Math.round(value * 10) / 10
      : Math.round(value * 100) / 100;

  return Array.from({ length: bins }, (_, i) => {
    const rangeMin = min + step * i;
    const rangeMax = i === bins - 1 ? max : min + step * (i + 1);
    return {
      min: rangeMin,
      max: rangeMax,
      label:
        i === bins - 1
          ? `${roundValue(rangeMin)}+`
          : `${roundValue(rangeMin)}-${roundValue(rangeMax)}`,
    };
  });
};

export const GeofenceStats = ({
  truckData,
  geofences = [],
  selectedGeofenceId = "",
  compareField,
  selectedUnit,
  startDate,
  endDate,
}: GeofenceStatsProps) => {
  const [historialFiltered, setHistorialFiltered] = useState<any[]>([]);
  const [chartType, setChartType] = useState<"distribution" | "temporal">("temporal");
  const [selectedField, setSelectedField] = useState<"speed" | "caudalFlow" | "consumption">("caudalFlow");
  const [showChart, setShowChart] = useState(true);
  const [showHistory, setShowHistory] = useState(true);
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);

  // Obtener la geocerca seleccionada si existe
  const selectedGeofence = useMemo(() => {
    if (selectedGeofenceId) {
      const found = geofences.find(g => g.id === selectedGeofenceId);
      return found;
    }
    return null;
  }, [selectedGeofenceId, geofences]);

  const showNormalCurve = true;
  const field = useMemo(
    () => selectedField,
    [selectedField]
  );
  const metricConfig = useMemo(() => {
    switch (selectedField) {
      case "speed":
        return {
          title: "Distribución de Velocidad",
          xAxisLabel: "Velocidad",
          yAxisLabel: "Frecuencia",
          unit: "km/h",
        };
      case "consumption":
        return {
          title: "Distribución de Consumo Volumétrico",
          xAxisLabel: "Consumo Volumétrico",
          yAxisLabel: "Frecuencia",
          unit: "gal/h", // Rate
        };
      default:
        return {
          title: "Distribución de Caudal",
          xAxisLabel: "Caudal",
          yAxisLabel: "Frecuencia",
          unit: "gal/h",
        };
    }
  }, [selectedField]);

  useEffect(() => {
    if (compareField === 'speed' || compareField === 'caudalFlow' || compareField === 'consumption') {
      setSelectedField(compareField as any);
    }
  }, [compareField]);

  const geofenceGeometry = useMemo(() => {
    // Solo usar la geocerca seleccionada de la API, NO geocercas dibujadas localmente
    const selectedGeo = selectedGeofence;

    // Si no hay geocerca seleccionada, no mostrar estadísticas
    if (!selectedGeo) {
      return null;
    }

    // Mapear coordenadas desde points si no existe coords
    let coords = selectedGeo.coords;

    // Si no hay coords pero hay points, mapear desde points
    if ((!coords || coords.length === 0) && selectedGeo.points) {
      coords = selectedGeo.points.map((p: any) => [p.y, p.x]);
    }

    if (!coords || coords.length < 2) {
      return null;
    }

    // Si es una polyline, crear un buffer alrededor de la línea
    if (selectedGeo.type === 'polyline') {
      const lineCoords = coords.map(([lat, lng]) => [lng, lat]);
      const line = turf.lineString(lineCoords);
      // Crear buffer de 50 metros alrededor de la línea
      const geometry = turf.buffer(line, 0.05, { units: 'kilometers' });
      return geometry;
    }

    // Para polígonos (geocercas normales)
    if (coords.length < 3) {
      return null;
    }
    const geometry = turf.polygon([
      [
        ...coords.map(([lat, lng]) => [lng, lat]),
        [coords[0][1], coords[0][0]],
      ],
    ]);
    return geometry;
  }, [selectedGeofence, selectedGeofenceId, geofences]);

  const trucksInside = useMemo(() => {
    console.log('🔍 Calculando trucksInside:', {
      truckDataLength: truckData.length,
      hasGeofenceGeometry: !!geofenceGeometry,
      selectedUnit,
      geofenceGeometry: geofenceGeometry ? 'exists' : 'null'
    });

    if (!truckData.length || !geofenceGeometry) return [];

    const filtered = truckData.filter((truck) => {
      if (truck.x === 0 || truck.y === 0) return false;
      if (truck.unit !== selectedUnit && selectedUnit !== "all") return false;
      return turf.booleanPointInPolygon(
        turf.point([truck.x, truck.y]),
        geofenceGeometry
      );
    });

    console.log('🚛 Camiones dentro de geocerca:', {
      totalTrucks: truckData.length,
      trucksInside: filtered.length,
      selectedUnit,
      sampleTruck: truckData[0]
    });

    return filtered;
  }, [truckData, geofenceGeometry, selectedUnit]);

  // Process data to add volumetric rate if needed
  const processedData = useMemo(() => {
    if (trucksInside.length === 0) return [];

    // Sort for delta calculation
    const sorted = [...trucksInside].sort((a, b) => {
      if (a.unit !== b.unit) return a.unit.localeCompare(b.unit || "");
      return new Date(a.datetime).getTime() - new Date(b.datetime).getTime();
    });

    return sorted.map((p, i) => {
      let computedValue = 0;
      if (field === 'consumption') {
        const prev = sorted[i - 1];
        if (prev && prev.unit === p.unit) {
          const timeDiff = (new Date(p.datetime).getTime() - new Date(prev.datetime).getTime()) / 3600000; // Hours
          const fuelDiff = (p.fuelMotor || 0) - (prev.fuelMotor || 0);

          if (timeDiff > 0 && fuelDiff >= 0 && fuelDiff < 50) {
            computedValue = fuelDiff / timeDiff; // gal/h
          }
        }
      } else if (field === 'caudalFlow') {
        computedValue = p.caudalFlow || 0;
      } else {
        computedValue = p.speed || 0;
      }
      return { ...p, computedValue };
    });
  }, [trucksInside, field]);

  const { minValue, maxValue } = useMemo(() => {
    if (processedData.length === 0) return { minValue: 0, maxValue: 0 };
    const values = processedData.map((t) => t.computedValue);
    return {
      minValue: Math.min(...values),
      maxValue: Math.max(...values),
    };
  }, [processedData]);

  const histogramData = useMemo(() => {
    if (processedData.length === 0) return [];

    const ranges = buildRanges(minValue, maxValue, 20, selectedField);
    const histogram = ranges.map((range, index) => {
      const count = processedData.filter((t) => {
        const value = t.computedValue;
        return index === ranges.length - 1
          ? value >= range.min && value <= range.max
          : value >= range.min && value < range.max;
      }).length;

      return { range: range.label, count, percentage: 0 };
    });

    const total = histogram.reduce((sum, item) => sum + item.count, 0);
    return histogram.map((item) => ({
      ...item,
      percentage: total > 0 ? (item.count / total) * 100 : 0,
    }));
  }, [processedData, minValue, maxValue, selectedField]);

  const timeSeriesData = useMemo(() => {
    if (processedData.length === 0) return [];

    return processedData
      .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime())
      .map((point) => ({
        x: new Date(point.datetime).getTime(),
        y: point.computedValue,
        unit: point.unit,
        datetime: point.datetime,
        speed: point.speed,
        caudalFlow: point.caudalFlow,
        loadStatus: point.loadStatus
      }));
  }, [processedData]);

  const normalCurveData = useMemo(() => {
    if (!showNormalCurve || processedData.length === 0) return [];

    const values = processedData.map((t) => t.computedValue);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance =
      values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    const step = (maxValue - minValue) / 20;

    return histogramData.map((_, index) => {
      const midpoint = minValue + step * index + step / 2;
      const normalValue =
        (1 / (stdDev * Math.sqrt(2 * Math.PI))) *
        Math.exp(-0.5 * Math.pow((midpoint - mean) / stdDev, 2));
      return normalValue * processedData.length * step;
    });
  }, [showNormalCurve, histogramData, minValue, maxValue, processedData]);

  const stats = useMemo(() => {
    const values = processedData.map((t) => t.computedValue);
    const count = values.length;
    if (count === 0)
      return { count: 0, avg: 0, min: 0, max: 0, stdDev: 0, maxRange: "N/A" };

    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((a, b) => a + b, 0) / count;
    const variance =
      values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / count;
    const stdDev = Math.sqrt(variance);

    const maxCount = chartType === "distribution" ? Math.max(...histogramData.map((h) => h.count)) : 0;
    const maxRange = chartType === "distribution"
      ? histogramData.find((h) => h.count === maxCount)?.range || "---"
      : "---";

    const round2 = (num: number) => Math.round(num * 100) / 100;
    return {
      count,
      avg: round2(avg),
      min: round2(min),
      max: round2(max),
      stdDev: round2(stdDev),
      maxRange,
    };
  }, [processedData, chartType, histogramData]);

  const options: Highcharts.Options = useMemo(() => {
    if (chartType === "distribution") {
      const series: Highcharts.SeriesOptionsType[] = [
        {
          name: "Frecuencia",
          type: "column",
          data: histogramData.map((item) => ({
            y: item.count,
            percentage: item.percentage,
          })),
          color: selectedField === "speed" ? "#3B82F6" : "#10B981",
          yAxis: 0,
        },
      ];

      if (showNormalCurve && normalCurveData.length > 0) {
        series.push({
          name: "Distribución Normal",
          type: "spline",
          data: normalCurveData,
          color: "#EF4444",
          lineWidth: 3,
          marker: { enabled: false },
          yAxis: 1,
        });
      }

      return {
        chart: {
          type: "column",
          backgroundColor: "transparent",
          height: 300,
        },
        title: { text: "" },
        xAxis: {
          type: "category",
          categories: histogramData.map((item) => item.range),
          title: {
            text: `${metricConfig.xAxisLabel} (${metricConfig.unit})`,
            style: { color: "#ffffff90", fontSize: "0.7em", fontWeight: "bold" },
          },
          labels: {
            style: { fontSize: "9px", color: "#ffffff90" },
            rotation: -45,
          },
        },
        yAxis: [
          {
            title: {
              text: metricConfig.yAxisLabel,
              style: { color: "#ffffff90", fontSize: "0.7em", fontWeight: "800" },
            },
            labels: { enabled: false, style: { color: "#ffffff60" } },
            gridLineWidth: 0.2,
            gridLineDashStyle: "Dash",
            gridLineColor: "#ffffff90",
          },
          {
            title: {
              text: "Densidad de Probabilidad",
              style: { color: "#EF4444" },
            },
            labels: { style: { color: "#EF4444" } },
            opposite: true,
            gridLineWidth: 0.2,
            gridLineDashStyle: "Dash",
            gridLineColor: "#ffffff90",
          },
        ],
        tooltip: {
          shared: true,
          formatter: function () {
            const points = this.points || [];
            let tooltip = `<b>${this.x}</b><br/>`;
            points.forEach((point) => {
              if (point.series.name === "Frecuencia") {
                tooltip += `${point.series.name}: <b>${point.y}</b><br/>`;
                tooltip += `Porcentaje: <b>${(point as any).percentage?.toFixed(1)}%</b><br/>`;
              } else if (point.series.name === "Distribución Normal") {
                tooltip += `${point.series.name}: <b>${point.y?.toFixed(2)}</b><br/>`;
              }
            });
            return tooltip;
          },
        },
        plotOptions: {
          column: {
            borderWidth: 0,
            pointPadding: 0.1,
            groupPadding: 0.1,
            dataLabels: {
              enabled: true,
              useHTML: true,
              formatter: function () {
                const color = this.y === 0 ? "#9CA3AF" : "#ffffff";
                return `<span style="color: ${color};">${this.y}</span>`;
              },
              style: { fontSize: "12px", fontWeight: "500", textOutline: "none" },
            },
          },
        },
        series: series,
        legend: { enabled: false },
        credits: { enabled: false },
      };
    } else {
      const series: Highcharts.SeriesOptionsType[] = [
        {
          name: `${metricConfig.xAxisLabel}`,
          type: "area",
          data: timeSeriesData,
          color: selectedField === "speed" ? "#3B82F6" : "#10B981",
          fillColor: {
            linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
            stops: [
              [0, selectedField === "speed" ? "#3B82F680" : "#10B98180"],
              [1, selectedField === "speed" ? "#3B82F620" : "#10B98120"],
            ],
          },
          lineWidth: 2,
          marker: {
            enabled: true,
            radius: 3,
            fillColor: selectedField === "speed" ? "#3B82F6" : "#10B981",
          },
        },
      ];

      return {
        chart: {
          type: "area",
          backgroundColor: "transparent",
          height: 300,
          zoomType: "xy",
        },
        title: { text: "" },
        xAxis: {
          type: "datetime",
          title: {
            text: "Tiempo",
            style: { color: "#ffffff90", fontSize: "0.7em", fontWeight: "bold" },
          },
          labels: {
            style: { fontSize: "9px", color: "#ffffff90" },
            format: "{value:%H:%M:%S}",
            rotation: -45
          },
          dateTimeLabelFormats: {
            second: "%H:%M:%S",
            minute: "%H:%M",
            hour: "%H:%M",
            day: "%d/%m %H:%M",
            week: "%d/%m",
            month: "%m/%Y",
            year: "%Y"
          },
          gridLineWidth: 0.5,
          gridLineColor: "#ffffff30",
        },
        yAxis: {
          title: {
            text: `${metricConfig.xAxisLabel} (${metricConfig.unit})`,
            style: { color: "#ffffff90", fontSize: "0.7em", fontWeight: "800" },
          },
          labels: { style: { color: "#ffffff60", fontSize: "9px" } },
          gridLineWidth: 0.2,
          gridLineDashStyle: "Dash",
          gridLineColor: "#ffffff30",
        },
        tooltip: {
          shared: true,
          formatter: function () {
            const point = this.points?.[0];
            if (!point) return "";
            const data = (point as any)?.point as any;
            const time = new Date(data.x).toLocaleString();
            return `
              <b>Tiempo:</b> ${time}<br/>
              <b>Unidad:</b> ${data.unit}<br/>
              <b>Velocidad:</b> ${data.speed} km/h<br/>
              <b>Caudal:</b> ${data.caudalFlow} gal/h<br/>
              <b>Estado:</b> ${data.loadStatus === "full" ? "Viaje Lleno" : "Viaje Vacío"}<br/>
              <b>${metricConfig.xAxisLabel}:</b> <span style="color: ${selectedField === "speed" ? "#3B82F6" : "#10B981"}">${point.y} ${metricConfig.unit}</span>
            `;
          },
          backgroundColor: "#1f2937",
          borderColor: "#374151",
          borderRadius: 8,
          style: { color: "#ffffff", fontSize: "11px" },
        },
        plotOptions: {
          area: {
            marker: { enabled: true, symbol: "circle" },
            lineWidth: 2,
            states: { hover: { lineWidth: 3 } },
            threshold: null,
          },
        },
        series: series,
        legend: { enabled: false },
        credits: { enabled: false },
      };
    }
  }, [chartType, selectedField, histogramData, timeSeriesData, normalCurveData, metricConfig, showNormalCurve]);

  useEffect(() => {
    if (stats.count > 0) {
      setHistorialFiltered((prev) => {
        const exists = prev.some(
          (item) =>
            item.field === compareField &&
            item.unit === selectedUnit &&
            item.count === stats.count &&
            item.avg === stats.avg &&
            item.min === stats.min &&
            item.max === stats.max &&
            item.stdDev === stats.stdDev &&
            item.maxRange === stats.maxRange &&
            item.startDate === startDate &&
            item.endDate === endDate
        );

        if (exists) return prev;

        const newItem = {
          date: new Date().toISOString(),
          field: compareField,
          unit: selectedUnit,
          count: stats.count,
          avg: stats.avg,
          min: stats.min,
          max: stats.max,
          stdDev: stats.stdDev,
          maxRange: stats.maxRange,
          startDate: startDate,
          endDate: endDate,
        };

        return [newItem, ...prev].slice(0, 20);
      });
    }
  }, [stats, compareField, selectedUnit, startDate, endDate]);

  return (
    <>
      {selectedGeofence && (
        <div className="absolute top-2 right-14 bg-black/80 rounded-xl py-2 px-3 text-[10px] z-[500] max-w-[320px] shadow-xl border border-zinc-800">
          <div>
            <div className="flex items-center justify-between pb-3">
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2">
                  {selectedGeofenceId && (
                    <div
                      className="w-3 h-3 rounded-full border border-white/50"
                      style={{ backgroundColor: geofences.find(g => g.id === selectedGeofenceId)?.color || '#666' }}
                    />
                  )}
                  <h3 className="font-medium text-base text-green-500">
                    {chartType === "distribution" ? "Distribución de " : "Evolución Temporal de "}{stats.count} Puntos
                  </h3>
                </div>
                <small className="text-green-600 leading-2">
                  {selectedField === "speed" ? "Velocidad" : "Caudal"} {chartType === "temporal" ? "a lo largo del tiempo" : "por frecuencia"} | Total: {stats.count} puntos
                  {selectedGeofenceId && (
                    <span className="ml-2 text-blue-400">
                      📍 {geofences.find(g => g.id === selectedGeofenceId)?.name}
                      {geofences.find(g => g.id === selectedGeofenceId)?.type === 'polyline' && ' (Polilínea)'}
                    </span>
                  )}
                </small>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsTableModalOpen(true)}
                  className="bg-blue-600 hover:bg-blue-500 text-white rounded-md p-1.5 cursor-pointer flex items-center justify-center transition-colors"
                  title="Ver datos en tabla"
                  disabled={stats.count === 0}
                >
                  <Table className="size-4" />
                </button>
                <button
                  onClick={() => setShowChart(!showChart)}
                  className="bg-zinc-700 hover:bg-zinc-600 text-white rounded-md p-1.5 cursor-pointer flex items-center justify-center transition-colors"
                  title={showChart ? "Ocultar gráfico" : "Mostrar gráfico"}
                >
                  {showChart ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {showChart && (
              <>
                <div className="flex gap-3 mb-3 justify-center">
                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-300 text-[10px] font-medium">Tipo de gráfico:</label>
                    <select
                      value={chartType}
                      onChange={(e) => setChartType(e.target.value as "distribution" | "temporal")}
                      className="bg-zinc-800 text-white text-[10px] px-2 py-1 rounded border border-zinc-600 focus:border-blue-500"
                    >
                      <option value="temporal">Temporal</option>
                      <option value="distribution">Distribución</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-300 text-[10px] font-medium">Campo:</label>
                    <select
                      value={selectedField}
                      onChange={(e) => setSelectedField(e.target.value as "speed" | "caudalFlow")}
                      className="bg-zinc-800 text-white text-[10px] px-2 py-1 rounded border border-zinc-600 focus:border-blue-500"
                    >
                      <option value="caudalFlow">Caudal</option>
                      <option value="speed">Velocidad</option>
                    </select>
                  </div>
                  {selectedGeofence && (
                    <div className="flex flex-col gap-1">
                      <label className="text-zinc-300 text-[10px] font-medium">Geocerca Activa:</label>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full border border-white/30"
                          style={{ backgroundColor: selectedGeofence.color || '#666' }}
                        />
                        <span className="text-white text-[10px] font-medium">{selectedGeofence.name}</span>
                      </div>
                    </div>
                  )}
                </div>

                {(timeSeriesData.length > 0 && chartType === "temporal") || (histogramData.length > 0 && chartType === "distribution") ? (
                  <div className="w-full h-full">
                    <HighchartsReact
                      key={`${chartType}-${selectedField}`}
                      highcharts={Highcharts}
                      options={options}
                      containerProps={{ style: { height: "100%", width: "100%" } }}
                    />
                  </div>
                ) : (
                  <div className="w-full h-[180px] text-zinc-400 flex items-center justify-center">
                    <div className="max-w-[80%]">
                      <b className="text-sm">Sin Datos</b>
                      <p className="text-[10px] leading-tight mt-1">
                        No hay registros para este filtro
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
            <StatsSummary stats={stats} className="grid-cols-3 gap-1" unitLabel={metricConfig.unit} />
          </div>
        </div >
      )}

      {
        historialFiltered.length > 0 && !showHistory && (
          <button
            onClick={() => setShowHistory(true)}
            className="absolute bottom-2 left-2 bg-zinc-700 hover:bg-zinc-600 text-white rounded-xl p-3 cursor-pointer flex items-center gap-2 transition-colors"
            title="Mostrar historial"
          >
            <History className="size-4" />
            <span className="text-xs font-medium">{historialFiltered.length}</span>
          </button>
        )
      }

      {/* Modal de tabla de datos */}
      <DataTableModal
        isOpen={isTableModalOpen}
        onClose={() => setIsTableModalOpen(false)}
        title={`Datos de ${selectedGeofence?.name || "Geocerca"} - ${selectedField === "speed" ? "Velocidad" : "Caudal"}`}
      >
        <GeofenceDataTable
          data={processedData}
          selectedField={selectedField}
          geofenceName={selectedGeofence?.name || "Geocerca"}
        />
      </DataTableModal>
    </>
  );
};
