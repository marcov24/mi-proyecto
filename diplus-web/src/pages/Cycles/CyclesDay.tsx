import { useAxios } from "../../context/AxiosContext";
import Select from "react-select";
import { useEffect, useState } from "react";
import type { ICicleDataGeneral } from "../../types/cicle";
import { format, subDays } from "date-fns";
import { Card } from "../../components/Cycles/Card";
import LoadBalance from "../../components/Cycles/LoadBalance";
import { es } from "date-fns/locale";
import DatePicker, { registerLocale } from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import type { ITruck } from "../../types/truck";

import { ExportSelect } from "../../components/ExportSelect";
// Charts
import ConsumptionChart from "../../components/Cycles/ConsumptionChart";
import LoadSummary from "../../components/Cycles/LoadSummary";
import RankingCarryback from "../../components/Cycles/RankingCarryback";
import AverageTimeTable from "../../components/Cycles/AverageTimeTable";
import CorrelationChart from "../../components/Charts/Correlation";
import { RefresButton } from "../../components/RefreshButton";
registerLocale("es", es);

export default function CyclesDay() {
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const { get } = useAxios();
  const [cycles, setCycles] = useState<ICicleDataGeneral[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [truckData, setTruckData] = useState<{ value: string; label: string }[]>([{ value: "all", label: "Todos los camiones" },]);
  const [truckFilter, setTruckFilter] = useState<string[]>(["all"]);
  const [chartData, setChartData] = useState<ICicleDataGeneral[]>([]);

  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([
    subDays(new Date(), 15),
    new Date(),
  ]);

  const fetchData = async () => {
    if (!dateRange[0] || !dateRange[1]) return;

    const start = format(dateRange[0], "yyyy-MM-dd");
    const end = format(dateRange[1], "yyyy-MM-dd");
    try {
      setIsLoading(true);
      const response = await get(
        `${baseUrl}/api/cycle?startDate=${start}&endDate=${end}`
      );
      setCycles(response);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  };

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
      return setChartData(cycles);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filteredResponse = cycles.filter((item: any) => item.truck && truckFilter.includes(item.truck));

    return setChartData(filteredResponse);
  }

  useEffect(() => {
    fetchData();
  }, [dateRange]);

  useEffect(() => {
    filterData()
  },[cycles, truckFilter])

  useEffect(() => {
    fetchUnitData();
  }, []);

  return (
    <div className="flex-1 flex flex-col gap-x-4 gap-y-2 p-4 overflow-auto relative rounded-none md:rounded-xl bg-zinc-50">
      <div className="grid grid-template-columns-3 md:grid-cols-3 gap-4 mb-2">
        <div className="flex flex-row items-center gap-2">
          <DatePicker
            selectsRange
            startDate={dateRange[0]}
            endDate={dateRange[1]}
            onChange={(update) =>
              setDateRange(update as [Date | null, Date | null])
            }
            isClearable
            dateFormat="yyyy-MM-dd"
            locale="es"
            className="h-7 border px-3 rounded-lg py-1 text-[11px] w-[200px] disabled:opacity-50 border-zinc-200"
            disabled={isLoading}
            maxDate={new Date()}
            popperPlacement="bottom-end"
            placeholderText="Selecciona un rango de fechas"
          />
          <RefresButton
            isLoading={isLoading}
            refetch={fetchData}
          />
          <ExportSelect
            data={cycles}
            fileName="cycles-export"
            disabled={isLoading}
            className="h-7"
          />
        </div>
        <div className="flex flex-row items-center justify-center gap-4">
          <h2 className="text-[20px] font-bold text-zinc-800">
            Monitoreo de Ciclos Diario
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
      <Card data={chartData} isLoading={isLoading} />
      <div className="flex-1 grid grid-rows-3 gap-2 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
        <div className="xl:col-span-2 md:col-span-2 flex flex-col justify-center gap-2 border border-[#F0F0F0] shadow-sm px-0 rounded-2xl bg-white relative">
          <ConsumptionChart data={chartData} isLoading={isLoading} />
        </div>
        <div className=" flex flex-col justify-center gap-2 border border-[#F0F0F0] shadow-sm px-4 py-4 xl:py-2 rounded-2xl bg-white">
          <LoadSummary data={chartData} isLoading={isLoading} />
        </div>
        <div className="flex flex-col justify-center gap-2 border border-[#F0F0F0] shadow-sm px-4 py-4 xl:py-2 rounded-2xl bg-white">
          <LoadBalance data={chartData} isLoading={isLoading} />
        </div>
        <div className="flex flex-col justify-center gap-2 border border-[#F0F0F0] shadow-sm px-4 py-4 xl:py-2 rounded-2xl bg-white">
          <RankingCarryback data={chartData} isLoading={isLoading} />
        </div>
        <div className="flex flex-col justify-center gap-2 border border-[#F0F0F0] shadow-sm px-4 py-4 xl:py-2 rounded-2xl bg-white">
          <AverageTimeTable data={chartData} isLoading={isLoading} />
        </div>
        <div className="col-span-1 md:col-span-3 flex flex-col justify-center gap-2 border border-[#F0F0F0] shadow-sm px-4 py-4 xl:py-2 rounded-2xl bg-white">
          <CorrelationChart data={chartData} isLoading={isLoading} />
        </div>
      </div>
    </div>
  );
}
