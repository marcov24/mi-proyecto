import { useEffect, useState } from "react";
import Select from "react-select";
import { useAxios } from "../../context/AxiosContext";
import { useQuery } from "@tanstack/react-query";
import { ExportSelect } from "../../components/ExportSelect";
import MonthlyStackedChart from "../../components/Cycles/MonthlyStackedChart";
import { RefresButton } from "../../components/RefreshButton";
import { NumberInput } from "../../components/RealTimeByDay/NumberInput";
import type { ITruck } from "../../types/truck";

type RawDayData = {
  dateMonthStr: string;
  shift: "D" | "N";
  _sum: {
    toneladasSinCarryback: number,
    totalFuel: number
  };
};

export default function CycleMonthly() {
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const { get } = useAxios();
  const [chartData, setChartData] = useState<RawDayData[]>([]);
  const [truckData, setTruckData] = useState<{ value: string; label: string }[]>([{ value: "all", label: "Todos los camiones" },]);
  const [truckFilter, setTruckFilter] = useState<string[]>(["all"]);
  const [fCosto, setFCosto] = useState<number>(3.8);
  const [fEmisiones, setFEmisiones] = useState<number>(0.01021);

  const {
    data = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery<RawDayData[], Error>({
    queryKey: ["cycles-monthly", "cycle-monthly-data"],
    queryFn: async () => {
      return await get(
        `${baseUrl}/api/cycle/total?startDate=&endDate=&groupBy=${truckFilter.includes("all") ? "dateMonthStr":"dateMonthStr,truck"},shift`
      );
    },
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

  const fetchUnitData = async () => {
    try {
      const data = await get<ITruck[]>(`/api/wialon/units`);

      if (data && data.length > 0) {
        const formattedTrucks = [
          { value: "all", label: "Todos los camiones" },
          ...data.map((item) => ({
            value: item.nm,
            label: item.nm,
          })),
        ];
        setTruckData(formattedTrucks);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const filterData = () => {
    if (truckFilter.includes("all")) {
      return setChartData(data);
    }
    
    const groupedData: Record<string, RawDayData> = {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filteredResponse = data.filter((item: any) => item.truck && truckFilter.includes(item.truck));
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filteredResponse.forEach((item: any) => {
      const dateMonthStr = item.dateMonthStr
      const shift = item.shift;
      const key = `${dateMonthStr}-${shift}`;
      
      if (!groupedData[key]) {
        groupedData[key] = {
          dateMonthStr,
          shift: shift as "D" | "N",
          _sum: {
            toneladasSinCarryback: 0,
            totalFuel: 0
          }
        };
      }
      groupedData[key]._sum.toneladasSinCarryback += item._sum.toneladasSinCarryback;
      groupedData[key]._sum.totalFuel += item._sum.totalFuel;
    });
    return setChartData(Object.values(groupedData))
  }

  useEffect(() => {
    filterData()
  },[data])

  useEffect(() => {
    refetch()
  },[truckFilter])
  
  useEffect(() => {
    fetchUnitData();
  }, []);

  return (
    <div className="flex-1 flex flex-col gap-x-4 gap-y-2 p-4 overflow-auto relative rounded-none md:rounded-xl bg-zinc-50">
      <div className="grid grid-template-columns-3 md:grid-cols-3 gap-4 mb-2">
        <div className="flex flex-row items-center gap-2">
          <NumberInput
            title="Factor de costo"
            value={fCosto}
            onChange={setFCosto}
            min={0}
            max={100}
            disabled={isLoading}
            className="!max-w-[100px]"
            unit="US$/gal"
          />
          <NumberInput
            title="Factor de emisiones"
            value={fEmisiones}
            onChange={setFEmisiones}
            min={0}
            max={100}
            disabled={isLoading}
            className="!max-w-[120px]"
            unit="TM CO2e"
          />
          <RefresButton
            isLoading={isLoading}
            isFetching={isFetching}
            refetch={refetch}
            className="mt-3.5"
          />
          <ExportSelect
            data={data}
            fileName="cycles-export"
            disabled={isLoading || isFetching}
            className="mt-3.5 h-7"
          />
        </div>
        <div className="flex flex-row items-center justify-center gap-4">
          <h2 className="text-[20px] font-bold text-zinc-800">
            Monitoreo de Ciclos Mensual
          </h2>
        </div>

        <div className="flex justify-end">
          <label className="text-[10px] text-left text-zinc-500">
            Camiones:
            <Select
              isMulti
              isClearable={false}
              closeMenuOnSelect={false}
              options={truckData}
              value={truckData.filter((opt) =>
                truckFilter.includes(opt.value)
              )}
              onChange={(selectedOptions) => setTruckFilter(selectedOptions.map((opt) => opt.value))}
              className="text-left text-black text-[11px] font-medium w-[300px]"
              classNames={{
                control: () => "bg-white border border-zinc-300 w-full w-[300px] h-[28px] overflow-auto",
              }}
            />
          </label>
        </div>
      </div>
      <div className="flex-1 grid grid-rows-2 gap-2 grid-cols-1">
        <MonthlyStackedChart
          data={chartData}
          isLoading={isLoading}
          title={`Costo de combustible en dólares (US$ ${fCosto}/gal)`}
          factor={fCosto}
          seriesLabels={["Turno Día", "Turno Noche"]}
          seriesColors={["#FAC34C", "#3C3F43"]}
          tipo="cost"
        />
        <MonthlyStackedChart
          data={chartData}
          isLoading={isLoading}
          title={`Cantidad de emisiones emitidas (${fEmisiones} TM CO2e)`}
          factor={fEmisiones}
          seriesLabels={["Turno Día", "Turno Noche"]}
          seriesColors={["#14B8A6", "#0EA5E9"]}
          tipo="emissions"
        />
      </div>
    </div>
  );
}
