import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/useToaster";
import { useRef, useState } from "react";
import { RiFileExcel2Line } from "react-icons/ri";
// import { TbCloudDownload } from "react-icons/tb";
import readXlsxFile from "read-excel-file";

export interface Props {
  setDataHotTable: React.Dispatch<React.SetStateAction<any[]>>;
  loadingGlobal?: boolean;
  setShowLoader: (show: boolean) => void;
  setLoadingGlobal: (loading: boolean) => void;
  startDate?: Date;
  endDate?: Date;
  equipmentMap?: Record<string, string>;
  setApiData?: React.Dispatch<React.SetStateAction<any[]>>;
}

export const DataReportExcel = ({
  setDataHotTable,
  loadingGlobal = false,
  setShowLoader,
  setLoadingGlobal,
  startDate,
  endDate,
  equipmentMap = {},
  setApiData,
}: Props) => {
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [isFetchingAllData, setIsFetchingAllData] = useState(false);
  // Estado para los datos subidos al backend (POST)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [uploadedExcelData, setUploadedExcelData] = useState<any[]>([]);

  const handleFetchAllData = async () => {
    setIsFetchingAllData(true);
    setLoadingGlobal(true);
    
    try {
      const params = new URLSearchParams();
      
      // Agregar parámetros de fecha si existen
      if (startDate && endDate) {
        const formatDate = (date: Date) => {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };
        
        params.append('fecha_inicio', formatDate(startDate));
        params.append('fecha_fin', formatDate(endDate));
      }
      
      // Solo agregar los camiones que están en equipmentMap
      const allowedTrucks = Object.keys(equipmentMap);
      if (allowedTrucks.length > 0) {
        params.append('camiones', allowedTrucks.join(','));
      }
      
      const url = `https://unperdurable-petrina-formidably.ngrok-free.dev/api/consumos${params.toString() ? '?' + params.toString() : ''}`;
      console.log("🔗 URL del fetch:", url);
      console.log("🚚 Camiones solicitados:", allowedTrucks);
      
      const response = await fetch(url, {
        method: "GET",
        mode: "cors",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          "Accept": "application/json"
        }
      });
      
      if (response.ok) {
        const apiData = await response.json();
        console.log("✅ Datos recibidos de la API:", apiData);
        console.log("✅ Total de filas de API:", apiData.length);
        
        // Guardar datos del API en el estado del padre
        if (setApiData) {
          setApiData(apiData);
        }
        
        setDataHotTable(apiData);
        addToast({
          title: "Datos de API cargados",
          message: `${apiData.length} filas desde la API`,
          variant: "success",
        });
      } else {
        console.error("❌ Error en la respuesta de la API:", response.status);
        addToast({
          title: "Error en API",
          message: `Error ${response.status} al consultar la API`,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("❌ Error al hacer fetch a la API:", error);
      addToast({
        title: "Error de conexión",
        message: "No se pudo conectar con la API",
        variant: "destructive",
      });
    } finally {
      setIsFetchingAllData(false);
      setLoadingGlobal(false);
    }
  };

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
          message: "El archivo no tiene la hoja 'Base' o está vacío.",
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

      // Llamar al POST después de procesar el archivo
      await handlePostExcel(file);

      setTimeout(() => {
        console.log("✅ Datos procesados del Excel:", processedData);
        console.log("✅ Total de filas procesadas:", processedData.length);
        setDataHotTable(processedData);
        setShowLoader(false);
        setLoadingGlobal(false);
        addToast({
          title: "Importación exitosa",
          message: `Se cargaron ${processedData.length} filas desde el Excel.`,
          variant: "success",
        });
        if (fileInputRef.current) fileInputRef.current.value = "";
      }, 500);

      // Subir los datos al backend
      setUploadedExcelData(processedData);
    } catch {
      addToast({
        title: "Error",
        message: "Error al procesar la hoja 'Base'.",
        variant: "destructive"
      });

      setLoadingGlobal(false);
      setShowLoader(false);
    }
  };

  // POST al backend con el archivo Excel
  const handlePostExcel = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await fetch('http://172.236.110.18:4070/api/importacion/excel', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setUploadedExcelData(data); // Guarda la respuesta para mostrarla
    } catch {
      setUploadedExcelData([]);
    }
  };

  return (
    <div className="flex gap-2">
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
        onClick={() => fileInputRef.current?.click()}
        className="bg-green-700 hover:bg-green-800 px-3 flex items-center gap-1 text-xs text-white rounded-lg h-10 shadow-sm"
      >
        <RiFileExcel2Line className="size-3 text-white" />
        Importar Excel
      </Button>
      {/* <Button
        type="button"
        disabled={loadingGlobal || isFetchingAllData}
        onClick={handleFetchAllData}
        className="bg-blue-600 hover:bg-blue-700 px-3 flex items-center gap-1 text-xs text-white rounded-lg h-10 shadow-sm"
      >
        <TbCloudDownload className="size-4 text-white" />
        {isFetchingAllData ? "Cargando..." : "Cargar datos"}
      </Button> */}
    </div>
  );
};