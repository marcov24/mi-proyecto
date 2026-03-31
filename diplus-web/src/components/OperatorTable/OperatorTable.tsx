import { useEffect, useState, useCallback, useMemo } from 'react';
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
} from '@tanstack/react-table';
import { modelData } from "../../store/ModelData"
// Types
import type { ITruckDataByGroup } from '../../types/truck';
import type { ICicleData } from '../../types/cicle';
import { divide } from '../../lib/utils';

interface OperatorDisplayData {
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
  truckOperator?: string;
  vehicleCount?: string;
  subRows?: OperatorDisplayData[];
  isGroupHeader?: boolean;
}

interface TruckTableProps {
  data: ICicleData[];
  loading: boolean;
  error: boolean;
  routeFilter: string,
  shiftFilter: string,
  tramoFilter: string,
  unitFilter: string[],
  filterValues: {
    min: number;
    max: number;
  };
  metricType: "ratio" | "avgSpeed" | "avgFuel" | "rank1" | "rank2";
  dateFilter: {
    startDate: string,
    endDate: string
  }
}

const OperatorTable = ({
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
  const [hierarchicalData, setHierarchicalData] = useState<OperatorDisplayData[]>([]);
  const [allData, setAllData] = useState<ITruckDataByGroup[]>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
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
      const formattedData = data.map(item => {
        const durationHours = item.durationMin/60;
        const distanceKm = item.distanceM/1000;
        return {
          avgSpeed: item.avgSpeed,
          avgFuel: Number(item.fuel.toFixed(2)),
          avgDistance: item.distanceM,
          avgDuration: item.durationInMin - item.parkingMin,
          avgTonnage: item.tonnage,
          avgRatio: item.fuel/durationHours,
          avgRank1: (item.fuel*1000)/item.tonnage,
          avgRank2: (item.fuel*1000)/(item.tonnage*distanceKm),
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

  const processAPIDataByUnitDay = useCallback((apiData: ITruckDataByGroup[]): OperatorDisplayData[] => {
    let filteredData = apiData;
    
    // Aplicar filtros
    if (routeFilter !== 'all') {
      filteredData = filteredData.filter(item => item.direction === tramoFilter);
    }
    if (shiftFilter && shiftFilter !== 'all') {
      filteredData = filteredData.filter(item => item.shift === shiftFilter);
    }
    if (unitFilter && !unitFilter.includes('all')) {
      filteredData = filteredData.filter(item => unitFilter.includes(item.unit));
    }

    // Filtrar por rango de valores
    filteredData = filteredData.filter(item => {
      let value: number | undefined;
      switch (metricType) {
        case 'avgSpeed':
          value = item.avgSpeed;
          break;
        case 'avgFuel':
          value = item.avgFuel;
          break;
        case 'ratio':
          value = item.avgRatio;
          break;
        case 'rank1':
          value = item.avgRank1;
          break;
        case 'rank2':
          value = item.avgRank2;
          break;
        default:
          value = undefined;
      }
      if (typeof value !== 'number') return false;
      return value >= filterValues.min && value <= filterValues.max;
    });

    setStatsData(() => {
      const avgSpeed = filteredData.reduce((sum, item) => sum + item.avgSpeed, 0) / filteredData.length;
      const avgFuel = filteredData.reduce((sum, item) => sum + item.avgFuel, 0) / filteredData.length;
      const avgTonnage = filteredData.reduce((sum, item) => sum + item.avgTonnage, 0) / filteredData.length;
      const avgRatio = filteredData.reduce((sum, item) => sum + item.avgRatio, 0) / filteredData.length;
      const avgRank1 = filteredData.reduce((sum, item) => sum + item.avgRank1, 0) / filteredData.length;
      const avgRank2 = filteredData.reduce((sum, item) => sum + item.avgRank2, 0) / filteredData.length;
      return {
        avgSpeed: Number(avgSpeed.toFixed(2)),
        avgFuel: Number(avgFuel.toFixed(2)),
        avgTonnage: Number(avgTonnage.toFixed(2)),
        avgRatio: Number(avgRatio.toFixed(2)),
        avgRank1: Number(avgRank1.toFixed(2)),
        avgRank2: Number(avgRank2.toFixed(2)),
      };
    });

    // Agrupar por operador
    const operatorGroups = filteredData.reduce((acc, item) => {
      if (!acc[item.truckOperator]) acc[item.truckOperator] = [];
      acc[item.truckOperator].push(item);
      return acc;
    }, {} as Record<string, ITruckDataByGroup[]>);

    const displayData: OperatorDisplayData[] = [];
    
    Object.entries(operatorGroups).forEach(([operator, records]) => {
      const operatorKey = `operator-${operator}`;

      const totalTrips = records.reduce((sum, record) => sum + record.totalTrips, 0);
      const avgSpeed = Number((records.reduce((sum, record) => sum + record.avgSpeed, 0) / records.length).toFixed(2));
      const avgFuel = Number((records.reduce((sum, record) => sum + record.avgFuel, 0) / records.length).toFixed(2));
      const avgDistance = Number((records.reduce((sum, record) => sum + record.avgDistance, 0) / records.length).toFixed(2));
      const avgDuration = Number((records.reduce((sum, record) => sum + record.avgDuration, 0) / records.length).toFixed(2));
      const avgTonnage = Number((records.reduce((sum, record) => sum + record.avgTonnage, 0) / records.length).toFixed(2));
      const avgRatio = avgFuel * 60 / avgDuration;
      const avgRank1 = avgFuel * 1000 / avgTonnage;
      const avgRank2 = avgFuel * 1000000 / (avgTonnage * avgDistance);

      // Crear grupo de operador
      const operatorRow: OperatorDisplayData = {
        id: operatorKey,
        truckOperator: operator,
        unit: "",
        vehicleCount: records.map(r => r.unit).filter((v, i, a) => a.indexOf(v) === i).length.toString(),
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
        isGroupHeader: true,
        subRows: []
      };

      // Agrupar por fecha dentro de cada operador
      const dayGroups = records.reduce((acc, record) => {
        if (!acc[record.shiftDate]) acc[record.shiftDate] = [];
        acc[record.shiftDate].push(record);
        return acc;
      }, {} as Record<string, ITruckDataByGroup[]>);

      Object.entries(dayGroups).forEach(([shiftDate, dayRecords]) => {
        const dayKey = `${operatorKey}-${shiftDate}`;
        
        if (dayRecords.length === 1) {
          // Solo un registro para este día
          const record = dayRecords[0];
          const dayRow: OperatorDisplayData = {
            id: dayKey,
            truckOperator: operator,
            unit: record.unit,
            vehicleCount: record.unit,
            avgSpeed: record.avgSpeed,
            avgFuel: record.avgFuel,
            avgDistance: record.avgDistance,
            avgDuration: record.avgDuration,
            avgTonnage: record.avgTonnage,
            material: record.material,
            totalTrips: record.totalTrips,
            avgRatio: record.avgRatio,
            avgRank1: record.avgRank1,
            avgRank2: record.avgRank2,
            isGroupHeader: true,
            level: 1,
            category: record.category,
            shiftDate: record.shiftDate,
            subRows: []
          };

          operatorRow.subRows!.push(dayRow);
        } else {
          // Múltiples registros, crear grupo de fecha
          const totalTripsD = dayRecords.reduce((sum, record) => sum + record.totalTrips, 0);
          const avgSpeedD = Number((dayRecords.reduce((sum, record) => sum + record.avgSpeed, 0) / dayRecords.length).toFixed(2));
          const avgFuelD = Number((dayRecords.reduce((sum, record) => sum + record.avgFuel, 0) / dayRecords.length).toFixed(2));
          const avgDistanceD = Number((dayRecords.reduce((sum, record) => sum + record.avgDistance, 0) / dayRecords.length).toFixed(2));
          const avgDurationD = Number((dayRecords.reduce((sum, record) => sum + record.avgDuration, 0) / dayRecords.length).toFixed(2));
          const avgTonnageD = Number((dayRecords.reduce((sum, record) => sum + record.avgTonnage, 0) / dayRecords.length).toFixed(2));
          const avgRatioD = avgFuelD * 60 / avgDurationD;
          const avgRank1D = avgFuelD * 1000 / avgTonnageD;
          const avgRank2D = avgFuelD * 1000000 / (avgTonnageD * avgDistanceD);

          const dayRow: OperatorDisplayData = {
            id: dayKey,
            truckOperator: operator,
            unit: dayRecords[0].unit,
            vehicleCount: dayRecords[0].unit,
            avgSpeed: avgSpeedD,
            avgFuel: avgFuelD,
            avgDistance: avgDistanceD,
            avgDuration: avgDurationD,
            avgTonnage: avgTonnageD,
            material: "",
            totalTrips: totalTripsD,
            avgRatio: Number(avgRatioD.toFixed(2)),
            avgRank1: Number(avgRank1D.toFixed(2)),
            avgRank2: Number(avgRank2D.toFixed(2)),
            isGroupHeader: true,
            level: 1,
            category: dayRecords[0].category,
            shiftDate: shiftDate,
            subRows: dayRecords.map((record, index) => ({
              id: `detail-${dayKey}-${index}`,
              truckOperator: operator,
              unit: record.unit,
              vehicleCount: record.unit,
              avgSpeed: record.avgSpeed,
              avgFuel: record.avgFuel,
              avgDistance: record.avgDistance,
              avgDuration: record.avgDuration,
              avgTonnage: record.avgTonnage,
              totalTrips: record.totalTrips,
              avgRatio: record.avgFuel / (record.avgDuration / 60),
              avgRank1: record.totalFuel * 1000 / record.totalTonnage,
              avgRank2: record.avgFuel * 1000000 / (record.avgTonnage * record.avgDistance),
              material: record.material,
              shiftDate: record.shiftDate,
              shift: record.shift,
              route: record.route,
              isGroupHeader: false,
              level: 2,
              category: record.category,
            }))
          };

          operatorRow.subRows!.push(dayRow);
        }
      });

      displayData.push(operatorRow);
    });

    return displayData;
  }, [routeFilter, shiftFilter, tramoFilter, unitFilter, filterValues, metricType]);

  // Definir columnas para TanStack Table
  const columns = useMemo<ColumnDef<OperatorDisplayData>[]>(() => [
    {
      id: 'operator',
      header: 'Operador',
      accessorKey: 'truckOperator',
      cell: ({ row, getValue }) => {
        const value = getValue() as string;
        const isGroup = row.original.isGroupHeader;
        const level = row.original.level;
        
        return (
          <div className="flex items-center" style={{ paddingLeft: `${level * 20}px` }}>
            {row.getCanExpand() && (
              <button
                onClick={row.getToggleExpandedHandler()}
                className="mr-2 text-blue-600 hover:text-blue-800 text-xs"
              >
                {row.getIsExpanded() ? '▼' : '▶'}
              </button>
            )}
            <span className={isGroup ? 'font-semibold text-xs' : 'text-xs'}>
              {level === 0 ? `👤 ${value}` : level === 1 ? `📅 ${row.original.shiftDate}` : `└─ ${value}`}
            </span>
          </div>
        );
      },
      size: 250,
    },
    { 
      header: "Fecha",
      accessorKey: 'shiftDate',
      cell: ({ getValue, row }) => {
        const value = getValue() as string;
        const isGroup = row.original.isGroupHeader;
        return <span className="text-xs">{isGroup && row.original.level === 0 ? '' : value || ''}</span>;
      },
      size: 100,
    },
    {
      field: "vehicleCount",
      header: "Camiones",
      accessorKey: 'vehicleCount',
      cell: ({ getValue, row }) => {
        const value = getValue() as string;
        const isGroup = row.original.isGroupHeader;
        return <span className={isGroup ? 'font-bold text-xs' : 'text-xs'}>{value}</span>;
      },
      size: 80,
    },
    { 
      header: "N° Viajes",
      accessorKey: 'totalTrips',
      cell: ({ getValue, row }) => {
        const value = Number(getValue() || 0);
        const isGroup = row.original.isGroupHeader;
        return <span className={isGroup ? 'font-bold text-xs' : 'text-xs'}>{value}</span>;
      },
      size: 80,
    },
    { 
      header: "Vel.Prom (km/h)",
      accessorKey: 'avgSpeed',
      cell: ({ getValue, row }) => {
        const value = Number(getValue() || 0);
        const isGroup = row.original.isGroupHeader;
        const colorClass = value > statsData.avgSpeed ? 'text-red-600' : 'text-green-600';
        return <span className={`text-xs ${isGroup ? 'font-bold' : ''} ${colorClass}`}>{value.toFixed(2)}</span>;
      },
      size: 120,
    },
    { 
      header: "Comb.Prom (gal)",
      accessorKey: 'avgFuel',
      cell: ({ getValue, row }) => {
        const value = Number(getValue() || 0);
        const isGroup = row.original.isGroupHeader;
        const colorClass = value > statsData.avgFuel ? 'text-red-600' : 'text-green-600';
        return <span className={`text-xs ${isGroup ? 'font-bold' : ''} ${colorClass}`}>{value.toFixed(2)}</span>;
      },
      size: 120,
    },
    { 
      header: "Distancia (km)",
      accessorKey: 'avgDistance',
      cell: ({ getValue, row }) => {
        const value = Number(getValue() || 0);
        const isGroup = row.original.isGroupHeader;
        return <span className={`text-xs ${isGroup ? 'font-bold' : ''}`}>{(value / 1000).toFixed(2)}</span>;
      },
      size: 100,
    },
    { 
      header: "Tiempo (min)",
      accessorKey: 'avgDuration',
      cell: ({ getValue, row }) => {
        const value = Number(getValue() || 0);
        const isGroup = row.original.isGroupHeader;
        return <span className={`text-xs ${isGroup ? 'font-bold' : ''}`}>{value.toFixed(2)}</span>;
      },
      size: 100,
    },
    { 
      header: "Tonelaje (Ton)",
      accessorKey: 'avgTonnage',
      cell: ({ getValue, row }) => {
        const value = Number(getValue() || 0);
        const isGroup = row.original.isGroupHeader;
        return <span className={`text-xs ${isGroup ? 'font-bold' : ''}`}>{value.toFixed(2)}</span>;
      },
      size: 100,
    },
    { 
      header: "gal/h",
      accessorKey: 'avgRatio',
      cell: ({ getValue, row }) => {
        const value = Number(getValue() || 0);
        const isGroup = row.original.isGroupHeader;
        const colorClass = value > statsData.avgRatio ? 'text-red-600' : 'text-green-600';
        return <span className={`text-xs ${isGroup ? 'font-bold' : ''} ${colorClass}`}>{value.toFixed(2)}</span>;
      },
      size: 90,
    },
    { 
      header: "gal/kTon",
      accessorKey: 'avgRank1',
      cell: ({ getValue }) => {
        const value = getValue() as number;
        const colorClass = value < statsData.avgRank1 ? 'text-green-600':'text-red-600';
        return <span className={`text-xs font-semibold ${colorClass}`}>{divide(value)?.toFixed(3) || '0'}</span>;
      },
      size: 90,
    },
    { 
      header: "gal/kTon*km",
      accessorKey: 'avgRank2',
      cell: ({ getValue }) => {
        const value = getValue() as number;
        const colorClass = value < statsData.avgRank2 ? 'text-green-600' : 'text-red-600';
        return <span className={`text-xs font-semibold ${colorClass}`}>{divide(value)?.toFixed(3) || '0'}</span>;
      },
      size: 100,
    },
    { 
      header: () =>(
        <div className='text-center'>
          Modelo <br/> (gal/kTon*km)
        </div>
      ),
      accessorKey: 'unit',
      cell: ({ getValue }) => {
        const cellValue = getValue() as string;
        const value = modelData.find(model => model.direction === tramoFilter);
        const unitModel = value?.units.find(unit => unit.unit === cellValue);
        if (!unitModel) return <span className="text-xs font-semibold text-black">---</span>;
        return <span className="text-xs font-semibold text-black">{divide(unitModel.avgRank2).toFixed(3) || '0'}</span>;
      },
      size: 120,
    },
    { 
      header: "Desvío",
      accessorKey: 'unit',
      cell: ({ getValue, row }) => {
        const cellValue = getValue() as string;
        const rowData = row.original;
        const value = modelData.find(model => model.direction === tramoFilter);
        const unitModel = value?.units.find(unit => unit.unit === cellValue);
        if (!unitModel) return <span className="text-xs font-semibold text-black">---</span>;
        const deviation = Number(rowData.avgRank2.toFixed(3)) - Number(unitModel.avgRank2.toFixed(3));
        const colorClass = deviation < 0 ? 'text-green-600' : 'text-red-600';
        return <span className={`text-xs font-semibold ${colorClass}`}>{deviation?.toFixed(2) || '0'}</span>;
      },
      size: 80,
    },
    { 
      header: () => (
        <div className='text-center'>
          CO2<br />(kg/trama-actividad)
        </div>
      ),
      accessorKey: 'unit',
      cell: ({ getValue, row }) => {
        const cellValue = getValue() as string;
        const rowData = row.original;
        const value = modelData.find(model => model.direction === tramoFilter);
        const unitModel = value?.units.find(unit => unit.unit === cellValue);
        if (!unitModel) return <span className="text-xs font-semibold text-black">---</span>;
        const deviation = Number(rowData.avgRank2.toFixed(3)) - Number(unitModel.avgRank2.toFixed(3));
        const colorClass = deviation > 0 ? 'text-red-600' : 'text-green-600';
        const co2Value = ((deviation * 200) / 1000);
        return <span className={`text-xs font-semibold ${colorClass}`}>{co2Value?.toFixed(2) || '0'}</span>;
      },
      size: 120,
    },
  ], [statsData, tramoFilter]);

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
    getSubRows: row => row.subRows,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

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
      <div className='flex justify-center items-center h-32'>
        <div className='text-gray-500'>Cargando datos...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='flex justify-center items-center h-32'>
        <div className='text-red-500'>Error al cargar los datos</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[325px] bg-white">
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs border-collapse">
          <thead className="bg-white sticky top-0 border-t-1 border-b-1 border-black">
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th
                    key={header.id}
                    className="px-2 py-3 text-left font-medium text-gray-700 border-b cursor-pointer hover:bg-gray-200 text-xs"
                    onClick={header.column.getToggleSortingHandler()}
                    style={{ width: header.getSize() }}
                  >
                    <div className="flex items-center">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {{
                        asc: ' ↑',
                        desc: ' ↓',
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map(row => (
              <tr
                key={row.id}
                className={`hover:bg-gray-50 border-b ${
                  row.original.isGroupHeader ? 'bg-blue-50' : ''
                }`}
                style={{ height: '28px' }}
              >
                {row.getVisibleCells().map(cell => (
                  <td 
                    key={cell.id} 
                    className="px-2 py-1"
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
      
      <div className="flex items-center justify-between px-4 py-3 bg-white border-t">
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-700">
            Mostrando {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} a{' '}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length
            )}{' '}
            de {table.getFilteredRowModel().rows.length} resultados
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          <select
            value={table.getState().pagination.pageSize}
            onChange={e => {
              table.setPageSize(Number(e.target.value));
            }}
            className="px-2 py-1 text-sm border border-gray-300 rounded"
          >
            {[10, 15, 25, 50].map(pageSize => (
              <option key={pageSize} value={pageSize}>
                {pageSize} por página
              </option>
            ))}
          </select>
          
          <div className="flex items-center space-x-1">
            <button
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              className="px-2 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {'<<'}
            </button>
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="px-2 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {'<'}
            </button>
            
            <span className="px-2 py-1 text-sm">
              Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}
            </span>
            
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="px-2 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {'>'}
            </button>
            <button
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              className="px-2 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {'>>'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OperatorTable;
