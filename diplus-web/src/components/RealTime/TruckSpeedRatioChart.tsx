import { useEffect, useState } from 'react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import Loader from '../Loader';
import type { ITracingData } from '../../types/truck';
import ExcelExportButton from '../ui/ExcelExportButton';
import { format, parseISO, addHours, subHours } from 'date-fns';

interface ProcessedChartData {
  name: string;
  data: [number, number][];
  color: string;
  yAxis: number;
  type: 'line' | 'spline';
}

type GroupMode = 'none' | 'hour' | 'day' | 'individual';

interface ChartExportRow {
  'Camión': string;
  'Fecha y Hora': string;
  'Velocidad (km/h)': number;
  'Consumo (gal/h)': number;
  'Tipo de Métrica': 'Velocidad' | 'Consumo';
  'Modo de Agrupación': 'Individual' | 'Por Hora' | 'Por Día y Hora' | 'Sin Filtro';
  'Ruta': string;
}

interface TruckAreaChartProps {
  isLoading: boolean,
  routeFilter: string,
  tracingData: ITracingData[],
  height?: number,
  groupMode?: GroupMode,
  showExportButton?: boolean,
}

const TruckSpeedRatioChart = ({ routeFilter, tracingData, isLoading, height, groupMode = 'none', showExportButton = false } : TruckAreaChartProps) => {
  const [chartData, setChartData] = useState<ProcessedChartData[]>([]);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);
  const [showDataLabels, setShowDataLabels] = useState(true);

  const truckColors = [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
    '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
    '#14b8a6', '#f43f5e', '#a855f7', '#22c55e', '#fb7185'
  ];

  const ratioColors = [
    '#3b82f680', '#ef444480', '#10b98180', '#f59e0b80', '#8b5cf680',
    '#ec489980', '#06b6d480', '#84cc1680', '#f9731680', '#6366f180',
    '#14b8a680', '#f43f5e80', '#a855f780', '#22c55e80', '#fb718580'
  ];

  const processDataIndividual = (apiData: ITracingData[]) => {
    const filteredData = routeFilter ? apiData.filter(item => item.direction === routeFilter) : apiData;
    const groupedByUnit = filteredData.reduce((acc, item) => {
      if (!acc[item.unit]) {
        acc[item.unit] = [];
      }
      acc[item.unit].push(item);
      return acc;
    }, {} as Record<string, ITracingData[]>);

    const chartSeries: ProcessedChartData[] = [];

    Object.entries(groupedByUnit).forEach(([unit, unitData], index) => {
      const sortedData = unitData.sort((a, b) => 
        new Date(a.timeIn_dt).getTime() - new Date(b.timeIn_dt).getTime()
      );

      const speedPoints: [number, number][] = sortedData.map(item => {
        const timeIn = new Date(item.timeIn_dt);
        const speed = parseFloat(item.avgSpeed);
        return [
          timeIn.getTime(),
          Math.round(speed * 100) / 100
        ];
      });

      chartSeries.push({
        name: `${unit} - Velocidad`,
        data: speedPoints,
        color: truckColors[index % truckColors.length],
        yAxis: 0,
        type: 'spline'
      });

      const ratioPoints: [number, number][] = sortedData.map(item => {
        const timeIn = new Date(item.timeIn_dt);
        const duration = Number(item.durationIn_min) - Number(item.parking_min);
        const ratio = duration > 0 ? item.fuel / (duration / 60) : 0;
        return [
          timeIn.getTime(),
          Math.round(ratio * 100) / 100
        ];
      });

      chartSeries.push({
        name: `${unit} - gal/h`,
        data: ratioPoints,
        color: ratioColors[index % ratioColors.length],
        yAxis: 1,
        type: 'spline'
      });
    });
    
    setChartData(chartSeries);
    
    const totalPoints = chartSeries.reduce((sum, series) => sum + series.data.length, 0);
    setShowDataLabels(totalPoints <= 40);
    
    if (!hasInitiallyLoaded) {
      setHasInitiallyLoaded(true);
    }
  };

  const processDataNoGrouping = (apiData: ITracingData[]) => {
    const filteredData = routeFilter ? apiData.filter(item => item.direction === routeFilter) : apiData;
    const now = new Date();
    
    const twelveHoursAgo = new Date(now.getTime() - (12 * 60 * 60 * 1000));
    const dataFiltered = filteredData.filter(item => {
      const timeIn = new Date(item.timeIn_dt);
      return timeIn >= twelveHoursAgo && timeIn <= now;
    });

    const groupedByUnit = dataFiltered.reduce((acc, item) => {
      if (!acc[item.unit]) {
        acc[item.unit] = [];
      }
      acc[item.unit].push(item);
      return acc;
    }, {} as Record<string, ITracingData[]>);

    const chartSeries: ProcessedChartData[] = [];

    Object.entries(groupedByUnit).forEach(([unit, unitData], index) => {
      const sortedData = unitData.sort((a, b) => 
        new Date(a.timeIn_dt).getTime() - new Date(b.timeIn_dt).getTime()
      );

      const speedPoints: [number, number][] = sortedData.map(item => {
        const timeIn = new Date(item.timeIn_dt);
        const speed = parseFloat(item.avgSpeed);
        return [
          timeIn.getTime(),
          Math.round(speed * 100) / 100
        ];
      });

      chartSeries.push({
        name: `${unit} - Velocidad`,
        data: speedPoints,
        color: truckColors[index % truckColors.length],
        yAxis: 0,
        type: 'spline'
      });

      const ratioPoints: [number, number][] = sortedData.map(item => {
        const timeIn = new Date(item.timeIn_dt);
        const duration = Number(item.durationIn_min) - Number(item.parking_min);
        const ratio = duration > 0 ? item.fuel / (duration / 60) : 0;
        return [
          timeIn.getTime(),
          Math.round(ratio * 100) / 100
        ];
      });

      chartSeries.push({
        name: `${unit} - gal/h`,
        data: ratioPoints,
        color: ratioColors[index % ratioColors.length],
        yAxis: 1,
        type: 'spline'
      });
    });
    
    setChartData(chartSeries);
    
    const totalPoints = chartSeries.reduce((sum, series) => sum + series.data.length, 0);
    setShowDataLabels(totalPoints <= 40);
    
    if (!hasInitiallyLoaded) {
      setHasInitiallyLoaded(true);
    }
  };

  const processDataByHour = (apiData: ITracingData[]) => {
    const filteredData = routeFilter ? apiData.filter(item => item.direction === routeFilter) : apiData;
    
    const groupedByUnitDayHour = filteredData.reduce((acc, item) => {
      const isoString = item.timeIn_dt.includes('T') ? item.timeIn_dt : item.timeIn_dt.replace(' ', 'T');
      const timeInPeru = parseISO(isoString);
      const timeIn = addHours(timeInPeru, 5);
      const dayKey = format(timeIn, 'yyyy-MM-dd');
      const hourKey = timeIn.getHours();
      const unitKey = item.unit;
      
      const key = `${unitKey}-${dayKey}-${hourKey}`;
      
      if (!acc[key]) {
        acc[key] = {
          unit: unitKey,
          day: dayKey,
          hour: hourKey,
          items: []
        };
      }
      acc[key].items.push(item);
      return acc;
    }, {} as Record<string, { unit: string, day: string, hour: number, items: ITracingData[] }>);

    const aggregatedData = Object.values(groupedByUnitDayHour).map(group => {
      const avgSpeed = group.items.reduce((sum, item) => sum + parseFloat(item.avgSpeed), 0) / group.items.length;
      const avgFuel = group.items.reduce((sum, item) => sum + item.fuel, 0) / group.items.length;
      const avgDuration = group.items.reduce((sum, item) => sum + (Number(item.durationIn_min) - Number(item.parking_min)), 0) / group.items.length;
      const peruDate = parseISO(`${group.day}T${group.hour.toString().padStart(2, '0')}:00:00`);
      const timeStamp = subHours(peruDate, 5).getTime();
  
      return {
        unit: group.unit,
        day: group.day,
        hour: group.hour,
        avgSpeed: Math.round(avgSpeed * 100) / 100,
        ratio: Math.round((avgFuel / (avgDuration / 60)) * 100) / 100,
        timestamp: timeStamp
      };
    });

    const unitGroups = aggregatedData.reduce((acc, item) => {
      if (!acc[item.unit]) {
        acc[item.unit] = [];
      }
      acc[item.unit].push(item);
      return acc;
    }, {} as Record<string, typeof aggregatedData>);

    const chartSeries: ProcessedChartData[] = [];

    Object.entries(unitGroups).forEach(([unit, unitData], index) => {
      const sortedData = unitData.sort((a, b) => a.timestamp - b.timestamp);

      const speedPoints: [number, number][] = sortedData.map(item => [
        item.timestamp,
        item.avgSpeed
      ]);

      chartSeries.push({
        name: `${unit} - Velocidad`,
        data: speedPoints,
        color: truckColors[index % truckColors.length],
        yAxis: 0,
        type: 'spline'
      });

      const ratioPoints: [number, number][] = sortedData.map(item => [
        item.timestamp,
        item.ratio
      ]);

      chartSeries.push({
        name: `${unit} - gal/h`,
        data: ratioPoints,
        color: ratioColors[index % ratioColors.length],
        yAxis: 1,
        type: 'spline'
      });
    });
    
    setChartData(chartSeries);
    
    const totalPoints = chartSeries.reduce((sum, series) => sum + series.data.length, 0);
    setShowDataLabels(totalPoints <= 40);
    
    if (!hasInitiallyLoaded) {
      setHasInitiallyLoaded(true);
    }
  };

  const processDataByDay = (apiData: ITracingData[]) => {
    const filteredData = routeFilter ? apiData.filter(item => item.direction === routeFilter) : apiData;
    
    const groupedByUnitDay = filteredData.reduce((acc, item) => {
      const isoString = item.timeIn_dt.includes('T') ? item.timeIn_dt : item.timeIn_dt.replace(' ', 'T');
      const timeInPeru = parseISO(isoString);
      const timeIn = addHours(timeInPeru, 5);
      const dayKey = format(timeIn, 'yyyy-MM-dd');
      const unitKey = item.unit;
      
      const key = `${unitKey}-${dayKey}`;
      
      if (!acc[key]) {
        acc[key] = {
          unit: unitKey,
          day: dayKey,
          items: []
        };
      }
      acc[key].items.push(item);
      return acc;
    }, {} as Record<string, { unit: string, day: string, items: ITracingData[] }>);

    const aggregatedData = Object.values(groupedByUnitDay).map(group => {
      const avgSpeed = group.items.reduce((sum, item) => sum + parseFloat(item.avgSpeed), 0) / group.items.length;
      const avgFuel = group.items.reduce((sum, item) => sum + item.fuel, 0) / group.items.length;
      const avgDuration = group.items.reduce((sum, item) => sum + (Number(item.durationIn_min) - Number(item.parking_min)), 0) / group.items.length;
      
      const peruDateString = `${group.day}`;
      const timeStamp = new Date(peruDateString).getTime();

      return {
        unit: group.unit,
        day: group.day,
        avgSpeed: Math.round(avgSpeed * 100) / 100,
        ratio: Math.round((avgFuel / (avgDuration / 60)) * 100) / 100,
        timestamp: timeStamp
      };
    });

    const unitGroups = aggregatedData.reduce((acc, item) => {
      if (!acc[item.unit]) {
        acc[item.unit] = [];
      }
      acc[item.unit].push(item);
      return acc;
    }, {} as Record<string, typeof aggregatedData>);

    const chartSeries: ProcessedChartData[] = [];

    Object.entries(unitGroups).forEach(([unit, unitData], index) => {
      const sortedData = unitData.sort((a, b) => a.timestamp - b.timestamp);

      const speedPoints: [number, number][] = sortedData.map(item => [
        item.timestamp,
        item.avgSpeed
      ]);

      chartSeries.push({
        name: `${unit} - Velocidad`,
        data: speedPoints,
        color: truckColors[index % truckColors.length],
        yAxis: 0,
        type: 'spline'
      });

      const ratioPoints: [number, number][] = sortedData.map(item => [
        item.timestamp,
        item.ratio
      ]);

      chartSeries.push({
        name: `${unit} - gal/h`,
        data: ratioPoints,
        color: ratioColors[index % ratioColors.length],
        yAxis: 1,
        type: 'spline'
      });
    });
    
    setChartData(chartSeries);
    
    const totalPoints = chartSeries.reduce((sum, series) => sum + series.data.length, 0);
    setShowDataLabels(totalPoints <= 40);
    
    if (!hasInitiallyLoaded) {
      setHasInitiallyLoaded(true);
    }
  };

  const getExportData = (): ChartExportRow[] => {
    const exportData: ChartExportRow[] = [];
    
    chartData.forEach(series => {
      const isVelocity = series.name.includes('Velocidad');
      const truckName = series.name.replace(' - Velocidad', '').replace(' - gal/h', '');
      const modeText = groupMode === 'day' ? 'Por Día y Hora' : groupMode === 'hour' ? 'Por Hora' : groupMode === 'individual' ? 'Sin Filtro' : 'Individual';
      
      series.data.forEach(([timestamp, value]) => {
        const date = new Date(timestamp);
        const dateTimeString = groupMode === 'day' 
          ? date.toLocaleString('es-ES')
          : groupMode === 'hour'
          ? date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
          : date.toLocaleString('es-ES');
        
        exportData.push({
          'Camión': truckName,
          'Fecha y Hora': dateTimeString,
          'Velocidad (km/h)': isVelocity ? value : 0,
          'Consumo (gal/h)': !isVelocity ? value : 0,
          'Tipo de Métrica': isVelocity ? 'Velocidad' : 'Consumo',
          'Modo de Agrupación': modeText,
          'Ruta': routeFilter || 'Todas las rutas'
        });
      });
    });
    
    // Ordenar por camión, luego por fecha
    return exportData.sort((a, b) => {
      if (a['Camión'] !== b['Camión']) {
        return a['Camión'].localeCompare(b['Camión']);
      }
      return a['Fecha y Hora'].localeCompare(b['Fecha y Hora']);
    });
  };



  const options: Highcharts.Options = {
    chart: {
      type: 'line',
      backgroundColor: 'transparent',
      height: height || 350,
    },
    title: {
      text: `Análisis Tramo ${routeFilter}`,
      style: {
        fontSize: '18px',
        fontWeight: 'bold',
        color: '#1f2937'
      }
    },
    subtitle: {
      text: '',
      style: {
        fontSize: '14px',
        color: '#6b7280'
      }
    },
      xAxis: {
      type: 'datetime',
      title: {
        text: groupMode === 'day' ? 'Fecha y Hora' : groupMode === 'hour' ? 'Fecha y Hora' : 'Tiempo',
        style: {
          color: '#374151',
          fontWeight: 'bold'
        }
      },
      labels: {
        format: groupMode === 'day' ? '{value:%d/%m}' : groupMode === 'hour' ? '{value:%d/%m %H:%M}' : '{value:%d/%m %H:%M}',
        style: {
          color: '#6b7280',
          fontSize: '10px'
        },
        rotation: -45,
        align: 'right'
      }
    },
    yAxis: [
      {
        title: {
          text: 'Velocidad (km/h)',
          style: {
            color: '#374151',
            fontWeight: 'bold'
          }
        },
        labels: {
          format: '{value} km/h',
          style: {
            color: '#6b7280'
          }
        },
        min: 0,
        opposite: false
      },
      {
        title: {
          text: 'gal/h',
          style: {
            color: '#dc2626',
            fontWeight: 'bold'
          }
        },
        labels: {
          format: '{value} gal/h',
          style: {
            color: '#dc2626'
          }
        },
        min: 0,
        opposite: true
      }
    ],
    tooltip: {
      shared: true,
      headerFormat: '<b>{point.key:%d/%m %H:%M}</b><br/>',
      pointFormat: '<span style="color:{series.color}">●</span> <b>{series.name}</b>: <b>{point.y}</b> {series.options.custom?.unit}<br/>',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#e5e7eb',
      borderRadius: 8,
      shadow: true,
      formatter: function() {
        const dateFormat = groupMode === 'day' ? '%d/%m' : '%d/%m %H:%M';
        let tooltipText = `<b>${Highcharts.dateFormat(dateFormat, this.x || 0)}</b><br/>`;
        
        this.points?.forEach(point => {
          const isRatio = point.series.name.includes('gal/h');
          const unit = isRatio ? 'gal/h' : 'km/h';
          const cleanName = point.series.name.replace(/ - gal\/h| - Velocidad/, '');
          tooltipText += `<span style="color:${point.series.color}">●</span> <b>${cleanName}</b>: <b>${point.y}</b> ${unit}<br/>`;
        });
        
        return tooltipText;
      }
    },
    plotOptions: {
      line: {
        lineWidth: 2,
        marker: {
          enabled: true,
          radius: 4,
          lineWidth: 2,
          lineColor: '#ffffff'
        },
        states: {
          hover: {
            lineWidth: 3
          }
        },
        // 🆕 Etiquetas de datos permanentes sobre los puntos
        dataLabels: {
          enabled: showDataLabels,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          borderColor: '#e5e7eb',
          borderRadius: 3,
          borderWidth: 1,
          padding: 2,
          style: {
            fontSize: '9px',
            fontWeight: 'bold',
            textOutline: 'none',
            color: '#374151'
          },
          formatter: function() {
            const isRatio = this.series.name.includes('gal/h');
            const unit = isRatio ? 'gal/h' : 'km/h';
            return `${this.y} ${unit}`;
          },
          verticalAlign: 'bottom',
          y: -8,
          crop: false,
          overflow: 'allow'
        }
      },
      spline: {
        lineWidth: 2,
        marker: {
          enabled: true,
          radius: 4,
          lineWidth: 2,
          lineColor: '#ffffff'
        },
        states: {
          hover: {
            lineWidth: 3
          }
        },
        // 🆕 Etiquetas de datos permanentes sobre los puntos
        dataLabels: {
          enabled: showDataLabels,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          borderColor: '#e5e7eb',
          borderRadius: 3,
          borderWidth: 1,
          padding: 2,
          style: {
            fontSize: '9px',
            fontWeight: 'bold',
            textOutline: 'none',
            color: '#374151'
          },
          formatter: function() {
            const isRatio = this.series.name.includes('gal/h');
            const unit = isRatio ? 'gal/h' : 'km/h';
            return `${this.y} ${unit}`;
          },
        }
      }
    },
    series: chartData.map((truck, index) => ({
      name: truck.name,
      type: truck.type,
      data: truck.data,
      color: truck.color,
      yAxis: truck.yAxis,
      visible: index < 16,
      dashStyle: truck.name.includes('gal/h') ? 'Dash' : 'Solid',
      // 🆕 Configuración específica de etiquetas por serie
      dataLabels: {
        enabled: showDataLabels,
        style: {
          color: truck.color,
          fontSize: '9px',
          fontWeight: 'bold'
        }
      }
    })),
    legend: {
      enabled: true,
      layout: 'horizontal',
      align: 'center',
      verticalAlign: 'bottom',
      itemStyle: {
        color: '#374151',
        fontSize: '11px'
      },
      maxHeight: 100
    },
    credits: {
      enabled: false
    }
  };

  useEffect(() => {
    if (tracingData && tracingData.length > 0) {
      switch (groupMode) {
        case 'day':
          console.log('Procesando datos por día');
          processDataByDay(tracingData);
          break;
        case 'hour':
          console.log('Procesando datos por hora');
          processDataByHour(tracingData);
          break;
        case 'individual':
          console.log('Procesando datos individuales');
          processDataIndividual(tracingData);
          break;
        default:
          processDataNoGrouping(tracingData);
          break;
      }
    } else {
      setChartData([]);
      if (!hasInitiallyLoaded) {
        setHasInitiallyLoaded(true);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeFilter, tracingData, groupMode]);

  const shouldShowLoader = isLoading && !hasInitiallyLoaded;

  return (
    <div className="relative flex flex-col w-full h-full bg-white p-0">
      {/* Header con botón de exportar - solo si showExportButton es true */}
      {showExportButton && (
        <div className="flex justify-end p-4 pb-2">
          <ExcelExportButton
            data={getExportData()}
            filename={`grafico_velocidad_consumo${routeFilter ? `_${routeFilter.replace(/\s+/g, '_')}` : ''}${groupMode !== 'none' ? `_${groupMode}` : ''}`}
            sheetName="Datos Gráfico"
            variant="outline"
            size="sm"
            disabled={chartData.length === 0}
          >
            📊 Exportar Excel
          </ExcelExportButton>
        </div>
      )}
      
      <div className={`flex-1 min-h-0 ${showExportButton ? '' : 'pt-4'}`}>
        {shouldShowLoader && (
          <Loader text={
            groupMode === 'day' ? "Cargando datos agrupados por día y hora..." :
            groupMode === 'hour' ? "Cargando datos agrupados por hora..." :
            groupMode === 'individual' ? "Cargando todos los datos..." :
            "Cargando datos de últimas 12 horas..."
          } />
        )}

        {!shouldShowLoader && chartData.length === 0 && (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <p className="text-gray-500 text-lg">📈 No hay datos disponibles</p>
              <p className="text-gray-400 text-sm mt-2">
                { groupMode === 'day' ? 'No se encontraron datos para agrupar por día y hora' :
                  groupMode === 'hour' ? 'No se encontraron datos para agrupar por hora' :
                  groupMode === 'individual' ? 'No se encontraron datos para el período seleccionado' :
                  'No se encontraron datos de las últimas 12 horas'}
              </p>
              <p className="text-gray-400 text-xs mt-1">Ruta: {routeFilter}</p>
            </div>
          </div>
        )}

        {chartData.length > 0 && !shouldShowLoader && (
          <div className="w-full h-full">
            <HighchartsReact
              highcharts={Highcharts}
              options={options}
              containerProps={{ style: { height: '100%', width: '100%' } }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default TruckSpeedRatioChart;