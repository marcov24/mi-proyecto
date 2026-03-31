import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface ChartBarProps {
  data: number[];
};

export const ChartBar = ({ data }: ChartBarProps) => {
  const options: Highcharts.Options = {
    title: {
      text: 'Gráfico de Barras'
    },
    xAxis: {
      categories: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio'],
    },
    yAxis:{
      title: {
        text: 'Categorías'
      }
    },
    series: [{
      type: 'bar',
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