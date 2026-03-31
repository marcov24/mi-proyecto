/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Loader, Search } from "lucide-react";
import Select from "react-select";
import { ExportSelect } from "../../../../components/ExportSelect";
import type { FilterProps, ITruckTrackingData } from "../../../../types/tracking";

interface SearchPanelProps {
  filters: FilterProps;
  isFetching: boolean;
  pointCount: number;
  tempCompareValues: {
    min: number;
    medium: number;
    max: number;
  };
  appliedCompareValues: {
    min: number;
    medium: number;
    max: number;
  };
  data: ITruckTrackingData[];
  truckList: string[];
  showAnalytics: boolean;
  showHeatmap: boolean;
  onSubmit: (values: any) => void;
  onApplyRangeChanges: () => void;
  onSetTempCompareValues: (values: any) => void;
  onSetShowAnalytics: (value: boolean) => void;
  onSetShowHeatmap: (value: boolean) => void;
  geofenceListData?: any[];
  showGeofenceFilter?: boolean;
  visualizationState: {
    loadStatus: string;
    filterMin: number;
    filterMax: number;
  };
  onApplyVisualizationChanges: (values: any) => void;
}

export const SearchPanel: React.FC<SearchPanelProps> = ({
  filters,
  isFetching,
  pointCount,
  tempCompareValues,
  // @ts-ignore - This is used in the legend section below
  appliedCompareValues,
  data,
  truckList,
  showAnalytics,
  showHeatmap,
  onSubmit,
  onSetTempCompareValues,
  onApplyRangeChanges,
  onSetShowAnalytics,
  onSetShowHeatmap,
  geofenceListData = [],
  showGeofenceFilter = false,
  visualizationState,
  onApplyVisualizationChanges,
}) => {
  const [tempVisState, setTempVisState] = React.useState(visualizationState);

  React.useEffect(() => {
    setTempVisState(visualizationState);
  }, [visualizationState]);

  return (
    <div className="absolute top-2 left-2 bg-black/85 rounded-xl shadow-lg p-3 z-10 w-[280px]">
      <div className="flex justify-between gap-2">
        <div className="rounded-[8px] py-1 px-2 font-semibold text-xs leading-4 text-blue-400 mb-2 text-left">
          Búsqueda |{" "}
          <span className="text-blue-400">{pointCount} Puntos</span>
        </div>
      </div>
      <Formik
        initialValues={{
          startDate: filters.startDate || "",
          endDate: filters.endDate || "",
          unit: filters.unit || "all",
          geofenceId: filters.geofenceId || "all",
          compareField: filters.compareField || "caudalFlow",
          min: filters.min || 60,
          medium: (tempCompareValues as any).medium || 80,
          max: filters.max || 100,
        }}
        validationSchema={Yup.object({
          startDate: Yup.string().required("Campo requerido"),
          endDate: Yup.string()
            .required("Campo requerido")
            .test(
              "is-greater-or-equal",
              "La fecha de fin debe ser mayor o igual que la fecha de inicio",
              function (value) {
                if (!value) return true;
                const { startDate } = this.parent;
                if (!startDate) return true;
                return new Date(value) >= new Date(startDate);
              }
            )
            .test(
              "is-less-or-equal-now",
              "La fecha de fin no puede ser mayor que la fecha actual",
              function (value) {
                return new Date(value) <= new Date();
              }
            )
            .test(
              "max-30-days",
              "El rango máximo permitido es de 30 días",
              function (value) {
                const { startDate } = this.parent;
                if (!startDate || !value) return true;
                const start = new Date(startDate);
                const end = new Date(value);
                const diffTime = Math.abs(end.getTime() - start.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return diffDays <= 30;
              }
            ),
          compareField: Yup.string().required("Campo requerido"),
          min: Yup.number().min(0, "Mínimo 0").required("Campo requerido"),
          max: Yup.number().min(0, "Mínimo 0").required("Campo requerido"),
        })}
        onSubmit={(values) => {
          console.log("SearchPanel.onSubmit triggered", values);
          onSubmit(values);
        }}
      >
        {({ setFieldValue, values, errors }) => {
          if (Object.keys(errors).length > 0) {
            console.log("Formik Validation Errors:", errors);
          }
          return (
            <Form>
              <div className="flex flex-col gap-2 pl-2">
                <div className="flex flex-col gap-1">
                  <label className="text-zinc-300 text-left text-xs font-medium">
                    Fecha de inicio:
                  </label>
                  <Field
                    type="date"
                    name="startDate"
                    className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                  />
                  <ErrorMessage
                    name="startDate"
                    component="p"
                    className="text-red-500 text-xs"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-zinc-300 text-left text-xs font-medium">
                    Fecha de fin:
                  </label>
                  <Field
                    type="date"
                    name="endDate"
                    className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                  />
                  <ErrorMessage
                    name="endDate"
                    component="p"
                    className="text-red-500 text-xs text-left"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-zinc-300 text-left text-xs font-medium">
                    Unidad (Truck):
                  </label>
                  <Field
                    as="select"
                    name="unit"
                    className="w-full bg-black px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                  >
                    <option value="all">Todas las unidades</option>
                    {truckList.map((truck, i) => (
                      <option key={i} value={truck}>
                        {truck}
                      </option>
                    ))}
                  </Field>
                </div>

                {showGeofenceFilter && (
                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-300 text-left text-xs font-medium">
                      Geocerca:
                    </label>
                    <Select
                      isMulti
                      name="geofenceId"
                      options={[
                        { value: "all", label: "Todas las geocercas" },
                        ...geofenceListData.map((geo: any) => ({
                          value: geo.id,
                          label: geo.name
                        }))
                      ]}
                      className="text-xs text-black"
                      classNamePrefix="select"
                      placeholder="Seleccionar geocercas..."
                      onChange={(selected: any) => {
                        const values = selected ? selected.map((opt: any) => opt.value) : [];

                        if (values.includes("all")) {
                          // Logic: if 'all' is selected, check if it was just added or if we should clear others
                          // Simple approach: if 'all' is present and length > 1, 
                          // if 'all' is the LAST selected item, clear others.
                          // if 'all' was already there and we selected something else, remove 'all'.

                          const preExistingAll = values.indexOf("all") < values.length - 1;

                          if (preExistingAll) {
                            // 'all' was there, we added something else -> remove 'all'
                            const cleanValues = values.filter((v: string) => v !== "all");
                            setFieldValue("geofenceId", cleanValues.join(","));
                          } else {
                            // 'all' was just added or is the only one -> set to just 'all'
                            setFieldValue("geofenceId", "all");
                          }
                        } else if (values.length === 0) {
                          setFieldValue("geofenceId", "all");
                        } else {
                          setFieldValue("geofenceId", values.join(","));
                        }
                      }}
                      value={(() => {
                        const currentIds = values.geofenceId
                          ? (Array.isArray(values.geofenceId) ? values.geofenceId : values.geofenceId.split(","))
                          : ["all"];
                        if (currentIds.includes("all")) {
                          return [{ value: "all", label: "Todas las geocercas" }];
                        }
                        return geofenceListData
                          .filter((g: any) => currentIds.includes(g.id))
                          .map((g: any) => ({ value: g.id, label: g.name }));
                      })()}
                      styles={{
                        control: (base) => ({
                          ...base,
                          backgroundColor: "#000000",
                          borderColor: "#3f3f46",
                          minHeight: "30px",
                        }),
                        menu: (base) => ({
                          ...base,
                          backgroundColor: "#18181b",
                          zIndex: 9999
                        }),
                        option: (base, state) => ({
                          ...base,
                          backgroundColor: state.isFocused ? "#27272a" : "#18181b",
                          color: "#e4e4e7",
                          cursor: "pointer",
                          fontSize: "12px"
                        }),
                        multiValue: (base) => ({
                          ...base,
                          backgroundColor: "#27272a",
                        }),
                        multiValueLabel: (base) => ({
                          ...base,
                          color: "#e4e4e7",
                        }),
                        multiValueRemove: (base) => ({
                          ...base,
                          color: "#e4e4e7",
                          ':hover': {
                            backgroundColor: "#3f3f46",
                            color: "white",
                          },
                        }),
                        input: (base) => ({
                          ...base,
                          color: "#e4e4e7",
                        }),
                        singleValue: (base) => ({
                          ...base,
                          color: "#e4e4e7",
                        }),
                      }}
                    />
                  </div>
                )}
                <div className="mt-3">
                  <button
                    type="submit"
                    disabled={isFetching}
                    className={`w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-colors font-medium cursor-pointer ${isFetching
                      ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                      : "bg-[#3B82F6] hover:bg-[#3B82F6]/80"
                      }`}
                  >
                    {isFetching ? (
                      <>
                        <Loader className="size-3 text-white animate-spin" />{" "}
                        <p>Buscando...</p>
                      </>
                    ) : (
                      <>
                        <Search className="size-3 text-white" />
                        <p>Buscar Historial</p>
                      </>
                    )}
                  </button>
                  {pointCount === 0 && (
                    <div className="mt-1 py-2 bg-rose-500/[0.3]  rounded-lg px-2">
                      <p className="text-[10.5px] text-rose-400 leading-none">
                        No se encontraron registros para el período y filtros
                        seleccionados
                      </p>
                    </div>
                  )}
                  <ExportSelect
                    data={data}
                    fileName="historial"
                    disabled={!pointCount || isFetching}
                    className="w-full mt-1 justify-center !bg-warning-500 !text-white"
                  />
                </div>

                {/* Removing original Unit select as it was moved to the search section */}






                <div className="flex flex-col bg-zinc-800/50 rounded-lg w-full py-2">
                  <div className="flex items-center justify-between">
                    <label className="text-zinc-300 text-left text-xs font-medium">
                      {showAnalytics ? "Estadísticas visibles" : "Estadísticas ocultas"}
                    </label>
                    <button
                      type="button"
                      onClick={() => onSetShowAnalytics(!showAnalytics)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${showAnalytics
                        ? 'bg-blue-500'
                        : 'bg-zinc-600'
                        }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${showAnalytics ? 'translate-x-5' : 'translate-x-1'
                          }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col bg-zinc-800/50 rounded-lg w-full py-2">
                  <div className="flex items-center justify-between">
                    <label className="text-zinc-300 text-left text-xs font-medium">
                      {showHeatmap ? "Mapa de calor visible" : "Mapa de calor oculto"}
                    </label>
                    <button
                      type="button"
                      onClick={() => onSetShowHeatmap(!showHeatmap)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${showHeatmap
                        ? 'bg-blue-500'
                        : 'bg-zinc-600'
                        }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ease-in-out ${showHeatmap ? 'translate-x-5' : 'translate-x-1'
                          }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="bg-zinc-800/40 p-2 rounded-lg border border-zinc-700/50 mt-2">
                  <div className="flex flex-col gap-2">
                    {/* Nueva sección de filtros de visualización */}
                    <div className="flex flex-col gap-2 border-b border-zinc-700/50 pb-2 mb-2">
                      <div className="flex flex-col gap-1">
                        <label className="text-zinc-300 text-left text-xs font-medium">
                          Mostrar puntos por estado de carga:
                        </label>
                        <select
                          value={tempVisState.loadStatus}
                          className="w-full bg-black px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                          disabled={isFetching}
                          onChange={(e) => {
                            setTempVisState(prev => ({ ...prev, loadStatus: e.target.value }));
                          }}
                        >
                          <option value="all">Todos</option>
                          <option value="full">Lleno</option>
                          <option value="empty">Vacío</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <label className="text-zinc-400 text-[10px] font-medium">Filtro Mín ({values.compareField === 'speed' ? 'km/h' : 'gal/h'})</label>
                          <input
                            type="number"
                            value={tempVisState.filterMin}
                            className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                            onChange={(e) => setTempVisState(prev => ({ ...prev, filterMin: Number(e.target.value) }))}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-zinc-400 text-[10px] font-medium">Filtro Máx ({values.compareField === 'speed' ? 'km/h' : 'gal/h'})</label>
                          <input
                            type="number"
                            value={tempVisState.filterMax}
                            className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                            onChange={(e) => setTempVisState(prev => ({ ...prev, filterMax: Number(e.target.value) }))}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-zinc-300 text-left text-[10px] font-medium uppercase tracking-wider">
                        Visualización por:
                      </label>
                      <Field
                        as="select"
                        name="compareField"
                        className="w-full bg-black px-2 py-0 h-7 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                          const value = e.target.value;
                          setFieldValue("compareField", value);

                          if (value === "speed") {
                            setFieldValue("min", 30);
                            setFieldValue("max", 50);
                            onSetTempCompareValues({
                              min: 30,
                              medium: 40,
                              max: 50,
                            });
                          } else {
                            setFieldValue("min", 60);
                            setFieldValue("max", 100);
                            onSetTempCompareValues({
                              min: 60,
                              medium: 80,
                              max: 100,
                            });
                          }
                        }}
                      >
                        <option value="speed">Velocidad (km/h)</option>
                        <option value="caudalFlow">Caudal (gal/h)</option>
                      </Field>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1">
                          <div className={`w-2 h-2 rounded-full ${values.compareField === "caudalFlow" ? 'bg-green-500' : 'bg-red-500'}`}></div>
                          <label className="text-zinc-400 text-[10px] font-medium">Mín</label>
                        </div>
                        <Field
                          type="number"
                          name="min"
                          className="px-2 py-0 h-7 text-xs rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50 text-center"
                          disabled={isFetching}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            const val = Number(e.target.value);
                            setFieldValue("min", val);
                            onSetTempCompareValues((prev: any) => ({ ...prev, min: val }));
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                          <label className="text-zinc-400 text-[10px] font-medium">Med</label>
                        </div>
                        <Field
                          type="number"
                          name="medium"
                          className="px-2 py-0 h-7 text-xs rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50 text-center"
                          disabled={isFetching}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            const val = Number(e.target.value);
                            setFieldValue("medium", val);
                            onSetTempCompareValues((prev: any) => ({ ...prev, medium: val }));
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1">
                          <div className={`w-2 h-2 rounded-full ${values.compareField === "caudalFlow" ? 'bg-orange-500' : 'bg-green-500'}`}></div>
                          <label className="text-zinc-400 text-[10px] font-medium">Máx</label>
                        </div>
                        <Field
                          type="number"
                          name="max"
                          className="px-2 py-0 h-7 text-xs rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50 text-center"
                          disabled={isFetching}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            const val = Number(e.target.value);
                            setFieldValue("max", val);
                            onSetTempCompareValues((prev: any) => ({ ...prev, max: val }));
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onApplyRangeChanges();
                        onApplyVisualizationChanges(tempVisState);
                      }}
                      className="w-full mt-1 px-2 py-1.5 text-[11px] bg-emerald-600 text-white rounded-md hover:bg-emerald-500 transition-colors font-semibold shadow-sm flex items-center justify-center gap-1.5"
                    >
                      <span>✅ Aplicar Filtros y Rangos</span>
                    </button>
                  </div>
                </div>

                <div className="mt-2  bg-zinc-800/50 rounded-lg w-full">
                  <div className="text-zinc-300 text-xs font-medium mb-2">
                    Leyenda de colores
                  </div>
                  {filters.compareField === "caudalFlow" ? (
                    <div className="grid grid-cols-4 w-full text-xs ">
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-2 bg-green-500 mb-1"></div>
                        <span className="text-green-400 text-[9px]">
                          ≤ Mínimo
                        </span>
                        <span className="text-green-400 font-medium">
                          0 - {appliedCompareValues.min}
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-2 bg-yellow-500 mb-1"></div>
                        <span className="text-yellow-400 text-[9px]">
                          ≤ Medio
                        </span>
                        <span className="text-yellow-400 font-medium">
                          {appliedCompareValues.min + 1} -{" "}
                          {appliedCompareValues.medium}
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-2 bg-orange-500 mb-1"></div>
                        <span className="text-orange-400 text-[9px]">
                          ≤ Máximo
                        </span>
                        <span className="text-orange-400 font-medium">
                          {appliedCompareValues.medium + 1} -{" "}
                          {appliedCompareValues.max}
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-2 bg-red-500 mb-1"></div>
                        <span className="text-red-400 text-[9px]">
                          {">"} Máximo
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 w-full text-xs ">
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-2 bg-red-500 mb-1"></div>
                        <span className="text-red-400 text-[9px]">
                          ≤ Mínimo
                        </span>
                        <span className="text-red-400 font-medium">
                          0 - {appliedCompareValues.min}
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-2 bg-orange-500 mb-1"></div>
                        <span className="text-orange-400 text-[9px]">
                          ≤ Medio
                        </span>
                        <span className="text-orange-400 font-medium">
                          {appliedCompareValues.min + 1} -{" "}
                          {appliedCompareValues.medium}
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-2 bg-yellow-500 mb-1"></div>
                        <span className="text-yellow-400 text-[9px]">
                          ≤ Máximo
                        </span>
                        <span className="text-yellow-400 font-medium">
                          {appliedCompareValues.medium + 1} -{" "}
                          {appliedCompareValues.max}
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-2 bg-green-500 mb-1"></div>
                        <span className="text-green-400 text-[9px]">
                          {">"} Máximo
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
};
