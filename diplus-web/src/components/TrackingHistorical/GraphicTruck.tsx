import { useState, useEffect } from "react";
import TruckSpeedRatioChart from "../RealTime/TruckSpeedRatioChart";
import TruckTable from "../RealTime/TruckTable";
import { routes } from "../../store/DefaultRoutes";
import { ButtonRefresh } from "../ButtonRefresh";
import ExcelExportButton from "../ui/ExcelExportButton";
// Utils
import { useFetchData } from "../../hooks/useGlobalQueryV2";
import { format } from "date-fns";
// Types
import type { ITracingData } from "../../types/truck";

interface TruckDashboardRTOneProps {
  startDate: string;
  endDate: string;
}

interface HistoricalExportRow {
  'Fecha Inicio': string;
  'Fecha Fin': string;
  'Camión': string;
  'Ruta': string;
  'Tramo': string;
  'Dirección': string;
  'Entrada': string;
  'Salida': string;
  'Velocidad Promedio (km/h)': number;
  'Velocidad Máxima (km/h)': number;
  'Consumo Combustible (gal)': number;
  'Distancia (m)': number;
  'Duración Total (min)': number;
  'Tiempo Estacionado (min)': number;
  'Tiempo Movimiento (min)': number;
  'Consumo por Hora (gal/h)': number;
}

const TruckDashboardRTOne = ({ startDate, endDate }: TruckDashboardRTOneProps) => {
  const [routeFilter, setRouteFilter] = useState<string>(routes[0].name);
  const [tramoFilter, setTramoFilter] = useState<string>(routes[0].tramas[0]);
  const [groupMode, setGroupMode] = useState<"individual" | "hour" | "day">("individual");

  const {
    data: originalData = [],
    refetch,
    isFetching,
  } = useFetchData<ITracingData[]>(
    "template-group-truck-historical",
    "wialon/template-group",
    `template=Analisis_Routes&group=Units_Miski_Mayo&start=${format(new Date(startDate), "yyyy-MM-dd")}&end=${format(new Date(endDate), "yyyy-MM-dd")}`
  );

  useEffect(() => {
    refetch();
  }, [startDate, endDate]);

  const getExportData = (): HistoricalExportRow[] => {
    const exportData: HistoricalExportRow[] = [];

    const filteredData = tramoFilter ? originalData.filter(item => item.direction === tramoFilter) : originalData;

    filteredData.forEach(item => {
      const timeIn = new Date(item.timeIn_dt);
      const timeOut = new Date(item.timeOut_dt);
      const movementTime = Number(item.durationIn_min) - Number(item.parking_min);
      const fuelPerHour = movementTime > 0 ? item.fuel / (movementTime / 60) : 0;

      exportData.push({
        'Fecha Inicio': format(new Date(startDate), "dd/MM/yyyy"),
        'Fecha Fin': format(new Date(endDate), "dd/MM/yyyy"),
        'Camión': item.unit,
        'Ruta': routeFilter,
        'Tramo': tramoFilter,
        'Dirección': item.direction,
        'Entrada': timeIn.toLocaleString('es-ES'),
        'Salida': timeOut.toLocaleString('es-ES'),
        'Velocidad Promedio (km/h)': Number(parseFloat(item.avgSpeed).toFixed(2)),
        'Velocidad Máxima (km/h)': Number(parseFloat(item.maxSpeed.t).toFixed(2)),
        'Consumo Combustible (gal)': Number(item.fuel.toFixed(2)),
        'Distancia (m)': Number(parseFloat(item.distance_m)),
        'Duración Total (min)': Number(parseFloat(item.durationIn_min).toFixed(2)),
        'Tiempo Estacionado (min)': Number(parseFloat(item.parking_min).toFixed(2)),
        'Tiempo Movimiento (min)': Number(movementTime.toFixed(2)),
        'Consumo por Hora (gal/h)': Number(fuelPerHour.toFixed(2))
      });
    });

    return exportData.sort((a, b) => {
      if (a['Camión'] !== b['Camión']) {
        return a['Camión'].localeCompare(b['Camión']);
      }
      return a['Entrada'].localeCompare(b['Entrada']);
    });
  };

  return (
    <div className="h-full w-full grid grid-cols-1 grid-rows-[auto_1fr] gap-4 p-4 overflow-hidden dark:bg-white">
      <div className="flex flex-row items-center justify-between gap-4">
        <div className="flex flex-row items-center gap-4">
          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700">
            Ruta:
            <select
              value={routeFilter}
              onChange={(e) => {
                setRouteFilter(e.target.value);
                setTramoFilter(routes.filter(route => route.name === e.target.value)[0].tramas[0]);
              }}
              className="w-[80px] px-1 py-0.5 border-2 border-gray-300 rounded-md text-[11px] font-medium focus:border-blue-500 focus:outline-none"
            >
              {routes.map((route, i) => (
                <option key={i} value={route.name}>
                  {route.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Tramo:
            <select
              value={tramoFilter}
              onChange={(e) =>
                setTramoFilter(e.target.value)
              }
              className="w-full px-1 py-1 border-2 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white"
            >
              {routes
                .filter(
                  (item) => item.name === routeFilter
                )[0]
                .tramas.map((trama, i) => (
                  <option key={i} value={trama}>
                    {trama}
                  </option>
                ))}
            </select>
          </label>
          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Método de agrupación:
            <select
              value={groupMode}
              onChange={(e) =>
                setGroupMode(e.target.value as "individual" | "hour" | "day")
              }
              className="w-full px-1 py-1 border-2 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white"
            >
              <option value="individual">Ninguno</option>
              <option value="hour">Hora</option>
              <option value="day">Día</option>
            </select>
          </label>
        </div>

        <div className="flex flex-row items-center gap-2">
          <ButtonRefresh refetch={refetch} isFetching={isFetching} />
          <ExcelExportButton
            data={getExportData()}
            filename={`reporte_historico_${routeFilter}_${tramoFilter.replace(/\s+/g, '_')}_${format(new Date(startDate), "yyyy-MM-dd")}_${format(new Date(endDate), "yyyy-MM-dd")}`}
            sheetName="Datos Históricos"
            variant="link"
            size="sm"
            className="bg-green-600 text-white"
            iconColor="#FFFFFF"
            disabled={originalData.length === 0}
          >
            Exportar Datos
          </ExcelExportButton>
        </div>
      </div>

      <div className="grid grid-cols-1 grid-rows-1 gap-4 min-h-0">
        <div className="grid grid-cols-1 grid-rows-[1.5fr_1fr] gap-4 min-h-0">
          <div className="min-h-0">
            <TruckSpeedRatioChart
              isLoading={isFetching}
              tracingData={originalData}
              routeFilter={tramoFilter}
              height={500}
              showExportButton={false}
              groupMode={groupMode}
            />
          </div>
          <div className="min-h-0">
            <TruckTable
              isLoading={isFetching}
              tracingData={originalData}
              routeFilter={tramoFilter}
              showDetails={true}
              showExportButton={false}
              showAllData={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TruckDashboardRTOne;
