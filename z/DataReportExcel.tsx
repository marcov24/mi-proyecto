import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/useToaster";
import { useRef } from "react";
import { RiFileExcel2Line } from "react-icons/ri";
import readXlsxFile from "read-excel-file";

export interface Props {
  setDataHotTable: React.Dispatch<React.SetStateAction<any[]>>;
  loadingGlobal?: boolean;
  setShowLoader: (show: boolean) => void;
  setLoadingGlobal: (loading: boolean) => void;
}

export const DataReportExcel = ({
  setDataHotTable,
  loadingGlobal = false,
  setShowLoader,
  setLoadingGlobal,
}: Props) => {
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportExcel = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      addToast({
        title: "Error de archivo",
        message: "Solo se permiten archivos .xlsx y .xls",
        variant: "destructive",
      });
      return;
    }

    setLoadingGlobal(true);
    setShowLoader(true);

    try {
      const rows = await readXlsxFile(file, { sheet: 'Base' });

      if (rows.length === 0) {
        addToast({
          title: "Archivo vacío",
          message: "El archivo Excel está vacío o no tiene la hoja 'Base'.",
          variant: "destructive",
        });
        setLoadingGlobal(false);
        setShowLoader(false);
        return;
      }

      // Leer headers (primera fila)
      const headers = rows[0].map((h) => (h ? String(h).trim() : ""));

      // Convertir filas a objetos
      const processedData: Record<string, any>[] = [];

      for (let rowIndex = 1; rowIndex < rows.length; rowIndex++) {
        const row = rows[rowIndex];
        const rowData: Record<string, any> = {};

        headers.forEach((header, colIndex) => {
          if (header) {
            const value = row[colIndex];
            const cleanValue = value !== null && value !== undefined ? value : "";

            if (header === "NOMBRE DEL EQUIPO") {
              rowData["unit"] = cleanValue;
            } else if (header === "CANTIDAD") {
              rowData["consumptionDelta"] = Number(cleanValue) || 0;
            } else if (header === "FECHA") {
              rowData["datetime"] = cleanValue;
            } else if (header === "KM / HM") {
              rowData["distanceDelta"] = Number(cleanValue) || 0;
            } else {
              rowData[header] = cleanValue;
            }
          }
        });

        processedData.push(rowData);
      }

      if (processedData.length === 0) {
        addToast({
          title: "Sin datos válidos",
          message: "No se encontraron datos válidos en la hoja 'Base'.",
          variant: "destructive",
        });
        setLoadingGlobal(false);
        setShowLoader(false);
        return;
      }

      setTimeout(() => {
        setDataHotTable(processedData);
        setShowLoader(false);
        setLoadingGlobal(false);

        addToast({
          title: "Importación exitosa",
          message: `Se importaron ${processedData.length} fila(s) correctamente.`,
          variant: "success",
        });

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }, 500);

    } catch (error: unknown) {
      console.error("Error al leer el archivo Excel:", error);
      addToast({
        title: "Error de lectura",
        message: "Error al leer la hoja 'Base'. Verifique el formato.",
        variant: "destructive",
      });

      setShowLoader(false);
      setLoadingGlobal(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleImportButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="flex">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleImportExcel}
        className="hidden"
        disabled={loadingGlobal}
      />
      <Button
        type="button"
        disabled={loadingGlobal}
        onClick={handleImportButtonClick}
        className="bg-green-700 hover:bg-green-800 px-3 flex items-center gap-1 text-xs text-white rounded-s-none rounded-lg h-10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RiFileExcel2Line className="size-3 text-white" />
        Importar Excel
      </Button>
    </div>
  );
};