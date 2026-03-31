import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface ChartSplineProps {
  data: number[];
};

export const ChartSpline = ({ data }: ChartSplineProps) => {
  const options: Highcharts.Options = {
    title: {
      text: 'Gráfico de Conteo en Ranura'
    },
    xAxis: {
      categories: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio']
    },
    yAxis:{
      title: {
        text: 'Valores'
      }
    },
    series: [{
      type: 'spline',
      name: 'Contador',
      data: data
    }]
  };
  return (
    <>
      <HighchartsReact
        highcharts={Highcharts}
        options={options}
      />
    </>
  );
};