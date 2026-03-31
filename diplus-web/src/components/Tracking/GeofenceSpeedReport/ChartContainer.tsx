import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";

interface ChartContainerProps {
  leftOptions: Highcharts.Options;
  rightOptions?: Highcharts.Options;
  fullWidth?: boolean;
}

const ChartContainer = ({ leftOptions, rightOptions, fullWidth = false }: ChartContainerProps) => {
  return (
    <div className={`grid ${fullWidth || !rightOptions ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} gap-4 mb-4`}>
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
        <HighchartsReact highcharts={Highcharts} options={leftOptions} />
      </div>
      {rightOptions && (
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
          <HighchartsReact highcharts={Highcharts} options={rightOptions} />
        </div>
      )}
    </div>
  );
};

export default ChartContainer;
