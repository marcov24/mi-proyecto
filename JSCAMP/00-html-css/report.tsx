import { useState, useEffect, useMemo, useRef } from "react";
import IconImage from "@/icons/IconImage";
import IconMail from "@/icons/IconMail";
import { useFetchData } from "@/hooks/useGlobalQueryV2";
import { toPng } from "html-to-image";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
} from "@tanstack/react-table";
import PageHeader from "../../components/PageHeaderV2";
import type { SortingState } from "@tanstack/react-table";
import { format } from "date-fns";

interface TruckHistoryData {
  id: string;
  unit: string;
  status: string;
  coordinates: {
    t: string;
    u: number;
    x: number;
    y: number;
  };
  speed: number;
  fuelMotor: number;
  hoursMotor: number;
  caudalFlow: number;
  inputFlow: number;
  outputFlow: number;
  lastSeen: string;
  lastCoordinates: {
    x: string;
    y: string;
  };
  truckStatus: string;
  lastGeofenceChange: string;
  location: string;
  lastValidLocation: string;
  ubicationType: string;
  lastSeenLocation: {
    location: string;
    geofenceId: number;
    ubicationType: string;
  };
  dateString: string;
  dateMiningString: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const columnHelper = createColumnHelper<TruckHistoryData>();

const ReportByShipment = () => {
  const tableRef = useRef<HTMLDivElement>(null);
  const [dateFilter, setDateFilter] = useState<Date>(new Date());
  const [shiftFilter] = useState<string>("dia");
  const [chargeFilter] = useState<string>("Mineral");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const {
    data = [],
    refetch,
    isFetching,
  } = useFetchData<TruckHistoryData[]>(
    "truck",
    "truck/history",
    `date=${format(dateFilter, "yyyy-MM-dd")}`
  );
  console.log("data", data);

  const columns = useMemo(
    () => [
      columnHelper.accessor("unit", {
        header: "Equipo",
        cell: (info) => <span className="font-bold">{info.getValue()}</span>,
      }),
      columnHelper.group({
        id: "lastSeenGroup",
        header: "Último envío de datos",
        columns: [
          columnHelper.accessor("lastSeen", {
            id: "fechaHora",
            header: "Validación 8:00 AM",
            cell: (info) => {
              const date = info.getValue();
              if ( typeof date === "string" || typeof date === "number" || date instanceof Date ) {
                return format(new Date(date), "dd/MM/yyyy HH:mm:ss");
              }
              return "-";
            },
          }),
        ],
      }),
      columnHelper.group({
        id: "sinConectividad",
        header: "Sin conectividad",
        columns: [
          columnHelper.display({
            id: "mas4hrs",
            header: "> 4hrs",
            cell: (info) => {
              const lastSeen = info.row.original.lastSeen;
              const reportTime = new Date(dateFilter);
              reportTime.setHours(8, 0, 0, 0);
              const lastSeenDate = new Date(lastSeen);
              const hoursDiff = Math.abs((reportTime.getTime() - lastSeenDate.getTime()) / (1000 * 60 * 60));
              return (
                <span className="font-bold text-white">
                  {hoursDiff > 4 ? "Sí" : "No"}
                </span>
              );
            },
          }),
          columnHelper.display({
            id: "mas8hrs",
            header: "> 8hrs",
            cell: (info) => {
              const lastSeen = info.row.original.lastSeen;
              const reportTime = new Date(dateFilter);
              reportTime.setHours(8, 0, 0, 0);
              const lastSeenDate = new Date(lastSeen);
              const hoursDiff = Math.abs((reportTime.getTime() - lastSeenDate.getTime()) / (1000 * 60 * 60));
              return (
                <span className="font-bold text-white">
                  {hoursDiff > 8 ? "Sí" : "No"}
                </span>
              );
            },
          }),
        ],
      }),
      columnHelper.accessor("truckStatus", {
        header: "Estado",
        cell: (info) => (
          <span className="font-bold capitalize">{info.getValue()}</span>
        ),
      }),
      columnHelper.display({
        id: "accionGunjop",
        header: "Acción Gunjop",
        cell: (info) => {
          const truckStatus = info.row.original.truckStatus;
          const isMantenimiento = truckStatus
            ?.toLowerCase()
            .includes("mantenimiento");
          return (
            <span className="font-bold">
              {isMantenimiento ? "Mantenimiento Programado" : "NINGUNA"}
            </span>
          );
        }
      }),
      columnHelper.group({
        id: "estadoSensores",
        header: "Estado de los Sensores",
        columns: [
          columnHelper.display({
            id: "sensorIngreso",
            header: "Sensor de Ingreso",
            cell: () => <span className="font-bold">OPERATIVO</span>,
          }),
          columnHelper.display({
            id: "sensorRetorno",
            header: "Sensor de Retorno",
            cell: () => <span className="font-bold">OPERATIVO</span>,
          }),
          columnHelper.display({
            id: "sensorNivel",
            header: "Sensor de Nivel",
            cell: () => (
              <span className="font-bold text-xs">Instalación Pendiente</span>
            ),
          }),
          columnHelper.display({
            id: "sistemaKnup",
            header: "Sistema Knup",
            cell: (info) => {
              const truckStatus = info.row.original.truckStatus;
              return (
                <span className="font-bold capitalize">
                  {truckStatus === "operativo" ? truckStatus.toUpperCase() : "Mantenimiento Programado"}
                </span>
              );
            },
          }),
        ],
      }),
    ],
    [dateFilter]
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  useEffect(() => {
    refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFilter, shiftFilter, chargeFilter]);

  const getCellClassName = (cell: any) => {
    const { column, row } = cell;
    const original = row.original as TruckHistoryData;
    const columnId = column.id;

    if (columnId === "mas4hrs" || columnId === "mas8hrs") {
      const lastSeen = original.lastSeen;
      if (!lastSeen) return "";
      const reportTime = new Date(dateFilter);
      reportTime.setHours(8, 0, 0, 0);
      const lastSeenDate = new Date(lastSeen);
      const hoursDiff = Math.abs((reportTime.getTime() - lastSeenDate.getTime()) / (1000 * 60 * 60));

      if (columnId === "mas4hrs") {
        return hoursDiff > 4 ? "bg-amber-400" : "bg-green-500";
      }
      if (columnId === "mas8hrs") {
        return hoursDiff > 8 ? "bg-red-500" : "bg-green-500";
      }
    }

    const isMantenimiento = original.truckStatus?.toLowerCase().includes("mantenimiento");

    if (columnId === "truckStatus" || columnId === "sistemaKnup" || columnId === "accionGunjop") {
      if (isMantenimiento) return "bg-gray-300";
    }

    if (columnId === "sensorNivel") {
        return "bg-gray-300";
    }

    return "bg-white";
  };

  const exportTableAsImage = async () => {
    if (!tableRef.current) return;

    setIsExporting(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 300));

      const dataUrl = await toPng(tableRef.current, {
        backgroundColor: "#ffffff",
        quality: 1.0,
        pixelRatio: 2,
        cacheBust: true,
        skipFonts: true,
        filter: (node) => {
          return !node.classList?.contains('calendar') && !node.classList?.contains('tooltip');
        }
      });

      const link = document.createElement("a");
      link.download = `reporte-camiones-${format(dateFilter, "dd-MM-yyyy")}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.log("Error al exportar la tabla:", error);
    } finally {
      setIsExporting(false);
    }
  };

  const sendTableByEmail = async () => {
    if (!tableRef.current) return;
    setIsSendingEmail(true);

    try {
      const tableClone = tableRef.current.cloneNode(true) as HTMLElement;
      const colorMap: Record<string, string> = {
        'bg-blue-500': '#3b82f6',
        'bg-red-500': '#ef4444', 
        'bg-green-500': '#22c55e',
        'bg-amber-400': '#fbbf24',
        'bg-gray-300': '#d1d5db',
        'bg-white': '#ffffff'
      };
      const allElements = tableClone.querySelectorAll('*');

      tableClone.style.width = '100%';
      tableClone.style.borderCollapse = 'collapse';
      tableClone.style.fontFamily = 'Arial, sans-serif';
      tableClone.style.fontSize = '11px';

      allElements.forEach((el) => {
        const element = el as HTMLElement;
        if (element.tagName === 'TH' || element.tagName === 'TD') {
          element.style.border = '1px solid #bfbfbf';
          element.style.padding = '5px 8px';
          element.style.textAlign = 'center';

          for (const [className, hexColor] of Object.entries(colorMap)) {
            if (element.classList.contains(className)) {
              element.style.backgroundColor = hexColor;
              if (['bg-amber-400', 'bg-gray-300', 'bg-white'].includes(className)) {
                element.style.color = '#000000';
              } else {
                element.style.color = '#ffffff';
              }
            }
          }
        }

        if (element.tagName === 'TH') {
          if (!element.style.backgroundColor) {
            element.style.backgroundColor = '#3b82f6';
            element.style.color = '#ffffff';
          }
          element.style.fontWeight = 'bold';
        }
      });

      const fechaReporte = format(dateFilter, "dd-MM-yyyy");
      const saludo = `
        <div style="font-family: Arial, sans-serif; color: #333; margin-bottom: 20px;">
          <p>Saludos,</p>
          <p>Se le envía el reporte de los camiones correspondiente del día <strong>${fechaReporte}</strong>:</p>
        </div>
      `;
      const tableHTML = saludo + tableClone.outerHTML;
      const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');

      const response = await fetch(`${baseUrl}/api/template/mail-test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          to: "williams.cordova@gunjop.com",
          template: tableHTML,
          subject: `Reporte de camiones ${fechaReporte}`
        }),
      });

      if (response.ok) {
        console.log("Correo enviado exitosamente");
      } else {
        const errorData = await response.json();
        console.error("Error al enviar el correo:", errorData.message);
      }
    } catch (error) {
      console.log("Error al enviar el correo:", error);
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <div className="grid grid-cols-[1fr_5fr] grid-rows-[auto_1fr] flex-1 w-full gap-4 p-4">
      <PageHeader
        title="Reporte de Envíos por Camión"
        description="Visualice los datos de envíos realizados por cada camión en un día."
        refetch={() => refetch?.()}
        isFetching={isFetching}
        className="col-span-2 px-4"
        actionsRight={
          <div className="relative flex flex-row gap-2">
            <label className="flex flex-col items-start gap-0.5 text-[12px] font-bold">
              Fecha:
              <input
                type="date"
                value={format(dateFilter, "yyyy-MM-dd")}
                onChange={(e) => {
                  const [year, month, day] = e.target.value.split('-').map(Number);
                  setDateFilter(new Date(year, month - 1, day));
                }}
                className="text-[12px] font-bold px-2 py-1 bg-white text-black rounded-md hover:bg-gray-100 border border-gray-600"
              />
            </label>
            <button
              onClick={exportTableAsImage}
              disabled={isExporting}
              className="text-[12px] font-bold px-2 py-1 bg-white text-black rounded-md hover:bg-gray-100 border border-gray-600 cursor-pointer flex items-center gap-2"
            >
              <IconImage size={16} className="inline-block" />
              {isExporting ? "Exportando..." : "Exportar PNG"}
            </button>
            <button
              onClick={sendTableByEmail}
              disabled={isSendingEmail}
              className="text-[12px] font-bold px-2 py-1 bg-white text-black rounded-md hover:bg-gray-100 border border-gray-600 cursor-pointer flex items-center gap-2"
            >
              <IconMail size={16} className="inline-block" />
              {isSendingEmail ? "Enviando..." : "Enviar correo"}
            </button>
          </div>
        }
      />

      {/* Tabla */}
      <div className="col-span-2 bg-white rounded-lg shadow p-4 overflow-auto">
        <div ref={tableRef} className="overflow-x-auto">
          <table className="w-full border-collapse border border-black">
            <thead>
              {table.getHeaderGroups().map((headerGroup, groupIndex) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const isGroupHeader = header.column.columns && header.column.columns.length > 0;
                    const isSubHeader = header.column.parent;
                    
                    // En la segunda fila, solo renderizar los sub-headers
                    if (groupIndex === 1 && !isSubHeader) {
                      return null;
                    }
                    
                    return (
                      <th
                        key={header.id}
                        colSpan={header.colSpan}
                        rowSpan={!isGroupHeader && !isSubHeader ? 2 : 1}
                        className="text-center p-2 font-bold text-sm text-white bg-blue-500 border border-black align-middle"
                      >
                        <div className="flex items-center justify-center gap-2">
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={table.getVisibleLeafColumns().length}
                    className="text-center py-8 text-gray-500 border border-black"
                  >
                    No hay datos disponibles para la fecha seleccionada
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={`p-2 text-sm text-center border border-black text-black ${getCellClassName(cell)}`}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReportByShipment;