import Hightcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface ChartColumnProps {
  data: number[];
};

export const ChartColumn = ({ data }: ChartColumnProps) => {
  const options: Highcharts.Options = {
    title: {
      text: 'Gráfico de Conteo en Columnas'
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
      type: 'column',
      name: 'Contador',
      data: data
    }]
  };

  return (
    <>
      <HighchartsReact
        highcharts={Hightcharts}
        options={options}
      />
    </>
  );
};