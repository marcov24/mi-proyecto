import { useMemo } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import type { ICicleDataGeneral } from "../../types/cicle";
import LoaderChart from "../RealTimeByDay/LoaderChart";

export default function LoadBalance({ data, isLoading }: { data: ICicleDataGeneral[]; isLoading: boolean }) {
  const dataChart = useMemo(() => {
    const rangos = [
      "< 185 TM",
      "185 - 190 TM",
      "190 - 195 TM",
      "195 - 200 TM",
      "200 - 205 TM",
      "205 - 210 TM",
      "> 210 TM",
    ];

    const limites = [185, 190, 195, 200, 205, 210]; 
    const counts = Array(rangos.length).fill(0);

    data.forEach((c) => {
      const carga = c.toneladasSinCarryback;
      const index = limites.findIndex((limite) => carga < limite);
      counts[index === -1 ? counts.length - 1 : index]++;
    });

    return { rangos, counts };
  }, [data]);

  const options = useMemo(
    () => ({
      chart: {
        type: "column",
        backgroundColor: "transparent",
        height: 230,
      },
      title: {
        text: "Distribución de Carga por Rango de Tonelaje (TM)",
        style: {
          fontSize: "12px",
          fontWeight: "bold",
        },
      },
      xAxis: {
        categories: dataChart.rangos,
        lineColor: "transparent",
        crosshair: true,
        labels: {
          style: {
            color: "#A6A6A6",
            fontSize: "0.6em",
          },
        },
      },
      yAxis: {
        title: { text: null },
        labels: { enabled: false },
        gridLineColor: "#D9D9D9",
        gridLineWidth: 0.5,
        gridLineDashStyle: "Dash",
      },
      tooltip: {
        shared: true,
        valueSuffix: " viajes",
        backgroundColor: "#111214",
        borderWidth: 0,
        borderRadius: 10,
        style: { color: "#FFFFFF", fontSize: "11px" },
        padding: 12,
      },
      plotOptions: {
        column: {
          stacking: "normal",
          borderRadius: "15%",
          pointPadding: 0.05,
          groupPadding: 0.05,
          borderWidth: 0,
          dataLabels: {
            enabled: true,
            style: {
              fontSize: "0.6rem",
              color: "#000",
              fontWeight: "bold",
              textOutline: "none",
            },
            backgroundColor: "rgba(255, 255, 255, 0.5)",
            borderRadius: 3,
            padding: 3,
          },
        },
      },
      series: [
        {
          type: "column",
          name: "Viajes",
          data: dataChart.counts,
          color: "#B8E07B",
        },
      ],
      legend: { enabled: false },
      credits: { enabled: false },
      exporting: { enabled: false },
      accessibility: { enabled: false },
    }),
    [dataChart]
  );

  if (isLoading) return <LoaderChart />;
  if (!data || data.length === 0) return <p className="text-xs text-zinc-400">No hay datos</p>;
  return (
    <>
      <HighchartsReact highcharts={Highcharts} options={options} />
    </>
  );
}
