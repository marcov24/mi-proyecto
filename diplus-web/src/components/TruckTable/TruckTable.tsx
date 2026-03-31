import { useEffect, useState, useCallback, useMemo } from "react";
// TanStack Table
import {
  useReactTable,
  getCoreRowModel,
  getExpandedRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ExpandedState,
  type PaginationState,
} from "@tanstack/react-table";
import { modelData } from "../../store/ModelData";
import ExcelExportButton from "../ui/ExcelExportButton";
// Types
import type { ITruckDataByGroup } from "../../types/truck";
import type { ICicleData } from "../../types/cicle";
import { divide } from "../../lib/utils";
import { Triangle } from "lucide-react";

interface TruckDisplayData {
  id: string;
  unit: string;
  avgSpeed: number;
  avgFuel: number;
  avgDistance: number;
  avgDuration: number;
  avgTonnage: number;
  totalTrips: number;
  avgRatio: number;
  avgRank1: number;
  avgRank2: number;
  shiftDate?: string;
  material: string;
  shift?: string;
  route?: string;
  level: number;
  category?: string;
  unitDescription?: string;
  subRows?: TruckDisplayData[];
  isGroupHeader?: boolean;
  truckOperator?: string;
}

interface TruckTableProps {
  data: ICicleData[];
  loading: boolean;
  error: boolean;
  routeFilter: string;
  shiftFilter: string;
  tramoFilter: string;
  unitFilter: string[];
  filterValues: {
    min: number;
    max: number;
  };
  metricType: "ratio" | "avgSpeed" | "avgFuel" | "rank1" | "rank2";
  dateFilter: {
    startDate: string ;
    endDate: string;
  };
}

