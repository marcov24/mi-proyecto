import { useState } from "react";
import { FileDown, Loader } from "lucide-react";
import Papa from "papaparse";

interface ExportSelectProps<T> {
  data: T[];
  fileName?: string;
  disabled?: boolean;
  className?: string;
  flattenArrays?: boolean; // 👈 Nuevo
}

export function ExportSelect<T>({
  data,
  fileName = "export",
  disabled = false,
  className = "",
  flattenArrays = false,
}: ExportSelectProps<T>) {
  const [loading, setLoading] = useState(false);

  // 🔧 Convierte objetos/arrays a texto o aplana si se desea
  const prepareData = (data: any[]): any[] => {
    const result: any[] = [];

    data.forEach((item) => {
      // Busca propiedades que sean arrays (como "unitData")
      const arrayKeys = Object.keys(item).filter(
        (k) => Array.isArray(item[k])
      );

      if (flattenArrays && arrayKeys.length > 0) {
        arrayKeys.forEach((key) => {
          const arr = item[key];
          arr.forEach((sub: any) => {
            result.push({
              ...item,
              ...sub,
              [key]: undefined, // opcional: quitar la propiedad original
            });
          });
        });
      } else {
        // Serializar objetos o arrays en texto JSON
        const newRow: Record<string, any> = {};
        for (const key in item) {
          const value = item[key];
          newRow[key] =
            typeof value === "object" && value !== null
              ? JSON.stringify(value)
              : value;
        }
        result.push(newRow);
      }
    });

    return result;
  };

  const exportToCSV = (fileName: string) => {
    const processed = prepareData(data);
    const csv = Papa.unparse(processed, { header: true });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName}-${new Date()
      .toISOString()
      .split("T")[0]}-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExport = () => {
    setLoading(true);
    setTimeout(() => {
      exportToCSV(fileName);
      setLoading(false);
    }, 1000);
  };

  return (
    <button
      disabled={disabled || loading}
      type="button"
      onClick={handleExport}
      className={`flex items-center gap-2 bg-warning-500/[0.08] text-warning-500 px-3 py-1 rounded-lg text-xs font-medium focus:border-green-600 focus:outline-none disabled:opacity-50 h-6 cursor-pointer hover:bg-warning-500 hover:text-white transition-colors ease-in-out duration-500 disabled:cursor-not-allowed disabled:pointer-events-none disabled:select-none select-none ${className}`}
    >
      {loading ? (
        <>
          <Loader className="size-3 animate-spin" /> Cargando...
        </>
      ) : (
        <>
          <FileDown className="size-3" /> Exportar CSV
        </>
      )}
    </button>
  );
}
