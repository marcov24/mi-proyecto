import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  type RowSelectionState,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import { useState } from "react";
import { DataTableToolbar } from "./DataTableToolbar";

import IconWarning from "../../icons/IconWarning";
import IconLoader from "../../icons/IconLoader";
import { tableConfigs } from "./DataTableConfig";

import SkeletonWrapper from "./SkeletonWrapper";

interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[] | undefined;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  fetchNextPage?: () => void;
  hasNextPage?: boolean;
  tableType: string;
  hideToolbar?: boolean;
  toolbarContent?: React.ReactNode;
  striped?: boolean;
  height?: string;
}

export function DataTable<TData>({
  columns,
  data,
  isLoading = false,
  isFetching = false,
  isError = false,
  fetchNextPage,
  hasNextPage = false,
  tableType,
  hideToolbar = false,
  toolbarContent,
  striped = false,
  height = "80vh",
}: DataTableProps<TData>) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([]);

  const emptyData: TData[] = [];
  const emptyColumns: ColumnDef<TData, unknown>[] = [];

  const table = useReactTable({
    data: data || emptyData,
    columns: columns || emptyColumns,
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

  const tableConfig = (tableConfigs as Record<string, unknown>)[tableType] as
    | {
        searchColumns?: string[];
        filters?: unknown[];
      }
    | undefined;

  const searchColumns = tableConfig?.searchColumns || [];
  const filters = tableConfig?.filters || [];

  if (isLoading)
    return (
      <SkeletonWrapper isLoading={isLoading}>
        <div />
      </SkeletonWrapper>
    );
  if (isError) {
    return (
      <div className="space-y-4 flex-1 flex flex-col">
        <div className="max-w-[150px] leading-3 mx-auto flex-1 flex flex-col items-center justify-center gap-1">
          <IconWarning className="w-6 h-6 text-[#D32F2F]" />
          <p className="text-center text-[#B71C1C] text-[10px] font-medium">
            Hubo un error al cargar los datos. Por favor, intente nuevamente mas
            tarde.
          </p>
        </div>
      </div>
    );
  }
  return (
    <>
      {!hideToolbar && (
        <DataTableToolbar
          table={table}
          isFetching={isFetching}
          searchColumns={searchColumns}
          filters={filters}
          toolbarContent={toolbarContent}
        />
      )}
      <div
        style={{ overflowY: "auto", height: height, padding: "10px" }}
      >
        <Table>
          <TableHeader className="">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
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
            {rows?.length > 0 ? (
              rows.map((row, index) => {
                return (
                  <TableRow 
                    key={row.id}
                    className={striped && index % 2 === 1 ? 'bg-gray-50' : ''}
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
      {hasNextPage && (
        <div className="w-full flex items-start justify-center h-10">
          {isFetching ? (
            <div className="text-center flex items-center justify-center gap-2 py-1 px-3 h-8 text-xs text-zinc-400">
              <IconLoader className="w-4 h-4 " />
              Cargando más...
            </div>
          ) : (
            <button
              onClick={() => fetchNextPage?.()}
              disabled={isFetching}
              className="bg-zinc-100 mx-auto text-xs text-zinc-400 rounded-xl h-8 px-3 flex items-center justify-center gap-2 hover:bg-zinc-200/80 transition-colors ease-in-out duration-300"
            >
              Cargar más items
            </button>
          )}
        </div>
      )}
    </>
  );
}