const TruckTable = ({
  data,
  loading,
  error,
  routeFilter,
  shiftFilter,
  filterValues,
  metricType,
  tramoFilter,
  unitFilter,
}: TruckTableProps) => {
  const [allData, setAllData] = useState<ITruckDataByGroup[]>([]);
  const [hierarchicalData, setHierarchicalData] = useState<TruckDisplayData[]>(
    []
  );
  const [sorting, setSorting] = useState<SortingState>([]);
  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [statsData, setStatsData] = useState({
    avgSpeed: 0,
    avgFuel: 0,
    avgTonnage: 0,
    avgRatio: 0,
    avgRank1: 0,
    avgRank2: 0,
  });

  const fetchData = useCallback(async () => {
    if (data && Array.isArray(data) && data.length > 0) {
      const formattedData = data.map((item) => {
        const durationHours = item.durationMin / 60;
        const distanceKm = item.distanceM / 1000;
        return {
          avgSpeed: item.avgSpeed,
          avgFuel: Number(item.fuel.toFixed(2)),
          avgDistance: item.distanceM,
          avgDuration: item.durationInMin - item.parkingMin,
          avgTonnage: item.tonnage,
          avgRatio: item.fuel / durationHours,
          avgRank1: (item.fuel * 1000) / item.tonnage,
          avgRank2: (item.fuel * 1000) / (item.tonnage * distanceKm),
          totalFuel: Number(item.fuel.toFixed(2)),
          totalDistance: item.distanceM,
          totalDuration: item.durationInMin,
          totalTonnage: item.tonnage,
          firstTripStart: item.startTrip,
          lastTripEnd: item.endTrip,
          material: item.material,
          totalTrips: 1,
          route: item.route as "Ruta_1" | "Ruta_2" | "Ruta_3",
          direction: item.direction,
          unit: item.unit,
          shiftDate: item.shiftDate,
          shift: item.shift,
          truckOperator: item.truckOperator,
          category: item.category,
          unitDescription: item.unitDescription,
        };
      });
      setAllData(formattedData);
    } else {
      setAllData([]);
    }
  }, [data]);

  const processAPIDataByUnitDay = useCallback(
    (apiData: ITruckDataByGroup[]): TruckDisplayData[] => {
      let filteredData = apiData;

      // Aplicar filtros
      if (routeFilter !== "all") {
        filteredData = filteredData.filter(
          (item) => item.direction === tramoFilter
        );
      }
      if (shiftFilter && shiftFilter !== "all") {
        filteredData = filteredData.filter(
          (item) => item.shift === shiftFilter
        );
      }
      if (unitFilter && !unitFilter.includes("all")) {
        filteredData = filteredData.filter((item) =>
          unitFilter.includes(item.unit)
        );
      }

      // Filtrar por rango de valores
      filteredData = filteredData.filter((item) => {
        let value: number | undefined;
        switch (metricType) {
          case "avgSpeed":
            value = item.avgSpeed;
            break;
          case "avgFuel":
            value = item.avgFuel;
            break;
          case "ratio":
            value = item.avgRatio;
            break;
          case "rank1":
            value = item.avgRank1;
            break;
          case "rank2":
            value = item.avgRank2;
            break;
          default:
            value = undefined;
        }
        if (typeof value !== "number") return false;
        return value >= filterValues.min && value <= filterValues.max;
      });

      setStatsData(() => {
        const avgSpeed =
          filteredData.reduce((sum, item) => sum + item.avgSpeed, 0) /
          filteredData.length;
        const avgFuel =
          filteredData.reduce((sum, item) => sum + item.avgFuel, 0) /
          filteredData.length;
        const avgTonnage =
          filteredData.reduce((sum, item) => sum + item.avgTonnage, 0) /
          filteredData.length;
        const avgRatio =
          filteredData.reduce((sum, item) => sum + item.avgRatio, 0) /
          filteredData.length;
        const avgRank1 =
          filteredData.reduce((sum, item) => sum + item.avgRank1, 0) /
          filteredData.length;
        const avgRank2 =
          filteredData.reduce((sum, item) => sum + item.avgRank2, 0) /
          filteredData.length;
        return {
          avgSpeed: Number(avgSpeed.toFixed(2)),
          avgFuel: Number(avgFuel.toFixed(2)),
          avgTonnage: Number(avgTonnage.toFixed(2)),
          avgRatio: Number(avgRatio.toFixed(2)),
          avgRank1: Number(avgRank1.toFixed(2)),
          avgRank2: Number(avgRank2.toFixed(2)),
        };
      });

      const unitGroups = filteredData.reduce((acc, item) => {
        if (!acc[item.unit]) acc[item.unit] = [];
        acc[item.unit].push(item);
        return acc;
      }, {} as Record<string, ITruckDataByGroup[]>);

      const displayData: TruckDisplayData[] = [];

      Object.entries(unitGroups).forEach(([unit, records]) => {
        const unitKey = `unit-${unit}`;

        // Calcular promedios de la unidad
        const totalTrips = records.reduce(
          (sum, record) => sum + record.totalTrips,
          0
        );
        const avgSpeed = Number(
          (
            records.reduce((sum, record) => sum + record.avgSpeed, 0) /
            records.length
          ).toFixed(2)
        );
        const avgFuel = Number(
          (
            records.reduce((sum, record) => sum + record.avgFuel, 0) /
            records.length
          ).toFixed(2)
        );
        const avgDistance = Number(
          (
            records.reduce((sum, record) => sum + record.avgDistance, 0) /
            records.length
          ).toFixed(2)
        );
        const avgDuration = Number(
          (
            records.reduce((sum, record) => sum + record.avgDuration, 0) /
            records.length
          ).toFixed(2)
        );
        const avgTonnage = Number(
          (
            records.reduce((sum, record) => sum + record.avgTonnage, 0) /
            records.length
          ).toFixed(2)
        );
        const avgRatio = (avgFuel * 60) / avgDuration;
        const avgRank1 = (avgFuel * 1000) / avgTonnage;
        const avgRank2 = (avgFuel * 1000000) / (avgTonnage * avgDistance);

        // Crear grupo de unidad
        const unitRow: TruckDisplayData = {
          id: unitKey,
          unit: unit,
          avgSpeed,
          avgFuel,
          avgDistance,
          avgDuration,
          avgTonnage,
          totalTrips,
          avgRatio: Number(avgRatio.toFixed(2)),
          avgRank1: Number(avgRank1.toFixed(2)),
          avgRank2: Number(avgRank2.toFixed(2)),
          material: "",
          level: 0,
          category: "",
          unitDescription: "",
          isGroupHeader: true,
          subRows: [],
          truckOperator: "",
        };

        // Agrupar por fecha dentro de cada unidad
        const dayGroups = records.reduce((acc, record) => {
          if (!acc[record.shiftDate]) acc[record.shiftDate] = [];
          acc[record.shiftDate].push(record);
          return acc;
        }, {} as Record<string, ITruckDataByGroup[]>);

        Object.entries(dayGroups).forEach(([shiftDate, dayRecords]) => {
          const dayKey = `${unitKey}-${shiftDate}`;

          if (dayRecords.length === 1) {
            // Solo un registro para este día
            const record = dayRecords[0];
            unitRow.subRows!.push({
              id: `${dayKey}-single`,
              unit: record.unit,
              avgSpeed: record.avgSpeed,
              avgFuel: record.avgFuel,
              avgDistance: record.avgDistance,
              avgDuration: record.avgDuration,
              avgTonnage: record.avgTonnage,
              totalTrips: record.totalTrips,
              avgRatio: record.avgRatio,
              avgRank1: record.avgRank1,
              avgRank2: record.avgRank2,
              shiftDate: record.shiftDate,
              material: record.material,
              shift: record.shift,
              route: record.route,
              level: 1,
              isGroupHeader: false,
              truckOperator: record.truckOperator,
            });
          } else {
            // Múltiples registros: crear grupo de día con subregistros
            const dayAvgSpeed = Number(
              (
                dayRecords.reduce((sum, r) => sum + r.avgSpeed, 0) /
                dayRecords.length
              ).toFixed(2)
            );
            const dayAvgFuel = Number(
              (
                dayRecords.reduce((sum, r) => sum + r.avgFuel, 0) /
                dayRecords.length
              ).toFixed(2)
            );
            const dayAvgDistance = Number(
              (
                dayRecords.reduce((sum, r) => sum + r.avgDistance, 0) /
                dayRecords.length
              ).toFixed(2)
            );
            const dayAvgDuration = Number(
              (
                dayRecords.reduce((sum, r) => sum + r.avgDuration, 0) /
                dayRecords.length
              ).toFixed(2)
            );
            const dayAvgTonnage = Number(
              (
                dayRecords.reduce((sum, r) => sum + r.avgTonnage, 0) /
                dayRecords.length
              ).toFixed(2)
            );
            const dayTotalTrips = dayRecords.reduce(
              (sum, r) => sum + r.totalTrips,
              0
            );
            const dayAvgRatio = (dayAvgFuel * 60) / dayAvgDuration;
            const dayAvgRank1 = (dayAvgFuel * 1000) / dayAvgTonnage;
            const dayAvgRank2 =
              (dayAvgFuel * 1000000) / (dayAvgTonnage * dayAvgDistance);

            const dayRow: TruckDisplayData = {
              id: dayKey,
              unit: unit,
              avgSpeed: dayAvgSpeed,
              avgFuel: dayAvgFuel,
              avgDistance: dayAvgDistance,
              avgDuration: dayAvgDuration,
              avgTonnage: dayAvgTonnage,
              totalTrips: dayTotalTrips,
              avgRatio: Number(dayAvgRatio.toFixed(2)),
              avgRank1: Number(dayAvgRank1.toFixed(2)),
              avgRank2: Number(dayAvgRank2.toFixed(2)),
              shiftDate: shiftDate,
              material: "",
              level: 1,
              isGroupHeader: true,
              truckOperator: "",
              subRows: dayRecords.map((record, index) => ({
                id: `${dayKey}-${index}`,
                unit: record.unit,
                avgSpeed: record.avgSpeed,
                avgFuel: record.avgFuel,
                avgDistance: record.avgDistance,
                avgDuration: record.avgDuration,
                avgTonnage: record.avgTonnage,
                totalTrips: record.totalTrips,
                avgRatio: record.avgRatio,
                avgRank1: record.avgRank1,
                avgRank2: record.avgRank2,
                shiftDate: record.shiftDate,
                material: record.material,
                shift: record.shift,
                route: record.route,
                level: 2,
                isGroupHeader: false,
                truckOperator: record.truckOperator,
              })),
            };

            unitRow.subRows!.push(dayRow);
          }
        });

        displayData.push(unitRow);
      });

      return displayData;
    },
    [
      routeFilter,
      shiftFilter,
      tramoFilter,
      unitFilter,
      filterValues,
      metricType,
    ]
  );

  // Definir columnas para TanStack Table
  const columns = useMemo<ColumnDef<TruckDisplayData>[]>(
    () => [
      {
        id: "unit",
        header: "Unidad",
        accessorKey: "unit",
        cell: ({ row, getValue }) => {
          const value = getValue() as string;
          const isGroup = row.original.isGroupHeader;
          const level = row.original.level;
          const truckOperator = row.original.truckOperator;

          return (
            <div
              className="flex items-center"
              style={{ paddingLeft: `${level * 20}px` }}
            >
              {row.getCanExpand() && (
                <button
                  onClick={row.getToggleExpandedHandler()}
                  className="mr-1 text-xs cursor-pointer"
                >
                  <Triangle
                    className={`size-2.5 text-blue-400 fill-blue-200 transition-transform ${
                      row.getIsExpanded() ? "rotate-180" : "rotate-90"
                    }`}
                  />
                </button>
              )}
              <div className="relative inline-block group">
                <span
                  className={`text-xs text-blue-900 ${
                    truckOperator
                      ? "border-b border-dashed border-gray-400 cursor-pointer"
                      : ""
                  } ${isGroup ? "font-semibold" : ""}`}
                >
                  {value}
                </span>
                {truckOperator && (
                  <div className="absolute z-10 w-max p-1 px-2 mt-1 text-xs text-white bg-zinc-800 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 bottom-full left-1 transform  whitespace-nowrap pointer-events-none">
                    {row.original.truckOperator}
                  </div>
                )}
              </div>
            </div>
          );
        },
        size: 80,
      },
      {
        header: "Fecha",
        accessorKey: "shiftDate",
        cell: ({ getValue }) => {
          const value = getValue() as string;
          return <span className="text-xs">{value || "-"}</span>;
        },
        size: 90,
      },
      {
        header: "N° Viajes",
        accessorKey: "totalTrips",
        cell: ({ getValue }) => {
          const value = getValue() as number;
          return <span className="text-xs">{value || 0}</span>;
        },
        size: 60,
      },
      {
        header: "Vel.Prom (km/h)",
        accessorKey: "avgSpeed",
        cell: ({ getValue }) => {
          const value = Number(getValue() || 0);
          const colorClass =
            value < statsData.avgSpeed ? "text-green-600" : "text-red-600";
          return (
            <span className={`text-xs font-semibold ${colorClass}`}>
              {value.toFixed(2)}
            </span>
          );
        },
        size: 110,
      },
      {
        header: "Comb. Prom (gal)",
        accessorKey: "avgFuel",
        cell: ({ getValue }) => {
          const value = Number(getValue() || 0);
          const colorClass =
            value < statsData.avgFuel ? "text-green-600" : "text-red-600";
          return (
            <span className={`text-xs font-semibold ${colorClass}`}>
              {value.toFixed(2)}
            </span>
          );
        },
        size: 120,
      },
      {
        header: "Dist. Prom (km)",
        accessorKey: "avgDistance",
        cell: ({ getValue }) => {
          const value = Number(getValue() || 0);
          return (
            <span className="text-xs font-semibold">
              {(value / 1000).toFixed(2)}
            </span>
          );
        },
        size: 100,
      },
      {
        header: "Tiempo (min)",
        accessorKey: "avgDuration",
        cell: ({ getValue }) => {
          const value = Number(getValue() || 0);
          return (
            <span className="text-xs font-semibold">{value.toFixed(2)}</span>
          );
        },
        size: 110,
      },
      {
        header: "Tonelaje (T)",
        accessorKey: "avgTonnage",
        cell: ({ getValue }) => {
          const value = Number(getValue() || 0);
          return (
            <span className="text-xs font-semibold">{value.toFixed(2)}</span>
          );
        },
        size: 90,
      },
      {
        header: "gal/h",
        accessorKey: "avgRatio",
        cell: ({ getValue }) => {
          const value = Number(getValue() || 0);
          const colorClass =
            value < statsData.avgRatio ? "text-green-600" : "text-red-600";
          return (
            <span className={`text-xs ${colorClass} font-semibold`}>
              {value.toFixed(2)}
            </span>
          );
        },
        size: 90,
      },
      {
        header: "gal/kTon",
        accessorKey: "avgRank1",
        cell: ({ getValue }) => {
          const value = getValue() as number;
          const colorClass =
            value < statsData.avgRank1 ? "text-green-600" : "text-red-600";
          return (
            <span className={`text-xs font-semibold ${colorClass}`}>
              {divide(value)?.toFixed(3) || "0"}
            </span>
          );
        },
        size: 80,
      },
      {
        header: "gal/kTon*km",
        accessorKey: "avgRank2",
        cell: ({ getValue }) => {
          const value = getValue() as number;
          const colorClass =
            value < statsData.avgRank2 ? "text-green-600" : "text-red-600";
          return (
            <span className={`text-xs font-semibold ${colorClass}`}>
              {divide(value)?.toFixed(3) || "0"}
            </span>
          );
        },
        size: 80,
      },
      {
        header: () => (
          <div className="text-center">
            Modelo <br /> (gal/kTon*km)
          </div>
        ),
        accessorKey: "unit",
        cell: ({ getValue }) => {
          const cellValue = getValue() as string;
          const value = modelData.find(
            (model) => model.direction === tramoFilter
          );
          const unitModel = value?.units.find(
            (unit) => unit.unit === cellValue
          );

          if (!unitModel)
            return (
              <span className={`text-xs font-semibold text-black`}>---</span>
            );
          return (
            <span className={`text-xs font-semibold text-black`}>
              {divide(unitModel.avgRank2).toFixed(3) || "0"}
            </span>
          );
        },
        size: 80,
      },
      {
        header: "Desvió",
        accessorKey: "unit",
        cell: ({ getValue, row }) => {
          const cellValue = getValue() as string;
          const rowData = row.original;
          const value = modelData.find(
            (model) => model.direction === tramoFilter
          );
          const unitModel = value?.units.find(
            (unit) => unit.unit === cellValue
          );
          if (!unitModel)
            return (
              <span className={`text-xs font-semibold text-black`}>---</span>
            );
          const deviation =
            Number(rowData.avgRank2.toFixed(3)) -
            Number(unitModel.avgRank2.toFixed(3));
          const colorClass = deviation < 0 ? "text-green-600" : "text-red-600";
          return (
            <span className={`text-xs font-semibold ${colorClass}`}>
              {deviation?.toFixed(2) || "0"}
            </span>
          );
        },
        size: 80,
      },
    ],
    [statsData, tramoFilter]
  );

  // Configurar tabla TanStack
  const table = useReactTable({
    data: hierarchicalData,
    columns,
    state: {
      sorting,
      expanded,
      pagination,
    },
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    onPaginationChange: setPagination,
    getSubRows: (row) => row.subRows,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  // Función para aplanar datos jerárquicos para Excel
  const flattenDataForExcel = useMemo(() => {
    const flattened: Record<string, string | number>[] = [];
    
    const flattenRow = (row: TruckDisplayData) => {
      const flatRow = {
        "Tipo": row.isGroupHeader ? (row.level === 0 ? "Unidad" : "Fecha") : "Detalle",
        "Unidad": row.unit,
        "Fecha": row.shiftDate || "-",
        "Material": row.material || "-",
        "Turno": row.shift || "-",
        "Ruta": row.route || "-",
        "Operador": row.truckOperator || "-",
        "N° Viajes": row.totalTrips || 0,
        "Vel.Prom (km/h)": Number(row.avgSpeed || 0).toFixed(2),
        "Comb.Prom (gal)": Number(row.avgFuel || 0).toFixed(2),
        "Dist.Prom (km)": Number((row.avgDistance || 0) / 1000).toFixed(2),
        "Tiempo (min)": Number(row.avgDuration || 0).toFixed(2),
        "Tonelaje (T)": Number(row.avgTonnage || 0).toFixed(2),
        "gal/h": Number(row.avgRatio || 0).toFixed(2),
        "gal/kTon": Number(divide(row.avgRank1) || 0).toFixed(3),
        "gal/kTon*km": Number(divide(row.avgRank2) || 0).toFixed(3),
      };
      
      flattened.push(flatRow);
      
      // Si tiene subRows, procesarlas recursivamente
      if (row.subRows && row.subRows.length > 0) {
        row.subRows.forEach(subRow => {
          flattenRow(subRow);
        });
      }
    };
    
    hierarchicalData.forEach(row => {
      flattenRow(row);
    });
    
    return flattened;
  }, [hierarchicalData]);

  // Efectos
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (allData.length > 0) {
      setHierarchicalData(processAPIDataByUnitDay(allData));
    } else {
      setHierarchicalData([]);
    }
  }, [allData, processAPIDataByUnitDay]);

  // Renderizado
  if (loading) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="text-gray-500">Cargando datos...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="text-red-500">Error al cargar los datos</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-white rounded-lg shadow">
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs border-collapse">
          <thead className="bg-white sticky top-0 z-10">
            {table.getHeaderGroups().map((headerGroup, i) => (
              <tr key={`${headerGroup.id}-${i}`}>
                {headerGroup.headers.map((header, j) => (
                  <th
                    key={`${header.id}-${j}`}
                    className="px-2 py-2 text-left font-medium text-zinc-500 border-b cursor-pointer hover:bg-zinc-100 text-xs border-zinc-300 select-none leading-none"
                    onClick={header.column.getToggleSortingHandler()}
                    style={{ width: header.getSize() }}
                  >
                    <div className="flex items-center justify-between">
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                      {{
                        asc: " ↑",
                        desc: " ↓",
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row, i) => (
              <tr
                key={`${row.id}-${i}`}
                className={`hover:bg-gray-50 border-b border-zinc-200 ${
                  row.original.isGroupHeader ? "bg-blue-50/50" : ""
                }`}
                style={{ height: "28px" }}
              >
                {row.getVisibleCells().map((cell, j) => (
                  <td
                    key={`${cell.id}-${j}`}
                    className="px-2 py-1 border-zinc-200"
                    style={{ width: cell.column.getSize() }}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-4 py-1.5 bg-white border-t border-zinc-300">
        <div className="flex items-center space-x-2">
          <span className="text-[11px] text-zinc-400">
            Mostrando{" "}
            {table.getState().pagination.pageIndex *
              table.getState().pagination.pageSize +
              1}{" "}
            a{" "}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) *
                table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length
            )}{" "}
            de {table.getFilteredRowModel().rows.length} resultados
          </span>
          <ExcelExportButton
            data={flattenDataForExcel}
            filename="reporte_camiones_detallado"
            sheetName="Datos Camiones Detalle"
            size="sm"
            className="h-6 text-xs"
          >
            Exportar Excel
          </ExcelExportButton>
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={table.getState().pagination.pageSize}
            onChange={(e) => {
              table.setPageSize(Number(e.target.value));
            }}
            className="px-2 py-1 text-[11px] border border-gray-300 rounded"
          >
            {[5, 10, 20, 30, 50].map((pageSize) => (
              <option key={pageSize} value={pageSize}>
                {pageSize} por página
              </option>
            ))}
          </select>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              className="px-2 py-1 text-[11px] bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {"<<"}
            </button>
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="px-2 py-1 text-[11px] bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {"<"}
            </button>

            <span className="px-2 py-1 text-[11px]">
              Página {table.getState().pagination.pageIndex + 1} de{" "}
              {table.getPageCount()}
            </span>

            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="px-2 py-1 text-[11px] bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {">"}
            </button>
            <button
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              className="px-2 py-1 text-[11px] bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {">>"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TruckTable;
