import { useEffect, useRef } from 'react';
import { Dashboards } from '@highcharts/dashboards';

interface DashboardProps {
  data: number[];
};

export const Dashboard = ({ data }: DashboardProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      Dashboards.board('dashboard-container', {
        dataPool: {
          connectors: [{
            id: 'sample-data',
            type: 'JSON',
            options: {
              data: data.map((value, index) => ({
                month: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio'][index] || `Mes ${index + 1}`,
                value: value,
                category: `Categoría ${index + 1}`
              }))
            }
          }]
        },
        gui: {
          layouts: [{
            rows: [{
              cells: [{
                id: 'cell-1',
                width: '50%'
              }, {
                id: 'cell-2',
                width: '50%'
              }]
            }, {
              cells: [{
                id: 'cell-3',
                width: '100%'
              }]
            }]
          }]
        },
        components: [{
          renderTo: 'cell-1',
          type: 'Highcharts',
          connector: {
            id: 'sample-data'
          },
          chartOptions: {
            title: { text: 'Gráfico de Líneas' },
            chart: { type: 'line' },
            series: [{
              type: 'line',
              name: 'Valores',
              colorByPoint: false
            }]
          }
        }, {
          renderTo: 'cell-2',
          type: 'Highcharts',
          connector: {
            id: 'sample-data'
          },
          chartOptions: {
            title: { text: 'Gráfico de Columnas' },
            chart: { type: 'column' },
            series: [{
              type: 'column',
              name: 'Valores',
              colorByPoint: true
            }]
          }
        }, {
          renderTo: 'cell-3',
          type: 'Grid',
          connector: {
            id: 'sample-data'
          }
        }]
      });
    }

    return () => {
      const dashboardContainer = document.getElementById('dashboard-container');
      if (dashboardContainer) {
        dashboardContainer.innerHTML = '';
      }
    };
  }, [data]);

  return (
    <div>
      <h2>Dashboard</h2>
      <div
        id="dashboard-container"
        ref={containerRef}
        style={{ height: '600px', width: '100%' }}
      />
    </div>
  );
};
