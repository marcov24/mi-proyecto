import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';

interface ChartPieProps {
  data: number[];
};

export const ChartPie = ({ data }: ChartPieProps) => {
  const options: Highcharts.Options = {
    title: {
      text: 'Gráfico de Pastel'
    },
    series: [{
      type: 'pie',
      name: 'Contador',
      data: data.map((value, index) => ({
        name: `Categoría ${index + 1}`,
        y: value
      }))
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