/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { useCallback, useMemo } from "react";
import TimeAgo from "timeago-react";
import clsx from "clsx";
// Icons
import { MdViewWeek } from "react-icons/md";
import { MdViewStream } from "react-icons/md";
import type { ITruckStatusORF } from "../../types/truck";

type PropsTruckStatusList = {
  onTruckSelect: (truck: TruckLocationData) => void;
  data: ITruckStatusORF[] | null;
};

interface TruckLocationData {
  unit: string,
  speed: number,
  time: string,
  status: string,
  geofence: string,
  geofenceCategory?: string,
  coordinates: {
    x: number,
    y: number,
  },
}

const TruckStatusList = ({ onTruckSelect, data }: PropsTruckStatusList) => {
  const [gridDisposition, setGridDisposition] = useState<"row" | "column">("column");
  function isValidCustomDate(val: any): boolean {
    if (typeof val !== "string") return false;
    return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(val);
  }

  const truckData: TruckLocationData[] = useMemo(() => {
    return (data || []).map((item) => {
      const coordsSource =
        typeof item.coordinates?.x === "number" &&
          typeof item.coordinates?.y === "number"
          ? item.coordinates
          : {
            x: Number(item.lastCoordinates?.x),
            y: Number(item.lastCoordinates?.y),
          };

      return {
        unit: item.unit,
        geofence: item.location || "",
        geofenceCategory: (item as any).geofenceCategory,
        speed:
          typeof item.speed === "string"
            ? parseFloat(item.speed.replace(/[^\d.-]/g, ""))
            : item.speed,
        time: isValidCustomDate(item.lastSeen) ? item.lastSeen : "",
        status: item.status,
        coordinates: {
          x:
            typeof coordsSource.x === "number" && !isNaN(coordsSource.x)
              ? coordsSource.x
              : 0,
          y:
            typeof coordsSource.y === "number" && !isNaN(coordsSource.y)
              ? coordsSource.y
              : 0,
        },
      };
    });
  }, [data]);

  const getCardColorBackground = (status: string) => {
    switch (status.toLowerCase()) {
      case "operando":
        return "bg-green-600";
      case "descargando/cargando":
        return "bg-blue-600";
      case "detenido":
        return "bg-red-600";
      case "demora":
        return "bg-yellow-600";
      default:
        return "bg-zinc-600 opacity-50";
    }
  };

  const handleCardClick = useCallback(
    (truck: TruckLocationData) => {
      const hasValidCoordinates =
        truck.coordinates &&
        typeof truck.coordinates.x === "number" &&
        typeof truck.coordinates.y === "number" &&
        truck.coordinates.x !== 0 &&
        truck.coordinates.y !== 0;

      if (hasValidCoordinates) {
        onTruckSelect(truck);
      } else {
        alert(
          `Las coordenadas del vehículo ${truck.unit} no están disponibles.`
        );
        console.warn(
          `Intento de zoom en vehículo sin coordenadas: ${truck.unit}`
        );
      }
    },
    [onTruckSelect]
  );

  const getTruckStatusColor = (geofenceName: string, status: string, statusListParams?: { geofenceCategory?: string }) => {
    let unitColor = "bg-zinc-600 opacity-50";
    let bgColor = "bg-zinc-600 opacity-50";
    const isFuelPump = geofenceName.includes("Grifo");
    const isParking = geofenceName.includes("Parqueo") || (statusListParams?.geofenceCategory === "parqueo");
    const isMantenance = geofenceName.includes("Truck") || geofenceName.includes("Unimaq") || (statusListParams?.geofenceCategory === "mantenimiento");

    if (isFuelPump) {
      unitColor = "bg-purple-600";
      bgColor = "bg-purple-700/50 border-transparent hover:bg-purple-700 hover:border-purple-500";
    } else if (isParking) {
      unitColor = "bg-blue-600";
      bgColor = "bg-blue-700/50 border-transparent hover:bg-blue-700 hover:border-blue-500";
    } else if (isMantenance) {
      unitColor = "bg-yellow-600";
      bgColor = "bg-yellow-700/50 border-transparent hover:bg-yellow-700 hover:border-yellow-500";
    } else if (status === "offline") {
      unitColor = "bg-zinc-600 opacity-50";
      bgColor = "bg-black/50 border-transparent hover:bg-black hover:border-zinc-400 ";
    } else {
      unitColor = "bg-green-600";
      bgColor = "bg-green-700/50 border-transparent hover:bg-green-700 hover:border-green-500";
    }
    return {
      unitColor,
      bgColor
    };
  }

  return (
    <div className="absolute bottom-2 right-2 bg-black/70 rounded-xl p-1 z-10">
      <div className="flex flex-row justify-between items-center p-1 gap-1 mb-1">
        <div className="flex flex-row gap-2">
          <p className="flex flex-row gap-1 items-center text-white font-bold tracking-[1px] text-[10px]">
            <span className="block bg-green-600 w-2.5 h-2.5 rounded-full " ></span>
            OPERATIVO
          </p>
          <p className="flex flex-row gap-1 items-center text-white font-bold tracking-[1px] text-[10px]">
            <span className="block bg-purple-600 w-2.5 h-2.5 rounded-full " ></span>
            GRIFO
          </p>
          <p className="flex flex-row gap-1 items-center text-white font-bold tracking-[1px] text-[10px]">
            <span className="block bg-blue-600 w-2.5 h-2.5 rounded-full " ></span>
            PARQUEO
          </p>
          <p className="flex flex-row gap-1 items-center text-white font-bold tracking-[1px] text-[10px]">
            <span className="block bg-yellow-600 w-2.5 h-2.5 rounded-full " ></span>
            MANTENIMIENTO
          </p>
        </div>

        <div className="relative bg-gray-100/10 rounded-lg p-1 flex">
          <div
            className={`absolute top-1 left-1 w-8 h-8 bg-white/20 rounded-md transition-transform duration-300 ease-in-out ${gridDisposition === "column" ? "translate-x-8" : "translate-x-0"
              }`}
          />

          <button
            className="relative z-10 p-1 w-8 h-8 flex items-center justify-center rounded-md transition-colors duration-200"
            onClick={() => setGridDisposition("row")}
          >
            <MdViewStream
              size={18}
              color={gridDisposition === "row" ? "#FFFFFF" : "#b9b6b6"}
            />
          </button>
          <button
            className="relative z-10 p-1 w-8 h-8 flex items-center justify-center rounded-md transition-colors duration-200"
            onClick={() => setGridDisposition("column")}
          >
            <MdViewWeek
              size={18}
              color={gridDisposition === "column" ? "#FFFFFF" : "#b9b6b6"}
            />
          </button>
        </div>
      </div>

      <div className={clsx(`grid ${gridDisposition === "row" ? "grid-cols-5" : "grid-cols-2"} grid-rows-auto gap-1.5 overflow-y-auto`)}>
        {truckData.map((truck, index) => (
          <div
            key={truck.unit || index}
            className={` flex gap-2 items-center p-1 rounded-[10px] border shadow-md hover:shadow-lg transition-all duration-500 ease-in-out cursor-pointer w-[200px] select-none ${getTruckStatusColor(truck.geofence, truck.status, { geofenceCategory: truck.geofenceCategory }).bgColor}`}
            onClick={() => handleCardClick(truck)}
          >
            <div
              className={`flex w-[70px] h-[35px] items-center justify-center rounded-md ${getTruckStatusColor(truck.geofence, truck.status, { geofenceCategory: truck.geofenceCategory }).unitColor}`}
            >
              <h3 className="font-bold text-base text-white">{truck.unit}</h3>
            </div>

            <div className="flex flex-col gap-1 rounded text-left ">
              <span className="text-[14px] leading-4 font-medium text-white">
                {Number(truck.speed).toFixed(2)} km/h
              </span>
              <span className="text-[9.5px] leading-2 font-normal text-zinc-300">
                {truck.time && !isNaN(new Date(truck.time).getTime()) ? (
                  <>
                    En línea{" "}
                    <TimeAgo datetime={truck.time} locale="custom-es" />
                  </>
                ) : (
                  <b className="opacity-50">Sin conexión</b>
                )}
              </span>
              <span className={`flex flex-row items-center gap-1 py-1 px-1.5 rounded-xl text-[10px] tracking-[1px] font-bold text-white bg-[#ffffff3f]`}>
                <span
                  className={`w-2.5 h-2.5 rounded-full ${getCardColorBackground(truck.status)}`}
                ></span>
                {truck.status.toUpperCase()}
              </span>
            </div>
          </div>
        ))}
      </div>

      {truckData.length === 0 && (
        <div className="flex flex-col items-center justify-center h-48 text-gray-500 px-8 w-full bg-black/50 rounded-xl">
          <div className="w-12 h-12 bg-zinc-500/50 rounded-full flex items-center justify-center mb-1">
            <span className="text-2xl">🚛</span>
          </div>
          <h3 className="text-md font-medium mb-1 text-zinc-200 leading-5">
            No hay vehículos disponibles
          </h3>
          <p className="text-xs text-zinc-400 leading-3">
            Los datos se actualizarán automáticamente cuando estén disponibles.
          </p>
        </div>
      )}
    </div>
  );
};

export default TruckStatusList;
