import { useEffect, useState } from "react";
import { MdChevronRight } from "react-icons/md";
import IconTruck from "../../assets/icons/IconTruck";
import clsx from "clsx";
// Types
import type { ITruckStatusORF } from "../../types/truck";

interface TrackingStatusProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  connectionStats: any;
  routesError: string | null;
  truckData: ITruckStatusORF[] | null;
}

const TrackingStatus = ({ connectionStats, routesError, truckData }: TrackingStatusProps) => {
  const [currentTime, setCurrentTime] = useState<string>("");
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const operativeTrucks = truckData ? truckData.filter(truck => {
    const isMaintenance = truck.ubicationType === "mantenimiento" ||
      truck.lastSeenLocation.ubicationType === "mantenimiento" ||
      (truck as any).geofenceCategory === "mantenimiento";
    return !isMaintenance;
  }) : [];
  // const manteniminetoTrucks = truckData ? truckData.filter(truck => truck.ubicationType === "mantenimiento") : [];

  useEffect(() => {
    const updateCurrentTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateCurrentTime();
    const interval = setInterval(updateCurrentTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute top-2 right-2 z-10 flex flex-col gap-2">
      <div
        className={clsx(
          "rounded-xl py-1 px-1 flex items-center gap-2 z-10 bg-[#16a34a] text-black"
        )}
      >
        <div className="w-20 h-20 overflow-hidden bg-black/20 rounded-lg flex flex-col items-center justify-center font-extrabold text-white gap-[1px]">
          <span className="text-[10px] leading-none font-extrabold text-[#FFFFFF]">
            OPERATIVOS
          </span>
          <span className="text-3xl font-extrabold leading-none">
            {operativeTrucks.length}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 min-w-0 pr-2">
          <IconTruck
            className=""
            style={{
              height: `${(operativeTrucks.length > 8 ? operativeTrucks.length * 65 / 8 : 65)}px`,
              width: `${(operativeTrucks.length > 8 ? operativeTrucks.length * 82 / 8 : 82)}px`
            }}
            color="#FFFFFF"
          />
        </div>
      </div>

      <div className={`relative transition-all duration-500 ease-in-out ${isVisible ? "right-0" : "right-[-210px]"
        }`}>
        <button
          onClick={() => setIsVisible(!isVisible)}
          className="absolute left-[-32px] top-4 bg-black/80 hover:bg-black/90 rounded-l-lg p-2 z-20 transition-colors duration-200"
        >
          <MdChevronRight
            size={16}
            className={`text-white transition-transform duration-300 ${isVisible ? "rotate-0" : "rotate-180"
              }`}
          />
        </button>

        <div className="bg-black/80 rounded-xl shadow-lg px-6 py-4 max-w-xs space-y-1">
          <div className="flex items-center space-x-1">
            <div
              className={`w-2 h-2 rounded-full ${connectionStats.isConnected
                  ? "bg-green-600 animate-pulse"
                  : "bg-red-600"
                }`}
            ></div>
            <span
              className={`text-sm font-medium  ${connectionStats.isConnected ? "text-green-500" : "text-red-500"
                }`}
            >
              {connectionStats.isConnected ? "Conectado" : "Desconectado"}
            </span>
          </div>
          {connectionStats.isConnected && (
            <p className="text-[30px] leading-7 font-black text-white">
              {currentTime}
            </p>
          )}
          <p className="text-[10px] text-zinc-400 mt-1">
            Última actualización: {connectionStats.lastUpdate}
          </p>
          {routesError && (
            <p className="text-xs text-red-600 mt-1">Error cargando rutas</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default TrackingStatus;