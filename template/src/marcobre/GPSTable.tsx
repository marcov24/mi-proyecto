import { useState, useMemo, useRef } from "react";
import { useFetchData } from "@/hooks/useGlobalQueryV2";
import { format, subDays } from "date-fns";
import type { ITruckTrackingData } from "@/types/tracking";
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  createColumnHelper,
  flexRender,
  getSortedRowModel,
  getGroupedRowModel,
  getExpandedRowModel,
  type SortingState,
  type GroupingState,
  type ExpandedState,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  RefreshCw,
  Loader2,
  ChevronDown as ChevronDownIcon,
  ChevronRight as ChevronRightIcon,
  Layers
} from "lucide-react";
import DatePicker, { registerLocale } from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { es } from "date-fns/locale";
import * as XLSX from 'xlsx';
import { getDataRequest } from "@/api/api";
import { RiFileExcel2Line } from "react-icons/ri";

registerLocale("es", es);

export interface FilterProps {
  startDate: string;
  endDate: string;
  unit: string;
}

interface PaginationMetadata {
  total: number;
  limit: number;
  page: number;
  totalPages: number;
  currentPage: number;
}

interface PaginatedResponse<T> {
  data: T[];
  pagination?: PaginationMetadata;
}

const GPSTable = () => {
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([
    subDays(new Date(), 15),
    new Date(),
  ]);
  const [selectedUnit, setSelectedUnit] = useState<string>("all");
  const [groupBy, setGroupBy] = useState<string>("none");

  const [activeFilters, setActiveFilters] = useState<FilterProps>({
    startDate: format(subDays(new Date(), 15), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
    unit: "all"
  });

  const [sorting, setSorting] = useState<SortingState>([]);
  const [grouping, setGrouping] = useState<GroupingState>([]);
  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 100,
  });

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const cancelExportRef = useRef(false);

  const handleExportAll = async () => {
    if (!response?.pagination) return;

    setIsExporting(true);
    setExportProgress(0);
    cancelExportRef.current = false;

    let allData: ITruckTrackingData[] = [];

    try {
      // Usamos un limit más alto para el export para que sea más rápido (ej: 500)
      const exportLimit = 500;
      const totalToFetch = response.pagination.total;
      const calculatedPages = Math.ceil(totalToFetch / exportLimit);

      console.log(`Iniciando exportación de ${totalToFetch} registros en ${calculatedPages} páginas...`);

      for (let i = 1; i <= calculatedPages; i++) {
        // Verificar si se canceló la exportación
        if (cancelExportRef.current) {
          console.log("Exportación cancelada por el usuario.");
          return;
        }

        let queryParams = `startDate=${activeFilters.startDate}&endDate=${activeFilters.endDate}&limit=${exportLimit}&page=${i}`;

        // Agregar filtro de unidad si no es "all"
        if (activeFilters.unit !== "all") {
          queryParams += `&unit=${activeFilters.unit}`;
        }

        const res = await getDataRequest(`tracing/paginated?${queryParams}`);

        if (res.data) {
          let pageData = [];
          if (Array.isArray(res.data.data)) {
            pageData = res.data.data;
          } else if (typeof res.data.data === 'object' && res.data.data !== null) {
            pageData = Object.values(res.data.data);
          }

          if (pageData.length > 0) {
            allData = [...allData, ...pageData];
          }
        } else {
          console.error(`Respuesta inesperada en página ${i}:`, res.data);
          throw new Error(`Error en la estructura de datos de la página ${i}`);
        }

        setExportProgress(Math.round((i / calculatedPages) * 100));
      }

      if (allData.length === 0) {
        alert("No hay datos para exportar con los filtros seleccionados");
        return;
      }

      console.log("Generando archivo Excel...");
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(allData);
      XLSX.utils.book_append_sheet(workbook, worksheet, "GPS_Data");
      const timestamp = format(new Date(), "yyyyMMdd_HHmm");
      XLSX.writeFile(workbook, `Reporte_GPS_${activeFilters.unit}_${timestamp}.xlsx`);

    } catch (error: any) {
      console.error("Error detallado al exportar:", error);
      alert(`Error al exportar: ${error.message || "Problema de conexión o servidor"}`);
    } finally {
      setIsExporting(false);
      setExportProgress(0);
      cancelExportRef.current = false;
    }
  };

  const {
    data: response = { data: [], pagination: { total: 0, totalPages: 0, page: 1, limit: 100, currentPage: 1 } },
    isFetching,
  } = useFetchData<PaginatedResponse<ITruckTrackingData>>(
    "truck-historical-bd",
    "tracing/paginated",
    `startDate=${activeFilters.startDate}&endDate=${activeFilters.endDate}&limit=${pagination.pageSize}&page=${pagination.pageIndex + 1}${activeFilters.unit !== "all" ? `&unit=${activeFilters.unit}` : ""}`
  );

  console.log("respuesta", response)

  const data = useMemo(() => {
    if (!response?.data) return [];

    // Si la data es un array, se usa directamente
    if (Array.isArray(response.data)) {
      return response.data;
    }

    // Si la data es un objeto (como el formato '0': {...}), convertir a array
    if (typeof response.data === 'object') {
      return Object.values(response.data);
    }

    return [];
  }, [response]) as ITruckTrackingData[];

  const { data: trucksResponse } = useFetchData(
    "trucks-list",
    "truck"
  );

  const units = useMemo(() => {
    if (!trucksResponse) return [];
    if (Array.isArray(trucksResponse)) {
      return trucksResponse.map((t: any) => t.unit).sort();
    }
    return [];
  }, [trucksResponse]);

  const filteredData = useMemo(() => {
    if (activeFilters.unit === "all") return data;
    return data.filter(d => d.unit === activeFilters.unit);
  }, [data, activeFilters.unit]);

  const handleSearch = () => {
    if (dateRange[0] && dateRange[1]) {
      setPagination(prev => ({ ...prev, pageIndex: 0 }));
      setActiveFilters({
        startDate: format(dateRange[0], "yyyy-MM-dd"),
        endDate: format(dateRange[1], "yyyy-MM-dd"),
        unit: selectedUnit
      });
    }
  };

  const handleGroupByChange = (val: string) => {
    setGroupBy(val);
    if (val === "none") {
      setGrouping([]);
    } else {
      setGrouping([val]);
    }
    setExpanded({});
  };

  const isValidDate = (d: any) => {
    if (!d) return false;
    const date = new Date(d);
    return date instanceof Date && !isNaN(date.getTime());
  };

  const getLocalDate = (d: string) => {
    if (!d) return new Date();
    return new Date(d.replace('Z', ''));
  };

  const columnHelper = createColumnHelper<ITruckTrackingData>();

  const columns = useMemo(
    () => [
      columnHelper.accessor("unit", {
        header: "Unidad",
        id: "unit",
        cell: (info) => <span className="font-bold text-gray-800">{info.getValue()}</span>,
      }),
      columnHelper.accessor(row => isValidDate(row.datetime) ? format(getLocalDate(row.datetime), "yyyy-MM-dd") : "--/--/--", {
        id: "day",
        header: "Día",
        cell: info => info.getValue(),
      }),
      columnHelper.accessor(row => isValidDate(row.datetime) ? format(getLocalDate(row.datetime), "yyyy-MM-dd HH") : "--/--/--", {
        id: "dayHour",
        header: "Día y Hora",
        cell: info => info.getValue(),
      }),
      columnHelper.accessor("speed", {
        header: "Velocidad (km/h)",
        aggregationFn: 'mean',
        cell: (info) => {
          const value = info.getValue() as number;
          return <span className={`${value > 0 ? 'text-green-600 font-medium' : 'text-gray-500'}`}>{value?.toFixed(2)}</span>;
        },
      }),
      columnHelper.accessor("datetime", {
        header: "Fecha/Hora",
        cell: (info) => {
          const val = info.getValue();
          return (
            <span className="text-gray-700">
              {isValidDate(val) ? format(getLocalDate(val), "dd/MM/yyyy HH:mm:ss") : "--/--/--"}
            </span>
          );
        },
      }),
      columnHelper.accessor("inputFlow", {
        header: "Flujo Entrada",
        aggregationFn: 'mean',
        cell: (info) => {
          const value = info.getValue() as number;
          return <span className="text-blue-600 font-medium">{typeof value === 'number' ? value.toFixed(2) : value}</span>;
        },
      }),
      columnHelper.accessor("outputFlow", {
        header: "Flujo Salida",
        aggregationFn: 'mean',
        cell: (info) => {
          const value = info.getValue() as number;
          return <span className="text-orange-600 font-medium">{typeof value === 'number' ? value.toFixed(2) : value}</span>;
        },
      }),
      /*
      columnHelper.accessor(row => ((row.inputFlow || 0) - (row.outputFlow || 0)) / 3600, {
        id: "consumption",
        header: "Consumo (L)",
        aggregationFn: 'sum',
        cell: (info) => {
          const value = info.getValue() as number;
          return <span className="font-medium text-gray-700">{value?.toFixed(4)}</span>;
        },
      }),
      */
      columnHelper.accessor("coordinates", {
        header: "Coordenadas",
        cell: (info) => {
          const row = info.row.original;
          return <span className="text-xs font-mono text-gray-500">{row.x}, {row.y}</span>;
        },
      }),
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      pagination,
      grouping,
      expanded,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGroupingChange: setGrouping,
    onExpandedChange: setExpanded,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    manualPagination: true,
    pageCount: response?.pagination?.totalPages || 0,
    rowCount: response?.pagination?.total || 0,
    columnResizeMode: 'onChange',
    initialState: {
      columnVisibility: {
        day: false,
        dayHour: false,
      }
    }
  });

  useMemo(() => {
    const visibility = {
      day: groupBy === "day",
      dayHour: groupBy === "dayHour",
    };
    table.setColumnVisibility(prev => ({ ...prev, ...visibility }));
  }, [groupBy, table]);

  return (
    <div className="w-full h-full flex flex-col gap-4 p-4 bg-white rounded-xl shadow-sm border border-gray-200 relative overflow-hidden">
      <style>{`
        .react-datepicker-popper {
          z-index: 9999 !important;
        }
      `}</style>
      {isExporting && (
        <div className="absolute inset-0 bg-white/95 z-[100] flex items-center justify-center backdrop-blur-md transition-all duration-300">
          <div className="flex flex-col items-center gap-6 w-80 text-center p-8 bg-white rounded-2xl shadow-2xl border border-green-100">
            <div className="relative">
              <Loader2 className="w-16 h-16 text-green-600 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <RiFileExcel2Line className="w-6 h-6 text-green-500" />
              </div>
            </div>

            <div className="w-full space-y-4">
              <div className="space-y-1">
                <div className="flex justify-between items-end">
                  <span className="text-sm font-bold text-green-800 uppercase tracking-wider">Exportando GPS</span>
                  <span className="text-xl font-black text-green-600">{exportProgress}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden border border-gray-200">
                  <div
                    className="bg-green-600 h-full rounded-full transition-all duration-500 ease-out shadow-[0_0_15px_rgba(22,163,74,0.3)]"
                    style={{ width: `${exportProgress}%` }}
                  ></div>
                </div>
              </div>

              <p className="text-xs text-gray-500 font-medium italic">
                Procesando registros de la nube... por favor no cierre la ventana.
              </p>

              <button
                onClick={() => {
                  cancelExportRef.current = true;
                  setIsExporting(false);
                }}
                className="mt-4 w-full py-2.5 px-4 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold uppercase tracking-widest rounded-lg border border-red-200 transition-all active:scale-95 shadow-sm flex items-center justify-center gap-2"
              >
                Cancelar exportación
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 tracking-tight">Tabla GPS</h2>
          <div className="flex items-center gap-3">
            <p className="text-sm text-gray-500">Total registros: {response?.pagination?.total || 0}</p>
            {groupBy !== "none" && (
              <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium border border-blue-100 flex items-center gap-1">
                <Layers className="w-3 h-3" /> Agrupado por {groupBy === "unit" ? "Unidad" : groupBy === "day" ? "Día" : "Día y Hora"}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex flex-col gap-1 relative z-[60]">
            <label className="text-xs text-gray-500 ml-1 font-medium">Fecha</label>
            <DatePicker
              selectsRange={true}
              startDate={dateRange[0]}
              endDate={dateRange[1]}
              onChange={(update) => {
                setDateRange(update);
              }}
              isClearable={true}
              dateFormat="yyyy-MM-dd"
              locale="es"
              className="bg-gray-50 border border-gray-300 text-gray-800 text-sm rounded-md px-3 py-2 w-[220px] focus:outline-none focus:border-blue-500 hover:border-gray-400 transition-colors"
              placeholderText="Seleccionar rango"
              portalId="root"
              popperClassName="z-[9999]"
              popperPlacement="bottom-start"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500 ml-1 font-medium">Unidad</label>
            <select
              className="bg-gray-50 border border-gray-300 text-gray-800 text-sm rounded-md px-3 py-2 min-w-[120px] focus:outline-none focus:border-blue-500 hover:border-gray-400 transition-colors"
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value)}
            >
              <option value="all">Todas</option>
              {units.map(u => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500 ml-1 font-medium flex items-center gap-1">
              <Layers className="w-3 h-3" /> Agrupar por
            </label>
            <select
              className="bg-gray-50 border border-gray-300 text-gray-800 text-sm rounded-md px-3 py-2 min-w-[140px] focus:outline-none focus:border-blue-500 hover:border-gray-400 transition-colors"
              value={groupBy}
              onChange={(e) => handleGroupByChange(e.target.value)}
            >
              <option value="none">Ninguno</option>
              <option value="unit">Unidad</option>
              <option value="day">Día</option>
              <option value="dayHour">Día y Hora</option>
            </select>
          </div>

          <div className="flex items-end h-[50px] pb-[1px]">
            <button
              onClick={handleSearch}
              disabled={isFetching}
              className="bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 rounded-md text-sm font-semibold transition-all flex items-center gap-2 shadow-sm"
            >
              {isFetching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Buscar
            </button>
          </div>

          <div className="flex items-end h-[50px] pb-[1px]">
            <button
              onClick={handleExportAll}
              disabled={isExporting || isFetching || response?.pagination?.total === 0}
              className="border border-green-200 bg-white text-green-700 hover:bg-green-50 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 rounded-md text-sm font-semibold transition-all flex items-center gap-2 shadow-sm"
            >
              <RiFileExcel2Line className="w-4 h-4 text-green-600" />
              Exportar Todo
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto rounded-lg border border-gray-200 relative">
        {isFetching && !isExporting && (
          <div className="absolute inset-0 bg-white/80 z-20 flex items-center justify-center backdrop-blur-sm">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              <span className="text-sm font-medium text-gray-600">Cargando datos...</span>
            </div>
          </div>
        )}
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase bg-black text-white sticky top-0 z-10 shadow-md">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="px-6 py-4 font-bold tracking-wider">
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-200">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={`
                    ${row.getIsGrouped() ? 'bg-blue-50/50 font-semibold' : 'even:bg-gray-100 odd:bg-white'} 
                    hover:bg-blue-100 transition-colors group
                  `}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-6 py-3 whitespace-nowrap text-gray-700">
                      {cell.getIsGrouped() ? (
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2 text-blue-700">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            <span className="text-xs text-gray-400 font-normal">({row.subRows.length} registros)</span>
                          </div>
                          <button
                            onClick={row.getToggleExpandedHandler()}
                            className="w-fit flex items-center gap-1.5 px-2 py-1 text-[10px] uppercase font-bold tracking-tight bg-blue-100 hover:bg-blue-200 text-blue-700 rounded transition-colors shadow-sm"
                          >
                            {row.getIsExpanded() ? (
                              <>
                                <ChevronDownIcon className="w-3.5 h-3.5" />
                                Ocultar registros
                              </>
                            ) : (
                              <>
                                <ChevronRightIcon className="w-3.5 h-3.5" />
                                Ver registros
                              </>
                            )}
                          </button>
                        </div>
                      ) : cell.getIsAggregated() ? (
                        <div className="flex flex-col">
                          <span className="text-[10px] text-gray-400 font-normal uppercase leading-none mb-1">
                            Promedio
                          </span>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </div>
                      ) : cell.getIsPlaceholder() ? (
                        null
                      ) : (
                        flexRender(cell.column.columnDef.cell, cell.getContext())
                      )}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center text-gray-500 bg-gray-50">
                  {isFetching ? "Cargando..." : "No se encontraron datos para los filtros seleccionados"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-2 pt-2 border-t border-gray-200">
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">
            Página <span className="text-gray-900 font-medium">{table.getState().pagination.pageIndex + 1}</span> de <span className="text-gray-900 font-medium">{table.getPageCount() || 1}</span>
          </span>
          <select
            value={table.getState().pagination.pageSize}
            onChange={e => {
              table.setPageSize(Number(e.target.value))
            }}
            className="bg-white border border-gray-300 rounded px-2 py-1 text-sm text-gray-700 focus:outline-none focus:border-blue-500"
          >
            {[15, 30, 50, 100, 250, 500].map(pageSize => (
              <option key={pageSize} value={pageSize}>
                Mostrar {pageSize}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1">
          <button
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 transition-colors"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronsLeft className="w-5 h-5" />
          </button>
          <button
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 transition-colors"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 transition-colors"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-gray-600 transition-colors"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <ChevronsRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default GPSTable;