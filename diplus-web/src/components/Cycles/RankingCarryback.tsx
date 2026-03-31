import { useMemo } from "react";
import type { ICicleDataGeneral } from "../../types/cicle";
import { roundAndFormat } from "../../lib/utils";
import LoaderChart from "../RealTimeByDay/LoaderChart";

export default function RankingCarryback({
  data,
  isLoading,
}: {
  data: ICicleDataGeneral[];
  isLoading: boolean;
}) {
  const ranking = useMemo(() => {
    const carrybackPorEquipo: Record<string, number> = {};

    data.forEach((c) => {
      if (!carrybackPorEquipo[c.truck]) {
        carrybackPorEquipo[c.truck] = 0;
      }
      carrybackPorEquipo[c.truck] += c.carryback || 0;
    });

    return Object.entries(carrybackPorEquipo)
      .map(([truck, totalCarryback]) => ({
        truck,
        totalCarryback,
      }))
      .sort((a, b) => b.totalCarryback - a.totalCarryback);
  }, [data]);
  
  if (isLoading) return <LoaderChart />;
  if (!data || data.length === 0) return <p className="text-xs text-zinc-400">No hay datos</p>;
  return (
    <>
      <div className="flex justify-center py-1">
        <h1 className="text-[12px] font-bold text-zinc-700">
          Tabla de Ranking de Carryback
        </h1>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-full h-[180px] overflow-y-auto">
          <table className="min-w-full text-[10px] leading-[.8rem]">
            <thead className="bg-zinc-100 text-zinc-400 font-semibold sticky top-0">
              <tr>
                <th className="first:rounded-l-md last:rounded-r-md px-2 py-2 rounded-tl-md text-zinc-400">
                  #
                </th>
                <th className="first:rounded-l-md last:rounded-r-md px-2 py-2">
                  Camión
                </th>
                <th className="first:rounded-l-md last:rounded-r-md px-2 py-2">
                  Total de Carryback (TM)
                </th>
              </tr>
            </thead>
            <tbody className="text-[11px]">
              {ranking.map((item, idx) => (
                <tr
                  key={item.truck}
                  className="border-b border-zinc-100 last:border-none"
                >
                  <td className="px-2 py-2 text-zinc-400 text-[9px]">{String(idx + 1).padStart(2, "0")}</td>
                  <td className="px-2 py-2">{item.truck} </td>
                  <td className="px-2 py-2 ">
                    {roundAndFormat(item.totalCarryback)} TM
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
