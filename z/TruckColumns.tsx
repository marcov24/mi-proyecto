import { DataTableColumnHeader } from "@/components/Table/DataTableColumnHeader";
import type { Row, ColumnDef } from "@tanstack/react-table";
import { useGlobalData } from "@/hooks/useGlobalData";

const FuelRangeCell = ({ value }: { value: number }) => {
    const { getFuelRangeColor } = useGlobalData();
    const colorClass = getFuelRangeColor(value);

    if (value === undefined || value === null) return null;

    return (
        <div className="flex items-center justify-center">
            <span className={`px-3 py-1 rounded-md font-semibold text-sm ${colorClass}`}>
                {value}%
            </span>
        </div>
    );
};

export const columns: ColumnDef<any, any>[] = [
    {
        accessorKey: "id",
        header: "#",
        cell: ({ row }: { row: Row<any> }) => (
            <div className="text-zinc-400 text-[10px]">#{row.index + 1}</div>
        ),
        enableSorting: false,
        enableHiding: false,
    },
    {
        accessorKey: "name",
        header: ({ column }: { column: any }) => (
            <DataTableColumnHeader column={column} title="Modelo de camión" />
        ),
        cell: ({ row }: { row: Row<any> }) => {
            return (
                <div className="flex flex-col justify-center gap-0.5">
                    <h4 className="text-[12.5px] font-semibold leading-4 flex capitalize">
                        {row.getValue("name")}
                    </h4>
                </div>
            );
        },
    },
    {
        accessorKey: "capacity",
        header: ({ column }: { column: any }) => (
            <DataTableColumnHeader column={column} title="Tonelaje sin peso" />
        ),
        cell: ({ row }: { row: Row<any> }) => (
            <div className="text-sm font-semibold leading-4 capitalize">{row.getValue("capacity")} ton</div>
        ),
    },
    {
        accessorKey: "fuelCapacity",
        header: ({ column }: { column: any }) => (
            <DataTableColumnHeader column={column} title="Capacidad de combustible (mínima y máxima)" />
        ),
        cell: ({ row }: { row: Row<any> }) => {
            const min = row.original.minFuelCapacity;
            const max = row.original.maxFuelCapacity;
            return <div className="text-sm font-semibold leading-4 capitalize">{min} - {max} L</div>;
        },
    },
    {
        accessorKey: "fuelRange",
        header: ({ column }: { column: any }) => (
            <DataTableColumnHeader column={column} title="Rango de combustible" />
        ),
        cell: ({ row }: { row: Row<any> }) => {
            const fuelPercentage = row.getValue("fuelRange") as number;
            return <FuelRangeCell value={fuelPercentage} />;
        },
    },
];
