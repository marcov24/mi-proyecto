import { useMemo } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import type { ICicleDataGeneral } from "../../types/cicle";
import { redondear } from "../../lib/utils";
import LoaderChart from "../RealTimeByDay/LoaderChart";

// const COSTO_DIESEL_GAL = 4.5; // ejemplo USD/gal

export default function ConsumptionChart({
  data,
  isLoading,
}: {
  data: ICicleDataGeneral[];
  isLoading: boolean;
}) {
  const chartData = useMemo(() => {
    const dataPerDay: Record<
      number,
      { consumoCiclo: number; consumoFuera: number; timestamp: number }
    > = {};

    data.forEach((c) => {
      const ts = Number(c.timestamp); // UTC fijo

      const consumoCiclo =
        c.fuelFullTravel +
        c.fuelEmptyTravel +
        c.fuelDumping +
        c.fuelLoading +
        c.fuelSpotting +
        c.fuelWaitingQueue +
        c.fuelArrivingDump;

      const consumoFuera = c.totalFuel - consumoCiclo;

      if (!dataPerDay[ts]) {
        dataPerDay[ts] = { timestamp: ts, consumoCiclo: 0, consumoFuera: 0 };
      }

      dataPerDay[ts].consumoCiclo += consumoCiclo;
      dataPerDay[ts].consumoFuera += consumoFuera;
    });

    // Ordenar por timestamp
    return Object.values(dataPerDay).sort((a, b) => a.timestamp - b.timestamp);
  }, [data]);

  // const calcularOportunidad = (dataAgrupada: typeof chartData) => {
  //   const totalFuera = dataAgrupada.reduce((sum, d) => sum + d.consumoFuera, 0);
  //   const valorUSD = totalFuera * COSTO_DIESEL_GAL;
  //   return { valorUSD, totalFuera };
  // };

  // const { valorUSD, totalFuera } = useMemo(
  //   () => calcularOportunidad(chartData),
  //   [chartData]
  // );

  const dataChart = useMemo(() => {
    return {
      values_total: chartData.map((d) => [
        d.timestamp,
        redondear(d.consumoCiclo + d.consumoFuera),
      ]),
      values_ciclo: chartData.map((d) => [
        d.timestamp,
        redondear(d.consumoCiclo),
      ]),
      values_out: chartData.map((d) => [
        d.timestamp,
        redondear(d.consumoFuera),
      ]),
    };
  }, [chartData]);

  const options = useMemo(
    () => ({
      chart: {
        type: "column",
        backgroundColor: "transparent",
        height: 200,
      },
      title: {
        text: "Consumo de Diésel por Día (gal) vs Consumo por Ciclo (gal)",
        style: {
          fontSize: "12px",
          fontWeight: "bold",
        },
      },
      xAxis: {
        type: "datetime",
        lineColor: "transparent",
        crosshair: true,
        labels: {
          format: "{value:%d-%m}", // dd-MM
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
        valueSuffix: " gal",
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
          name: "Consumo total",
          data: dataChart.values_total,
          color: "#FF9500",
          stack: "Tiempo",
        },
        {
          type: "column",
          name: "Consumo ciclo",
          data: dataChart.values_ciclo,
          color: "#F43F5E",
          stack: "Tiempo",
        },
        {
          type: "column",
          name: "Consumo fuera de ciclo",
          data: dataChart.values_out,
          color: "#3F3F3F",
          stack: "Tiempo",
        },
      ],
      legend: {
        align: "right",
        verticalAlign: "top",
        layout: "horizontal",
        itemStyle: {
          color: "#A6A6A6",
          fontSize: "9px",
          fontWeight: "bold",
        },
        symbolWidth: 10,
        symbolHeight: 9,
      },
      credits: { enabled: false },
      exporting: { enabled: false },
      accessibility: { enabled: false },
    }),
    [dataChart]
  );

  if (isLoading)
    return (
      <LoaderChart />
    );
  if (!data || data.length === 0)
    return <p className="text-xs text-zinc-400">No hay datos</p>;
  return (
    <>
      <HighchartsReact highcharts={Highcharts} options={options} />
      {/* <div className="w-fit bg-white border border-zinc-200 rounded-lg p-2 flex flex-col items-center justify-center absolute top-2 left-2 gap-1">
        <div className="text-[10px] font-semibold text-zinc-400 leading-none">Oportunidad de reducción</div>
        <div className="text-xl font-bold leading-none">
          {valorUSD.toLocaleString("es-MX", {
            style: "currency",
            currency: "USD",
          })}
        </div>
        <div className="text-[10px] font-semibold text-zinc-400 leading-none">
          {totalFuera.toFixed(2)} gal fuera del ciclo
        </div>
      </div> */}
    </>
  );
}
