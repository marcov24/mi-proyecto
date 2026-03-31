import { useMemo } from "react";
import type { ICicleDataGeneral } from "../../types/cicle";
import { formatMinutesToHours } from "../../lib/utils";
import LoaderChart from "../RealTimeByDay/LoaderChart";

export default function AverageTimeTable({
  data,
  isLoading,
}: {
  data: ICicleDataGeneral[];
  isLoading: boolean;
}) {
  const averages = useMemo(() => {
    const metrics: Record<string, { totalTime: number; totalGal: number; count: number; name: string }> = {
      emptyTravelDuration: { totalTime: 0, totalGal: 0, count: 0, name: "Empty Travel Duration" },
      fullTravelDuration: { totalTime: 0, totalGal: 0, count: 0, name: "Full Travel Duration" },
      loadingTime: { totalTime: 0, totalGal: 0, count: 0, name: "Loading Time" },
      queueTimeLoad: { totalTime: 0, totalGal: 0, count: 0, name: "Queue Time Load" },
      spotTimeLoad: { totalTime: 0, totalGal: 0, count: 0, name: "Spot Time Load" },
      queueTime: { totalTime: 0, totalGal: 0, count: 0, name: "Queue Time" },
      tDescarga: { totalTime: 0, totalGal: 0, count: 0, name: "Tiempo Descarga" },
    };
  
    data.forEach((c) => {
      Object.keys(metrics).forEach((key) => {
        const time = (c as any)[key];
  
        // Mapear cada métrica al fuel correspondiente
        let gal = 0;
        switch (key) {
          case "emptyTravelDuration": gal = c.fuelEmptyTravel; break;
          case "fullTravelDuration": gal = c.fuelFullTravel; break;
          case "loadingTime": gal = c.fuelLoading; break;
          case "queueTimeLoad": gal = c.fuelWaitingQueue; break;
          case "spotTimeLoad": gal = c.fuelSpotting; break;
          case "queueTime": gal = c.fuelWaitingQueue; break;
          case "tDescarga": gal = c.fuelDumping; break;
        }
  
        if (time != null) {
          metrics[key].totalTime += time;
          metrics[key].count++;
        }
        if (gal != null) {
          metrics[key].totalGal += gal;
        }
      });
    });
  
    return Object.entries(metrics).map(([_, { totalTime, totalGal, count, name }]) => ({
      name,
      averageTime: count > 0 ? totalTime / count : 0,
      averageGal: count > 0 ? totalGal / count : 0,
    }));
  }, [data]);  

  const averageCycleTime = useMemo(() => {
    if (data.length === 0) return 0;
    let total = 0;
    data.forEach((c) => {
      total +=
        (c.emptyTravelDuration || 0) +
        (c.fullTravelDuration || 0) +
        (c.loadingTime || 0) +
        (c.queueTimeLoad || 0) +
        (c.spotTimeLoad || 0) +
        (c.queueTime || 0) +
        (c.tDescarga || 0);
    });
    return total / data.length;
  }, [data]);

  if (isLoading)
    return <LoaderChart />;
  if (!data || data.length === 0)
    return <p className="text-xs text-zinc-400">No hay datos</p>;

  return (
    <>
      <div className="flex justify-center py-1">
        <h1 className="text-[12px] font-bold text-zinc-700">
          Tabla de Tiempos Promedios
        </h1>
      </div>
      <div className="flex items-center gap-5">
        <div className="w-full overflow-y-auto">
          <table className="min-w-full text-[10px] leading-[.8rem]">
            <thead className="bg-zinc-100 text-zinc-400 font-semibold sticky top-0">
              <tr>
                <th className="px-2 py-2 first:rounded-l-md last:rounded-r-md">
                  #
                </th>
                <th className="px-2 py-2 first:rounded-l-md last:rounded-r-md text-left">
                  Métrica
                </th>
                <th className="px-2 py-2 first:rounded-l-md last:rounded-r-md">
                  Tiempo (min)
                </th>
                <th className="px-2 py-2 first:rounded-l-md last:rounded-r-md">
                  Gal (gal)
                </th>
              </tr>
            </thead>
            <tbody className="text-[11px]">
              {averages.map((m, index) => (
                <tr
                  key={index}
                  className="border-b border-zinc-100 first:rounded-l-md last:rounded-r-md"
                >
                  <td className="px-2 py-1 text-zinc-400 text-[9px]">
                    {String(index + 1).padStart(2, "0")}
                  </td>
                  <td className="px-2 py-1 text-left">{m.name}</td>
                  <td className="px-2 py-1">{formatMinutesToHours(m.averageTime)}</td>
                  <td className="px-2 py-1">{(m.averageGal).toFixed(2)} gal</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-green-100 text-green-600 font-bold rounded-lg px-4 py-4 text-center flex flex-col items-center justify-center w-30">
          <b className="text-xl leading-none">
            {formatMinutesToHours(averageCycleTime)}
          </b>
          <span className="text-[10px] leading-[.6rem] font-normal mt-1">
            Tiempo Ciclo
          </span>
        </div>
      </div>
    </>
  );
}
