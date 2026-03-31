import React from 'react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

type TableRow = {
  fecha: string;
  [grouping: string]: string | number;
};

interface ComparativeReportChartsProps {
  allGroupings: string[];
  totalesPorColumna: { [key: string]: number };
  totalesDistance: { [key: string]: number };
  totalesEngineHour: { [key: string]: number };
  totalesRatio: { [key: string]: number };
  tableData: TableRow[];
  fuelCost: number;
  totalesExcelPorEquipo?: { [key: string]: number };
  totalesApiPorEquipo?: { [key: string]: number };
}

const ComparativeReportCharts: React.FC<ComparativeReportChartsProps> = ({
  allGroupings,
  totalesPorColumna,
  totalesEngineHour,
  totalesRatio,
  tableData,
  totalesExcelPorEquipo = {},
  totalesApiPorEquipo = {},
}) => {
  return (
    <div className="p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-4">
        {/* Gráfico de Dona: Distribución de Consumo */}
        <div className="col-span-2 bg-white border border-zinc-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Distribución de Consumo</h3>
          <HighchartsReact
            highcharts={Highcharts}
            options={{
              chart: {
                type: 'pie',
                height: 320,
                backgroundColor: 'transparent'
              },
              credits: { enabled: false },
              title: { text: null },
              plotOptions: {
                pie: {
                  innerSize: '60%',
                  dataLabels: {
                    enabled: true,
                    format: '{point.name}<br>{point.percentage:.1f}%',
                    style: { fontSize: '9px' }
                  }
                }
              },
              series: [{
                name: 'Consumo',
                data: allGroupings.map((grouping, index) => ({
                  name: grouping,
                  y: totalesPorColumna[grouping] || 0,
                  color: `hsl(${(index * 360) / allGroupings.length}, 70%, 50%)`
                }))
              }]
            }}
          />
        </div>

        <div className="col-span-4 bg-white border border-zinc-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Consumo, Horas y Ratio por Equipo</h3>
          <HighchartsReact
            highcharts={Highcharts}
            options={{
              chart: {
                type: 'column',
                height: 320,
                backgroundColor: 'transparent'
              },
              credits: { enabled: false },
              title: { text: null },
              xAxis: {
                categories: allGroupings,
                labels: { style: { fontSize: '10px' } }
              },
              yAxis: [{
                title: { text: 'Galones', style: { fontSize: '10px', color: '#3B82F6' } },
                labels: { 
                  style: { fontSize: '10px', color: '#3B82F6' }
                }
              }],
              legend: { 
                enabled: true,
                itemStyle: { fontSize: '10px' },
                align: 'center',
                verticalAlign: 'bottom'
              },
              plotOptions: {
                column: {
                  dataLabels: {
                    enabled: true,
                    style: { fontSize: '9px' }
                  }
                }
              },
              series: [{
                name: 'Consumo (gal)',
                data: allGroupings.map(grouping => ({
                  name: grouping,
                  y: totalesPorColumna[grouping] || 0
                })),
                color: '#3B82F6',
                yAxis: 0,
                dataLabels: {
                  format: '{y:.1f} gal'
                }
              }, {
                name: 'Cantidad (gal)',
                data: allGroupings.map(grouping => ({
                  name: grouping,
                  y: totalesExcelPorEquipo[grouping] || 0
                })),
                color: '#DC2626',
                yAxis: 0,
                dataLabels: {
                  format: '{y:.1f} gal'
                }
              }, {
                name: 'Cantidad (gal)',
                data: allGroupings.map(grouping => ({
                  name: grouping,
                  y: totalesApiPorEquipo[grouping] || 0
                })),
                color: '#16A34A',
                yAxis: 0,
                dataLabels: {
                  format: '{y:.1f} gal'
                }
              }]
            }}
          />
        </div>

        {/* Gráfico de Líneas: Tendencia por Fecha */}
        <div className="col-span-3 bg-white border border-zinc-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Tendencia de Consumo por Equipo</h3>
          <HighchartsReact
            highcharts={Highcharts}
            options={{
              chart: {
                type: 'line',
                height: 320,
                backgroundColor: 'transparent'
              },
              credits: { enabled: false },
              title: { text: null },
              xAxis: {
                categories: tableData.map(row => row.fecha as string),
                labels: { 
                  style: { fontSize: '9px' },
                  rotation: -45
                }
              },
              yAxis: {
                title: { text: 'Galones', style: { fontSize: '10px' } },
                labels: { style: { fontSize: '10px' } }
              },
              legend: { 
                enabled: true,
                itemStyle: { fontSize: '9px' },
                align: 'center',
                verticalAlign: 'top',
                layout: 'horizontal'
              },
              plotOptions: {
                line: {
                  dataLabels: {
                    enabled: false
                  },
                  marker: {
                    enabled: true,
                    radius: 3
                  }
                }
              },
              series: [
                // Serie para el total
                {
                  name: 'TOTAL',
                  data: tableData.map(row => row['TOTAL'] as number),
                  color: '#374151',
                  lineWidth: 3,
                  marker: {
                    radius: 4
                  },
                  visible: false
                },
                // Series para cada grupo
                ...allGroupings.map((grouping, index) => ({
                  name: grouping,
                  data: tableData.map(row => (row[grouping] as number) || 0),
                  color: `hsl(${(index * 360) / allGroupings.length}, 70%, 50%)`,
                  lineWidth: 2
                }))
              ]
            }}
          />
        </div>

        {/* Tendencia de Ratio Diario */}
        <div className="col-span-3 bg-white border border-zinc-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Tendencia de Ratio por Equipo</h3>
          <HighchartsReact
            highcharts={Highcharts}
            options={{
              chart: {
                type: 'line',
                height: 320,
                backgroundColor: 'transparent'
              },
              credits: { enabled: false },
              title: { text: null },
              xAxis: {
                categories: tableData.map(row => row.fecha as string),
                labels: { 
                  style: { fontSize: '9px' },
                  rotation: -45
                }
              },
              yAxis: {
                title: { text: 'Gal/h', style: { fontSize: '10px' } },
                labels: { style: { fontSize: '10px' } }
              },
              legend: { 
                enabled: true,
                itemStyle: { fontSize: '9px' },
                align: 'center',
                verticalAlign: 'top',
                layout: 'horizontal'
              },
              plotOptions: {
                line: {
                  dataLabels: {
                    enabled: false
                  },
                  marker: {
                    enabled: true,
                    radius: 3
                  }
                }
              },
              series: [
                // Serie para el total
                {
                  name: 'TOTAL',
                  data: tableData.map(row => {
                    const ratio = row['TOTAL_ratio'] as number;
                    return ratio && isFinite(ratio) ? ratio : 0;
                  }),
                  color: '#374151',
                  lineWidth: 3,
                  marker: {
                    radius: 4
                  },
                  visible: false
                },
                // Series para cada grupo
                ...allGroupings.map((grouping, index) => ({
                  name: grouping,
                  data: tableData.map(row => {
                    const ratio = row[`${grouping}_ratio`] as number;
                    return ratio && isFinite(ratio) ? ratio : 0;
                  }),
                  color: `hsl(${(index * 360) / allGroupings.length}, 70%, 50%)`,
                  lineWidth: 2
                }))
              ]
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default ComparativeReportCharts;