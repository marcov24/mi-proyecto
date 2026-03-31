import { useMemo } from 'react';
import Highcharts from "highcharts";
import ChartContainer from './ChartContainer';

interface GeofenceSpeedChartsProps {
  data: { hour: number; avgSpeed: number; count: number }[];
}

const GeofenceSpeedCharts = ({ data }: GeofenceSpeedChartsProps) => {

  const chartsOptions = useMemo(() => {
    if (data.length === 0) return null;

    // Fill missing hours with 0
    const filledData = Array.from({ length: 24 }, (_, i) => {
      const found = data.find(d => d.hour === i);
      return found || { hour: i, avgSpeed: 0, count: 0 };
    });

    const categories = filledData.map(d => `${d.hour}:00`);
    const speedSeries = filledData.map(d => parseFloat(d.avgSpeed.toFixed(1)));
    const countSeries = filledData.map(d => d.count);

    const speedOptions: Highcharts.Options = {
      chart: { type: 'column', backgroundColor: 'transparent', height: 400 },
      title: { text: 'Velocidad Promedio por Hora', align: 'left' },
      xAxis: { categories: categories, crosshair: true },
      yAxis: {
        min: 0,
        title: { text: 'Speed (km/h)' },
        plotLines: [{
          value: data.reduce((acc, curr) => acc + curr.avgSpeed, 0) / (data.length || 1),
          color: 'red',
          dashStyle: 'Dash',
          width: 2,
          label: {
            text: `Media: ${(data.reduce((acc, curr) => acc + curr.avgSpeed, 0) / (data.length || 1)).toFixed(2)} km/h`
          },
          zIndex: 5
        }]
      },
      tooltip: {
        shared: true,
        // headerFormat: '<span style="font-size:10px">{point.key}</span><table>',
        // pointFormat: '<tr><td style="color:{series.color};padding:0">{series.name}: </td>' +
        //   '<td style="padding:0"><b>{point.y:.1f}</b></td></tr>',
        // footerFormat: '</table>',
      },
      plotOptions: {
        column: {
          pointPadding: 0.2,
          borderWidth: 0,
          dataLabels: { enabled: true, format: '{point.y:.1f}' }
        }
      },
      series: [{
        name: 'Velocidad Promedio',
        type: 'column',
        data: speedSeries,
        color: '#3b82f6'

      }]
    };

    const countOptions: Highcharts.Options = {
      chart: { type: 'area', backgroundColor: 'transparent', height: 400 },
      title: { text: 'Cantidad de Registros por Hora', align: 'left' },
      xAxis: { categories: categories, crosshair: true },
      yAxis: {
        min: 0,
        title: { text: 'Registros' },
        plotLines: [{
          value: data.reduce((acc, curr) => acc + curr.count, 0) / (data.length || 1),
          color: 'red',
          dashStyle: 'Dash',
          width: 2,
          label: {
            text: `Media: ${(data.reduce((acc, curr) => acc + curr.count, 0) / (data.length || 1)).toFixed(0)}`
          },
          zIndex: 5
        }]
      },
      tooltip: {
        shared: true
      },
      plotOptions: {
        area: {
          fillOpacity: 0.5,
          marker: { enabled: false },
          dataLabels: { enabled: false }
        }
      },
      series: [{
        name: 'Registros',
        type: 'area',
        data: countSeries,
        color: '#8b5cf6'
      }]
    };

    return { speedOptions, countOptions };
  }, [data]);


  if (!chartsOptions) return null;

  return (
    <ChartContainer leftOptions={chartsOptions.speedOptions} rightOptions={chartsOptions.countOptions} fullWidth={true} />
  );
};

export default GeofenceSpeedCharts;
