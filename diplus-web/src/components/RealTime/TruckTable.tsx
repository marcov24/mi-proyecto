/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState } from "react";
import type { ITracingData } from "../../types/truck";
import { DataTableColumnHeader } from "../Table/DataTableColumnHeader";
import { DataTable } from "../Table/DataTable";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "../ui/button";
import ExcelExportButton from "../ui/ExcelExportButton";

interface UnitStats {
  id: string,
  unit: string,
  avgSpeed: number,
  avgFuel: number,
  avgDistance: number,
  avgDuration: number,
  avgTotalTime: number,
  avgParking: number,
  avgRatio: number,
  count: number,
  maxSpeed: number,
  detailGroups?: DetailGroup[],
  isExpanded?: boolean,
  type: 'parent' | 'child'
}

interface DetailGroup {
  id: string,
  parentId: string,
  timeIn: string,
  timeOut: string,
  speed: number,
  fuel: number,
  distance: number,
  duration: number,
  totalTime: number,
  parking: number,
  ratio: number,
  maxSpeed: number,
  direction: string,
  type: 'child'
}

type TableRow = UnitStats | (DetailGroup & { unit?: string, type: 'child' });

interface ExportRow {
  'Tipo': 'Resumen' | 'Detalle';
  'Camión': string;
  'Registros'?: number;
  'Fecha Entrada'?: string;
  'Hora Entrada'?: string;
  'Hora Salida'?: string;
  'Vel. Prom. (km/h)': number;
  'Vel. Max. (km/h)': number;
  'Consumo Prom. (gal)'?: number;
  'Consumo (gal)'?: number;
  'Dist. Prom. (km)'?: string;
  'Distancia (km)'?: number;
  'Duración Prom. (min)'?: string;
  'Duración (min)'?: number;
  'Consumo Total (min)'?: string;
  'Tiempo Total (min)'?: number;
  'Estacionado (min)': string | number;
  'gal/h': number;
  'Ruta'?: string;
  'Dirección'?: string;
}

interface TruckTableProps {
  routeFilter: string;
  tracingData: ITracingData[];
  isLoading?: boolean;
  showDetails?: boolean;
  showExportButton?: boolean;
  showAllData?: boolean; // Nueva opción: true = todos los datos, false = últimas 12 horas
}

const TruckTableRealTime = ({ routeFilter, tracingData, isLoading = false, showDetails = false, showExportButton = false, showAllData = false }: TruckTableProps) => {
  const [rowData, setRowData] = useState<UnitStats[]>([]);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);
  const toggleRowExpansion = (rowId: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(rowId)) {
      newExpanded.delete(rowId);
    } else {
      newExpanded.add(rowId);
    }
    setExpandedRows(newExpanded);
  };

  const getDisplayData = (): TableRow[] => {
    const result: TableRow[] = [];
    
    rowData.forEach(unit => {
      result.push(unit);
      
      if (showDetails && expandedRows.has(unit.id) && unit.detailGroups) {
        unit.detailGroups.forEach(detail => {
          const timeIn = new Date(detail.timeIn);
          const timeOut = new Date(detail.timeOut);
          result.push({
            ...detail,
            unit: `  ↳ ${timeIn.toLocaleDateString('es-ES')} ${timeIn.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} - ${timeOut.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`,
            type: 'child' as const
          });
        });
      }
    });
    
    return result;
  };

  const getExportData = () => {
    const exportData: ExportRow[] = [];
    
    rowData.forEach(unit => {
      // Agregar datos del camión (resumen)
      exportData.push({
        'Tipo': 'Resumen',
        'Camión': unit.unit,
        'Registros': unit.count,
        'Vel. Prom. (km/h)': unit.avgSpeed,
        'Vel. Max. (km/h)': unit.maxSpeed,
        'Consumo Prom. (gal)': unit.avgFuel,
        'Dist. Prom. (km)': (unit.avgDistance / 1000).toFixed(3),
        'Duración Prom. (min)': unit.avgDuration.toFixed(2),
        'Consumo Total (min)': unit.avgTotalTime.toFixed(2),
        'Estacionado (min)': unit.avgParking.toFixed(2),
        'gal/h': unit.avgRatio,
        'Ruta': routeFilter || 'Todas'
      });
      
      // Si showDetails está habilitado, agregar los registros individuales
      if (showDetails && unit.detailGroups) {
        unit.detailGroups.forEach(detail => {
          const timeIn = new Date(detail.timeIn);
          const timeOut = new Date(detail.timeOut);
          exportData.push({
            'Tipo': 'Detalle',
            'Camión': unit.unit,
            'Fecha Entrada': timeIn.toLocaleDateString('es-ES'),
            'Hora Entrada': timeIn.toLocaleTimeString('es-ES'),
            'Hora Salida': timeOut.toLocaleTimeString('es-ES'),
            'Vel. Prom. (km/h)': detail.speed,
            'Vel. Max. (km/h)': detail.maxSpeed,
            'Consumo (gal)': detail.fuel,
            'Distancia (km)': detail.distance,
            'Duración (min)': detail.duration,
            'Tiempo Total (min)': detail.totalTime,
            'Estacionado (min)': detail.parking,
            'gal/h': detail.ratio,
            'Dirección': detail.direction
          });
        });
      }
    });
    
    return exportData;
  };

  const statsData = [
    { direction: "PB4 - PB5",
      avgSpeed: 38.91,
      avgFuel: 0.58,
      avgRatio: 21.82,
      avgRank2: 2.86
    },
    { direction: "PB5 - PB6",
      avgSpeed: 39.22,
      avgFuel: 1.47,
      avgRatio: 53.46,
      avgRank2: 6.91
    },
    { direction: "PB6 - PB7",
      avgSpeed: 36.98,
      avgFuel: 0.52,
      avgRatio: 21.8,
      avgRank2: 3.05
    },
  ]


  const processTracingData = (apiData: ITracingData[], applyTimeFilter: boolean = true): UnitStats[] => {
    const filteredData = routeFilter ? apiData.filter(item => item.direction === routeFilter) : apiData;
    
    let dataFiltered = filteredData;
    
    if (applyTimeFilter) {
      const now = new Date();
      const twelveHoursAgo = new Date(now.getTime() - (12 * 60 * 60 * 1000));
      
      dataFiltered = filteredData.filter(item => {
        const timeIn = new Date(item.timeIn_dt);
        return timeIn >= twelveHoursAgo && timeIn <= now;
      });
    }

    const groupedByUnit = dataFiltered.reduce((acc, item) => {
      if (!acc[item.unit]) {
        acc[item.unit] = [];
      }
      acc[item.unit].push(item);
      return acc;
    }, {} as Record<string, ITracingData[]>);

    const unitStats: UnitStats[] = Object.entries(groupedByUnit).map(([unit, unitData]) => {
      const totalRecords = unitData.length;
      const avgSpeed = unitData.reduce((sum, item) => sum + parseFloat(item.avgSpeed), 0) / totalRecords;
      const avgFuel = unitData.reduce((sum, item) => sum + item.fuel, 0) / totalRecords;
      const avgDistance = unitData.reduce((sum, item) => sum + parseFloat(item.distance_m), 0) / totalRecords;
      const avgDuration = unitData.reduce((sum, item) => sum + (parseFloat(item.durationIn_min) - parseFloat(item.parking_min)), 0) / totalRecords;
      const avgTotalTime = unitData.reduce((sum, item) => sum + item.totalTime, 0) / totalRecords;
      const avgParking = unitData.reduce((sum, item) => sum + item.parking, 0) / totalRecords;
      const maxSpeed = Math.max(...unitData.map(item => parseFloat(item.maxSpeed.t)));
      const totalDuration = unitData.reduce((sum, item) => sum + Number(item.durationIn_min), 0) - unitData.reduce((sum, item) => sum + Number(item.parking_min), 0);
      const avgRatio = unitData.reduce((sum, item) => sum + item.fuel, 0) / (totalDuration/60);

      let detailGroups: DetailGroup[] | undefined;
      if (showDetails) {
        detailGroups = unitData.map((item, index) => {
          const duration = Number(item.durationIn_min) - Number(item.parking_min);
          const ratio = duration > 0 ? item.fuel / (duration/60) : 0;
          return {
            id: `${unit}-${index}`,
            parentId: unit,
            timeIn: item.timeIn_dt,
            timeOut: item.timeOut_dt,
            speed: Number(parseFloat(item.avgSpeed).toFixed(2)),
            fuel: Number(item.fuel.toFixed(2)),
            distance: Number((parseFloat(item.distance_m) / 1000).toFixed(3)),
            duration: Number(duration.toFixed(2)),
            totalTime: Number(item.totalTime.toFixed(2)),
            parking: Number(item.parking.toFixed(2)),
            ratio: Number(ratio.toFixed(2)),
            maxSpeed: Number(parseFloat(item.maxSpeed.t).toFixed(2)),
            direction: item.direction,
            type: 'child' as const
          };
        }).sort((a, b) => new Date(a.timeIn).getTime() - new Date(b.timeIn).getTime());
      }

      return {
        id: unit,
        unit,
        avgSpeed: Number(avgSpeed.toFixed(2)),
        avgFuel: Number(avgFuel.toFixed(2)),
        avgDistance: Number(avgDistance.toFixed(2)),
        avgDuration: Number(avgDuration.toFixed(2)),
        avgTotalTime: Number(avgTotalTime.toFixed(2)),
        avgParking: Number(avgParking.toFixed(2)),
        maxSpeed: Number(maxSpeed.toFixed(2)),
        avgRatio: Number(avgRatio.toFixed(2)),
        count: totalRecords,
        detailGroups,
        type: 'parent' as const
      };
    });

    unitStats.sort((a, b) => a.unit.localeCompare(b.unit));
    return unitStats;
  };

  const processData = (data: ITracingData[]) => {
    const processedData = processTracingData(data, !showAllData);
    setRowData(processedData);
    
    if (!hasInitiallyLoaded) {
      setHasInitiallyLoaded(true);
    }
  };

  const columns: ColumnDef<TableRow>[] = [
    {
      accessorKey: "unit",
      header: showDetails ? "📋 Camión" : "Camión (Registros)",
      cell: ({ row }) => {
        const data = row.original;
        const isParent = data.type === 'parent';
        const hasDetails = isParent && data.detailGroups && data.detailGroups.length > 0;
        
        if (!isParent) {
          return (
            <div className="text-sm text-gray-600 pl-4">
              {data.unit}
            </div>
          );
        }
        
        return (
          <div className="flex items-center gap-2">
            {showDetails && hasDetails && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleRowExpansion(data.id)}
                className="h-6 w-6 p-0"
              >
                {expandedRows.has(data.id) ? '−' : '+'}
              </Button>
            )}
            <span className="font-semibold">
              {data.unit} ({data.count}{showDetails && hasDetails ? ' registros' : ''})
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "avgSpeed",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Vel. Prom. (km/h)" />
      ),
      // header: "Vel. Prom. (km/h)",
      enableSorting: true,
      cell: ({ getValue, row }) => {
        const data = row.original;
        let value: number;
        
        if (data.type === 'child' && 'speed' in data) {
          value = data.speed;
        } else {
          value = getValue() as number;
        }
        
        const model = statsData.find(model => model.direction === routeFilter);
        const color = model && typeof model.avgSpeed === 'number'
          ? (value < model.avgSpeed ? '#16A34A' : '#DC2626')
          : '#374151';
        
        return (
          <span style={{ color }} className={data.type === 'child' ? 'text-sm' : ''}>
            {value}
          </span>
        );
      },
    },
    {
      accessorKey: "maxSpeed",
      header: "Vel. Max. (km/h)",
      cell: ({ getValue, row }) => {
        const data = row.original;
        let value: number;
        
        if (data.type === 'child' && 'maxSpeed' in data) {
          value = data.maxSpeed;
        } else {
          value = getValue() as number;
        }
        
        return (
          <span className={`${data.type === 'child' ? 'text-sm' : ''} bg-gray-100 px-2 py-1 rounded`}>
            {value}
          </span>
        );
      },
    },
    {
      accessorKey: "avgFuel",
      header: "Consumo. Prom. (gal)",
      cell: ({ getValue, row }) => {
        const data = row.original;
        let value: number;
        
        if (data.type === 'child' && 'fuel' in data) {
          value = data.fuel;
        } else {
          value = getValue() as number;
        }
        
        const model = statsData.find(model => model.direction === routeFilter);
        const color = model && typeof model.avgFuel === 'number'
          ? (value < model.avgFuel ? '#16A34A' : '#DC2626')
          : '#374151';
        
        return (
          <span style={{ color }} className={data.type === 'child' ? 'text-sm' : ''}>
            {value}
          </span>
        );
      },
    },
    {
      accessorKey: "avgDistance",
      header: "Dist. Prom. (km)",
      cell: ({ getValue, row }) => {
        const data = row.original;
        let value: number;
        
        if (data.type === 'child' && 'distance' in data) {
          value = data.distance;
        } else {
          value = getValue() as number;
          value = value / 1000; // Convert to km for parent rows
        }
        
        return (
          <span className={data.type === 'child' ? 'text-sm' : ''}>
            {typeof value === 'number' ? value.toFixed(3) : value}
          </span>
        );
      },
    },
    {
      accessorKey: "avgDuration",
      header: "Duración Prom. (min)",
      cell: ({ getValue, row }) => {
        const data = row.original;
        let value: number;
        
        if (data.type === 'child' && 'duration' in data) {
          value = data.duration;
        } else {
          value = getValue() as number;
        }
        
        return (
          <span className={data.type === 'child' ? 'text-sm' : ''}>
            {value.toFixed(2)}
          </span>
        );
      },
    },
    {
      accessorKey: "avgRatio",
      header: "gal/h",
      cell: ({ getValue, row }) => {
        const data = row.original;
        let value: number;
        
        if (data.type === 'child' && 'ratio' in data) {
          value = data.ratio;
        } else {
          value = getValue() as number;
        }
        
        const model = statsData.find(model => model.direction === routeFilter);
        const color = model && typeof model.avgRatio === 'number'
          ? (value < model.avgRatio ? '#16A34A' : '#DC2626')
          : '#374151';
        
        return (
          <span style={{ color }} className={data.type === 'child' ? 'text-sm' : ''}>
            {value}
          </span>
        );
      },
    },
    // {
    //   accessorKey: "galPerTonKm",
    //   header: "gal/kTon*km",
    //   cell: ({ row }) => {
    //     const data = row.original;
    //     return (
    //       <span className={`${data.type === 'child' ? 'text-sm' : ''} bg-yellow-50 text-blue-600 font-semibold px-2 py-1 rounded`}>
    //         --- --
    //       </span>
    //     );
    //   },
    // },
  ];

  useEffect(() => {
    if (tracingData && tracingData.length > 0) {
      processData(tracingData);
    } else {
      setRowData([]);
    }
  }, [tracingData, routeFilter, showDetails, showAllData]);

  // Mostrar loader solo la primera vez
  const shouldShowLoader = isLoading && !hasInitiallyLoaded;

  if (shouldShowLoader) {
    return (
      <div className="h-full flex-1 min-h-0 flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-2">🔄</div>
          <p className="text-gray-500">Cargando datos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex-1 min-h-0 flex flex-col">
      {/* Header con botón de exportar - solo si showExportButton es true */}
      {showExportButton && (
        <div className="flex justify-end mb-4">
          <ExcelExportButton
            data={getExportData()}
            filename={`tabla_camiones${routeFilter ? `_${routeFilter.replace(/\s+/g, '_')}` : ''}`}
            sheetName="Datos Camiones"
            variant="outline"
            size="sm"
            disabled={rowData.length === 0}
          >
            Exportar
          </ExcelExportButton>
        </div>
      )}
      
      {/* Tabla */}
      <div className={`flex-1 min-h-0 max-h-[300px] overflow-y-auto ${showExportButton ? '' : 'mt-0'}`}>
        <DataTable
          columns={columns}
          data={getDisplayData()}
          isLoading={shouldShowLoader}
          tableType="truckTable"
          hideToolbar={true}
          striped={true}
          height="280px"
        />
      </div>
    </div>
  );
};

export default TruckTableRealTime;