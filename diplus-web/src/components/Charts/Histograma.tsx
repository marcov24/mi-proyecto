/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState, useCallback } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import type { ICicleData } from "../../types/cicle";
// Components
import Loader from "../Loader";

interface HistogramaRatioProps {
  data: ICicleData[];
  error: boolean;
  loading: boolean;
  routeFilter: string;
  tramoFilter: string;
  shiftFilter: string;
  showNormalCurve: boolean;
  metricType: MetricType;
  unitFilter: string[];
  filterValues: {
    min: number;
    max: number;
  };
  dateFilter: {
    startDate: string;
    endDate: string;
  };
}

type MetricType = "ratio" | "avgSpeed" | "avgFuel" | "rank1" | "rank2";

const HistogramaRatio = ({
  data,
  loading,
  error,
  routeFilter,
  tramoFilter,
  dateFilter,
  shiftFilter,
  unitFilter,
  filterValues,
  metricType,
  showNormalCurve,
}: HistogramaRatioProps) => {
  const [originalData, setOriginalData] = useState<ICicleData[]>([]);
  const [showAll, setShowAll] = useState(false);

  const metricConfig = useMemo(() => {
    switch (metricType) {
      case "ratio":
        return {
          title: "Distribución de Ratio de Rendimiento",
          xAxisLabel: "Ratio",
          yAxisLabel: "Cantidad de Viajes",
          unit: "gal/h",
          extractValue: (item: ICicleData) => item.ratio,
        };
      case "avgSpeed":
        return {
          title: "Distribución de Velocidad Promedio",
          xAxisLabel: "Velocidad",
          yAxisLabel: "Cantidad de Viajes",
          unit: "km/h",
          extractValue: (item: ICicleData) =>
            Math.round(item.avgSpeed * 10) / 10,
        };
      case "avgFuel":
        return {
          title: "Distribución de Consumo de Combustible",
          xAxisLabel: "Combustible",
          yAxisLabel: "Cantidad de Viajes",
          unit: "gal",
          extractValue: (item: ICicleData) => Math.round(item.fuel * 100) / 100,
        };
      case "rank1":
        return {
          title: "Distribución de Ranking 1",
          xAxisLabel: "Ranking v1",
          yAxisLabel: "Cantidad de Viajes",
          unit: "gal/kTon * km",
          extractValue: (item: ICicleData) => item.rank1,
        };
      case "rank2":
        return {
          title: "Distribución de Ranking 2",
          xAxisLabel: "Ranking v2",
          yAxisLabel: "Cantidad de Viajes",
          unit: "gal/kTon",
          extractValue: (item: ICicleData) => item.rank2,
        };
      default:
        return {
          title: "Distribución de Datos",
          xAxisLabel: "Valores",
          yAxisLabel: "Cantidad de Viajes",
          unit: "",
          extractValue: () => 0,
        };
    }
  }, [metricType]);

  // Datos filtrados (memoizados) - ÚNICA FUENTE DE VERDAD
  const filteredData = useMemo(() => {
    let filtered = originalData;

    if (routeFilter !== "all") {
      filtered = filtered.filter((item) => item.direction === tramoFilter);
    }

    if (unitFilter && !unitFilter.includes("all")) {
      filtered = filtered.filter((item) => unitFilter.includes(item.unit));
    }

    if (shiftFilter && shiftFilter !== "all") {
      filtered = filtered.filter((item) => item.shift === shiftFilter);
    }
    return filtered;
  }, [originalData, routeFilter, tramoFilter, unitFilter, shiftFilter]);

  const metricValues = useMemo(() => {
    return filteredData
      .map((item) => metricConfig.extractValue(item))
      .filter((val) => val > 0 && !isNaN(val))
      .filter((val) => val >= filterValues.min && val <= filterValues.max);
  }, [filteredData, metricConfig, filterValues.min, filterValues.max]);

  const histogramData = useMemo(() => {
    if (metricValues.length === 0) return [];

    const minValue = Math.min(...metricValues);
    const maxValue = Math.max(...metricValues);
    const rangeSpan = maxValue - minValue;
    const step = rangeSpan / 20;

    const ranges = Array.from({ length: 20 }, (_, i) => {
      const rangeMin = minValue + step * i;
      const rangeMax = i === 19 ? maxValue : minValue + step * (i + 1);

      let roundedMin: number, roundedMax: number;
      if (metricType === "rank1" || metricType === "rank2") {
        roundedMin = Math.floor(rangeMin);
        roundedMax = Math.ceil(rangeMax);
      } else if (metricType === "avgSpeed") {
        roundedMin = Math.round(rangeMin * 10) / 10;
        roundedMax = Math.round(rangeMax * 10) / 10;
      } else {
        roundedMin = Math.round(rangeMin * 100) / 100;
        roundedMax = Math.round(rangeMax * 100) / 100;
      }

      return {
        min: rangeMin,
        max: rangeMax,
        label: i === 19 ? `${roundedMin}+` : `${roundedMin}-${roundedMax}`,
      };
    });

    const histogram = ranges.map((range, index) => {
      const count = metricValues.filter((val) => {
        if (index === ranges.length - 1) {
          return val >= range.min && val <= range.max;
        } else {
          return val >= range.min && val < range.max;
        }
      }).length;

      return {
        range: range.label,
        count: count,
        percentage: 0,
      };
    });

    const total = histogram.reduce((sum, item) => sum + item.count, 0);
    return histogram.map((item) => ({
      ...item,
      percentage: total > 0 ? (item.count / total) * 100 : 0,
    }));
  }, [metricValues, metricType]);

  const normalCurveData = useMemo(() => {
    if (!showNormalCurve || metricValues.length === 0) return [];

    const mean =
      metricValues.reduce((sum, val) => sum + val, 0) / metricValues.length;
    const variance =
      metricValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) /
      metricValues.length;
    const stdDev = Math.sqrt(variance);

    return histogramData.map((_, index) => {
      const minValue = Math.min(...metricValues);
      const maxValue = Math.max(...metricValues);
      const step = (maxValue - minValue) / 20;
      const midpoint = minValue + step * index + step / 2;

      const normalValue =
        (1 / (stdDev * Math.sqrt(2 * Math.PI))) *
        Math.exp(-0.5 * Math.pow((midpoint - mean) / stdDev, 2));
      const scaledValue = normalValue * metricValues.length * step;

      return scaledValue;
    });
  }, [showNormalCurve, metricValues, histogramData]);

  const stats = useMemo(() => {
    const total = histogramData.reduce((sum, item) => sum + item.count, 0);
    const maxCount = Math.max(...histogramData.map((item) => item.count));
    const maxRange =
      histogramData.find((item) => item.count === maxCount)?.range || "N/A";

    let avgValue = 0;
    let stdDev = 0;
    let minValue = 0;
    let maxValue = 0;

    if (metricValues.length > 0) {
      avgValue =
        metricValues.reduce((sum, val) => sum + val, 0) / metricValues.length;
      minValue = Math.min(...metricValues);
      maxValue = Math.max(...metricValues);

      const variance =
        metricValues.reduce(
          (sum, val) => sum + Math.pow(val - avgValue, 2),
          0
        ) / metricValues.length;
      stdDev = Math.sqrt(variance);
    }

    return {
      total,
      maxCount,
      maxRange,
      ranges: histogramData.length,
      avgValue: Math.round(avgValue * 100) / 100,
      stdDev: Math.round(stdDev * 100) / 100,
      minValue: Math.round(minValue * 100) / 100,
      maxValue: Math.round(maxValue * 100) / 100,
      unit: metricConfig.unit,
    };
  }, [histogramData, metricValues, metricConfig]);

  const fetchData = useCallback(async () => {
    if (data && Array.isArray(data) && data.length > 0) {
      const formatData = data.map((item) => {
        const totalFuel = Number(item.fuel.toFixed(2));
        const totalDuration = (item.durationInMin - item.parkingMin) / 60;
        const totalDistance = item.distanceM / 1000;
        return {
          ...item,
          fuel: totalFuel,
          ratio: item.fuel / totalDuration,
          rank1: (item.fuel * 1000) / item.tonnage,
          rank2: (item.fuel * 1000) / (item.tonnage * totalDistance),
        };
      });
      setOriginalData(formatData);
    } else {
      setOriginalData([]);
    }
  }, [data]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const options: Highcharts.Options = useMemo(() => {
    const series: Highcharts.SeriesOptionsType[] = [
      {
        name: "Frecuencia",
        type: "column",
        data: histogramData.map((item) => ({
          y: item.count,
          percentage: item.percentage,
        })),
        color: "#3B82F6",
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
        marker: {
          enabled: false,
        },
        yAxis: 1,
      });
    }

    const routeInfo =
      routeFilter === "all" ? "Todas las rutas" : `Ruta: ${routeFilter}`;
    const unitInfo =
      unitFilter.length === 1
        ? "Todas las unidades"
        : `Unidad: ${unitFilter.join(", ")}`;
    const subtitle = `${routeInfo} | ${unitInfo} | ${dateFilter.startDate} al ${dateFilter.endDate} | Total: ${filteredData.length} viajes`;

    return {
      chart: {
        type: "column",
        backgroundColor: "transparent",
        height: 400,
      },
      title: {
        text: "",
        style: {
          fontSize: "14px",
          fontWeight: "bold",
          color: "#1f2937",
        },
      },
      subtitle: {
        text: subtitle,
        style: {
          fontSize: "9px",
          color: "#6b7280",
        },
      },
      xAxis: {
        categories: histogramData.map((item) => item.range),
        title: {
          text: `${metricConfig.xAxisLabel} (${metricConfig.unit})`,
          style: {
            color: "#374151",
            fontSize: "11px",
            fontWeight: "bold",
          },
        },
        labels: {
          style: {
            fontSize: "9px",
            color: "#6b7280",
          },
          rotation: -45,
        },
      },
      yAxis: [
        {
          title: {
            text: metricConfig.yAxisLabel,
            style: {
             color: "#374151",
            fontSize: "11px",
            fontWeight: "bold",
            },
          },
          labels: {
            style: {
              color: "#6b7280",
            },
          },
        },
        {
          title: {
            text: "Densidad de Probabilidad",
            style: {
              color: "#EF4444",
            },
          },
          labels: {
            style: {
              color: "#EF4444",
            },
          },
          opposite: true,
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
              tooltip += `Porcentaje: <b>${(point as any).percentage?.toFixed(
                1
              )}%</b><br/>`;
            } else if (point.series.name === "Distribución Normal") {
              tooltip += `${point.series.name}: <b>${point.y?.toFixed(
                2
              )}</b><br/>`;
            }
          });

          return tooltip;
        },
      },
      plotOptions: {
        column: {
          borderWidth: 1,
          borderColor: "#ffffff",
          pointPadding: 0.1,
          groupPadding: 0.1,
          dataLabels: {
            enabled: true,
            format: "{point.y}",
            style: {
              fontSize: "12px",
              fontWeight: "bold",
              color: "#374151",
            },
          },
        },
        spline: {
          marker: {
            enabled: false,
          },
        },
      },
      series: series,
      legend: {
        enabled: false,
        align: "center",
        verticalAlign: "bottom",
        itemStyle: {
          color: "#374151",
        },
      },
      credits: {
        enabled: false,
      },
    };
  }, [
    histogramData,
    normalCurveData,
    showNormalCurve,
    metricConfig,
    routeFilter,
    unitFilter,
    dateFilter,
    filteredData.length,
  ]);

  return (
    <div className="flex flex-col w-full h-full bg-white p-2 rounded-lg shadow">
      <div className="flex-1 min-h-0">
        {loading && (
          <div className="w-full h-[400px] flex items-center justify-center">
            <Loader text="Cargando datos de camiones..." />
          </div>
        )}

        {error && (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <p className="text-red-500 mb-2">
                Error al cargar los datos: {error}
              </p>
              <p className="text-gray-500 text-sm">
                Verifique la conexión con el API
              </p>
            </div>
          </div>
        )}

        {!loading && !error && histogramData.length > 0 && (
          <div className="w-full h-full">
            <HighchartsReact
              highcharts={Highcharts}
              options={options}
              containerProps={{ style: { height: "100%", width: "100%" } }}
            />
          </div>
        )}

        {!loading && !error && histogramData.length === 0 && (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <div className="mb-4">
                <svg
                  className="w-16 h-16 text-gray-400 mx-auto"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Sin datos para mostrar
              </h3>
              <p className="text-gray-600 mb-4">
                No se encontraron registros para el período y filtros
                seleccionados
              </p>
              <p className="text-sm text-gray-500">
                Intente cambiar el rango de fechas, la ruta o verificar que
                existan datos en el sistema
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Estadísticas */}
      {showAll && (
        <div className="grid grid-cols-3 grid-rows-[40px_40px] gap-1 text-center">
          <div className="bg-blue-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-blue-600 font-medium leading-none">
              Total de Registros
            </p>
            <p className="text-[14px] font-bold text-blue-800 leading-none">{stats.total}</p>
          </div>
          <div className="bg-green-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-green-600 font-medium leading-none">
              Rango Más Frecuente
            </p>
            <p className="text-[14px] font-bold text-green-800 leading-none">
              [{stats.maxRange}]
            </p>
          </div>
          <div className="bg-red-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-red-600 font-medium leading-none">
              Desviación Estándar
            </p>
            <p className="text-[14px] font-bold text-red-800 leading-none">
              {stats.stdDev > 0 ? `${stats.stdDev} ` : "N/A"}
              <span className="text-[8px]">{stats.unit}</span>
            </p>
          </div>
          <div className="bg-orange-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-orange-600 font-medium leading-none">
              Valor Mínimo
            </p>
            <p className="text-[14px] font-bold text-orange-800 leading-none">
              {stats.minValue > 0 ? `${stats.minValue} ` : "N/A"}
              <span className="text-[8px]">{stats.unit}</span>
            </p>
          </div>
          <div className="bg-purple-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-purple-600 font-medium leading-none">Promedio</p>
            <p className="text-[14px] font-bold text-purple-800 leading-none">
              {stats.avgValue > 0 ? `${stats.avgValue} ` : "N/A"}
              <span className="text-[8px]">{stats.unit}</span>
            </p>
          </div>
          <div className="bg-indigo-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-indigo-600 font-medium leading-none">
              Valor Máximo
            </p>
            <p className="text-[14px] font-bold text-orange-800 leading-none">
              {stats.maxValue > 0 ? `${stats.maxValue} ` : "N/A"}
              <span className="text-[8px]">{stats.unit}</span>
            </p>
          </div>
        </div>
      )}

      <button
        onClick={() => setShowAll(!showAll)}
        className="text-[10px] text-zinc-400 hover:text-primary transition-all ease-in-out duration-300 py-1 self-center cursor-pointer hover:bg-green-50 px-4 rounded-md mt-1"
      >
        {showAll ? "- Ver menos detalles" : "+ Ver más detalles"}
      </button>
    </div>
  );
};

export default HistogramaRatio;
