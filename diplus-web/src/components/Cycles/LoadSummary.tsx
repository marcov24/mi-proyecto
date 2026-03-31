import { useMemo } from "react";
import type { ICicleDataGeneral } from "../../types/cicle";
import LoaderChart from "../RealTimeByDay/LoaderChart";
import { roundAndFormat } from "../../lib/utils";

export default function LoadSummary({
  data,
  isLoading,
}: {
  data: ICicleDataGeneral[];
  isLoading: boolean;
}) {
  const resumen = useMemo(() => {
    let menos185 = 0;
    let entre185y205 = 0;
    let mas205 = 0;

    const cargasPorEquipo: Record<string, number> = {};

    data.forEach((c) => {
      const carga = c.toneladasSinCarryback;
      const equipo = c.truck;

      if (carga < 185) menos185++;
      else if (carga <= 205) entre185y205++;
      else mas205++;

      if (!cargasPorEquipo[equipo]) {
        cargasPorEquipo[equipo] = 0;
      }
      if (carga > 205) {
        cargasPorEquipo[equipo] += carga - 205;
      }
    });

    const total = menos185 + entre185y205 + mas205;

    const equiposOrdenados = Object.entries(cargasPorEquipo).sort(
      (a, b) => b[1] - a[1]
    );
    const masSobrecarga = equiposOrdenados[0]?.[0] || "-";
    const menosSobrecarga =
      equiposOrdenados[equiposOrdenados.length - 1]?.[0] || "-";

    return {
      menos185,
      entre185y205,
      mas205,
      total,
      masSobrecarga,
      menosSobrecarga,
    };
  }, [data]);

  const calcPct = (cantidad: number) =>
    resumen.total > 0
      ? ((cantidad / resumen.total) * 100).toFixed(2) + "%"
      : "0.00%";

  if (isLoading)
    return <LoaderChart />;
  if (!data || data.length === 0)
    return <p className="text-xs text-zinc-400">No hay datos</p>;
  return (
    <>
      <div className="flex justify-center py-1">
        {" "}
        <h1 className="text-[12px] font-bold text-zinc-700">
          Tabla de Resumen de Carga
        </h1>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-full">
          <table className="min-w-full text-[10px] leading-[.8rem]">
            <thead className="bg-zinc-100 text-zinc-400 font-semibold">
              <tr>
                <th className="first:rounded-l-md last:rounded-r-md px-2 py-2 text-left text-zinc-400">
                  #
                </th>
                <th className="first:rounded-l-md last:rounded-r-md px-2 py-2 text-left">
                  Carga respecto al nominal
                </th>
                <th className="first:rounded-l-md last:rounded-r-md px-2 py-2 text-right">
                  Cantidad de cargas
                </th>
                <th className="first:rounded-l-md last:rounded-r-md px-2 py-2 text-right">
                  % de cargas totales
                </th>
              </tr>
            </thead>
            <tbody className="text-[11px]">
              <tr className="border-b border-zinc-100">
                <td className="px-2 py-2.5 text-zinc-400 text-[9px]">01</td>
                <td className="px-2 py-2.5 text-left">Menos de 185 TM</td>
                <td className="px-2 py-2.5 text-right">{roundAndFormat(resumen.menos185)}</td>
                <td className="px-2 py-2.5 text-right">
                  {calcPct(resumen.menos185)}
                </td>
              </tr>
              <tr className="border-b border-zinc-100">
                <td className="px-2 py-2.5 text-zinc-400 text-[9px]">02</td>
                <td className="px-2 py-2.5 text-left">185 - 205 TM</td>
                <td className="px-2 py-2.5 text-right">
                  {roundAndFormat(resumen.entre185y205)}
                </td>
                <td className="px-2 py-2.5 text-right">
                  {calcPct(resumen.entre185y205)}
                </td>
              </tr>
              <tr className="">
                <td className="px-2 py-2.5 text-zinc-400 text-[9px]">03</td>
                <td className="px-2 py-2.5 text-left">Más de 205 TM</td>
                <td className="px-2 py-2.5 text-right">{roundAndFormat(resumen.mas205)}</td>
                <td className="px-2 py-2.5 text-right">
                  {calcPct(resumen.mas205)}
                </td>
              </tr>
              <tr className="font-semibold bg-zinc-50 first:rounded-l-md last:rounded-r-md">
                <td
                  className="px-2 py-2 text-zinc-400 first:rounded-l-md last:rounded-r-md"
                  colSpan={2}
                >
                  TOTAL
                </td>
                <td className="px-2 py-2 text-right first:rounded-l-md last:rounded-r-md">
                  {roundAndFormat(resumen.total)}
                </td>
                <td className="px-2 py-2 text-right first:rounded-l-md last:rounded-r-md">
                  100.00%
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2">
          <div className="bg-green-100 text-green-600 font-bold rounded-lg px-4 py-4 text-center flex flex-col items-center justify-center">
            <b className="text-xl leading-none">{resumen.masSobrecarga}</b>
            <span className="text-[10px] leading-[.6rem] font-normal mt-1">
              Más sobre carga
            </span>
          </div>
          <div className="bg-red-100 text-red-600 font-bold rounded-lg px-4 py-4 text-center flex flex-col items-center justify-center">
            <b className="text-xl leading-none"> {resumen.menosSobrecarga}</b>
            <span className="text-[10px] leading-[.6rem] font-normal mt-1">
              Menos sobre carga
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
