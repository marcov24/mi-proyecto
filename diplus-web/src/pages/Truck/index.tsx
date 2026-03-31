import { useState, useMemo } from "react";
import { routes } from "../../store/DefaultRoutes";
import { subDays, format, sub } from "date-fns";
import { es } from "date-fns/locale";
import type { ITruck } from "../../types/truck";
// Components
import TruckAreaChart from "../../components/Charts/TruckChart";
import HistogramaRatio from "../../components/Charts/Histograma";
import TruckTable from "../../components/TruckTable/TruckTable";
import ExcelExportButton from "../../components/ui/ExcelExportButton";
import Select from "react-select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../components/ui/popover";
import { Button } from "../../components/ui/button";
import { CalendarIcon, Filter, ChevronDown, ChevronUp } from "lucide-react";
import { Calendar } from "../../components/ui/calendar";
import { useFetchData } from "../../hooks/useGlobalQueryV2";

type DashboardFilter = {
  truck: string[];
  routeFilter: {
    route: string;
    trama: string;
  };
  filterValues: {
    min: number;
    max: number;
  };
  shiftFilter: string;
  metricType: "ratio" | "avgSpeed" | "avgFuel" | "rank1" | "rank2";
  showNormalCurve: boolean;
};

const TruckDashboard = () => {
  const [showFilters, setShowFilters] = useState(true);
  const [dateRange, setDateRange] = useState<{
    from: Date;
    to: Date;
  }>({
    from: subDays(new Date(), 15),
    to: new Date(),
  });

  const [dashboardFilter, setDashboardFilter] = useState<DashboardFilter>({
    truck: ["all"],
    routeFilter: { route: "Ruta_1", trama: routes[0].tramas[0] },
    shiftFilter: "all",
    filterValues: {
      min: 0,
      max: 100,
    },
    metricType: "ratio",
    showNormalCurve: true,
  });
  const [minInput, setMinInput] = useState(dashboardFilter.filterValues.min);
  const [maxInput, setMaxInput] = useState(dashboardFilter.filterValues.max);

  const { data: truckData = [] } = useFetchData<
    ITruck[],
    { value: string; label: string }[]
  >("unit-data", "wialon/units", "", {
    select: (data) => [
      { value: "all", label: "Todos los camiones" },
      ...data.map((item) => ({
        value: item.nm,
        label: item.nm,
      })),
    ],
  });

  const {
    data = [],
    isFetching,
    isError,
  } = useFetchData(
    "trip-data",
    "trip",
    `startDate=${format(dateRange.from, "yyyy-MM-dd")}&endDate=${format(dateRange.to,"yyyy-MM-dd")}`
  );

  // Datos formateados para exportar a Excel
  const excelData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    return data.map((item: Record<string, unknown>) => {
      const shiftDate = item.shiftDate as string | undefined;
      const avgSpeed = Number(item.avgSpeed) || 0;
      const fuel = Number(item.fuel) || 0;
      const distanceM = Number(item.distanceM) || 0;
      const durationInMin = Number(item.durationInMin) || 0;
      const parkingMin = Number(item.parkingMin) || 0;
      const tonnage = Number(item.tonnage) || 1;
      const durationMin = Number(item.durationMin) || 1;

      return {
        "Fecha": shiftDate ? format(new Date(shiftDate), "dd/MM/yyyy") : "-",
        "Unidad": (item.unit as string) || "-",
        "Operador": (item.truckOperator as string) || "-",
        "Ruta": (item.route as string) || "-",
        "Turno": (item.shift as string) || "-",
        "Material": (item.material as string) || "-",
        "Velocidad Prom (km/h)": avgSpeed.toFixed(2),
        "Combustible (gal)": fuel.toFixed(2),
        "Distancia (km)": (distanceM / 1000).toFixed(2),
        "Duración (min)": (durationInMin - parkingMin).toFixed(2),
        "Tonelaje (T)": tonnage.toFixed(2),
        "Ratio gal/h": (fuel / (durationMin / 60)).toFixed(2),
        "Ratio gal/kTon": ((fuel * 1000) / tonnage).toFixed(3),
        "Ratio gal/kTon*km": ((fuel * 1000) / (tonnage * (distanceM / 1000))).toFixed(3),
        "Inicio Viaje": (item.startTrip as string) || "-",
        "Fin Viaje": (item.endTrip as string) || "-"
      };
    });
  }, [data]);

  return (
    <>
      <div className="flex flex-col">
        <div className="flex flex-row items-center justify-center gap-4 relative">
          <h2 className="text-[20px] font-bold text-gray-800 dark:text-zinc-200">
            Análisis de datos por Ruta - Camion
          </h2>
          <Button
            onClick={() => setShowFilters(!showFilters)}
            variant="outline"
            size="sm"
            className="absolute top-1 right-2 flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            {showFilters ? "Ocultar Filtros" : "Mostrar Filtros"}
            {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>

        {showFilters && (
        <div className="grid grid-cols-11 py-2 gap-x-3 gap-y-2">
          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Rango de Fechas:
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  id="date"
                  className="w-40 justify-between font-normal capitalize"
                  disabled={isFetching}
                >
                  {dateRange?.from ? (
                    dateRange?.to ? (
                      <>
                        {format(dateRange?.from, "dd MMM", {
                          locale: es,
                        })}{" "}
                        - {format(dateRange?.to, "dd MMM", { locale: es })}
                      </>
                    ) : (
                      format(dateRange?.from, "dd MMM", { locale: es })
                    )
                  ) : (
                    <span>Seleccionar Rango</span>
                  )}
                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-3" align="start">
                <Calendar
                  mode="range"
                  disabled={{
                    before: sub(new Date(), { months: 6 }),
                    after: new Date(),
                  }}
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  captionLayout="dropdown"
                  locale={es}
                  onSelect={(range) => {
                    if (!range?.from || !range?.to) return;
                    setDateRange({
                      from: range.from,
                      to: range.to,
                    });
                  }}
                />
              </PopoverContent>
            </Popover>
          </label>

          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Turno:
            <select
              value={dashboardFilter.shiftFilter}
              onChange={(e) =>
                setDashboardFilter((values) => ({
                  ...values,
                  shiftFilter: e.target.value,
                }))
              }
              className="w-full h-8 px-2 py-1 border-2 border-gray-300 rounded-md text-[11px] font-medium focus:border-blue-500 focus:outline-none"
            >
              <option value="">Todos</option>
              <option value="D">Dia</option>
              <option value="N">Noche</option>
            </select>
          </label>

          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Val. Min
            <input
              type="number"
              value={minInput}
              onChange={(e) =>
                setMinInput(e.target.value ? Number(e.target.value) : NaN)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setDashboardFilter((values) => ({
                    ...values,
                    filterValues: {
                      ...values.filterValues,
                      min: parseFloat((e.target as HTMLInputElement).value),
                    },
                  }));
                }
              }}
              className="w-full px-2 py-1 border-2 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white h-8"
            />
          </label>

          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Val. Max
            <input
              type="number"
              value={maxInput}
              onChange={(e) =>
                setMaxInput(e.target.value ? Number(e.target.value) : NaN)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setDashboardFilter((values) => ({
                    ...values,
                    filterValues: {
                      ...values.filterValues,
                      max: parseFloat((e.target as HTMLInputElement).value),
                    },
                  }));
                }
              }}
              className="w-full px-2 py-1 border-2 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white h-8"
            />
          </label>
          
          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Tipo de dato:
            <select
              value={dashboardFilter.metricType}
              onChange={(e) =>
                setDashboardFilter((values) => ({
                  ...values,
                  metricType: e.target.value as
                    | "ratio"
                    | "avgSpeed"
                    | "avgFuel"
                    | "rank1"
                    | "rank2",
                }))
              }
              className="w-full px-2 py-1 border-1 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white h-8"
            >
              <option value="ratio">gal/h</option>
              <option value="rank1">gal/kTon</option>
              <option value="rank2">gal/kTon*km</option>
              <option value="avgSpeed">Velocidad (km/h)</option>
              <option value="avgFuel">Combustible (gal)</option>
            </select>
          </label>

          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Ruta:
            <select
              value={dashboardFilter.routeFilter.route}
              onChange={(e) =>
                setDashboardFilter((values) => ({
                  ...values,
                  routeFilter: {
                    route: e.target.value,
                    trama:
                      routes.find((item) => item.name === e.target.value)
                        ?.tramas[0] || "",
                  },
                }))
              }
              className="w-full px-2 py-1 border-1 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white h-8"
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
              value={dashboardFilter.routeFilter.trama}
              onChange={(e) =>
                setDashboardFilter((values) => ({
                  ...values,
                  routeFilter: {
                    ...values.routeFilter,
                    trama: e.target.value,
                  },
                }))
              }
              className="w-full px-2 py-1 border-1 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white h-8"
            >
              {routes
                .filter(
                  (item) => item.name === dashboardFilter.routeFilter.route
                )[0]
                .tramas.map((trama, i) => (
                  <option key={i} value={trama}>
                    {trama}
                  </option>
                ))}
            </select>
          </label>

          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Exportar Datos:
            <ExcelExportButton
              data={excelData}
              filename={`datos-camiones-${format(dateRange.from, "yyyy-MM-dd")}-${format(dateRange.to, "yyyy-MM-dd")}`}
              className="w-full h-8 text-xs"
            >
              Exportar Excel
            </ExcelExportButton>
          </label>

          <label className="col-span-3 flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Camiones:
            <Select
              isMulti
              isClearable={false}
              closeMenuOnSelect={false}
              options={truckData}
              value={truckData.filter((opt) =>
                dashboardFilter.truck.includes(opt.value)
              )}
              onChange={(selectedOptions) =>
                setDashboardFilter((prev) => ({
                  ...prev,
                  truck: selectedOptions.map((opt) => opt.value),
                }))
              }
              className="h-8 text-left text-black w-full text-[11px] font-medium"
            />
          </label>

          {/* <label className="flex items-center space-x-2 text-sm">
            <input
              type="checkbox"
              checked={dashboardFilter.showNormalCurve}
              onChange={(e) =>
                setDashboardFilter((values) => ({
                  ...values,
                  showNormalCurve: e.target.checked,
                }))
              }
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 leading-none"
            />
            <span className="text-gray-700 text-[12px] font-bold dark:text-gray-200 leading-none">
              Curva normal
            </span>
          </label> */}
        </div>
        )}
      </div>
      <div className="flex-1 flex flex-col gap-2 min-h-0">
        <div className="grid grid-cols-3 gap-2">
          <TruckAreaChart
            data={data}
            loading={isFetching}
            error={Boolean(isError)}
            shiftFilter={dashboardFilter.shiftFilter}
            routeFilter={dashboardFilter.routeFilter.route}
            tramoFilter={dashboardFilter.routeFilter.trama}
            metricType={dashboardFilter.metricType}
            unitFilter={dashboardFilter.truck}
            filterValues={dashboardFilter.filterValues}
          />
          <HistogramaRatio
            data={data}
            loading={isFetching}
            error={Boolean(isError)}
            routeFilter={dashboardFilter.routeFilter.route}
            tramoFilter={dashboardFilter.routeFilter.trama}
            dateFilter={{
              startDate: format(dateRange.from, "yyyy-MM-dd"),
              endDate: format(dateRange.to, "yyyy-MM-dd"),
            }}
            shiftFilter={dashboardFilter.shiftFilter}
            unitFilter={dashboardFilter.truck}
            metricType={dashboardFilter.metricType}
            showNormalCurve={dashboardFilter.showNormalCurve}
            filterValues={dashboardFilter.filterValues}
          />
        </div>

        <TruckTable
          data={data}
          loading={isFetching}
          error={Boolean(isError)}
          dateFilter={{
            startDate: format(dateRange.from, "yyyy-MM-dd"),
            endDate: format(dateRange.to, "yyyy-MM-dd"),
          }}
          shiftFilter={dashboardFilter.shiftFilter}
          routeFilter={dashboardFilter.routeFilter.route}
          tramoFilter={dashboardFilter.routeFilter.trama}
          unitFilter={dashboardFilter.truck}
          metricType={dashboardFilter.metricType}
          filterValues={dashboardFilter.filterValues}
        />
      </div>
    </>
  );
};

export default TruckDashboard;
