// ruta: src/components/Configuration/Table/ImageDataTable.tsx
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../ui/table";
import { useEffect, useRef, useState } from "react";


import IconWarning from "@/icons/IconWarning";
// import IconLoader from "@/icons/IconLoader";
import { useVirtualizer } from "@tanstack/react-virtual";
import { tableConfigs } from "@/components/Table/DataTableConfig";
import { useIsMobile } from "@/hooks/use-movil";
import SkeletonWrapper from "../../Table/SkeletonWrapper";

interface ImageDataTableProps {
  columns: [];
  data: [];
  isLoading: boolean;
  isFetching?: boolean;
  isError: boolean;
  fetchNextPage?: () => void;
  hasNextPage?: boolean;
  tableType: string;
};

export function ImageDataTable({
  columns,
  data,
  isLoading,
  isFetching,
  isError,
  fetchNextPage,
  hasNextPage,
  tableType,
}: ImageDataTableProps) {
  const [rowSelection, setRowSelection] = useState({});
  const [columnVisibility, setColumnVisibility] = useState({});
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);

  const parentRef = useRef<HTMLDivElement>(null);

  // const emptyData = [];
  // const emptyColumns = [];

  const table = useReactTable({
    data: data,
    columns: columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });




  const rows = isLoading ? [] : table.getRowModel().rows;

  const virtualizer = useVirtualizer({
    count: rows.length, // Se asegura de que no haya problemas cuando isLoading es true
    getScrollElement: () => parentRef.current,
    estimateSize: () => 50,
    overscan: 5,
    measureElement: (el) => el?.getBoundingClientRect().height || 50,
  });
  

  const { searchColumns, filters } = tableConfigs[tableType] || {
    searchColumns: [],
    filters: [],
  };

  const isMobile = useIsMobile(); // Detecta si es móvil

  // Definir columnas que se ocultarán en móviles
  const hiddenColumnsOnMobile = [
    "address",
    "updatedAt",
    "description",
    "role",
    "cargo",
    "guard",
    "plate",
    "horometer",
    "odometer",
    "year",
    "type",
    "nro_volquetes",
    "state",
    "id",
    "reasonNoPlanned",
    "statusOperator",
    "statusSupervisor",
    "workOrderOk",
    "checkListOk",
    "vehicleType",
    "vehicleTagName",
    "tagName",
    "start",
    "duration",
    "material",
    "activityName",
    "tonnage"
  ];

  useEffect(() => {
    table.getAllColumns().forEach((column) => {
      if (hiddenColumnsOnMobile.includes(column.id)) {
        column.toggleVisibility(!isMobile); // Oculta en móviles, muestra en desktop
      }
    });
  }, [isMobile, table]);

  if (isLoading)
  return (
    <SkeletonWrapper isLoading={isLoading}/>
  );
  if (isError) {
    return (
      <div className="space-y-4 flex-1 flex flex-col">
        <div className="max-w-[150px] leading-3 mx-auto flex-1 flex flex-col items-center justify-center gap-1">
          <IconWarning className="w-6 h-6 text-[#D32F2F]" />
          <p className="text-center text-[#B71C1C] text-[10px] font-medium">
            Hubo un error al cargar los datos. Por favor, intente nuevamente mas tarde.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div ref={parentRef} style={{ overflowY: "auto", height: "80vh", padding:"10px" }}>
      <div style={{ height: `${virtualizer.getTotalSize()}px` }}>
        <Table>
          <TableHeader className="">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      // style={{ width: header.getSize() }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows?.length > 0 &&
            virtualizer?.getVirtualItems()?.length > 0 ? (
              virtualizer.getVirtualItems().map((virtualRow, index) => {
                const row = rows[virtualRow.index];
                return (
                  <TableRow
                    key={row.id}
                    style={{
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${
                        virtualRow.start - index * virtualRow.size
                      }px)`,
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  <div className="max-w-xs m-auto py-24">
                    <p className="text-center text-zinc-400 leading-4 mb-4 text-[11px]">
                      <strong className="text-zinc-500 font-semibold">
                        Sin datos disponibles
                      </strong>
                      <br />
                      Lo sentimos, no hay datos para mostrar en este momento.
                      Por favor, verifica tu selección e intente de nuevo más
                      tarde.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
