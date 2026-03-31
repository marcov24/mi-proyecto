import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface ChartLineProps {
  data: number[];
};

export const ChartLine = ({ data }: ChartLineProps) => {
  const options: Highcharts.Options = {
    title: {
      text: 'Gráfico de Conteo en Línea'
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
      type: 'line',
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