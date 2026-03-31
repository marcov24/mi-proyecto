import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { Column } from "@tanstack/react-table";
import { cn } from "../../lib/utils";

interface DataTableColumnHeaderProps<TData, TValue> {
  column: Column<TData, TValue>;
  title: string;
  className?: string;
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <div className={cn(className)}>{title}</div>;
  }

  const handleClick = () => {
    if (!column.getIsSorted()) {
      column.toggleSorting(false);
    } else if (column.getIsSorted() === 'asc') {
      column.toggleSorting(true);
    } else {
      column.clearSorting();
    }
  };
  
  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <button        
        className="-ml-3 flex items-center space-x-2"
        onClick={handleClick}
      >
        <span className="text-[10px]">{title}</span>
        {column.getIsSorted() === "desc" ? (
          <ArrowDown className="ml-2 h-4 w-4" />
        ) : column.getIsSorted() === "asc" ? (
          <ArrowUp className="ml-2 h-4 w-4" />
        ) : (
          <ChevronsUpDown className="ml-2 h-4 w-4" />
        )}
      </button>
    </div>
  );
}
