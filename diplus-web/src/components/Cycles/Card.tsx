import { useMemo } from "react";
import { divide, roundAndFormat } from "../../lib/utils";
import type { ICicleDataGeneral } from "../../types/cicle";
import LoaderChart from "../RealTimeByDay/LoaderChart";

type Stats = {
  emisionesCO2: number;
  ciclos: number;
  distanciaTotal: number;
  tiempoOperacion: number;
  prodTmKm: number;
  prodTmH: number;
  consumoTotal: number;
  consumoCiclo: number;
  consumoFuera: number;
  velLleno: number;
  velVacio: number;
  gal_kton: number;
};

const GAL_TO_L = 3.8; // galón → litro
const FACTOR_CO2 = 2.68; // kg CO2 por litro

export const Card = ({
  data,
  isLoading,
}: {
  data: ICicleDataGeneral[];
  isLoading: boolean;
}) => {
  const stats = useMemo<Stats>(() => {
    const ciclos = data.length;
    const totalFuel = data.reduce((sum, c) => sum + c.totalFuel, 0);

    // Convertimos galones a litros para emisiones
    const emisionesCO2 = (totalFuel * GAL_TO_L * FACTOR_CO2) / 1000;
    const distanciaTotal = data.reduce((sum, c) => sum + c.dmt + c.dmtVacio, 0);

    const tiempoOperacion = data.reduce(
      (sum, c) => sum + c.totalDuration / 60,
      0
    );

    const toneladas = data.reduce((sum, c) => sum + c.toneladasConCarryback, 0);
    const prodTmKm = toneladas / distanciaTotal;
    const prodTmH = toneladas / tiempoOperacion;

    const consumoCiclo = data.reduce(
      (sum, c) =>
        sum +
        c.fuelFullTravel +
        c.fuelEmptyTravel +
        c.fuelDumping +
        c.fuelLoading +
        c.fuelSpotting +
        c.fuelWaitingQueue +
        c.fuelArrivingDump,
      0
    );

    const consumoFuera = totalFuel - consumoCiclo;

    const velLleno = ciclos
      ? data.reduce((sum, c) => sum + c.velLLeno, 0) / ciclos
      : 0;
    const velVacio = ciclos
      ? data.reduce((sum, c) => sum + c.velVacio, 0) / ciclos
      : 0;

    const gal_kton = totalFuel / (toneladas / 1000);

    return {
      emisionesCO2,
      ciclos,
      distanciaTotal,
      tiempoOperacion,
      prodTmKm,
      prodTmH,
      consumoTotal: totalFuel,
      consumoCiclo,
      consumoFuera,
      velLleno,
      velVacio,
      gal_kton,
    };
  }, [data]);

  if (isLoading) return <LoaderChart className="h-[65px]" />;
  if (!data || data.length === 0)
    return <p className="text-xs text-zinc-400">No hay datos</p>;

  return (
    <div className="w-full gap-1 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[150px_repeat(auto-fit,minmax(100px,1fr))] grid-rows-[65px]">
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-orange-400">
          {roundAndFormat(stats.emisionesCO2)} <small>TM</small>
        </p>
        <p className="text-[9px] text-orange-700 font-medium">
          Emisiones de CO₂
        </p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-blue-400">
          {roundAndFormat(stats.ciclos)}
        </p>
        <p className="text-[9px] text-blue-700 font-medium">
          Ciclos realizados
        </p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-cyan-400">
          {roundAndFormat(stats.distanciaTotal)} <small>km</small>
        </p>
        <p className="text-[9px] text-cyan-700 font-medium">
          Distancia total recorrida
        </p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-purple-400">
          {roundAndFormat(stats.tiempoOperacion)} <small>hr</small>
        </p>
        <p className="text-[9px] text-purple-700 font-medium">
          Tiempo total de operación
        </p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-amber-400">
          {roundAndFormat(stats.prodTmKm)} | {roundAndFormat(stats.prodTmH)}
        </p>
        <p className="text-[9px] text-amber-600 font-medium">
          Productividad TM/km | TM/h
        </p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-[#AC7F5E]">
          {roundAndFormat(stats.consumoTotal)} <small>gal</small>
        </p>
        <p className="text-[9px] text-[#AC7F5E] font-medium">Consumo total F</p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-blue-400">
          {roundAndFormat(stats.consumoCiclo)} <small>gal</small>
        </p>
        <p className="text-[9px] text-blue-400 font-medium">
          Consumo total de los ciclos F/D
        </p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-green-400">
          {roundAndFormat(stats.consumoFuera)} <small>gal</small>
        </p>
        <p className="text-[9px] text-green-700 font-medium">
          Consumo fuera del ciclo
        </p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-violet-400">
          {roundAndFormat(stats.velLleno)} <small>km/h</small>
        </p>
        <p className="text-[9px] text-violet-700 font-medium">
          Velocidad promedio llenoT
        </p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-sky-400">
          {stats.velVacio.toFixed(2)} <small>km/h</small>
        </p>
        <p className="text-[9px] text-sky-700 font-medium">
          Velocidad promedio vacío
        </p>
      </div>
      <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
        <p className="text-xl leading-none font-bold text-sky-400">
          {divide(stats.gal_kton).toFixed(3)}
        </p>
        <p className="text-[9px] text-sky-700 font-medium">gal/kTon</p>
      </div>
    </div>
  );
};
