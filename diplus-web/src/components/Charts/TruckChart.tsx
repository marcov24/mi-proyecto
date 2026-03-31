import { useEffect, useMemo, useState, useCallback } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import Loader from "../Loader";
// Types
import type { ITruckDataByGroup } from "../../types/truck";
import type { ICicleData } from "../../types/cicle";
import { redondear } from "../../lib/utils";
import dayjs from "dayjs";

type MetricType = "avgFuel" | "avgSpeed" | "ratio" | "rank1" | "rank2";

interface TruckAreaChartProps {
  loading: boolean;
  error: boolean;
  data: ICicleData[];
  routeFilter: string;
  shiftFilter: string;
  metricType: MetricType;
  unitFilter: string[];
  tramoFilter: string;
  filterValues: {
    min: number;
    max: number;
  };
}

const TruckAreaChart = ({
  loading,
  error,
  data,
  routeFilter,
  shiftFilter,
  metricType,
  filterValues,
  unitFilter,
  tramoFilter,
}: TruckAreaChartProps) => {
  const [originalData, setOriginalData] = useState<ITruckDataByGroup[]>([]);
  const [chartType, setChartType] = useState<"area" | "spline" | "column">(
    "spline"
  );
  const [groupBy, setGroupBy] = useState<"day" | "week" | "month">("day");
  const [showAll, setShowAll] = useState(false);

  // Configuración de métricas (memoizada)
  const metricConfig = useMemo(() => {
    switch (metricType) {
      case "avgFuel":
        return {
          title: "Consumo de Combustible por Camión",
          yAxisLabel: "Galones de Combustible",
          unit: "gal",
          extractValue: (item: ITruckDataByGroup) =>
            Math.round(item.avgFuel * 10) / 10,
        };
      case "avgSpeed":
        return {
          title: "Velocidad Promedio por Camión",
          yAxisLabel: "Velocidad (km/h)",
          unit: "km/h",
          extractValue: (item: ITruckDataByGroup) =>
            Math.round(item.avgSpeed * 10) / 10,
        };
      case "ratio":
        return {
          title: "Rendimiento por Camión",
          yAxisLabel: "(gal/h)",
          unit: "gal/h",
          extractValue: (item: ITruckDataByGroup) => {
            const totalFuel = item.avgFuel;
            const totalDuration = item.avgDuration / 60; // Evitar división por cero
            return Math.round((totalFuel / totalDuration) * 100) / 100;
          },
        };
      case "rank2":
        return {
          title: "Ranking 1 por Camión",
          yAxisLabel: "gal/kTon*km",
          unit: "gal/kTon*km",
          extractValue: (item: ITruckDataByGroup) => {
            const totalFuel = item.avgFuel;
            const totalTonnage = item.avgTonnage / 1000;
            const totalDistance = item.avgDistance / 1000;
            return (
              Math.round((totalFuel / (totalTonnage * totalDistance)) * 100) /
              100
            );
          },
        };
      case "rank1":
        return {
          title: "Ranking 2 por Camión",
          yAxisLabel: "gal/kTon",
          unit: "gal/kTon",
          extractValue: (item: ITruckDataByGroup) => {
            const totalFuel = item.avgFuel;
            const totalTonnage = item.avgTonnage / 1000;
            return Math.round((totalFuel / totalTonnage) * 100) / 100;
          },
        };
      default:
        return {
          title: "Datos por Camión",
          yAxisLabel: "Valores",
          unit: "",
          extractValue: () => 0,
        };
    }
  }, [metricType]);

  const truckColors = useMemo(
    () => [
      "#a7c7e7",
      "#ffb3ba",
      "#b3e5b3",
      "#ffe4b3",
      "#d4b3e5",
      "#b3e5e5",
      "#c7e7a7",
      "#ffd1b3",
      "#e7b3d3",
      "#b3d1ff",
      "#f0c7a7",
      "#c7f0a7",
      "#a7f0c7",
      "#a7c7f0",
      "#f0a7c7",
    ],
    []
  );

  const filteredData = useMemo(() => {
    let filtered = originalData;
    if (routeFilter !== "all") {
      const acumuladoTramas = filtered.reduce<string[]>((acc, item) => {
        if (!acc.includes(item.direction)) {
          acc.push(item.direction);
        }
        return acc;
      }, []);
      console.log("tramas", acumuladoTramas);

      filtered = filtered.filter((item) => item.direction === tramoFilter);
    }
    if (unitFilter && !unitFilter.includes("all")) {
      filtered = filtered.filter((item) => unitFilter.includes(item.unit));
    }
    if (shiftFilter && shiftFilter !== "all") {
      filtered = filtered.filter((item) => item.shift === shiftFilter);
    }
    filtered = filtered.filter((item) => {
      const value = metricConfig.extractValue(item);
      return value >= filterValues.min && value <= filterValues.max;
    });

    return filtered;
  }, [
    originalData,
    routeFilter,
    tramoFilter,
    unitFilter,
    shiftFilter,
    metricConfig,
    filterValues.min,
    filterValues.max,
  ]);

  const getDateKey = useCallback(
    (dateString: string) => {
      const date = new Date(dateString);

      if (groupBy === "day") {
        return date.toISOString().split("T")[0];
      }

      if (groupBy === "week") {
        const firstDay = new Date(date);
        const day = date.getDay();
        const diff = date.getDate() - day + (day === 0 ? -6 : 1);
        firstDay.setDate(diff);
        return `W${firstDay.getFullYear()}-${
          firstDay.getMonth() + 1
        }-${firstDay.getDate()}`;
      }

      if (groupBy === "month") {
        return `${date.getFullYear()}-${date.getMonth() + 1}`;
      }

      return date.toISOString().split("T")[0];
    },
    [groupBy]
  );

  const chartData = useMemo(() => {
    if (filteredData.length === 0) return [];
    const groupedByUnit = filteredData.reduce((acc, item) => {
      if (!acc[item.unit]) {
        acc[item.unit] = [];
      }
      acc[item.unit].push(item);
      return acc;
    }, {} as Record<string, ITruckDataByGroup[]>);

    const chartSeries = Object.entries(groupedByUnit).map(
      ([unit, unitData], index) => {
        const groupedByDay = unitData.reduce((acc, item) => {
          const dayKey = getDateKey(item.shiftDate);
          if (!acc[dayKey]) acc[dayKey] = [];
          acc[dayKey].push(item);
          return acc;
        }, {} as Record<string, ITruckDataByGroup[]>);

        const chartPoints = Object.entries(groupedByDay)
          .map(([day, items]) => {
            let date;

            if (groupBy === "day") {
              date = new Date(day);
            } else if (groupBy === "month") {
              const [year, month] = day.split("-");
              date = new Date(Number(year), Number(month) - 1, 1);
            } else if (groupBy === "week") {
              const match = day.match(/W(\d+)-(\d+)-(\d+)/);
              const [_, year, month, dayNumber] = match || [];
              date = new Date(
                Number(year),
                Number(month) - 1,
                Number(dayNumber)
              );
            }

            if (!date || isNaN(date.getTime())) return null;

            const avgValue =
              items.reduce(
                (sum, item) => sum + metricConfig.extractValue(item),
                0
              ) / items.length;
            const roundedValue = Math.round(avgValue * 100) / 100;
            return [date.getTime(), roundedValue];
          })
          .filter((point) => point !== null)
          .sort((a, b) => a[0] - b[0]);

        return {
          name: unit,
          data: chartPoints,
          color: truckColors[index % truckColors.length],
        };
      }
    );

    return chartSeries;
  }, [filteredData, metricConfig, truckColors, groupBy]);

  const dates = useMemo(() => {
    if (chartData.length > 0) {
      const allDates = chartData.flatMap((truck) =>
        truck.data.map((point) => point[0])
      );
      const uniqueDates = [...new Set(allDates)].sort((a, b) => a - b);
      return uniqueDates;
    }

    const dateArray = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      dateArray.push(date.getTime());
    }
    return dateArray;
  }, [chartData]);

  const calculateAverageLine = useMemo(() => {
    if (filteredData.length === 0 || dates.length === 0) return [];

    const allValues = filteredData.map((item) =>
      metricConfig.extractValue(item)
    );
    if (allValues.length === 0) return [];

    const average =
      allValues.reduce((sum, value) => sum + value, 0) / allValues.length;
    // const variance = allValues.reduce((sum, value) => sum + Math.pow(value - average, 2), 0) / allValues.length;
    // const standardDeviation = Math.sqrt(variance);
    // const targetValue = average + standardDeviation;
    const targetValue = average;

    return dates.map((date) => [date, Math.round(targetValue * 100) / 100]);
  }, [filteredData, metricConfig, dates]);

  const stats = useMemo(() => {
    const totalTrucks = chartData.length;

    if (filteredData.length === 0) {
      return {
        totalTrucks: 0,
        totalTonnage: "0",
        totalHours: "0",
        totalGallonsTrucks: "0",
        gallonsPerKm: "0",
        gallonsPerTon: "0",
        dmt: "0",
        cm: "N/A",
      };
    }

    const totalTonnage =
      filteredData.reduce((sum, item) => sum + item.totalTonnage, 0) / 1000;
    const totalHours = filteredData
      .reduce((sum, item) => sum + item.totalDuration, 0)
      .toFixed(2);
    const totalGallonsTrucks = filteredData
      .reduce((sum, item) => sum + item.totalFuel, 0)
      .toFixed(2);

    const totalDistanceAll = filteredData.reduce(
      (sum, item) => sum + item.totalDistance,
      0
    );
    const gallonsPerKm =
      totalDistanceAll > 0
        ? ((parseFloat(totalGallonsTrucks) * 1000) / totalDistanceAll).toFixed(
            4
          )
        : "0";

    const totalTonnageAll = totalTonnage;
    const gallonsPerTon =
      totalTonnageAll > 0
        ? (parseFloat(totalGallonsTrucks) / (totalTonnageAll * 10)).toFixed(2)
        : "0";

    const totalTonnageAllFleetSum = filteredData.reduce(
      (sum, item) => sum + item.totalTonnage,
      0
    );
    const dmt =
      totalTonnageAllFleetSum > 0
        ? (totalDistanceAll / totalTonnageAllFleetSum).toFixed(2)
        : "0";

    const totalTonnageAllFleet = filteredData.reduce(
      (sum, item) => sum + item.totalTonnage,
      0
    );
    const totalTripsAllFleet = filteredData.reduce(
      (sum, item) => sum + item.totalTrips,
      0
    );

    const cm =
      totalTripsAllFleet > 0
        ? (totalTonnageAllFleet / totalTripsAllFleet).toFixed(2)
        : "0";

    return {
      totalTrucks,
      totalTonnage,
      totalHours,
      totalGallonsTrucks,
      gallonsPerKm,
      gallonsPerTon,
      dmt,
      cm,
    };
  }, [chartData, filteredData, metricConfig]);

  // Función para obtener datos del API
  const fetchData = useCallback(async () => {
    if (data && Array.isArray(data) && data.length > 0) {
      const formattedData = data.map((item) => {
        const fixedFuel = Number(item.fuel.toFixed(2));
        const durationHours = item.durationMin / 60;
        const distanceKm = item.distanceM / 1000;
        return {
          id: item.id,
          avgSpeed: item.avgSpeed,
          unitDescription: item.unitDescription,
          avgFuel: fixedFuel,
          avgDistance: item.distanceM,
          avgDuration: item.durationInMin - item.parkingMin,
          avgTonnage: item.tonnage,
          avgRatio: item.fuel / durationHours,
          avgRank1: (item.fuel * 1000) / item.tonnage,
          avgRank2: (item.fuel * 1000) / (item.tonnage * distanceKm),
          totalFuel: fixedFuel,
          totalDistance: item.distanceM,
          totalDuration: item.durationInMin,
          totalTonnage: item.tonnage,
          firstTripStart: item.startTrip,
          lastTripEnd: item.endTrip,
          material: item.material,
          totalTrips: 1,
          route: item.route as "Ruta_1" | "Ruta_2" | "Ruta_3",
          direction: item.direction,
          unit: item.unit,
          shiftDate: item.shiftDate,
          shift: item.shift,
          truckOperator: item.truckOperator,
          category: item.category,
        };
      });
      setOriginalData(formattedData);
    } else {
      setOriginalData([]);
    }
  }, [data]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getSubtitleText = () => {
    switch (chartType) {
      case "area":
        return "Vista Apilada";
      case "spline":
        return "Vista Lineal";
      case "column":
        return "Vista de Barras Individuales";
      default:
        return "Vista Lineal";
    }
  };

  function getWeekNumber(date: Date) {
    const d = new Date(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
    );
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  }

  const options: Highcharts.Options = useMemo(() => {
    const routeInfo =
      routeFilter === "all" ? "Todas las rutas" : `Ruta: ${routeFilter}`;
    const unitInfo =
      unitFilter.length === 1 ? "Todas las unidades" : `Unidad: ${unitFilter}`;
    const subtitleText = `${
      metricConfig.unit
    } promedio por día - ${getSubtitleText()} | ${routeInfo} | ${unitInfo}`;

    return {
      chart: {
        type: chartType,
        backgroundColor: "transparent",
        height: 400,
        marginTop: 30,
      },
      title: {
        text: "",
      },
      subtitle: {
        text: subtitleText,
        style: {
          fontSize: "9px",
          color: "#6b7280",
        },
      },
      xAxis: {
        type: "datetime",
        title: {
          text: "",
        },
        labels: {
          formatter: function () {
            const d = dayjs(this.value);

            if (groupBy === "month") {
              return d.format("MMM YYYY");
            }

            if (groupBy === "week") {
              const week = getWeekNumber(new Date(this.value));
              return `Sem ${week}`;
            }

            return d.format("DD/MM");
          },
          style: {
            color: "#6b7280",
          },
        },
        tickPositions: dates.length > 7 ? undefined : dates,
        min: dates[0],
        max: dates[dates.length - 1],
      },
      yAxis: {
        title: {
          text: metricConfig.yAxisLabel,
          style: {
            color: "#374151",
            fontSize: "11px",
            fontWeight: "bold",
          },
        },
        labels: {
          format: "{value}",
          style: {
            color: "#6b7280",
          },
        },
      },
      tooltip: {
        shared: true,
        headerFormat: "<b>{point.key:%A, %d de %B}</b><br/>",
        pointFormat:
          '<span style="color:{series.color}">●</span> <b>{series.name}</b>: <b>{point.y}</b><br/>',
        valueSuffix: ` ${metricConfig.unit}`,
      },
      plotOptions: {
        area: {
          stacking: "normal",
          lineColor: "#ffffff",
          lineWidth: 1,
          marker: {
            lineWidth: 1,
            lineColor: "#ffffff",
            enabled: true,
            radius: 3,
          },
          fillOpacity: 0.7,
          spline: true,
          turboThreshold: 0,
        },
        line: {
          lineWidth: 2,
          marker: {
            enabled: true,
            radius: 4,
            lineWidth: 2,
            lineColor: "#ffffff",
          },
          spline: true,
          turboThreshold: 0,
        },
        column: {
          stacking: undefined,
          borderWidth: 1,
          borderColor: "#ffffff",
          pointPadding: 0.1,
          groupPadding: 0.15,
        },
      },
      series: [
        ...chartData.map((truck, index) => ({
          name: truck.name,
          type: chartType,
          data: truck.data,
          color: truck.color,
          visible: index < 3,
          dashStyle: "Solid" as const,
          zIndex: 5,
          lineWidth: 3,
        })),
        // Línea de media
        {
          name: "Media",
          type: "line" as const,
          data: calculateAverageLine,
          color: "#0000007e",
          lineWidth: 1,
          dashStyle: "Dash" as const,
          marker: {
            enabled: false,
          },
          zIndex: 1,
          visible: true,
        },
      ],
      legend: {
        enabled: true,
        layout: "horizontal",
        align: "center" as const,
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
    chartType,
    metricConfig,
    dates,
    chartData,
    calculateAverageLine,
    routeFilter,
    unitFilter,
  ]);

  return (
    <div className="col-span-2 relative flex flex-col w-full h-full bg-white p-3  rounded-lg shadow">
      <div className="flex justify-between items-center space-x-2">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setChartType("spline")}
            className={`px-2 py-1 text-xs rounded-md transition-colors ${
              chartType === "spline"
                ? " text-white"
                : " text-gray-700 hover:bg-gray-300"
            }`}
            style={{
              backgroundColor: chartType === "spline" ? "#325cce" : "#e5e7eb",
              color: chartType === "spline" ? "#ffffff" : "#374151",
            }}
          >
            📈 Lineal
          </button>
          <button
            onClick={() => setChartType("column")}
            className={`px-2 py-1 text-xs rounded-md transition-colors ${
              chartType === "column"
                ? "text-white"
                : "text-gray-700 hover:bg-gray-300"
            }`}
            style={{
              backgroundColor: chartType === "column" ? "#325cce" : "#e5e7eb",
              color: chartType === "column" ? "#ffffff" : "#374151",
            }}
          >
            📊 Barras
          </button>
        </div>
        <select
          value={groupBy}
          onChange={(e) => setGroupBy(e.target.value as any)}
          className="px-2 py-1 text-xs rounded-md bg-zinc-100 border border-zinc-300 cursor-pointer h-7"
        >
          <option value="day">Por día</option>
          <option value="week">Por semana</option>
          <option value="month">Por mes</option>
        </select>
      </div>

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

        {!loading && !error && chartData.length > 0 && (
          <div className="w-full h-full">
            <HighchartsReact
              highcharts={Highcharts}
              options={options}
              containerProps={{ style: { height: "100%", width: "100%" } }}
            />
          </div>
        )}

        {!loading && !error && chartData.length === 0 && (
          <div className="w-full h-[400px] flex items-center justify-center">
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
            </div>
          </div>
        )}
      </div>
      {showAll && (
        <div className="grid grid-cols-4 grid-rows-[40px_40px] gap-1 text-center">
          <div className="bg-blue-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-blue-600 font-medium leading-none">
              Total Vehículos
            </p>
            <p className="text-[14px] font-bold text-blue-800 leading-none">
              {stats.totalTrucks} Camiones
            </p>
          </div>
          <div className="bg-sky-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-sky-600 font-medium leading-none">
              Total Toneladas
            </p>
            <p className="text-[14px] font-bold text-sky-800 leading-none">
              {redondear(Number(stats.totalTonnage))} KTon
            </p>
          </div>
          <div className="bg-amber-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-amber-600 font-medium leading-none">
              Total Gal Camiones
            </p>
            <p className="text-[14px] font-bold text-amber-800 leading-none">
              {redondear(Number(stats.totalGallonsTrucks))} GAL
            </p>
          </div>
          <div className="bg-emerald-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-emerald-600 font-medium leading-none">
              H Trabajadas
            </p>
            <p className="text-[14px] font-bold text-emerald-800 leading-none">
              {redondear(Number(stats.totalHours))} h
            </p>
          </div>
          <div className="bg-blue-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-blue-600 font-medium leading-none">
              GL/KM
            </p>
            <p className="text-[14px] font-bold text-blue-800 leading-none">
              {stats.gallonsPerKm}{" "}
            </p>
          </div>
          <div className="bg-stone-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-stone-600 font-medium leading-none">
              GAL/KTon - Tramo
            </p>
            <p className="text-[14px] font-bold text-stone-800 leading-none">
              {stats.gallonsPerTon}{" "}
            </p>
          </div>
          <div className="bg-indigo-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-indigo-600 font-medium leading-none">
              DMT
            </p>
            <p className="text-[14px] font-bold text-indigo-800 leading-none">
              {stats.dmt}{" "}
            </p>
          </div>

          <div className="bg-lime-50 p-1 rounded-lg flex flex-col items-center justify-center gap-0.5">
            <p className="text-[9px] text-lime-600 font-medium leading-none">
              CM
            </p>
            <p className="text-[14px] font-bold text-lime-800 leading-none">
              {redondear(Number(stats.cm))}{" "}
            </p>
          </div>
        </div>
      )}
      <button
        onClick={() => setShowAll(!showAll)}
        className="text-[10px] text-zinc-400 hover:text-primary transition-all ease-in-out duration-300 py-1 mt-1 self-center cursor-pointer hover:bg-green-50 px-4 rounded-md"
      >
        {showAll ? "- Ver menos detalles" : "+ Ver más detalles"}
      </button>
    </div>
  );
};

export default TruckAreaChart;
