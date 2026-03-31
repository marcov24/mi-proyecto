import { useState, useMemo, useEffect } from "react";
import { useFetchData } from "@/hooks/useGlobalQueryV2";
import { format, differenceInSeconds, isValid } from "date-fns";
import type { ITruckTrackingData } from "@/types/tracking";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type SortingState,
} from "@tanstack/react-table";
import { createColumnHelper } from "@tanstack/react-table";
import {
  Search,
  RefreshCw,
  Loader2,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import DatePicker, { registerLocale } from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { es } from "date-fns/locale";
import { getDataRequest } from "@/api/api";
import { DataReportExcel } from "./DataReportExcel";

registerLocale("es", es);

export interface FilterProps {
  startDate: string;
  endDate: string;
  unit: string;
}

interface ProcessedTrackingData extends ITruckTrackingData {
  distanceDelta: number;
  consumptionDelta: number;
}

const ExcelReport = () => {
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [selectedUnit, setSelectedUnit] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("00:00");
  const [endTime, setEndTime] = useState<string>("23:59");
  const [isFetchingCustom, setIsFetchingCustom] = useState(false);
  const [customData, setCustomData] = useState<ProcessedTrackingData[]>([]);
  const [excelData, setExcelData] = useState<any[]>([]);
  const [showExcelLoader, setShowExcelLoader] = useState(false);
  const [loadingExcel, setLoadingExcel] = useState(false);

  const [activeFilters, setActiveFilters] = useState<FilterProps>({
    startDate: format(new Date(), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
    unit: ""
  });

  const [sorting, setSorting] = useState<SortingState>([
    { id: "datetime", desc: false }
  ]);

  const { data: trucksResponse } = useFetchData("trucks-list", "truck");

  const units = useMemo(() => {
    if (!trucksResponse) return [];
    if (Array.isArray(trucksResponse)) {
      return trucksResponse.map((t: any) => t.unit).sort();
    }
    return [];
  }, [trucksResponse]);

  useEffect(() => {
    if (units.length > 0 && !selectedUnit) {
      setSelectedUnit(units[0]);
    }
  }, [units]);

  // Al importar Excel, actualizamos los datos de la tabla
  useEffect(() => {
    if (excelData.length > 0) {
      setCustomData(excelData);
    }
  }, [excelData]);

  const fetchData = async () => {
    if (!activeFilters.unit) return;
    setIsFetchingCustom(true);

    try {
      const queryParams = `startDate=${activeFilters.startDate}&endDate=${activeFilters.endDate}&unit=${activeFilters.unit}&limit=100000`;
      const res = await getDataRequest(`tracing/paginated?${queryParams}`);

      let rawData: ITruckTrackingData[] = [];
      if (res.data?.data) {
        rawData = Array.isArray(res.data.data) ? res.data.data : Object.values(res.data.data);
      }

      rawData.sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());

      const processed: ProcessedTrackingData[] = rawData.map((curr, index) => {
        let distance = 0;
        let consumption = 0;

        if (index > 0) {
          const prev = rawData[index - 1];
          if (curr.y && curr.x && prev.y && prev.x) {
            distance = calculateDistance(prev.y, prev.x, curr.y, curr.x);
          }
          const timeDiffSeconds = differenceInSeconds(new Date(curr.datetime), new Date(prev.datetime));
          const timeDiffHours = timeDiffSeconds / 3600;

          if (timeDiffHours > 0 && timeDiffHours < 1) {
            const input = Number(curr.inputFlow) || 0;
            const output = Number(curr.outputFlow) || 0;
            consumption = Math.max(0, (input - output) * timeDiffHours);
          }
        }

        return {
          ...curr,
          distanceDelta: distance,
          consumptionDelta: consumption
        };
      });

      setCustomData(processed);
    } catch (err) {
      console.error("Error fetching report data", err);
    } finally {
      setIsFetchingCustom(false);
    }
  };

  useEffect(() => {
    if (activeFilters.unit && excelData.length === 0) {
      fetchData();
    }
  }, [activeFilters]);

  // Mapeo de nombres de equipos
  const equipmentMap: Record<string, string> = {
    "CAMION 730E N° 01": "HT01",
    "CAMION 730E N° 04": "HT04",
    "CAMION 730E N° 05": "HT05",
    "CAMION 730E N° 10": "HT10",
    "CAMION 730E N° 12": "HT12",
    "CAMION 730E N° 13": "HT13",
    "CAMION 730E N° 14": "HT14",
    "CAMION 730E N° 16": "HT16",
    "CAMION 730E N° 18": "HT18",
    "CAMION 730E N° 23": "HT23",
  };

  const requiredEquipments = ["HT01", "HT04", "HT05", "HT10", "HT12", "HT13", "HT14", "HT16", "HT18", "HT23"];

  // FILTRADO CORREGIDO: Uso de UTC para evitar desfase de 1 día
  const filteredData = useMemo(() => {
    if (!selectedDate) return [];
    
    // Si hay datos de Excel, procesarlos
    if (excelData.length > 0) {
      const dateTarget = format(selectedDate, "yyyy-MM-dd");
      
      // Filtrar y mapear datos del Excel
      const excelFiltered = customData
        .filter(item => {
          if (!item.datetime) return false;
          const d = new Date(item.datetime);
          if (!isValid(d)) return false;

          const year = d.getUTCFullYear();
          const month = String(d.getUTCMonth() + 1).padStart(2, '0');
          const day = String(d.getUTCDate()).padStart(2, '0');
          const itemDateStr = `${year}-${month}-${day}`;

          return itemDateStr === dateTarget;
        })
        .filter(item => {
          // Solo incluir los equipos que están en el mapeo
          return Object.keys(equipmentMap).includes(item.unit);
        })
        .map(item => ({
          ...item,
          unit: equipmentMap[item.unit] || item.unit
        }));

      // Crear un mapa de equipos con datos
      const dataMap: Record<string, any> = {};
      excelFiltered.forEach(item => {
        if (!dataMap[item.unit]) {
          dataMap[item.unit] = item;
        }
      });

      // Generar los 10 registros obligatorios
      return requiredEquipments.map(eqName => {
        if (dataMap[eqName]) {
          return dataMap[eqName];
        } else {
          // Si no existe, crear un registro con valor 0
          return {
            unit: eqName,
            datetime: selectedDate.toISOString(),
            consumptionDelta: 0,
            distanceDelta: 0
          };
        }
      });
    }

    // Si no hay datos de Excel, usar lógica normal de API
    const dateTarget = format(selectedDate, "yyyy-MM-dd");

    return customData.filter(item => {
      if (!item.datetime) return false;
      const d = new Date(item.datetime);
      if (!isValid(d)) return false;

      const year = d.getUTCFullYear();
      const month = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      const itemDateStr = `${year}-${month}-${day}`;

      const isSameDay = itemDateStr === dateTarget;

      const hours = String(d.getUTCHours()).padStart(2, '0');
      const minutes = String(d.getUTCMinutes()).padStart(2, '0');
      const itemTimeStr = `${hours}:${minutes}`;
      const isInTimeRange = itemTimeStr >= startTime && itemTimeStr <= endTime;

      return isSameDay && isInTimeRange;
    });
  }, [customData, startTime, endTime, selectedDate, excelData]);

  const handleSearch = () => {
    if (selectedDate) {
      setActiveFilters({
        startDate: format(selectedDate, "yyyy-MM-dd"),
        endDate: format(selectedDate, "yyyy-MM-dd"),
        unit: selectedUnit
      });
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const toRad = (v: number) => (v * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const columnHelper = createColumnHelper<ProcessedTrackingData>();

  const columns = useMemo(
    () => [
      columnHelper.accessor("unit", {
        header: "Unidad",
        cell: (info) => (
          <span className="text-gray-700 font-medium">{info.getValue() || "N/A"}</span>
        ),
      }),
      columnHelper.accessor("datetime", {
        id: "datetime",
        header: "Fecha",
        cell: (info) => {
          const value = info.getValue();
          const d = new Date(value);
          if (!value || !isValid(d)) return <span className="text-gray-400 italic">-</span>;

          // VISUALIZACIÓN UTC: Evita el error de las "19:00:00"
          const dia = String(d.getUTCDate()).padStart(2, '0');
          const mes = String(d.getUTCMonth() + 1).padStart(2, '0');
          const anio = d.getUTCFullYear();

          return (
            <span className="text-gray-700 font-medium">
              {`${dia}/${mes}/${anio}`}
            </span>
          );
        },
      }),
      columnHelper.accessor("consumptionDelta", {
        header: "Cantidad (GAL)",
        cell: info => {
          const val = Number(info.getValue()) || 0;
          return <span className="font-mono text-xs text-orange-600">{val.toFixed(3)}</span>;
        },
        footer: (info) => {
          const total = info.table.getPrePaginationRowModel().rows.reduce((sum, row) => sum + (Number(row.original.consumptionDelta) || 0), 0);
          return <div className="text-right font-bold text-orange-800">{total.toFixed(2)} gal</div>;
        }
      }),
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 50 },
    },
  });

  return (
    <div className="w-full h-full flex flex-col gap-4 p-4 bg-white rounded-xl shadow-sm border border-gray-200 relative overflow-hidden">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 tracking-tight">Reporte Excel</h2>
          <p className="text-xs text-gray-500">Historial completo en base al Excel (Hoja Base)</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase font-bold text-gray-500 ml-1">Unidad</label>
            <select
              className="bg-gray-50 border border-gray-300 text-gray-800 text-sm rounded-md px-3 py-2 min-w-[140px] focus:outline-none focus:border-blue-500 transition-all font-semibold"
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value)}
            >
              <option value="" disabled>Seleccionar</option>
              {units.map(u => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1 z-50">
            <label className="text-[10px] uppercase font-bold text-gray-500 ml-1">Fecha</label>
            <div className="relative">
              <DatePicker
                selected={selectedDate}
                onChange={(date) => setSelectedDate(date)}
                dateFormat="dd/MM/yyyy"
                locale="es"
                className="bg-gray-50 border border-gray-300 text-gray-800 text-sm rounded-md pl-9 py-2 w-[130px] focus:outline-none focus:border-blue-500 transition-colors font-medium"
              />
              <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            </div>
          </div>

          <div className="flex items-end h-[59px] pb-[1px]">
            <button
              onClick={handleSearch}
              disabled={isFetchingCustom}
              className="h-[38px] bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 px-4 rounded-md text-sm font-semibold transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              {isFetchingCustom ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Filtrar
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase font-bold text-gray-500 ml-1 opacity-0">Importar</label>
            <DataReportExcel
              setDataHotTable={setExcelData}
              loadingGlobal={loadingExcel}
              setShowLoader={setShowExcelLoader}
              setLoadingGlobal={setLoadingExcel}
            />
          </div>
        </div>
      </div>

      {customData.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-2 gap-4 bg-gray-50 p-3 rounded-lg border border-gray-100 mb-2">
          <div className="flex flex-col">
            <span className="text-xs text-gray-500 uppercase font-bold">Total Registros</span>
            <span className="text-xl font-black text-gray-800">{filteredData.length}</span>
          </div>

          <div className="flex flex-col">
            <span className="text-xs text-gray-500 uppercase font-bold">Consumo Total del Día</span>
            <span className="text-xl font-black text-orange-600">
              {filteredData.reduce((acc, curr) => acc + (Number(curr.consumptionDelta) || 0), 0).toFixed(2)} <span className="text-sm text-gray-400 font-normal">gal</span>
            </span>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto rounded-lg border border-gray-200 relative bg-gray-50/50">
        {isFetchingCustom && (
          <div className="absolute inset-0 bg-white/80 z-20 flex items-center justify-center backdrop-blur-sm">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
          </div>
        )}

        <table className="w-full text-sm text-left relative">
          <thead className="text-xs uppercase bg-gray-900 text-white sticky top-0 z-10 shadow-md">
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th key={header.id} className="px-4 py-3 font-bold tracking-wider whitespace-nowrap">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map(row => (
                <tr key={row.id} className="hover:bg-blue-50 transition-colors even:bg-gray-50/30">
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id} className="px-4 py-2 whitespace-nowrap border-r border-transparent last:border-none">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-6 py-20 text-center text-gray-400 italic">
                  No se encontraron datos para la fecha seleccionada.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot className="sticky bottom-0 bg-gray-100 font-bold border-t-2 border-gray-300 z-10 shadow-md">
            {table.getFooterGroups().map(footerGroup => (
              <tr key={footerGroup.id}>
                {footerGroup.headers.map(header => (
                  <td key={header.id} className="px-4 py-3">
                    {flexRender(header.column.columnDef.footer, header.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tfoot>
        </table>
      </div>

      <div className="flex items-center justify-between px-2 pt-2 border-t border-gray-200">
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">
            Página <span className="text-gray-900 font-medium">{table.getState().pagination.pageIndex + 1}</span> de <span className="text-gray-900 font-medium">{table.getPageCount() || 1}</span>
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExcelReport;