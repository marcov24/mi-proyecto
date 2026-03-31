import { useMemo, useState } from 'react';
import type { SortingState } from "@tanstack/react-table";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  getExpandedRowModel,
} from "@tanstack/react-table";
import clsx from 'clsx';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { StayData } from "../../../types/tracking";
import { format } from 'date-fns';

interface SpeedData {
  hour: number;
  avgSpeed: number;
  count: number;
  stays: StayData[];
}

interface GeofenceSpeedTableProps {
  data: SpeedData[];
  sorting?: SortingState;
  setSorting?: (sorting: SortingState) => void;
}

const GeofenceSpeedTable = ({ data, sorting, setSorting }: GeofenceSpeedTableProps) => {

  const columnHelper = createColumnHelper<SpeedData>();
  const [expanded, setExpanded] = useState({});

  const columns = useMemo(() => [
    columnHelper.accessor("hour", {
      header: () => (
        <div className="flex items-center gap-2">
          <span>Hora del Día</span>
        </div>
      ),
      cell: ({ row, getValue }) => {
        const h = getValue();
        return (
          <div className="flex items-center gap-2 cursor-pointer" onClick={row.getToggleExpandedHandler()}>
            {row.getIsExpanded() ? <ChevronDown size={16} className="text-gray-500" /> : <ChevronRight size={16} className="text-gray-500" />}
            <span className="font-semibold text-gray-700 select-none">
              {`${h.toString().padStart(2, '0')}:00 - ${h.toString().padStart(2, '0')}:59`}
            </span>
          </div>
        );
      }
    }),
    columnHelper.accessor("avgSpeed", {
      header: "Velocidad Promedio (km/h)",
      cell: info => {
        const val = info.getValue();
        return (
          <div className="flex items-center gap-2">
            <span className="font-bold text-blue-600">
              {val.toFixed(2)}
            </span>
            <span className="text-xs text-gray-400">km/h</span>
          </div>
        );
      }
    }),
    columnHelper.accessor("count", {
      header: "Cantidad de Estadías",
      cell: info => {
        const val = info.getValue();
        return <span className="font-medium text-gray-600">{val.toLocaleString()}</span>;
      }
    }),
  ], []);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      expanded
    },
    onSortingChange: setSorting as any,
    onExpandedChange: setExpanded,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getRowCanExpand: () => true,
  });

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold border-b border-gray-200">
          {table.getHeaderGroups().map(headerGroup => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <th key={header.id} className="px-6 py-3 cursor-pointer hover:bg-gray-100" onClick={header.column.getToggleSortingHandler()}>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-gray-100">
          {table.getRowModel().rows.map(row => (
            <>
              <tr key={row.id} className="hover:bg-blue-50/50 transition-colors">
                {row.getVisibleCells().map(cell => (
                  <td key={cell.id} className="px-6 py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
              {row.getIsExpanded() && (
                <tr className="bg-gray-50/50">
                  <td colSpan={columns.length} className="px-4 py-4">
                    {/* Nested Table for Stays */}
                    <div className="bg-white rounded border border-gray-200 overflow-hidden max-h-[300px] overflow-y-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-gray-100 text-gray-600 font-semibold sticky top-0">
                          <tr>
                            <th className="px-3 py-2 text-left">Geocerca</th>
                            <th className="px-3 py-2 text-left">Unidad</th>
                            <th className="px-3 py-2 text-left">Hora Inicio</th>
                            <th className="px-3 py-2 text-left">Duración</th>
                            <th className="px-3 py-2 text-left">Velocidad</th>
                            <th className="px-3 py-2 text-left">Estado Carga</th>
                            <th className="px-3 py-2 text-left">Turno</th>
                            <th className="px-3 py-2 text-left">Material</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {row.original.stays.map((stay, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="px-3 py-1.5 text-gray-600 font-medium">{stay.geofenceName}</td>
                              <td className="px-3 py-1.5 font-medium text-gray-800">{stay.unit}</td>
                              <td className="px-3 py-1.5 text-gray-600">{format(stay.startTime, "dd/MM HH:mm:ss")}</td>
                              <td className="px-3 py-1.5 text-gray-600 font-mono">
                                {Math.floor(stay.durationSeconds / 60)}m {stay.durationSeconds % 60}s
                              </td>
                              <td className="px-3 py-1.5 font-bold text-blue-600">{stay.avgSpeed.toFixed(1)} km/h</td>
                              <td className="px-3 py-1.5 ">
                                <span className={clsx("px-1.5 py-0.5 rounded text-[10px] uppercase font-bold",
                                  stay.loadStatus === 'full' ? 'bg-red-100 text-red-700' :
                                    stay.loadStatus === 'empty' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                                )}>
                                  {stay.loadStatus === 'full' ? 'Lleno' : stay.loadStatus === 'empty' ? 'Vacío' : stay.loadStatus}
                                </span>
                              </td>
                              <td className="px-3 py-1.5 text-gray-600">{stay.turno}</td>
                              <td className="px-3 py-1.5 text-gray-600">{stay.groupSupSup ? stay.groupSupSup : '------'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </td>
                </tr>
              )}
            </>
          ))}
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-6 py-12 text-center text-gray-400">
                No hay datos para mostrar en este rango
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default GeofenceSpeedTable;
