import { useState, useRef, useEffect, useMemo } from "react";
import { useFetchData } from "../../hooks/useGlobalQueryV2";
import { DateRange } from "react-date-range";
import type { ITruckTrackingData } from "@/types/tracking";
import {
  createColumnHelper,
  type ColumnDef,
} from "@tanstack/react-table";
// Components
import PageHeader from "../../components/PageHeaderV2";
import { DataTable } from "@/components/Table/DataTable";
import ComparativeReportCharts from "../../components/Fuel/ComparativeReportCharts";
import { DataReportExcel } from "./DataReportExcel";
// Types
import type { ORFResume } from "../../types/Resume";

type TableRow = {
  fecha: string;
  [grouping: string]: string | number;
};

// Utile
import { startOfWeek, endOfWeek, format } from "date-fns";

export interface FilterProps {
  startDate: string;
  endDate: string;
  unit: string;
}

interface ProcessedTrackingData extends ITruckTrackingData {
  distanceDelta: number;
  consumptionDelta: number;
}

const ExcelReport = () => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const fuelCost = 3.80;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [customData, setCustomData] = useState<ProcessedTrackingData[]>([]);
  const [excelData, setExcelData] = useState<any[]>([]);
  const [apiData, setApiData] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [showExcelLoader, setShowExcelLoader] = useState(false);
  const [loadingExcel, setLoadingExcel] = useState(false);
  const [viewMode, setViewMode] = useState<'charts' | 'table'>('charts');
  const initialDateRange = {
    startDate: startOfWeek(new Date(), { weekStartsOn: 1 }),
    endDate: endOfWeek(new Date(), { weekStartsOn: 1 }),
    key: "selection",
  };
  const [tempDateRange, setTempDateRange] = useState<{ startDate: Date; endDate: Date; key: string; }[]>([initialDateRange]);
  const [dateFilter, setDateFilter] = useState<
    { startDate: Date; endDate: Date; key: string; }[]
  >([initialDateRange]);

  const {
    data = [],
    refetch,
    isFetching,
    isError = false,
    isLoading = false,
  } = useFetchData<ORFResume[]>(
    "fuel-by-date",
    "wialon/resume-group-dates",
    `start=${format(dateFilter[0].startDate, "yyyy-MM-dd")}&end=${format(dateFilter[0].endDate, "yyyy-MM-dd")}`
  );

  console.log("Date", data)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        (calendarRef.current && calendarRef.current.contains(target)) ||
        (buttonRef.current && buttonRef.current.contains(target))
      ) {
        return;
      }
      setIsTooltipOpen(false);
    };
    if (isTooltipOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isTooltipOpen]);

  // Mapeo de nombres de equipos
  const equipmentMap: Record<string, string> = {
    "CAMION 730E N° 01": "HT-01",
    "CAMION 730E N° 04": "HT-04",
    "CAMION 730E N° 05": "HT-05",
    "CAMION 730E N° 10": "HT-10",
    "CAMION 730E N° 12": "HT-12",
    "CAMION 730E N° 13": "HT-13",
    "CAMION 730E N° 14": "HT-14",
    "CAMION 730E N° 16": "HT-16",
    "CAMION 730E N° 18": "HT-18",
    "CAMION 730E N° 23": "HT-23",
  };

  useEffect(() => {
    if (excelData.length > 0) {
      console.log("📊 Datos importados del Excel:", excelData);
      console.log("📊 Total de registros:", excelData.length);
      setCustomData(excelData);
    }
  }, [excelData]);

  // Procesar datos del Excel y mapear a las unidades HT por fecha
  const excelDataByDateAndUnit = useMemo(() => {
    if (excelData.length === 0) return {};

    console.log("📅 Rango de fechas seleccionado:", {
      startDate: format(dateFilter[0].startDate, 'dd/MM/yyyy'),
      endDate: format(dateFilter[0].endDate, 'dd/MM/yyyy')
    });

    // Estructura: { "01/01/2026": { "HT01": 100, "HT04": 200 }, "02/01/2026": { "HT01": 150 } }
    const dataMap: Record<string, Record<string, number>> = {};
    
    const startDate = dateFilter[0].startDate;
    const endDate = dateFilter[0].endDate;
    
    excelData.forEach((item, index) => {
      const originalUnit = item.unit;
      const mappedUnit = equipmentMap[originalUnit];
      
      if (index < 3) {
        console.log(`🔍 Item ${index}:`, {
          originalUnit,
          mappedUnit,
          datetime: item.datetime,
          consumptionDelta: item.consumptionDelta
        });
      }
      
      if (mappedUnit && item.datetime) {
        // Parsear la fecha del item usando UTC para evitar desfase de zona horaria
        const itemDate = new Date(item.datetime);
        
        // Extraer día, mes y año en UTC (evita el desfase de -1 día)
        const day = itemDate.getUTCDate();
        const month = itemDate.getUTCMonth() + 1; // 0-indexed
        const year = itemDate.getUTCFullYear();
        
        // Formatear fecha como dd/MM/yyyy directamente desde UTC
        const fechaStr = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
        
        // Crear fecha sin hora para comparar solo el día
        const itemDateOnly = new Date(year, month - 1, day);
        const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
        const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
        
        // Filtrar por rango de fechas
        if (itemDateOnly >= startDateOnly && itemDateOnly <= endDateOnly) {
          const cantidad = Number(item.consumptionDelta) || 0;
          
          if (index < 3) {
            console.log(`✅ Agregado - Fecha: ${fechaStr}, Unidad: ${mappedUnit}, Cantidad: ${cantidad}`);
          }
          
          // Inicializar el objeto de la fecha si no existe
          if (!dataMap[fechaStr]) {
            dataMap[fechaStr] = {};
          }
          
          // Sumar si ya existe (múltiples registros del mismo día y unidad)
          if (dataMap[fechaStr][mappedUnit]) {
            dataMap[fechaStr][mappedUnit] += cantidad;
          } else {
            dataMap[fechaStr][mappedUnit] = cantidad;
          }
        } else {
          if (index < 3) {
            console.log(`❌ Fuera de rango - Fecha: ${fechaStr}, Range: ${format(startDateOnly, 'dd/MM/yyyy')} - ${format(endDateOnly, 'dd/MM/yyyy')}`);
          }
        }
      } else {
        if (index < 3) {
          console.log(`❌ Sin mapeo o sin fecha - mappedUnit: ${mappedUnit}, datetime: ${item.datetime}`);
        }
      }
    });

    console.log("🔄 Datos del Excel por fecha y unidad HT:", dataMap);
    return dataMap;
  }, [excelData, dateFilter]);

  // Procesar datos del API por fecha y unidad
  const apiDataByDateAndUnit = useMemo(() => {
    const dataMap: Record<string, Record<string, number>> = {};
    
    if (apiData.length === 0) {
      console.log("📦 No hay datos del API");
      return dataMap;
    }

    console.log("🔵 Procesando datos del API:", apiData.length, "registros");
    
    const startDate = dateFilter[0].startDate;
    const endDate = dateFilter[0].endDate;
    
    apiData.forEach((item, index) => {
      const equipoOriginal = item.equipo;
      const mappedUnit = equipmentMap[equipoOriginal];
      
      if (!mappedUnit) {
        if (index < 3) console.log(`⚠️ Sin mapeo para equipo: ${equipoOriginal}`);
        return;
      }
      
      // Validar que fecha esté dentro del rango
      // Parsear la fecha como UTC para evitar problemas de zona horaria
      const [year, month, day] = item.fecha.split('-').map(Number);
      const fecha = new Date(year, month - 1, day);
      
      if (fecha < startDate || fecha > endDate) {
        if (index < 3) console.log(`⚠️ Fecha fuera de rango: ${item.fecha}`);
        return;
      }
      
      // Formatear fecha como dd/MM/yyyy
      const formattedDay = String(fecha.getDate()).padStart(2, '0');
      const formattedMonth = String(fecha.getMonth() + 1).padStart(2, '0');
      const formattedYear = fecha.getFullYear();
      const formattedDate = `${formattedDay}/${formattedMonth}/${formattedYear}`;
      
      if (!dataMap[formattedDate]) {
        dataMap[formattedDate] = {};
      }
      
      dataMap[formattedDate][mappedUnit] = item.consumo_gal || 0;
      
      if (index < 3) {
        console.log(`✅ API agregado - Fecha: ${formattedDate}, Unidad: ${mappedUnit}, Consumo: ${item.consumo_gal} gal`);
      }
    });
    
    console.log("🔵 Datos del API por fecha y unidad:", dataMap);
    return dataMap;
  }, [apiData, dateFilter]);

  // Calcular totales por equipo del Excel
  const totalesExcelPorEquipo = useMemo(() => {
    const totales: { [key: string]: number } = {};
    
    Object.values(excelDataByDateAndUnit).forEach(dateData => {
      Object.entries(dateData).forEach(([equipo, cantidad]) => {
        totales[equipo] = (totales[equipo] || 0) + cantidad;
      });
    });
    
    return totales;
  }, [excelDataByDateAndUnit]);

  // Calcular totales por equipo del API
  const totalesApiPorEquipo = useMemo(() => {
    const totales: { [key: string]: number } = {};
    
    Object.values(apiDataByDateAndUnit).forEach(dateData => {
      Object.entries(dateData).forEach(([equipo, cantidad]) => {
        totales[equipo] = (totales[equipo] || 0) + cantidad;
      });
    });
    
    return totales;
  }, [apiDataByDateAndUnit]);

  const { tableData, totalesPorColumna, allGroupings, totalesDistance, totalesEngineHour, totalesRatio } = useMemo(() => {
    if (!data || data.length === 0) return {
      tableData: [],
      totalesPorColumna: {},
      allGroupings: [],
      totalesDistance: {},
      totalesEngineHour: {},
      totalesRatio: {}
    };

    const groupingsSet = new Set<string>();
    data.forEach(item => {
      item.resumeData.forEach(resume => {
        groupingsSet.add(resume.Grouping);
      });
    });
    const groupingsArray = Array.from(groupingsSet);

    // Inicializar totales por columna
    const totales: { [key: string]: number } = {};
    const totalesDistanceM: { [key: string]: number } = {};
    const totalesEngineHourMin: { [key: string]: number } = {};
    const totalesRatioCalculated: { [key: string]: number } = {};
    groupingsArray.forEach(grouping => {
      totales[grouping] = 0;
      totalesDistanceM[grouping] = 0;
      totalesEngineHourMin[grouping] = 0;
      totalesRatioCalculated[grouping] = 0;
    });

    // Crear filas con fecha y datos por grouping
    const rows = data.map(item => {
      const [year, month, day] = item.date.split('T')[0].split('-').map(Number);
      const row: TableRow = {
        fecha: format(new Date(year, month - 1, day), 'dd/MM/yyyy')
      };

      let totalFila = 0;
      let totalDistanceM = 0;
      let totalEngineHourMin = 0;

      groupingsArray.forEach(grouping => {
        const groupData = item.resumeData.find(resume => resume.Grouping === grouping);
        const valor = groupData ? groupData.fuel : 0;
        const distanceM = groupData ? groupData.distance_m : 0;
        const engineHourMin = groupData ? groupData.engineHour : 0;

        row[grouping] = valor;
        row[`${grouping}_distance`] = distanceM;
        row[`${grouping}_engineHour`] = engineHourMin;
        row[`${grouping}_ratio`] = Number((valor / engineHourMin).toFixed(2));

        totalFila += valor;
        totalDistanceM += distanceM;
        totalEngineHourMin += engineHourMin;

        totales[grouping] += valor;
        totalesDistanceM[grouping] += distanceM;
        totalesEngineHourMin[grouping] += engineHourMin;
      });

      row['TOTAL'] = totalFila;
      row['TOTAL_distance'] = totalDistanceM;
      row['TOTAL_engineHour'] = totalEngineHourMin;
      row['TOTAL_ratio'] = Number((totalFila / totalEngineHourMin).toFixed(2));

      return row;
    });

    // Calcular ratios totales por equipo
    groupingsArray.forEach(grouping => {
      const totalFuel = totales[grouping];
      const totalEngineHour = totalesEngineHourMin[grouping];
      totalesRatioCalculated[grouping] = totalEngineHour > 0 ? Number((totalFuel / totalEngineHour).toFixed(2)) : 0;
    });

    return {
      tableData: rows,
      totalesPorColumna: totales,
      allGroupings: groupingsArray,
      totalesDistance: totalesDistanceM,
      totalesEngineHour: totalesEngineHourMin,
      totalesRatio: totalesRatioCalculated
    };
  }, [data]);

  const enrichedTableData = useMemo(() => {
    if (tableData.length === 0) return [];

    // Crear fila de totales
    const totalRow: TableRow = {
      fecha: 'TOTAL',
    };

    allGroupings.forEach(grouping => {
      const fuel = totalesPorColumna[grouping] || 0;
      const engineHour = totalesEngineHour[grouping] || 0;

      totalRow[grouping] = fuel;
      totalRow[`${grouping}_distance`] = totalesDistance[grouping] || 0;
      totalRow[`${grouping}_engineHour`] = engineHour;
      totalRow[`${grouping}_ratio`] = engineHour > 0 ? Number((fuel / engineHour).toFixed(2)) : 0;
      
      // Agregar totales del Excel por columna
      let excelTotalPorColumna = 0;
      Object.values(excelDataByDateAndUnit).forEach(dateData => {
        if (dateData[grouping]) {
          excelTotalPorColumna += dateData[grouping];
        }
      });
      totalRow[`${grouping}_excel`] = excelTotalPorColumna;
      
      // Agregar totales del API por columna
      let apiTotalPorColumna = 0;
      Object.values(apiDataByDateAndUnit).forEach(dateData => {
        if (dateData[grouping]) {
          apiTotalPorColumna += dateData[grouping];
        }
      });
      totalRow[`${grouping}_api`] = apiTotalPorColumna;
    });

    const totalFuel = Object.values(totalesPorColumna).reduce((acc, val) => acc + val, 0);
    const totalEngineHour = Object.values(totalesEngineHour).reduce((acc, val) => acc + val, 0);

    totalRow['TOTAL'] = totalFuel;
    totalRow['TOTAL_distance'] = Object.values(totalesDistance).reduce((acc, val) => acc + val, 0);
    totalRow['TOTAL_engineHour'] = totalEngineHour;
    totalRow['TOTAL_ratio'] = totalEngineHour > 0 ? Number((totalFuel / totalEngineHour).toFixed(2)) : 0;
    return [...tableData, totalRow];
  }, [tableData, totalesPorColumna, allGroupings, totalesDistance, totalesEngineHour, excelDataByDateAndUnit, apiDataByDateAndUnit]);

  // Función para formatear números
  const roundAndFormat = (value: number): string => {
    if (value >= 1000) {
      return (value / 1000).toFixed(1) + 'k';
    }
    return value.toFixed(1);
  };

  // Calcular estadísticas totales
  const stats = useMemo(() => {
    const totalTrucks = allGroupings.length;
    const totalFuel = Object.values(totalesPorColumna).reduce((acc, val) => acc + val, 0);
    const totalDistance = Object.values(totalesDistance).reduce((acc, val) => acc + val, 0) / 1000; // Convertir a km
    const totalEngineHours = Object.values(totalesEngineHour).reduce((acc, val) => acc + val, 0);

    // Calcular horas estacionado (simulado como 20% de las horas motor)
    const totalParking = totalEngineHours * 0.2;

    // Calcular consumo promedio
    const avgFuelConsumption = totalEngineHours > 0 ? totalFuel / totalEngineHours : 0;

    return {
      totalTrucks,
      totalFuel,
      totalDistance,
      totalEngineHours,
      totalParking,
      avgFuelConsumption
    };
  }, [allGroupings, totalesPorColumna, totalesDistance, totalesEngineHour]);

  // Crear columnas dinámicamente
  const columnHelper = createColumnHelper<TableRow>();
  const columns = useMemo(() => {
    if (!data || data.length === 0) return [];

    const cols = [
      columnHelper.accessor('fecha', {
        header: 'Fecha',
        cell: (info) => {
          const value = info.getValue();
          const isTotal = value === 'TOTAL';
          return (
            <span className={isTotal ? 'font-bold text-gray-900' : ''}>
              {value}
            </span>
          );
        },
      }),
    ];

    // Agregar columnas para cada grouping
    allGroupings.forEach(grouping => {
      cols.push(
        columnHelper.accessor(grouping, {
          header: () => (
            <div className="text-center font-bold text-[14px]">
              {grouping}
            </div>
          ),
          cell: (info) => {
            const value = info.getValue() as string | number;
            const rowData = info.row.original;
            const isTotal = rowData.fecha === 'TOTAL';
            const isTotalColumn = false;

            const liters = typeof value === 'number' ? value : 0;

            const formattedValue = liters > 0
              ? `${liters.toFixed(2)} gal`
              : '0.00 gal';

            // Obtener cantidad del Excel para esta fecha y unidad específica
            const fechaActual = rowData.fecha as string;
            
            let excelQuantity = 0;
            let apiQuantity = 0;
            
            if (isTotal) {
              // Para la fila TOTAL, usar los totales calculados
              excelQuantity = (rowData[`${grouping}_excel`] as number) || 0;
              apiQuantity = (rowData[`${grouping}_api`] as number) || 0;
            } else {
              // Para filas normales, buscar en los mapas
              excelQuantity = (excelDataByDateAndUnit[fechaActual]?.[grouping]) || 0;
              apiQuantity = (apiDataByDateAndUnit[fechaActual]?.[grouping]) || 0;
            }
            
            const formattedExcelQuantity = excelQuantity > 0 ? `${excelQuantity.toFixed(2)} gal` : '0.00 gal';
            const formattedApiQuantity = apiQuantity > 0 ? `${apiQuantity.toFixed(2)} gal` : '0.00 gal';

            // Debug: mostrar solo para las primeras columnas de la primera fila no-total
            if (rowData.fecha && typeof rowData.fecha === 'string' && !isTotal) {
              const debugInfo = {
                fecha: fechaActual,
                grouping: grouping,
                existeEnMapa: !!excelDataByDateAndUnit[fechaActual],
                unidadesEnFecha: excelDataByDateAndUnit[fechaActual] ? Object.keys(excelDataByDateAndUnit[fechaActual]) : [],
                valorEncontrado: excelQuantity,
                mapaCompleto: excelDataByDateAndUnit
              };
              console.log(`🎯 Buscando - Fecha: "${fechaActual}", Unidad: "${grouping}"`, debugInfo);
            }

            return (
              <div className={`${isTotal ? 'font-bold text-gray-900' : ''
                } ${isTotalColumn ? 'bg-yellow-50' : ''
                }`}>
                <div className="text-sm">{formattedValue}</div>
                {excelData.length > 0 && (
                  <div className="text-xs text-red-600 font-semibold">{formattedExcelQuantity}</div>
                )}
                {apiData.length > 0 && (
                  <div className="text-xs text-green-600 font-semibold">{formattedApiQuantity}</div>
                )}
              </div>
            );
          },
        })
      );
    });

    // Agregar columna de TOTAL
    cols.push(
      columnHelper.accessor('TOTAL', {
        header: () => (
          <div className="text-center font-bold">TOTAL</div>
        ),
        cell: (info) => {
          const value = info.getValue() as string | number;
          const rowData = info.row.original;
          const isTotal = rowData.fecha === 'TOTAL';

          const liters = typeof value === 'number' ? value : 0;
          const formattedValue = liters > 0
            ? `${liters.toFixed(2)} gal`
            : '0.00 gal';

          // Calcular total de Excel para esta fecha específica
          const fechaActual = rowData.fecha as string;
          let totalExcelQuantity = 0;
          let totalApiQuantity = 0;
          
          if (fechaActual === 'TOTAL') {
            // Si es la fila de totales, sumar TODAS las fechas y unidades
            Object.values(excelDataByDateAndUnit).forEach(dateData => {
              Object.values(dateData).forEach(qty => {
                totalExcelQuantity += qty;
              });
            });
            
            // Sumar totales del API
            Object.values(apiDataByDateAndUnit).forEach(dateData => {
              Object.values(dateData).forEach(qty => {
                totalApiQuantity += qty;
              });
            });
          } else {
            // Si es una fecha específica, sumar solo las cantidades de esa fecha
            const dateData = excelDataByDateAndUnit[fechaActual];
            if (dateData) {
              totalExcelQuantity = Object.values(dateData).reduce((sum, val) => sum + val, 0);
            }
            
            // Sumar datos del API para esta fecha
            const apiDateData = apiDataByDateAndUnit[fechaActual];
            if (apiDateData) {
              totalApiQuantity = Object.values(apiDateData).reduce((sum, val) => sum + val, 0);
            }
          }
          
          const formattedTotalExcel = totalExcelQuantity > 0 ? `${totalExcelQuantity.toFixed(2)} gal` : '0.00 gal';
          const formattedTotalApi = totalApiQuantity > 0 ? `${totalApiQuantity.toFixed(2)} gal` : '0.00 gal';

          return (
            <div className={`font-semibold ${isTotal ? 'text-blue-600 font-bold' : 'text-gray-900'
              } bg-yellow-50 p-1 rounded`}>
              <div className="text-sm">{formattedValue}</div>
              {excelData.length > 0 && (
                <div className="text-xs text-red-600 font-bold">{formattedTotalExcel}</div>
              )}
              {apiData.length > 0 && (
                <div className="text-xs text-green-600 font-bold">{formattedTotalApi}</div>
              )}
            </div>
          );
        },
      })
    );

    return cols;
  }, [data, columnHelper, allGroupings, excelDataByDateAndUnit, apiDataByDateAndUnit, excelData.length, apiData.length]); // Added dependencies



  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Reporte Comparativo"
        description="Historial completo"
        refetch={refetch}
        isFetching={isFetching}
        className="col-span-2 px-4"
        actionsRight={
          <div className="relative flex flex-row gap-4">
            <label className="flex flex-col gap-0.5 text-left text-[12px] font-bold">
              Vista:
              <div className="flex items-center gap-2 bg-gray-100 rounded-full p-1">
                <button
                  onClick={() => setViewMode('charts')}
                  className={`px-3 py-1 text-[11px] font-medium rounded-full transition-all ${viewMode === 'charts'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                    }`}
                >
                  📊 Gráficos
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`px-3 py-1 text-[11px] font-medium rounded-full transition-all ${viewMode === 'table'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                    }`}
                >
                  📋 Tabla
                </button>
              </div>
            </label>
            <label className="flex flex-col gap-0.5 text-left text-[12px] font-bold">
              Rango de Fechas:
              <button
                ref={buttonRef}
                onClick={() => setIsTooltipOpen(!isTooltipOpen)}
                className="text-[12px] font-bold px-2 py-1 bg-white text-black rounded-md hover:bg-gray-100 border border-gray-300"
              >
                {dateFilter[0] &&
                  `${format(dateFilter[0].startDate, "dd/MM/yyyy")} - ${format(
                    dateFilter[0].endDate,
                    "dd/MM/yyyy"
                  )}`}
              </button>
            </label>
            {isTooltipOpen && (
              <div
                ref={calendarRef}
                className="absolute right-0 top-10 z-10 mt-2 bg-white border border-gray-300 rounded-md shadow-lg"
              >
                <DateRange
                  editableDateInputs={false}
                  onChange={(dates) => {
                    const { startDate, endDate } = dates.selection;

                    setTempDateRange([{
                      startDate: startDate || new Date(),
                      endDate: endDate || new Date(),
                      key: "selection"
                    }]);

                    if (startDate && endDate && startDate.getTime() !== endDate.getTime()) {
                      setTimeout(() => {
                        const diffInTime = endDate.getTime() - startDate.getTime();
                        const diffInDays = Math.ceil(diffInTime / (1000 * 3600 * 24));

                        if (diffInDays > 31) {
                          const maxEndDate = new Date(startDate);
                          maxEndDate.setDate(startDate.getDate() + 30);

                          setDateFilter([
                            {
                              startDate,
                              endDate: maxEndDate,
                              key: "selection",
                            },
                          ]);

                          setTempDateRange([{
                            startDate,
                            endDate: maxEndDate,
                            key: "selection"
                          }]);
                        } else {
                          setDateFilter([
                            {
                              startDate,
                              endDate,
                              key: "selection",
                            },
                          ]);
                        }

                        setIsTooltipOpen(false);
                      }, 100);
                    }
                  }}
                  moveRangeOnFirstSelection={false}
                  ranges={tempDateRange}
                  weekStartsOn={1}
                  showMonthAndYearPickers={false}
                  fixedHeight={true}
                />
                <div className="px-3 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-600">
                  <span className="font-medium">💡 Nota:</span> Máximo 31 días de rango permitido
                </div>
              </div>
            )}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-bold text-gray-500 ml-1 opacity-0">Importar</label>
              <DataReportExcel
                setDataHotTable={setExcelData}
                loadingGlobal={loadingExcel}
                setShowLoader={setShowExcelLoader}
                setLoadingGlobal={setLoadingExcel}
                startDate={tempDateRange[0].startDate}
                endDate={tempDateRange[0].endDate}
                equipmentMap={equipmentMap}
                setApiData={setApiData}
              />
            </div>
          </div>
        }
      />

      <div className="flex-1 flex-col">
        <div className="w-full gap-4 p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] grid-rows-[65px]">
          <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
            <p className="text-xl leading-none font-bold text-orange-400">
              {stats.totalTrucks}
            </p>
            <p className="text-[9px] text-orange-700 font-medium">
              Camiones
            </p>
          </div>

          <div className="flex flex-col justify-center bg-white border border-zinc-200 py-4 px-2 rounded-xl">
            <p className="text-xl leading-none font-bold text-blue-500">
              {roundAndFormat(stats.totalFuel)}
            </p>
            <p className="text-[9px] text-blue-700 font-medium">
              Combustible Total (gal)
            </p>
          </div>
        </div>

        {viewMode === 'charts' ? (
          data && data.length > 0 ? (
            <div className="">
              <ComparativeReportCharts
                allGroupings={allGroupings}
                totalesPorColumna={totalesPorColumna}
                totalesDistance={totalesDistance}
                totalesEngineHour={totalesEngineHour}
                totalesRatio={totalesRatio}
                tableData={tableData}
                fuelCost={fuelCost}
                totalesExcelPorEquipo={totalesExcelPorEquipo}
                totalesApiPorEquipo={totalesApiPorEquipo}
              />
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">
              <div className="text-center">
                <div className="text-4xl mb-2">📊</div>
                <p>No hay datos para mostrar gráficos</p>
              </div>
            </div>
          )
        ) : (
          /* Sección de Tabla */
          <div className="">
            <DataTable
              data={enrichedTableData}
              columns={columns as ColumnDef<TableRow, unknown>[]}
              isFetching={isFetching}
              isError={isError}
              tableType={"fuel-consumption"}
              hideToolbar
              isLoading={isLoading}
              striped={true}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default ExcelReport;