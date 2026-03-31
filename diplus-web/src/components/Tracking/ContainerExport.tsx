import { ExportSelect } from "../ExportSelect";
import { useAxios } from "../../context/AxiosContext";
import { useState, useEffect } from "react";
import { subDays } from "date-fns";
import type { ITruck } from "../../types/truck";
import { Loader, Search } from "lucide-react";

export const ContainerExport = () => {
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const { get } = useAxios();
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [date, setDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [truckData, setTruckData] = useState<
    { value: string; label: string }[]
  >([]);

  const fetchUnitData = async () => {
    try {
      const data = await get<ITruck[]>(`/api/wialon/units`);

      if (data && data.length > 0) {
        const formattedTrucks = [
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

  useEffect(() => {
    fetchUnitData();
  }, []);

  const fetchData = async () => {
    if (!date) return;
    const start = new Date(date).setHours(0, 0, 0, 0);
    const end = new Date(date).setHours(23, 59, 59, 999);

    try {
      setIsLoading(true);
      const response = await get(
        `${baseUrl}/api/tracing/coordinates?unit=${truckData[0].value}&startDate=${start}&endDate=${end}`
      );
      setData(response || []);
      console.log(response);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-1 mt-2 pt-2 border-t border-zinc-500/50">
      <div className="bg-black/90 py-1.5 rounded-md text-zinc-400">
        <h2 className="text-[10px] font-bold leading-none">
          Descargar Coordenadas
        </h2>
      </div>
      <div className="flex gap-2 py-1">
        <label className="w-[60%] flex flex-col items-start gap-0 text-[10px] font-bold text-zinc-300">
          Fecha
          <input
            type="date"
            min={subDays(new Date(), 60).toISOString().split("T")[0]}
            max={new Date().toISOString().split("T")[0]}
            className="w-full px-1 py-0.5 border border-zinc-500 rounded-md text-[11px] text-zinc-100 font-medium focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none disabled:select-none"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={isLoading}
          />
        </label>
        <label className="w-[40%] flex flex-col items-start gap-0.5 text-[10px] font-bold text-zinc-300">
          Camión
          <select
            name=""
            id=""
            className="w-full px-1 py-0.5 border border-zinc-500 rounded-md text-[11px] font-medium focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none disabled:select-none text-zinc-100"
            disabled={isLoading}
          >
            {truckData.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        onClick={fetchData}
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 h-6 px-1 py-0.5 text-white rounded-md text-xs font-medium focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none disabled:select-none bg-blue-500 hover:bg-blue-600 transition-colors ease-in-out duration-500 cursor-pointer"
      >
        {isLoading ? (
          <>
            <Loader className="size-3 text-zinc-100/70 animate-spin" />{" "}
            Generando...
          </>
        ) : (
          <>
            <Search className="size-3 text-zinc-100/70" /> Buscar  historial
          </>
        )}
      </button>
      <ExportSelect
        data={data}
        fileName="coordenadas"
        disabled={!data.length || isLoading}
        className="!bg-warning-500 !text-white w-full justify-center"
      />
    </div>
  );
};
