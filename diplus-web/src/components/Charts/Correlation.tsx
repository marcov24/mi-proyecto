import { useMemo, useState } from "react";
import type { ICicleDataGeneral } from "../../types/cicle";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import LoaderChart from "../RealTimeByDay/LoaderChart";
import { format } from "date-fns";

const CorrelationChart = ({ data, isLoading }: { data: ICicleDataGeneral[]; isLoading: boolean }) => {
  const [selectedXAxis, setSelectedXAxis] = useState<string>('velLLeno');
  const [selectedYAxis, setSelectedYAxis] = useState<string>('fuelFullTravel');
  const [showTooltip, setShowTooltip] = useState<boolean>(false);

  const getAxisLabel = (axis: string): string => {
    const labels: { [key: string]: string } = {
      velLLeno: 'Velocidad Lleno (km/h)',
      velVacio: 'Velocidad Vacío (km/h)',
      totalFuel: 'Combustible Total (gal)',
      fuelFullTravel: 'Combustible Lleno (gal)',
      fuelEmptyTravel: 'Combustible Vacío (gal)',
      fuelDumping: 'Combustible Descarga (gal)',
      fuelLoading: 'Combustible Carga (gal)',
      toneladasConCarryback: 'Toneladas con Carryback (T)',
      toneladasSinCarryback: 'Toneladas sin Carryback (T)',
      carryback: 'Carryback (T)',
      emptyTravelDuration: 'Duración Vacío (min)',
      fullTravelDuration: 'Duración Lleno (min)',
      loadingTime: 'Tiempo Carga (min)',
      queueTime: 'Tiempo Cola (min)',
      dmt: 'DMT Lleno (km)',
      dmtVacio: 'DMT Vacío (km)',
      equivalentFlatHaulDistanceLoad: 'Distancia Equivalente (km)'
    };
    return labels[axis] || axis;
  };

  const calculateCorrelation = (xValues: number[], yValues: number[]): number => {
    if (xValues.length !== yValues.length || xValues.length === 0) return 0;

    const n = xValues.length;
    const sumX = xValues.reduce((a, b) => a + b, 0);
    const sumY = yValues.reduce((a, b) => a + b, 0);
    const sumXY = xValues.reduce((sum, x, i) => sum + x * yValues[i], 0);
    const sumX2 = xValues.reduce((sum, x) => sum + x * x, 0);
    const sumY2 = yValues.reduce((sum, y) => sum + y * y, 0);

    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

    return denominator === 0 ? 0 : numerator / denominator;
  };

  const chartOptions = useMemo(() => {
    if (!data.length) return {};

    const xValues = data.map(d => d[selectedXAxis as keyof ICicleDataGeneral] as number);
    const yValues = data.map(d => d[selectedYAxis as keyof ICicleDataGeneral] as number);
    const correlation = calculateCorrelation(xValues, yValues);

    const scatterData = data.map((item, index) => ({
      x: xValues[index],
      y: yValues[index],
      truck: item.truck,
      datetime: item.datetime,
      timestamp: item.timestamp
    }));

    // Calcular línea de regresión
    const n = data.length;
    const sumX = xValues.reduce((a, b) => a + b, 0);
    const sumY = yValues.reduce((a, b) => a + b, 0);
    const sumXY = xValues.reduce((sum, x, i) => sum + x * yValues[i], 0);
    const sumX2 = xValues.reduce((sum, x) => sum + x * x, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);
    const regressionLine = [
      [minX, slope * minX + intercept],
      [maxX, slope * maxX + intercept]
    ];

    return {
      chart: {
        type: 'scatter',
        zoomType: 'xy',
        backgroundColor: 'transparent',
        height: 220
      },
      title: {
        text: `Coeficiente de correlación: ${correlation.toFixed(4)}`,
        style: {
          color: correlation > 0.7 ? '#10b981' : correlation > 0.3 ? '#f59e0b' : '#ef4444',
          fontSize: "12px"
        }
      },
      xAxis: {
        title: {
          text: getAxisLabel(selectedXAxis),
          style: { color: '#374151', fontWeight: 'bold', fontSize: '10px' }
        },
        gridLineWidth: 1,
        gridLineColor: '#e5e7eb'
      },
      yAxis: {
        title: {
          text: getAxisLabel(selectedYAxis),
          style: { color: '#374151', fontWeight: 'bold', fontSize: '10px' }
        },
        gridLineWidth: 1,
        gridLineColor: '#e5e7eb'
      },
      tooltip: {
        useHTML: true,
        backgroundColor: "#111214",
        borderWidth: 0,
        borderRadius: 10,
        formatter: function(): string {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const point = (this as any).point;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const tooltipContext = this as any;
          return `
            <div class="bg-transparent text-white rounded-md text-xs">
              <div><strong>Camión:</strong> ${point.truck}</div>
              <div><strong>Fecha:</strong> ${format(new Date(point.datetime), 'dd/MM/yyyy')}</div>
              <div><strong>${getAxisLabel(selectedXAxis)}:</strong> ${tooltipContext.x.toFixed(2)}</div>
              <div><strong>${getAxisLabel(selectedYAxis)}:</strong> ${tooltipContext.y.toFixed(2)}</div>
            </div>
          `;
        }
      },
      plotOptions: {
        scatter: {
          marker: {
            radius: 1,
            states: {
              hover: {
                enabled: true,
                lineColor: 'rgb(100,100,100)'
              }
            }
          },
          states: {
            hover: {
              marker: {
                enabled: false
              }
            }
          }
        }
      },
      series: [
        {
          name: 'Datos',
          color: '#3b82f6',
          data: scatterData,
          type: 'scatter'
        },
        {
          name: 'Línea de regresión',
          data: regressionLine,
          type: 'line',
          color: '#ef4444',
          marker: {
            enabled: false
          },
          states: {
            hover: {
              lineWidth: 0
            }
          },
          enableMouseTracking: false,
          dashStyle: 'Dash'
        }
      ],
      legend: {
        enabled: false,
        align: 'right',
        verticalAlign: 'top',
        layout: 'vertical',
        x: -10,
        y: 100
      },
      credits: {
        enabled: false
      }
    };
  }, [data, selectedXAxis, selectedYAxis]);

  if (isLoading) return <LoaderChart />;
  if (!data || data.length === 0) return <p className="text-xs text-zinc-400">No hay datos</p>;
  
  return (
    <div>
      <div className="grid grid-cols-3 mb-2">
        <div className="flex flex-row items-center gap-1">
          <label className="text-[10px] font-medium text-gray-700">Eje X:</label>
          <select
            value={selectedXAxis}
            onChange={(e) => setSelectedXAxis(e.target.value)}
            className="px-2 py-1 text-[10px] border border-gray-300 rounded"
          >
            <option value="velLLeno">Velocidad Lleno</option>
            <option value="velVacio">Velocidad Vacío</option>
            <option value="totalFuel">Combustible Total</option>
            <option value="fuelFullTravel">Combustible Lleno</option>
            <option value="fuelEmptyTravel">Combustible Vacío</option>
            <option value="toneladasConCarryback">Toneladas con Carryback</option>
            <option value="emptyTravelDuration">Duración Vacío</option>
            <option value="fullTravelDuration">Duración Lleno</option>
            <option value="dmt">DMT Lleno</option>
            <option value="dmtVacio">DMT Vacío</option>
          </select>
        </div>

        <div className="flex flex-row items-center gap-1">
          <label className="text-[10px] font-medium text-gray-700">Eje Y:</label>
          <select 
            value={selectedYAxis} 
            onChange={(e) => setSelectedYAxis(e.target.value)}
            className="px-1 py-1 text-[10px] border border-gray-300 rounded"
          >
            <option value="velLLeno">Velocidad Lleno</option>
            <option value="velVacio">Velocidad Vacío</option>
            <option value="totalFuel">Combustible Total</option>
            <option value="fuelFullTravel">Combustible Lleno</option>
            <option value="fuelEmptyTravel">Combustible Vacío</option>
            <option value="toneladasConCarryback">Toneladas con Carryback</option>
            <option value="emptyTravelDuration">Duración Vacío</option>
            <option value="fullTravelDuration">Duración Lleno</option>
            <option value="dmt">DMT Lleno</option>
            <option value="dmtVacio">DMT Vacío</option>
          </select>
        </div>

        <div className="relative inline-block ml-auto">
          <button
            className="flex items-center gap-2 px-3 py-2 text-[10px] bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors"
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
            onClick={() => setShowTooltip(!showTooltip)}
          >
            <span>💡</span>
            <span>Interpretación</span>
          </button>
          
          {showTooltip && (
            <div className="absolute right-0 top-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg p-4 z-10 w-96">
              <h4 className="text-sm font-semibold text-gray-800 mb-3">
                💡 Interpretación de la Correlación:
              </h4>
              <ul className="text-xs space-y-1 grid grid-cols-1 gap-1">
                <li className="text-green-600 text-[10px]">
                  <strong>+1:</strong> Correlación positiva perfecta
                </li>
                <li className="text-green-600 text-[10px]">
                  <strong>+0.7 a +0.9:</strong> Correlación positiva fuerte
                </li>
                <li className="text-yellow-600 text-[10px]">
                  <strong>+0.3 a +0.7:</strong> Correlación positiva moderada
                </li>
                <li className="text-red-500 text-[10px]">
                  <strong>-0.3 a +0.3:</strong> Correlación débil o nula
                </li>
                <li className="text-yellow-600 text-[10px]">
                  <strong>-0.3 a -0.7:</strong> Correlación negativa moderada
                </li>
                <li className="text-green-600 text-[10px]">
                  <strong>-0.7 a -0.9:</strong> Correlación negativa fuerte
                </li>
                <li className="text-green-600 text-[10px]">
                  <strong>-1:</strong> Correlación negativa perfecta
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
      
      <HighchartsReact
        highcharts={Highcharts}
        options={chartOptions}
      />
    </div>
  );
}

export default CorrelationChart