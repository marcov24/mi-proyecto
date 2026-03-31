import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { useMemo } from "react";
import { redondear, roundAndFormat } from "../../lib/utils";
import LoaderChart from "../RealTimeByDay/LoaderChart";

type RawDayData = {
  dateMonthStr: string;
  shift: "D" | "N";
  _sum: { 
    toneladasSinCarryback: number,
    totalFuel: number
  };
};
type FuelCostProps = {
  data: RawDayData[];
  isLoading: boolean;
  title: string;
  factor: number;
  seriesLabels: [string, string];
  seriesColors: [string, string];
  tipo: "cost" | "emissions";
};

export default function MonthlyStackedChart({
  data,
  isLoading,
  title,
  factor,
  seriesLabels,
  seriesColors,
  tipo,
}: FuelCostProps) {
  const currentYear = new Date().getFullYear();

  const dataChart = useMemo(() => {
    const totalFuelD : number[] = Array(12).fill(0);
    const totalFuelN : number[] = Array(12).fill(0);
    const monthTotalsD: number[] = Array(12).fill(0);
    const monthTotalsN: number[] = Array(12).fill(0);

    data.forEach((c) => {
      const [yearStr, monthStr] = c.dateMonthStr.split("-");
      const year = Number(yearStr);
      const month = Number(monthStr) - 1;

      if (year !== currentYear) return;
      const originalTotal = c._sum.toneladasSinCarryback || 0;
      const fuelTotal = c._sum.totalFuel || 0

      if (c.shift === "D") {
        monthTotalsD[month] += originalTotal;
        totalFuelD[month] += fuelTotal;
      } else if (c.shift === "N") {
        monthTotalsN[month] += originalTotal;
        totalFuelN[month] += fuelTotal;
      }
    });

    const monthsLabels = [
      "Ene",
      "Feb",
      "Mar",
      "Abr",
      "May",
      "Jun",
      "Jul",
      "Ago",
      "Sep",
      "Oct",
      "Nov",
      "Dic",
    ];

    const totals = monthTotalsD.map((v, i) => v + monthTotalsN[i]);
    const totalsFuel = totalFuelD.map((v, i) => v + totalFuelN[i]);

    const totalTM = totals.reduce((sum, val) => sum + val, 0);
    const totalFuel = totalsFuel.reduce((sum, val) => sum + val, 0);
    const totalFactor = totalTM * factor;
    const totalFactorFuel = totalFuel * factor;

    return {
      monthsLabels,
      valuesD: monthTotalsD.map(redondear),
      valuesN: monthTotalsN.map(redondear),
      fuelD: totalFuelD.map(redondear),
      fuelN: totalFuelN.map(redondear),
      totals: totals.map(redondear),
      totalsFactor: totals.map(v => redondear(v * factor)),
      totalsFuel: totalsFuel.map(v => redondear(v * factor)),
      totalTM,
      totalFactor,
      totalFactorFuel
    };
  }, [data, factor, currentYear]);

  const options = useMemo(() => {
    return {
      chart: { type: "column", backgroundColor: "transparent", height: 400 },
      title: {
        text: title,
        style: { fontSize: "0.9rem", fontWeight: "bold" },
      },
      xAxis: [
        {
          categories: dataChart.monthsLabels,
          opposite: true,
          offset: 0,
          labels: {
            style: { color: "#9696ab", fontSize: "14px", fontWeight: "bold" },
          },
        },
        {
          categories: dataChart.totals.map((v) =>
            v === 0 ? "" : `${roundAndFormat(v)} TM`
          ),

          lineColor: "transparent",
          labels: {
            style: { color: "#000", fontSize: "14px", fontWeight: "bold" },
          },
          offset: 0,
          linkedTo: 0,
        },
        {
          categories: tipo === "cost"
            ? dataChart.totalsFuel.map((v) =>
                v === 0 ? "" : `US$ ${roundAndFormat(v)}`):
              dataChart.totalsFactor.map((v) =>
              v === 0
                ? ""
                : `${roundAndFormat(v)} t CO₂e`
            ),
          linkedTo: 1,
          offset: 20,
          lineColor: "transparent",
          labels: {
            style: { color: "#9696ab", fontSize: "14px", fontWeight: "bold" },
          },
        },        
      ],
      yAxis: {
        title: { text: null },
        labels: { enabled: false },
      },
      tooltip: {
        shared: true,
        useHTML: true,
        outside: true,
        backgroundColor: "#111214",
        borderWidth: 0,
        borderRadius: 10,
        style: { color: "#FFF", fontSize: "11px" },
        padding: 12,
        formatter: function () {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const points = (this as any).points;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const monthIndex = (this as any).x;
          
          let tooltipContent = `<b>${dataChart.monthsLabels[monthIndex]}</b><br/>`;
          
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          points.forEach((point: any) => {
            const value = point.y;
            const isNightShift = point.series.name === seriesLabels[1];
            
            if (tipo === "cost") {
              const fuelConsumption = isNightShift ? dataChart.fuelN[monthIndex] : dataChart.fuelD[monthIndex];
              const fuelCost = fuelConsumption * factor;
              
              tooltipContent += `
                <span style="color:${point.color}">●</span> ${point.series.name}: <br/>
                &nbsp;&nbsp;&nbsp;<b>Tonelaje:</b> ${roundAndFormat(value)} TM<br/>
                &nbsp;&nbsp;&nbsp;<b>Costo:</b> US$ ${roundAndFormat(fuelCost)}<br/>
                &nbsp;&nbsp;&nbsp;<b>Relación:</b> ${roundAndFormat(fuelCost/value)} US$ / TM<br/>
              `;
            } else {
              const emissions = value * factor;
              tooltipContent += `
                <span style="color:${point.color}">●</span> ${point.series.name}: <br/>
                &nbsp;&nbsp;&nbsp;<b>Tonelaje:</b> ${roundAndFormat(value)} TM<br/>
                &nbsp;&nbsp;&nbsp;<b>Emisiones:</b> ${roundAndFormat(emissions)} t CO₂e<br/>
              `;
            }
          });
          
          return tooltipContent;
        }
      },
      plotOptions: {
        column: {
          stacking: "normal",
          borderRadius: 15,
          pointPadding: 0.05,
          groupPadding: 0.05,
          borderWidth: 0,
          dataLabels: {
            enabled: true,
            useHTML: true,
            formatter: function () {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const value = Number((this as any).y);
              if (value === 0) return "";

              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const monthIndex = (this as any).point.index;
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const isNightShift = (this as any).series.name === seriesLabels[1];
              
              if (tipo === "cost") {
                const fuelConsumption = isNightShift ? dataChart.fuelN[monthIndex] : dataChart.fuelD[monthIndex];
                const fuelCost = fuelConsumption * factor;
                
                return `
                <span style="color:#000; font-size:0.65rem; background-color: #ffffff80; padding: 2px 5px; border-radius: 5px;">
                  ${roundAndFormat(fuelCost / value)} US$ / TM
                </span>`;
              } else {
                return `
                <br><small style="color:#000; font-size:0.65rem; background-color: #ffffff80; padding: 2px 5px; border-radius: 5px;">
                  ${roundAndFormat(value * factor)} t CO₂e
                </small>`;
              }
            },
            style: {
              fontSize: "0.8rem",
              color: "#000",
              fontWeight: "bold",
              textOutline: "none",
            },
          },
        },
      },

      series: [
        {
          type: "column",
          name: seriesLabels[0],
          data: dataChart.valuesD,
          color: seriesColors[0],
        },
        {
          type: "column",
          name: seriesLabels[1],
          data: dataChart.valuesN,
          color: seriesColors[1],
          dataLabels: {
            enabled: true,
            style: { color: "white", textOutline: "none", fontWeight: "500" },
          },
        },
      ],
      legend: {
        align: "right",
        verticalAlign: "top",
        layout: "horizontal",
        floating: false,
        itemStyle: {
          color: "#A6A6A6",
          fontSize: "9px",
          fontWeight: "bold",
          textTransform: "uppercase",
        },
        itemHoverStyle: { color: "black" },
        symbolWidth: 10,
        symbolHeight: 9,
        symbolRadius: 2,
        itemMarginTop: 0,
        itemMarginBottom: 0,
      },
      credits: { enabled: false },
      exporting: { enabled: false },
      accessibility: { enabled: false },
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataChart,factor,tipo]);

  if (isLoading) return <LoaderChart />;
  if (!data || data.length === 0)
    return <p className="text-xs text-zinc-400">No hay datos</p>;

  return (
    <div className="border border-[#F0F0F0] shadow-sm px-4 py-4 xl:py-2 rounded-2xl bg-white relative">
      <HighchartsReact highcharts={Highcharts} options={options} />
      <div className="bg-white border border-zinc-200 flex flex-col absolute top-4 left-4 px-4 py-2 rounded-xl">
        <p className="text-md font-bold text-cyan-500 leading-4">
          {tipo === "cost" ? (
            "US$ " + roundAndFormat(dataChart.totalFactorFuel)
          ) : (
            roundAndFormat(dataChart.totalFactor) + " t CO₂e"
          )} de {roundAndFormat(dataChart.totalTM)} TM
        </p>
        <p className="mt-2 text-[9px] text-cyan-700 font-medium leading-none">
          Total de {tipo === "cost" ? "costo" : "emisiones"}
        </p>
      </div>
    </div>
  );
}
