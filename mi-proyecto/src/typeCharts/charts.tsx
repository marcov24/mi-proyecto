import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface ChartsProps {
  data: number[];
};

export const Charts = ({ data }: ChartsProps) => {
  const options: Highcharts.Options = {
    title: {
      text: 'Gráfico Combinado'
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
      name: 'Línea',
      data: data
    }, {
      type: 'column',
      name: 'Columna',
      data: data
    }, {
      type: 'column',
      name: 'Columna 2',
      data: data
    }, {
      type: 'pie',
      name: 'Pastel',
      data: data.map((value, index) => ({
        name: `Categoría ${index + 1}`,
        y: value
      })),
      center: [100, 80],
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