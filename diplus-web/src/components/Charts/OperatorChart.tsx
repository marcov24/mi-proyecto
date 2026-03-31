import { useEffect, useMemo, useState, useCallback } from 'react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import Loader from '../Loader';
// Types
import type { ITruckDataByGroup } from '../../types/truck';
import type { ICicleData } from '../../types/cicle';
import { divide, redondear } from '../../lib/utils';

type MetricType = 'avgFuel' | 'avgSpeed' | 'ratio' | 'rank1' | 'rank2';

interface OperatorAreaChartProps {
  loading: boolean,
  error: boolean,
  data: ICicleData[]
  routeFilter: string;
  shiftFilter: string;
  metricType: MetricType;
  unitFilter: string[];
  tramoFilter: string;
  filterValues: {
    min: number;
    max: number;
  };
  dateFilter: {
    startDate: string;
    endDate: string;
  };
}

const OperatorAreaChart = ({ 
  loading,
  error,
  data,
  routeFilter, 
  shiftFilter, 
  metricType,
  filterValues,
  unitFilter, 
  tramoFilter 
}: OperatorAreaChartProps) => {
  const [originalData, setOriginalData] = useState<ITruckDataByGroup[]>([]);
  const [chartType, setChartType] = useState<'area' | 'spline' | 'column'>('spline');  

  // Configuración de métricas (memoizada)
  const metricConfig = useMemo(() => {
    switch (metricType) {
      case 'avgFuel':
        return {
          title: 'Consumo de Combustible por Operador',
          yAxisLabel: 'Galones de Combustible',
          unit: 'gal',
          extractValue: (item: ITruckDataByGroup) => Math.round(item.avgFuel * 10) / 10
        };
      case 'avgSpeed':
        return {
          title: 'Velocidad Promedio por Operador',
          yAxisLabel: 'Velocidad (km/h)',
          unit: 'km/h',
          extractValue: (item: ITruckDataByGroup) => Math.round(item.avgSpeed * 10) / 10
        };
      case 'ratio':
          return {
            title: 'Rendimiento por Operador',
            yAxisLabel: '(gal/h)',
            unit: 'gal/h',
            extractValue: (item: ITruckDataByGroup) => {
              const totalFuel = item.avgFuel;
              const totalDuration = item.avgDuration /  60; // Evitar división por cero
              return Math.round((totalFuel/totalDuration) * 100) / 100
            }
          };
      case 'rank2':
            return {
              title: 'Ranking 1 por Operador',
              yAxisLabel: 'gal/kTon*km',
              unit: 'gal/kTon*km',
              extractValue: (item: ITruckDataByGroup) => {
                const totalFuel = item.avgFuel;
                const totalTonnage = item.avgTonnage / 1000;
                const totalDistance = item.avgDistance / 1000; 
                return Math.round((totalFuel/(totalTonnage*totalDistance)) * 100) / 100
              }
            };
      case 'rank1':
        return {
          title: 'Ranking 2 por Operador',
          yAxisLabel: 'gal/kTon',
          unit: 'gal/kTon',
          extractValue: (item: ITruckDataByGroup) => {
            const totalFuel = item.avgFuel;
            const totalTonnage = item.avgTonnage / 1000;
            return Math.round((totalFuel/totalTonnage) * 100) / 100
          }
        };
      default:
        return {
          title: 'Datos por Operador',
          yAxisLabel: 'Valores',
          unit: '',
          extractValue: () => 0
        };
    }
  }, [metricType]);

  const truckColors = useMemo(() => [
    '#a7c7e7', '#ffb3ba', '#b3e5b3', '#ffe4b3', '#d4b3e5',
    '#b3e5e5', '#c7e7a7', '#ffd1b3', '#e7b3d3', '#b3d1ff',
    '#f0c7a7', '#c7f0a7', '#a7f0c7', '#a7c7f0', '#f0a7c7'
  ], []);

  const filteredData = useMemo(() => {
    let filtered = originalData;
    if (routeFilter !== 'all') {
      filtered = filtered.filter(item => item.direction === tramoFilter);
    }
    if (unitFilter && !unitFilter.includes('all')) {
      filtered = filtered.filter(item => unitFilter.includes(item.truckOperator));
    }
    if (shiftFilter && shiftFilter !== 'all') {
      filtered = filtered.filter(item => item.shift === shiftFilter);
    }
    filtered = filtered.filter(item => {
      const value = metricConfig.extractValue(item);
      return value >= filterValues.min && value <= filterValues.max;
    });

    return filtered;
  }, [originalData, routeFilter, tramoFilter, unitFilter, shiftFilter, metricConfig, filterValues.min, filterValues.max]);

  const chartData = useMemo(() => {
    if (filteredData.length === 0) return [];
    const groupedByUnit = filteredData.reduce((acc, item) => {
      if (!acc[item.truckOperator]) {
        acc[item.truckOperator] = [];
      }
      acc[item.truckOperator].push(item);
      return acc;
    }, {} as Record<string, ITruckDataByGroup[]>);

    const chartSeries = Object.entries(groupedByUnit).map(([unit, unitData], index) => {
      const groupedByDay = unitData.reduce((acc, item) => {
        const dayKey = item.shiftDate;
        if (!acc[dayKey]) acc[dayKey] = [];
        acc[dayKey].push(item);
        return acc;
      }, {} as Record<string, ITruckDataByGroup[]>);

      const chartPoints = Object.entries(groupedByDay)
        .map(([day, items]) => {
          const avgValue = items.reduce((sum, item) => sum + metricConfig.extractValue(item), 0) / items.length;
          const roundedValue = Math.round(avgValue * 100) / 100;
          return [new Date(day).getTime(), roundedValue];
        })
        .sort((a, b) => a[0] - b[0]);

      return {
        name: unit,
        data: chartPoints,
        color: truckColors[index % truckColors.length]
      };
    });

    return chartSeries;
  }, [filteredData, metricConfig, truckColors]);

  const dates = useMemo(() => {
    if (chartData.length > 0) {
      const allDates = chartData.flatMap(truck => truck.data.map(point => point[0]));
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

    const allValues = filteredData.map(item => metricConfig.extractValue(item));
    if (allValues.length === 0) return [];

    const average = allValues.reduce((sum, value) => sum + value, 0) / allValues.length;
    // const variance = allValues.reduce((sum, value) => sum + Math.pow(value - average, 2), 0) / allValues.length;
    // const standardDeviation = Math.sqrt(variance);
    // const targetValue = average + standardDeviation;
    const targetValue = average;
  
    return dates.map(date => [date, Math.round(targetValue * 100) / 100]);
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

    const totalTonnage = filteredData.reduce((sum, item) => sum + item.totalTonnage, 0)/1000;
    const totalHours = filteredData.reduce((sum, item) => sum + item.totalDuration, 0).toFixed(2);
    const totalGallonsTrucks = filteredData.reduce((sum, item) => sum + item.totalFuel, 0).toFixed(2);

    const totalDistanceAll = filteredData.reduce((sum, item) => sum + item.totalDistance, 0);
    const gallonsPerKm = totalDistanceAll > 0 ? (parseFloat(totalGallonsTrucks)*1000 / totalDistanceAll).toFixed(4) : "0";

    const totalTonnageAll = totalTonnage;
    const gallonsPerTon = totalTonnageAll > 0 ? (parseFloat(totalGallonsTrucks)/ totalTonnageAll).toFixed(2) : "0";

    const totalTonnageAllFleetSum = filteredData.reduce((sum, item) => sum + item.totalTonnage, 0);
    const dmt = totalTonnageAllFleetSum > 0 ? (totalDistanceAll / totalTonnageAllFleetSum).toFixed(2) : "0";

    const totalTonnageAllFleet = filteredData.reduce((sum, item) => sum + item.totalTonnage, 0);
    const totalTripsAllFleet = filteredData.reduce((sum, item) => sum + item.totalTrips, 0);

    const cm = totalTripsAllFleet > 0 ? (totalTonnageAllFleet / totalTripsAllFleet).toFixed(2) : "0";

    return {
      totalTrucks,
      totalTonnage,
      totalHours,
      totalGallonsTrucks,
      gallonsPerKm,
      gallonsPerTon,
      dmt,
      cm
    };
  }, [chartData, filteredData, metricConfig]);

  const fetchData = useCallback(async () => {
    if (data && Array.isArray(data) && data.length > 0) {
      const formattedData = data.map(item => {
        const fixedFuel = Number(item.fuel.toFixed(2))
        const durationHours = item.durationMin/60;
        const distanceKm = item.distanceM/1000;
        return {
          id: item.id,
          avgSpeed: item.avgSpeed,
          unitDescription: item.unitDescription,
          avgFuel: fixedFuel,
          avgDistance: item.distanceM,
          avgDuration: item.durationInMin - item.parkingMin,
          avgTonnage: item.tonnage,
          avgRatio: item.fuel/durationHours,
          avgRank1: (item.fuel*1000)/item.tonnage,
          avgRank2: (item.fuel*1000)/(item.tonnage*distanceKm),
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
      case 'area':
        return 'Vista Apilada';
      case 'spline':
        return 'Vista Lineal';
      case 'column':
        return 'Vista de Barras Individuales';
      default:
        return 'Vista Lineal';
    }
  };

  const options: Highcharts.Options = useMemo(() => {
    const routeInfo = routeFilter === 'all' ? 'Todas las rutas' : `Ruta: ${routeFilter}`;
    const unitInfo = unitFilter.length === 1 ? 'Todas las unidades' : `Unidad: ${unitFilter}`;
    const subtitleText = `${metricConfig.unit} promedio por día - ${getSubtitleText()} | ${routeInfo} | ${unitInfo}`;

    return {
      chart: {
        type: chartType,
        backgroundColor: 'transparent',
        height: 400
      },
      title: {
        text: '',
        style: {
          fontSize: '14px',
          fontWeight: 'bold',
          color: '#1f2937'
        }
      },
      subtitle: {
        text: subtitleText,
        style: {
          fontSize: '9px',
          color: '#6b7280'
        }
      },
      xAxis: {
        type: 'datetime',
        title: {
          text: 'Fecha',
          style: {
            color: '#374151'
          }
        },
        labels: {
          format: '{value:%d/%m}',
          style: {
            color: '#6b7280'
          }
        },
        tickPositions: dates.length > 7 ? undefined : dates,
        min: dates[0],
        max: dates[dates.length - 1]
      },
      yAxis: {
        title: {
          text: metricConfig.yAxisLabel,
          style: {
            color: '#374151'
          }
        },
        labels: {
          format: '{value}',
          style: {
            color: '#6b7280'
          }
        }
      },
      tooltip: {
        shared: true,
        headerFormat: '<b>{point.key:%A, %d de %B}</b><br/>',
        pointFormat: '<span style="color:{series.color}">●</span> <b>{series.name}</b>: <b>{point.y}</b><br/>',
        valueSuffix: ` ${metricConfig.unit}`
      },
      plotOptions: {
        area: {
          stacking: 'normal',
          lineColor: '#ffffff',
          lineWidth: 1,
          marker: {
            lineWidth: 1,
            lineColor: '#ffffff',
            enabled: true,
            radius: 3
          },
          fillOpacity: 0.7,
          spline: true,
          turboThreshold: 0
        },
        line: {
          lineWidth: 2,
          marker: {
            enabled: true,
            radius: 4,
            lineWidth: 2,
            lineColor: '#ffffff'
          },
          spline: true,
          turboThreshold: 0
        },
        column: {
          stacking: undefined,
          borderWidth: 1,
          borderColor: '#ffffff',
          pointPadding: 0.1,
          groupPadding: 0.15
        }
      },
      series: [
        ...chartData.map((truck, index) => ({
          name: truck.name,
          type: chartType,
          data: truck.data,
          color: truck.color,
          visible: index < 3,
          dashStyle: 'Solid' as const,
          zIndex: 5,
          lineWidth: 3,
        })),
        // Línea de media
        {
          name: 'Media + 1σ',
          type: 'line' as const,
          data: calculateAverageLine,
          color: '#0000007e',
          lineWidth: 1,
          dashStyle: 'Dash' as const,
          marker: {
            enabled: false
          },
          zIndex: 1,
          visible: true
        }
      ],
      legend: {
        enabled: true,
        layout: 'horizontal',
        align: 'center',
        verticalAlign: 'bottom',
        itemStyle: {
          color: '#374151'
        },
        maxHeight: 70, 
      },
      credits: {
        enabled: false
      }
    };
  }, [chartType, metricConfig, dates, chartData, calculateAverageLine, routeFilter, unitFilter]);

  return (
    <div className="relative flex flex-col w-full h-full bg-white p-3">
      <div className="absolute flex items-center space-x-2 top-1 left-1 z-10">
        <button
          onClick={() => setChartType('spline')}
          className={`px-3 py-1 text-xs rounded-md transition-colors ${
            chartType === 'spline'
              ? ' text-white' 
              : ' text-gray-700 hover:bg-gray-300'
          }`}
          style={{
            backgroundColor: chartType === 'spline' ? '#325cce' : '#e5e7eb',
            color: chartType === 'spline' ? '#ffffff' : '#374151'
          }}
        >
          📈 Lineal
        </button>
        <button
          onClick={() => setChartType('column')}
          className={`px-3 py-1 text-xs rounded-md transition-colors ${
            chartType === 'column'
              ? 'text-white' 
              : 'text-gray-700 hover:bg-gray-300'
          }`}
          style={{
            backgroundColor: chartType === 'column' ? '#325cce' : '#e5e7eb',
            color: chartType === 'column' ? '#ffffff' : '#374151'
          }}
        >
          📊 Barras
        </button>
      </div>

      <div className='flex-1 min-h-0'>
        {loading && (
          <div className='w-full h-[400px] flex items-center justify-center'>
            <Loader text="Cargando datos de operadores..." />
          </div>
        )}

        {error && (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <p className="text-red-500 mb-2">Error al cargar los datos: {error}</p>
              <p className="text-gray-500 text-sm">Verifique la conexión con el API</p>
            </div>
          </div>
        )}

        {!loading && !error && chartData.length > 0 && (
          <div className="w-full h-full">
            <HighchartsReact
              highcharts={Highcharts}
              options={options}
              containerProps={{ style: { height: '100%', width: '100%' } }}
            />
          </div>
        )}

        {!loading && !error && chartData.length === 0 && (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <div className="mb-4">
                <svg className="w-16 h-16 text-gray-400 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Sin datos para mostrar
              </h3>
              <p className="text-gray-600 mb-4">
                No se encontraron registros para el período y filtros seleccionados
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-1 grid grid-cols-4 grid-rows-[40px_40px] gap-1 text-center">
        <div className="bg-blue-50 p-1 rounded">
          <p className="text-[9px] text-blue-600 font-medium">Total Operadores</p>
          <p className="text-[14px] font-bold text-blue-800">{stats.totalTrucks} Operadores</p>
        </div>
        <div className="bg-sky-50 p-1 rounded-md">
          <p className="text-[9px] text-sky-600 font-medium">Total Toneladas</p>
          <p className="text-[14px] font-bold text-sky-800">{redondear(Number(stats.totalTonnage))} KTon</p>
        </div>
        <div className="bg-amber-50 p-1 rounded-md">
          <p className="text-[9px] text-amber-600 font-medium">Total Gal Operadores</p>
          <p className="text-[14px] font-bold text-amber-800">{redondear(Number(stats.totalGallonsTrucks))} GAL</p>
        </div>
        <div className="bg-emerald-50 p-1 rounded-md">
          <p className="text-[9px] text-emerald-600 font-medium">H Trabajadas</p>
          <p className="text-[14px] font-bold text-emerald-800">{redondear(Number(stats.totalHours))} h</p>
        </div>
        <div className="bg-blue-50 p-1 rounded-md">
          <p className="text-[9px] text-blue-600 font-medium">GL/KM</p>
          <p className="text-[14px] font-bold text-blue-800">{stats.gallonsPerKm} </p>
        </div>       
        <div className="bg-stone-50 p-1 rounded-md">
          <p className="text-[9px] text-stone-600 font-medium">GAL/KTon - Tramo</p>
          <p className="text-[14px] font-bold text-stone-800">{divide(Number(stats.gallonsPerTon))} </p>
        </div>
        <div className="bg-indigo-50 p-1 rounded-md">
          <p className="text-[9px] text-indigo-600 font-medium">DMT</p>
          <p className="text-[14px] font-bold text-indigo-800">{stats.dmt} </p>
        </div>

        <div className="bg-lime-50 p-1 rounded-md">
          <p className="text-[9px] text-lime-600 font-medium">CM</p>
          <p className="text-[14px] font-bold text-lime-800">{stats.cm} </p>
        </div>
      </div>
    </div>
  );
};

export default OperatorAreaChart;