import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useAxios } from "../../context/AxiosContext";
import { routes } from "../../store/DefaultRoutes";
import type { ICicleData } from '../../types/cicle';
// Components
import OperatorAreaChart from "../../components/Charts/OperatorChart";
import OperatorTable from "../../components/OperatorTable/OperatorTable";
import OperatorHistogramaRatio from "../../components/Charts/OperatorHistogramaRatio";
import Select from "react-select";
// Day Format
import DatePicker, { registerLocale } from "react-datepicker";
import { subDays, format, sub } from "date-fns";
import { es } from "date-fns/locale";
registerLocale("es", es);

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

type ApiResponse = {
  data: [
    {
      direction: string;
      truckOperator: string;
      shiftDate: string;
      shift: string;
    }
  ];
};

const OperatorDashboard = () => {
  const { get } = useAxios();
  const [operatorData, setOperatorData] = useState<{ value: string; label: string }[]>([{ value: "all", label: "Todos Operadores" }]);
  const [originalData, setOriginalData] = useState<ICicleData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const [dateRange, setDateRange] = useState<[Date, Date]>([
    subDays(new Date(), 15),
    new Date(),
  ]);
  const [dashboardFilter, setDashboardFilter] = useState<DashboardFilter>({
    truck: ["all"],
    routeFilter: { route: "Ruta_1", trama: routes[0].tramas[0] },
    shiftFilter: "",
    filterValues: {
      min: 0,
      max: 100,
    },
    metricType: "ratio",
    showNormalCurve: true,
  });
  const [minInput, setMinInput] = useState(dashboardFilter.filterValues.min);
  const [maxInput, setMaxInput] = useState(dashboardFilter.filterValues.max);

  const fetchOperatorData = async () => {
    try {
      const data = await get<ApiResponse>(
        `/api/trip/routes-aggregates?groupBy=direction,truckOperator,shiftDate${
          dashboardFilter.shiftFilter ? ",shift" : ""
        }&startDate=${format(dateRange[0], "yyyy-MM-dd")}&endDate=${format(dateRange[1], "yyyy-MM-dd")}`
      );

      if (data && data.data.length > 0) {
        const uniqueTruckOperators = Array.from(
          new Set(data.data.map((item) => item.truckOperator))
        );
        const options = [
          { value: "all", label: "Todos Operadores" },
          ...uniqueTruckOperators.map((truck) => ({
            value: truck,
            label: truck,
          })),
        ];
        setOperatorData(options);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const fetchData = useCallback(async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const response = await axios.get<ICicleData[]>(
          `${baseUrl}/api/trip?startDate=${format(dateRange[0], "yyyy-MM-dd")}&endDate=${format(dateRange[1], "yyyy-MM-dd")}`
        );
        
        if (response.data && Array.isArray(response.data) && response.data.length > 0) {
          setOriginalData(response.data);
        } else {
          setOriginalData([]);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        setError("Error al cargar los datos");
        setOriginalData([]);
      } finally {
        setIsLoading(false);
      }
    }, [dateRange]);
  
    useEffect(() => {
      fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dateRange]);
  
    useEffect(() => {
      fetchOperatorData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

  return (
    <div className="h-[100vh] w-full grid grid-cols-1 grid-rows-[auto_1.7fr_1fr] gap-4 p-4 overflow-hidden">
      <div className="grid grid-cols-3">
        <div className="flex items-center gap-2">
          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Rango de Fechas:
            <DatePicker
              selectsRange
              startDate={dateRange[0]}
              endDate={dateRange[1]}
              onChange={(update) =>
                setDateRange(update as [Date, Date])
              }
              dateFormat="yyyy-MM-dd"
              locale="es"
              className="h-7 border px-3 rounded-lg py-1 text-[11px] w-[200px] disabled:opacity-50 border-zinc-200"
              disabled={isLoading}
              minDate={sub(new Date(), { days: 60 })}
              maxDate={new Date()}
              popperPlacement="bottom-end"
              placeholderText="Selecciona un rango de fechas"
            />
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
              className="w-[80px] px-1 py-0.5 border-2 border-gray-300 rounded-md text-[11px] font-medium focus:border-blue-500 focus:outline-none"
            >
              <option value="">Todos</option>
              <option value="D">Dia</option>
              <option value="N">Noche</option>
            </select>
          </label>
          <label className="w-full flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Operadores:
            <Select
              isMulti
              isClearable={true}
              closeMenuOnSelect={false}
              options={operatorData}
              value={operatorData.filter((opt) =>
                dashboardFilter.truck.includes(opt.value)
              )}
              onChange={(selectedOptions) =>
                setDashboardFilter((prev) => ({
                  ...prev,
                  truck: selectedOptions.map((opt) => opt.value),
                }))
              }
              className="text-left text-black w-full text-[11px] font-medium"
            />
          </label>

          
        </div>
        <div className="flex flex-row items-center justify-center gap-4">
          <h2 className="text-[20px] font-bold text-gray-800 dark:text-zinc-200">
            Análisis de datos por Ruta - Operador
          </h2>
        </div>

        <div className="ml-auto grid grid-cols-[repeat(6,80px)] gap-x-3 gap-y-1">
          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Val. Min
            <input
              type="number"
              value={minInput}
              onChange={e => setMinInput(e.target.value ? Number(e.target.value) : NaN)}
              onKeyDown={e => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setDashboardFilter(values => ({
                    ...values,
                    filterValues: {
                      ...values.filterValues,
                      min: parseFloat((e.target as HTMLInputElement).value),
                    },
                  }));
                }
              }}
              className="w-full px-1 py-1 border-2 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white"
            />
          </label>
          <label className="flex flex-col items-start gap-1 text-[10px] font-bold text-gray-700 dark:text-gray-200">
            Val. Max
            <input
              type="number"
              value={maxInput}
              onChange={e => setMaxInput(e.target.value ? Number(e.target.value) : NaN)}
              onKeyDown={e => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setDashboardFilter(values => ({
                    ...values,
                    filterValues: {
                      ...values.filterValues,
                      max: parseFloat((e.target as HTMLInputElement).value),
                    },
                  }));
                }
              }}
              className="w-full px-1 py-1 border-2 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white"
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
              className="px-1 py-1 border-2 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white w-full"
            >
              <option value="ratio">gal/h</option>
              <option value="rank1">gal/kTon*km</option>
              <option value="rank2">gal/kTon</option>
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
              className="w-full px-1 py-1 border-2 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white"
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
              className="w-full px-1 py-1 border-2 text-black border-gray-300 rounded-md text-[10px] font-medium focus:border-blue-500 focus:outline-none dark:text-white"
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

          <label className="flex items-center space-x-2 text-sm">
            <input
              type="checkbox"
              checked={dashboardFilter.showNormalCurve}
              onChange={(e) =>
                setDashboardFilter((values) => ({
                  ...values,
                  showNormalCurve: e.target.checked,
                }))
              }
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-gray-700 text-[12px] font-bold dark:text-gray-200">
              Curva normal
            </span>
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-4 min-h-0">
        <div className="grid grid-cols-[2fr_1fr] gap-2 min-h-0 min-w-0 rounded-lg shadow-lg">
          <OperatorAreaChart
            data={originalData}
            loading={isLoading}
            error={Boolean(error)}
            dateFilter={{
              startDate: format(dateRange[0], "yyyy-MM-dd"),
              endDate: format(dateRange[1], "yyyy-MM-dd"),
            }}
            shiftFilter={dashboardFilter.shiftFilter}
            routeFilter={dashboardFilter.routeFilter.route}
            tramoFilter={dashboardFilter.routeFilter.trama}
            metricType={dashboardFilter.metricType}
            unitFilter={dashboardFilter.truck}
            filterValues={dashboardFilter.filterValues}
          />
          <OperatorHistogramaRatio
            data={originalData}
            loading={isLoading}
            error={Boolean(error)}
            routeFilter={dashboardFilter.routeFilter.route}
            tramoFilter={dashboardFilter.routeFilter.trama}
            dateFilter={{
              startDate: format(dateRange[0], "yyyy-MM-dd"),
              endDate: format(dateRange[1], "yyyy-MM-dd"),
            }}
            shiftFilter={dashboardFilter.shiftFilter}
            unitFilter={dashboardFilter.truck}
            metricType={dashboardFilter.metricType}
            showNormalCurve={dashboardFilter.showNormalCurve}
            filterValues={dashboardFilter.filterValues}
          />
        </div>
      </div>

      {/* Tabla */}
      <div className="grid grid-cols-1 gap-4 min-h-0">
        <OperatorTable
          data={originalData}
          loading={isLoading}
          error={Boolean(error)}
          dateFilter={{
            startDate: format(dateRange[0], "yyyy-MM-dd"),
            endDate: format(dateRange[1], "yyyy-MM-dd"),
          }}
          shiftFilter={dashboardFilter.shiftFilter}
          routeFilter={dashboardFilter.routeFilter.route}
          tramoFilter={dashboardFilter.routeFilter.trama}
          unitFilter={dashboardFilter.truck}
          metricType={dashboardFilter.metricType}
          filterValues={dashboardFilter.filterValues}
        />
      </div>
    </div>
  );
};

export default OperatorDashboard;
