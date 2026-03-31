import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface ChartAreaProps {
  data: number[];
};

export const ChartArea = ({ data }: ChartAreaProps) => {
  const options: Highcharts.Options = {
    title: {
      text: 'Gráfico de Área'
    },
    xAxis: {
      categories: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio']
    },
    yAxis: {
      title: {
        text: 'Valores'
      }
    },
    series: [{
      type: 'area',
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